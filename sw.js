// Sirve la app descifrada que hay en este aparato; si no la hay, la pantalla de acceso.
const APP = 'fichas-app', BASE = 'fichas-base-006dedc2';
const FILES = ['./', 'abrir.js', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(BASE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fichas-') && x !== APP && x !== BASE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const find = async r => {
  const app = await caches.open(APP), base = await caches.open(BASE);
  if (r.mode === 'navigate') return await app.match(new URL('index.html', self.registration.scope).href) || await base.match('./') || fetch(r);
  return await app.match(r, { ignoreSearch: true }) || await base.match(r, { ignoreSearch: true }) || fetch(r);
};
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(app\.bin|version\.json)$/.test(u.pathname)) return;
  e.respondWith(find(e.request));
});
