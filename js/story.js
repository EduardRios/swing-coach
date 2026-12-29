// The coach's video: your swing plays, stops, goes close, and a voice explains the one mistake. It runs by itself.
import { $, el, fill, button, icon, I, calm } from './bits.js';
import { hush, talk, voice, readTime } from './shell.js';
import { TEXT, RIGHT, coach, feel, amount, partOf } from './coaching.js';
import { paint } from './film.js';
import { clockOf, painter } from './deck.js';
import { strike } from './strike.js';

const KEY = /\b(hips|head|feet|foot|hands|knees|knee|legs|leg|arm|arms|back|chest|shoulders|wrists|club)\b/i;
const SINCE = { fixed: 'Good news. You fixed your last mistake.', better: 'But it is better than last time.', same: 'It was the same last time.', worse: 'It was better last time.', other: 'Last time it was the other way around.' };

// x: the mistake, or nothing when there is none. r: this swing against the last one. go: { close, whole, end } end: what to show when the video is over.
export function story(s, film, x, r, go) {
  const M = s.marks, at = x ? M[TEXT[x.id].at] : M.top, tick = clockOf(M), q = x && coach(x.id, x.dir, s.hand), far = x ? amount(s, x) : {}, how = x && feel(x.id, x.dir, s.hand);
  const cv = el('canvas', 'pic'); cv.setAttribute('role', 'img'); const V = { i: M.address, m: 0, zoom: 0, look: false, good: null }; // what is on the screen now
  const brush = painter((o, stale) => paint(cv, s, film, o.i, { ...o, stale, mode: 'video', issue: x, shape: cv.clientWidth / Math.max(1, cv.clientHeight) })), draw = () => brush.paint({ ...V });
  let k = -1, run = 0, gone = false, hit = null, words = null;

  // The video has its own clock. When you pause, the clock stands still, and so does everything that moves. Then it goes on from there.
  let playing = false, since = 0, held = 0, parked = []; const now = () => held + (playing ? performance.now() - since : 0);
  const each = f => { const mine = run, step = () => { if (mine !== run || gone) return; if (!playing) { parked.push(step); return; } if (f() !== false) requestAnimationFrame(step); }; requestAnimationFrame(step); };

  // Movements. Every one plays once and then stands still.
  const move = (ms, f) => new Promise(ok => { const t0 = now(); each(() => { const p = calm() ? 1 : Math.min(1, (now() - t0) / ms); f(p); if (p < 1) return true; ok(true); return false; }); }), rest = ms => new Promise(ok => { const t0 = now(); each(() => { if (now() - t0 < ms) return true; ok(); return false; }); });
  const through = (a, b, speed = 1) => { const A = tick(a), B = tick(b); if (b <= a) { V.i = b; draw(); return Promise.resolve(true); } return move((B - A) / speed, p => { let n = a; while (n < b && tick(n + 1) <= A + (B - A) * p + .5) n++; if (!film.whole) while (n > a && !film.seen(n)) n--; /* older swings only have the main pictures left */ V.i = p === 1 ? b : n; draw(); }); };
  const ease = p => p * p * (3 - 2 * p), to = (goal, ms = 900) => { const from = { m: V.m, zoom: V.zoom }; return move(ms, p => { for (const n in goal) V[n] = from[n] + (goal[n] - from[n]) * ease(p); draw(); }); };
  const put = o => { Object.assign(V, { i: M.address, m: 0, zoom: 0, look: false, good: null }, o); draw(); };

  const seen = s.checks.some(c => c.status !== 'unsure'), good = s.checks.find(c => c.status === 'good' && RIGHT[c.id] && c.id !== 'tempo' && !c.id.startsWith('club') && TEXT[c.id].part !== (x && TEXT[x.id].part)), praise = good && RIGHT[good.id].replace(/^./, z => z.toLowerCase());
  const parts = [];
  if (r?.kind === 'fixed') parts.push({ name: 'Since last time', say: SINCE.fixed, kind: 'yes', act: () => { put({}); return through(M.address, M.finish, 2.2); } });
  parts.push(!seen ? { name: 'This video', say: 'I can\'t see you well enough in this video.', act: () => { put({}); return through(M.address, M.finish, 1.6); } } : !x ? { name: 'This swing', say: 'I found nothing wrong in this swing.', kind: 'yes', act: () => { put({ good: good && TEXT[good.id].part }); return through(M.address, M.finish, 1.6); } }
    : { name: praise || x.tune ? 'What is good' : 'Your swing', say: x.tune ? `Nothing is wrong here. ${praise ? `I like that ${praise}.` : ''}` : praise ? `First, what is good: ${praise}.` : 'Here is your swing.', kind: praise ? 'yes' : '', act: () => { put({ good: good && TEXT[good.id].part }); return through(M.address, M.finish, 1.8); } });
  if (!seen) parts.push({ name: 'Next time', say: 'Film with your whole body in the picture, and good light.', act: () => put({ i: M.address }) });
  if (x && !x.tune) {
    parts.push({ name: 'Look here', say: at > M.address ? `Now ${q.look.replace(/^Watch/, 'watch')}` : q.look, kind: 'look', act: async () => { put({ look: true }); return at > M.address ? await through(M.address, at) && to({ zoom: 1 }) : to({ zoom: 1 }); } });
    parts.push({ name: x.sure ? 'The mistake' : 'Maybe a mistake', say: `${x.sure ? '' : 'I think '}${x.sure ? q.see : q.see.replace(/^(Your|You|The)/, z => z.toLowerCase())}${far.off ? ` ${far.off}` : ''}`, kind: x.sure ? 'no' : 'maybe', act: () => put({ i: at, zoom: 1 }) });
    if (r && r.id === x.id && r.kind !== 'fixed') parts.push({ name: 'Since last time', say: SINCE[r.kind], kind: { better: 'yes', worse: 'no' }[r.kind] || '', act: () => put({ i: at, zoom: 1 }) });
    parts.push({ name: 'What it does', say: q.why, ball: true, act: () => hit.play(move) });
  }
  if (x) {
    parts.push({ name: 'The fix', say: `${x.tune ? 'To get even better: ' : 'Do this instead. '}${far.fix || q.fix}`, kind: 'yes', act: () => { put({ i: at, zoom: 1 }); return to({ m: 1 }, 1300); } });
    if (how) parts.push({ name: 'How it feels', say: how, kind: 'yes', act: async () => { put({ i: at, zoom: 1, m: 1 }); await to({ zoom: 0 }, 600); const a = at > M.address ? M.address : at, b = at > M.address ? at : M.top; V.i = a; return through(a, b); } });
  }

  const cap = el('p', 'cap'), title = el('p', 'part'), screen = el('div', 'screen'), shade = el('div', 'shade'), over = el('div', 'after'), box = el('div', 'story'); cap.setAttribute('aria-live', 'polite');
  const bars = el('div', 'dashes', parts.map((c, n) => { const b = el('button', '', el('i', '', el('b'))); b.setAttribute('aria-label', c.name); b.onclick = () => jump(n); return b; })), full = (b, w) => { b.querySelector('b').style.width = w; };
  const round = (d, label, f) => { const b = button('round', icon(d), f); b.setAttribute('aria-label', label); return b; };
  const sound = round(I.sound, '', () => { const on = playing; if (on) words?.pause(); voice.on = !voice.on; loud(); if (on) words?.play(); }), loud = () => { sound.replaceChildren(icon(voice.on ? I.sound : I.quiet)); sound.setAttribute('aria-label', voice.on ? 'Turn the voice off' : 'Turn the voice on'); };
  const toggle = () => playing ? pause() : resume(), main = button('round big', icon(I.pause), toggle);
  const keys = el('div', 'keys', button('mini', [icon(I.list), 'All details'], go.whole), round(I.prev, 'Back', () => jump(Math.max(0, k - 1))), main, round(I.skip, 'Next', () => onward()), button('mini', [icon(I.end), x ? 'Skip to fix' : 'Skip'], () => finish()));
  const state = on => { if (on !== playing) { if (playing) held = now(); else since = performance.now(); playing = on; } box.dataset.state = on ? 'on' : 'off'; main.replaceChildren(icon(on ? I.pause : I.play)); main.setAttribute('aria-label', on ? 'Pause' : 'Play'); };
  const pause = () => { if (!playing) return; state(false); words?.pause(); }, ended = () => box.dataset.end === 'yes', onward = () => k + 1 < parts.length ? jump(k + 1) : finish();
  const resume = () => { if (playing || ended()) return; go.play?.(); state(true); words?.play(); for (const f of parked.splice(0)) f(); }; // exactly where it stood
  const drop = () => { run++; words?.pause(); words = null; parked = []; hush(); };
  const marked = (text, kind) => { const w = kind && text.match(x ? new RegExp(`\\b(${partOf(x.id, s.hand).split(' ').at(-1)})\\b`, 'i') : KEY) || (kind && text.match(KEY)); return w ? [text.slice(0, w.index), el('em', kind, w[0]), text.slice(w.index + w[0].length)] : [text]; };
  async function jump(n) { // plays from this part to the end
    drop(); go.play?.(); over.hidden = true; box.dataset.end = 'no'; keys.hidden = cap.hidden = title.hidden = false; const mine = run; state(true);
    for (k = n; k < parts.length; k++) {
      const c = parts[k]; hit = c.ball ? strike(q.ball, s.hand) : null; fill(screen, c.ball ? hit.box : cv); shade.hidden = !!c.ball; fill(cap, ...marked(c.say, c.kind)); title.textContent = c.name; box.dataset.part = k;
      [...bars.children].forEach((b, j) => { full(b, j < k ? '100%' : '0'); b.setAttribute('aria-current', j === k); }); cv.setAttribute('aria-label', c.say);
      const bar = bars.children[k], ms = readTime(c.say), t0 = now(); let done = false; each(() => { if (done) return false; full(bar, `${Math.min(94, (now() - t0) / ms * 80)}%`); });
      words = talk(c.say); words.play(); await Promise.all([c.act(), words.done]); done = true; if (mine !== run || gone) return; words = null; full(bar, '100%');
      await rest(c.ball ? 700 : 350); if (mine !== run || gone) return;
    }
    finish();
  }
  function finish() { // the video is over: what to do now
    drop(); k = parts.length - 1; state(false); fill(screen, cv); shade.hidden = false; put(x ? { i: at, m: 1, zoom: 1 } : { i: M.top }); for (const b of bars.children) { full(b, '100%'); b.setAttribute('aria-current', false); } box.dataset.end = 'yes'; keys.hidden = cap.hidden = title.hidden = true; over.hidden = false; fill(over, ...go.end({ again: () => jump(0), fix: x ? far.fix || q.fix : '' }));
  }

  // A finger or a mouse: tap to pause, slide sideways for the next or the last part, pull down to leave.
  let grip = null; const settle = () => { box.style.transform = ''; box.style.opacity = ''; grip = null; };
  box.onpointerdown = e => { if (!e.target.closest('button') && e.isPrimary) grip = { x: e.clientX, y: e.clientY }; };
  box.onpointermove = e => { if (!grip) return; const dx = e.clientX - grip.x, dy = e.clientY - grip.y; grip.way ||= Math.hypot(dx, dy) < 12 ? '' : dy > Math.abs(dx) ? 'down' : Math.abs(dx) > Math.abs(dy) ? 'side' : 'none'; if (grip.way === 'down') { const d = Math.max(0, dy); box.style.transform = `translateY(${d}px)`; box.style.opacity = Math.max(.4, 1 - d / 500); } };
  box.onpointerup = e => { if (!grip) return; const { way, x: gx, y: gy } = grip, dx = e.clientX - gx, dy = e.clientY - gy; settle(); if (way === 'down' && dy > 90) return go.close(); if (ended()) return; if (way === 'side' && Math.abs(dx) > 50) return dx < 0 ? onward() : jump(Math.max(0, k - 1)); if (!way) toggle(); };
  box.onpointercancel = settle;
  const press = e => { if (!box.offsetParent || $('sheet').open || e.metaKey || e.ctrlKey || e.altKey) return; const f = { Escape: go.close, ' ': !ended() && !e.target.closest?.('button') && toggle, ArrowRight: !ended() && onward, ArrowLeft: !ended() && (() => jump(Math.max(0, k - 1))) }[e.key]; if (f) { e.preventDefault(); f(); } };

  fill(box, screen, shade, el('div', 'tools', round(I.no, 'Close', go.close), bars, sound), el('div', 'below', title, cap, keys), over); over.hidden = true; loud();
  const hide = () => { if (document.hidden) pause(); }; document.addEventListener('visibilitychange', hide); document.addEventListener('keydown', press); addEventListener('resize', draw);
  return { box, start: () => jump(0), finish, redraw: draw, pause, stop() { gone = true; drop(); brush.stop(); document.removeEventListener('visibilitychange', hide); document.removeEventListener('keydown', press); removeEventListener('resize', draw); } };
}
