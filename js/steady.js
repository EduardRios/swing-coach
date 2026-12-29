// Cancels camera shake. Follows patches of background from the setup frame through the swing,
// works out how the camera shifted, tilted or drifted closer, and undoes that in the body points.
const SIZE = 360, HALF = 6, MAX_PATCHES = 60;

function person(lm, w, h) { // box around the golfer, with room for the club, to be ignored
  if (!lm) return null;
  const xs = lm.map(p => p.x * w), ys = lm.map(p => p.y * h);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), m = (y1 - y0) * 0.12;
  return [x0 - m, y0 - m, x1 + m, y1 + m];
}
const inside = (b, x, y) => b && x > b[0] && x < b[2] && y > b[1] && y < b[3];

function pickPatches(g, w, h, box) { // spread-out spots with detail in both directions
  const cell = Math.round(Math.max(w, h) / 14), out = [], R = HALF + 2;
  for (let cy = R; cy < h - R; cy += cell) for (let cx = R; cx < w - R; cx += cell) {
    let best = null;
    for (let y = cy; y < Math.min(cy + cell, h - R); y += 3) for (let x = cx; x < Math.min(cx + cell, w - R); x += 3) {
      if (inside(box, x, y)) continue;
      let xx = 0, yy = 0, xy = 0;
      for (let j = -HALF; j <= HALF; j += 2) for (let i = -HALF; i <= HALF; i += 2) {
        const o = (y + j) * w + x + i, a = g[o + 1] - g[o - 1], b = g[o + w] - g[o - w];
        xx += a * a; yy += b * b; xy += a * b;
      }
      const score = (xx + yy) / 2 - Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy); // corner strength
      if (!best || score > best.score) best = { x, y, score };
    }
    if (best && best.score > 3500) out.push(best);
  }
  return out.sort((a, b) => b.score - a.score).slice(0, MAX_PATCHES);
}

function match(ref, cur, w, h, p, gx, gy, reach) { // find patch p of ref near (gx, gy) in cur
  const err = (x, y, stop) => {
    let mr = 0, mc = 0, n = 0;
    for (let j = -HALF; j <= HALF; j += 3) for (let i = -HALF; i <= HALF; i += 3) { mr += ref[(p.y + j) * w + p.x + i]; mc += cur[(y + j) * w + x + i]; n++; }
    const d = (mc - mr) / n; let e = 0;
    for (let j = -HALF; j <= HALF; j++) {
      let a = (p.y + j) * w + p.x - HALF, b = (y + j) * w + x - HALF;
      for (let i = -HALF; i <= HALF; i++, a++, b++) e += Math.abs(cur[b] - ref[a] - d);
      if (e > stop) return Infinity;
    }
    return e;
  };
  const m = HALF + 1; let best = Infinity, bx = 0, by = 0;
  const sx = Math.round(gx), sy = Math.round(gy);
  for (let y = Math.max(m, sy - reach); y <= Math.min(h - m - 1, sy + reach); y++)
    for (let x = Math.max(m, sx - reach); x <= Math.min(w - m - 1, sx + reach); x++) {
      const e = err(x, y, best); if (e < best) { best = e; bx = x; by = y; }
    }
  if (best / (2 * HALF + 1) ** 2 > 14) return null; // hidden or changed
  if (bx <= m || by <= m || bx >= w - m - 1 || by >= h - m - 1) return null;
  const sub = (l, r) => { const k = l + r - 2 * best; return k > 0 && Number.isFinite(k) ? Math.max(-.5, Math.min(.5, (l - r) / (2 * k))) : 0; };
  return { x: bx + sub(err(bx - 1, by, 1e9), err(bx + 1, by, 1e9)), y: by + sub(err(bx, by - 1, 1e9), err(bx, by + 1, 1e9)) };
}

