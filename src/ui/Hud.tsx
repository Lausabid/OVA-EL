import { useEffect, useRef, useState } from 'react';
import { STATIONS } from '../content/stations';
import { audio } from '../core/audio';
import { input } from '../core/input';
import { speech } from '../core/speech';
import { hudStore, nextStationIndex, openOverlay, progressStore, settingsStore, skipToNextHouse, toast, uiStore } from '../core/state';
import { useStore } from '../core/store';
import { gameRef } from './gameRef';
import { Icon, PonchiAvatar } from './Art';
import { FullscreenButton } from './Widgets';

export const isTouchDevice = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);

export function Subtitles() {
  const sub = useStore(uiStore, (s) => s.subtitle);
  const enabled = useStore(settingsStore, (s) => s.subtitles);
  const screen = useStore(uiStore, (s) => s.screen);
  const overlay = useStore(uiStore, (s) => s.overlay);
  // Con un módulo abierto el texto ya está en pantalla: los subtítulos taparían el contenido
  if (!sub || !enabled || screen === 'intro' || screen === 'ending' || overlay?.type === 'module') return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[80] flex justify-center px-3" aria-live="polite">
      <div className="glass fade-in flex max-w-[860px] items-start gap-3 px-4 py-3" key={sub.id}>
        <PonchiAvatar size={44} talking />
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--gold)' }}>
            {sub.speaker}
          </div>
          <div className="text-[1.02rem] leading-snug">{sub.text}</div>
        </div>
      </div>
    </div>
  );
}

export function ToastView() {
  const t = useStore(uiStore, (s) => s.toast);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!t) return;
    setShown(t.text);
    const id = window.setTimeout(() => setShown(null), 3200);
    return () => window.clearTimeout(id);
  }, [t]);
  if (!shown) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex justify-center px-3" role="status">
      <div className="glass fade-in px-4 py-2 font-bold">{shown}</div>
    </div>
  );
}

