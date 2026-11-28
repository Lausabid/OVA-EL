import { useState } from 'react';
import { EXTRA_BADGES, SKILLS } from '../core/skills';
import { INTRO_PAGE, JOURNAL } from '../content/journal';
import { MEN_REFERENCES, REDA, STATION_CURRICULUM } from '../content/curriculum';
import { STATIONS } from '../content/stations';
import { closeOverlay, openOverlay, progressStore, resetProgress, settingsStore, toggleChecklist, uiStore } from '../core/state';
import { speech } from '../core/speech';
import { useStore } from '../core/store';
import { Medal } from './Art';
import { ConnectionBadge, QualityPicker } from './Widgets';

export function badgeInfo(id: string): { name: string; desc: string; color: string } {
  if (id.startsWith('skill:')) {
    const s = SKILLS.find((k) => k.id === id.slice(6));
    if (s) return { name: s.badge, desc: s.badgeDesc, color: s.color };
  }
  const e = EXTRA_BADGES.find((b) => b.id === id);
  return { name: e?.name ?? id, desc: e?.desc ?? '', color: '#f2b632' };
}

/* ------------------------------ Bitácora ------------------------------ */

export function Journal() {
  const p = useStore(progressStore, (s) => s);
  const [page, setPage] = useState(0);
  const unlocked = (i: number) => i === 0 || p.completedStations.includes(i - 1);
  const data = page === 0 ? INTRO_PAGE : JOURNAL[page - 1];
  const stationActs = page > 0 ? STATIONS[page - 1].modules.flatMap((m) => m.activities).filter((a) => a.kind === 'write') : [];
  const badgeId = page > 0 ? `skill:${STATIONS[page - 1].skill}` : null;

  return (
    <div className="grid gap-3 md:grid-cols-[210px_1fr]">
      <nav className="grid content-start gap-1.5" aria-label="Páginas de la bitácora">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <button key={i} className={`opt !py-2 ${page === i ? 'sel' : ''}`} disabled={!unlocked(i)} onClick={() => setPage(i)} aria-current={page === i}>
            <span className="chip shrink-0">{unlocked(i) ? i : '🔒'}</span>
            <span className="text-sm font-bold">{i === 0 ? 'Quién soy' : unlocked(i) ? STATIONS[i - 1].name : 'Página bloqueada'}</span>
          </button>
        ))}
      </nav>
      <article className="reading fade-in" style={{ background: 'var(--paper2)' }} key={page}>
        <h3 className="m-0 text-xl font-extrabold">{data.title}</h3>
        {page > 0 && <p className="m-0 mt-1 text-xs italic opacity-80">{STATION_CURRICULUM[page - 1]}</p>}
        {data.summary.map((t, i) => (
          <p key={i} className="my-2">
            {t}
          </p>
        ))}
        <h4 className="mb-1 mt-3 font-extrabold">Mi lista de estrategias</h4>
        <ul className="m-0 grid list-none gap-1 p-0">
          {data.strategies.map((s, i) => {
            const key = `${page}-${i}`;
            return (
              <li key={key}>
                <label className="flex cursor-pointer items-start gap-2">
                  <input type="checkbox" checked={!!p.checklist[key]} onChange={() => toggleChecklist(key)} className="mt-1 h-5 w-5" />
                  <span>{s}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {stationActs.length > 0 && (
          <>
            <h4 className="mb-1 mt-3 font-extrabold">Mis inferencias escritas</h4>
            {stationActs.map((a) => (
              <p key={a.id} className="card my-1 italic">
                {p.writings[a.id] ? `«${p.writings[a.id]}»` : 'Aún no has escrito en este nivel.'}
              </p>
            ))}
          </>
        )}
        {badgeId && p.badges.includes(badgeId) && (
          <div className="mt-3 flex items-center gap-3">
            <Medal color={badgeInfo(badgeId).color} label={badgeInfo(badgeId).name} />
            <div>
              <div className="font-extrabold">Insignia: {badgeInfo(badgeId).name}</div>
              <div className="text-sm">{badgeInfo(badgeId).desc}</div>
            </div>
          </div>
        )}
      </article>
      <div className="md:col-span-2">
        <h4 className="mb-2 font-extrabold">Insignias</h4>
        <div className="flex flex-wrap gap-3">
          {[...SKILLS.map((s) => `skill:${s.id}`), ...EXTRA_BADGES.map((b) => b.id)].map((id) => {
            const has = p.badges.includes(id);
            const b = badgeInfo(id);
            return (
              <div key={id} className="flex w-[110px] flex-col items-center text-center" title={b.desc}>
                <Medal color={b.color} label={b.name} size={54} locked={!has} />
                <span className="text-xs font-bold" style={{ opacity: has ? 1 : 0.55 }}>
                  {b.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Ajustes ------------------------------- */

function Slider({ label, k }: { label: string; k: 'master' | 'voiceVol' | 'sfxVol' | 'ambientVol' }) {
  const v = useStore(settingsStore, (s) => s[k]);
  return (
    <label className="grid gap-1 text-sm font-bold">
      <span>
        {label}: {Math.round(v * 100)}%
      </span>
      <input type="range" min={0} max={1} step={0.05} value={v} onChange={(e) => settingsStore.set({ [k]: Number(e.target.value) })} />
    </label>
  );
}

function Check({ label, k, hint }: { label: string; k: 'muted' | 'voiceOn' | 'subtitles' | 'contrast' | 'reducedMotion' | 'navAssist'; hint?: string }) {
  const v = useStore(settingsStore, (s) => s[k]);
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 h-5 w-5" checked={v} onChange={(e) => settingsStore.set({ [k]: e.target.checked })} />
      <span>
        <b>{label}</b>
        {hint && <span className="block text-sm opacity-80">{hint}</span>}
      </span>
    </label>
  );
}

export function SettingsPanel({ inGame }: { inGame: boolean }) {
  const s = useStore(settingsStore, (x) => x);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="grid content-start gap-3">
        <h3 className="m-0 text-lg font-extrabold">Sonido y voz</h3>
        <Slider label="Volumen general" k="master" />
        <Slider label="Voz de Ponchi" k="voiceVol" />
        <Slider label="Efectos" k="sfxVol" />
        <Slider label="Ambiente del río" k="ambientVol" />
        <Check label="Silenciar todo" k="muted" />
        <Check label="Narración con voz" k="voiceOn" hint={speech.hasVoice ? 'Se usará una voz en español de tu dispositivo.' : 'Tu navegador no ofrece voz en español: se mostrarán solo los subtítulos.'} />
        <Check label="Subtítulos" k="subtitles" />
        <button className="btn w-fit" onClick={() => speech.say('Hola, soy Ponchi. Así suena mi voz con tu configuración.', 'Ponchi', true)}>
          Probar voz
        </button>
      </section>
      <section className="grid content-start gap-3">
        <h3 className="m-0 text-lg font-extrabold">Gráficos y accesibilidad</h3>
        <QualityPicker />
        <p className="m-0 text-xs opacity-80">Todos los modos conservan todas las actividades. Si el celular va lento o se calienta, elige «Básico»: el juego usa menos memoria y batería. Si el juego detecta que no fluye, baja el nivel solo.</p>
        <ConnectionBadge />
        <label className="grid gap-1 text-sm font-bold">
          Tamaño del texto
          <select className="rounded-lg border-2 p-2" style={{ borderColor: 'var(--line)', background: 'var(--paper)', color: 'var(--ink)' }} value={s.textScale} onChange={(e) => settingsStore.set({ textScale: Number(e.target.value) })}>
            <option value={1}>Normal</option>
            <option value={1.15}>Grande</option>
            <option value={1.3}>Muy grande</option>
          </select>
        </label>
        <Check label="Alto contraste" k="contrast" />
        <Check label="Movimiento reducido" k="reducedMotion" hint="Quita animaciones de la interfaz, nubes y aves." />
        <Check label="Piloto asistido" k="navAssist" hint="Muestra un botón para que el barco siga la ruta y atraque solo. Útil si navegar te resulta difícil; no afecta tu evaluación." />
      </section>
      <div className="flex flex-wrap gap-2 md:col-span-2">
        <button className="btn btn-primary" onClick={() => closeOverlay()}>
          Volver
        </button>
        <button className="btn" onClick={() => openOverlay({ type: 'help' })}>
          Ayuda y controles
        </button>
        {inGame && (
          <button className="btn" onClick={() => uiStore.set({ screen: 'menu', overlay: null })}>
            Menú principal (el progreso ya está guardado)
          </button>
        )}
        {!confirm ? (
          <button className="btn" onClick={() => setConfirm(true)}>
            Borrar progreso
          </button>
        ) : (
          <button
            className="btn btn-gold"
            onClick={() => {
              resetProgress();
              setConfirm(false);
              uiStore.set({ screen: 'menu', overlay: null });
            }}
          >
            Confirmar: borrar todo mi avance
          </button>
        )}
      </div>
    </div>
  );
}

/* --------------------------- Ayuda y créditos --------------------------- */

export function HelpPanel() {
  return (
    <div className="grid gap-4">
      <p className="m-0">
        Eres Lía, aprendiz de cronista. Navega en barco, visita seis casas flotantes y cumple una misión de lectura en cada una para reunir las páginas del Cuaderno de Pistas. Los niveles suben poco a poco. <b>No hay tiempo límite ni se evalúa tu pericia como navegante.</b>
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="card">
          <h3 className="m-0 mb-1 font-extrabold">Teclado y ratón</h3>
          <ul className="m-0 list-disc pl-5 text-sm leading-relaxed">
            <li>
              <b>W A S D</b> o flechas: caminar / acelerar y girar el barco.
            </li>
            <li>
              <b>Shift</b>: correr (más rápido). <b>Espacio</b>: frenar el barco.
            </li>
            <li>
              <b>Arrastrar con el ratón</b>: mover la cámara. <b>Rueda</b>: acercar o alejar.
            </li>
            <li>
              <b>E</b>: acción (desamarrar, subir, encender motor, atracar, abrir actividades).
            </li>
            <li>
              <b>Q</b>: bajar del barco atracado. <b>T</b>: piloto asistido (si lo activas).
            </li>
            <li>
              <b>J</b> bitácora · <b>M</b> mapa · <b>H</b> escuchar la indicación · <b>Esc</b> ajustes.
            </li>
          </ul>
        </div>
        <div className="card">
          <h3 className="m-0 mb-1 font-extrabold">Pantalla táctil</h3>
          <ul className="m-0 list-disc pl-5 text-sm leading-relaxed">
            <li>Joystick izquierdo: caminar o conducir. Empújalo al máximo para correr.</li>
            <li>Botón «Correr»: mantiene el paso rápido.</li>
            <li>Arrastra en cualquier parte libre para girar la cámara.</li>
            <li>Botón dorado: acción contextual. Botón «Frenar» a bordo.</li>
            <li>Botón de pantalla completa (esquina superior): más espacio para jugar y leer.</li>
          </ul>
        </div>
      </div>
      <div className="card">
        <h3 className="m-0 mb-1 font-extrabold">Sin internet y celulares sencillos</h3>
        <ul className="m-0 list-disc pl-5 text-sm leading-relaxed">
          <li>Abre la aplicación <b>una sola vez con internet</b>. Cuando en Ajustes diga «Guardado: funciona sin internet», ya puedes usarla sin conexión, sin gastar datos.</li>
          <li>Tu avance se guarda en el mismo dispositivo; no necesita internet ni cuenta.</li>
          <li>Si el juego va lento o el celular se calienta, elige gráficos <b>Básico</b> en Ajustes.</li>
          <li>Puedes girar el celular: en horizontal y en vertical los textos se pueden recorrer deslizando.</li>
        </ul>
      </div>
      <div className="card">
        <h3 className="m-0 mb-1 font-extrabold">Cómo avanzar</h3>
        <ol className="m-0 list-decimal pl-5 text-sm leading-relaxed">
          <li>Camina al muelle, desamarra el barco, súbete y enciende el motor.</li>
          <li>Sigue la ruta luminosa y el indicador de distancia hasta la casa marcada con una columna de luz.</li>
          <li>Reduce la velocidad y atraca; desembarca, entra a la casa y abre la misión que brilla.</li>
          <li>Regresa al barco y zarpa. No se puede pasar de largo una casa sin completar su misión.</li>
        </ol>
      </div>
      <button className="btn btn-primary w-fit" onClick={() => closeOverlay()}>
        Entendido
      </button>
    </div>
  );
}

export function CreditsPanel() {
  const rows: [string, string][] = [
    ['Título', REDA.titulo],
    ['Tipo de recurso', REDA.tipoRecurso],
    ['Autor', REDA.autor],
    ['Institución', REDA.institucion],
    ['Curso', REDA.curso],
    ['Idioma', REDA.idioma],
    ['Área', REDA.area],
    ['Población destinataria', REDA.poblacion],
    ['Descripción', REDA.descripcion],
    ['Palabras clave', REDA.palabrasClave.join(', ')],
    ['Formato', REDA.formato],
    ['Requisitos técnicos', REDA.requisitosTecnicos],
    ['Versión', REDA.version],
    ['Identificador en repositorio', REDA.identificadorRepositorio],
  ];
  return (
    <div className="grid gap-4">
      <section>
        <h3 className="m-0 mb-2 text-lg font-extrabold">Créditos</h3>
        <p className="m-0">
          <b>Autor:</b> {REDA.autor} · <b>{REDA.institucion}</b> · Curso: {REDA.curso}.
        </p>
        <p className="mt-2 text-sm">
          Los modelos 3D (personaje, barco, casas, vegetación), animaciones, ilustraciones SVG y sonidos son procedurales: se generan con código (Three.js, SVG y Web Audio API). No se incluyen modelos ni audios de terceros. Las lecturas son textos originales contextualizados en Córdoba, Colombia.
        </p>
      </section>
      <section>
        <h3 className="m-0 mb-2 text-lg font-extrabold">Licencia de los contenidos educativos</h3>
        <p className="m-0 text-sm">
          Los contenidos educativos propios (lecturas, actividades, retroalimentaciones y bitácora) se publican bajo{' '}
          <a className="underline" href={REDA.licenciaUrl} target="_blank" rel="noreferrer">
            Creative Commons Atribución-NoComercial-CompartirIgual 4.0 (CC BY-NC-SA 4.0)
          </a>
          .
        </p>
      </section>
      <section>
        <h3 className="m-0 mb-2 text-lg font-extrabold">Metadatos REDA</h3>
        <table className="w-full text-sm">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="align-top" style={{ borderBottom: '1px solid var(--line)' }}>
                <th className="w-[34%] py-1.5 pr-2 text-left font-bold">{k}</th>
                <td className="py-1.5">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h3 className="m-0 mb-2 text-lg font-extrabold">Referencias curriculares (MEN)</h3>
        <ul className="m-0 grid list-none gap-2 p-0 text-sm">
          {MEN_REFERENCES.map((r) => (
            <li key={r.title} className="card">
              <b>{r.title}</b> — {r.source}
              <br />
              {r.detail}
              <br />
              <a className="underline" href={r.url} target="_blank" rel="noreferrer">
                Documento oficial
              </a>
            </li>
          ))}
        </ul>
        <ul className="mt-2 grid list-none gap-1 p-0 text-sm">
          {STATIONS.map((s) => (
            <li key={s.id}>
              <b>Nivel {s.id + 1}:</b> {STATION_CURRICULUM[s.id]}
            </li>
          ))}
        </ul>
      </section>
      <button className="btn btn-primary w-fit" onClick={() => closeOverlay()}>
        Cerrar
      </button>
    </div>
  );
}

/* ------------------------------ Insignias ------------------------------ */

export function BadgePopup({ ids }: { ids: string[] }) {
  return (
    <div className="grid gap-4 text-center">
      <h3 className="m-0 text-2xl font-extrabold">¡Nueva{ids.length > 1 ? 's' : ''} insignia{ids.length > 1 ? 's' : ''}!</h3>
      <div className="flex flex-wrap justify-center gap-5">
        {ids.map((id) => {
          const b = badgeInfo(id);
          return (
            <div key={id} className="flex w-[200px] flex-col items-center gap-1 bob">
              <Medal color={b.color} label={b.name} size={96} />
              <div className="font-extrabold">{b.name}</div>
              <div className="text-sm opacity-80">{b.desc}</div>
            </div>
          );
        })}
      </div>
      <button className="btn btn-primary mx-auto" onClick={() => closeOverlay()}>
        Continuar
      </button>
    </div>
  );
}
