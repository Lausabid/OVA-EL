// Paneles de historieta dibujados con SVG (sin imágenes externas: funcionan sin internet).
import type { ReactNode } from 'react';
import type { CharId, ComicPanel, PropId, SceneId } from '../content/library';
import { LiaAvatar, PersonAvatar, PonchiAvatar } from './Art';

function Sky({ stormy = false }: { stormy?: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={stormy ? 'cs-storm' : 'cs-sky'} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={stormy ? '#5d6f80' : '#58b2ef'} />
          <stop offset="1" stopColor={stormy ? '#a9b6c0' : '#d7f1fb'} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${stormy ? 'cs-storm' : 'cs-sky'})`} />
      {!stormy && <circle cx="330" cy="62" r="26" fill="#fff3c4" />}
      <g fill="#fff" opacity={stormy ? 0.35 : 0.85}>
        <ellipse cx="80" cy="56" rx="46" ry="11" />
        <ellipse cx="116" cy="48" rx="28" ry="9" />
        <ellipse cx="230" cy="38" rx="40" ry="9" />
      </g>
    </>
  );
}

function Palms() {
  return (
    <g>
      {[40, 350].map((x) => (
        <g key={x} transform={`translate(${x} 160)`}>
          <rect x="-2" y="-46" width="4" height="46" fill="#7a6248" />
          <path d="M0 -46 Q-24 -52 -30 -34 M0 -46 Q24 -52 30 -34 M0 -46 Q-14 -66 -6 -72 M0 -46 Q14 -66 6 -72" stroke="#3fa648" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

function SceneBg({ scene }: { scene: SceneId }) {
  switch (scene) {
    case 'dock':
      return (
        <>
          <Sky />
          <path d="M0 150 Q100 125 200 145 T400 140 V175 H0Z" fill="#6cc04a" />
          <Palms />
          <rect y="165" width="400" height="75" fill="#1aa3b8" />
          <g stroke="#fff" strokeOpacity="0.35" strokeWidth="2" fill="none">
            <path d="M20 190 q10 -5 20 0 t20 0" />
            <path d="M150 205 q10 -5 20 0 t20 0" />
            <path d="M280 185 q10 -5 20 0 t20 0" />
          </g>
          <path d="M0 232 H400 V300 H0Z" fill="#a8743b" />
          <g stroke="#6e4a22" strokeWidth="2">
            <path d="M0 252 H400M0 274 H400" />
            <path d="M60 232 V300M150 232 V300M240 232 V300M330 232 V300" strokeOpacity="0.5" />
          </g>
          <rect x="0" y="206" width="8" height="40" fill="#5b3f26" />
          <rect x="392" y="206" width="8" height="40" fill="#5b3f26" />
        </>
      );
    case 'shore':
      return (
        <>
          <Sky />
          <path d="M0 140 Q120 105 240 135 T400 125 V190 H0Z" fill="#58b048" />
          <Palms />
          <path d="M0 185 Q200 170 400 185 V300 H0Z" fill="#8a6a46" />
          <path d="M0 230 Q200 215 400 230 V300 H0Z" fill="#7a5c3a" />
        </>
      );
    case 'room':
      return (
        <>
          <rect width="400" height="300" fill="#f2e0b8" />
          <rect y="238" width="400" height="62" fill="#a8743b" />
          <path d="M0 238 H400" stroke="#6e4a22" strokeWidth="3" />
          <rect x="150" y="50" width="100" height="86" rx="4" fill="#bfe8f7" stroke="#8a5a2b" strokeWidth="6" />
          <path d="M200 50 V136 M150 93 H250" stroke="#8a5a2b" strokeWidth="4" />
          <path d="M20 160 H140" stroke="#d8c08a" strokeWidth="2" />
          <path d="M270 160 H390" stroke="#d8c08a" strokeWidth="2" />
        </>
      );
    case 'river':
      return (
        <>
          <Sky stormy />
          <path d="M0 140 Q100 118 200 136 T400 130 V160 H0Z" fill="#4f8a4a" />
          <rect y="150" width="400" height="90" fill="#9a7b52" />
          <g stroke="#fff" strokeOpacity="0.3" strokeWidth="2" fill="none">
            <path d="M20 180 q10 -5 20 0 t20 0" />
            <path d="M160 200 q10 -5 20 0 t20 0" />
            <path d="M300 175 q10 -5 20 0 t20 0" />
          </g>
          <path d="M0 232 H400 V300 H0Z" fill="#a8743b" />
          <g stroke="#6e4a22" strokeWidth="2">
            <path d="M0 252 H400M0 274 H400" />
          </g>
        </>
      );
  }
}

function Prop({ id }: { id: PropId }) {
  switch (id) {
    case 'hammock':
      return (
        <g>
          <rect x="228" y="128" width="7" height="110" fill="#5b3f26" />
          <rect x="352" y="128" width="7" height="110" fill="#5b3f26" />
          <path d="M235 150 Q293 205 352 150 L352 160 Q293 218 235 160Z" fill="#e0607e" />
          <path d="M240 160 Q293 200 346 160" stroke="#fff" strokeWidth="3" strokeDasharray="6 6" fill="none" opacity="0.8" />
        </g>
      );
    case 'thermos':
      return (
        <g transform="translate(300 192)">
          <rect x="0" y="0" width="22" height="46" rx="6" fill="#1fa6a0" />
          <rect x="3" y="-8" width="16" height="10" rx="3" fill="#b8c4c8" />
          <rect x="22" y="12" width="7" height="22" rx="3" fill="none" stroke="#0f4c4d" strokeWidth="3" />
          <rect x="3" y="16" width="16" height="4" fill="#fff" opacity="0.6" />
        </g>
      );
    case 'boat':
      return (
        <g transform="translate(170 160)">
          <path d="M0 18 Q50 40 110 18 L96 2 L14 2Z" fill="#2b7fb8" />
          <path d="M14 2 H96" stroke="#fff" strokeWidth="3" />
          <path d="M110 18 Q150 30 158 62 H168" stroke="#f0e8d4" strokeWidth="2.5" fill="none" strokeDasharray="5 4" />
        </g>
      );
    case 'prints':
      return (
        <g fill="#4a3320" opacity="0.85">
          {[
            [60, 212, 0],
            [130, 196, 1],
            [200, 213, 0],
            [270, 197, 1],
            [340, 214, 0],
          ].map(([x, y, f], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${-12 + i * 3})`}>
              <rect x="-10" y={f ? 0 : -3} width="12" height="22" rx="5" />
              <rect x="-24" y={f ? -26 : -29} width="12" height="22" rx="5" opacity="0.6" />
            </g>
          ))}
        </g>
      );
    case 'hat':
      return (
        <g transform="translate(360 70)">
          <circle cx="0" cy="0" r="4" fill="#5b3f26" />
          <path d="M0 4 V12" stroke="#5b3f26" strokeWidth="3" />
          <ellipse cx="0" cy="26" rx="32" ry="8" fill="#e0b860" />
          <path d="M-20 26 Q-18 6 0 6 Q18 6 20 26Z" fill="#edca7a" />
          <rect x="-20" y="20" width="40" height="5" fill="#8a5a2b" />
        </g>
      );
    case 'gauge':
      return (
        <g transform="translate(350 40)">
          <rect x="0" y="0" width="26" height="190" fill="#f4ecd6" stroke="#5b3f26" strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <path key={i} d={`M0 ${14 + i * 20} H${i % 2 ? 12 : 20}`} stroke="#b3261e" strokeWidth="2.5" />
          ))}
          <rect x="-4" y="128" width="34" height="62" fill="#9a7b52" opacity="0.55" />
          <path d="M-4 128 H30" stroke="#fff" strokeWidth="3" />
        </g>
      );
    case 'rain':
      return (
        <g stroke="#e8f2fa" strokeWidth="2" opacity="0.7" strokeLinecap="round">
          {Array.from({ length: 22 }).map((_, i) => (
            <path key={i} d={`M${14 + i * 18} ${10 + ((i * 37) % 90)} l-6 16`} />
          ))}
        </g>
      );
    case 'umbrella':
      return (
        <g transform="translate(252 138)">
          <path d="M-52 24 Q-52 -22 0 -22 Q52 -22 52 24 Q36 12 26 24 Q13 12 0 24 Q-13 12 -26 24 Q-36 12 -52 24Z" fill="#e0607e" />
          <path d="M0 24 V72" stroke="#3a251a" strokeWidth="4" strokeLinecap="round" />
          <path d="M0 -22 V-30" stroke="#3a251a" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
  }
}