// Shift + rotation + zoom taking setup-frame points to this frame: x' = a*x - b*y + c, y' = b*x + a*y + d
function solve(pairs) {
  const n = pairs.length; let mx = 0, my = 0, ux = 0, uy = 0;
  for (const [p, q] of pairs) { mx += p.x; my += p.y; ux += q.x; uy += q.y; }
  mx /= n; my /= n; ux /= n; uy /= n;
  let s = 0, a = 0, b = 0;
  for (const [p, q] of pairs) { const x = p.x - mx, y = p.y - my, u = q.x - ux, v = q.y - uy; s += x * x + y * y; a += x * u + y * v; b += x * v - y * u; }
  a /= s || 1; b /= s || 1;
  return [a, b, ux - a * mx + b * my, uy - b * mx - a * my];
}
const apply = ([a, b, c, d], p) => ({ x: a * p.x - b * p.y + c, y: b * p.x + a * p.y + d });
function robust(pairs) {
  // Try many two-point answers and keep the one most patches agree with.
  let best = [];
  for (let k = 0; k < 120; k++) {
    const i = (k * 7919) % pairs.length, j = (k * 104729 + 1 + (k % (pairs.length - 1))) % pairs.length;
    if (Math.hypot(pairs[i][0].x - pairs[j][0].x, pairs[i][0].y - pairs[j][0].y) < 40) continue;
    const m = solve([pairs[i], pairs[j]]);
    if (Math.abs(Math.hypot(m[0], m[1]) - 1) > 0.25) continue;
    const ok = pairs.filter(([p, q]) => { const r = apply(m, p); return Math.hypot(r.x - q.x, r.y - q.y) < 1.3; });
    if (ok.length > best.length) best = ok;
  }
  return best.length >= 6 && best.length >= pairs.length * 0.4 ? solve(best) : null;
}

// Adds f.cam (setup frame -> this frame, in 0..w pixels) to each frame from..to.
// Returns { ok, shake }: shake is the largest camera movement, as a share of picture height.
export async function steady(frames, w, h, ref, from, to) {
  const k = SIZE / Math.max(w, h), sw = Math.round(w * k), sh = Math.round(h * k);
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const grey = async f => {
    const img = new Image(), u = URL.createObjectURL(f.jpg); img.src = u;
    try { await img.decode(); ctx.drawImage(img, 0, 0, sw, sh); } finally { URL.revokeObjectURL(u); }
    const d = ctx.getImageData(0, 0, sw, sh).data, g = new Uint8Array(sw * sh);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return g;
  };
  while (ref < to && !frames[ref].jpg) ref++; // a picture can be missing if the phone was busy
  if (!frames[ref].jpg) return { ok: false, shake: 0 };
  const base = await grey(frames[ref]);
  // Ignore everywhere the golfer goes during the swing.
  let box = null;
  for (let i = from; i <= to; i++) { const b = person(frames[i].lm, sw, sh); if (b) box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b; }
  let patches = pickPatches(base, sw, sh, box);
  if (patches.length < 12) patches = pickPatches(base, sw, sh, person(frames[ref].lm, sw, sh));
  if (patches.length < 8) return { ok: false, shake: 0 };
  let good = 0, total = 0, shake = 0;
  const walk = async (i0, i1, dir) => {
    let m = [1, 0, 0, 0], prev = m, lost = 0;
    for (let i = i0; dir > 0 ? i <= i1 : i >= i1; i += dir) {
      if (!frames[i].jpg) { frames[i].cam = [m[0], m[1], m[2] / k, m[3] / k]; continue; }
      const cur = await grey(frames[i]), guess = m.map((v, j) => v + (v - prev[j]) * 0.5), pairs = [];
      const reach = lost ? 14 : 7;
      for (const p of patches) { const g = apply(guess, p), q = match(base, cur, sw, sh, p, g.x, g.y, reach); if (q) pairs.push([p, q]); }
      const next = pairs.length >= 6 ? robust(pairs) : null;
      total++;
      if (next) { prev = lost ? next : m; m = next; lost = 0; good++; } else { lost++; prev = m; }
      const mid = apply(m, { x: sw / 2, y: sh / 2 });
      shake = Math.max(shake, Math.hypot(mid.x - sw / 2, mid.y - sh / 2) / sh);
      frames[i].cam = [m[0], m[1], m[2] / k, m[3] / k];
    }
  };
  frames[ref].cam = [1, 0, 0, 0];
  await walk(ref + 1, to, 1);
  await walk(ref - 1, from, -1);
  return { ok: good >= total * 0.85, shake };
}

// Body points as if the camera had stayed exactly where it was at setup.
export function steadyFrames(frames, w, h) {
  return frames.map(f => {
    if (!f.cam || !f.lm) return f;
    const [a, b, c, d] = f.cam, n = a * a + b * b;
    return { ...f, lm: f.lm.map(p => { const x = p.x * w - c, y = p.y * h - d; return { x: (a * x + b * y) / n / w, y: (a * y - b * x) / n / h, visibility: p.visibility }; }) };
  });
}
