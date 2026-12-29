// Reads the same swing more than once. The body tracker is a little unsure in every picture, so one reading can invent a mistake.
// Each extra reading shows it the same pictures in another way: mirrored, or a little smaller. A real mistake shows up in all of them.
import { track, newClip, fit } from './pose.js';

const other = i => i === 0 ? 0 : i <= 3 ? i + 3 : i <= 6 ? i - 3 : i % 2 ? i + 1 : i - 1; // left point <-> right point
const unmirror = lm => lm && lm.map((_, i) => ({ ...lm[other(i)], x: 1 - lm[other(i)].x }));
export const WAYS = [{ name: 'mirrored', flip: true, k: 1 }, { name: 'smaller', flip: false, k: .86 }];

export async function readAgain(frames, w, h, way, onStep = () => {}) { // gives the body points of every picture, seen this way
  const c = document.createElement('canvas'), W = Math.round(w * way.k), H = Math.round(h * way.k); c.width = W; c.height = H;
  const x = c.getContext('2d'), ms = newClip(), t0 = frames[0].t, out = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]; if (!f.jpg) { out.push(f.lm); continue; }
    const b = await createImageBitmap(f.jpg).catch(() => null); if (!b) { out.push(f.lm); continue; }
    x.setTransform(way.flip ? -1 : 1, 0, 0, 1, way.flip ? W : 0, 0); x.drawImage(b, 0, 0, W, H); b.close?.();
    const lm = track(c, ms(f.t - t0)); out.push(way.flip ? unmirror(lm) : lm); if (i % 8 === 0) onStep(i / frames.length);
  }
  return out;
}
