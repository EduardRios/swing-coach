// Loads the body tracker. Everything runs on the phone; video is never sent anywhere.
import { FilesetResolver, PoseLandmarker } from '../vendor/vision_bundle.mjs';

let files, tracker, loading, model = 'full', clock = 0;

async function make(delegate) {
  files ||= await FilesetResolver.forVisionTasks('vendor/wasm');
  return PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: `vendor/models/pose_landmarker_${model}.task`, delegate },
    runningMode: 'VIDEO', numPoses: 1,
  });
}
export const loadTracker = () => loading ||= start().catch(e => { loading = null; throw e; }); // called early, while you still choose a video, so it is ready in time
async function start() {
  try { tracker = await make('GPU'); } catch (e) { console.warn('GPU tracking unavailable, using CPU', e); tracker = await make('CPU'); }
  const c = document.createElement('canvas'); c.width = 480; c.height = 854; c.getContext('2d').fillRect(0, 0, 480, 854); track(c, 1); // the first picture is always slow
}
export async function useLighterModel() { // for phones that cannot keep up
  if (model === 'lite') return;
  model = 'lite';
  const old = tracker, next = await make('GPU').catch(() => make('CPU'));
  tracker = next; old.close();
}
// The tracker needs a clock that only moves forward, even across different videos.
// The clock runs 30 times too fast on purpose: the tracker then smooths less, so the lines keep up with fast hands.
export function newClip() { const base = clock + 1000; return sec => base + sec * 30000; }
export function track(canvas, ms) {
  clock = Math.max(clock + 1, ms);
  const lm = tracker.detectForVideo(canvas, clock).landmarks[0];
  return lm ? lm.map(p => ({ x: +p.x.toFixed(4), y: +p.y.toFixed(4), visibility: +(p.visibility ?? 1).toFixed(2) })) : null;
}
export const toJpeg = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.72));

export function fit(canvas, vw, vh, max = 854) {
  const k = Math.min(1, max / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
