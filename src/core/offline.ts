// Estado de conexión y de disponibilidad sin internet.
// "ready" = la aplicación ya quedó guardada en el dispositivo y abre sin conexión.
import { createStore } from './store';

export const offlineStore = createStore({
  online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  /** true cuando el service worker guardó la aplicación completa */
  ready: false,
  /** el navegador no permite service worker */
  unsupported: false,
  /** abierto como archivo local (file://): ya funciona sin internet por definición */
  local: false,
});

export function initOffline() {
  if (typeof window === 'undefined') return;
  const isFile = location.protocol === 'file:';
  offlineStore.set({ local: isFile, ready: isFile });
  window.addEventListener('online', () => offlineStore.set({ online: true }));
  window.addEventListener('offline', () => offlineStore.set({ online: false }));
  if (isFile) return;

  if (!('serviceWorker' in navigator) || !('caches' in window)) {
    offlineStore.set({ unsupported: true });
    return;
  }

  const check = async (tries: number) => {
    try {
      const hit = await caches.match('./index.html');
      if (hit) {
        offlineStore.set({ ready: true });
        return;
      }
    } catch {
      /* sin acceso a caché */
    }
    if (tries > 0) window.setTimeout(() => void check(tries - 1), 2500);
  };
  navigator.serviceWorker.ready.then(() => void check(8)).catch(() => offlineStore.set({ unsupported: true }));
}
