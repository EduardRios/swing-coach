// Saving your history, using the app away from home, how to film, and how the app judges you.
import { $, el, button, icon, I, pick, toast, count } from './bits.js';
import { set, go, voice, say, hush } from './shell.js';
import { swings, reload } from './engine.js';
import { backup, restore } from './store.js';
import { hand } from './share.js';
import { STUDY } from './reference.js';
import { MOMENTS, MEANS } from './film.js';
import { views } from './views.js';

const block = (id, title, ...kids) => { const e = el('section', 'block', el('h2', '', title), ...kids); if (id) e.id = id; return e; };
export function more() {
  const saved = +set.get('saved', 0), fresh = swings.filter(s => s.id > saved).length, file = el('input'); Object.assign(file, { type: 'file' });
  const save = button('btn', [icon(I.save), 'Save my history'], async () => { save.disabled = true; try { const f = await backup(p => { save.textContent = `Making the file, ${Math.round(p * 100)}%`; }); if (await hand(f, 'My swings')) { set.put('saved', Date.now()); toast('Keep that file somewhere safe, like Files or iCloud Drive.'); } } catch (e) { console.error(e); toast('I couldn\'t make the file. Your phone may be low on storage.'); } more(); });
  save.disabled = !swings.length; file.onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const r = await restore(f, () => {}); await reload(); toast(r.added ? `Added ${count(r.added, 'swing')}.${r.had ? ` You already had ${r.had}.` : ''}` : 'You already have every swing in this file.'); more(); } catch (x) { console.error(x); toast(x.message); } };
  const off = el('p', '', 'Checking.'), get = button('btn line', 'Put the app on this phone', () => keep(off, get)); get.hidden = true;
  $('more').replaceChildren(el('div', 'read', el('h1', '', 'Help and settings'),
    block('how', 'Where to put the phone', views()),
    block('colours', 'What the colours mean', el('ul', 'key', [['blue', 'Blue:', 'the part to look at'], ['red', 'Red:', 'a clear mistake'], ['yellow', 'Yellow:', 'maybe a mistake'], ['green', 'Green:', 'right, or the correct position'], ['dash', 'Dashed line:', 'where that part of you started, or a line to compare with'], ['arrow', 'Yellow arrow:', 'which way to move']].map(([c, a, b]) => el('li', c, el('i'), el('span', '', el('b', '', a), ` ${b}`))))),
    block('moments', 'The moments of a swing', el('dl', 'terms', MOMENTS.map(([k, n]) => el('div', '', el('dt', '', n), el('dd', '', MEANS[k]))))),
    block('save', 'Keep your swings safe', el('p', '', !swings.length ? 'Your swings stay in this browser. When you have some, save a copy here.' : fresh ? `${count(fresh, 'swing')} since your last copy. Safari can clear a site you don't open for a week.` : 'Everything is in your last copy.'), save, el('label', 'btn line', 'Load a saved file', file), el('p', 'dim', 'The file has your numbers and the pictures of each main moment. It doesn\'t have the full videos.')),
    block('away', home ? 'Use it without the Mac' : 'Use it without internet', off, get, !home ? el('p', 'dim', 'On an iPhone: Share button, then Add to Home Screen. Open it from there from now on. That app starts empty, so do this before your first swing, or save your history here first and load it there.') : el('details', '', el('summary', '', 'Set it up on an iPhone'), el('ol', 'steps',
      el('li', '', 'Open ', link('setup/swing-coach.crt', 'this certificate'), ' in Safari and allow the download.'), el('li', '', 'Settings, General, VPN & Device Management: install "Swing Coach".'), el('li', '', 'Settings, General, About, Certificate Trust Settings: turn on "Swing Coach".'), el('li', '', 'Close Safari, open this page again and wait until it says it is ready.'), el('li', '', 'Share button, Add to Home Screen. Open it from there from now on.')),
      el('p', 'dim', 'The certificate was made on your Mac and only works for this app\'s address. The Home Screen app starts empty, so save your history here first and load it there.'))),
    block('voice', 'Voice', pick([['on', 'Speak to me'], ['off', 'Stay quiet']], voice.on ? 'on' : 'off', v => { voice.on = v === 'on'; if (voice.on) say('Voice is on.'); else hush(); }, 'Voice')),
    block('judge', 'How I judge you', el('p', '', 'I know 48 different mistakes, each with its own fix: 27 from the front and 23 from the side. Two are about rhythm and work from both. In one swing I show all I find, the most important one first.'), el('p', '', `I follow 33 points on your body and compare you with ${STUDY.swings} swings by ${STUDY.players} pros, resized to your body.`), el('ul', 'plain', ['I read every swing three times. A fix is only certain when it is far off in all of them, or clearly off and it comes back in most of your swings.', '"Maybe" means a little off, or my readings disagree. I\'m wrong about these more often.', 'I can still be wrong when it is red. In a test with pros I had never seen, about 1 in 12 iron swings and 1 in 10 driver swings got a red mistake.', 'If one mistake usually causes another, I show the cause.', 'Different from a pro doesn\'t prove why you missed the ball.', 'I can\'t see your clubface, your grip or true rotation. No golf coach has checked me yet.'].map(t => el('li', '', t)))),
    el('p', 'foot', 'Your videos stay on this phone. The pro clips are for personal use only.')));
  offline().then(ok => { off.textContent = ok === true ? 'Ready. The whole app is on this phone, so it opens without ' + (home ? 'the Mac and without ' : '') + 'internet.' : ok === false ? 'Not on this phone yet. It\'s about 45 MB.' : !home ? 'Not possible in this browser.' : 'Not possible yet. Your phone must trust this address first. Until then the Mac has to be awake and on the same Wi-Fi.'; get.hidden = ok !== false; });
}
// On the Mac's own address the phone needs a certificate first. On a normal web address it doesn't.
const home = /(^localhost|\.local|^[\d.]+|\])$/.test(location.hostname);
const link = (href, t) => { const a = el('a', '', t); a.href = href; return a; };
/* ---------- the app on this phone ---------- */
async function offline() { // true: ready, false: possible but not done, null: not possible here
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return null;
  try { const r = await navigator.serviceWorker.getRegistration() || await navigator.serviceWorker.register('sw.js'); if (!r) return null; return !!(await caches.match('ready')); } catch { return null; }
}
async function keep(text, b) {
  b.hidden = true; try { const r = await navigator.serviceWorker.ready, talk = new MessageChannel(); await new Promise((ok, no) => { talk.port1.onmessage = e => { if (e.data.done) ok(); else if (e.data.error) no(new Error(e.data.error)); else text.textContent = `Copying the app to this phone, ${Math.round(e.data.p * 100)}%`; }; r.active.postMessage('keep', [talk.port2]); }); text.textContent = 'Ready. The whole app is on this phone, so it opens without ' + (home ? 'the Mac and without ' : '') + 'internet.'; }
  catch (e) { console.error(e); text.textContent = `That didn\'t finish. ${home ? 'Stay on the same Wi-Fi' : 'Check your internet'} and try again.`; b.hidden = false; }
}
