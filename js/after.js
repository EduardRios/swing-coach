// What to do when the video is over: one clear next step, and a way to say the app is wrong.
import { el, button, icon, I, sheet, toast } from './bits.js';
import { TEXT, words, canPractise } from './coaching.js';
import { flagged } from './film.js';
import { decide } from './engine.js';
import { updateSwing } from './store.js';

// The mistakes of a swing in the order to work on them.
export const inOrder = s => flagged(s).filter(f => s.marks[TEXT[f.id].at] != null);
// go: { practise, whole, next, retold, tell } next can be missing (live, where you simply swing again). tell: explains another mistake
export function afterwards(s, x, { again, fix }, go) {
  const small = (d, t, f) => { const b = button('mini', [icon(d), t], f); return b; };
  const all = inOrder(s), n = x && !x.tune ? all.findIndex(f => f.id === x.id && f.dir === x.dir) : -1, more = n >= 0 && all[n + 1], film = go.next && button(x ? 'btn line' : 'btn', x ? 'Film again' : 'Film a new swing', go.next), practise = x && button('btn', 'Practise it', () => exercise(s, x, go.practise));
  return [el('p', 'tagline', x ? x.tune ? 'To get even better' : all.length > 1 && n >= 0 ? `Fix ${n + 1} of ${all.length}${n ? '' : '. Start with this one'}` : 'Your fix' : 'This swing'), el('h1', '', x ? fix : s.checks.some(c => c.status !== 'unsure') ? 'Nothing to fix' : 'Film it again'), go.live ? el('p', 'say', 'Try it now. Swing when you like.') : null,
    practise && film ? el('div', 'pair', practise, film) : practise || film || null, more ? button('btn line', [`See mistake ${n + 2} of ${all.length}`, icon(I.next)], () => go.tell(more)) : null,
    el('div', 'minis', small(I.again, 'Watch again', again), small(I.list, 'All details', go.whole), x && !x.tune ? small(I.no, 'This is wrong', () => refuse(s, x, go.retold)) : null)].filter(Boolean);
}
export function exercise(s, x, practise) { // the same exercise with or without the camera
  const w = words(x.id, x.dir, s.hand), close = sheet(el('h2', '', 'Do this slowly, without a ball'), el('ol', 'steps', w.drill.split('. ').map(t => el('li', '', t.replace(/\.?$/, '.')))),
    canPractise(x.id) ? el('p', 'dim', 'Want help? Stand in front of the phone. It says which way to move and counts 10 good ones.') : null, canPractise(x.id) ? button('btn', [icon(I.cam), 'Check me with the camera'], () => { close(); practise(); }) : null, button(canPractise(x.id) ? 'btn line' : 'btn', 'OK', () => close()));
}
function refuse(s, x, retold) {
  const save = why => async () => { close(); s.wrong = [...(s.wrong || []), { id: x.id, dir: x.dir, why }]; decide(s); await updateSwing(s).catch(console.error); toast('OK, that one doesn\'t count for this swing.'); retold(); };
  const row = (a, b, why) => { const r = el('button', 'row', el('span', '', el('b', '', a), el('small', '', b)), icon(I.next)); r.onclick = save(why); return r; };
  const close = sheet(el('h2', '', 'What is wrong?'), el('div', 'rows', row('I don\'t do this', 'The app sees a mistake that isn\'t there', 'no'), row('The lines are in the wrong place', 'They don\'t follow my body', 'lines'), row('The advice doesn\'t help me', 'I understand it, but it isn\'t useful', 'advice')), button('btn line', 'Go back', () => close()));
}
