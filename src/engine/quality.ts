export interface QualityCfg {
  name: 'alto' | 'lite';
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
}

export const QUALITY: Record<'alto' | 'lite', QualityCfg> = {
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
  },
};
