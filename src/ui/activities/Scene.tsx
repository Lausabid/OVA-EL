import { useEffect, useState } from 'react';
import type { Emotion, SceneAct, SceneFigure, SceneProp, SceneSpec } from '../../core/types';
import { audio } from '../../core/audio';
import { CheckButton, Prompt, type ActProps } from './common';

const FACES: Record<Emotion, { bl: [number, number, number, number]; br: [number, number, number, number]; mouth: string; eye: number; extra?: 'tear' | 'sweat' | 'blush' }> = {
  alegria: { bl: [-9, -9, -3, -10], br: [3, -10, 9, -9], mouth: 'M-7 5 Q0 14 7 5', eye: 1.8, extra: 'blush' },
  tristeza: { bl: [-9, -7, -3, -10.5], br: [3, -10.5, 9, -7], mouth: 'M-6 10 Q0 4 6 10', eye: 1.8, extra: 'tear' },
  enojo: { bl: [-9, -11, -3, -7], br: [3, -7, 9, -11], mouth: 'M-6 9 L6 9', eye: 1.7 },
  sorpresa: { bl: [-9, -12, -3, -13], br: [3, -13, 9, -12], mouth: 'M0 6 m-3.5 0 a3.5 4.5 0 1 0 7 0 a3.5 4.5 0 1 0 -7 0', eye: 2.6 },
  miedo: { bl: [-9, -9, -3, -12.5], br: [3, -12.5, 9, -9], mouth: 'M-6 9 Q-3 6 0 9 T6 9', eye: 2.5, extra: 'sweat' },
  verguenza: { bl: [-9, -8, -3, -10], br: [3, -10, 9, -8], mouth: 'M-4 9 Q0 7 4 9', eye: 1.6, extra: 'blush' },
  preocupacion: { bl: [-9, -8.5, -3, -11.5], br: [3, -11.5, 9, -8.5], mouth: 'M-5 9.5 Q-2 7 0 9.5 T5 9.5', eye: 1.9 },
  orgullo: { bl: [-9, -9, -3, -10], br: [3, -10, 9, -9], mouth: 'M-7 5 Q0 12 7 5', eye: 1.7 },
  neutral: { bl: [-9, -9, -3, -9], br: [3, -9, 9, -9], mouth: 'M-5 9 L5 9', eye: 1.8 },
};

