import { useMemo } from 'react';
import { STATIONS } from '../content/stations';
import { hudStore, nextStationIndex, progressStore } from '../core/state';
import { useStore } from '../core/store';
import { river } from '../engine/river';

export function RiverMap({ big = false }: { big?: boolean }) {
  const hud = useStore(hudStore, (s) => s);
  const done = useStore(progressStore, (s) => s.completedStations);
  const next = nextStationIndex({ ...progressStore.get(), completedStations: done });

  const geo = useMemo(() => {
    let minX = 1e9;
    let maxX = -1e9;
    let minZ = 1e9;
    let maxZ = -1e9;
    const pts: [number, number][] = [];
    for (let i = 0; i < river.N; i += 6) {
      const x = river.px[i];
      const z = river.pz[i];
      pts.push([x, z]);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    const pad = 90;
    return {
      d: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' '),
      vb: `${minX - pad} ${minZ - pad} ${maxX - minX + pad * 2} ${maxZ - minZ + pad * 2}`,
      w: maxX - minX + pad * 2,
    };
  }, []);

  const sw = big ? 26 : 34;
  const r = big ? 24 : 30;
  const doneUpTo = river.stations[Math.max(0, Math.min(5, next - 1))]?.i ?? 0;
  const progressPts = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i <= doneUpTo; i += 6) out.push(`${i ? 'L' : 'M'}${river.px[i].toFixed(1)} ${river.pz[i].toFixed(1)}`);
    return out.join(' ');
  }, [doneUpTo]);

  return (
    <svg viewBox={geo.vb} className="h-full w-full" role="img" aria-label="Mapa del río Sinú con las seis estaciones">
      <rect x="-5000" y="-5000" width="10000" height="10000" fill="#2f6a35" opacity="0.9" />
      <path d={geo.d} stroke="#8da266" strokeWidth={sw + 8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={geo.d} stroke="#2c8f86" strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {next > 0 && <path d={progressPts} stroke="#7ff0ff" strokeWidth={sw * 0.35} fill="none" strokeLinecap="round" strokeDasharray="14 14" />}
      <g>
        <circle cx={river.start.ax} cy={river.start.az} r={r * 0.7} fill="#fff" stroke="#2b2118" strokeWidth="4" />
        {big && (
          <text x={river.start.ax + r} y={river.start.az + 6} fontSize="30" fontWeight="800" fill="#fff" stroke="#000" strokeWidth="0.6">
            Muelle
          </text>
        )}
      </g>
      {river.stations.map((p, i) => {
        const isDone = done.includes(i);
        const isNext = i === next;
        const fill = isDone ? '#2e8b57' : isNext ? '#f2b632' : '#8a8a8a';
        return (
          <g key={i}>
            <circle cx={p.ax} cy={p.az} r={r} fill={fill} stroke="#fff" strokeWidth="5" className={isNext ? 'pulse' : ''} />
            <text x={p.ax} y={p.az + r * 0.38} textAnchor="middle" fontSize={r * 1.1} fontWeight="900" fill={isNext ? '#2b2118' : '#fff'}>
              {isDone ? '✓' : i + 1}
            </text>
            {big && (
              <text x={p.ax + (p.side > 0 ? r + 8 : -r - 8)} y={p.az + 8} textAnchor={p.side > 0 ? 'start' : 'end'} fontSize="26" fontWeight="800" fill="#fff" stroke="#000" strokeWidth="0.5">
                {STATIONS[i].name}
              </text>
            )}
          </g>
        );
      })}
      <g transform={`translate(${hud.px} ${hud.pz}) rotate(${(180 - (hud.heading * 180) / Math.PI).toFixed(1)})`}>
        <path d={`M0 ${-r * 1.1} L${r * 0.8} ${r * 0.8} L0 ${r * 0.35} L${-r * 0.8} ${r * 0.8}Z`} fill="#e0607e" stroke="#fff" strokeWidth="5" />
      </g>
    </svg>
  );
}

export function MapOverlay() {
  const done = useStore(progressStore, (s) => s.completedStations);
  const next = nextStationIndex({ ...progressStore.get(), completedStations: done });
  const distance = useStore(hudStore, (s) => s.distance);
  const mode = useStore(hudStore, (s) => s.mode);
  const hud = { distance, mode };
  return (
    <div className="grid gap-3 md:grid-cols-[1fr_320px]">
      <div className="overflow-hidden rounded-xl border-2" style={{ borderColor: 'var(--line)', height: 'min(62vh, 560px)' }}>
        <RiverMap big />
      </div>
      <div className="grid content-start gap-2">
        <p className="m-0 text-sm opacity-80">
          El río avanza de abajo hacia arriba. La flecha rosada eres tú. Las estaciones se desbloquean en orden.
        </p>
        {STATIONS.map((s, i) => (
          <div key={s.id} className="card flex items-center gap-2" style={{ borderColor: done.includes(i) ? 'var(--ok)' : i === next ? 'var(--gold)' : 'var(--line)', opacity: i > next ? 0.65 : 1 }}>
            <span className="chip shrink-0">{done.includes(i) ? '✓' : i > next ? '🔒' : i + 1}</span>
            <span className="text-sm font-bold">{s.name}</span>
          </div>
        ))}
        {hud.distance !== null && next < STATIONS.length && hud.mode === 'boat' && (
          <div className="card text-sm">
            Distancia por el río hasta la estación {next + 1}: <b>{hud.distance} m</b>
          </div>
        )}
      </div>
    </div>
  );
}
