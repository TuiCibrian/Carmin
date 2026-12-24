// Plantilla: scripts/build-web.mjs rellena la versión y la lista de archivos.
const CACHE = 'carmin-__VERSION__';
const FILES = __FILES__;
const HASHED = /\.[0-9a-f]{32}\.|-[0-9a-f]{32}\./;

async function save(cache, file) {
  // Un archivo con huella en el nombre no cambia: se aprovecha el de la versión anterior.
  const old = HASHED.test(file) ? await caches.match(file) : undefined;
  const response = old ?? (await fetch(file, { cache: 'reload' }));
  // Con la sesión caducada llegaría la página de acceso: mejor seguir con la versión que ya hay.
  if (!response.ok || response.redirected) throw new Error('No se pudo descargar ' + file);
  await cache.put(file, response);
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all(FILES.map((file) => save(cache, file)))));
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('carmin-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
// La versión nueva espera a que la app se cierre o a que se pulse «Actualizar».
self.addEventListener('message', (event) => { if (event.data === 'activate') self.skipWaiting(); });
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/entrar') || url.pathname.startsWith('/cdn-cgi/')) return;
  const file = request.mode === 'navigate' ? '/' : decodeURI(url.pathname);
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(file)).then((hit) => hit ?? fetch(request)));
});
