// What every screen shares: moving between screens, the voice, and keeping the phone awake.
import { $, el } from './bits.js';

const TABS = ['today', 'swings', 'progress', 'more'], ALL = [...TABS, 'swing', 'versus', 'live', 'practice', 'busy'];
export const set = { get: (k, or) => localStorage.getItem(k) ?? or, put: (k, v) => localStorage.setItem(k, v) };
export let tab = 'today'; const pages = {}, ways = [];
export const page = (name, draw) => { pages[name] = draw; };
export function show(name) { for (const s of ALL) $(s).hidden = s !== name; $('nav').hidden = !TABS.includes(name); document.body.dataset.on = name; for (const b of $('nav').querySelectorAll('[data-go]')) b.setAttribute('aria-current', b.dataset.go === name ? 'page' : 'false'); scrollTo(0, 0); }
export function go(name) { tab = name; show(name); pages[name](); }
// Every screen on top of a tab can be left with its button or by swiping back.
export function enter(leave) { ways.push(leave); history.pushState({ n: ways.length }, ''); }
export const back = () => history.back();
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !$('sheet').open && ways.length) back(); });
addEventListener('popstate', () => { const leave = ways.pop(); if (leave) leave(); });
export async function backHome() { while (ways.length) { const n = ways.length; back(); for (let i = 0; i < 40 && ways.length === n; i++) await new Promise(r => setTimeout(r, 15)); if (ways.length === n) { ways.pop()(); } } }

export const voice = { get on() { return set.get('voice', 'on') === 'on'; }, set on(v) { set.put('voice', v ? 'on' : 'off'); } };
export const hush = () => window.speechSynthesis?.cancel();
// The most natural English voice this phone has.
const best = () => { const v = (window.speechSynthesis?.getVoices?.() || []).filter(q => /^en/i.test(q.lang)), like = [/premium/i, /enhanced|natural/i, /siri/i, /^(ava|zoe|samantha|allison|daniel|karen)/i, /google us/i]; for (const l of like) { const q = v.find(z => l.test(z.name) || l.test(z.voiceURI)); if (q) return q; } return null; };
const line = text => { const u = new SpeechSynthesisUtterance(text), v = best(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US'; return u; };
export function say(text) { if (!voice.on || !text || !window.speechSynthesis) return; hush(); speechSynthesis.speak(line(text)); }
export function wake() { if (!voice.on || !window.speechSynthesis) return; const u = line(' '); u.volume = 0; speechSynthesis.speak(u); } // inside a tap, so the iPhone lets the voice speak later
export const readTime = text => 1300 + text.length * 58;
// One sentence that can stop and go on at the same word. Without a voice it lasts as long as reading takes.
export function talk(text) {
  let ok, going = false, u = null, timer = 0, from = 0, at = 0, exact = false, t0 = 0, left = readTime(text); const done = new Promise(r => { ok = r; });
  const end = () => { clearTimeout(timer); going = false; u = null; ok(); };
  function play() {
    if (going) return; going = true; t0 = performance.now(); at = from; exact = false; hush();
    if (!voice.on || !window.speechSynthesis) { timer = setTimeout(end, left); return; }
    const mine = u = line(text.slice(from)), base = from; let began = false; u.rate = .98; u.onstart = () => { if (u === mine) { began = true; t0 = performance.now(); } };
    u.onboundary = e => { if (u === mine) { at = base + e.charIndex; exact = true; } }; u.onend = () => { if (u === mine) end(); }; u.onerror = () => { if (u === mine) { clearTimeout(timer); timer = setTimeout(end, left); } };
    speechSynthesis.speak(u); const long = 4000 + (text.length - from) * 110; timer = setTimeout(() => { if (u !== mine) return; timer = setTimeout(end, began ? long : Math.max(0, left - 1200)); }, 1200); // a phone that never speaks, or never says it is done, must not get stuck
  }
  function pause() {
    if (!going) return; going = false; clearTimeout(timer); const spent = performance.now() - t0, spoke = u; u = null; left = Math.max(500, left - spent); if (spoke) hush();
    if (!exact) at = Math.min(text.length, from + Math.floor(spent / 75)); from = Math.max(from, text.lastIndexOf(' ', at) + 1); // no word marks from this voice: a careful guess, rather a word twice than a word lost
  }
  return { play, pause, done };
}

let lock; export const awake = { async on() { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not critical */ } }, off() { lock?.release?.(); lock = null; } };
export function working(title, steps, note = '', stop = null) { // one line per step, with how far it is
  show('busy'); $('busy-view').hidden = true; $('busy-text').textContent = title; $('busy-note').textContent = note; $('busy-stop').hidden = !stop; $('busy-stop').onclick = stop; $('busy-steps').replaceChildren(...steps.map(x => el('li', '', x, el('b'))));
  const to = (k, p) => [...$('busy-steps').children].forEach((x, i) => { x.className = i < k ? 'done' : i === k ? 'now' : ''; x.lastChild.textContent = i === k && p > 0 && p < 1 ? `${Math.round(p * 100)}%` : ''; }); to(0); return to;
}
