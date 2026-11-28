// Modelo del río: eje curvo, anchos, estaciones y altura del terreno.
import * as THREE from 'three';
import { clamp, fbm, smoothstep } from '../core/math';

export const STATION_U = [0.19, 0.33, 0.47, 0.61, 0.75, 0.89];
export const STATION_SIDES = [1, -1, 1, -1, 1, -1];
export const START_U = 0.035;
export const START_SIDE = 1;
export const RIVER_N = 720;

/** Geometría local de una casa flotante (coordenadas locales: x a lo largo del río, z hacia la orilla) */
export const DECK = { x0: -9, x1: 9, z0: 5.2, z1: 16, y: 0.62 };
export const SLOT = { x: 0, z: 3.9 };
export const PIER = { x0: -1.6, x1: 1.6, z0: 4.2, z1: 31, y: 0.95 };

export interface Place {
  i: number;
  ax: number;
  az: number;
  tx: number;
  tz: number;
  lx: number;
  lz: number;
  yaw: number;
  side: number;
  w: number;
  u: number;
  s: number;
}

export interface Nearest {
  i: number;
  d: number;
  lat: number; // desplazamiento lateral con signo (derecha positivo)
  s: number;
}

/** Escala del recorrido: casas ni muy lejos ni muy cerca (≈130 m entre una y otra) */
const ROUTE_SCALE = 0.66;

const CONTROL: [number, number][] = [
  [0, 70],
  [0, 0],
  [-12, -90],
  [70, -190],
  [95, -300],
  [20, -400],
  [-80, -500],
  [-65, -620],
  [40, -720],
  [140, -810],
  [165, -920],
  [105, -1020],
  [25, -1100],
];

export class RiverModel {
  N = RIVER_N;
  px = new Float32Array(RIVER_N);
  pz = new Float32Array(RIVER_N);
  tx = new Float32Array(RIVER_N);
  tz = new Float32Array(RIVER_N);
  rx = new Float32Array(RIVER_N);
  rz = new Float32Array(RIVER_N);
  s = new Float32Array(RIVER_N);
  w = new Float32Array(RIVER_N);
  length = 0;
  stations: Place[] = [];
  start!: Place;

  constructor() {
    const curve = new THREE.CatmullRomCurve3(CONTROL.map(([x, z]) => new THREE.Vector3(x * ROUTE_SCALE, 0, z * ROUTE_SCALE)), false, 'centripetal');
    const pts = curve.getSpacedPoints(RIVER_N - 1);
    for (let i = 0; i < RIVER_N; i++) {
      this.px[i] = pts[i].x;
      this.pz[i] = pts[i].z;
    }
    let acc = 0;
    for (let i = 0; i < RIVER_N; i++) {
      if (i > 0) acc += Math.hypot(this.px[i] - this.px[i - 1], this.pz[i] - this.pz[i - 1]);
      this.s[i] = acc;
      const a = Math.max(0, i - 1);
      const b = Math.min(RIVER_N - 1, i + 1);
      let dx = this.px[b] - this.px[a];
      let dz = this.pz[b] - this.pz[a];
      const m = Math.hypot(dx, dz) || 1;
      dx /= m;
      dz /= m;
      this.tx[i] = dx;
      this.tz[i] = dz;
      this.rx[i] = -dz;
      this.rz[i] = dx;
    }
    this.length = acc;
    const u2i = (u: number) => Math.round(u * (RIVER_N - 1));
    const centers = [START_U, ...STATION_U].map((u) => this.s[u2i(u)]);
    for (let i = 0; i < RIVER_N; i++) {
      let bump = 0;
      centers.forEach((c, k) => {
        const f = smoothstep(1, 0, Math.abs(this.s[i] - c) / 62);
        bump = Math.max(bump, f * (k === 0 ? 0.55 : 1));
      });
      this.w[i] = 14 + 9 * bump;
    }
    this.start = this.place(u2i(START_U), START_SIDE);
    this.stations = STATION_U.map((u, k) => this.place(u2i(u), STATION_SIDES[k]));
  }

