// Moving through a swing: how long each picture stays, and drawing without falling behind.
export const PACE = [2400, 2200, 2000]; // ms for going back, coming down and through to the finish: slow enough to follow, whatever the recording speed
export function clockOf(m) { // when each picture is shown, in ms
  const cut = [m.address, m.top, m.impact, m.finish], at = i => { let t = 0; for (let k = 0; k < 3; k++) t += PACE[k] * Math.max(0, Math.min(1, (i - cut[k]) / Math.max(1, cut[k + 1] - cut[k]))); return t; };
  return at;
}
// Draws the newest picture that was asked for and skips the ones in between when the phone is slow.
export function painter(draw) {
  let want = null, busy = false, alive = true;
  return { stop() { alive = false; }, async paint(o) { want = o; if (busy) return; busy = true; while (want && alive) { const q = want; want = null; try { await draw(q, () => !alive); } catch (e) { console.error(e); } } busy = false; } };
}
