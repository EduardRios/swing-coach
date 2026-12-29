// The pictures of one swing, and how each moment is drawn on the big stage.
import { framesOf, updateSwing } from './store.js';
import { TEXT, tagFor } from './coaching.js';
import { LINE_SHORT, spotOf, drawFix, stageBox, centreOf, stageOf, yourPose, clubHeads } from './compare.js';

export const MOMENTS = [['address', 'Setup', 'At setup'], ['halfBack', 'Going back', 'Halfway back'], ['top', 'Top', 'At the top'], ['halfDown', 'Coming down', 'Halfway down'], ['impact', 'Hit', 'When you hit'], ['through', 'After', 'Just after the hit'], ['finish', 'Finish', 'At the finish']];
// What each moment means, for someone who has never had a lesson.
export const MEANS = { address: 'You stand ready. The club is behind the ball.', halfBack: 'Your front arm is level with the ground on the way up.', top: 'The highest point, just before you swing down.', halfDown: 'Your front arm is level with the ground on the way down.', impact: 'The club meets the ball.', through: 'Your arms swing on toward the target.', finish: 'The swing is over and you hold it.' };
export const when = id => MOMENTS.find(m => m[0] === TEXT[id].at)[2];
export const flagged = s => [s.main && !s.main.tune ? s.main : null, ...(s.leads || []), ...(s.rest || [])].filter(Boolean);

