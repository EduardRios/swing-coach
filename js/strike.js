// What a mistake does to the ball, drawn. Red is what can happen, green is what you want. Plays once.
import { el, svg } from './bits.js';

const word = (t, x, y, cls, anchor = 'middle') => { const e = svg('text', { x, y, class: cls, 'text-anchor': anchor }); e.textContent = t; return e; };
const BX = 210, G = 250, R = 17, BY = G - R; // the ball and the ground
const swing = (low, y) => `M${low - 175} ${y - 150} Q${low} ${y + 150} ${low + 175} ${y - 150}`; // lowest in the middle, at height y
const dip = (low, y) => `M${low - 52} ${y - 84} Q${low} ${y + 84} ${low + 52} ${y - 84}`; // the same, but only the lowest part
const GOOD = swing(BX + 8, BY + 3);
const PICTURE = {
  ground: { red: [swing(BX - 70, G + 8)], stop: .47, marks: () => [svg('path', { class: 'dirt', d: `M${BX - 92} ${G + 2}q22 -22 44 0M${BX - 88} ${G - 14}l-9 -14M${BX - 70} ${G - 18}v-17M${BX - 52} ${G - 14}l9 -14` }), word('Hits the ground', BX - 74, G + 40, 'no')] },
  top: { red: [swing(BX + 4, BY - R - 5)], stop: .5, marks: () => [svg('path', { class: 'hit', d: `M${BX - 14} ${BY - R - 14}l-9 -12M${BX} ${BY - R - 17}v-15M${BX + 14} ${BY - R - 14}l9 -12` }), word('Hits the top', BX, G + 40, 'no')] },
  vary: { many: true, red: [dip(BX - 78, G + 4), dip(BX + 2, BY - R - 4), dip(BX + 82, BY + 2)], stop: 1, marks: () => [word('Too early', BX - 86, G + 40, 'no'), word('Top', BX + 2, G + 40, 'no'), word('Too late', BX + 90, G + 40, 'no')] },
  slow: { fly: true, red: [`M80 ${BY} Q150 150 220 ${BY}`], good: `M80 ${BY} Q220 -20 360 ${BY}`, stop: 1, marks: () => [word('Shorter', 220, G + 40, 'no'), word('Further', 356, G + 40, 'yes')] },
  curve: { above: true, red: ['M210 300 Q190 170 330 60'], good: 'M210 300 L210 40', stop: 1, marks: () => [word('Curves away', 326, 40, 'no'), word('Straight', 196, 60, 'yes', 'end'), word('Seen from above', 210, 336, 'dimmed')] },
};
export function strike(kind, hand) {
  const p = PICTURE[kind], flip = hand === 'left' && !p.fly, good = svg('path', { class: 'p good', d: p.good || GOOD }), reds = p.red.map(d => svg('path', { class: 'p bad', d }));
  const at = p.above ? [210, 300] : p.fly ? [80, BY] : [BX, BY], ball = svg('circle', { class: 'golfball', cx: at[0], cy: at[1], r: R }), head = svg('path', { class: 'clubhead', d: 'M-13 -15h9l17 21q3 7 -5 7h-21z' }), marks = svg('g', { class: 'marks' }, ...p.marks());
  const words = p.fly || p.above || p.many ? [] : [word('Correct', 392, 118, 'yes', 'end')];
  const g = svg('g', {}, p.above ? '' : svg('path', { class: 'floor', d: `M-900 ${G}H1300V1500H-900z` }), p.many ? '' : good, ...reds, ball, ...(p.fly || p.above ? [] : [head]), marks, ...words);
  if (flip) { g.setAttribute('transform', 'translate(420 0) scale(-1 1)'); g.querySelectorAll('text').forEach(t => { const x = +t.getAttribute('x'), a = t.getAttribute('text-anchor'); t.setAttribute('transform', 'scale(-1 1)'); t.setAttribute('x', -x); if (a !== 'middle') t.setAttribute('text-anchor', a === 'end' ? 'start' : 'end'); }); }
  const box = svg('svg', { viewBox: '0 0 420 350', role: 'img', class: 'strike', 'aria-label': { ground: 'The club touches the ground before the ball', top: 'The club touches the top of the ball', vary: 'The club comes down in a different place each time', slow: 'The ball flies less far', curve: 'The ball curves away' }[kind] }, g);
  async function play(move) { // the club or the ball follows each red line, once. move(ms, f): from the video, which can pause it
    const thing = p.fly || p.above ? ball : head, len = reds.map(r => r.getTotalLength()), each = p.red.length > 1 ? 900 : 1300; marks.style.opacity = 0; reds.forEach((r, k) => { r.style.strokeDasharray = `${len[k]}`; r.style.strokeDashoffset = len[k]; });
    const put = (k, q) => { const l = len[k] * q, a = reds[k].getPointAtLength(l), b = reds[k].getPointAtLength(Math.min(len[k], l + 1)), z = reds[k].getPointAtLength(Math.max(0, l - 1)); reds[k].style.strokeDashoffset = len[k] - l; if (thing === ball) { ball.setAttribute('cx', a.x); ball.setAttribute('cy', a.y); } else head.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y - z.y, b.x - z.x) * 180 / Math.PI * .6})`); };
    for (const k of reds.keys()) if (!await move(each, q => put(k, q * (reds.length > 1 ? 1 : p.stop)))) return false;
    marks.style.opacity = 1; return true;
  }
  return { box: el('div', 'ballpic', box), play };
}
