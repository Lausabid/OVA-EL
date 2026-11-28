import { useEffect, useRef, useState } from 'react';
import { INTRO_PANELS } from '../content/dialogue';
import { STATIONS } from '../content/stations';
import { skillById, SKILLS } from '../core/skills';
import { audio } from '../core/audio';
import { speech } from '../core/speech';
import {
  computeReport,
  hasSavedProgress,
  nextStationIndex,
  openOverlay,
  progressStore,
  resetProgress,
  savePatch,
  uiStore,
  weakSkills,
} from '../core/state';
import { useStore } from '../core/store';
import { FullscreenButton } from './Widgets';
import { Icon, LiaAvatar, Medal, PonchiAvatar, RiverArt } from './Art';
import { badgeInfo } from './Panels';

export const startInfo = { resume: -1 };

/* -------------------------------- Menú -------------------------------- */

/** Ponchi interactivo: al pasar el cursor, tocarlo o enfocarlo con el teclado explica de qué trata el juego. */
function PonchiGuide() {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const open = hover || pinned;

  useEffect(() => {
    if (!pinned) return;
    const away = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setPinned(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinned(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [pinned]);

  return (
    <div
      className="guide"
      ref={ref}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(false)}
    >
      <button className="guide-btn bob" aria-expanded={open} aria-controls="guide-bubble" aria-label="Ponchi: ¿de qué trata el viaje?" onClick={() => setPinned(!pinned)}>
        <PonchiAvatar size={92} talking={open} />
      </button>
      <span className="guide-hint">{open ? 'Soy Ponchi, tu guía' : 'Toca a Ponchi para conocer el viaje'}</span>
      {open && (
        <div className="guide-bubble fade-in" id="guide-bubble" role="note">
          <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            Ponchi
          </div>
          <p className="m-0 mt-1 leading-relaxed">
            Navega en un barco, visita seis casas flotantes y descubre lo que los textos dicen entre líneas. Cada casa sube un poco la dificultad: de lo concreto a las ideas abstractas.
          </p>
        </div>
      )}
    </div>
  );
}

export function Menu() {
  const [saved] = useState(hasSavedProgress());
  const [confirm, setConfirm] = useState(false);
  const p = useStore(progressStore, (s) => s);

  const begin = (fresh: boolean) => {
    audio.init();
    if (fresh) {
      resetProgress();
      startInfo.resume = -1;
      uiStore.set({ screen: 'intro' });
      return;
    }
    const next = nextStationIndex(progressStore.get());
    startInfo.resume = Math.min(5, next - 1);
    uiStore.set({ screen: progressStore.get().introDone ? 'game' : 'intro' });
  };

  const tools: { icon: string; label: string; run: () => void }[] = [
    { icon: 'gear', label: 'Ajustes', run: () => openOverlay({ type: 'settings' }) },
    { icon: 'help', label: 'Ayuda', run: () => openOverlay({ type: 'help' }) },
    { icon: 'chart', label: 'Informe', run: () => uiStore.set({ screen: 'report' }) },
    { icon: 'info', label: 'Créditos', run: () => openOverlay({ type: 'credits' }) },
  ];

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: '#0b2a2b' }}>
      <RiverArt className="absolute inset-0 h-full w-full" />
      <div className="menu-shade absolute inset-0" />
      <div className="menu-fs no-print">
        <FullscreenButton labeled />
      </div>
      <main className="scroll-y relative flex h-full flex-col text-white">
        <div className="menu-grid m-auto w-full max-w-[1180px] px-4 py-5 sm:px-8">
          {/* Título y guía interactiva */}
          <section className="menu-brand">
            <PonchiGuide />
            <p className="m-0 mt-2 text-xs font-extrabold uppercase tracking-[0.22em] sm:text-sm" style={{ color: 'var(--gold)' }}>
              Comprensión inferencial · Grado 7.º
            </p>
            <h1 className="menu-title serif m-0 font-black leading-[1.05]" style={{ textShadow: '0 4px 20px rgba(0,0,0,.55)' }}>
              Navegando entre Líneas
            </h1>
            <p className="m-0 text-lg font-semibold sm:text-2xl" style={{ textShadow: '0 2px 10px rgba(0,0,0,.6)' }}>
              lee, deduce e infiere
            </p>
          </section>

          {/* Acciones */}
          <aside className="menu-card" aria-label="Menú principal">
            {saved && (
              <button className="btn btn-gold !min-h-[52px] text-lg" onClick={() => begin(false)}>
                Continuar aventura{p.completedStations.length ? ` (${p.completedStations.length}/6)` : ''}
              </button>
            )}
            {!confirm || !saved ? (
              <button className={`btn !min-h-[52px] text-lg ${saved ? 'btn-ghost' : 'btn-gold'}`} onClick={() => (saved ? setConfirm(true) : begin(true))}>
                Nueva aventura
              </button>
            ) : (
              <button className="btn btn-gold !min-h-[52px]" onClick={() => begin(true)}>
                Confirmar: empezar de nuevo y borrar avance
              </button>
            )}
            <button className="btn btn-ghost !min-h-[52px] text-lg" onClick={() => openOverlay({ type: 'contents' })}>
              <Icon name="library" size={20} /> Contenidos
            </button>
            <div className="menu-tools">
              {tools.map((t) => (
                <button key={t.label} className="tool" onClick={t.run}>
                  <Icon name={t.icon} size={22} />
                  {t.label}
                </button>
              ))}
            </div>
          </aside>

          <footer className="menu-foot m-0 text-xs opacity-80">
            Autor: Lausabid Polo Romero · Universidad de Córdoba · Curso: Inteligencia Artificial Aplicada a la Educación · Contenidos bajo CC BY-NC-SA 4.0
          </footer>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------ Introducción ------------------------------ */

export function Intro() {
  const [i, setI] = useState(0);
  const panel = INTRO_PANELS[i];
  useEffect(() => {
    audio.init();
    speech.say(panel.text, panel.speaker, true);
  }, [panel]);
  const finish = () => {
    speech.cancel();
    savePatch({ introDone: true });
    uiStore.set({ screen: 'game' });
  };
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: '#0b2a2b' }}>
      <RiverArt className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(5,30,32,.05), rgba(5,30,32,.8))' }} />
      <div className="dialog-wrap relative flex h-full flex-col justify-end p-3 sm:p-6">
        <div className="panel dialog-box fade-in scroll-y p-4 sm:p-5" key={i}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="dialog-avatar shrink-0">{panel.speaker === 'Ponchi' ? <PonchiAvatar size={84} talking /> : <LiaAvatar />}</div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold uppercase tracking-wider opacity-70">
                {panel.speaker} · {i + 1} de {INTRO_PANELS.length}
              </div>
              <p className="serif dialog-text m-0 mt-1 leading-relaxed">{panel.text}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>
              ← Anterior
            </button>
            <button className="btn" onClick={() => speech.say(panel.text, panel.speaker, true)}>
              Repetir
            </button>
            {i < INTRO_PANELS.length - 1 ? (
              <button className="btn btn-primary" onClick={() => setI(i + 1)}>
                Siguiente →
              </button>
            ) : (
              <button className="btn btn-gold" onClick={finish}>
                ¡Zarpar! →
              </button>
            )}
            <button className="btn ml-auto" onClick={finish}>
              Omitir introducción
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Informe ------------------------------- */

