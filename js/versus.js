// Two of your swings side by side, at the same point of the swing. Both move together.
import { $, el, fill, button, icon, I, pick, small, dots } from './bits.js';
import { show, enter, back } from './shell.js';
import { TEXT, words, canPractise, cap, aimOf } from './coaching.js';
import { MOMENTS, openFilm, paint, when } from './film.js';
import { bodySize } from './compare.js';
import { PACE, clockOf, painter } from './deck.js';
import { compareTwo, firstWith, lastWith, SAY, TONE, about, dated } from './change.js';
import { alike } from './engine.js';
import { isOff } from './advice.js';
import { openPractice } from './train.js';

const ALL = PACE.reduce((a, b) => a + b), STOPS = [['address', 0], ['top', PACE[0]], ['impact', PACE[0] + PACE[1]], ['finish', ALL]];
export async function openVersus(r, onLeave) {
  const box = $('versus'); let gone = false, run = 0, films = [], brushes = [];
  const end = () => { gone = true; run++; brushes.forEach(b => b.stop()); films.forEach(f => f?.close()); };
  enter(() => { end(); onLeave(); }); box.replaceChildren(); show('versus');
  const { now, id, dir } = r, at = TEXT[id].at, last = lastWith(now, id), first = firstWith(now, id), cvs = [el('canvas'), el('canvas')], names = [el('span'), el('span')], text = el('div', 'read');
  const slider = el('input', 'scrub'); Object.assign(slider, { type: 'range', min: 0, max: ALL, step: 10 }); slider.setAttribute('aria-label', 'Move both swings');
  const playKey = button('play', icon(I.play), () => playing ? halt() : play()), marks = el('div', 'stops', STOPS.map(([k, t]) => { const b = button('', MOMENTS.find(m => m[0] === k)[1], () => { halt(); to(t); }); b.style.left = `${t / ALL * 100}%`; b.dataset.t = t; return b; }));
  const pickOld = first && last && first !== last ? pick([[`${last.id}`, 'Last swing'], [`${first.id}`, 'First swing']], `${r.then.id}`, v => { halt(); load(alike(now).find(q => `${q.id}` === v)); }, 'Compare with') : el('b', '', 'Better than last time?');
  const top = el('div', 'tools', button('round', icon(I.back), back), pickOld, el('span', 'round none')); top.firstChild.setAttribute('aria-label', 'Back');
  box.replaceChildren(top, el('div', 'duel', cvs.map((c, k) => el('figure', '', c, names[k]))), el('div', 'strip', playKey, el('div', 'track', slider, marks)), text);

  let t = 0, playing = false, home = 0, swings = [];
  const key = on => { playing = on; playKey.replaceChildren(icon(on ? I.pause : I.play)); playKey.setAttribute('aria-label', on ? 'Stop' : 'Play both'); }, halt = () => { run++; key(false); };
  const frameAt = (s, tick) => { let i = s.marks.address; while (i < s.marks.finish && tick(i + 1) <= t + 1) i++; return i; };
  const draw = () => { slider.value = t; for (const b of marks.children) b.setAttribute('aria-pressed', Math.abs(b.dataset.t - t) < 5);
    swings.forEach(({ s, c, tick }, k) => brushes[k].paint(Math.abs(t - home) < 5 ? s.marks[at] : frameAt(s, tick), c)); };
  const to = v => { t = v; draw(); };
  slider.oninput = () => { halt(); const v = +slider.value; to(Math.abs(v - home) < 90 ? home : v); }; // it holds on to the moment that counts
  function play() { // from the setup to the moment that counts, then to the finish. It stops at both.
    const mine = ++run; if (t >= ALL - 5) t = 0; const from = t, stop = t < home - 5 ? home : ALL; let t0; key(true);
    const step = q => { if (mine !== run || gone) return; t0 ??= q; const v = from + q - t0; if (v >= stop) { key(false); return to(stop); } to(v); requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  async function load(then) {
    const res = compareTwo(then, now, id, dir), pair = [[then, res.a], [now, res.b]], mine = load.n = (load.n || 0) + 1, next = await Promise.all(pair.map(([s]) => openFilm(s)));
    if (gone || mine !== load.n) return next.forEach(f => f?.close());
    if (next.some(f => !f)) { next.forEach(f => f?.close()); return fill(text, el('h1', '', 'The pictures of one of these swings are gone')); }
    films.forEach(f => f.close()); brushes.forEach(b => b.stop()); films = next;
    const zoom = Math.max(...films.map((f, k) => f.stage.h / bodySize(pair[k][0]))); // the same body size in both pictures
    films.forEach((f, k) => { const b = f.stage, h = zoom * bodySize(pair[k][0]), g = h / b.h; f.stage = { x: b.x - (b.w * g - b.w) / 2, y: b.y + b.h - h, w: b.w * g, h }; });
    swings = pair.map(([s, c]) => ({ s, c, tick: clockOf(s.marks) })); brushes = swings.map(({ s, c }, k) => { const p = painter((i, stale) => paint(cvs[k], s, films[k], i, { mode: 'half', issue: { id, dir: c.dir, sure: c.status === 'bad' }, stale })); return p; });
    home = STOPS.find(q => q[0] === at)?.[1] ?? (at === 'halfBack' ? PACE[0] * .6 : at === 'through' ? PACE[0] + PACE[1] + PACE[2] * .2 : PACE[0] + PACE[1] * .5); t = home; draw(); tell(res);
    names[0].textContent = dated(then); names[1].textContent = 'This swing';
  }
  function tell(q) {
    const w = words(id, dir, now.hand), tone = TONE[q.kind], fine = q.kind === 'fixed', all = alike(now).filter(s => s.checks.some(c => c.id === id && c.status !== 'unsure')).slice(-14), bad = all.map(s => isOff(s, id, dir)), other = q.b.dir && q.b.dir !== dir ? words(id, q.b.dir, now.hand) : w;
    fill(text, el('p', `tagline ${tone}`, when(id)), el('h1', '', SAY[q.kind]), el('p', '', `The mistake: ${small(about(q))}.`),
      el('p', 'legend', el('i', 'sw red'), 'mistake', el('i', 'sw yellow'), 'maybe', el('i', 'sw green'), 'right'), el('dl', 'facts', ...[['Before', q.a, q.a.dir ? 'no' : 'yes'], ['This swing', q.b, q.b.dir ? tone === 'yes' ? 'maybe' : 'no' : 'yes']].map(([n, c, k]) => el('div', '', el('dt', '', n), el('dd', k, cap(id, c.value)))), el('div', '', el('dt', '', 'Aim for'), el('dd', '', aimOf(q.b)))),
      fine ? el('p', 'dim', 'One good swing can be luck. Film three or four more before you trust it.') : el('p', 'do', other.fix),
      all.length > 2 ? el('div', '', el('h2', '', 'Every swing so far'), dots(bad), el('p', 'dim', `You did it in ${bad.filter(Boolean).length} of ${all.length}. Oldest first.`)) : null,
      !fine && canPractise(id) ? button('btn', [icon(I.body), 'Practise it live'], () => { halt(); openPractice(now, { id, dir: q.b.dir || dir }, () => { show('versus'); draw(); }); }) : null);
  }
  await load(r.then);
}
