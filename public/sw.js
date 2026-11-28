/* Service worker de "Navegando entre Líneas" · pensado para zonas con poca o ninguna conexión.
 *
 * Estrategia: CACHÉ PRIMERO con actualización en segundo plano (stale-while-revalidate).
 *  - Si el recurso ya está guardado, se entrega al instante (no espera a una red lenta o caída).
 *  - Si hay internet, se descarga la versión nueva en segundo plano y queda lista para la próxima apertura.
 *  - Si no hay nada guardado y no hay red, se muestra la página sin conexión.
 * Toda la aplicación (código, estilos y contenidos) viaja dentro de index.html, así que con una sola
 * visita con internet queda disponible para siempre sin conexión.
 * Al activarse, borra las cachés de versiones anteriores. */
const VERSION = 'v2.0.0';
const CACHE = `sinu-entre-lineas-${VERSION}`;
const PRECACHE = [
  './',
  './index.html',
  './offline.html',
  './manifest.webmanifest',
  './reda.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.all(
          PRECACHE.map((u) =>
            fetch(new Request(u, { cache: 'reload' }))
              .then((r) => (r.ok ? cache.put(u, r) : null))
              .catch(() => null),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sinu-entre-lineas-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function revalidate(request, cacheKey) {
  return fetch(request, { cache: 'no-cache' })
    .then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => {
          cache.put(cacheKey || request, copy);
        });
      }
      return response;
    })
    .catch(() => null);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isNav = request.mode === 'navigate';
  // La navegación siempre se resuelve con la aplicación guardada (index.html), venga la URL que venga.
  const lookup = isNav ? caches.match('./index.html', { ignoreSearch: true }) : caches.match(request, { ignoreSearch: true });

  event.respondWith(
    lookup.then((hit) => {
      const network = revalidate(request, isNav ? './index.html' : undefined);
      if (hit) {
        event.waitUntil(network);
        return hit;
      }
      return network.then((res) => res || (isNav ? caches.match('./offline.html') : Response.error()));
    }),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
