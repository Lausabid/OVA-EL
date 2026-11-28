import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActivityDef, ModuleDef } from '../core/types';
import { STATIONS } from '../content/stations';
import { SKILL_TIPS } from '../content/journal';
import { pick } from '../content/dialogue';
import { skillById, SKILLS } from '../core/skills';
import { audio } from '../core/audio';
import { speech } from '../core/speech';
import {
  closeOverlay,
  completeModule,
  moduleOf,
  openOverlay,
  progressStore,
  recordAttempt,
  recordConceptSeen,
  recordHint,
  recordRevealed,
  weakSkills,
} from '../core/state';
import { useStore } from '../core/store';
import { gameRef } from './gameRef';
import { Icon, PonchiAvatar } from './Art';
import { ChoiceView, CluesView } from './activities/ChoiceClues';
import { ClassifyView, MatchView, SequenceView } from './activities/ClassifyMatch';
import { SceneView } from './activities/Scene';
import { ConceptView, WriteView } from './activities/WriteConcept';
import type { ActProps, Mode } from './activities/common';

type Status = 'idle' | 'wrong' | 'ok' | 'revealed' | 'recorded';

const MODE_LABEL: Record<Mode, string> = {
  diagnostic: 'Diagnóstico · sin pistas ni correcciones',
  learn: 'Práctica guiada · con pistas',
  eval: 'Evaluación final · textos nuevos',
};

function renderActivity(act: ActivityDef, p: Omit<ActProps<never>, 'act'>) {
  switch (act.kind) {
    case 'choice':
      return <ChoiceView {...p} act={act} />;
    case 'clues':
      return <CluesView {...p} act={act} />;
    case 'classify':
      return <ClassifyView {...p} act={act} />;
    case 'sequence':
      return <SequenceView {...p} act={act} />;
    case 'match':
      return <MatchView {...p} act={act} />;
    case 'write':
      return <WriteView {...p} act={act} />;
    case 'scene':
      return <SceneView {...p} act={act} />;
    default:
      return null;
  }
}

