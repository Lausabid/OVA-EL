import { useEffect, useState } from 'react';
import type { ChoiceAct, CluesAct } from '../../core/types';
import { audio } from '../../core/audio';
import { CheckButton, Prompt, Reading, type ActProps } from './common';

function Options({
  options,
  value,
  onPick,
  disabled,
  correct,
  wrongMark,
  label,
}: {
  options: string[];
  value: number | null;
  onPick: (i: number) => void;
  disabled: boolean;
  correct: number | null;
  wrongMark: boolean;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2">
      {options.map((o, i) => {
        const good = correct === i;
        const bad = wrongMark && value === i && correct !== i;
        return (
          <button
            key={i}
            role="radio"
            aria-checked={value === i}
            disabled={disabled}
            className={`opt ${good ? 'good' : ''} ${bad ? 'badx' : ''}`}
            onClick={() => {
              audio.sfx('select');
              onPick(i);
            }}
          >
            <span className="chip shrink-0">{String.fromCharCode(65 + i)}</span>
            <span>{o}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ChoiceView({ act, mode, locked, revealed, showMarks, submit }: ActProps<ChoiceAct>) {
  const [sel, setSel] = useState<number | null>(null);
  const [jsel, setJsel] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (revealed) {
      setSel(act.answer);
      setJsel(act.justify?.answer ?? null);
    }
  }, [revealed, act]);

  const ready = sel !== null && (!act.justify || jsel !== null);
  const check = () => {
    const okA = sel === act.answer;
    const okJ = !act.justify || jsel === act.justify.answer;
    setChecked(true);
    let fb = '';
    if (!okA) fb = 'Esa inferencia todavía no se sostiene con las pistas del texto. Vuelve a leer y descarta lo que no tiene evidencia.';
    else if (!okJ) fb = 'Tu respuesta es correcta, pero la pista que elegiste no es la que mejor la justifica. Busca la evidencia más directa.';
    else fb = '¡Respuesta y justificación correctas!';
    submit(okA && okJ, fb);
  };
  const done = locked || revealed;
  const marks = showMarks && (done || checked);

  return (
    <div className="grid gap-3">
      {act.text && <Reading text={act.text} />}
      <Prompt>{act.question}</Prompt>
      <Options
        options={act.options}
        value={sel}
        onPick={(i) => {
          setSel(i);
          setChecked(false);
        }}
        disabled={done}
        correct={marks && (done || sel === act.answer) ? act.answer : null}
        wrongMark={marks && !done}
        label={act.question}
      />
      {act.justify && sel !== null && (
        <div className="fade-in grid gap-2">
          <Prompt>{act.justify.question}</Prompt>
          <Options
            options={act.justify.options}
            value={jsel}
            onPick={(i) => {
              setJsel(i);
              setChecked(false);
            }}
            disabled={done}
            correct={marks && (done || jsel === act.justify.answer) ? act.justify.answer : null}
            wrongMark={marks && !done}
            label={act.justify.question}
          />
        </div>
      )}
      {!done && (
        <div>
          <CheckButton onClick={check} disabled={!ready} mode={mode} />
        </div>
      )}
    </div>
  );
}

export function CluesView({ act, mode, locked, revealed, showMarks, submit, warn }: ActProps<CluesAct>) {
  const [sel, setSel] = useState<number[]>([]);
  const [extras, setExtras] = useState<number[]>([]);

  useEffect(() => {
    if (revealed) {
      setSel(act.correct);
      setExtras([]);
    }
  }, [revealed, act]);

  const done = locked || revealed;
  const toggle = (i: number) => {
    if (done) return;
    audio.sfx('select');
    setExtras([]);
    setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
  };
  const check = () => {
    if (sel.length === 0) {
      warn('Toca al menos una frase del texto.');
      return;
    }
    const ex = sel.filter((i) => !act.correct.includes(i));
    const miss = act.correct.filter((i) => !sel.includes(i));
    const ok = ex.length === 0 && miss.length === 0;
    setExtras(ex);
    const notes = ex.map((i) => act.notes?.[i]).filter(Boolean) as string[];
    let fb = '¡Las pistas elegidas sostienen la inferencia!';
    if (!ok) {
      const parts: string[] = [];
      if (ex.length) parts.push(`${ex.length === 1 ? 'Una frase no aporta' : `${ex.length} frases no aportan`} evidencia para esta inferencia.`);
      if (miss.length) parts.push(`Te ${miss.length === 1 ? 'falta 1 pista' : `faltan ${miss.length} pistas`}.`);
      fb = parts.join(' ') + (notes.length ? ' ' + notes.join(' ') : '');
    }
    submit(ok, fb);
  };

  return (
    <div className="grid gap-3">
      <div className="reading text-[1.05rem]" role="group" aria-label="Texto con frases seleccionables">
        {act.segments.map((s, i) => {
          const isSel = sel.includes(i);
          const cls =
            showMarks && done && act.correct.includes(i)
              ? 'ok'
              : showMarks && extras.includes(i)
                ? 'no'
                : isSel
                  ? 'sel'
                  : '';
          return (
            <span key={i}>
              <span
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                className={`seg ${cls}`}
                onClick={() => toggle(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggle(i);
                  }
                }}
              >
                {s}
              </span>{' '}
            </span>
          );
        })}
      </div>
      <div className="card">
        <div className="text-xs font-bold uppercase tracking-wider opacity-70">Inferencia que debes sostener</div>
        <div className="font-bold">{act.question}</div>
        <div className="mt-1 text-sm opacity-80">
          Pistas seleccionadas: <b>{sel.length}</b>
        </div>
      </div>
      {!done && (
        <div>
          <CheckButton onClick={check} disabled={sel.length === 0} mode={mode} />
        </div>
      )}
    </div>
  );
}
