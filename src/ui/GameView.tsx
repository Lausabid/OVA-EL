import { useEffect, useRef } from 'react';
import { speech } from '../core/speech';
import { progressStore, uiStore } from '../core/state';
import { useStore } from '../core/store';
import { Game } from '../engine/Game';
import { river } from '../engine/river';
import { gameRef } from './gameRef';
import { Hud, isTouchDevice, TouchControls } from './Hud';
import { RiverArt } from './Art';

export function GameView({ resume }: { resume: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ready = useStore(uiStore, (s) => s.ready);
  const loading = useStore(uiStore, (s) => s.loading);
  const failed = useRef<string | null>(null);

  useEffect(() => {
    uiStore.set({ ready: false, loading: 0 });
    let g: Game | null = null;
    try {
      g = new Game(ref.current!, resume);
      gameRef.current = g;
      if (location.search.includes('debug')) { (window as unknown as { __game: Game }).__game = g; (window as unknown as { __river: typeof river }).__river = river; (window as unknown as { __ui: typeof uiStore }).__ui = uiStore; (window as unknown as { __progress: typeof progressStore }).__progress = progressStore; }
      g.start();
    } catch (e) {
      failed.current = e instanceof Error ? e.message : String(e);
    }
    return () => {
      g?.dispose();
      gameRef.current = null;
      uiStore.set({ ready: false, loading: 0 });
    };
  }, [resume]);

  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => {
      speech.say(
        resume < 0
          ? 'Camina hacia la luz dorada, desamarra el barco y sube a bordo.'
          : 'Retomamos tu viaje. Zarpa hacia la siguiente casa.',
        'Ponchi',
        true,
      );
    }, 900);
    return () => window.clearTimeout(t);
  }, [ready, resume]);

  return (
    <div className="fixed inset-0 bg-black">
      <canvas ref={ref} className="block h-full w-full" style={{ touchAction: 'none' }} aria-label="Escena 3D del viaje en barco" />
      {ready && <Hud />}
      {ready && isTouchDevice() && <TouchControls />}
      {!ready && (
        <div className="absolute inset-0 z-[60] grid place-items-center overflow-hidden" style={{ background: '#0b2a2b' }}>
          <RiverArt className="absolute inset-0 h-full w-full opacity-60" />
          <div className="glass relative px-6 py-5 text-center" style={{ width: 'min(420px, 90vw)' }}>
            {failed.current ? (
              <>
                <div className="text-lg font-extrabold">No se pudo iniciar la escena 3D</div>
                <p className="mt-2 text-sm opacity-90">Tu navegador o dispositivo no ofrece WebGL2. Prueba otro navegador o activa la aceleración por hardware. Detalle: {failed.current}</p>
              </>
            ) : (
              <>
                <div className="text-lg font-extrabold">Preparando el viaje…</div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={Math.round(loading * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(6, loading * 100)}%`, background: 'var(--gold)' }} />
                </div>
                <p className="mt-2 text-xs opacity-80">Los escenarios se cargan por partes a medida que navegas.</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
