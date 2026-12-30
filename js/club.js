// Finds the club: a thin straight line that starts in your hands and was not in the background.
// Works on the saved pictures, after camera movement is cancelled. Says "not seen" instead of guessing.
const SIZE = 90;            // pictures are scaled so your back is this many pixels long
const STEP = 2, BINS = 180; // the club direction, in steps of 2 degrees
const NEAR = .22, FAR = 2.15; // where along the club to look, in back lengths from the hands
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const holdAt = p => p[17] && p[18] && p[19] && p[20] ? mid(mid(p[15], p[16]), mid(mid(p[17], p[19]), mid(p[18], p[20]))) : mid(p[15], p[16]);
export const HEAD = 33, GRIP = 34; // the club is stored as two more body points
const turn = (a, b) => ((a - b) % 360 + 540) % 360 - 180; // from b to a, the short way
export const clubAngle = p => Math.atan2(p[HEAD].y - p[GRIP].y, p[HEAD].x - p[GRIP].x) * 180 / Math.PI;

// One small grey picture per frame, all cut to the same area around the golfer and lined up with the setup picture.
async function greys(frames, poses, w, h, T, from, to) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = from; i <= to; i++) if (poses[i]) { const g = holdAt(poses[i]); x0 = Math.min(x0, g.x); x1 = Math.max(x1, g.x); y0 = Math.min(y0, g.y); y1 = Math.max(y1, g.y); }
  const pad = T * (FAR + .1), k = SIZE / T;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w, x1 + pad); y1 = Math.min(h, y1 + pad);
  const W = Math.round((x1 - x0) * k), H = Math.round((y1 - y0) * k), c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true }), out = [];
  ctx.imageSmoothingQuality = 'high';
  for (let i = from; i <= to; i++) {
    const f = frames[i]; if (!f.jpg) { out[i] = null; continue; }
    const img = new Image(), u = URL.createObjectURL(f.jpg); img.src = u;
    try { await img.decode(); } catch { out[i] = null; URL.revokeObjectURL(u); continue; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    if (f.cam) { const [a, b, cc, d] = f.cam, n = a * a + b * b; ctx.transform(a / n, -b / n, b / n, a / n, -(a * cc + b * d) / n, -(a * d - b * cc) / n); }
    ctx.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(u);
    const d = ctx.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H);
    for (let p = 0, q = 0; p < g.length; p++, q += 4) g[p] = (d[q] * 77 + d[q + 1] * 150 + d[q + 2] * 29) >> 8;
    out[i] = g;
  }
  return { g: out, W, H, k, x0, y0 };
}
// What the place looks like without you: the middle value over pictures spread along the path of the hands.
function background(G, poses, from, to) {
  const at = []; let sum = 0, last = null; const path = [];
  for (let i = from; i <= to; i++) { if (!G.g[i] || !poses[i]) continue; const p = holdAt(poses[i]); if (last) sum += Math.hypot(p.x - last.x, p.y - last.y); last = p; path.push([i, sum]); }
  const N = 15; for (let k = 0; k < N; k++) { const want = sum * k / (N - 1); at.push(path.reduce((b, x) => Math.abs(x[1] - want) < Math.abs(b[1] - want) ? x : b)[0]); }
  const list = [...new Set(at)].map(i => G.g[i]), n = list.length, B = new Uint8Array(G.W * G.H), v = new Uint8Array(n);
  for (let p = 0; p < B.length; p++) {
    for (let j = 0; j < n; j++) { const x = list[j][p]; let q = j; while (q > 0 && v[q - 1] > x) { v[q] = v[q - 1]; q--; } v[q] = x; }
    B[p] = v[n >> 1];
  }
  return B;
}
const COS = [], SIN = []; for (let b = 0; b < BINS; b++) { COS[b] = Math.cos(b * STEP * Math.PI / 180); SIN[b] = Math.sin(b * STEP * Math.PI / 180); }

const near = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
const OFF = []; for (let o = -30; o <= 30; o += 2) OFF.push(o); // the body tracker can be a hand's width off

