// Apartado «Contenidos»: conceptos, cuentos, historietas, lecturas en la web y consejos.
import { useCallback, useEffect, useRef, useState } from 'react';
import { COMICS, FICHAS, STORIES, TIPS, WEB_READINGS } from '../content/library';
import type { Comic, Ficha, QuizItem, Story } from '../content/library';
import { offlineStore } from '../core/offline';
import { useStore } from '../core/store';
import { Icon } from './Art';
import { ComicPanelView } from './Comic';

type Tab = 'conceptos' | 'cuentos' | 'historietas' | 'web' | 'consejos';
const TABS: { id: Tab; label: string }[] = [
  { id: 'conceptos', label: 'Conceptos' },
  { id: 'cuentos', label: 'Cuentos' },
  { id: 'historietas', label: 'Historietas' },
  { id: 'web', label: 'Más lecturas' },
  { id: 'consejos', label: 'Consejos' },
];

let lastTab: Tab = 'conceptos';

export function ContentsPanel() {
  const [tab, setTabState] = useState<Tab>(lastTab);
  const setTab = (t: Tab) => {
    lastTab = t;
    setTabState(t);
  };
  return (
    <div className="grid gap-4">
      <div role="tablist" aria-label="Secciones de contenidos" className="c-tabs">
        {TABS.map((t) => (
          <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="c-panel" className="c-tab" data-on={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div id="c-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="fade-in" key={tab}>
        {tab === 'conceptos' && <ConceptsTab />}
        {tab === 'cuentos' && <StoriesTab />}
        {tab === 'historietas' && <ComicsTab />}
        {tab === 'web' && <WebTab />}
        {tab === 'consejos' && <TipsTab />}
      </div>
    </div>
  );
}

/* ------------------------------ utilidades ------------------------------ */

function usePager(total: number) {
  const [state, setState] = useState({ i: 0, dir: 1 });
  const go = useCallback(
    (n: number) => setState((s) => (n < 0 || n >= total || n === s.i ? s : { i: n, dir: n > s.i ? 1 : -1 })),
    [total],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['TEXTAREA', 'INPUT', 'SELECT'].includes(el.tagName)) return;
      if (e.key === 'ArrowRight') setState((s) => (s.i + 1 < total ? { i: s.i + 1, dir: 1 } : s));
      if (e.key === 'ArrowLeft') setState((s) => (s.i > 0 ? { i: s.i - 1, dir: -1 } : s));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [total]);
  return { ...state, go };
}

function Pager({ total, index, go, doneLabel }: { total: number; index: number; go: (n: number) => void; doneLabel?: string }) {
  return (
    <div className="c-pager">
      <button className="btn" disabled={index === 0} onClick={() => go(index - 1)} aria-label="Página anterior">
        <Icon name="prev" size={18} />
        <span className="c-pager-text">Anterior</span>
      </button>
      <div className="c-dots" role="group" aria-label="Ir a la página">
        {Array.from({ length: total }).map((_, n) => (
          <button key={n} className="c-dot" data-on={n === index} onClick={() => go(n)} aria-label={`Página ${n + 1} de ${total}`} aria-current={n === index} />
        ))}
      </div>
      <button className="btn btn-primary" disabled={index === total - 1} onClick={() => go(index + 1)} aria-label="Página siguiente">
        <span className="c-pager-text">{index === total - 2 && doneLabel ? doneLabel : 'Siguiente'}</span>
        <Icon name="next" size={18} />
      </button>
    </div>
  );
}

function Reveal({ q, a, n }: { q: string; a: string; n: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="c-reveal">
      <div className="c-reveal-q">
        <span className="c-num">{n}</span>
        <span>{q}</span>
      </div>
      <button className="btn c-reveal-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Ocultar la respuesta' : 'Piénsalo y mira una respuesta posible'}
      </button>
      {open && <p className="c-reveal-a fade-in">{a}</p>}
    </div>
  );
}

function BackBar({ label, onBack, right }: { label: string; onBack: () => void; right?: string }) {
  return (
    <div className="c-backbar">
      <button className="btn !min-h-[40px] !px-3" onClick={onBack}>
        <Icon name="prev" size={16} /> {label}
      </button>
      {right && <span className="c-muted">{right}</span>}
    </div>
  );
}

/* ------------------------------- Conceptos ------------------------------- */

function ConceptsTab() {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.scrollIntoView({ block: 'start' });
  }, [open]);
  const idx = FICHAS.findIndex((f) => f.id === open);

  if (idx < 0)
    return (
      <div ref={ref}>
        <p className="c-intro">Fichas breves para consultar cuando las necesites. Cada una trae una explicación, un ejemplo y, en varias, una práctica rápida.</p>
        <ul className="c-grid">
          {FICHAS.map((f) => (
            <li key={f.id}>
              <button className="c-card" onClick={() => setOpen(f.id)}>
                <span className="c-kicker">Nivel {f.level}</span>
                <span className="c-card-title">{f.title}</span>
                <span className="c-card-desc">{f.lead}</span>
                <span className="c-card-go">
                  Leer ficha <Icon name="next" size={16} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );

  const f = FICHAS[idx];
  return (
    <div ref={ref}>
      <BackBar label="Todas las fichas" onBack={() => setOpen(null)} right={`${idx + 1} de ${FICHAS.length}`} />
      <FichaView ficha={f} key={f.id} />
      <div className="c-pager">
        <button className="btn" disabled={idx === 0} aria-label={idx > 0 ? `Anterior: ${FICHAS[idx - 1].title}` : 'Anterior'} onClick={() => setOpen(FICHAS[idx - 1].id)}>
          <Icon name="prev" size={18} />
          <span className="c-pager-text">{idx > 0 ? FICHAS[idx - 1].title : 'Anterior'}</span>
        </button>
        <button className="btn btn-primary" disabled={idx === FICHAS.length - 1} aria-label={idx < FICHAS.length - 1 ? `Siguiente: ${FICHAS[idx + 1].title}` : 'Siguiente'} onClick={() => setOpen(FICHAS[idx + 1].id)}>
          <span className="c-pager-text">{idx < FICHAS.length - 1 ? FICHAS[idx + 1].title : 'Siguiente'}</span>
          <Icon name="next" size={18} />
        </button>
      </div>
    </div>
  );
}

function FichaView({ ficha: f }: { ficha: Ficha }) {
  return (
    <article className="c-sheet fade-in">
      <span className="c-kicker">Nivel {f.level}</span>
      <h3 className="c-h">{f.title}</h3>
      <p className="c-lead">{f.lead}</p>

      <ul className="c-points">
        {f.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>

      <section className="c-example" aria-label="Ejemplo">
        <h4 className="c-h4">Ejemplo</h4>
        <blockquote className="c-quote serif">{f.example.text}</blockquote>
        <dl className="c-notes">
          {f.example.notes.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {f.compare && (
        <section aria-label={f.compare.title}>
          <h4 className="c-h4">{f.compare.title}</h4>
          <div className="c-compare">
            <div className="c-side c-side-a">
              <div className="c-side-head">{f.compare.left.head}</div>
              <ul>
                {f.compare.left.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="c-side c-side-b">
              <div className="c-side-head">{f.compare.right.head}</div>
              <ul>
                {f.compare.right.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {f.quiz && <Quiz title={f.quiz.title} items={f.quiz.items} />}

      <p className="c-tip">
        <b>Consejo.</b> {f.tip}
      </p>
    </article>
  );
}

function Quiz({ title, items }: { title: string; items: QuizItem[] }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const right = items.filter((it, n) => picked[n] === it.answer).length;
  const answered = Object.keys(picked).length;
  return (
    <section aria-label={title}>
      <h4 className="c-h4">{title}</h4>
      <p className="c-muted m-0 mb-2">No cuenta para tu evaluación: es solo para practicar.</p>
      <ol className="c-quiz">
        {items.map((it, n) => {
          const p = picked[n];
          const done = p !== undefined;
          return (
            <li key={n} className="c-quiz-item">
              <p className="c-quiz-text">{it.text}</p>
              <div className="c-quiz-opts" role="group" aria-label="Opciones">
                {it.options.map((o, k) => (
                  <button
                    key={o}
                    className="c-opt"
                    disabled={done}
                    data-state={done ? (k === it.answer ? 'ok' : k === p ? 'bad' : 'idle') : 'idle'}
                    onClick={() => setPicked({ ...picked, [n]: k })}
                  >
                    {o}
                  </button>
                ))}
              </div>
              {done && (
                <p className="c-quiz-why fade-in" role="status">
                  <b>{p === it.answer ? 'Correcto. ' : `Era «${it.options[it.answer]}». `}</b>
                  {it.why}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="c-quiz-foot">
        <span className="c-muted">
          {answered === items.length ? `Acertaste ${right} de ${items.length}.` : `${answered} de ${items.length} respondidas.`}
        </span>
        {answered > 0 && (
          <button className="btn !min-h-[38px] !px-3" onClick={() => setPicked({})}>
            Reintentar
          </button>
        )}
      </div>
    </section>
  );
}

/* --------------------------------- Cuentos --------------------------------- */

function StoriesTab() {
  const [open, setOpen] = useState<string | null>(null);
  const story = STORIES.find((s) => s.id === open);
  if (!story)
    return (
      <div>
        <p className="c-intro">Lecturas originales ambientadas en las ciénagas y ríos de Córdoba. Pasa las hojas y, al final, ponte a prueba con preguntas para pensar.</p>
        <ul className="c-grid">
          {STORIES.map((s) => (
            <li key={s.id}>
              <button className="c-card" onClick={() => setOpen(s.id)}>
                <span className="c-kicker">
                  {s.kind} · {s.pages.length} páginas
                </span>
                <span className="c-card-title">{s.title}</span>
                <span className="c-card-desc">{s.blurb}</span>
                <span className="c-chip">{s.focus}</span>
                <span className="c-card-go">
                  Empezar a leer <Icon name="next" size={16} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  return <StoryReader story={story} onBack={() => setOpen(null)} />;
}

function StoryReader({ story, onBack }: { story: Story; onBack: () => void }) {
  const total = story.pages.length + 1;
  const { i, dir, go } = usePager(total);
  const last = i === story.pages.length;
  return (
    <div>
      <BackBar label="Cuentos" onBack={onBack} right={last ? 'Después de leer' : `Página ${i + 1} de ${story.pages.length}`} />
      <article className="c-book" key={i} data-dir={dir} aria-live="polite">
        <header className="c-book-head">
          <span className="c-kicker">{story.kind}</span>
          <h3 className="c-h serif">{story.title}</h3>
        </header>
        {!last ? (
          <div className="c-book-text serif">
            {story.pages[i].split('\n\n').map((para, k) => {
              const lines = para.split('\n');
              return lines.length > 1 ? (
                <p key={k} className="c-voice">
                  <span className="c-voice-name">{lines[0]}</span>
                  {lines.slice(1).join(' ')}
                </p>
              ) : (
                <p key={k}>{para}</p>
              );
            })}
          </div>
        ) : (
          <div>
            <h4 className="c-h4">Después de leer</h4>
            <p className="c-muted m-0 mb-3">Responde en tu mente o en tu cuaderno y luego compara con una respuesta posible.</p>
            <div className="grid gap-3">
              {story.questions.map((q, n) => (
                <Reveal key={n} n={n + 1} q={q.q} a={q.a} />
              ))}
            </div>
          </div>
        )}
        <footer className="c-book-foot">{last ? 'Fin' : `— ${i + 1} —`}</footer>
      </article>
      <Pager total={total} index={i} go={go} doneLabel="Preguntas" />
    </div>
  );
}

/* ------------------------------- Historietas ------------------------------- */

function ComicsTab() {
  const [open, setOpen] = useState<string | null>(null);
  const comic = COMICS.find((c) => c.id === open);
  if (!comic)
    return (
      <div>
        <p className="c-intro">Historietas originales con Lía y Ponchi. Cada una termina con una pregunta para que apliques lo aprendido.</p>
        <ul className="c-grid">
          {COMICS.map((c) => (
            <li key={c.id}>
              <button className="c-card" onClick={() => setOpen(c.id)}>
                <span className="c-kicker">Historieta · {c.pages.length} páginas</span>
                <span className="c-card-title">{c.title}</span>
                <span className="c-card-desc">{c.blurb}</span>
                <span className="c-chip">{c.focus}</span>
                <span className="c-card-go">
                  Leer historieta <Icon name="next" size={16} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  return <ComicReader comic={comic} onBack={() => setOpen(null)} />;
}

function ComicReader({ comic, onBack }: { comic: Comic; onBack: () => void }) {
  const total = comic.pages.length + 1;
  const { i, dir, go } = usePager(total);
  const last = i === comic.pages.length;
  return (
    <div>
      <BackBar label="Historietas" onBack={onBack} right={last ? 'Para pensar' : `Página ${i + 1} de ${comic.pages.length}`} />
      <section className="c-comic-page" key={i} data-dir={dir} aria-live="polite" aria-label={comic.title}>
        {!last ? (
          <div className="c-panels">
            {comic.pages[i].map((p, k) => (
              <ComicPanelView key={k} panel={p} />
            ))}
          </div>
        ) : (
          <div className="c-book">
            <header className="c-book-head">
              <span className="c-kicker">{comic.title}</span>
              <h3 className="c-h serif">Ahora te toca a ti</h3>
            </header>
            <Reveal n={1} q={comic.closing.q} a={comic.closing.a} />
          </div>
        )}
      </section>
      <Pager total={total} index={i} go={go} doneLabel="Para pensar" />
    </div>
  );
}

/* ------------------------------ Lecturas en la web ------------------------------ */

function WebTab() {
  const online = useStore(offlineStore, (s) => s.online);
  const groups = Array.from(new Set(WEB_READINGS.map((w) => w.group)));
  return (
    <div className="grid gap-5">
      <p className="c-intro m-0">
        Sitios públicos para seguir leyendo cuando quieras. Se abren en una pestaña nueva y necesitan internet; tu avance aquí no se pierde.
      </p>
      {!online && (
        <p className="c-notice" role="status">
          Ahora no tienes conexión. Guarda esta lista y abre los enlaces cuando vuelvas a tener internet.
        </p>
      )}
      {groups.map((g) => (
        <section key={g} aria-label={g}>
          <h4 className="c-h4 !mt-0">{g}</h4>
          <ul className="c-links">
            {WEB_READINGS.filter((w) => w.group === g).map((w) => (
              <li key={w.url}>
                <a className="c-link" href={w.url} target="_blank" rel="noopener noreferrer">
                  <span className="c-link-main">
                    <span className="c-card-title">{w.title}</span>
                    <span className="c-muted">{w.source}</span>
                    <span className="c-card-desc">{w.desc}</span>
                    <span className="c-chip">{w.practice}</span>
                  </span>
                  <span className="c-link-go" aria-hidden="true">
                    <Icon name="external" size={18} />
                  </span>
                  <span className="sr-only">(se abre en una pestaña nueva)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="c-muted m-0">Algunas historietas son para otras edades. Si tienes dudas, consulta con tu docente antes de leer.</p>
    </div>
  );
}

/* --------------------------------- Consejos --------------------------------- */

function TipsTab() {
  return (
    <div>
      <p className="c-intro">Estrategias sencillas para antes, durante y después de cada lectura.</p>
      <ul className="c-grid">
        {TIPS.map((t, n) => (
          <li key={t.title} className="c-tipcard">
            <span className="c-kicker">{n < 3 ? `Paso ${n + 1}` : 'Ojo'}</span>
            <h4 className="c-card-title m-0">{t.title}</h4>
            <ul className="c-points !mt-2">
              {t.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