// Los avatares fijan width/height por atributos; con CSS los hacemos fluidos dentro del panel.
function Face({ who }: { who: CharId }): ReactNode {
  return (
    <span className="block [&>svg]:h-auto [&>svg]:w-full">
      {who === 'lia' && <LiaAvatar />}
      {who === 'ponchi' && <PonchiAvatar size={84} />}
      {who === 'ramiro' && <PersonAvatar kind="ramiro" />}
      {who === 'sara' && <PersonAvatar kind="sara" />}
    </span>
  );
}

export function ComicPanelView({ panel }: { panel: ComicPanel }) {
  return (
    <figure className="comic-panel m-0">
      {panel.caption && <figcaption className="comic-caption">{panel.caption}</figcaption>}
      <div className="comic-stage">
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="comic-svg" aria-hidden="true">
          <SceneBg scene={panel.scene} />
          {panel.props?.map((p) => <Prop key={p} id={p} />)}
        </svg>
        {panel.chars?.map((c, i) => (
          <div key={i} className="comic-char" style={{ left: `${c.x}%`, transform: c.flip ? 'scaleX(-1)' : undefined }}>
            <Face who={c.who} />
          </div>
        ))}
        {panel.board && (
          <div className="comic-board" style={{ left: panel.chars ? '38%' : '6%' }}>
            <div className="comic-board-title">{panel.board.title}</div>
            <div className="comic-board-cols" style={{ gridTemplateColumns: `repeat(${panel.board.cols.length}, minmax(0,1fr))` }}>
              {panel.board.cols.map((col) => (
                <div key={col.head}>
                  <div className="comic-board-head">{col.head}</div>
                  <ul>
                    {col.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
        {panel.bubbles?.map((b, i) => (
          <div key={i} className={`comic-bubble ${b.think ? 'think' : ''}`} style={{ left: `${b.x}%`, top: `${b.y}%` }}>
            {b.text}
          </div>
        ))}
      </div>
    </figure>
  );
}