export function Report() {
  const p = useStore(progressStore, (s) => s);
  const r = computeReport(p);
  const weak = weakSkills(p);
  const complete = p.completedStations.length === STATIONS.length;

  const verdict = (s: (typeof r.skills)[number]) => {
    if (s.final.items > 0) return s.final.firstTry === s.final.items ? 'fuerte' : 'reforzar';
    if (s.practice.items > 0) return s.practice.revealed > 0 || s.practice.hints >= 3 ? 'reforzar' : 'avanzando';
    return 'sin datos';
  };

  return (
    <div className="scroll-y fixed inset-0 z-10" style={{ background: 'linear-gradient(180deg,#0f4c4d,#0b2a2b)' }}>
      <div className="panel mx-auto my-4 w-[min(980px,96vw)] p-5 md:p-7" id="informe">
        <div className="flex flex-wrap items-center gap-3">
          <PonchiAvatar size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="serif m-0 text-3xl font-black">Informe de resultados</h1>
            <p className="m-0 text-sm opacity-80">Navegando entre Líneas · {complete ? 'Viaje completo' : 'Informe parcial: aún no terminas todos los niveles'}</p>
          </div>
          <div className="no-print flex gap-2">
            <button className="btn" onClick={() => window.print()}>
              Imprimir / guardar PDF
            </button>
            <button className="btn btn-primary" onClick={() => uiStore.set({ screen: p.introDone ? 'menu' : 'menu' })}>
              Volver al menú
            </button>
          </div>
        </div>

        <p className="mt-3 text-sm opacity-80">
          Todos los datos provienen de tus respuestas guardadas en este dispositivo. No incluyen puntajes de navegación: moverte rápido o lento no cambia tu evaluación. La revisión de textos escritos busca ideas clave y no reemplaza la valoración de tu docente.
        </p>

        <div className="mt-3 grid gap-2 sm:grid-cols-5">
          <Big label="Actividades con respuesta" value={`${r.completed}/${r.totalActivities}`} />
          <Big label="Correctas al primer intento" value={r.firstTry} />
          <Big label="Logradas con reintentos" value={r.retries} />
          <Big label="Pistas usadas" value={r.hints} />
          <Big label="Con solución explicada" value={r.revealed} />
        </div>

        <h2 className="mb-2 mt-5 text-xl font-extrabold">Habilidades: del diagnóstico a la evaluación final</h2>
        <div className="scroll-y">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left" style={{ borderBottom: '2px solid var(--line)' }}>
                <th className="py-2">Habilidad</th>
                <th>Diagnóstico inicial</th>
                <th>Práctica (1.er intento / reintentos / pistas)</th>
                <th>Evaluación final</th>
                <th>Lectura</th>
              </tr>
            </thead>
            <tbody>
              {r.skills.map((s) => {
                const v = verdict(s);
                const info = skillById(s.skill);
                return (
                  <tr key={s.skill} style={{ borderBottom: '1px solid var(--line)' }} className="align-top">
                    <td className="py-2 pr-2 font-bold">
                      <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: info.color }} />
                      {info.short}
                    </td>
                    <td>{s.diag === null ? '—' : s.diag ? 'Acertó sin ayuda' : 'Por reforzar'}</td>
                    <td>{s.practice.items ? `${s.practice.firstTry}/${s.practice.items} · ${s.practice.retries} · ${s.practice.hints}` : '—'}</td>
                    <td>{s.final.items ? `${s.final.firstTry}/${s.final.items} al primer intento` : '—'}</td>
                    <td>
                      <span className="chip" style={{ background: v === 'fuerte' ? 'color-mix(in srgb,var(--ok) 25%,var(--paper))' : v === 'reforzar' ? 'color-mix(in srgb,var(--gold) 50%,var(--paper))' : undefined }}>
                        {v === 'fuerte' ? 'Fortaleza' : v === 'reforzar' ? 'Para reforzar' : v === 'avanzando' ? 'En avance' : 'Sin datos'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h2 className="mb-2 mt-5 text-xl font-extrabold">Aspectos por reforzar</h2>
        {r.skills.filter((s) => verdict(s) === 'reforzar').length === 0 ? (
          <p className="m-0">
            {complete ? 'No se detectaron habilidades por reforzar con los datos de esta partida. Sigue practicando con textos nuevos.' : 'Aún no hay suficientes datos para señalar aspectos por reforzar.'}
          </p>
        ) : (
          <ul className="m-0 grid list-none gap-2 p-0">
            {r.skills
              .filter((s) => verdict(s) === 'reforzar')
              .map((s) => {
                const info = skillById(s.skill);
                return (
                  <li key={s.skill} className="card" style={{ borderColor: info.color }}>
                    <b>{info.name}</b>
                    <br />
                    <span className="text-sm">
                      {s.final.items > 0 && s.final.firstTry < s.final.items ? 'En la evaluación final no acertaste al primer intento todas las actividades de esta habilidad. ' : ''}
                      {s.practice.revealed > 0 ? 'Necesitaste ver la solución explicada en alguna práctica. ' : ''}
                      {s.practice.hints >= 3 ? 'Usaste varias pistas. ' : ''}
                      Vuelve a leer la página de la bitácora del nivel {STATIONS.findIndex((st) => st.skill === s.skill) + 1} y repite la estrategia: pistas del texto + lo que sé = inferencia justificada.
                    </span>
                  </li>
                );
              })}
          </ul>
        )}
        {weak.length > 0 && (
          <p className="mt-2 text-sm opacity-80">Habilidades que el diagnóstico inicial marcó para apoyo extra: {weak.map((w) => skillById(w).short).join('; ')}.</p>
        )}

        <h2 className="mb-2 mt-5 text-xl font-extrabold">Insignias</h2>
        <div className="flex flex-wrap gap-4">
          {p.badges.length === 0 && <span className="text-sm opacity-80">Aún no has ganado insignias.</span>}
          {p.badges.map((id) => {
            const b = badgeInfo(id);
            return (
              <div key={id} className="flex w-[130px] flex-col items-center text-center">
                <Medal color={b.color} label={b.name} />
                <span className="text-xs font-bold">{b.name}</span>
              </div>
            );
          })}
        </div>

        <div className="no-print mt-6 flex flex-wrap gap-2">
          <button className="btn" onClick={() => openOverlay({ type: 'journal' })}>
            Abrir bitácora
          </button>
          <button className="btn" onClick={() => openOverlay({ type: 'credits' })}>
            Créditos y REDA
          </button>
        </div>
        <p className="mt-4 text-xs opacity-70">
          © Lausabid Polo Romero · Universidad de Córdoba · Contenidos educativos bajo CC BY-NC-SA 4.0. Conteo de habilidades: {SKILLS.length} categorías.
        </p>
      </div>
    </div>
  );
}

function Big({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card text-center">
      <div className="text-2xl font-extrabold">{value}</div>
      <div className="text-xs font-bold opacity-80">{label}</div>
    </div>
  );
}

/* --------------------------------- Cierre --------------------------------- */

const ENDING = [
  'Lía abrió el Cuaderno de Pistas. Las seis páginas estaban completas, y en cada una había una pista, una duda y una respuesta que ella misma había justificado.',
  'En el muelle, el abuelo Eusebio la esperaba con una sonrisa. «Ya sabes leer lo que los textos no dicen», dijo.',
  'Ponchi se acomodó junto a la hamaca. La crónica estaba lista: la escribió alguien que aprendió a leer entre líneas.',
];

export function Ending() {
  const [i, setI] = useState(0);
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: '#1b1b3a' }}>
      <RiverArt className="absolute inset-0 h-full w-full" dusk />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(20,10,40,.1), rgba(20,10,40,.75))' }} />
      <div className="dialog-wrap relative flex h-full flex-col justify-end p-3 sm:p-6">
        <div className="panel dialog-box fade-in scroll-y p-4 sm:p-5" key={i}>
          <div className="text-xs font-extrabold uppercase tracking-wider opacity-70">Cierre · {i + 1} de {ENDING.length}</div>
          <p className="serif dialog-text m-0 mt-1 leading-relaxed">{ENDING[i]}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {i < ENDING.length - 1 ? (
              <button className="btn btn-primary" onClick={() => setI(i + 1)}>
                Siguiente →
              </button>
            ) : (
              <>
                <button className="btn btn-gold" onClick={() => uiStore.set({ screen: 'report' })}>
                  Ver mi informe de resultados
                </button>
                <button className="btn" onClick={() => { startInfo.resume = 5; uiStore.set({ screen: 'game' }); }}>
                  Seguir explorando el río
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
