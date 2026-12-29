// One picture for your coach: the mistake, the fix, how sure the app is, and space for an answer.
import { toast } from './bits.js';
import { TEXT, words, cap, aimOf } from './coaching.js';
import { flagged, paint, when } from './film.js';
import { proof } from './advice.js';

export async function hand(file, title, text = '') { // the phone's own share menu, or a download where there is none
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title, ...(text ? { text } : {}) }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true;
}
export async function coachPicture(s, film) {
  const W = 1080, P = 56, cv = document.createElement('canvas'), c = cv.getContext('2d'), F = (w, z) => { c.font = `${w} ${z}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; }, x = s.main && !s.main.tune ? s.main : null; cv.width = W; cv.height = 2000;
  let y = 0; const put = (t, w, z, col, left = P, width = W - 2 * P, lead = 1.16) => { F(w, z); c.fillStyle = col; let line = ''; for (const q of `${t}`.split(' ')) { if (line && c.measureText(`${line} ${q}`).width > width) { y += z * lead; c.fillText(line, left, y); line = q; } else line = line ? `${line} ${q}` : q; } y += z * lead; c.fillText(line, left, y); };
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, 2000);
  put(x ? words(x.id, x.dir, s.hand).title : 'No clear mistake found', 800, 76, '#0d1330'); y += 6;
  put(`${s.view === 'side' ? 'Side view' : 'Front view'}, ${s.club === 'driver' ? 'driver or wood' : 'iron'}, ${new Date(s.id).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}`, 500, 34, '#566089'); y += 26;
  const half = (W - 2 * P - 20) / 2, tall = half * 880 / 780, a = document.createElement('canvas'), i = x ? s.marks[TEXT[x.id].at] : s.marks.top;
  await paint(a, s, film, i, x ? { issue: x } : {}); c.drawImage(a, P, y, half, tall); await paint(a, s, film, i, x ? { issue: x, m: 1 } : { mode: 'pro' }); c.drawImage(a, P + half + 20, y, half, tall); y += tall + 4;
  if (x) {
    const w = words(x.id, x.dir, s.hand), k = s.checks.find(q => q.id === x.id), top = y; put(`You, ${when(x.id).toLowerCase()}`, 700, 36, '#d3281c', P, half); y = top; put('What the app says to do', 700, 36, '#0a7d46', P + half + 20, half); y += 22;
    put(w.fix, 700, 46, '#0d1330'); y += 8; put(`${proof(x)}. Measured: ${cap(x.id, k.value)}. Middle pro: ${aimOf(k)}.`, 500, 32, '#566089');
    const more = flagged(s).filter(q => q !== x); if (more.length) { y += 14; put(`Also seen: ${more.map(q => words(q.id, q.dir, s.hand).title).join('. ')}.`, 500, 32, '#566089'); }
  }
  y += 40; c.fillStyle = '#eef1f8'; c.fillRect(P, y, W - 2 * P, 330); const box = y; y += 14; put('Coach, do you agree? What should I work on?', 700, 40, '#2140e8', P + 28); c.strokeStyle = '#b9c2de'; c.lineWidth = 2; for (let k = 1; k <= 3; k++) { c.beginPath(); c.moveTo(P + 28, box + 90 + k * 68); c.lineTo(W - P - 28, box + 90 + k * 68); c.stroke(); }
  y = box + 330 + 14; put('Made by a phone app that compares body positions with pro swings. No coach has checked it.', 500, 26, '#566089'); y += 40;
  const out = document.createElement('canvas'); out.width = W; out.height = Math.min(2000, Math.round(y)); out.getContext('2d').drawImage(cv, 0, 0); return new Promise(r => out.toBlob(b => r(new File([b], 'my-swing.jpg', { type: 'image/jpeg' })), 'image/jpeg', .9));
}
export async function shareSwing(s, film) { try { await hand(await coachPicture(s, film), 'My swing'); } catch (e) { console.error(e); toast('I couldn\'t make the picture. Try again.'); } }
