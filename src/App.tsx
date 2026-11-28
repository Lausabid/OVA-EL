import { useEffect, useRef } from 'react';
import { speech } from './core/speech';
import { closeOverlay, openOverlay, progressStore, settingsStore, uiStore } from './core/state';
import { useStore } from './core/store';
import { gameRef } from './ui/gameRef';
import { GameView } from './ui/GameView';
import { Subtitles, ToastView } from './ui/Hud';
import { MapOverlay } from './ui/MapView';
import { ModuleRunner } from './ui/ModuleRunner';
import { Icon } from './ui/Art';
import { BadgePopup, CreditsPanel, HelpPanel, Journal, SettingsPanel } from './ui/Panels';
import { Ending, Intro, Menu, Report, startInfo } from './ui/Screens';

function Overlays() {
  const overlay = useStore(uiStore, (s) => s.overlay);
  const screen = useStore(uiStore, (s) => s.screen);
  if (!overlay) return null;
  const titles: Record<string, string> = {
    journal: 'Bitácora interactiva',
    map: 'Mapa de navegación',
    settings: 'Ajustes y accesibilidad',
    credits: 'Créditos, REDA y licencia',
    help: 'Ayuda y controles',
  };
  let body;
  if (overlay.type === 'module') body = <ModuleRunner key={overlay.moduleId} station={overlay.station} moduleId={overlay.moduleId} />;
  else {
    body = (
      <div className="panel scroll-y fade-in max-h-[calc(100dvh-9rem)] w-[min(980px,96vw)]" role="dialog" aria-modal="true" aria-label={titles[overlay.type] ?? 'Insignias'}>
        <header className="sticky top-0 z-10 flex items-center gap-2 rounded-t-[16px] px-4 py-3" style={{ background: 'var(--teal)', color: '#fff' }}>
          <h2 className="m-0 flex-1 text-lg font-extrabold">{overlay.type === 'badge' ? 'Insignias' : titles[overlay.type]}</h2>
          <button className="iconbtn" onClick={() => closeOverlay()} aria-label="Cerrar">
            <Icon name="close" />
          </button>
        </header>
        <div className="p-4 md:p-6">
          {overlay.type === 'journal' && <Journal />}
          {overlay.type === 'map' && <MapOverlay />}
          {overlay.type === 'settings' && <SettingsPanel inGame={screen === 'game'} />}
          {overlay.type === 'credits' && <CreditsPanel />}
          {overlay.type === 'help' && <HelpPanel />}
          {overlay.type === 'badge' && <BadgePopup ids={overlay.ids} />}
        </div>
      </div>
    );
  }
  return (
    <div
      className="no-print fixed inset-0 z-50 grid place-items-center overflow-hidden p-2 pb-32"
      style={{ background: 'rgba(4,22,24,.62)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && overlay.type !== 'module') closeOverlay();
      }}
    >
      {body}
    </div>
  );
}

export default function App() {
  const screen = useStore(uiStore, (s) => s.screen);
  const overlay = useStore(uiStore, (s) => s.overlay);
  const finished = useStore(progressStore, (s) => s.finished);
  const settings = useStore(settingsStore, (s) => s);
  const endingSeen = useRef(false);

  // accesibilidad: contraste, texto y movimiento reducido
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('hc', settings.contrast);
    root.classList.toggle('rm', settings.reducedMotion);
    root.style.fontSize = `${16 * settings.textScale}px`;
  }, [settings.contrast, settings.reducedMotion, settings.textScale]);

  // cierre narrativo al terminar la última estación
  useEffect(() => {
    if (finished && screen === 'game' && overlay === null && !endingSeen.current) {
      endingSeen.current = true;
      uiStore.set({ screen: 'ending' });
    }
    if (!finished) endingSeen.current = false;
  }, [finished, screen, overlay]);

  // atajos de teclado globales
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.tagName === 'SELECT')) {
        if (e.key === 'Escape') (el as HTMLElement).blur();
        return;
      }
      const ui = uiStore.get();
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (ui.overlay) closeOverlay();
        else if (ui.screen === 'game') openOverlay({ type: 'settings' });
        return;
      }
      if (ui.screen !== 'game') return;
      if (k === 'j') ui.overlay?.type === 'journal' ? closeOverlay() : !ui.overlay && openOverlay({ type: 'journal' });
      else if (k === 'm') ui.overlay?.type === 'map' ? closeOverlay() : !ui.overlay && openOverlay({ type: 'map' });
      else if (k === 'h') {
        if (speech.lastText) speech.repeat();
        else gameRef.current?.speakObjective();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      {screen === 'menu' && <Menu />}
      {screen === 'intro' && <Intro />}
      {screen === 'game' && <GameView resume={startInfo.resume} />}
      {screen === 'report' && <Report />}
      {screen === 'ending' && <Ending />}
      <Overlays />
      <ToastView />
      <Subtitles />
    </>
  );
}
