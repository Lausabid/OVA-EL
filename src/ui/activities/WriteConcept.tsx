import { useState } from 'react';
import type { ConceptAct, WriteAct } from '../../core/types';
import { audio } from '../../core/audio';
import { normalizeText } from '../../core/math';
import { saveWriting } from '../../core/state';
import { CheckButton, Reading, type ActProps } from './common';

export function WriteView({ act, mode, locked, revealed, showMarks, submit, warn }: ActProps<WriteAct>) {
  const [text, setText] = useState('');
  const done = locked || revealed;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const check = () => {
    if (words < act.minWords) {
      warn(`Escribe un poco más: al menos ${act.minWords} palabras (llevas ${words}).`);
      return;
    }
    saveWriting(act.id, text.trim());
    const norm = normalizeText(text);
    const hit = (g: (typeof act.groups)[number]) => g.any.some((k) => norm.includes(normalizeText(k)));
    const reqMissing = act.groups.filter((g) => g.required && !hit(g));
    const optHits = act.groups.filter((g) => !g.required && hit(g));
    const ok = reqMissing.length === 0 && optHits.length >= act.minOptional;
    const found = act.groups.filter(hit).map((g) => `✓ ${g.label}`);
    let fb = '';
    if (ok) fb = 'Tu texto incluye las ideas clave de una buena inferencia justificada.';
    else {
      const need: string[] = reqMissing.map((g) => `Falta: ${g.label}.`);
      if (optHits.length < act.minOptional) need.push('Añade al menos una pista concreta del texto que apoye tu idea.');
      fb = need.join(' ');
    }
    if (mode === 'learn' && found.length) fb += '  ' + found.join('  ');
    submit(ok, fb);
  };

  return (
    <div className="grid gap-3">
      {act.text && <Reading text={act.text} />}
      <label className="font-bold" htmlFor={`w-${act.id}`}>
        {act.prompt}
      </label>
      <textarea
        id={`w-${act.id}`}
        value={done && revealed ? text || act.model : text}
        onChange={(e) => setText(e.target.value)}
        disabled={done}
        rows={5}
        className="w-full rounded-xl border-2 p-3 text-base"
        style={{ borderColor: 'var(--line)', background: 'var(--paper)', color: 'var(--ink)', fontFamily: 'Georgia, serif' }}
        placeholder="Escribe aquí tu inferencia y la pista que la apoya…"
      />
      <div className="flex flex-wrap items-center gap-3 text-sm opacity-80">
        <span>
          Palabras: <b>{words}</b> / mínimo {act.minWords}
        </span>
        <span>La revisión busca ideas clave en tu texto; no reemplaza la valoración de tu docente.</span>
      </div>
      {done && (showMarks || mode === 'eval') && (
        <div className="card fade-in" style={{ borderColor: 'var(--teal2)' }}>
          <div className="text-xs font-bold uppercase tracking-wider opacity-70">Una respuesta posible (compárala con la tuya)</div>
          <p className="m-0 mt-1 serif">{act.model}</p>
        </div>
      )}
      {!done && (
        <div>
          <CheckButton onClick={check} disabled={words === 0} mode={mode} />
        </div>
      )}
    </div>
  );
}

export function ConceptView({ act, onSeen }: { act: ConceptAct; onSeen: () => void }) {
  const [step, setStep] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [phase, setPhase] = useState(0); // 0 clues, 1 knowledge, 2 inference
  const steps = act.steps.length;
  const ex = act.example;
  const inExample = step >= steps;
  const allFound = found.length === ex.clueIdx.length;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2" aria-label="Pasos del concepto">
        {act.steps.map((s, i) => (
          <button
            key={i}
            className={`chip ${i === step && !inExample ? '!bg-[var(--gold)]' : ''}`}
            onClick={() => setStep(i)}
            aria-current={i === step && !inExample}
          >
            {i + 1}. {s.title}
          </button>
        ))}
        <button className={`chip ${inExample ? '!bg-[var(--gold)]' : ''}`} onClick={() => setStep(steps)}>
          {steps + 1}. Ejemplo interactivo
        </button>
      </div>

      {!inExample && (
        <div className="card fade-in">
          <div className="text-lg font-extrabold">{act.steps[step].title}</div>
          <p className="m-0 mt-1 text-[1.05rem] leading-relaxed">{act.steps[step].body}</p>
          <div className="mt-3">
            <button
              className="btn btn-primary"
              onClick={() => {
                audio.sfx('page');
                setStep(step + 1);
              }}
            >
              {step + 1 < steps ? 'Siguiente' : 'Ver el ejemplo'}
            </button>
          </div>
        </div>
      )}

      {inExample && (
        <div className="grid gap-3 fade-in">
          <div className="text-lg font-extrabold">{ex.title}</div>
          <p className="m-0 text-sm opacity-80">Toca las frases resaltadas para descubrir qué pista aporta cada una.</p>
          <div className="reading text-[1.05rem]">
            {ex.segments.map((s, i) => {
              const ci = ex.clueIdx.indexOf(i);
              const isClue = ci >= 0;
              const isFound = isClue && found.includes(ci);
              return (
                <span key={i}>
                  {isClue ? (
                    <span
                      role="button"
                      tabIndex={0}
                      className={`seg ${isFound ? 'sel' : ''}`}
                      onClick={() => {
                        audio.sfx('select');
                        setFound((f) => (f.includes(ci) ? f : [...f, ci]));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFound((f) => (f.includes(ci) ? f : [...f, ci]));
                        }
                      }}
                    >
                      {s}
                    </span>
                  ) : (
                    s
                  )}{' '}
                </span>
              );
            })}
          </div>
          <ul className="m-0 grid list-none gap-2 p-0">
            {found
              .slice()
              .sort()
              .map((ci) => (
                <li key={ci} className="card fade-in">
                  <b>Pista {ci + 1}:</b> {ex.clueNotes[ci]}
                </li>
              ))}
          </ul>
          {allFound && phase === 0 && (
            <button className="btn btn-gold w-fit" onClick={() => setPhase(1)}>
              Conectar con lo que sé
            </button>
          )}
          {phase >= 1 && (
            <div className="card fade-in" style={{ borderColor: 'var(--teal2)' }}>
              {ex.knowledge}
            </div>
          )}
          {phase === 1 && (
            <button className="btn btn-gold w-fit" onClick={() => setPhase(2)}>
              Descubrir la inferencia
            </button>
          )}
          {phase >= 2 && (
            <div className="card fade-in text-lg font-extrabold" style={{ borderColor: 'var(--ok)' }}>
              {ex.inference}
            </div>
          )}
          {phase >= 2 && (
            <button className="btn btn-primary w-fit" onClick={onSeen}>
              Entendido, continuar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
