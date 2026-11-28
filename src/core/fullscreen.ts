// Pantalla completa: envuelve la API estándar y la de Safari (webkit).
import { useEffect, useState } from 'react';
import { toast } from './state';

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void; webkitFullscreenEnabled?: boolean };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

export const fullscreenSupported = () => {
  const d = document as FsDoc;
  const el = document.documentElement as FsEl;
  return !!((d.fullscreenEnabled && el.requestFullscreen) || (d.webkitFullscreenEnabled && el.webkitRequestFullscreen));
};

export const isFullscreen = () => {
  const d = document as FsDoc;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
};

export async function toggleFullscreen() {
  const d = document as FsDoc;
  const el = document.documentElement as FsEl;
  try {
    if (isFullscreen()) {
      if (d.exitFullscreen) await d.exitFullscreen();
      else await d.webkitExitFullscreen?.();
      return;
    }
    if (!fullscreenSupported()) {
      toast('Tu navegador no permite pantalla completa. En iPhone: Compartir → «Añadir a pantalla de inicio».');
      return;
    }
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    else await el.webkitRequestFullscreen?.();
  } catch {
    toast('No se pudo activar la pantalla completa en este navegador.');
  }
}

export function useFullscreen() {
  const [on, setOn] = useState(isFullscreen());
  useEffect(() => {
    const h = () => setOn(isFullscreen());
    document.addEventListener('fullscreenchange', h);
    document.addEventListener('webkitfullscreenchange', h);
    return () => {
      document.removeEventListener('fullscreenchange', h);
      document.removeEventListener('webkitfullscreenchange', h);
    };
  }, []);
  return on;
}
