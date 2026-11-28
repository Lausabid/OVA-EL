import { useId } from 'react';
import { offlineStore } from '../core/offline';
import { settingsStore } from '../core/state';
import { useStore } from '../core/store';
import type { QualityName } from '../engine/quality';

export function ConnectionBadge({ className = '' }: { className?: string }) {
  const online = useStore(offlineStore, (s) => s.online);
  const ready = useStore(offlineStore, (s) => s.ready);
  const local = useStore(offlineStore, (s) => s.local);
  const unsupported = useStore(offlineStore, (s) => s.unsupported);
  let ok = true;
  let text: string;
  if (local) text = 'Funciona sin internet';
  else if (ready && online) text = 'Guardado: funciona sin internet';
  else if (ready) text = 'Sin conexión · todo funciona igual';
  else if (unsupported) {
    ok = false;
    text = 'Este navegador no guarda la app para usarla sin internet';
  } else if (online) {
    ok = false;
    text = 'Guardando para usar sin internet…';
  } else {
    ok = false;
    text = 'Sin conexión · abre la app una vez con internet para guardarla';
  }
  return (
    <p className={`conn ${className}`} role="status">
      <span className="conn-dot" style={{ background: ok ? '#54d98a' : 'var(--gold)' }} aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}

const QUALITY_LABEL: Record<QualityName, { name: string; hint: string }> = {
  alto: { name: 'Alto', hint: 'Sombras y más detalle (computadores)' },
  lite: { name: 'Lite', hint: 'Más fluido en celulares' },
  basico: { name: 'Básico', hint: 'Máxima fluidez en equipos sencillos' },
};

export function QualityPicker({ compact = false }: { compact?: boolean }) {
  const quality = useStore(settingsStore, (s) => s.quality);
  const labelId = useId();
  return (
    <div>
      <div className="mb-1 text-xs font-extrabold uppercase tracking-wider opacity-80" id={labelId}>
        Gráficos
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="seg3">
        {(['alto', 'lite', 'basico'] as const).map((q) => (
          <button key={q} role="radio" aria-checked={quality === q} className="seg3-btn" data-on={quality === q} onClick={() => settingsStore.set({ quality: q })}>
            {QUALITY_LABEL[q].name}
          </button>
        ))}
      </div>
      {!compact && <p className="m-0 mt-1 text-xs opacity-80">{QUALITY_LABEL[quality].hint}. Si el celular va lento, elige «Básico».</p>}
    </div>
  );
}

