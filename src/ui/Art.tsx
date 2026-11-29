// Ilustraciones SVG: Ponchi, escenas del río y medallas.
import type { CSSProperties } from 'react';

export function PonchiAvatar({ talking = false, size = 72, style }: { talking?: boolean; size?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Ponchi, el capibara asistente" style={style}>
      <circle cx="50" cy="50" r="48" fill="#1fa6a0" opacity="0.25" />
      <ellipse cx="50" cy="86" rx="30" ry="9" fill="#ef8a3c" />
      <ellipse cx="50" cy="52" rx="34" ry="30" fill="#8a6444" />
      <ellipse cx="22" cy="30" rx="8" ry="6" fill="#6e4a30" transform="rotate(-25 22 30)" />
      <ellipse cx="78" cy="30" rx="8" ry="6" fill="#6e4a30" transform="rotate(25 78 30)" />
      <rect x="26" y="52" width="48" height="30" rx="15" fill="#98714d" />
      <circle cx="35" cy="42" r="4.2" fill="#120c08" />
      <circle cx="65" cy="42" r="4.2" fill="#120c08" />
      <circle cx="36.4" cy="40.6" r="1.4" fill="#fff" />
      <circle cx="66.4" cy="40.6" r="1.4" fill="#fff" />
      <ellipse cx="42" cy="58" rx="3" ry="4" fill="#1d1410" />
      <ellipse cx="58" cy="58" rx="3" ry="4" fill="#1d1410" />
      {talking ? (
        <ellipse cx="50" cy="74" rx="7" ry="5" fill="#5b2a22" className="bob" />
      ) : (
        <path d="M42 72 Q50 78 58 72" stroke="#3a251a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      )}
      <path d="M22 80 Q50 96 78 80 L74 88 Q50 100 26 88 Z" fill="#ef8a3c" />
    </svg>
  );
}

export function RiverArt({ className = '', dusk = false }: { className?: string; dusk?: boolean }) {
  const top = dusk ? '#3b4a9a' : '#2f9bf0';
  const bot = dusk ? '#ff8a4a' : '#cdeefc';
  return (
    <svg className={className} viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bot} />
        </linearGradient>
        <linearGradient id="wat" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#74dcc4" />
          <stop offset="0.35" stopColor="#1aa3b8" />
          <stop offset="1" stopColor="#1587a0" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sky)" />
      <circle cx="610" cy="150" r="46" fill="#fff3c4" opacity="0.95" />
      <circle cx="610" cy="150" r="80" fill="#fff3c4" opacity="0.2" />
      <g fill="#fff" opacity="0.85">
        <ellipse cx="140" cy="90" rx="70" ry="16" />
        <ellipse cx="190" cy="80" rx="45" ry="14" />
        <ellipse cx="470" cy="60" rx="60" ry="13" />
      </g>
      <path d="M0 250 Q120 205 250 240 T520 235 T800 225 L800 280 L0 280Z" fill="#6cc04a" />
      <path d="M0 270 Q160 235 330 262 T650 255 T800 262 L800 300 L0 300Z" fill="#58b048" />
      <g fill="#3fa048">
        {[60, 140, 330, 560, 700].map((x, i) => (
          <g key={x} transform={`translate(${x} ${262 - (i % 2) * 6})`}>
            <rect x="-2" y="-46" width="4" height="46" fill="#7a6248" />
            <path d="M0 -46 Q-26 -56 -34 -36 M0 -46 Q26 -56 34 -36 M0 -46 Q-18 -70 -8 -76 M0 -46 Q18 -70 8 -76" stroke="#3fa648" strokeWidth="6" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <rect y="290" width="800" height="160" fill="url(#wat)" />
      <g stroke="#fff" strokeOpacity="0.28" strokeWidth="2" fill="none" className="wave">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={i} d={`M${i * 120 - 120} ${320 + (i % 3) * 30} q20 -8 40 0 t40 0 t40 0`} />
        ))}
      </g>
      <g transform="translate(180 300)">
        <rect x="0" y="-52" width="120" height="52" fill="#f2c76e" />
        <path d="M-12 -52 L60 -92 L132 -52Z" fill="#b8893b" />
        <rect x="48" y="-34" width="24" height="34" fill="#5d3a1c" />
        <rect x="8" y="-8" width="104" height="8" fill="#5b3f26" />
      </g>
      <g transform="translate(470 360)">
        <path d="M0 0 Q60 24 130 0 L110 -14 L20 -14Z" fill="#f0e8d4" />
        <path d="M0 0 Q60 24 130 0 L124 -6 Q60 14 6 -6Z" fill="#2b7fb8" />
        <rect x="55" y="-44" width="6" height="30" fill="#7a4a24" />
        <path d="M61 -44 L100 -30 L61 -18Z" fill="#e0607e" />
      </g>
    </svg>
  );
}

export function LiaAvatar({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Lía, la protagonista">
      <circle cx="50" cy="50" r="48" fill="#ff6f91" opacity="0.3" />
      <path d="M30 88 Q50 70 70 88 L70 100 L30 100Z" fill="#ff6f91" />
      <rect x="44" y="66" width="12" height="12" fill="#f6cfae" />
      <circle cx="50" cy="48" r="22" fill="#f6cfae" />
      <path d="M26 48 Q24 22 50 22 Q76 22 74 48 Q66 34 50 34 Q34 34 26 48Z" fill="#5a3522" />
      <circle cx="78" cy="44" r="7" fill="#5a3522" />
      <circle cx="42" cy="50" r="2.6" fill="#1d1410" />
      <circle cx="58" cy="50" r="2.6" fill="#1d1410" />
      <path d="M42 60 Q50 67 58 60" stroke="#6b2b25" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="36" cy="58" r="3.5" fill="#e8908a" opacity="0.6" />
      <circle cx="64" cy="58" r="3.5" fill="#e8908a" opacity="0.6" />
    </svg>
  );
}

