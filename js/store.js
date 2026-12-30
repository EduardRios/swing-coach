// Your swings, kept in this browser. Four drawers:
// swings: the numbers. bodies: your body points in every picture, tiny, kept for ever, so any swing can be judged again.
// stills: the pictures of the moments that matter, kept for ever. frames: the whole video as pictures, only for the newest swings.
const KEEP_VIDEO = 40, NAMES = ['swings', 'bodies', 'stills', 'frames'];
let db;
const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function store(name, mode = 'readonly') {
  if (!db) {
    const r = indexedDB.open('swing-coach-2', 1);
    r.onupgradeneeded = () => { for (const n of NAMES) r.result.createObjectStore(n, n === 'swings' ? { keyPath: 'id' } : undefined); };
    db = await done(r);
  }
  return db.transaction(name, mode).objectStore(name);
}
// Pictures are stored as plain bytes. Safari can refuse to store pictures as files, for example in a private window. Older swings still have files.
const raw = async j => j instanceof Blob ? j.arrayBuffer() : j || null, pic = j => j instanceof ArrayBuffer ? new Blob([j], { type: 'image/jpeg' }) : j;
const each = async (v, f) => Array.isArray(v) ? Promise.all(v.map(f)) : Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await f(x)])));
const drawn = name => name === 'stills' || name === 'frames';
const get = async (name, id) => { const v = await done((await store(name)).get(id)); return v && drawn(name) ? each(v, pic) : v; };
const put = async (name, v, id) => { if (drawn(name)) v = await each(v, raw); return done((await store(name, 'readwrite')).put(v, id)); }, drop = async (name, id) => done((await store(name, 'readwrite')).delete(id));

/* ---------- body points, packed small ---------- */
const TALL = 33 * 3;
export function pack(frames) { // 0..1 positions become whole numbers; -32768 means nobody was seen
  const n = frames.length, a = new Int16Array(n * TALL), t = new Float32Array(n), cam = new Float32Array(n * 4);
  frames.forEach((f, i) => { t[i] = f.t; cam.set(f.cam || [NaN, 0, 0, 0], i * 4); for (let p = 0; p < 33; p++) { const q = f.lm?.[p], o = i * TALL + p * 3; a[o] = q ? Math.max(-32000, Math.min(32000, Math.round(q.x * 10000))) : -32768; a[o + 1] = q ? Math.max(-32000, Math.min(32000, Math.round(q.y * 10000))) : 0; a[o + 2] = q ? Math.round(q.visibility * 100) : 0; } });
  return { n, a, t, cam };
}
export function unpack({ n, a, t, cam }) {
  return Array.from({ length: n }, (_, i) => { const f = { t: t[i], lm: a[i * TALL] === -32768 ? null : Array.from({ length: 33 }, (_, p) => { const o = i * TALL + p * 3; return { x: a[o] / 10000, y: a[o + 1] / 10000, visibility: a[o + 2] / 100 }; }) }; if (!Number.isNaN(cam[i * 4])) f.cam = [...cam.slice(i * 4, i * 4 + 4)]; return f; });
}

/* ---------- swings ---------- */
export async function allSwings() { return (await done((await store('swings')).getAll())).sort((a, b) => a.id - b.id); }
export async function saveSwing(s, frames, reads = []) { // reads: body points from the extra readings
  await put('swings', s);
  await put('bodies', [pack(frames), ...reads.map(lm => pack(frames.map((f, i) => ({ t: f.t, lm: lm[i], cam: f.cam }))))], s.id);
  await saveStills(s, frames);
  await put('frames', frames.map(f => f.jpg || null), s.id);
  const keys = await done((await store('frames')).getAllKeys());
  for (const k of keys.sort((a, b) => a - b).slice(0, -KEEP_VIDEO)) await drop('frames', k);
}
export const momentsOf = s => [...new Set(['address', 'halfBack', 'top', 'halfDown', 'impact', 'through', 'finish'].map(k => s.marks[k]).filter(i => i != null))];
async function saveStills(s, frames) { await put('stills', Object.fromEntries(momentsOf(s).map(i => [i, frames[i]?.jpg]).filter(([, j]) => j)), s.id); }
export async function updateSwing(s) { await put('swings', s); }
// Every picture of a swing. When the video is gone, the body points stay and only the moments that matter have a picture.
export async function framesOf(id) {
  const [body, jpgs, stills] = await Promise.all([get('bodies', id), get('frames', id), get('stills', id)]); if (!body) return null;
  const f = unpack(body[0]); f.forEach((x, i) => { const j = jpgs?.[i] || stills?.[i]; if (j) x.jpg = j; }); f.whole = !!jpgs; return f;
}
export async function readsOf(id) { const b = await get('bodies', id); return b ? b.slice(1).map(unpack) : []; }
export async function deleteSwing(id) { for (const n of NAMES) await drop(n, id); }

/* ---------- safety ---------- */
export async function askToKeep() { try { return await navigator.storage?.persist?.() ?? false; } catch { return false; } } // asks Safari not to clear this when space is low
const text = async blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.readAsDataURL(blob); });
const b64 = arr => text(new Blob([arr])), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function backup(onStep = () => {}) { // one file: numbers, body points and the pictures that matter. No whole videos, or it would be far too big.
  const list = await allSwings(), parts = [JSON.stringify({ app: 'swing-coach-2', made: Date.now(), swings: list.length }) + '\n'];
  for (const [k, s] of list.entries()) {
    const body = await get('bodies', s.id), stills = await get('stills', s.id), o = { s, body: [], stills: {} };
    for (const p of body || []) o.body.push({ n: p.n, a: await b64(p.a.buffer), t: await b64(p.t.buffer), cam: await b64(p.cam.buffer) });
    for (const i in stills || {}) o.stills[i] = await text(stills[i]);
    parts.push(JSON.stringify(o) + '\n'); onStep((k + 1) / list.length);
  }
  return new File(parts, `swing-coach-${new Date().toISOString().slice(0, 10)}.swings`, { type: 'application/octet-stream' });
}
export async function restore(file, onStep = () => {}) { // adds what is missing and never overwrites a swing you already have
  const lines = (await file.text()).split('\n').filter(Boolean); let head; try { head = JSON.parse(lines[0]); } catch { /* not ours */ }
  if (head?.app !== 'swing-coach-2') throw new Error('This is not a file saved by this app.');
  const have = new Set((await allSwings()).map(s => s.id)); let added = 0;
  for (const [k, line] of lines.slice(1).entries()) {
    const o = JSON.parse(line); onStep((k + 1) / (lines.length - 1)); if (!o.s?.id || !o.s.marks || !o.body?.length || have.has(o.s.id)) continue;
    await put('bodies', o.body.map(p => ({ n: p.n, a: new Int16Array(bytes(p.a).buffer), t: new Float32Array(bytes(p.t).buffer), cam: new Float32Array(bytes(p.cam).buffer) })), o.s.id);
    await put('stills', Object.fromEntries(Object.entries(o.stills).map(([i, j]) => [i, new Blob([bytes(j)], { type: 'image/jpeg' })])), o.s.id);
    await put('swings', o.s); added++;
  }
  return { added, had: lines.length - 1 - added };
}
