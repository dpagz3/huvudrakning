// Höj VERSION vid varje släpp. Den nya versionen börjar gälla när appen har stängts och öppnas igen.
const PREFIX = 'huvudrakning-', VERSION = '0.1.0', CACHE = PREFIX + VERSION;
const ASSETS = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'fonts/lexend.woff2',
  'js/adapt.js', 'js/app.js', 'js/charts.js', 'js/dom.js', 'js/rational.js', 'js/rng.js', 'js/round.js',
  'js/skills.js', 'js/state.js', 'js/store.js', 'js/tracks.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit ?? fetch(e.request);
  })());
});