export async function openFilm(s, all = true) {
  const frames = await framesOf(s.id); if (!frames) return null;
  frames.forEach((f, i) => { f.club = s.shaft?.[i]; });
  const urls = [], imgs = [], has = frames.map((f, i) => f.jpg ? i : -1).filter(i => i >= 0), nearest = i => has.reduce((b, k) => Math.abs(k - i) < Math.abs(b - i) ? k : b, has[0]);
  const load = k => { if (!imgs[k]) { const i = imgs[k] = new Image(), u = URL.createObjectURL(frames[k].jpg); urls.push(u); i.src = u; } return imgs[k]; };
  if (all) has.forEach(load);
  const film = { frames, whole: has.length > frames.length * .8, seen: i => !!frames[i]?.jpg, close: () => urls.forEach(URL.revokeObjectURL),
    async picture(i) { if (!has.length) return null; const k = nearest(i); if (Math.abs(k - i) > 2) return null; try { const p = load(k); await p.decode(); return p; } catch { return null; } }, // no picture: the drawn body is shown on its own
    frame() { film.stage = stageBox(s, frames, Object.fromEntries([...flagged(s), ...(s.main?.tune ? [s.main] : [])].filter(x => s.marks[TEXT[x.id].at] != null).map(x => [x.id, TEXT[x.id]]))); film.heads = clubHeads(s, frames).map((p, i) => i > s.marks.impact + (s.marks.finish - s.marks.impact) / 2 ? undefined : p); film.wide = wide(s, film); } };
  film.frame(); return film;
}
// The club path needs more room than the body, so step back until all of it fits.
function wide(s, { stage: b, heads }) {
  const at = heads.filter(Boolean); if (!at.length) return b; const m = b.h * .03, x0 = Math.min(b.x, ...at.map(p => p.x - m)), x1 = Math.max(b.x + b.w, ...at.map(p => p.x + m)), y0 = Math.min(b.y, ...at.map(p => p.y - m)), y1 = Math.max(b.y + b.h, ...at.map(p => p.y + m)), k = Math.max((x1 - x0) / b.w, (y1 - y0) / b.h);
  return { x: (x0 + x1 - b.w * k) / 2, y: (y0 + y1 - b.h * k) / 2, w: b.w * k, h: b.h * k };
}
const CLOSE = { feet: 1.75, legs: 1.5, trailLeg: 1.6, leadLeg: 1.6, hips: 1.45, spine: 1.25, head: 1.65, shoulders: 1.35, leadArm: 1.35, arms: 1.25, club: 1.05 }; // how close the picture goes
// o: { mode: 'me' | 'pro' | 'club' | 'half', issue, m: 0 what you did .. 1 put right, parts: what to colour when no mistake is shown }
export async function paint(cv, s, film, i, o = {}) {
  const img = await film.picture(i), f = film.frames[i], stage = stageOf(s.marks, i), x = o.issue, t = x && TEXT[x.id], at = t && s.marks[t.at], here = i === at; if (o.stale?.()) return;
  if (o.mode === 'club') return drawFix(cv, s, f, img, stage, film.wide, { step: 'watch', heads: film.heads, i });
  if (o.mode === 'video') { // the coach's video: only you. zoom: 0 all of you .. 1 close to the part. look: the part to follow, good: a part that is right
    const W = Math.round(Math.max(386, Math.min(780, 880 * (o.shape || .5)))), b = film.stage, all = 1.26, z = 1 + (o.zoom || 0) * ((CLOSE[t?.part] || 1.2) - 1), h = b.h * all / z, bw = b.w * all / z * W / 780, f0 = film.frames[at ?? i];
    const body = x ? centreOf(s, f0, x.id, t.part, stageOf(s.marks, at)) : ((yourPose(s, f0) || s.setup)[23].x + (yourPose(s, f0) || s.setup)[24].x) / 2, spot = x ? spotOf(s, f0, t.part) : { x: body, y: b.y }, k = o.zoom || 0;
    const mid = body + (spot.x - body) * k, centre = bw < s.w ? Math.max(bw / 2, Math.min(s.w - bw / 2, mid)) : mid, y = b.y - b.h * .05 + (spot.y - h * .4 - b.y + b.h * .05) * k;
    return drawFix(cv, s, f, img, stage, { y, h, w: b.w * all / z }, { id: x?.id, part: t?.part, at: t?.at, soft: x && !x.sure, tag: '', line: x && LINE_SHORT[x.id], half: W, centre, m: o.m || 0, parts: o.good ? [{ part: o.good, kind: 'yes' }] : o.look ? [{ part: t.part, kind: 'look' }] : [], step: !x || o.look || o.good ? 'watch' : here ? o.m ? 'right' : 'wrong' : o.m ? 'move' : 'watch' });
  }
  if (!x) { const b = yourPose(s, f) || s.setup; return drawFix(cv, s, f, img, stage, film.stage, { step: 'watch', parts: o.parts || [], pair: o.mode === 'pro', centre: (b[23].x + b[24].x) / 2 }); }
  if (o.mode === 'half') return drawFix(cv, s, f, img, stage, film.stage, { id: x.id, part: t.part, at: t.at, soft: !x.sure, tag: '', half: o.wide || 386, centre: centreOf(s, film.frames[at], x.id, t.part, stageOf(s.marks, at)), step: !here ? 'watch' : x.dir ? 'wrong' : 'good' });
  const c = s.checks.find(k => k.id === x.id), soft = !x.sure, base = { id: x.id, part: t.part, at: t.at, soft, tag: x.tune ? 'You now' : tagFor(x.id, x.dir, c) };
  if (o.mode === 'pro') return drawFix(cv, s, f, img, stage, film.stage, { ...base, tag: '', pair: true, centre: centreOf(s, film.frames[at], x.id, t.part, stageOf(s.marks, at)), step: here ? 'wrong' : 'watch', off: false });
  drawFix(cv, s, f, img, stage, film.stage, { ...base, m: o.m || 0, tag: o.quiet ? '' : base.tag, step: here ? o.m ? 'right' : 'wrong' : o.m ? 'move' : 'watch' });
}
// A small picture of the swing at its main moment, kept with the swing.
export const thumbKey = s => `${s.v}-${s.main?.id}-${s.main?.dir}`;
export async function thumb(s, film) {
  if (s.thumb?.of === thumbKey(s)) return s.thumb.src;
  const own = !film; film ||= await openFilm(s, false); if (!film) return null;
  const cv = document.createElement('canvas'), out = document.createElement('canvas'), x = s.main; out.width = 320; out.height = 361;
  await paint(cv, s, film, x && s.marks[TEXT[x.id].at] != null ? s.marks[TEXT[x.id].at] : s.marks.top, { issue: x, quiet: true });
  out.getContext('2d').drawImage(cv, 0, 0, out.width, out.height); s.thumb = { of: thumbKey(s), src: out.toDataURL('image/jpeg', .8) };
  if (own) film.close(); await updateSwing(s).catch(() => {}); return s.thumb.src;
}