/** Personajes secundarios de las historietas. */
export function PersonAvatar({ kind, size = 84 }: { kind: 'ramiro' | 'sara'; size?: number }) {
  const old = kind === 'ramiro';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={old ? 'Don Ramiro, pescador' : 'Sara, una niña del muelle'}>
      <circle cx="50" cy="50" r="48" fill={old ? '#4aa3df' : '#f2b632'} opacity="0.3" />
      <path d="M26 100 Q28 72 50 70 Q72 72 74 100Z" fill={old ? '#3d6b8c' : '#f2b632'} />
      <rect x="44" y="62" width="12" height="12" fill={old ? '#c99a74' : '#d9a479'} />
      <circle cx="50" cy="46" r="21" fill={old ? '#c99a74' : '#d9a479'} />
      {old ? (
        <>
          <ellipse cx="50" cy="30" rx="36" ry="8" fill="#e0b860" />
          <path d="M32 30 Q34 12 50 12 Q66 12 68 30Z" fill="#edca7a" />
          <rect x="33" y="26" width="34" height="4" fill="#8a5a2b" />
          <path d="M38 62 Q50 56 62 62 Q50 68 38 62Z" fill="#d8d8d8" />
        </>
      ) : (
        <>
          <path d="M28 46 Q26 22 50 22 Q74 22 72 46 Q64 32 50 32 Q36 32 28 46Z" fill="#2b1a12" />
          <path d="M28 46 Q22 64 28 82" stroke="#2b1a12" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M72 46 Q78 64 72 82" stroke="#2b1a12" strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle cx="28" cy="84" r="4" fill="#e0607e" />
          <circle cx="72" cy="84" r="4" fill="#e0607e" />
        </>
      )}
      <circle cx="42" cy="48" r="2.6" fill="#1d1410" />
      <circle cx="58" cy="48" r="2.6" fill="#1d1410" />
      {old ? <path d="M43 58 Q50 54 57 58" stroke="#6b2b25" strokeWidth="2.5" fill="none" strokeLinecap="round" /> : <path d="M42 57 Q50 64 58 57" stroke="#6b2b25" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

export function Medal({ color, label, size = 64, locked = false }: { color: string; label: string; size?: number; locked?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={label}>
      <path d="M20 4 L32 26 L44 4Z" fill={locked ? '#8a8a8a' : '#c4423a'} />
      <circle cx="32" cy="38" r="21" fill={locked ? '#9a9a9a' : color} stroke="#fff" strokeWidth="3" />
      <circle cx="32" cy="38" r="15" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="3 3" />
      {locked ? (
        <path d="M26 38 v-4 a6 6 0 0 1 12 0 v4 M24 38 h16 v10 h-16z" fill="#555" stroke="#555" strokeWidth="2" />
      ) : (
        <path d="M32 27 l3.4 7 7.6 1.1 -5.5 5.4 1.3 7.6 -6.8 -3.6 -6.8 3.6 1.3 -7.6 -5.5 -5.4 7.6 -1.1z" fill="#fff" />
      )}
    </svg>
  );
}

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (name) {
    case 'book':
      return (
        <svg {...p}>
          <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
          <path d="M4 19V5M9 7h6" />
        </svg>
      );
    case 'map':
      return (
        <svg {...p}>
          <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" />
          <path d="M9 4v14M15 6v14" />
        </svg>
      );
    case 'gear':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
        </svg>
      );
    case 'skip':
      return (
        <svg {...p}>
          <path d="M5 5l9 7-9 7z" />
          <path d="M16 5l5 7-5 7" />
        </svg>
      );
    case 'help':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" />
        </svg>
      );
    case 'sound':
      return (
        <svg {...p}>
          <path d="M4 9v6h4l5 4V5L8 9z" />
          <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
        </svg>
      );
    case 'mute':
      return (
        <svg {...p}>
          <path d="M4 9v6h4l5 4V5L8 9z" />
          <path d="m17 9 5 6M22 9l-5 6" />
        </svg>
      );
    case 'repeat':
      return (
        <svg {...p}>
          <path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />
        </svg>
      );
    case 'close':
      return (
        <svg {...p}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case 'anchor':
      return (
        <svg {...p}>
          <circle cx="12" cy="5" r="2" />
          <path d="M12 7v14M5 12H3a9 9 0 0 0 18 0h-2M8 11h8" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...p}>
          <path d="M12 3v18M5 10l7-7 7 7" />
        </svg>
      );
    case 'library':
      return (
        <svg {...p}>
          <path d="M4 4h4v16H4zM10 4h4v16h-4z" />
          <path d="m16.5 5.5 3.6-1 3 14.6-3.6 1z" transform="translate(-1.5 0)" />
        </svg>
      );
    case 'fullscreen':
      return (
        <svg {...p}>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      );
    case 'fullscreen-exit':
      return (
        <svg {...p}>
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...p}>
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        </svg>
      );
    case 'info':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5h.01" />
        </svg>
      );
    case 'prev':
      return (
        <svg {...p}>
          <path d="m15 5-7 7 7 7" />
        </svg>
      );
    case 'next':
      return (
        <svg {...p}>
          <path d="m9 5 7 7-7 7" />
        </svg>
      );
    case 'external':
      return (
        <svg {...p}>
          <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        </svg>
      );
    default:
      return null;
  }
}
