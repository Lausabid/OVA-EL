export type QualityName = 'alto' | 'lite' | 'basico';

export interface QualityCfg {
  name: QualityName;
  tileRing: number; // anillos de tiles cargados alrededor del jugador
  seg: number; // segmentos por tile
  veg: number; // candidatos de vegetación por tile
  shadows: boolean;
  shadowSize: number;
  fauna: number;
  maxPixelRatio: number;
  waterAcross: number;
  fogNear: number;
  fogFar: number;
  antialias: boolean;
  /** tope de fotogramas por segundo (ahorra batería y calor en equipos sencillos) */
  maxFps: number;
  /** resolución mínima a la que puede bajar la escala adaptable */
  minPixelRatio: number;
  /** nubes en el cielo */
  clouds: number;
}

export const QUALITY: Record<QualityName, QualityCfg> = {
  alto: {
    name: 'alto',
    tileRing: 2,
    seg: 24,
    veg: 120,
    shadows: true,
    shadowSize: 2048,
    fauna: 10,
    maxPixelRatio: 2,
    waterAcross: 12,
    fogNear: 70,
    fogFar: 290,
    antialias: true,
    maxFps: 60,
    minPixelRatio: 0.7,
    clouds: 14,
  },
  lite: {
    name: 'lite',
    tileRing: 1,
    seg: 16,
    veg: 44,
    shadows: false,
    shadowSize: 1024,
    fauna: 4,
    maxPixelRatio: 1.25,
    waterAcross: 6,
    fogNear: 40,
    fogFar: 170,
    antialias: false,
    maxFps: 60,
    minPixelRatio: 0.6,
    clouds: 6,
  },
  // Equipos sencillos: pocas piezas, 30 fotogramas estables y resolución moderada
  basico: {
    name: 'basico',
    tileRing: 1,
    seg: 10,
    veg: 14,
    shadows: false,
    shadowSize: 512,
    fauna: 0,
    maxPixelRatio: 1,
    waterAcross: 3,
    fogNear: 28,
    fogFar: 120,
    antialias: false,
    maxFps: 30,
    minPixelRatio: 0.5,
    clouds: 3,
  },
};

/** Orden de degradación automática cuando el equipo no logra mantener la fluidez. */
export const QUALITY_ORDER: QualityName[] = ['alto', 'lite', 'basico'];

/** Elige la calidad inicial según lo que se sabe del dispositivo (memoria, núcleos, pantalla táctil). */
export function detectQuality(): QualityName {
  if (typeof window === 'undefined') return 'alto';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const mem = nav.deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  const saver = !!nav.connection?.saveData;
  if (!touch) return mem <= 2 || cores <= 2 ? 'lite' : 'alto';
  if (mem <= 3 || cores <= 4 || saver) return 'basico';
  return 'lite';
}
