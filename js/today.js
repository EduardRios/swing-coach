// Today, Swings and Progress: what to work on now, everything you filmed, and whether it is getting better.
import { $, el, fill, button, icon, I, mark, dayOf, clock, count, pick } from './bits.js';
import { set, go, tab, wake } from './shell.js';
import { words, TEXT } from './coaching.js';
import { swings } from './engine.js';
import { progress, isOff } from './advice.js';
import { thumb } from './film.js';
import { openSwing } from './swing.js';
import { start, chooser, clubPick } from './record.js';
import { sinceLast, SAY, TONE, compareTwo, firstWith } from './change.js';
import { openVersus } from './versus.js';

const mine = () => swings.filter(s => s.who !== 'other'), open = (s, first) => openSwing(s, () => go(tab), first);
const nameOf = s => s.main ? s.main.tune ? 'Nothing wrong' : words(s.main.id, s.main.dir, s.hand).title : s.checks.some(c => c.status !== 'unsure') ? 'Nothing wrong' : 'Not clear enough to read';
function tile(s) {
  const img = el('img'); img.alt = ''; thumb(s).then(src => { if (src) img.src = src; }).catch(console.error); const x = s.main;
  const b = el('button', 'tile', el('span', 'shot', img, !x || x.tune ? mark('yes') : mark(x.sure ? 'no' : 'maybe')), el('b', '', nameOf(s)), el('small', '', `${clock(s.id)}, ${s.view}${s.club === 'driver' ? ', driver' : ''}`)); b.onclick = () => { wake(); open(s); }; return b;
}

export function today() { // two big buttons, and your last swing
  const last = (mine().length ? mine() : swings).at(-1), film = el('button', 'act', icon(I.cam), el('span', '', el('b', '', 'Film my swing'), el('small', '', 'With this phone'))); film.onclick = start;
  fill($('today'), el('div', 'home', el('h1', '', 'Ready for a swing?'), film, chooser('act second', icon(I.upload), el('span', '', el('b', '', 'Upload a video'), el('small', '', 'It stays on this phone'))), el('div', 'club', el('span', '', 'Which club?'), clubPick()),
    last ? recent(last) : el('div', 'how', el('h2', '', 'What you get'), el('ol', 'steps', el('li', '', 'A short video that shows your main mistake on your own body.'), el('li', '', 'What to change, and how much.'), el('li', '', 'Swing again and see if it got better.')))), nudge());
}
function recent(s) {
  const img = el('img'), x = s.main, r = s.who === 'other' ? null : sinceLast(s); img.alt = ''; thumb(s).then(src => { if (src) img.src = src; }).catch(console.error);
  const b = el('button', 'last', el('span', 'shot', img, el('i', 'playdot', icon(I.play))), el('span', 'info', el('small', '', `Your last swing, ${dayOf(s.id).toLowerCase()}`), el('b', '', nameOf(s)), r ? el('small', TONE[r.kind], SAY[r.kind]) : null, el('span', 'cta', x ? 'Watch why' : 'Watch it'))); b.onclick = () => { wake(); open(s); }; return b;
}
function nudge() { const saved = +set.get('saved', 0), n = swings.filter(s => s.id > saved).length; if (n < 5) return ''; const b = el('button', 'row solo', icon(I.save), el('span', '', el('b', '', `${count(n, 'swing')} not saved outside this phone`), el('small', '', 'Safari can clear them. Save a copy in Help.')), icon(I.next)); b.onclick = () => go('more'); return el('div', 'read', b); }

export function library() {
  const box = $('swings'), some = swings.some(s => s.who === 'other') && swings.some(s => s.who !== 'other'), only = some ? set.get('only', 'all') : 'all', limit = library.n ||= 24, list = swings.filter(s => only === 'all' || s.who !== 'other').reverse(), days = [];
  for (const s of list.slice(0, limit)) { const d = dayOf(s.id); if (days.at(-1)?.d !== d) days.push({ d, list: [] }); days.at(-1).list.push(s); }
  fill(box, el('div', 'read', el('h1', '', list.length ? count(list.length, 'swing') : 'No swings yet'), some ? pick([['all', 'Everyone'], ['me', 'Only me']], only, v => { set.put('only', v); library(); }, 'Show swings of') : null,
    list.length ? null : button('btn', 'Go to Home', () => go('today')),
    days.map(g => el('section', '', el('h2', '', g.d), el('div', 'tiles', g.list.map(tile)))), list.length > limit ? button('btn line', 'Show older swings', () => { library.n += 40; const y = scrollY; library(); scrollTo(0, y); }) : null));
}

export function trends() {
  const box = $('progress'), list = mine(), p = progress(list);
  const better = p.list.filter(h => h.trend === 'better').length, worse = p.list.filter(h => h.trend === 'worse').length;
  const head = list.length < 4 ? 'Film a few swings to see progress' : better ? `${count(better, 'mistake')} getting better` : worse ? `${count(worse, 'mistake')} happening more` : p.list.some(h => h.trend === 'same') ? 'Holding steady' : p.list.length ? 'What keeps coming back' : 'No mistake keeps coming back';
  const card = h => { const w = words(h.id, h.dir, list.at(-1)?.hand), s = [...list].reverse().find(q => isOff(q, h.id, h.dir)), pair = ends(h), b = el('button', 'trend', el('span', 'line', el('b', '', w.title), icon(I.next)), h.change != null ? el('span', 'bars', barOf(p.weeks ? 'Last week' : 'Before', h.before), barOf(p.weeks ? 'This week' : 'Now', h.now, h.trend)) : el('small', '', `In ${h.swings.filter(q => q.off).length} of your last ${h.swings.length} swings`)); if (pair) b.onclick = () => openVersus(pair, () => go('progress')); else if (s) b.onclick = () => open(s, h.id); return b; };
  const part = (k, title, cls) => { const q = p.list.filter(h => h.trend === k); return q.length ? el('section', 'group', el('h2', cls, title), q.map(card)) : null; };
  const ends = h => { const now = [...list].reverse().find(q => q.checks.some(c => c.id === h.id && c.status !== 'unsure')), then = now && firstWith(now, h.id); return then ? compareTwo(then, now, h.id, h.dir) : null; };
  const barOf = (name, q, now) => { const i = el('i', now ? `now ${now}` : ''); i.style.width = `${Math.max(0, q.k / Math.max(1, q.n) * 100)}%`; return el('span', 'bar', el('span', '', name), el('span', 'rail', i), el('span', '', `${q.k} of ${q.n}`)); };
  const steady = [...new Set(list.slice(-8).flatMap(s => s.checks.filter(c => c.status === 'good').map(c => c.id)))].filter(id => { const q = list.slice(-8).filter(s => s.checks.some(c => c.id === id && c.status !== 'unsure')); return q.length >= 3 && q.every(s => s.checks.find(c => c.id === id).status === 'good'); });
  fill(box, el('div', 'read', el('h1', '', head), list.length < 4 ? el('p', '', 'After four swings I show how often you make each mistake, and if it is getting less.') : p.list.some(h => h.change != null) ? el('p', 'dim', `How many of your swings have each mistake. ${p.weeks ? 'This week next to last week' : `Your newest ${p.size[0]} swings next to the ${p.size[1]} before them`}. A shorter bar is better. Tap one to see it on you.`) : null,
    part('better', 'Getting better', 'yes'), part('worse', 'Happening more', 'no'), part('same', 'About the same', ''), part('new', 'Too early to say', ''),
    steady.length ? el('h2', '', 'Right every time') : null, steady.length ? el('ul', 'chips', steady.map(id => el('li', '', TEXT[id].label))) : null));
}
