// Did it change? One mistake, held against the same mistake in an earlier swing.
import { el, icon, I, small, dayOf, clock } from './bits.js';
import { TEXT, words } from './coaching.js';
import { alike } from './engine.js';
import { openFilm, paint } from './film.js';

// Two readings of the very same swing can differ by about half a step. A change has to be bigger than that to count.
const real = id => id.startsWith('club') ? 1.2 : .75, seen = (s, id) => s.checks.find(c => c.id === id && c.status !== 'unsure');
export function compareTwo(then, now, id, dir) {
  const a = seen(then, id), b = seen(now, id); if (!a || !b) return null;
  const far = c => c.dir === dir ? c.over : 0, gain = far(a) - far(b);
  const kind = b.dir && b.dir !== dir && b.over >= real(id) ? 'other' : gain >= real(id) ? b.dir ? 'better' : 'fixed' : gain <= -real(id) ? 'worse' : 'same';
  return { then, now, id, dir, a, b, kind };
}
// What you were working on last time, and how it looks now. Without a mistake last time: today's mistake against last time.
export function sinceLast(s) {
  const was = alike(s).filter(q => q.id < s.id).at(-1); if (!was) return null;
  for (const x of [was.main, s.main]) if (x && !x.tune) { const r = compareTwo(was, s, x.id, x.dir); if (r) return r; }
  return null;
}
export const firstWith = (s, id) => alike(s).find(q => q.id < s.id && seen(q, id));
export const lastWith = (s, id) => alike(s).filter(q => q.id < s.id && seen(q, id)).at(-1);

export const SAY = { fixed: 'Yes, right this time', better: 'Better, but not there yet', same: 'About the same', worse: 'No, further off this time', other: 'No, now too far the other way' };
export const TONE = { fixed: 'yes', better: 'yes', same: 'maybe', worse: 'no', other: 'no' };
export const about = r => words(r.id, r.dir, r.now.hand).title;
export const dated = s => `${dayOf(s.id)}, ${clock(s.id)}`;

// The same mistake on both bodies, side by side. Tap to see it large.
export function changeCard(r, open) {
  const half = (s, c, name) => { const cv = el('canvas'); openFilm(s, false).then(async f => { if (!f) return; await paint(cv, s, f, s.marks[TEXT[r.id].at], { mode: 'half', wide: 600, issue: { id: r.id, dir: c.dir, sure: c.status === 'bad' } }); f.close(); }).catch(console.error); return el('span', 'side', cv, el('small', '', name)); };
  const b = el('button', 'change', el('span', 'two', half(r.then, r.a, dated(r.then)), half(r.now, r.b, 'This swing')), el('span', 'told', el('b', TONE[r.kind], SAY[r.kind]), el('span', '', `The mistake: ${small(about(r))}`), icon(I.next))); b.onclick = open; return b;
}
