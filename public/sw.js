/* Service worker de "Navegando entre Líneas".
 * Estrategia: NETWORK-FIRST para la navegación y para los demás recursos del mismo origen,
 * con respaldo en caché y página offline. Así nunca se muestra una versión antigua cuando hay red.
 * Al activarse, borra las cachés de versiones anteriores. */
const VERSION = 'v1.1.0';
const CACHE = `sinu-entre-lineas-${VERSION}`;
const PRECACHE = ['./', './index.html', './offline.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.all(PRECACHE.map((u) => fetch(new Request(u, { cache: 'reload' })).then((r) => (r.ok ? cache.put(u, r) : null)).catch(() => null))))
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

function networkFirst(request, fallbackUrl) {
  return fetch(request, { cache: 'no-cache' })
    .then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => {
          cache.put(request, copy.clone());
          if (request.mode === 'navigate') cache.put('./index.html', copy);
        });
      }
      return response;
    })
    .catch(() =>
      caches.match(request).then((hit) => hit || (fallbackUrl ? caches.match(fallbackUrl) : undefined)).then((hit) => hit || caches.match('./offline.html')),
    );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, './index.html'));
    return;
  }
  event.respondWith(networkFirst(request, null));
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
