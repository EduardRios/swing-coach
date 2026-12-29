// One swing. First the coach explains the main mistake (story.js). Behind it is the whole swing, with every moment.
import { $, el, fill, button, icon, I, mark, small, toast, dayOf, clock, count, sheet, pick } from './bits.js';
import { show, enter, back, backHome } from './shell.js';
import { TEXT, RIGHT, words, cap } from './coaching.js';
import { story } from './story.js';
import { MOMENTS, MEANS, when, flagged, openFilm, paint } from './film.js';
import { clockOf, painter } from './deck.js';
import { gauge } from './charts.js';
import { judge, forget } from './engine.js';
import { refused } from './advice.js';
import { framesOf, readsOf, updateSwing, deleteSwing } from './store.js';
import { openPractice } from './train.js';
import { shareSwing } from './share.js';
import { sinceLast, changeCard } from './change.js';
import { openVersus } from './versus.js';
import { start } from './record.js';
import { afterwards, inOrder } from './after.js';

let stop = () => {}; // ends whatever the open swing is doing
export const closeSwing = () => { stop(); stop = () => {}; };
const seenClub = s => { const a = s.marks.address, b = Math.min(s.marks.finish, s.marks.impact + 6); return s.shaft?.length ? s.shaft.slice(a, b + 1).filter(Boolean).length / (b - a + 1) : 0; };

