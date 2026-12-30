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

// Plays part of the video once and keeps every picture that passes. Much faster than jumping to each picture.
// Gives false when the phone doesn't let the video play (battery saver), so the caller can jump instead.
async function play(v, a, b, gap, onPicture) {
  if (!v.requestVideoFrameCallback) return false;
  await seek(v, a); let last = -1, seen = performance.now(), id, timer, stop;
  v.playbackRate = Math.max(1, Math.min(2, gap * 16));
  const over = new Promise((ok, no) => {
    stop = ok; v.onended = ok; timer = setInterval(() => { if (performance.now() - seen > 1500) ok(); }, 250);
    const next = (_, { mediaTime: t }) => {
      seen = performance.now(); if (t > b + 1e-3) return ok(); id = v.requestVideoFrameCallback(next);
      if (t >= a - .05 && t - last > gap * .9) { last = t; try { onPicture(t); } catch (e) { no(e); } }
    };
    id = v.requestVideoFrameCallback(next);
  });
  try { v.play().catch(stop); await over; } finally { clearInterval(timer); v.onended = null; v.cancelVideoFrameCallback(id); v.pause(); v.playbackRate = 1; }
  return last >= 0;
}
const steps = (a, b, step) => { const o = []; for (let t = a; t <= b + 1e-6; t += step) o.push(t); return o; };
function nearest(list, times) { // the picture closest to each moment, never the same one twice
  const inside = list.filter(f => f.t > times[0] - .02 && f.t < times.at(-1) + .02); if (inside.length <= times.length * 1.15) return inside; // never drop one the video doesn't have to spare: the hit is only a few pictures
  const out = []; let i = 0;
  for (const t of times) { while (i < list.length - 1 && Math.abs(list[i + 1].t - t) <= Math.abs(list[i].t - t)) i++; if (list[i] && out.at(-1) !== list[i]) out.push(list[i]); }
  return out;
}

