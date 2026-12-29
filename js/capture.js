// Gets frames from the live camera or from an uploaded video, and cuts out swings.
import { findSwings, handsUp } from './analysis.js';
import { track, toJpeg, fit, newClip, useLighterModel } from './pose.js';
import { skeleton } from './draw.js';

const RING_SECONDS = 10, AFTER_IMPACT = 1.2;

function cut(ring, sw) { // keep only this swing, with frame numbers starting at 0
  const pad = 0.3;
  let a = sw.from, b = sw.finish;
  while (a > 0 && ring[sw.from].t - ring[a].t < pad) a--;
  while (b < ring.length - 1 && ring[b].t - ring[sw.finish].t < pad) b++;
  const out = { ...sw };
  for (const k of ['address', 'start', 'top', 'impact', 'finish', 'from']) out[k] -= a;
  return { frames: ring.slice(a, b + 1), swing: out };
}

export function framing(lm) { // what the golfer should fix about where they stand
  if (!lm) return ['Step into view', false];
  const nose = lm[0], feet = [lm[27], lm[28]], low = Math.max(feet[0].y, feet[1].y);
  if (Math.max(feet[0].visibility, feet[1].visibility) < 0.4 || low > 0.98) return ['I can\'t see your feet. Move back or tilt the phone down.', false];
  if (nose.visibility < 0.3 && lm[7].visibility < 0.3 && lm[8].visibility < 0.3) return ['I can\'t see your head.', false];
  if (nose.y < 0.12) return ['Move back a little. Your hands need room above your head.', false];
  if (low - nose.y < 0.3) return ['Come a little closer', false];
  if (Math.min(...[11,12,23,24].map(i => lm[i].x)) < 0.08 || Math.max(...[11,12,23,24].map(i => lm[i].x)) > 0.92) return ['Move toward the middle', false];
  return ['Ready. Swing when you like.', true];
}

export class Live {
  constructor(video, canvas, { onStatus, onSwing }) {
    Object.assign(this, { video, canvas, onStatus, onSwing, facing: 'environment' });
    this.work = document.createElement('canvas');
  }
  async start() {
    this.stopStream();
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: {
      facingMode: this.facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    this.video.srcObject = this.stream;
    await this.video.play();
    this.reset();
    if (!this.running) { this.running = true; this.next(); }
  }
  reset() { this.ring = []; this.ms = newClip(); this.t0 = performance.now(); this.last = -1; this.n = 0; this.cost = []; this.votes = []; }
  async flip() { this.facing = this.facing === 'environment' ? 'user' : 'environment'; await this.start(); }
  stopStream() { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; }
  stop() { this.running = false; this.stopStream(); this.ring = []; }
  next() {
    if (!this.running) return;
    const go = () => { try { this.step(); } catch (e) { console.error(e); } this.next(); };
    this.video.requestVideoFrameCallback ? this.video.requestVideoFrameCallback(go) : requestAnimationFrame(go);
  }
  step() {
    const v = this.video, c = this.work;
    if (!this.running || !v.videoWidth || this.paused) return;
    fit(c, v.videoWidth, v.videoHeight);
    const { width: w, height: h } = c;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.ring = []; this.last = -1; } // phone was rotated
    const t = (performance.now() - this.t0) / 1000;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    const s = performance.now();
    const lm = track(c, this.ms(t));
    const f = { t, lm };
    toJpeg(c).then(b => { f.jpg = b; });
    this.ring.push(f);
    while (this.ring.length && t - this.ring[0].t > RING_SECONDS) this.ring.shift();

    fit(this.canvas, w, h);
    const ctx = this.canvas.getContext('2d');
    ctx.drawImage(c, 0, 0); skeleton(ctx, lm, w, h);

    this.n++;
    if (this.n > 15 && this.cost) { // first frames are slow while things warm up
      this.cost.push(performance.now() - s);
      if (this.cost.length === 40) { const avg = this.cost.reduce((a, b) => a + b) / 40; this.cost = null; if (avg > 38) useLighterModel(); }
    }
    const [msg, ok] = framing(lm);
    this.votes.push(msg); if (this.votes.length > 12) this.votes.shift();
    if (this.votes.length === 12 && this.votes.every(m => m === msg)) this.onStatus(msg, ok);

    if (this.n % 5 === 0) for (const sw of findSwings(this.ring, w, h, true)) {
      const hit = this.ring[sw.impact].t;
      if (hit <= this.last + 0.5 || t < hit + AFTER_IMPACT) continue;
      this.last = hit;
      this.onSwing({ ...cut(this.ring, sw), w, h, realtime: true });
    }
  }
}