// How much each direction looks like a club, for one picture.
function look(G, B, i, pose, far, side) { // far[b]: how unlikely this direction is for a golfer; the impossible ones are skipped
  const { W, H, k } = G, g = G.g[i], P = pose.map(p => ({ x: (p.x - G.x0) * k, y: (p.y - G.y0) * k })), hold = holdAt(P), cx = hold.x, cy = hold.y;
  const score = new Float32Array(BINS), len = new Float32Array(BINS), off = new Float32Array(BINS), sums = new Float32Array(OFF.length), ends = new Float32Array(OFF.length);
  const r0 = NEAR * SIZE, r1 = FAR * SIZE, head = mid(P[7], P[8]);
  // Sleeves and the head also make lines, so skip them.
  const skip = new Uint8Array(W * H), arms = [[P[11], P[13]], [P[13], P[15]], [P[12], P[14]], [P[14], P[16]]];
  if (side) arms.push([P[23], P[25]], [P[25], P[27]], [P[24], P[26]], [P[26], P[28]], [P[11], P[23]], [P[12], P[24]]); // from the side, trouser edges look like a club
  const bx = [...P.slice(11, 17), head, ...(side ? P.slice(23, 29) : [])], X0 = Math.max(0, Math.min(...bx.map(p => p.x)) - 25 | 0), X1 = Math.min(W, Math.max(...bx.map(p => p.x)) + 25 | 0), Y0 = Math.max(0, Math.min(...bx.map(p => p.y)) - 25 | 0), Y1 = Math.min(H, Math.max(...bx.map(p => p.y)) + 25 | 0);
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const p = { x, y }; if (Math.hypot(x - cx, y - cy) > r0 && (Math.hypot(x - head.x, y - head.y) < 20 || arms.some(([a, b]) => near(p, a, b) < 13))) skip[y * W + x] = 1; }
  const D = new Int16Array(W * H); for (let p = 0; p < D.length; p++) D[p] = g[p] - B[p];
  for (let b = 0; b < BINS; b++) {
    if (far[b] > 70) continue;
    const c = COS[b], s = SIN[b], step = [3, 5].map(e => Math.round(c * e) * W - Math.round(s * e));
    for (let n = 0; n < OFF.length; n++) {
      const o = OFF[n], dx = c * 2, dy = s * 2; let sum = 0, top = 0, end = 0, x = cx + c * r0 - s * o, y = cy + s * r0 + c * o;
      for (let r = r0; r < r1; r += 2, x += dx, y += dy) {
        if (x < 8 || y < 8 || x >= W - 8 || y >= H - 8) break;
        const p = (y | 0) * W + (x | 0); let resp = 0;
        if (!skip[p]) {
          const m = D[p], up = m > 0 ? 1 : -1, am = up * m;
          if (am > 3) for (let e = 0; e < 2; e++) {
            const q = p + step[e], t = p - step[e], v = Math.max(Math.min(up * (m - D[q]), up * (m - D[t])), Math.min(up * (g[p] - g[q]), up * (g[p] - g[t])));
            if (v > resp) resp = v;
          }
          if (resp > am) resp = am; if (resp > 26) resp = 26;
        }
        sum += (resp - 9) * 1.33;
        if (sum > top) { top = sum; end = r; }
        if (sum < top - 260) break;
      }
      sums[n] = top; ends[n] = end;
    }
    // Grass and branches give many lines side by side. A club is one line on its own.
    let best = 0;
    OFF.forEach((o, n) => {
      if (Math.abs(o) > 20) return;
      let other = 0; OFF.forEach((u, j) => { const d = Math.abs(u - o); if (d >= 6 && d <= 10) other = Math.max(other, sums[j]); });
      const v = sums[n] - other - Math.max(0, Math.abs(o) - 8) * 12; if (v > best) { best = v; len[b] = ends[n] / SIZE; off[b] = o / SIZE; }
    });
    score[b] = best;
  }
  return { score, len, off };
}
// Which directions a golfer can hold the club in at this moment, compared with the arms. Degrees outside that.
function odd(b, pose, i, s) {
  const S = mid(pose[11], pose[12]), g = holdAt(pose), arm = Math.atan2(g.y - S.y, g.x - S.x) * 180 / Math.PI;
  let d = ((b * STEP - arm) % 360 + 540) % 360 - 180;
  const { address, start, impact } = s.marks;
  if (s.view === 'side') return i <= (start ?? address) ? Math.max(0, Math.abs(d) - 40) : Math.max(0, Math.abs(d) - 160);
  d *= Math.sign(s.setup[s.hand === 'left' ? 12 : 11].x - s.setup[s.hand === 'left' ? 11 : 12].x) || 1; // plus = the club is behind the arms going back
  if (i <= (start ?? address)) return Math.max(0, Math.abs(d) - 35);
  const lo = i < impact - 1 ? -35 : i <= impact + 1 ? -45 : -170, hi = i < impact - 1 ? 150 : i <= impact + 1 ? 80 : 45;
  return Math.max(0, lo - d, d - hi);
}
export async function findClub(frames, poses, w, h, s, small = null) { // poses: body points in setup pixels. small: the grey pictures of an earlier look, so they are made only once
  const { from = 0, finish } = s.marks, to = Math.min(frames.length - 1, finish), T = Math.hypot(...['x', 'y'].map(k => mid(s.setup[11], s.setup[12])[k] - mid(s.setup[23], s.setup[24])[k]));
  const G = small || await greys(frames, poses, w, h, T, from, to), B = background(G, poses, from, to), idx = [], E = [];
  for (let i = from; i <= to; i++) if (G.g[i] && poses[i]) { if (i % 6 === 0) await new Promise(r => setTimeout(r)); idx.push(i); const far = Array.from({ length: BINS }, (_, b) => odd(b, poses[i], i, s)), e = look(G, B, i, poses[i], far, s.view === 'side'); e.fit = e.score.map((v, b) => Math.min(v, 900) - Math.min(900, far[b] * 12)); e.full = e.score.map((v, b) => v - far[b] * 12); E.push(e); }
  // Best path through all pictures: strong lines, and a club that does not jump around.
  const most = 32, back = []; let cost = E[0].fit.slice();
  for (let n = 1; n < E.length; n++) {
    const next = new Float32Array(BINS), bk = new Int16Array(BINS), gap = idx[n] - idx[n - 1];
    for (let b = 0; b < BINS; b++) {
      let best = -1e9, arg = b;
      for (let d = -most; d <= most; d++) { const a = (b + d + BINS) % BINS, v = cost[a] - Math.abs(d) * 7 / gap; if (v > best) { best = v; arg = a; } }
      next[b] = best + E[n].fit[b]; bk[b] = arg;
    }
    back[n] = bk; cost = next;
  }
  let b = cost.indexOf(Math.max(...cost)); const out = frames.map(() => null);
  for (let n = E.length - 1; n >= 0; n--) {
    // The best other answer. A slightly different line through the same club is not another answer.
    const e = E[n], end = (q, k) => ({ x: COS[q] * e.len[q] * k - SIN[q] * e.off[q], y: SIN[q] * e.len[q] * k + COS[q] * e.off[q] }), apart = (q, k) => { const u = end(q, k), v = end(b, k); return Math.hypot(u.x - v.x, u.y - v.y); };
    let rival = 0; for (let q = 0; q < BINS; q++) { const d = Math.abs((q - b + BINS * 1.5) % BINS - BINS / 2); if (d > 5 && (d > 18 || apart(q, .6) > .3)) rival = Math.max(rival, e.full[q]); }
    out[idx[n]] = { a: b * STEP, len: +e.len[b].toFixed(2), off: +e.off[b].toFixed(2), score: Math.round(e.score[b]), fit: Math.round(e.fit[b]), full: Math.round(e.full[b]), rival: Math.round(rival) }; if (n) b = back[n][b];
  }
  return { club: out, T, small: G };
}