function Person({ f }: { f: SceneFigure }) {
  const fc = FACES[f.emotion];
  const sc = f.scale ?? 1;
  const skin = f.skin ?? '#c68863';
  const hair = f.hair ?? '#23150f';
  const down = f.head === 'down';
  const sad = f.emotion === 'tristeza' || f.emotion === 'verguenza';
  return (
    <g transform={`translate(${f.x} ${f.y}) scale(${(f.flip ? -1 : 1) * sc} ${sc})`}>
      <ellipse cx="0" cy="2" rx="26" ry="6" fill="#000" opacity="0.18" />
      <rect x="-12" y="-42" width="10" height="42" rx="4" fill="#3b4a8f" />
      <rect x="2" y="-42" width="10" height="42" rx="4" fill="#3b4a8f" />
      <rect x="-14" y="-4" width="13" height="6" rx="3" fill="#f4f1ea" />
      <rect x="1" y="-4" width="13" height="6" rx="3" fill="#f4f1ea" />
      <g transform={sad ? 'rotate(6 0 -45)' : ''}>
        <rect x="-18" y="-86" width="36" height="48" rx="14" fill={f.shirt} />
        <rect x="-18" y="-60" width="36" height="6" fill="#fff" opacity="0.35" />
        <rect x="-27" y="-82" width="10" height="38" rx="5" fill={f.shirt} transform={sad ? 'rotate(8 -22 -82)' : 'rotate(4 -22 -82)'} />
        <rect x="17" y="-82" width="10" height="38" rx="5" fill={f.shirt} transform={sad ? 'rotate(-8 22 -82)' : 'rotate(-4 22 -82)'} />
        <circle cx="-23" cy="-42" r="5" fill={skin} />
        <circle cx="23" cy="-42" r="5" fill={skin} />
        <g transform={down ? 'translate(0 8) rotate(8 0 -90)' : ''}>
          <rect x="-4" y="-92" width="8" height="8" fill={skin} />
          <circle cx="0" cy="-100" r="17" fill={skin} />
          <path d="M-18 -102 Q-16 -122 0 -121 Q16 -122 18 -102 Q10 -112 0 -111 Q-10 -112 -18 -102Z" fill={hair} />
          <circle cx="-5" cy="-100" r={fc.eye} fill="#1d1410" transform="translate(0 0)" />
          <circle cx="5" cy="-100" r={fc.eye} fill="#1d1410" />
          <g transform="translate(0 -100)">
            <line x1={fc.bl[0]} y1={fc.bl[1]} x2={fc.bl[2]} y2={fc.bl[3]} stroke={hair} strokeWidth="1.8" strokeLinecap="round" />
            <line x1={fc.br[0]} y1={fc.br[1]} x2={fc.br[2]} y2={fc.br[3]} stroke={hair} strokeWidth="1.8" strokeLinecap="round" />
            <path d={fc.mouth} stroke="#6b2b25" strokeWidth="2" fill={f.emotion === 'sorpresa' ? '#5b2a22' : 'none'} strokeLinecap="round" />
            {fc.extra === 'blush' && (
              <>
                <circle cx="-10" cy="4" r="3.2" fill="#e8908a" opacity="0.7" />
                <circle cx="10" cy="4" r="3.2" fill="#e8908a" opacity="0.7" />
              </>
            )}
            {fc.extra === 'tear' && <path d="M-6 3 q-2 5 0 6 q2 -1 0 -6" fill="#7ec8ff" />}
            {fc.extra === 'sweat' && <path d="M14 -10 q-3 6 0 7 q3 -1 0 -7" fill="#7ec8ff" />}
          </g>
        </g>
      </g>
    </g>
  );
}

