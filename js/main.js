// Starts the app.
import { $, toast } from './bits.js';
import { page, go } from './shell.js';
import { load, swings } from './engine.js';
import { today, library, trends } from './today.js';
import { more } from './more.js';

page('today', today); page('swings', library); page('progress', trends); page('more', more);
for (const b of $('nav').querySelectorAll('[data-go]')) b.onclick = () => go(b.dataset.go);
if (history.state?.n) history.replaceState(null, '');
load().catch(e => { console.error(e); toast('Your history is off. Private browsing can cause this.'); }).finally(() => go('today'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // only works once the phone trusts the address

// When the app on the Mac has changed, load the new one. Only from a main screen, so nothing is interrupted.
let built; const newest = () => fetch('version', { cache: 'no-store' }).then(r => r.ok ? r.text() : null).catch(() => null);
newest().then(v => { built = v; });
document.addEventListener('visibilitychange', async () => { if (document.hidden || $('nav').hidden) return; const v = await newest(); if (v && built && v !== built && !$('nav').hidden && !$('sheet').open) location.reload(); });