// Keeps only the pictures where the club is clear AND the movement makes sense, then fills tiny gaps.
// Gives [angle, length, how far beside the hands, 1 if filled in] per picture, or null for "not seen".
export function tidy(raw, s) {
  const { address, start = address, top, impact } = s.marks, front = s.view === 'front';
  const way = front ? Math.sign(s.setup[s.hand === 'left' ? 12 : 11].x - s.setup[s.hand === 'left' ? 11 : 12].x) || 1 : 0; // which way the club turns going back
  const c = raw.map((k, i) => k && k.fit >= 350 && k.full >= 1.35 * k.rival && k.len >= .6 && (front || i <= impact + 1 || k.a < 65 || k.a > 115) ? { i, ...k } : null).filter(Boolean);
  // The longest run of readings that agree with each other.
  const fits = (p, q) => {
    const n = q.i - p.i, d = turn(q.a, p.a); if (Math.abs(d) > 14 + 34 * n) return false;
    if (n > 8 && q.i > start) return n < 25; // too far apart to compare
    if (q.i <= start) return Math.abs(d) < 12;
    if (!front) return true;
    if (q.i <= top - 3) return d * way > -7;
    if (p.i >= top + 3 && q.i <= impact + 12) return d * way < 7;
    return true;
  };
  const sum = [], prev = []; let end = -1;
  c.forEach((q, n) => { sum[n] = q.fit; prev[n] = -1; for (let m = n - 1; m >= 0 && m > n - 30; m--) if (sum[m] + q.fit > sum[n] && fits(c[m], q)) { sum[n] = sum[m] + q.fit; prev[n] = m; } if (end < 0 || sum[n] > sum[end]) end = n; });
  const keep = []; for (let n = end; n >= 0; n = prev[n]) keep.unshift(c[n]);
  const out = raw.map(() => null), mid3 = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  keep.forEach((q, n) => { const by = keep.slice(Math.max(0, n - 3), n + 4); out[q.i] = [q.a, Math.max(.8, mid3(by.map(x => x.len))), mid3(by.map(x => x.off))]; });
  for (let n = 1; n < keep.length; n++) {
    const p = keep[n - 1], q = keep[n], g = q.i - p.i, d = turn(q.a, p.a);
    if (g > 1 && (g <= 3 && Math.abs(d) < 45 || g <= 10 && Math.abs(d) < 14)) for (let j = 1; j < g; j++) out[p.i + j] = [p.a + d * j / g, ...[1, 2].map(m => out[p.i][m] + (out[q.i][m] - out[p.i][m]) * j / g), 1];
  }
  for (let i = 0; i < out.length; i++) if (out[i]) { let e = i; while (out[e + 1]) e++; if (e - i < 4) for (let j = i; j <= e; j++) out[j] = null; i = e; } // a few lonely readings are usually wrong
  // Hide the 2-degree steps while the club moves slowly. When it moves fast, stay exactly on the shaft.
  return out.map((k, i) => { const a = out[i - 1], b = out[i + 1]; if (!k) return null; return [+(k[0] + (a && b && Math.abs(turn(a[0], k[0])) < 7 && Math.abs(turn(b[0], k[0])) < 7 ? (turn(a[0], k[0]) + turn(b[0], k[0])) / 4 : 0)).toFixed(1), +k[1].toFixed(2), +k[2].toFixed(2), ...(k[3] ? [1] : [])]; });
}
// Adds the club to a body (in pixels). T is the back length.
export function withClub(p, k, T) {
  if (!p || !k) return p; const h = holdAt(p), a = k[0] * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), out = p.slice();
  const g = out[GRIP] = { x: h.x - n * (k[2] || 0) * T, y: h.y + c * (k[2] || 0) * T, v: 1 }; out[HEAD] = { x: g.x + c * k[1] * T, y: g.y + n * k[1] * T, v: 1 }; return out;
}