function Prop({ p }: { p: SceneProp }) {
  const s = p.s ?? 1;
  const t = `translate(${p.x} ${p.y}) scale(${s})`;
  switch (p.type) {
    case 'canoa':
      return (
        <g transform={t}>
          <path d="M-60 0 Q0 26 60 0 L50 -12 L-50 -12Z" fill="#9a5a2c" />
          <path d="M-60 0 Q0 26 60 0 L56 -5 Q0 14 -56 -5Z" fill="#c4423a" />
          <rect x="-4" y="-40" width="4" height="34" fill="#6b4a2a" transform="rotate(20)" />
        </g>
      );
    case 'canoaVolcada':
      return (
        <g transform={t}>
          <path d="M-62 0 Q0 -34 62 0 Z" fill="#9a5a2c" />
          <path d="M-62 0 Q0 -26 62 0 L56 0 Q0 -20 -56 0Z" fill="#c4423a" />
        </g>
      );
    case 'red':
      return (
        <g transform={t} stroke="#e8e2cc" strokeWidth="1.2" fill="none" opacity="0.95">
          <path d="M-34 -30 Q0 -40 34 -30 L28 20 Q0 28 -28 20Z" fill="#e8e2cc" fillOpacity="0.12" />
          {[-20, -10, 0, 10, 20].map((x) => (
            <path key={x} d={`M${x} -34 L${x * 0.8} 24`} />
          ))}
          {[-18, -6, 6, 16].map((y) => (
            <path key={y} d={`M-32 ${y} Q0 ${y + 6} 32 ${y}`} />
          ))}
        </g>
      );
    case 'pez':
      return (
        <g transform={t}>
          <ellipse cx="0" cy="0" rx="18" ry="9" fill="#9fb4c4" />
          <path d="M16 0 L30 -9 L30 9Z" fill="#7f95a6" />
          <circle cx="-9" cy="-2" r="1.8" fill="#222" />
        </g>
      );
    case 'lluvia':
      return (
        <g transform={t} stroke="#7ec8ff" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 14 }).map((_, i) => (
            <line key={i} x1={-60 + i * 9} y1={(i % 3) * 8} x2={-66 + i * 9} y2={14 + (i % 3) * 8} />
          ))}
        </g>
      );
    case 'regalo':
      return (
        <g transform={t}>
          <rect x="-16" y="-16" width="32" height="26" fill="#e0607e" />
          <rect x="-3" y="-16" width="6" height="26" fill="#f2b632" />
          <rect x="-16" y="-23" width="32" height="8" fill="#c94a6a" />
        </g>
      );
    case 'carta':
      return (
        <g transform={t}>
          <rect x="-20" y="-13" width="40" height="26" fill="#f6efd9" stroke="#b9a98c" />
          <path d="M-20 -13 L0 4 L20 -13" fill="none" stroke="#b9a98c" />
        </g>
      );
    case 'trofeo':
      return (
        <g transform={t}>
          <path d="M-16 -30 H16 V-14 Q16 -2 0 0 Q-16 -2 -16 -14Z" fill="#f2b632" stroke="#b88410" strokeWidth="1.5" />
          <rect x="-3" y="0" width="6" height="12" fill="#d79c1c" />
          <rect x="-11" y="12" width="22" height="6" rx="2" fill="#b88410" />
          <path d="M-16 -26 q-12 2 -8 12 q3 5 9 3M16 -26 q12 2 8 12 q-3 5 -9 3" fill="none" stroke="#d79c1c" strokeWidth="2" />
        </g>
      );
    case 'libro':
      return (
        <g transform={t}>
          <rect x="-18" y="-12" width="36" height="24" fill="#9b2d30" />
          <rect x="-15" y="-10" width="30" height="20" fill="#f4ecd6" />
        </g>
      );
    case 'reloj':
      return (
        <g transform={t}>
          <circle r="18" fill="#f6efd9" stroke="#3b2d20" strokeWidth="3" />
          <path d="M0 0 V-11 M0 0 L8 4" stroke="#222" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'sombrero':
      return (
        <g transform={t}>
          <ellipse cx="0" cy="0" rx="34" ry="8" fill="#eadcb4" />
          <path d="M-16 0 Q-16 -24 0 -24 Q16 -24 16 0Z" fill="#eadcb4" />
          <rect x="-16" y="-8" width="32" height="6" fill="#16120f" />
        </g>
      );
    case 'canasta':
      return (
        <g transform={t}>
          <path d="M-20 -14 H20 L15 14 H-15Z" fill="#a87a3c" />
          <path d="M-20 -14 Q0 -34 20 -14" fill="none" stroke="#7b5528" strokeWidth="3" />
        </g>
      );
    case 'planta':
      return (
        <g transform={t}>
          <path d="M-10 0 H10 L7 16 H-7Z" fill="#b5623a" />
          <path d="M0 0 Q-16 -18 -8 -30 Q0 -14 0 0 M0 0 Q16 -18 8 -30 Q0 -14 0 0" fill="#3f9a45" />
        </g>
      );
    case 'nube':
      return (
        <g transform={t} fill="#8d97a3">
          <ellipse cx="0" cy="0" rx="60" ry="20" />
          <ellipse cx="-30" cy="-12" rx="30" ry="18" />
          <ellipse cx="22" cy="-16" rx="34" ry="20" />
        </g>
      );
    case 'sol':
      return (
        <g transform={t}>
          <circle r="22" fill="#ffd45c" />
          {Array.from({ length: 10 }).map((_, i) => (
            <line key={i} x1="0" y1="-30" x2="0" y2="-40" stroke="#ffd45c" strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 36})`} />
          ))}
        </g>
      );
    case 'rama':
      return (
        <g transform={t}>
          <path d="M-50 12 Q-10 -10 30 -8 L48 -22 M0 -4 L-10 -26 M20 -8 L28 -30" stroke="#6b4a2a" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="-10" cy="-28" r="7" fill="#4aa050" />
          <circle cx="28" cy="-32" r="7" fill="#4aa050" />
        </g>
      );
    case 'lodo':
      return (
        <g transform={t}>
          <ellipse cx="0" cy="0" rx="90" ry="12" fill="#6b5a3c" opacity="0.75" />
          <ellipse cx="30" cy="-3" rx="40" ry="6" fill="#5a4a30" opacity="0.7" />
        </g>
      );
    case 'casa':
      return (
        <g transform={t}>
          <rect x="-24" y="-24" width="48" height="24" fill="#f2c76e" />
          <path d="M-30 -24 L0 -46 L30 -24Z" fill="#b8893b" />
          <rect x="-5" y="-16" width="10" height="16" fill="#5d3a1c" />
        </g>
      );
    case 'ola':
      return <path transform={t} d="M-30 0 q10 -10 20 0 t20 0 t20 0" stroke="#fff" strokeWidth="3" fill="none" opacity="0.7" />;
    default:
      return null;
  }
}

export function SceneSVG({ scene, seen, onPick }: { scene: SceneSpec; seen: string[]; onPick: (id: string) => void }) {
  const water = scene.bg === 'orilla';
  return (
    <svg viewBox="0 0 600 340" className="w-full rounded-xl" role="group" aria-label={scene.alt} style={{ background: '#cfe8ee', maxHeight: '48vh' }}>
      <defs>
        <linearGradient id="sc-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={scene.bg === 'orilla' ? '#8fa3b5' : '#79b6e6'} />
          <stop offset="1" stopColor={scene.bg === 'orilla' ? '#c9d3da' : '#d6ecf0'} />
        </linearGradient>
      </defs>
      <rect width="600" height="340" fill="url(#sc-sky)" />
      <path d="M0 150 Q100 120 220 150 T440 146 T600 140 V190 H0Z" fill="#3f7b3a" />
      {[40, 120, 480, 560].map((x) => (
        <g key={x} transform={`translate(${x} 160)`}>
          <rect x="-2" y="-40" width="4" height="40" fill="#7a6248" />
          <path d="M0 -40 Q-24 -50 -30 -32 M0 -40 Q24 -50 30 -32 M0 -40 Q-14 -62 -6 -66 M0 -40 Q14 -62 6 -66" stroke="#3fa648" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <rect y="185" width="600" height="75" fill={water ? '#6d8f77' : '#2c7c70'} />
      <g stroke="#fff" strokeOpacity="0.3" strokeWidth="2" fill="none">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${20 + i * 100} ${205 + (i % 3) * 18} q15 -6 30 0 t30 0`} />
        ))}
      </g>
      {water ? <rect y="250" width="600" height="90" fill="#8a7550" /> : <rect y="255" width="600" height="85" fill="#a67c4e" />}
      {!water && (
        <g stroke="#6b4a2a" strokeOpacity="0.5">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <line key={i} x1={i * 52} y1="255" x2={i * 52 - 24} y2="340" />
          ))}
        </g>
      )}
      {scene.props.map((p, i) => (
        <Prop key={i} p={p} />
      ))}
      {scene.figures.map((f) => (
        <Person key={f.id} f={f} />
      ))}
      {scene.hotspots.map((h) => {
        const isSeen = seen.includes(h.id);
        return (
          <g
            key={h.id}
            role="button"
            tabIndex={0}
            aria-label={`${h.label}${isSeen ? ' (observado)' : ''}`}
            style={{ cursor: 'pointer' }}
            onClick={() => onPick(h.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(h.id);
              }
            }}
          >
            <circle cx={h.x} cy={h.y} r={h.r ?? 28} fill="#fff" fillOpacity="0.001" />
            <circle cx={h.x} cy={h.y} r="13" fill={isSeen ? '#2e8b57' : '#f2b632'} stroke="#fff" strokeWidth="3" className={isSeen ? '' : 'pulse'} />
            <text x={h.x} y={h.y + 5} textAnchor="middle" fontSize="15" fontWeight="800" fill={isSeen ? '#fff' : '#2b2118'}>
              {isSeen ? '✓' : '?'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function SceneView({ act, mode, locked, revealed, showMarks, submit }: ActProps<SceneAct>) {
  const [seen, setSeen] = useState<string[]>([]);
  const [note, setNote] = useState<string>('');
  const [textMode, setTextMode] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const done = locked || revealed;

  useEffect(() => {
    if (revealed) {
      setSel(act.answer);
      setSeen(act.scene.hotspots.map((h) => h.id));
    }
  }, [revealed, act]);

  const pick = (id: string) => {
    audio.sfx('select');
    const h = act.scene.hotspots.find((x) => x.id === id)!;
    setNote(`${h.label}: ${h.note}`);
    setSeen((s) => (s.includes(id) ? s : [...s, id]));
  };
  const enough = seen.length >= act.minHotspots;
  const check = () => {
    setChecked(true);
    const ok = sel === act.answer;
    submit(ok, ok ? '¡Tu interpretación coincide con las pistas de la escena!' : 'Esa interpretación no encaja con todas las pistas observadas. Vuelve a mirar los detalles de la escena.');
  };

  return (
    <div className="grid gap-3">
      <SceneSVG scene={act.scene} seen={seen} onPick={pick} />
      <div className="card min-h-[3.2rem]" aria-live="polite">
        {note || 'Toca los puntos amarillos (o usa Tab y Enter) para observar la escena.'}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="chip">
          Pistas observadas: {seen.length}/{act.scene.hotspots.length}
        </span>
        <button className="btn !min-h-[38px] !px-3 !py-1 text-sm" onClick={() => setTextMode((v) => !v)} aria-expanded={textMode}>
          {textMode ? 'Ocultar descripción en texto' : 'Ver descripción en texto'}
        </button>
      </div>
      {textMode && (
        <div className="card fade-in">
          <p className="m-0 mb-2">{act.scene.alt}</p>
          <ul className="m-0 grid list-none gap-1 p-0">
            {act.scene.hotspots.map((h) => (
              <li key={h.id}>
                <button className="opt !py-2" onClick={() => pick(h.id)}>
                  <span className="chip">{seen.includes(h.id) ? '✓' : '·'}</span>
                  <span>
                    <b>{h.label}</b>
                    {seen.includes(h.id) ? ` — ${h.note}` : ' — toca para observar'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {enough ? (
        <div className="grid gap-2 fade-in">
          <Prompt>{act.question}</Prompt>
          <div role="radiogroup" aria-label={act.question} className="grid gap-2">
            {act.options.map((o, i) => {
              const good = showMarks && done && i === act.answer;
              const bad = showMarks && checked && !done && sel === i && i !== act.answer;
              return (
                <button
                  key={i}
                  role="radio"
                  aria-checked={sel === i}
                  disabled={done}
                  className={`opt ${good ? 'good' : ''} ${bad ? 'badx' : ''}`}
                  onClick={() => {
                    audio.sfx('select');
                    setSel(i);
                    setChecked(false);
                  }}
                >
                  <span className="chip shrink-0">{String.fromCharCode(65 + i)}</span>
                  <span>{o}</span>
                </button>
              );
            })}
          </div>
          {!done && (
            <div>
              <CheckButton onClick={check} disabled={sel === null} mode={mode} />
            </div>
          )}
        </div>
      ) : (
        <div className="text-sm opacity-80">Observa al menos {act.minHotspots} pistas para desbloquear la pregunta.</div>
      )}
    </div>
  );
}