  private place(i: number, side: number): Place {
    const lx = this.rx[i] * side;
    const lz = this.rz[i] * side;
    return {
      i,
      ax: this.px[i],
      az: this.pz[i],
      tx: this.tx[i],
      tz: this.tz[i],
      lx,
      lz,
      yaw: Math.atan2(lx, lz),
      side,
      w: this.w[i],
      u: i / (RIVER_N - 1),
      s: this.s[i],
    };
  }

  nearest(x: number, z: number): Nearest {
    let best = 1e12;
    let bi = 0;
    const { px, pz, N } = this;
    for (let i = 0; i < N; i++) {
      const dx = x - px[i];
      const dz = z - pz[i];
      const d = dx * dx + dz * dz;
      if (d < best) {
        best = d;
        bi = i;
      }
    }
    const dx = x - px[bi];
    const dz = z - pz[bi];
    return { i: bi, d: Math.sqrt(best), lat: dx * this.rx[bi] + dz * this.rz[bi], s: this.s[bi] };
  }

  /** Búsqueda local (rápida) alrededor de un índice previo */
  nearestNear(x: number, z: number, hint: number, range = 40): Nearest {
    let best = 1e12;
    let bi = hint;
    const a = Math.max(0, hint - range);
    const b = Math.min(this.N - 1, hint + range);
    for (let i = a; i <= b; i++) {
      const dx = x - this.px[i];
      const dz = z - this.pz[i];
      const d = dx * dx + dz * dz;
      if (d < best) {
        best = d;
        bi = i;
      }
    }
    const dx = x - this.px[bi];
    const dz = z - this.pz[bi];
    return { i: bi, d: Math.sqrt(best), lat: dx * this.rx[bi] + dz * this.rz[bi], s: this.s[bi] };
  }

  /** Altura del terreno (global y determinista) */
  heightAt(x: number, z: number): number {
    const n = this.nearest(x, z);
    return this.heightFrom(x, z, n);
  }

  heightFrom(x: number, z: number, n: Nearest): number {
    const e = n.d - this.w[n.i];
    const t = clamp((e + 3) / 7, 0, 1);
    const sm = t * t * (3 - 2 * t);
    let h = -2.4 + sm * 3.5;
    if (e > 4) {
      const far = clamp((e - 4) / 70, 0, 1);
      const nz = fbm(x * 0.018, z * 0.018);
      const hills = far * far * 22 * (0.35 + nz);
      const bumps = (fbm(x * 0.07 + 11, z * 0.07 - 7) - 0.4) * 1.8 * smoothstep(4, 18, e);
      h = 1.1 + hills + bumps;
    }
    if (e > 2.5) {
      // explanada plana alrededor del muelle inicial
      const dd = Math.hypot(x - this.start.ax, z - this.start.az);
      const flat = (1 - smoothstep(40, 75, dd)) * smoothstep(2.5, 6, e);
      h = h + (1.25 - h) * flat;
    }
    return h;
  }

  /** Posición en mundo a partir de coordenadas locales de una casa */
  toWorld(p: Place, lx: number, lz: number): { x: number; z: number } {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    return { x: p.ax + lx * c + lz * s, z: p.az - lx * s + lz * c };
  }

  toLocal(p: Place, wx: number, wz: number): { x: number; z: number } {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    const dx = wx - p.ax;
    const dz = wz - p.az;
    return { x: c * dx - s * dz, z: s * dx + c * dz };
  }

  /** Rumbo (ψ) con el que se avanza en el sentido del río en el índice i */
  headingAt(i: number) {
    return Math.atan2(this.tx[i], this.tz[i]);
  }

  /** Posición de aparición en tierra (comienzo) */
  spawnPoint() {
    return this.toWorld(this.start, -14, this.start.w + 16);
  }
}

export const river = new RiverModel();
