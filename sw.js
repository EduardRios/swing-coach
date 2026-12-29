// Keeps the whole app on the phone, so it also opens on the range without the Mac.
// It asks the Mac first, so you always get the newest app when the Mac is on. No answer within two seconds: the copy on the phone.
const NAME = 'swing-coach-app', big = u => u.pathname.includes('/vendor/');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(version|files|setup\/.*)$/.test(u.pathname)) return;
  e.respondWith(answer(e.request, u));
});
async function answer(req, u) {
  const box = await caches.open(NAME), key = u.pathname.endsWith('/') ? `${u.pathname}index.html` : u.pathname, kept = await box.match(key), whole = kept || await box.match('ready'); // once the app is on the phone, new files are kept too
  if (kept && big(u)) return kept;
  const net = fetch(req).then(r => { if (r.ok && whole) box.put(key, r.clone()); return r; });
  if (!kept) return net;
  return Promise.race([net.then(r => r.ok ? r : kept, () => kept), new Promise(ok => setTimeout(() => ok(kept), 2000))]);
}
self.addEventListener('message', e => { if (e.data === 'keep') e.waitUntil(keep(e.ports[0])); });
async function keep(port) {
  try {
    const list = await (await fetch('files', { cache: 'no-store' })).json(), all = list.reduce((n, f) => n + f.size, 0), box = await caches.open(NAME); let done = 0;
    for (const f of list) { const r = await fetch(f.path, { cache: 'reload' }); if (!r.ok) throw new Error(`${f.path} is missing`); await box.put(new URL(f.path, location).pathname, r); done += f.size; port.postMessage({ p: done / all }); }
    await box.put('ready', new Response('yes')); port.postMessage({ done: true });
  } catch (x) { port.postMessage({ error: String(x.message || x) }); }
}