export async function readUpload(file, onProgress) { // onProgress: how far, and sometimes the picture just read with its body points
  const v = document.createElement('video');
  v.muted = v.playsInline = true; v.preload = 'auto'; v.className = 'reading'; document.body.append(v); // an iPhone only plays a video that is in the page
  v.src = URL.createObjectURL(file);
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('This video format can\'t be opened here.')); v.load(); });
    try { await v.play(); v.pause(); } catch { /* only primes Safari */ }
    const D = v.duration, end = D - 0.01, short = D <= 8;
    if (!Number.isFinite(D)) throw new Error('This video has no readable length.');
    if (D > 90) throw new Error('This video is over 90 seconds. Trim it to the swing and try again.');
    const c = document.createElement('canvas');
    fit(c, v.videoWidth, v.videoHeight);
    const { width: w, height: h } = c, ctx = c.getContext('2d', { willReadFrequently: false });
    // Every picture between a and b, at most one per gap. What playing missed is fetched by jumping there.
    const collect = async (a, b, gap, p0, p1, now = false) => { // now: follow the body straight away and don't keep the picture
      const out = [], ms = newClip(), add = t => { ctx.drawImage(v, 0, 0, w, h); const f = { t, lm: now ? track(c, ms(t - a)) : null }; if (!now) f.wait = toJpeg(c).then(j => { f.jpg = j; }); out.push(f); onProgress(p0 + (p1 - p0) * Math.min(1, (t - a) / (b - a || 1)), now && c, f.lm); };
      b = Math.min(b, end); if (!await play(v, a, b, gap, add)) gap = Math.max(gap, 1 / 30); // jumping is slow, so take fewer
      const apart = out.slice(1).map((f, i) => f.t - out[i].t).sort((x, y) => x - y), usual = Math.max(gap, out.length > 8 ? apart[apart.length >> 2] : gap), holes = [];
      [...out.map(f => f.t), b].forEach((t, i, all) => { const from = i ? all[i - 1] : a - usual, n = Math.round((t - from) / usual); for (let k = 1; k < n; k++) holes.push(from + (t - from) * k / n); });
      for (const t of holes) { await seek(v, t); add(t); }
      await Promise.all(out.map(f => f.wait)); for (const f of out) delete f.wait;
      return out.sort((x, y) => x.t - y.t);
    };
    const body = async (list, p0, p1) => { // follows the body in the pictures that were not read yet
      const todo = list.filter(f => !f.read); if (!todo.length) return list; const ms = newClip();
      for (const [k, f] of todo.entries()) {
        const b = f.jpg && await createImageBitmap(f.jpg).catch(() => null); f.read = true;
        if (b) { ctx.drawImage(b, 0, 0, w, h); b.close?.(); f.lm = track(c, ms(f.t - todo[0].t)); } onProgress(p0 + (p1 - p0) * (k + 1) / todo.length, b && c, f.lm);
      }
      return list;
    };
    const inside = seen => findSwings(seen, w, h, false).map(s => ({ s, seen })), kept = []; let list = [], people = false;
    const closer = async (a, b, p0, p1) => { // 30 pictures a second, enough to find the swings
      const all = await collect(a, b, 1 / 60, p0, p0 + (p1 - p0) * .4), seen = await body(nearest(all, steps(a, Math.min(b, end), 1 / 30)), p0 + (p1 - p0) * .4, p1);
      kept.push({ a, b, all }); people ||= seen.some(f => f.lm); list.push(...inside(seen));
    };
    if (short) await closer(0, D, 0, .7);
    else {
      // First a quick look for raised hands: they stay up long enough to be seen 8 times a second. Slow motion is already clear enough then.
      const quick = await collect(0, D, 1 / 8, 0, .3, true), up = handsUp(quick, w, h); people = quick.some(f => f.lm); list = inside(quick);
      // At normal speed the hands pass the ball in a tenth of a second. So look closer wherever the hands went up.
      const slow = [...list], starts = up.filter((t, i) => !i || t - up[i - 1] > 0.3).filter(t => !slow.some(({ s }) => t > quick[s.from].t && t < quick[s.finish].t + 1)), spans = [];
      for (const t of starts) { const last = spans.at(-1); if (last && t - 2.5 <= last[1]) last[1] = Math.min(D, t + 3.5); else spans.push([Math.max(0, t - 2.5), Math.min(D, t + 3.5)]); }
      for (const [k, [a, b]] of spans.entries()) await closer(a, b, .3 + .4 * k / spans.length, .3 + .4 * (k + 1) / spans.length);
    }
    if (!people) throw new Error('I couldn\'t find a person in this video.');
    const out = []; list = list.sort((x, y) => x.seen[x.s.impact].t - y.seen[y.s.impact].t).slice(0, 5);
    for (const [k, { s, seen }] of list.entries()) { // each swing again, now picture by picture
      const a = Math.max(0, seen[s.from].t - 0.4), b = Math.min(D, seen[s.finish].t + 0.3), step = Math.max(1 / 60, (b - a) / 130), p0 = .7 + .3 * k / list.length, p1 = .7 + .3 * (k + 1) / list.length;
      const have = kept.find(x => x.a <= a + .1 && x.b >= b - .1)?.all || await collect(a, b, step, p0, (p0 + p1) / 2), fine = (await body(nearest(have, steps(a, b, step)), (p0 + p1) / 2, p1)).map(({ t, lm, jpg }) => ({ t, lm, jpg }));
      const mid = seen[s.impact].t, sw = findSwings(fine, w, h, false).sort((x, y) => Math.abs(fine[x.impact].t - mid) - Math.abs(fine[y.impact].t - mid))[0];
      if (sw && !out.some(o => Math.abs(o.at - fine[sw.impact].t) < 0.5)) out.push({ ...cut(fine, sw), w, h, realtime: false, at: fine[sw.impact].t });
    }
    if (!out.length) throw new Error(list.length ? 'I saw a swing, but not clearly enough to read it. Try more light, or film a little closer.' : 'I couldn\'t find a full swing. The video needs your setup, backswing, hit and finish, with your whole body in view.');
    return out;
  } finally { URL.revokeObjectURL(v.src); v.remove(); }
}
