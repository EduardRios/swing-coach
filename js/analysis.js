// Pure maths: body points in, swing phases and checks out. No camera or screen code here.
import { rangeOf } from './reference.js';
import { TEXT } from './coaching.js';
import { withClub, clubAngle, HEAD } from './club.js';

const L = { ear: 7, sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27, heel: 29, toe: 31 };
const R = { ear: 8, sh: 12, el: 14, wr: 16, hip: 24, kn: 26, an: 28, heel: 30, toe: 32 };
// Right-handed golfer: left side leads. analyseSwing() works out which one you are.

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const deg = r => r * 180 / Math.PI;
const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
function angle(a, b, c) {
  const u = { x: a.x - b.x, y: a.y - b.y }, v = { x: c.x - b.x, y: c.y - b.y };
  return deg(Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1)))));
}

// Turn 0..1 landmarks into pixels, so angles are not skewed by the video shape.
const px = (lm, w, h) => lm.map(p => ({ x: p.x * w, y: p.y * h, v: p.visibility ?? 1 }));
const hands = p => mid(p[L.wr], p[R.wr]);
const shoulders = p => mid(p[L.sh], p[R.sh]);
const hips = p => mid(p[L.hip], p[R.hip]);
const head = p => mid(p[L.ear], p[R.ear]);
const torsoLen = p => dist(shoulders(p), hips(p));

function blend(list, fn) { // point-by-point average or median of several poses
  return list[0].map((_, i) => ({ x: fn(list.map(p => p[i].x)), y: fn(list.map(p => p[i].y)), v: mean(list.map(p => p[i].v)) }));
}

const STILL = 0.012; // hand movement, in torso lengths, that still counts as standing at setup
// Measured against 502 pro swings where people marked the moments by hand: with these two, the hit is within one picture in 98% and there is no lean to early or late.
const LATE = 0.08;     // the hit comes this much of the downswing after the hands pass closest to where they started
const PLATEAU = 0.01;  // hands this close to their highest point still count as the top, in torso lengths
const HIGH = -0.3, LOW = -0.7; // hand height relative to shoulders, in torso lengths

// The moments when the hands are up, for a first quick look through a long video.
export function handsUp(frames, w, h) { return frames.filter(f => { if (!f.lm) return false; const p = px(f.lm, w, h); return (shoulders(p).y - hands(p).y) / (torsoLen(p) || 1) > HIGH - .1; }).map(f => f.t); }

