const BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
export function skeleton(ctx, lm, w, h) {
  if (!lm) return;
  const u = Math.max(w, h) / 854;
  ctx.lineCap = 'round';
  for (const [col, width] of [['rgba(0,0,0,.55)', 7], ['#fff', 3.5]]) {
    ctx.strokeStyle = col; ctx.lineWidth = width * u;
    ctx.beginPath();
    for (const [a, b] of BONES) { ctx.moveTo(lm[a].x * w, lm[a].y * h); ctx.lineTo(lm[b].x * w, lm[b].y * h); }
    ctx.stroke();
  }
  ctx.fillStyle = '#ff6a3d';
  for (const i of [11,12,13,14,15,16,23,24,25,26,27,28]) { ctx.beginPath(); ctx.arc(lm[i].x * w, lm[i].y * h, 5 * u, 0, 7); ctx.fill(); }
}
// Where your head and back were at setup, so movement is easy to see.
export function setupGuide(ctx, s, w, h) {
  const m = (a, b) => ({ x: (s[a].x + s[b].x) / 2, y: (s[a].y + s[b].y) / 2 });
  const hd = m(7, 8), sh = m(11, 12), hp = m(23, 24), T = Math.hypot(sh.x - hp.x, sh.y - hp.y);
  ctx.save();
  ctx.setLineDash([T * .08, T * .07]); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3 * Math.max(w, h) / 854;
  ctx.beginPath(); ctx.arc(hd.x, hd.y, T * .27, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(sh.x, sh.y); ctx.stroke();
  ctx.restore();
}