function ActivityShell({
  act,
  mode,
  station,
  onNext,
  isLast,
}: {
  act: ActivityDef;
  mode: Mode;
  station: number;
  onNext: () => void;
  isLast: boolean;
}) {
  const [status, setStatus] = useState<Status>('idle');
  const [fails, setFails] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [msg, setMsg] = useState(act.instruction);
  const [warnMsg, setWarnMsg] = useState('');
  const [talking, setTalking] = useState(false);
  const talkTimer = useRef<number | null>(null);

  const weak = useMemo(() => mode === 'learn' && weakSkills().includes(act.skill), [mode, act.skill]);
  const hints = useMemo(() => (mode !== 'learn' ? [] : [...(weak ? [SKILL_TIPS[act.skill]] : []), ...act.hints]), [mode, weak, act]);

  const say = (text: string) => {
    speech.say(text, 'Ponchi', true);
    setTalking(true);
    if (talkTimer.current) window.clearTimeout(talkTimer.current);
    talkTimer.current = window.setTimeout(() => setTalking(false), Math.min(7000, text.length * 60 + 800));
  };

  useEffect(() => {
    if (act.kind !== 'concept') {
      const intro = act.speak ?? `${act.title}. ${act.instruction}`;
      say(intro);
    } else say(`${act.title}. ${act.instruction}`);
    return () => {
      if (talkTimer.current) window.clearTimeout(talkTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act.id]);

  useEffect(() => {
    gameRef.current?.setReadingPose(true);
    return () => gameRef.current?.setReadingPose(false);
  }, []);

  const locked = status === 'ok' || status === 'revealed' || status === 'recorded';

  const submit = (ok: boolean, fb: string) => {
    setWarnMsg('');
    if (mode === 'diagnostic') {
      recordAttempt(act, mode, station, ok);
      setStatus('recorded');
      const m = pick('recorded');
      setMsg(m);
      say(m);
      audio.sfx('click');
      return;
    }
    if (mode === 'eval') {
      recordAttempt(act, mode, station, ok);
      if (!ok) recordRevealed(act, mode, station);
      setStatus(ok ? 'ok' : 'revealed');
      setMsg(ok ? pick('correct') : 'Esta vez no salió. Mira la explicación: sirve para tu informe.');
      say(ok ? pick('correct') : 'Veamos la explicación de esta actividad.');
      audio.sfx(ok ? 'ok' : 'bad');
      return;
    }
    recordAttempt(act, mode, station, ok);
    if (ok) {
      setStatus('ok');
      const m = pick('correct');
      setMsg(`${m} ${fb}`);
      say(m);
      audio.sfx('ok');
      if ((progressStore.get().activities[act.id]?.attempts ?? 0) <= 1) gameRef.current?.celebrate();
    } else {
      setStatus('wrong');
      setFails((f) => f + 1);
      const m = pick('wrong');
      setMsg(`${m} ${fb}`);
      say(m);
      audio.sfx('bad');
    }
  };

  const warn = (m: string) => {
    setWarnMsg(m);
    audio.sfx('bad');
  };

  const useHint = () => {
    if (hintLevel >= hints.length) return;
    const h = hints[hintLevel];
    setHintLevel(hintLevel + 1);
    recordHint(act, mode, station);
    setMsg(h);
    say(h);
    audio.sfx('page');
  };

  const reveal = () => {
    recordRevealed(act, mode, station);
    setStatus('revealed');
    const m = pick('reveal');
    setMsg(m);
    say(m);
  };

  if (act.kind === 'concept') {
    return (
      <div className="grid gap-3">
        <ConceptView
          act={act}
          onSeen={() => {
            recordConceptSeen(act, station);
            onNext();
          }}
        />
      </div>
    );
  }

  const showMarks = mode !== 'diagnostic';
  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3">
        <div className="shrink-0">
          <PonchiAvatar talking={talking} size={64} />
        </div>
        <div className="card flex-1 fade-in" aria-live="polite" style={{ borderColor: status === 'ok' ? 'var(--ok)' : status === 'wrong' ? 'var(--bad)' : 'var(--line)' }}>
          <div className="text-xs font-bold uppercase tracking-wider opacity-70">Ponchi</div>
          <div>{msg}</div>
          {warnMsg && <div className="mt-1 font-bold" style={{ color: 'var(--bad)' }} role="alert">{warnMsg}</div>}
        </div>
      </div>

      {weak && !locked && (
        <div className="chip w-fit" style={{ background: 'color-mix(in srgb, var(--gold) 55%, var(--paper))' }}>
          Apoyo extra activado: el diagnóstico mostró que esta habilidad se puede reforzar
        </div>
      )}

      {renderActivity(act, { mode, locked, revealed: status === 'revealed', showMarks, submit, warn })}

      <div className="flex flex-wrap items-center gap-2">
        <button
          className="btn"
          onClick={() => {
            const t = `${act.instruction}`;
            say(t);
          }}
        >
          <Icon name="repeat" size={18} /> Repetir instrucción
        </button>
        {mode === 'learn' && !locked && hints.length > 0 && (
          <button className={`btn btn-gold ${weak && fails > 0 && hintLevel === 0 ? 'pulse' : ''}`} onClick={useHint} disabled={hintLevel >= hints.length}>
            Pedir pista ({hintLevel}/{hints.length})
          </button>
        )}
        {mode === 'learn' && status === 'wrong' && fails >= 2 && (
          <button className="btn" onClick={reveal}>
            Ver la solución explicada
          </button>
        )}
      </div>

      {hintLevel > 0 && !locked && (
        <ul className="m-0 grid list-none gap-1 p-0">
          {hints.slice(0, hintLevel).map((h, i) => (
            <li key={i} className="card text-sm" style={{ borderColor: 'var(--gold)' }}>
              💡 {h}
            </li>
          ))}
        </ul>
      )}

      {(status === 'ok' || status === 'revealed') && (
        <div className="card fade-in" style={{ borderColor: 'var(--teal2)' }}>
          <div className="text-xs font-bold uppercase tracking-wider opacity-70">{status === 'ok' ? 'Por qué funciona' : 'Solución explicada'}</div>
          <p className="m-0 mt-1">{act.explanation}</p>
        </div>
      )}

      {locked && (
        <div>
          <button className="btn btn-primary" onClick={onNext}>
            {isLast ? 'Ver resumen del módulo' : 'Continuar'} →
          </button>
        </div>
      )}
    </div>
  );
}

export function ModuleRunner({ station, moduleId }: { station: number; moduleId: string }) {
  const info = moduleOf(moduleId);
  const progress = useStore(progressStore, (s) => s.activities);
  const mod = info?.module as ModuleDef;
  const startIdx = useMemo(() => {
    const i = mod.activities.findIndex((a) => !progressStore.get().activities[a.id]?.completed);
    return i < 0 ? mod.activities.length : i;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId]);
  const [idx, setIdx] = useState(startIdx);
  const [stage, setStage] = useState<'intro' | 'run' | 'summary'>(startIdx > 0 && startIdx < mod.activities.length ? 'run' : startIdx >= mod.activities.length ? 'summary' : 'intro');
  const st = STATIONS[station];

  useEffect(() => {
    if (stage === 'intro') {
      const t = mod.mode === 'diagnostic'
        ? 'Este diagnóstico es para saber cómo lees hoy. No te daré pistas ni te diré si acertaste; así podré ayudarte mejor después.'
        : mod.mode === 'eval'
          ? 'Es la evaluación final. Textos nuevos, una oportunidad por actividad y sin pistas. ¡Confío en ti!'
          : `${mod.name}. ${mod.blurb}`;
      speech.say(t, 'Ponchi', true);
    }
  }, [stage, mod]);

  const finish = () => {
    const ids = completeModule(moduleId);
    const done = progressStore.get().completedStations.includes(station);
    gameRef.current?.celebrate();
    if (done) speech.say(st.done, 'Ponchi', true);
    else speech.say(`Módulo terminado: ${mod.name}.`, 'Ponchi', true);
    if (ids.length) {
      audio.sfx('badge');
      openOverlay({ type: 'badge', ids });
    } else closeOverlay();
  };

  const act = mod.activities[idx];
  const skill = act ? skillById(act.skill) : null;

  return (
    <div className="panel scroll-y fade-in flex max-h-[calc(100dvh-9rem)] w-[min(980px,96vw)] flex-col" role="dialog" aria-modal="true" aria-label={mod.name}>
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-t-[16px] px-4 py-3" style={{ background: 'var(--teal)', color: '#fff' }}>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-wider opacity-80">
            Estación {station + 1} · {st.name}
          </div>
          <div className="truncate text-lg font-extrabold">{mod.name}</div>
        </div>
        <span className="chip" style={{ background: 'rgba(255,255,255,.15)', color: '#fff', borderColor: 'rgba(255,255,255,.4)' }}>
          {MODE_LABEL[mod.mode]}
        </span>
        <button className="iconbtn" onClick={() => closeOverlay()} aria-label="Salir del módulo (tu avance se guarda)" title="Salir (tu avance se guarda)">
          <Icon name="close" />
        </button>
      </header>

      <div className="grid gap-4 p-4 md:p-6">
        {stage !== 'intro' && stage !== 'summary' && act && (
          <div className="flex flex-wrap items-center gap-3" aria-label={`Actividad ${idx + 1} de ${mod.activities.length}`}>
            <div className="flex gap-1.5">
              {mod.activities.map((a, i) => (
                <span
                  key={a.id}
                  className="h-2.5 w-8 rounded-full"
                  style={{ background: progress[a.id]?.completed || i < idx ? 'var(--ok)' : i === idx ? 'var(--gold)' : 'var(--line)' }}
                />
              ))}
            </div>
            <span className="text-sm font-bold opacity-80">
              {idx + 1} / {mod.activities.length}
            </span>
            {skill && (
              <span className="chip" style={{ borderColor: skill.color }}>
                {skill.short}
              </span>
            )}
          </div>
        )}

        {stage === 'intro' && (
          <div className="grid gap-4">
            <div className="flex items-start gap-3">
              <PonchiAvatar size={72} talking />
              <div className="card flex-1">
                <p className="m-0 text-lg font-bold">{mod.name}</p>
                <p className="m-0 mt-1">{mod.blurb}</p>
                {mod.mode === 'diagnostic' && (
                  <p className="m-0 mt-2 text-sm">
                    <b>Importante:</b> aquí no hay pistas ni correcciones inmediatas. Tus primeras respuestas se registran para adaptar las pistas que recibirás después.
                  </p>
                )}
                {mod.mode === 'eval' && (
                  <p className="m-0 mt-2 text-sm">
                    <b>Importante:</b> una oportunidad por actividad y sin pistas. Después verás la explicación de cada una.
                  </p>
                )}
                <p className="m-0 mt-2 text-sm opacity-80">{mod.activities.length} actividades. Si sales, tu avance se guarda.</p>
              </div>
            </div>
            <div>
              <button className="btn btn-primary" onClick={() => setStage('run')}>
                Comenzar
              </button>
            </div>
          </div>
        )}

        {stage === 'run' && act && (
          <ActivityShell
            key={act.id}
            act={act}
            mode={mod.mode}
            station={station}
            isLast={idx === mod.activities.length - 1}
            onNext={() => {
              if (idx + 1 >= mod.activities.length) setStage('summary');
              else setIdx(idx + 1);
            }}
          />
        )}

        {stage === 'summary' && <Summary mod={mod} onFinish={finish} />}
      </div>
    </div>
  );
}

function Summary({ mod, onFinish }: { mod: ModuleDef; onFinish: () => void }) {
  const acts = useStore(progressStore, (s) => s.activities);
  const scored = mod.activities.filter((a) => a.kind !== 'concept');
  const recs = scored.map((a) => ({ a, r: acts[a.id] }));
  const first = recs.filter((x) => x.r?.firstTry).length;
  const retries = recs.filter((x) => x.r && !x.r.firstTry && !x.r.revealed && x.r.attempts > 1).length;
  const revealed = recs.filter((x) => x.r?.revealed).length;
  const hints = recs.reduce((n, x) => n + (x.r?.hints ?? 0), 0);

  useEffect(() => {
    speech.say(
      mod.mode === 'diagnostic'
        ? 'Gracias. Ya sé desde dónde partes. Revisa tu punto de partida y sigamos aprendiendo.'
        : 'Terminaste este módulo. Mira tu resumen y continúa.',
      'Ponchi',
      true,
    );
  }, [mod]);

  return (
    <div className="grid gap-4 fade-in">
      <h2 className="m-0 text-2xl font-extrabold">{mod.mode === 'diagnostic' ? 'Tu punto de partida' : mod.mode === 'eval' ? 'Resultado de esta parte' : 'Resumen del módulo'}</h2>

      {mod.mode === 'diagnostic' ? (
        <>
          <p className="m-0">
            Registré tus primeras respuestas sin ayuda. No son una nota: sirven para activar <b>apoyo extra</b> en las habilidades que se pueden reforzar.
          </p>
          <ul className="m-0 grid list-none gap-2 p-0">
            {recs.map(({ a, r }) => {
              const sk = skillById(a.skill);
              const strong = !!r?.firstTry;
              return (
                <li key={a.id} className="card flex flex-wrap items-center gap-2" style={{ borderColor: sk.color }}>
                  <span className="min-w-[220px] flex-1 font-bold">{sk.short}</span>
                  <span className="chip" style={{ background: strong ? 'color-mix(in srgb, var(--ok) 25%, var(--paper))' : 'color-mix(in srgb, var(--gold) 45%, var(--paper))' }}>
                    {strong ? 'Fortaleza inicial' : 'Para reforzar · apoyo extra activado'}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-4">
            <Stat label="Correctas al primer intento" value={first} />
            <Stat label="Lograda con reintentos" value={retries} />
            <Stat label="Pistas usadas" value={hints} />
            <Stat label="Con solución explicada" value={revealed} />
          </div>
          {mod.mode === 'eval' && (
            <ul className="m-0 grid list-none gap-2 p-0">
              {recs.map(({ a, r }) => (
                <li key={a.id} className="card" style={{ borderColor: r?.firstTry ? 'var(--ok)' : 'var(--bad)' }}>
                  <div className="font-bold">
                    {r?.firstTry ? '✓' : '✗'} {a.title}
                  </div>
                  <div className="text-sm opacity-80">{SKILLS.find((s) => s.id === a.skill)?.short}</div>
                </li>
              ))}
            </ul>
          )}
          <p className="m-0 text-sm opacity-80">Estos conteos son tuyos y se guardan para el informe final. Navegar rápido o lento no cambia nada.</p>
        </>
      )}
      <div>
        <button className="btn btn-primary" onClick={onFinish}>
          Terminar módulo
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card text-center">
      <div className="text-3xl font-extrabold">{value}</div>
      <div className="text-xs font-bold opacity-80">{label}</div>
    </div>
  );
}
