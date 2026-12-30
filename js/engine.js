// From a filmed clip to a judged swing. Every swing is read three times and the readings are merged.
import { analyseSwing, findSwings, swingFromMarks } from './analysis.js';
import { combine, advise, spoken } from './advice.js';
import { steady, steadyFrames } from './steady.js';
import { findClub, tidy } from './club.js';
import { readAgain, WAYS } from './reads.js';
import { yourPose } from './compare.js';
import { allSwings, saveSwing, updateSwing, framesOf, readsOf } from './store.js';

export const VERSION = 6; // raise this when the coaching changes. Every saved swing is judged again from its body points, also when its video is gone.
export let swings = [];
const nap = ms => new Promise(r => setTimeout(r, ms)), middle = a => a.sort((x, y) => x - y)[a.length >> 1];

// The middle of all readings, point by point. One odd reading no longer moves you.
function merge(list) {
  return list[0].map((_, i) => { const q = list.map(r => r[i]).filter(Boolean); if (q.length * 2 <= list.length) return null;
    return q[0].map((_, p) => { const v = k => q.length > 2 ? middle(q.map(l => l[p][k])) : q.reduce((s, l) => s + l[p][k], 0) / q.length; return { x: +v('x').toFixed(4), y: +v('y').toFixed(4), visibility: +v('visibility').toFixed(2) }; }); });
}
const near = (frames, w, h, realtime, impact, slack) => findSwings(frames, w, h, realtime).filter(s => Math.abs(s.impact - impact) < slack).sort((a, b) => Math.abs(a.impact - impact) - Math.abs(b.impact - impact))[0];
const isClub = c => c.id.startsWith('club');

export async function readSwing(clip, { source, club, who, session, onStage = () => {} }) {
  for (let i = 0; i < 40 && clip.frames.some(f => !f.jpg); i++) await nap(25); // pictures are encoded in the background; wait for the last few
  const { w, h, realtime } = clip, frames = clip.frames; let moved = false;
  onStage('read', .05);
  const cam = await steady(frames, w, h, clip.swing.address, 0, frames.length - 1).catch(e => { console.error(e); return { ok: false, shake: 0 }; });
  if (!(cam.ok && cam.shake > .006)) { for (const f of frames) delete f.cam; moved = !cam.ok && cam.shake > .02; } // clearly moved, but could not be followed
  const reads = [frames.map(f => f.lm)];
  for (const [k, way] of WAYS.entries()) { reads.push(await readAgain(frames, w, h, way, p => onStage('read', (k + p) / WAYS.length))); await nap(0); }
  merge(reads).forEach((lm, i) => { frames[i].lm = lm; });
  const flat = steadyFrames(frames, w, h), slack = realtime ? 8 : 12, swing = near(flat, w, h, realtime, clip.swing.impact, slack) || { ...clip.swing, setup: swingFromMarks(flat, w, h, clip.swing)?.setup || clip.swing.setup };
  const { setup, ...marks } = swing;
  const s = { id: Math.max(Date.now(), (swings.at(-1)?.id || 0) + 1), session, source, club, who, w, h, marks, setup, realtime, moved };
  s.shaft = []; s.shaft2 = []; judge(s, frames, reads);
  if (!moved) { onStage('club', 0); await nap(20); // the club is looked for twice as well: around the merged body and around the first reading
    let small; const look = async lms => { const r = await findClub(frames, frames.map((f, i) => { const { club: _, ...x } = f; return yourPose(s, { ...x, lm: lms ? lms[i] : f.lm }); }), w, h, s, small); small = r.small; return tidy(r.club, s); };
    s.shaft = await look().catch(e => { console.error(e); return []; }); onStage('club', .5); s.shaft2 = await look(reads[0]).catch(() => []); }
  onStage('judge', 0); judge(s, frames, reads); swings.push(s);
  let saved = true; await saveSwing(s, frames, reads).catch(e => { console.error(e); saved = false; });
  return { s, frames, saved };
}

// frames: merged body points with camera movement still in them. reads: body points per reading.
export function judge(s, frames, reads) {
  const measure = (lms, shaft, own) => {
    const flat = steadyFrames(lms ? frames.map((f, i) => ({ ...f, lm: lms[i] })) : frames, s.w, s.h);
    const sw = own && near(flat, s.w, s.h, s.realtime, s.marks.impact, 6) || { ...s.marks, setup: lms ? swingFromMarks(flat, s.w, s.h, s.marks)?.setup || s.setup : s.setup };
    return analyseSwing(flat, s.w, s.h, sw, s.realtime, s.moved, s.club, shaft?.length ? shaft.slice() : null);
  };
  const best = measure(null, s.shaft), list = reads.length ? reads.map((lms, k) => measure(lms, k ? null : s.shaft2, true)) : [best]; // each reading finds its own moments
  const same = list.filter(r => r.view === best.view && r.hand === best.hand), body = (same.length ? same : [best]).map(r => r.checks.filter(c => !isClub(c)));
  const known = best.checks.filter(isClub), club = [known, ...(s.shaft2?.length && same.includes(list[0]) ? [list[0].checks.filter(c => known.some(k => k.id === c.id))] : [])]; // only moments the pictures below really have
  Object.assign(s, { view: best.view, hand: best.hand, notes: best.notes, plane: best.plane, checks: [...combine(body, s.club), ...combine(club, s.club, true)], readings: body.length });
  if (same.length < list.length) s.notes.push('My readings of this swing disagree on where the camera stood, so trust it less.');
  delete s.marks.halfBack; delete s.marks.halfDown; delete s.marks.through; Object.assign(s.marks, best.half);
  decide(s); s.v = VERSION;
}
// The swings that can be held against this one: same side, club and golfer. This swing is one of them.
export const alike = s => swings.filter(x => x.view === s.view && x.club === s.club && x.who === s.who && x.hand === s.hand && x.v === VERSION);
export const before = s => alike(s).filter(x => x.id < s.id).slice(-9);
export function decide(s) { Object.assign(s, advise(s.checks, { hand: s.hand, earlier: before(s), club: s.club, wrong: s.wrong || [] })); s.say = spoken(s); }

export async function load() {
  swings = await allSwings();
  for (const s of swings.filter(x => x.v !== VERSION)) {
    try { const f = await framesOf(s.id), r = await readsOf(s.id); if (!f) continue; judge(s, f, r.map(q => q.map(x => x.lm))); delete s.thumb; await updateSwing(s); }
    catch (e) { console.warn('kept with its old advice', s.id, e); } // never dropped
  }
}
export const forget = id => { swings = swings.filter(s => s.id !== id); };
export async function reload() { swings = []; await load(); }
