// Live practice: hold the right position in front of the phone and it counts your good ones.
import { track, fit, newClip } from './pose.js';
import { framing } from './capture.js';
import { valueOf, offBy } from './analysis.js';
import { drawPractice } from './compare.js';
import { TEXT, cue, HOLD_AT } from './coaching.js';

export const GOAL = 10;
const HOLD = 1; // seconds in the right position to count
const mid = (p, a, b) => ({ x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2 }), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const average = list => list[0].map((_, i) => ({ x: list.reduce((s, p) => s + p[i].x, 0) / list.length, y: list.reduce((s, p) => s + p[i].y, 0) / list.length }));

// The rules, without camera or screen, so they can be tested. Feed it one body per picture.
export class Coach {
  constructor(s, issue) { Object.assign(this, { id: issue.id, at: TEXT[issue.id].at, part: TEXT[issue.id].part, view: s.view, hand: s.hand, club: s.club, reps: 0, log: [], setup: null, phase: 'setup', held: 0, last: null }); }
  // Returns what to draw and say: { state, text, say, rep }
  step(p, t) {
    const dt = this.last == null ? 0 : Math.min(.2, t - this.last); this.last = t;
    this.log.push({ t, p }); while (this.log.length > 2 && t - this.log[0].t > .9) this.log.shift();
    const T = far(mid(p, 11, 12), mid(p, 23, 24)), hands = mid(p, 15, 16), sh = mid(p, 11, 12), high = (sh.y - hands.y) / T;
    const recent = this.log.filter(q => t - q.t < .15).map(q => q.p), now = average(recent);
    const calm = this.log.length > 5 && t - this.log[0].t > .7 && Math.max(...this.log.map(q => far(mid(q.p, 15, 16), hands))) < .07 * T;
    const ready = high < -.7 && far(p[15], p[16]) < .6 * T;
    if (this.phase === 'setup') {
      const shape = far(p[11], p[12]) / T, side = shape < .42;
      if (side !== (this.view === 'side')) return { state: 'free', text: this.view === 'side' ? 'Turn side-on to the phone, like in your video' : 'Face the phone, like in your video' };
      if (!ready) return { state: 'free', text: 'Take your setup, hands together' };
      if (this.at === 'address') { this.setup = now; this.phase = 'move'; return { state: 'free', text: 'Get into your setup' }; }
      if (!calm) return { state: 'free', text: 'Hold still for a second' };
      this.setup = average(this.log.map(q => q.p)); this.phase = 'move'; this.up = false; this.held = 0;
      return { state: 'free', text: HOLD_AT[this.at], say: this.reps ? null : HOLD_AT[this.at] };
    }
    if (this.phase === 'back') { // counted: wait until they leave the position
      if (this.at === 'impact') { this.phase = 'move'; this.up = false; return { state: 'free', text: HOLD_AT.impact }; } // same setup, new try
      if (this.at === 'address' ? !ready || offBy(this.id, valueOf(this.id, now, this), this.club) : ready) { this.phase = 'setup'; this.log = []; }
      return { state: 'free', text: this.at === 'address' ? 'Good. Step out, then set up again' : 'Good. Back to your setup' };
    }
    // move: has the body reached the position we want to look at?
    if (this.at === 'address') this.setup = now;
    const S = this.setup, lead = this.hand === 'left' ? 12 : 11, trail = 23 - lead, toward = (hands.x - sh.x) * Math.sign(S[lead].x - S[trail].x);
    // Hands up on the back side starts a try. From the front, hands up on the target side means the swing is over.
    if (high > -.3) this.up = this.view === 'side' || toward < 0 || (this.at === 'finish' && this.up);
    const there = { address: ready, top: high > -.6 && (this.view === 'side' || toward < 0), impact: this.up && far(hands, mid(S, 15, 16)) < .4 * T, finish: this.up && high > -.3 && toward > 0 }[this.at];
    if (!there) {
      this.held = 0; this.wrong = 0;
      if (this.at !== 'address' && ready && calm && !this.up && far(mid(p, 23, 24), mid(S, 23, 24)) > .25 * T) this.phase = 'setup'; // they moved to a new spot
      return { state: 'free', text: HOLD_AT[this.at] };
    }
    const off = offBy(this.id, valueOf(this.id, now, this), this.club);
    if (!off) {
      this.held += dt; this.wrong = 0;
      if (this.held < HOLD) return { state: 'right', text: 'That\'s it. Hold.', held: this.held / HOLD };
      this.held = 0; this.reps++; this.phase = 'back';
      return { state: 'right', text: 'Good', rep: true, held: 1 };
    }
    this.held = 0; this.wrong = (this.wrong || 0) + dt;
    const text = cue(this.id, off, this.hand); // say it only once they have stopped there
    return { state: 'wrong', text, say: this.wrong > .5 && t - (this.said ?? -9) > 4 ? (this.said = t, text) : null };
  }
}

export class Practice {
  constructor(video, canvas, s, issue, on) { Object.assign(this, { video, canvas, on, s, facing: 'user', coach: new Coach(s, issue), stage: { address: 0, top: 1, impact: 2, finish: 3 }[TEXT[issue.id].at] }); this.work = document.createElement('canvas'); }
  async start() {
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: this.facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    this.video.srcObject = this.stream; await this.video.play();
    this.ms = newClip(); this.t0 = performance.now(); this.coach.phase = 'setup'; this.coach.log = []; this.coach.last = null; this.coach.said = null;
    if (!this.running) { this.running = true; this.next(); }
  }
  async flip() { this.facing = this.facing === 'user' ? 'environment' : 'user'; await this.start(); }
  stop() { this.running = false; this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; }
  next() {
    if (!this.running) return;
    const go = () => { try { this.step(); } catch (e) { console.error(e); } this.next(); };
    this.video.requestVideoFrameCallback ? this.video.requestVideoFrameCallback(go) : requestAnimationFrame(go);
  }
  step() {
    const v = this.video, c = this.work, k = this.coach; if (!this.running || !v.videoWidth) return;
    fit(c, v.videoWidth, v.videoHeight); const { width: w, height: h } = c, t = (performance.now() - this.t0) / 1000;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    const lm = track(c, this.ms(t)), [msg, ok] = framing(lm), p = lm?.map(q => ({ x: q.x * w, y: q.y * h }));
    let r = { state: 'free', text: msg };
    // Raised hands may leave the picture, so only insist on good framing before the first setup.
    if (p && (ok || k.phase !== 'setup')) r = k.step(p, t);
    drawPractice(this.canvas, c, { ...k, w, h, mirror: this.facing === 'user' }, p, this.stage, { id: k.id, part: k.part, state: r.state });
    this.on({ ...r, reps: k.reps });
  }
}
