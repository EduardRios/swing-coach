// Live practice: hold the right position in front of the phone. It tells you which way to move and counts the good ones.
import { $, el, icon, I, toast, calm } from './bits.js';
import { show, enter, back, backHome, say, hush, awake } from './shell.js';
import { words } from './coaching.js';
import { Practice, GOAL } from './practice.js';
import { loadTracker } from './pose.js';

let now = null, ask = 0;
export const practising = () => now;
export async function openPractice(s, x, onLeave) {
  say('Starting practice.'); // must happen inside the tap, or the iPhone stays silent
  const mine = ++ask, w = words(x.id, x.dir, s.hand); let open = true;
  const marks = n => $('p-count').replaceChildren(...Array.from({ length: GOAL }, (_, k) => el('li', k < n ? 'on' : '')));
  const leave = () => { open = false; ask++; now?.stop(); now = null; awake.off(); hush(); onLeave(); };
  enter(leave); $('p-stop').onclick = back; $('p-goal').textContent = w.fix; $('p-text').textContent = 'Getting the camera ready'; $('p-box').dataset.state = 'free'; $('p-done').hidden = true; $('p-hold').firstChild.style.width = 0; marks(0); show('practice');
  const begin = async () => {
    let finished = false;
    now = new Practice($('p-cam'), $('p-view'), s, x, r => {
      if (finished) return;
      if ($('p-text').textContent !== r.text) $('p-text').textContent = r.text;
      $('p-box').dataset.state = r.state; $('p-hold').firstChild.style.width = `${(r.held || 0) * 100}%`;
      if (r.rep) {
        marks(r.reps); navigator.vibrate?.(60);
        if (r.reps >= GOAL) { finished = true; now.stop(); say(`Good. That is ${GOAL}. Now record a real swing.`); $('p-text').textContent = `${GOAL} good ones. Now see if it changed your real swing.`; $('p-done').hidden = false; } else say(`Good. ${r.reps}.`);
      } else if (r.say) say(r.say);
    });
    await now.start(); if (mine !== ask) now?.stop();
  };
  const fail = e => { console.error(e); if (mine !== ask) return; if (open) back(); toast(e.name === 'NotAllowedError' ? 'I need the camera for live practice. Allow it in Safari and try again.' : `The camera didn't start. ${e.message}`); };
  $('p-flip').onclick = () => now?.flip().catch(e => toast(`The other camera didn't start. ${e.message}`));
  $('p-again').onclick = () => { $('p-done').hidden = true; marks(0); begin().catch(fail); };
  $('p-swing').onclick = async () => { await backHome(); const { film } = await import('./record.js'); film(); };
  try { if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera only works when this page is opened with https.'); await loadTracker(); if (mine !== ask) return; await begin(); awake.on(); } catch (e) { fail(e); }
}
