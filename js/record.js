// Filming: choose how, film live from where you stand, or read a video you already have.
import { $, el, button, icon, I, pick, sheet, toast, count } from './bits.js';
import { set, show, go, tab, enter, back, say, wake, hush, awake, working } from './shell.js';
import { TEXT } from './coaching.js';
import { story } from './story.js';
import { afterwards } from './after.js';
import { loadTracker } from './pose.js';
import { Live, readUpload } from './capture.js';
import { readSwing } from './engine.js';
import { openFilm } from './film.js';
import { openSwing } from './swing.js';
import { askToKeep } from './store.js';
import { practising, openPractice } from './train.js';
import { sinceLast } from './change.js';
import { views } from './views.js';
import { skeleton } from './draw.js';

let live = null, session = 0;
const club = () => set.get('club', 'iron'), who = () => set.get('who', 'me');

export const clubPick = () => pick([['iron', 'Iron'], ['driver', 'Driver or wood']], club(), v => set.put('club', v), 'Club');
export function chooser(cls, ...kids) { // opens the phone's own video list
  const f = el('input'); Object.assign(f, { type: 'file', accept: 'video/*' }); f.onchange = () => { const v = f.files[0]; if (v) { wake(); upload(v); } }; const b = el('label', cls, ...kids, f); f.onclick = () => { wake(); ready(); }; return b;
}
const ready = () => { loadTracker().catch(() => {}); }; // a problem is shown when it is really needed
export function start() { // before the camera opens: where the phone goes
  ready();
  const close = sheet(el('h2', '', 'Put the phone here'), views(true), el('p', 'ask', 'Who is swinging?'), pick([['me', 'Me'], ['other', 'Someone else']], who(), v => set.put('who', v), 'Who is swinging'), button('btn', [icon(I.cam), 'Start the camera'], () => { close(); film(); }));
}

/* ---------- live ---------- */
export async function film() {
  say('Starting.'); session = Date.now(); // the voice must start inside the tap, or the iPhone stays silent
  working('Getting the camera ready', ['Load the body tracker']); askToKeep();
  let shown = null, tale = null, alive = true;
  const drop = () => { tale?.stop(); tale = null; shown?.close(); shown = null; };
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera only works when this page is opened with https.');
    await loadTracker();
    let greeted = false, checking = false; const state = (msg, cls) => { $('status').textContent = msg; $('call').className = cls; };
    live = new Live($('cam'), $('view'), {
      onStatus(msg, ok) { if (checking || $('status').textContent === msg) return; state(msg, ok ? 'ok' : ''); if (ok && !greeted) { greeted = true; say('I can see you. Swing when you like.'); } if (!ok && !greeted && msg !== 'Step into view') say(msg); },
      async onSwing(clip) {
        if (checking) return; checking = true; say('Got it.'); state('Got it. Reading it three times.', 'busy'); live.paused = true; // one swing at a time, so nothing is lost while it thinks
        try {
          const { s, saved } = await readSwing(clip, { source: 'live', club: club(), who: who(), session, onStage: (k, p) => { if (k === 'club') $('status').textContent = p ? 'Almost done.' : 'Now looking for your club.'; } });
          if (!saved) toast('I couldn\'t save this swing. Your phone may be low on storage.'); if (!alive) return;
          drop(); shown = await openFilm(s); if (shown) result(s, shown); scrollTo(0, 0);
        } catch (e) { console.error(e); toast('I couldn\'t read that swing. Try another one.'); } finally { checking = false; if (!tale) ready(); }
      },
    });
    const ready = () => { if (!alive || !live) return; live.reset(); live.paused = false; state('Ready for the next one', 'ok'); };
    const result = (s, pics) => { // the video plays by itself, because you stand metres away. Then it waits for your next swing.
      const main = () => s.main && s.marks[TEXT[s.main.id].at] != null ? s.main : null, wait = () => { drop(); $('live').dataset.mode = 'wait'; $('result').replaceChildren(); ready(); };
      const away = open => { live.paused = true; drop(); open(() => { if (!live) return go(tab); show('live'); wait(); }); }; // another screen, then back to filming
      const play = x => { tale?.stop(); tale = story(s, pics, x, s.who === 'other' ? null : sinceLast(s), { close: wait, whole: () => away(f => openSwing(s, f)), play: () => { live.paused = true; $('live').dataset.play = 'yes'; }, end: q => { $('live').dataset.play = 'no'; ready(); say('Try it now. Swing when you like.'); return afterwards(s, x, q, { live: true, whole: () => away(f => openSwing(s, f)), practise: () => away(f => openPractice(s, x, f)), tell: play, retold: () => { pics.frame(); play(main()); } }); } }); $('result').replaceChildren(tale.box); $('live').dataset.mode = 'result'; tale.start(); };
      play(main());
    };
    state('Step into view', ''); $('live').dataset.mode = 'wait'; $('result').replaceChildren();
    await live.start(); show('live'); awake.on(); $('stop').onclick = back; $('flip').onclick = () => live?.flip().catch(e => toast(`The other camera didn't start. ${e.message}`));
    enter(() => { alive = false; drop(); live?.stop(); live = null; awake.off(); hush(); go('today'); });
  } catch (e) { console.error(e); alive = false; live?.stop(); live = null; go('today'); toast(e.name === 'NotAllowedError' ? 'I need the camera to see your swing. Allow it in Safari and try again.' : `The camera didn't start. ${e.message}`); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) return; for (const x of [live, practising()]) if (x?.running) { awake.on(); x.start().catch(() => {}); } });

/* ---------- a video you already have ---------- */
function watching(pic, lm) { // you, with your body followed, while it reads
  const c = $('busy-view'), x = c.getContext('2d'); if (c.width !== pic.width || c.height !== pic.height) { c.width = pic.width; c.height = pic.height; }
  x.drawImage(pic, 0, 0); skeleton(x, lm, c.width, c.height); c.hidden = false;
}
export async function upload(file) {
  session = Date.now(); askToKeep(); awake.on();
  let quit = false; const step = working('Reading your swing', ['Find the swing', 'Read your body three times', 'Look for the club', 'Choose the one thing to fix'], 'Keep this page open. A long video takes longer.', () => { quit = true; go(tab); }), stopped = () => { if (quit) throw new Error('stopped'); };
  try {
    await loadTracker(); const clips = await readUpload(file, (p, pic, lm) => { stopped(); step(0, p); if (pic) watching(pic, lm); }); let s;
    for (const [k, c] of clips.entries()) { if (clips.length > 1) $('busy-text').textContent = `Reading swing ${k + 1} of ${clips.length}`; const r = await readSwing(c, { source: 'upload', club: club(), who: who(), session, onStage: (n, p) => { stopped(); step({ read: 1, club: 2, judge: 3 }[n], p); } }); s = r.s; stopped(); if (!r.saved) toast('I couldn\'t save this swing. Your phone may be low on storage.'); }
    if (clips.length > 1) { go('swings'); toast(`I found ${count(clips.length, 'swing')}. Tap one to see it.`); } else openSwing(s, () => go(tab));
  } catch (e) { if (quit) return; console.error(e); go(tab); toast(e.message); } finally { awake.off(); }
}