// Find every swing: hands low, up (backswing), low (impact), up (finish).
// frames: [{t: seconds, lm: 33 points or null}]. realtime=false for slow-motion uploads.
export function findSwings(frames, w, h, realtime = true) {
  const idx = [], P = [];
  frames.forEach((f, i) => { if (f.lm) { idx.push(i); P.push(px(f.lm, w, h)); } });
  if (P.length < 8) return [];
  const T = median(P.map(torsoLen)) || 1;
  const t = idx.map(i => frames[i].t);
  const raw = P.map(p => (shoulders(p).y - hands(p).y) / T);
  const H = raw.map((_, i) => median(raw.slice(Math.max(0, i - 1), i + 2)));

  const segs = []; // stretches with the hands up, separated by a real dip
  let dipped = true;
  H.forEach((v, i) => {
    if (v > HIGH) { if (dipped) segs.push([i, i]); else segs[segs.length - 1][1] = i; dipped = false; }
    else if (v < LOW || raw[i] < LOW + .1) dipped = true; // at 30 pictures a second the hands are low for only two of them
  });

  const out = [];
  for (let k = 0; k + 1 < segs.length; k++) {
    const [a0, a1] = segs[k], [b0, b1] = segs[k + 1];
    let peak = a0;
    for (let i = a0; i <= a1; i++) if (H[i] > H[peak]) peak = i;
    let top = peak;
    for (let i = peak; i <= a1; i++) if (H[i] >= H[peak] - PLATEAU) top = i;

    const from = k ? segs[k - 1][1] + 1 : 0;
    let level = Infinity;
    for (let i = from; i < a0; i++) if (!realtime || t[a0] - t[i] < 6) level = Math.min(level, H[i]);
    if (!(level < LOW)) continue; // never saw the setup
    let s = a0;
    while (s > from && H[s] > level + 0.12) s--;
    const span = t[top] - t[s];
    // Setup = the last moment the hands were still before they set off.
    let addr = null, calm = Infinity;
    for (let e = s; e >= from && t[e] >= t[s] - 1.5 * span; e--) {
      const win = [];
      for (let i = e; i >= from && t[i] >= t[e] - 0.2 * span; i--) win.unshift(i);
      if (addr && win.length < addr.length * 0.6) break; // ran out of video
      const moved = Math.max(...win.map(i => dist(hands(P[i]), hands(P[e])))) / T;
      if (moved < calm) { calm = moved; addr = win; }
      if (moved < STILL) break;
    }
    const setup = blend(addr.map(i => P[i]), median);
    const setHands = hands(setup);
    const still = addr[addr.length - 1];
    let start = still;
    for (let i = still; i < top; i++) if (dist(hands(P[i]), setHands) < 0.12 * T) start = i;

    let impact = a1;
    let best = Infinity;
    for (let i = a1; i <= b0; i++) { const d = dist(hands(P[i]), setHands); if (d < best) { best = d; impact = i; } }

    // Your hands pass the ball a moment before the club gets there. Work out when they were closest, between two pictures, and add that moment.
    if (impact > a1 && impact < b0) {
      const [x, y, z] = [-1, 0, 1].map(j => dist(hands(P[impact + j]), setHands)), bend = x + z - 2 * y, part = bend > 0 ? Math.max(-.5, Math.min(.5, (x - z) / (2 * bend))) : 0;
      const hit = t[impact] + part * (part > 0 ? t[impact + 1] - t[impact] : t[impact] - t[impact - 1]) + LATE * (t[impact] - t[top]);
      while (impact < b0 && Math.abs(t[impact + 1] - hit) < Math.abs(t[impact] - hit)) impact++;
    }

    const back = t[top] - t[start], down = t[impact] - t[top];
    if (t[b0] - t[a1] > Math.max(back, 0.1)) continue; // too slow through the ball: not a swing
    if (realtime && (down < 0.08 || down > 1.2 || back > 4)) continue;
    if (dist(setup[L.wr], setup[R.wr]) > 0.6 * T) continue; // hands not together on a club

    let hi = b0;
    for (let i = b0; i <= b1; i++) if (H[i] > H[hi]) hi = i;
    let finish = hi;
    for (let i = hi; i <= b1; i++) if (t[i] <= t[hi] + 0.5 * back) finish = i;

    out.push({
      address: idx[still], start: idx[start], top: idx[top], impact: idx[impact], finish: idx[finish],
      from: idx[addr[0]], back, down, downFrames: impact - top, setup, torso: T,
    });
    k++; // these two stretches are used up
  }
  return out;
}

// Build a swing from known phase positions (used by the study, where people marked them by hand).
export function swingFromMarks(frames, w, h, m) {
  const near = [];
  for (let i = m.address - 2; i <= m.address; i++) if (frames[i]?.lm) near.push(px(frames[i].lm, w, h));
  if (!near.length || [m.top, m.impact, m.finish].some(i => !frames[i]?.lm)) return null;
  const setup = blend(near, median);
  return { ...m, start: m.address, from: m.address, setup, torso: torsoLen(setup), downFrames: 99,
    back: frames[m.top].t - frames[m.address].t, down: frames[m.impact].t - frames[m.top].t };
}

// These compare positions across the picture, so a moving phone ruins them.
const NEEDS_STILL = ['headSide', 'headFront', 'headUpS', 'headUpF', 'headAhead', 'hipSway', 'hipShift', 'hipsToBall', 'finishWeight'];

export function grade(id, value, sure, club) {
  const r = rangeOf(id, club), t = TEXT[id];
  if (!r.good) return { id, value, status: 'good', dir: null, over: 0, severity: 0, lean: 0 }; // study is still being built
  const dir = value < r.good[0] && t.low ? 'low' : value > r.good[1] && t.high ? 'high' : null;
  let over = 0;
  if (dir === 'low') over = (r.good[0] - value) / Math.max(1e-6, r.good[0] - r.ok[0]);
  if (dir === 'high') over = (value - r.good[1]) / Math.max(1e-6, r.ok[1] - r.good[1]);
  const status = !sure ? 'unsure' : !dir ? 'good' : over <= 1 ? 'warn' : 'bad';
  // How far toward the edge of the pro range you are, for picking what to sharpen when nothing is wrong.
  const side = value < r.typical ? 'low' : 'high', edge = side === 'low' ? r.good[0] : r.good[1];
  const lean = t[side] && Math.abs(edge) < 900 ? Math.min(1, Math.abs(value - r.typical) / Math.max(1e-6, Math.abs(edge - r.typical))) : 0;
  return { id, value, status, dir, side, lean: +lean.toFixed(2), typical: r.typical, over: +over.toFixed(3), severity: sure ? Math.min(over, 4) * r.weight : 0 };
}