function seek(v, t) {
  return new Promise((ok, no) => {
    const timer = setTimeout(() => no(new Error('The video stopped responding.')), 8000);
    v.onseeked = () => {
      clearTimeout(timer);
      // Safari can report "seeked" just before the new picture is ready.
      const wait = setTimeout(ok, 50);
      v.requestVideoFrameCallback?.(() => { clearTimeout(wait); ok(); });
    };
    v.currentTime = t;
  });
}

export async function readUpload(file, onProgress) {
  const v = document.createElement('video');
  v.muted = v.playsInline = true; v.preload = 'auto';
  v.src = URL.createObjectURL(file);
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('This video format can\'t be opened here.')); v.load(); });
    try { await v.play(); v.pause(); } catch { /* only primes Safari */ }
    const D = v.duration;
    if (!Number.isFinite(D)) throw new Error('This video has no readable length.');
    if (D > 90) throw new Error('This video is over 90 seconds. Trim it to the swing and try again.');
    const c = document.createElement('canvas');
    fit(c, v.videoWidth, v.videoHeight);
    const { width: w, height: h } = c, ctx = c.getContext('2d', { willReadFrequently: false });
    const scan = async (times, keep, p0, p1) => {
      const ms = newClip(), out = [];
      for (const [k, t] of times.entries()) {
        await seek(v, Math.min(t, D - 0.01));
        ctx.drawImage(v, 0, 0, w, h);
        const f = { t, lm: track(c, ms(t - times[0])) };
        if (keep) f.jpg = await toJpeg(c);
        out.push(f); onProgress(p0 + (p1 - p0) * (k + 1) / times.length);
      }
      return out;
    };
    const steps = (a, b, step) => { const o = []; for (let t = a; t <= b + 1e-6; t += step) o.push(t); return o; };
    // First a quick look for raised hands: they stay up long enough to be seen 8 times a second.
    const quick = await scan(steps(0, D, D > 8 ? 1 / 8 : 1 / 30), false, 0, D > 8 ? 0.2 : 0.4);
    if (!quick.some(f => f.lm)) throw new Error('I couldn\'t find a person in this video.');
    const out = [], base = D > 8 ? 0.45 : 0.4; let found = 0;
    const read = async (list, k, n) => { // one swing again, now picture by picture
      const { s, seen } = list, a = Math.max(0, seen[s.from].t - 0.4), b = Math.min(D, seen[s.finish].t + 0.3); found++;
      const fine = await scan(steps(a, b, Math.max(1 / 60, (b - a) / 130)), true, base + (1 - base) * k / n, base + (1 - base) * (k + 1) / n);
      const mid = seen[s.impact].t, sw = findSwings(fine, w, h, false).sort((x, y) => Math.abs(fine[x.impact].t - mid) - Math.abs(fine[y.impact].t - mid))[0];
      if (sw && !out.some(o => Math.abs(o.at - fine[sw.impact].t) < 0.5)) out.push({ ...cut(fine, sw), w, h, realtime: false, at: fine[sw.impact].t });
    };
    const inside = seen => findSwings(seen, w, h, false).map(s => ({ s, seen }));
    let list = inside(quick); // slow motion is already clear enough at 8 pictures a second
    if (D > 8) {
      // At normal speed the hands pass the ball in a tenth of a second. So look closer, 30 pictures a second, wherever the hands went up.
      const up = handsUp(quick, w, h), starts = up.filter((t, i) => !i || t - up[i - 1] > 0.3).filter(t => !list.some(({ s }) => t > quick[s.from].t && t < quick[s.finish].t + 1)), spans = [];
      for (const t of starts) { const last = spans.at(-1); if (last && t - 2.5 <= last[1]) last[1] = Math.min(D, t + 3.5); else spans.push([Math.max(0, t - 2.5), Math.min(D, t + 3.5)]); }
      const all = spans.reduce((n, [a, b]) => n + b - a, 0) || 1; let past = 0;
      for (const [a, b] of spans) { list.push(...inside(await scan(steps(a, b, 1 / 30), false, 0.2 + 0.25 * past / all, 0.2 + 0.25 * (past + b - a) / all))); past += b - a; }
    }
    list = list.sort((x, y) => x.seen[x.s.impact].t - y.seen[y.s.impact].t).slice(0, 5);
    for (const [k, one] of list.entries()) await read(one, k, list.length);
    if (!out.length) throw new Error(found ? 'I saw a swing, but not clearly enough to read it. Try more light, or film a little closer.' : 'I couldn\'t find a full swing. The video needs your setup, backswing, hit and finish, with your whole body in view.');
    return out;
  } finally { URL.revokeObjectURL(v.src); }
}
