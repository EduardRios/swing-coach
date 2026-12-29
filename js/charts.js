// Where you are against the pros, as one bar.
import { el } from './bits.js';
import { rangeOf } from './reference.js';
import { ENDS } from './coaching.js';

// Green is where most pros are, the thin mark is the middle pro, the round mark is you.
export function gauge(c, club) {
  const r = rangeOf(c.id, club), open = Math.abs(r.good[1]) > 900, hi = open ? r.typical + (r.typical - r.good[0]) * .9 : r.good[1], lo = r.good[0], pad = (hi - lo) * .45;
  const a = Math.min(lo - pad, c.value - pad * .3), b = Math.max(hi + (open ? 0 : pad), c.value + pad * .3), pc = v => (v - a) / (b - a) * 100;
  const zone = el('span', 'zone'), mid = el('span', 'mid'), you = el('span', `you ${c.status === 'good' || c.status === 'rough' ? 'yes' : c.status === 'bad' ? 'no' : 'warnish'}`), [low, high] = ENDS[c.id] || ['', ''];
  zone.style.left = `${pc(lo)}%`; zone.style.width = `${(open ? 100 : pc(hi)) - pc(lo)}%`; mid.style.left = `${pc(r.typical)}%`; you.style.left = `${pc(c.value)}%`;
  const e = el('div', 'gauge', el('div', 'rail', zone, mid, you), el('div', 'ends', el('span', '', low), el('span', '', high))); e.setAttribute('role', 'img');
  e.setAttribute('aria-label', c.status === 'good' || c.status === 'rough' ? 'You are inside the range of the pros' : `You are outside the range of the pros, on the "${c.dir === 'low' ? low : high}" side`); return e;
}
