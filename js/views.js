// Where to put the phone, drawn from above.
import { el, svg } from './bits.js';

const from = (label, me, phone, cone, arrow, at) => svg('svg', { viewBox: '0 0 160 136', role: 'img', 'aria-label': label }, svg('path', { class: 'see', d: cone }), svg('circle', { class: 'me', cx: me[0], cy: me[1], r: 15 }), svg('path', { class: 'stick', d: `M${me[0]} ${me[1] + 14}v20` }), svg('circle', { class: 'b', cx: me[0], cy: me[1] + 38, r: 4 }), svg('path', { class: 'aim', d: arrow }), svg('rect', { class: 'phone', ...phone, rx: 3 }), word('You', me[0], me[1] + 4.5, 'w'), word('Phone', ...at));
const word = (t, x, y, cls = '') => { const e = svg('text', { x, y, class: cls }); e.textContent = t; return e; };
export const views = brief => el('div', 'where', el('div', 'views',
  el('figure', '', from('Front view, seen from above', [80, 32], { x: 68, y: 104, width: 24, height: 10 }, 'M80 106 38 16h84z', 'M92 70h48m-9-6 9 6-9 6', [80, 129]), el('figcaption', '', el('b', '', 'Front'), 'In front of you, at your chest.')),
  el('figure', '', from('Side view, seen from above', [84, 36], { x: 14, y: 50, width: 10, height: 24 }, 'M24 62 120 12v98z', 'M96 74h48m-9-6 9 6-9 6', [22, 90]), el('figcaption', '', el('b', '', 'Side'), 'Behind you, looking where the ball will go.'))),
  el('p', 'dim', 'Seen from above. The green arrow is where the ball will go.'),
  el('ul', 'plain', ['Phone upright, at hand height, 3 metres away.', 'Your whole body and the club in the picture.', ...(brief ? [] : ['Bright light, and nobody holding the phone.', 'Slow motion shows the club best.', 'For your rhythm I need 60 pictures a second. On an iPhone: Settings, Camera, Record Video, 1080p HD at 60 fps.'])].map(t => el('li', '', t))));