// One measurement of one body position p, compared with the setup position. Used for finished swings and for live practice.
export function valueOf(id, p, { hand, setup: A, plane = null }) {
  const LEAD = hand === 'left' ? R : L, TRAIL = hand === 'left' ? L : R, T = torsoLen(A);
  const face = hand === 'left' ? -1 : 1; // side view: the ball is on the right of the picture for a right-hander
  const target = Math.sign(A[LEAD.sh].x - A[TRAIL.sh].x) || 1; // front view: which way the ball goes
  const lean = q => { const s = shoulders(q), k = hips(q); return deg(Math.atan2((s.x - k.x) * face, k.y - s.y)); };
  const spin = (a, b) => (((a - b) % 360 + 540) % 360 - 180) * target; // plus = turned the way the club goes back
  const line = (a, b) => deg(Math.atan2(b.y - a.y, b.x - a.x));
  const knee = q => angle(q[TRAIL.hip], q[TRAIL.kn], q[TRAIL.an]), arm = q => angle(q[LEAD.sh], q[LEAD.el], q[LEAD.wr]);
  switch (id) {
    case 'setupSpine': return lean(p);
    case 'setupKnee': return knee(p);
    case 'spineTop': case 'spineImpact': return lean(p) - lean(A);
    case 'trailKnee': return knee(p) - knee(A);
    case 'armHang': return (hands(p).x - shoulders(p).x) * face / T;
    case 'handsTopS': case 'handsTopF': return (shoulders(p).y - hands(p).y) / T;
    case 'headUpS': case 'headUpF': return (head(A).y - head(p).y) / T;
    case 'headSide': case 'headFront': return dist(head(p), head(A)) / T;
    case 'hipsToBall': return (hips(p).x - hips(A).x) * face / T;
    case 'stance': return Math.abs(p[L.an].x - p[R.an].x) / dist(p[L.sh], p[R.sh]);
    // Turning makes your shoulders look narrower from the front. That gives a rough angle.
    case 'turn': return deg(Math.acos(Math.min(1, Math.abs(p[L.sh].x - p[R.sh].x) / Math.abs(A[L.sh].x - A[R.sh].x))));
    case 'headAhead': return (head(p).x - head(A).x) * target / T;
    case 'hipSway': return -(hips(p).x - hips(A).x) * target / T;
    case 'hipShift': return (hips(p).x - hips(A).x) * target / T;
    case 'armImpact': case 'leadArm': case 'armAfter': return arm(p);
    case 'leadKnee': return angle(p[LEAD.hip], p[LEAD.kn], p[LEAD.an]);
    case 'tiltTop': { const s = shoulders(p), k = hips(p); return deg(Math.atan2((s.x - k.x) * target, k.y - s.y)); } // plus = leaning to where the ball goes
    // The club.
    case 'clubSet': case 'clubLag': return p[HEAD] ? spin(clubAngle(p), line(p[LEAD.sh], p[LEAD.wr])) : NaN; // bend between front arm and club
    case 'clubTop': return p[HEAD] ? spin(clubAngle(p), target > 0 ? 0 : 180) : NaN; // against level with the ground
    case 'clubPlane': return p[HEAD] && plane != null ? (((clubAngle(p) - plane - 180) % 360 + 540) % 360 - 180) * (Math.cos(plane * Math.PI / 180) > 0 ? 1 : -1) : NaN; // against its own angle at setup, plus = steeper
    case 'finishWeight': return (hips(p).x - A[TRAIL.an].x) / (A[LEAD.an].x - A[TRAIL.an].x); // against where the feet stood at setup
  }
  return NaN;
}
// 'low' or 'high' when a value is outside what the pros do, null when it is fine.
export function offBy(id, v, club) { const r = rangeOf(id, club), t = TEXT[id]; return !r.good ? null : v < r.good[0] && t.low ? 'low' : v > r.good[1] && t.high ? 'high' : null; }