export function Hud() {
  const hud = useStore(hudStore, (s) => s);
  const done = useStore(progressStore, (s) => s.completedStations.length);
  const navAssist = useStore(settingsStore, (s) => s.navAssist);
  const touch = isTouchDevice();
  const target = hud.targetStation < STATIONS.length ? STATIONS[hud.targetStation] : null;

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-30 select-none">
      {/* Objetivo: una sola tarjeta, sobria */}
      <div className="pointer-events-none absolute left-3 top-3 max-w-[min(420px,calc(100vw-5rem))] md:max-w-[min(420px,calc(100vw-23rem))]">
        <div className="glass px-3 py-2">
          <div className="flex items-center gap-2 text-[0.7rem] font-extrabold uppercase tracking-wider" style={{ color: 'var(--gold)' }}>
            <span className="truncate">{target ? `Nivel ${hud.targetStation + 1} · ${target.name}` : 'Viaje completado'}</span>
            <span className="ml-auto flex shrink-0 gap-1" aria-label={`${done} de 6 niveles completados`}>
              {STATIONS.map((s, i) => (
                <span key={s.id} className="h-1.5 w-3 rounded-full" style={{ background: i < done ? '#54d98a' : 'rgba(255,255,255,.3)' }} />
              ))}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 text-[0.98rem] font-semibold leading-snug">{hud.objective || '…'}</div>
            {hud.bearing !== null && (
              <div className="flex shrink-0 flex-col items-center" aria-hidden="true">
                <div
                  className="grid h-10 w-10 place-items-center rounded-full"
                  style={{ background: 'rgba(31,166,160,.35)', transform: `rotate(${(-hud.bearing * 180) / Math.PI}deg)` }}
                >
                  <Icon name="arrow" size={24} />
                </div>
                {hud.distance !== null && <span className="mt-0.5 text-[0.7rem] font-bold tabular-nums">{hud.distance} m</span>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Botones superiores: solo lo esencial */}
      <div className="pointer-events-auto absolute right-3 top-3 flex flex-col gap-2 md:flex-row">
        <button className="iconbtn" aria-label="Escuchar la indicación (H)" title="Escuchar la indicación (H)" onClick={() => (speech.lastText ? speech.repeat() : gameRef.current?.speakObjective())}>
          <Icon name="sound" />
        </button>
        {done < STATIONS.length && (
          <button
            className="iconbtn skipbtn"
            aria-label={`Saltar a la siguiente casa flotante (casa ${nextStationIndex() + 2 <= STATIONS.length ? nextStationIndex() + 2 : STATIONS.length})`}
            title="Saltar a la siguiente casa flotante"
            onClick={() => {
              const n = skipToNextHouse();
              if (n !== null) toast(done + 1 >= STATIONS.length ? 'Viaje completado' : `Casa ${n} habilitada: ya puedes navegar hasta ella`);
            }}
          >
            <Icon name="skip" />
          </button>
        )}
        <button className="iconbtn" aria-label="Contenidos: conceptos, cuentos e historietas" title="Contenidos" onClick={() => openOverlay({ type: 'contents' })}>
          <Icon name="library" />
        </button>
        <button className="iconbtn" aria-label="Mapa (M)" title="Mapa (M)" onClick={() => openOverlay({ type: 'map' })}>
          <Icon name="map" />
        </button>
        <button className="iconbtn" aria-label="Bitácora (J)" title="Bitácora (J)" onClick={() => openOverlay({ type: 'journal' })}>
          <Icon name="book" />
        </button>
        <FullscreenButton />
        <button className="iconbtn" aria-label="Ajustes y ayuda (Esc)" title="Ajustes y ayuda (Esc)" onClick={() => openOverlay({ type: 'settings' })}>
          <Icon name="gear" />
        </button>
      </div>

      {/* Panel de barco: velocidad sencilla */}
      {(hud.mode === 'boat' || hud.mode === 'docking') && (
        <div className="pointer-events-auto absolute bottom-40 left-3 grid gap-2 sm:bottom-6">
          <div className="glass flex items-center gap-2 px-3 py-1.5">
            <div className="text-2xl font-extrabold tabular-nums">{hud.speed}</div>
            <div className="text-xs leading-tight opacity-80">km/h</div>
            <div className="ml-1 h-2 w-24 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, (hud.speed / 80) * 100)}%`, background: 'var(--gold)' }} />
            </div>
          </div>
          {navAssist && hud.mode === 'boat' && hud.motorOn && (
            <button
              className={`btn ${hud.autopilot ? 'btn-gold' : 'btn-ghost'}`}
              aria-pressed={hud.autopilot}
              onClick={() => gameRef.current?.setAutopilot(!hud.autopilot)}
              title="Piloto asistido (T): sigue la ruta luminosa y atraca solo"
            >
              <Icon name="anchor" size={18} /> Piloto asistido {hud.autopilot ? 'ON' : 'OFF'}
            </button>
          )}
          {hud.nearDock && <div className="glass px-3 py-1.5 text-sm font-bold" style={{ color: 'var(--gold)' }}>Muelle cerca: baja la velocidad</div>}
        </div>
      )}

      {/* Aviso de acción (escritorio) */}
      {hud.prompt && !touch && (
        <div className="pointer-events-auto absolute bottom-10 left-1/2 -translate-x-1/2">
          <button
            className={`glass fade-in flex items-center gap-3 px-4 py-2.5 ${hud.promptEnabled ? 'pulse' : ''}`}
            style={{ opacity: hud.promptEnabled ? 1 : 0.8 }}
            onClick={() => input.pressAction()}
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg text-sm font-black" style={{ background: 'var(--gold)', color: '#2b2118' }}>E</span>
            <span className="text-base font-bold">{hud.prompt}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function TouchControls() {
  const prompt = useStore(hudStore, (s) => s.prompt);
  const enabled = useStore(hudStore, (s) => s.promptEnabled);
  const mode = useStore(hudStore, (s) => s.mode);
  const hud = { prompt, enabled, mode };
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const idRef = useRef<number | null>(null);
  const [run, setRun] = useState(input.touchRun);

  const update = (e: React.PointerEvent) => {
    const el = baseRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const rad = r.width / 2;
    let dx = (e.clientX - cx) / rad;
    let dy = (e.clientY - cy) / rad;
    const m = Math.hypot(dx, dy);
    if (m > 1) {
      dx /= m;
      dy /= m;
    }
    input.joy.x = Math.abs(dx) < 0.12 ? 0 : dx;
    input.joy.y = Math.abs(dy) < 0.12 ? 0 : -dy;
    setKnob({ x: dx * rad * 0.55, y: dy * rad * 0.55 });
  };
  const end = () => {
    idRef.current = null;
    input.joy.x = 0;
    input.joy.y = 0;
    setKnob({ x: 0, y: 0 });
  };

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-end justify-between p-4 pb-5" style={{ touchAction: 'none' }}>
      <div
        ref={baseRef}
        className="pointer-events-auto relative h-32 w-32 rounded-full"
        style={{ background: 'rgba(255,255,255,.18)', border: '2px solid rgba(255,255,255,.5)', touchAction: 'none' }}
        onPointerDown={(e) => {
          if (idRef.current !== null) return;
          idRef.current = e.pointerId;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          update(e);
        }}
        onPointerMove={(e) => {
          if (e.pointerId === idRef.current) update(e);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        role="application"
        aria-label="Joystick: mover o conducir"
      >
        <div
          className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full"
          style={{ background: 'rgba(255,255,255,.75)', transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        {(hud.mode === 'boat') && (
          <button
            className="btn btn-ghost !min-h-[56px] !min-w-[84px]"
            style={{ touchAction: 'none' }}
            onPointerDown={() => (input.touchBrake = true)}
            onPointerUp={() => (input.touchBrake = false)}
            onPointerCancel={() => (input.touchBrake = false)}
            onPointerLeave={() => (input.touchBrake = false)}
          >
            Frenar
          </button>
        )}
        {hud.mode === 'foot' && (
          <button
            className={`btn !min-h-[56px] !min-w-[84px] ${run ? 'btn-gold' : 'btn-ghost'}`}
            aria-pressed={run}
            style={{ touchAction: 'none', ...(run ? {} : { background: 'rgba(9,38,40,.7)' }) }}
            onClick={() => {
              input.touchRun = !run;
              setRun(!run);
            }}
          >
            <Icon name="arrow" size={18} /> Correr {run ? 'ON' : ''}
          </button>
        )}
        {hud.mode === 'docked' && (
          <button className="btn btn-ghost" onClick={() => { input.keys.add('q'); window.setTimeout(() => input.keys.delete('q'), 120); }}>
            Bajar
          </button>
        )}
        <button
          className={`grid min-h-[84px] min-w-[84px] max-w-[190px] place-items-center rounded-full px-3 text-center text-sm font-extrabold ${hud.prompt && hud.enabled ? 'pulse' : ''}`}
          style={{ background: hud.prompt && hud.enabled ? 'var(--gold)' : 'rgba(255,255,255,.35)', color: '#2b2118', border: '3px solid #fff' }}
          onClick={() => {
            audio.init();
            if (hud.prompt) input.pressAction();
            else toast('No hay nada con qué interactuar aquí');
          }}
        >
          {hud.prompt ?? 'Acción'}
        </button>
      </div>
    </div>
  );
}