export async function openSwing(s, onLeave, first = null) { // first: the mistake to start with
  closeSwing(); show('swing'); const box = $('swing'); box.replaceChildren(el('div', 'stage'));
  let gone = false; enter(() => { closeSwing(); onLeave(); }); stop = () => { gone = true; };
  const film = await openFilm(s); if (gone) return film?.close();
  if (!film) { box.replaceChildren(el('div', 'read', el('h1', '', 'The pictures of this swing are gone'), button('btn', 'Go back', back))); return; }

  const leaves = film.heads.some(p => p && (p.x < 0 || p.x > s.w || p.y < 0)); // some of the club path is only a guess from its angle
  const M = s.marks, list = MOMENTS.filter(([k]) => M[k] != null && (k !== 'through' || flagged(s).some(f => TEXT[f.id].at === k))), /* the moment after the hit only shows when something is wrong there */
    tick = clockOf(M), there = f => f && M[TEXT[f.id].at] != null;
  let x = null, i = M.top, mode = 'me', run = 0; // x: the mistake shown. i: the picture.
  const cv = el('canvas', 'pic'); cv.setAttribute('role', 'img'); cv.tabIndex = 0;
  const brush = painter((q, stale) => paint(cv, s, film, q.i, { ...q, stale }));
  const issuesAt = k => flagged(s).filter(f => TEXT[f.id].at === k), goodAt = k => s.checks.filter(c => c.status === 'good' && TEXT[c.id].at === k);
  const isMain = f => f && s.main && f.id === s.main.id && !s.main.tune, kindOf = f => f.sure ? 'no' : 'maybe', kindAt = k => { const f = issuesAt(k); return f.length ? f.some(z => z.sure) ? 'no' : 'maybe' : goodAt(k).length ? 'yes' : ''; };
  const colours = k => [...goodAt(k).map(c => ({ part: TEXT[c.id].part, kind: 'yes' })), ...issuesAt(k).map(f => ({ part: TEXT[f.id].part, kind: f.sure ? 'no' : 'later' }))];

  /* ---- the picture ---- */
  const stage = el('div', 'stage', cv), hint = el('p', 'hint');
  const modes = pick([['me', 'Me'], ['pro', 'Next to a pro'], ['club', 'Club path']], 'me', v => { halt(); mode = v; if (v === 'club') moment('finish'); else draw(); }, 'What to show'); if (seenClub(s) < .45) modes.lastChild.remove();
  const bar = el('div', 'tools', button('round', icon(I.back), back), el('b', '', 'All details'), button('round', icon(I.share), () => shareSwing(s, film)));
  bar.firstChild.setAttribute('aria-label', 'Back'); bar.lastChild.setAttribute('aria-label', 'Send to your coach');
  const draw = () => {
    const at = list.find(([k]) => M[k] === i)?.[0], use = there(x) ? x : null;
    brush.paint({ i, mode, issue: use, parts: at ? colours(at) : [] });
    hint.hidden = mode !== 'club';
    cells.forEach(c => c.setAttribute('aria-pressed', c.dataset.k === at)); needle.style.left = `${place(i)}%`;
    cv.setAttribute('aria-label', use ? words(use.id, use.dir, s.hand).title : `Your swing ${at ? list.find(q => q[0] === at)[2].toLowerCase() : 'between two moments'}`);
  };
  hint.append(el('b', 'back', 'Going back'), el('b', 'down', 'Coming down'), leaves ? el('span', '', 'The club leaves the picture. Film from further back.') : '');

  /* ---- moving through the swing ---- */
  const cells = list.map(([k, name]) => { const c = el('button', 'cell', el('canvas'), el('span', '', name), mark(kindAt(k))); c.dataset.k = k; c.onclick = () => { halt(); moment(k); }; return c; });
  const place = f => { const n = list.length; let k = 0; while (k < n - 1 && M[list[k + 1][0]] <= f) k++; const a = M[list[k][0]], b = k < n - 1 ? M[list[k + 1][0]] : a + 1; return (k + .5 + (k < n - 1 ? (f - a) / Math.max(1, b - a) : 0)) / n * 100; };
  const needle = el('i', 'needle'), playKey = button('play', icon(I.play), () => { playing ? halt() : play(); }), strip = el('div', 'strip', playKey, el('div', 'cells', ...cells, needle));
  let playing = false; const key = on => { playing = on; playKey.replaceChildren(icon(on ? I.pause : I.play)); playKey.setAttribute('aria-label', on ? 'Stop' : 'Play to the next moment'); };
  const halt = () => { run++; key(false); };
  function play(goal) { // plays to the next moment and stops there
    const mine = ++run; if (i >= M.finish) i = M.address; const end = goal ?? list.map(([k]) => M[k]).find(f => f > i) ?? M.finish, a = tick(i), b = tick(end); key(true); let t0;
    return new Promise(ok => { const go = now => { if (mine !== run || gone) return ok(false); t0 ??= now; const t = a + now - t0;
      if (t >= b) { i = end; key(false); land(); return ok(true); }
      let k = i; while (k < end && tick(k + 1) <= t) k++; if (k !== i) { i = k; draw(); } requestAnimationFrame(go); }; requestAnimationFrame(go); });
  }
  const land = () => { const k = list.find(([q]) => M[q] === i)?.[0]; if (k) return moment(k); draw(); };
  // In the whole swing: slide a finger over the picture to move through it, or use the arrow keys.
  let grip = null; cv.onpointerdown = e => { grip = { x: e.clientX, i, moved: false }; }; cv.onpointermove = e => { if (!grip) return; const d = e.clientX - grip.x; if (Math.abs(d) > 8 && !grip.moved) { grip.moved = true; halt(); cv.setPointerCapture(e.pointerId); } if (grip.moved) { const f = Math.max(M.address, Math.min(M.finish, grip.i + Math.round(d / cv.clientWidth * (M.finish - M.address)))); if (f !== i) { i = f; draw(); } } };
  cv.onpointerup = () => { if (grip?.moved) land(); else if (grip) playing ? halt() : play(); grip = null; }; cv.onpointercancel = () => { grip = null; };
  cv.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); halt(); i = Math.max(M.address, Math.min(M.finish, i + d)); land(); } };

  /* ---- the coach ---- */
  const text = el('div', 'read'), whole = el('div', 'whole', bar, el('div', 'look', stage, hint, strip), el('div', 'words', text)); let coach = null;
  const showWhole = () => { coach?.stop(); coach = null; box.replaceChildren(whole); scrollTo(0, 0); moment(list.find(([k]) => M[k] === i)?.[0] || 'top'); };
  function explain(f, from) { // from: opened from the details, so closing goes back there
    halt(); coach?.stop(); const r = s.who !== 'other' && (!f || f.tune || isMain(f)) ? sinceLast(s) : null, away = open => { coach.pause(); open(() => { show('swing'); coach?.redraw(); }); }; // another screen, then back here
    coach = story(s, film, f, r, { close: from ? showWhole : back, whole: showWhole, end: q => afterwards(s, f, q, { whole: showWhole, practise: () => away(z => openPractice(s, f, z)), next: async () => { await backHome(); start(); }, tell: q2 => explain(q2, from), retold: () => { film.frame(); looks(); explain(there(s.main) ? s.main : null, from); } }) });
    box.replaceChildren(coach.box); coach.start();
  }

  /* ---- the whole swing ---- */
  const learn = f => { const b = el('button', 'row', mark(kindOf(f)), el('span', '', el('b', '', words(f.id, f.dir, s.hand).title), el('small', '', `${isMain(f) ? 'Fix this first' : f.sure ? 'It can wait' : 'Maybe'}. Watch the video`)), icon(I.next)); b.onclick = () => explain(f, true); return b; };
  const other = f => { const b = learn(f), n = b.querySelector('small'); n.textContent = `${MOMENTS.find(q => q[0] === TEXT[f.id].at)[2]}. ${n.textContent}`; return b; };
  const right = c => el('div', 'row flat', mark('yes'), el('span', '', el('b', '', RIGHT[c.id])));
  function moment(k) {
    if (M[k] == null) k = 'top';
    i = M[k]; x = issuesAt(k)[0] || null; const n = list.find(q => q[0] === k), bad = issuesAt(k), good = goodAt(k).filter(c => !bad.some(f => TEXT[f.id].part === TEXT[c.id].part)), all = flagged(s), sure = all.filter(f => f.sure).length, oks = s.checks.filter(c => c.status === 'good').length;
    const total = !s.checks.some(c => c.status !== 'unsure') ? 'I couldn\'t see you clearly in this video.' : [`${oks} right`, sure ? count(sure, 'mistake') : '', all.length - sure ? `${all.length - sure} maybe` : ''].filter(Boolean).join(', ');
    const num = el('details', '', el('summary', '', 'Every measurement'), el('div', 'nums', list.map(([q, , t]) => { const cs = s.checks.filter(c => TEXT[c.id].at === q); return cs.length ? el('section', '', el('h3', '', t), cs.map(c => el('div', 'num', el('p', 'line', el('b', '', TEXT[c.id].label), el('span', { good: 'yes', bad: 'no', warn: 'maybe' }[c.status] || '', refused(s, c.id) ? 'You said no' : { good: 'Good', bad: 'Off', warn: 'Maybe off', rough: 'Too rough to judge', unsure: 'Not seen' }[c.status])), c.status === 'unsure' ? null : gauge(c, s.club), c.status === 'unsure' ? null : el('p', 'dim', `You: ${small(cap(c.id, c.value))}. Middle pro: ${small(cap(c.id, c.typical))}.`)))) : null; })));
    const away = inOrder(s).filter(f => TEXT[f.id].at !== k), last = s.who === 'other' ? null : sinceLast(s);
    fill(text, modes, el('p', 'total', `In this swing: ${total}`), el('h1', '', n[1]), el('p', 'mean', MEANS[k]),
      bad.length || good.length ? el('div', 'rows', bad.map(learn), good.map(right)) : el('p', 'dim', k === 'halfBack' || k === 'halfDown' ? 'I couldn\'t see the club well enough to judge this moment.' : 'I couldn\'t see this moment well enough to judge it.'),
      el('p', 'legend', mark('yes'), 'right', mark('no'), 'mistake', mark('maybe'), 'maybe'),
      button('btn', [icon(I.play), 'Watch the explanation'], () => explain(there(s.main) ? s.main : null, true)), away.length ? el('h2', '', 'More mistakes in this swing') : null, away.length ? el('div', 'rows', away.map(other)) : null, last ? el('h2', '', 'Better than last time?') : null, last ? changeCard(last, () => openVersus(last, () => { show('swing'); draw(); })) : null, num,
      el('div', 'rows', action(I.share, 'Send to your coach', 'A picture with the mistake, the fix and space for an answer', () => shareSwing(s, film)), action(I.body, s.who === 'other' ? 'This is someone else' : 'This is me', 'Change whose swing this is', whose), action(I.no, 'Delete this swing', 'This can\'t be undone', remove)),
      el('p', 'foot', `${s.view === 'side' ? 'Side view' : 'Front view'}, ${s.club === 'driver' ? 'driver or wood' : 'iron'}, ${dayOf(s.id).toLowerCase()} ${clock(s.id)}. ${s.hand === 'left' ? 'Left' : 'Right'}-handed.${film.whole ? '' : ' The full video is no longer kept, only the main moments.'}`));
    draw();
  }
  const action = (d, a, b, f) => { const r = el('button', 'row', icon(d), el('span', '', el('b', '', a), el('small', '', b)), icon(I.next)); r.onclick = f; return r; };
  const whose = () => { const close = sheet(el('h2', '', 'Whose swing is this?'), pick([['me', 'Me'], ['other', 'Someone else']], s.who, async v => { s.who = v; const f = await framesOf(s.id), r = await readsOf(s.id); judge(s, f, r.map(q => q.map(z => z.lm))); await updateSwing(s); film.frame(); moment('top'); looks(); close(); toast(v === 'me' ? 'Counted as your swing.' : 'Kept out of your own progress.'); })); };
  const remove = () => { const close = sheet(el('h2', '', 'Delete this swing?'), el('p', '', 'The pictures and the numbers will be gone.'), el('div', 'pair', button('btn danger', 'Delete it', async () => { close(); await deleteSwing(s.id); forget(s.id); back(); }), button('btn line', 'Keep it', () => close()))); };
  async function tiny() { for (const c of cells) { const k = c.dataset.k, big1 = el('canvas'), f = issuesAt(k)[0]; if (gone) return; await paint(big1, s, film, M[k], f ? { issue: f, quiet: true } : { parts: colours(k) }); const t = c.firstChild; t.width = 132; t.height = 149; t.getContext('2d').drawImage(big1, 0, 0, 132, 149); } }
  const looks = () => { cells.forEach(c => c.lastChild.replaceWith(mark(kindAt(c.dataset.k)))); tiny().catch(console.error); };

  stop = () => { gone = true; run++; coach?.stop(); brush.stop(); film.close(); };
  looks(); const f = first && flagged(s).find(q => q.id === first) || s.main; explain(there(f) ? f : null);
}