// Measure one swing found by findSwings().
// moved: true when the phone moved and that could not be cancelled out.
export function analyseSwing(frames, w, h, sw, realtime = true, moved = false, club = 'iron', shaft = null) {
  const at = i => { // steady the pose with its direct neighbours
    const near = [i - 1, i, i + 1].map(j => frames[j]).filter(f => f && f.lm).map(f => px(f.lm, w, h));
    return blend(near, mean);
  };
  const A = sw.setup, top = at(sw.top), imp = at(sw.impact), fin = at(sw.finish);
  const T = torsoLen(A) || sw.torso;
  const ratio = dist(A[L.sh], A[R.sh]) / T;
  const view = ratio < 0.42 ? 'side' : 'front';
  const notes = [];
  const face = Math.sign(mean([A[L.toe].x - A[L.heel].x, A[R.toe].x - A[R.heel].x])) || 1; // side view: which way the ball is
  // From behind, a right-hander faces the right of the picture. From the front, the hands go up on the back side.
  const chest = shoulders(top).x;
  const hand = view === 'side' ? (face > 0 ? 'right' : 'left')
    : Math.sign(hands(top).x - chest) === Math.sign(A[R.sh].x - A[L.sh].x) ? 'right' : 'left';
  const LEAD = hand === 'right' ? L : R, TRAIL = hand === 'right' ? R : L;
  if (view === 'side' && hand === 'left') notes.push('You look left-handed from here. If you are right-handed, the phone is on the wrong side: put it behind you, pointing where the ball will go.');
  if (ratio > 0.32 && ratio < 0.52) notes.push('The camera looks like it is at a diagonal. Put it straight behind you or straight in front, or the numbers will be off.');

  const seen = (poses, pts) => mean(poses.flatMap(p => pts.map(i => p[i].v))) > 0.55;
  const enough = sw.downFrames >= 4; // too few frames on the way down = impact is a guess
  if (!enough) notes.push('Too few frames in the downswing to judge impact. Try more light, or upload a slow-motion video.');
  const checks = [], half = {}; // half: the moments in between, found on the way
  if (moved) notes.push('The phone moved too much to judge head and hip movement. Ask the person filming to stand still and not follow the club.');
  const add = (id, v, ok) => { if (Number.isFinite(v)) checks.push(grade(id, v, ok && !(moved && NEEDS_STILL.includes(id)), club)); };

  let headMax = 0;
  const c = { hand, view, setup: A };
  for (let i = sw.start; i <= sw.impact; i++) if (frames[i].lm) headMax = Math.max(headMax, dist(head(px(frames[i].lm, w, h)), head(A)) / T);
  const val = (id, p) => valueOf(id, p, c);

  if (view === 'side') {
    const core = [TRAIL.sh, TRAIL.hip], leg = [TRAIL.hip, TRAIL.kn, TRAIL.an];
    add('setupSpine', val('setupSpine', A), seen([A], core));
    add('setupKnee', val('setupKnee', A), seen([A], leg));
    add('spineTop', val('spineTop', top), seen([A, top], core));
    add('trailKnee', val('trailKnee', top), seen([A, top], leg));
    add('spineImpact', val('spineImpact', imp), enough && seen([A, imp], core));
    add('armHang', val('armHang', A), seen([A], [TRAIL.sh, TRAIL.wr]));
    add('handsTopS', val('handsTopS', top), seen([top], [TRAIL.sh, TRAIL.wr]));
    add('headUpS', val('headUpS', imp), enough && seen([A, imp], [TRAIL.ear]));
    add('hipsToBall', val('hipsToBall', imp), enough && seen([A, imp], [TRAIL.hip]));
    add('headSide', headMax, seen([A, top, imp], [TRAIL.ear]));
  } else {
    add('stance', val('stance', A), seen([A], [L.an, R.an, L.sh, R.sh]));
    add('headFront', headMax, seen([A, top, imp], [L.ear, R.ear]));
    add('turn', val('turn', top), seen([A, top], [L.sh, R.sh]));
    add('handsTopF', val('handsTopF', top), seen([top], [L.wr, R.wr]));
    add('headUpF', val('headUpF', imp), enough && seen([A, imp], [L.ear, R.ear]));
    add('headAhead', val('headAhead', imp), enough && seen([A, imp], [L.ear, R.ear]));
    add('armImpact', val('armImpact', imp), enough && seen([imp], [LEAD.sh, LEAD.el, LEAD.wr]));
    add('hipSway', val('hipSway', top), seen([A, top], [L.hip, R.hip]));
    add('leadArm', val('leadArm', top), seen([top], [LEAD.sh, LEAD.el, LEAD.wr]));
    add('hipShift', val('hipShift', imp), enough && seen([A, imp], [L.hip, R.hip]));
    add('finishWeight', val('finishWeight', fin), seen([fin], [L.hip, R.hip, LEAD.an]));
    add('tiltTop', val('tiltTop', top), seen([top], [L.sh, R.sh, L.hip, R.hip]));
    add('leadKnee', val('leadKnee', imp), enough && seen([imp], [LEAD.hip, LEAD.kn, LEAD.an]));
    // Just after the hit: the first moment the front hand comes back up toward the shoulder.
    for (let i = sw.impact + 1; i <= sw.finish; i++) { if (!frames[i]?.lm) continue; const p = px(frames[i].lm, w, h); if (p[LEAD.wr].y > p[LEAD.sh].y + .35 * T) continue;
      half.through = i; const q = at(i); add('armAfter', val('armAfter', q), enough && seen([q], [LEAD.sh, LEAD.el, LEAD.wr])); break; }
  }
  // The club: only judged where it was clearly seen.
  if (view === 'front' && shaft && !moved) {
    const P = i => frames[i]?.lm ? withClub(px(frames[i].lm, w, h), shaft[i], T) : null;
    const tilt = i => { const p = P(i); return p ? deg(Math.asin((p[LEAD.sh].y - p[LEAD.wr].y) / dist(p[LEAD.sh], p[LEAD.wr]))) : NaN; }; // front arm against level, minus = still below
    const level = (a, b, slack) => { let best = null, off = slack; for (let i = a; i <= b; i++) if (shaft[i] && !shaft[i][3] && Math.abs(tilt(i)) < off) { off = Math.abs(tilt(i)); best = i; } return best; };
    // A short backswing barely gets the arm level. Then "halfway" is really the top, and the pros can't be compared there.
    const set = level(sw.start, Math.floor(sw.top - .12 * (sw.top - sw.start)), 14), lag = level(Math.ceil(sw.top + .2 * (sw.impact - sw.top)), sw.impact - 1, 16);
    const put = (id, i) => { const p = i != null && P(i); if (p?.[HEAD]) add(id, val(id, p), true); };
    if (set != null) { half.halfBack = set; put('clubSet', set); }
    const near = [0, -1, 1, -2, 2, -3, 3].map(d => sw.top + d).find(i => shaft[i]);
    if (near != null) { shaft[sw.top] ||= shaft[near]; put('clubTop', sw.top); } // the club hardly moves at the top
    if (lag != null && enough) { half.halfDown = lag; put('clubLag', lag); }
  }
  // From the side: the angle of the club halfway down, against its angle at setup. That also cancels part of the camera angle.
  let plane = null;
  if (view === 'side' && shaft && !moved) {
    const at = []; for (let i = Math.max(0, sw.address - 4); i <= sw.start + 1; i++) if (shaft[i] && !shaft[i][3]) at.push(shaft[i][0]);
    if (at.length > 2) c.plane = plane = at.sort((a, b) => a - b)[at.length >> 1];
    let lag = null, off = .2; for (let i = sw.top + 1; i < sw.impact; i++) if (shaft[i] && !shaft[i][3] && frames[i]?.lm) { const p = px(frames[i].lm, w, h), k = Math.abs(p[LEAD.sh].y - p[LEAD.wr].y) / T; if (k < off) { off = k; lag = i; } }
    if (plane != null && lag != null && enough) { half.halfDown = lag; add('clubPlane', val('clubPlane', withClub(px(frames[lag].lm, w, h), shaft[lag], T)), true); }
  }
  // Slowed-down uploads have no trustworthy clock, so tempo only counts at real speed.
  if (realtime || (sw.down > 0.15 && sw.down < 0.45)) add('tempo', sw.back / sw.down, enough && sw.downFrames / sw.down >= 45); // below 45 fps the same swing gives very different answers

  return { view, hand, notes, checks, half, plane, fps: sw.down > 0 ? sw.downFrames / sw.down : 0 };
}
