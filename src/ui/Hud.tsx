import { useEffect, useRef, useState } from 'react';
import { STATIONS } from '../content/stations';
import { audio } from '../core/audio';
import { input } from '../core/input';
import { speech } from '../core/speech';
import { hudStore, openOverlay, progressStore, settingsStore, toast, uiStore } from '../core/state';
import { useStore } from '../core/store';
import { gameRef } from './gameRef';
import { Icon, PonchiAvatar } from './Art';
import { RiverMap } from './MapView';

export const isTouchDevice = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);

export function Subtitles() {
  const sub = useStore(uiStore, (s) => s.subtitle);
  const enabled = useStore(settingsStore, (s) => s.subtitles);
  const screen = useStore(uiStore, (s) => s.screen);
  if (!sub || !enabled || screen === 'intro' || screen === 'ending') return null;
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
  const muted = useStore(settingsStore, (s) => s.muted);
  const navAssist = useStore(settingsStore, (s) => s.navAssist);
  const touch = isTouchDevice();
  const target = hud.targetStation < STATIONS.length ? STATIONS[hud.targetStation] : null;

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-30 select-none">
      {/* Objetivo */}
      <div className="pointer-events-none absolute left-3 top-3 max-w-[min(440px,62vw)]">
        <div className="glass px-3 py-2">
          <div className="text-[0.7rem] font-extrabold uppercase tracking-wider" style={{ color: 'var(--gold)' }}>
            {target ? `Estación ${hud.targetStation + 1} de 6 · ${target.name}` : 'Viaje completado'}
          </div>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 text-[0.98rem] font-semibold leading-snug">{hud.objective || '…'}</div>
            {hud.bearing !== null && (
              <div className="shrink-0 text-center" aria-hidden="true">
                <div
                  className="grid h-11 w-11 place-items-center rounded-full"
                  style={{ background: 'rgba(31,166,160,.35)', transform: `rotate(${(-hud.bearing * 180) / Math.PI}deg)` }}
                >
                  <Icon name="arrow" size={26} />
                </div>
              </div>
            )}
          </div>
          {hud.distance !== null && (
            <div className="mt-1 text-sm opacity-90">
              Distancia: <b>{hud.distance} m</b>
              {hud.mode === 'boat' ? ' por el río' : ''}
            </div>
          )}
          <div className="mt-1 flex gap-1" aria-label={`${done} de 6 estaciones completadas`}>
            {STATIONS.map((s, i) => (
              <span key={s.id} className="h-1.5 flex-1 rounded-full" style={{ background: i < done ? '#54d98a' : 'rgba(255,255,255,.28)' }} />
            ))}
          </div>
        </div>
      </div>

      {/* Botones superiores */}
      <div className="pointer-events-auto absolute right-3 top-3 flex flex-wrap justify-end gap-2">
        <button className="iconbtn" aria-label="Repetir instrucción (H)" title="Repetir instrucción (H)" onClick={() => (speech.lastText ? speech.repeat() : gameRef.current?.speakObjective())}>
          <Icon name="repeat" />
        </button>
        <button
          className="iconbtn"
          aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          title={muted ? 'Activar sonido' : 'Silenciar'}
          onClick={() => settingsStore.set({ muted: !muted })}
        >
          <Icon name={muted ? 'mute' : 'sound'} />
        </button>
        <button className="iconbtn" aria-label="Bitácora (J)" title="Bitácora (J)" onClick={() => openOverlay({ type: 'journal' })}>
          <Icon name="book" />
        </button>
        <button className="iconbtn" aria-label="Mapa (M)" title="Mapa (M)" onClick={() => openOverlay({ type: 'map' })}>
          <Icon name="map" />
        </button>
        <button className="iconbtn" aria-label="Ajustes (Esc)" title="Ajustes (Esc)" onClick={() => openOverlay({ type: 'settings' })}>
          <Icon name="gear" />
        </button>
        <button className="iconbtn" aria-label="Ayuda y controles" title="Ayuda y controles" onClick={() => openOverlay({ type: 'help' })}>
          <Icon name="help" />
        </button>
      </div>

      {/* Minimapa */}
      <div className="pointer-events-auto absolute right-3 top-[72px] hidden h-[170px] w-[150px] overflow-hidden rounded-xl border-2 sm:block" style={{ borderColor: 'rgba(255,255,255,.5)' }}>
        <button className="block h-full w-full" onClick={() => openOverlay({ type: 'map' })} aria-label="Abrir mapa grande">
          <RiverMap />
        </button>
      </div>

      {/* Panel de barco */}
      {(hud.mode === 'boat' || hud.mode === 'docking') && (
        <div className="pointer-events-auto absolute bottom-24 left-3 grid gap-2 sm:bottom-6">
          <div className="glass px-3 py-2">
            <div className="flex items-center gap-3">
              <div className="text-3xl font-extrabold tabular-nums">{hud.speed}</div>
              <div className="text-xs leading-tight opacity-80">
                km/h
                <br />
                {hud.motorOn ? 'motor encendido' : 'motor apagado'}
              </div>
            </div>
            <div className="mt-1 h-2 w-40 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, (hud.speed / 47) * 100)}%`, background: 'var(--gold)' }} />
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
        <div className="pointer-events-auto absolute bottom-24 left-1/2 -translate-x-1/2">
          <button
            className={`glass fade-in flex items-center gap-3 px-4 py-2 ${hud.promptEnabled ? 'pulse' : 'opacity-80'}`}
            onClick={() => input.pressAction()}
            disabled={!hud.promptEnabled}
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg text-base font-extrabold" style={{ background: hud.promptEnabled ? 'var(--gold)' : '#777', color: '#2b2118' }}>
              E
            </span>
            <span className="text-base font-bold">{hud.prompt}</span>
          </button>
        </div>
      )}

      {/* Pista de controles */}
      {!touch && (
        <div className="absolute bottom-3 left-3 hidden text-xs opacity-80 md:block" style={{ color: '#fff', textShadow: '0 1px 3px #000' }}>
          {hud.mode === 'foot'
            ? 'W A S D mover · Shift correr · arrastra para mirar · E acción · J bitácora · M mapa · H repetir'
            : hud.mode === 'docked'
              ? 'E acción · Q bajar al muelle · arrastra para mirar'
              : 'W/↑ acelerar · S/↓ reversa · A D girar · Espacio frenar · E acción · T piloto asistido'}
        </div>
      )}
      {!touch && hud.mode === 'foot' && (
        <div className="absolute bottom-3 right-3 hidden text-xs opacity-70 md:block" style={{ color: '#fff', textShadow: '0 1px 3px #000' }}>
          {hud.fps} fps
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
