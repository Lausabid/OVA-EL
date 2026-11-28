// Terreno y vegetación por teselas (tiles) que se cargan y descargan según la posición.
import * as THREE from 'three';
import { fbm, hash2, mulberry32, smoothstep } from '../core/math';
import { mergeAll, paint, terrainMat, vertexMat, xform } from './assets';
import type { QualityCfg } from './quality';
import { river } from './river';

export const TILE = 64;

export interface Circle {
  x: number;
  z: number;
  r: number;
}

export interface Tile {
  key: string;
  tx: number;
  tz: number;
  group: THREE.Group;
  colliders: Circle[];
  dispose: () => void;
}

/* ------------------------ Geometrías compartidas ------------------------ */

interface VegGeos {
  palm: THREE.BufferGeometry;
  tree: THREE.BufferGeometry;
  blossom: THREE.BufferGeometry;
  bush: THREE.BufferGeometry;
  shrubFlower: THREE.BufferGeometry;
  heliconia: THREE.BufferGeometry;
  fern: THREE.BufferGeometry;
  flowerY: THREE.BufferGeometry;
  flowerP: THREE.BufferGeometry;
  flowerV: THREE.BufferGeometry;
  flowerW: THREE.BufferGeometry;
  flowerR: THREE.BufferGeometry;
  reed: THREE.BufferGeometry;
  rock: THREE.BufferGeometry;
  lily: THREE.BufferGeometry;
}

/** Racimo de flores pequeñas (tallo + corola + centro) */
function flowerPatch(petal: number, center: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const spots: [number, number, number][] = [
    [0, 0, 0.5],
    [0.32, 0.18, 0.4],
    [-0.28, 0.22, 0.45],
    [0.12, -0.34, 0.36],
    [-0.2, -0.2, 0.32],
  ];
  spots.forEach(([x, z, h], i) => {
    parts.push(paint(xform(new THREE.CylinderGeometry(0.012, 0.016, h, 4), [x, h / 2, z]), 0x4fae3c));
    parts.push(paint(xform(new THREE.IcosahedronGeometry(0.11 + (i % 2) * 0.02, 0), [x, h + 0.04, z], [0, 0, 0], [1, 0.55, 1]), petal));
    parts.push(paint(xform(new THREE.IcosahedronGeometry(0.045, 0), [x, h + 0.09, z]), center));
  });
  parts.push(paint(xform(new THREE.ConeGeometry(0.2, 0.22, 5), [0, 0.1, 0]), 0x62c24a));
  return mergeAll(parts);
}

let VEG: VegGeos | null = null;

function buildVeg(): VegGeos {
  // Palma (coco / palma de vino)
  const pg: THREE.BufferGeometry[] = [];
  const segs = 5;
  let ox = 0;
  for (let i = 0; i < segs; i++) {
    const r0 = 0.24 - i * 0.025;
    const g = new THREE.CylinderGeometry(r0 - 0.02, r0, 1.4, 6);
    xform(g, [ox, 0.7 + i * 1.4, 0], [0, 0, 0.05]);
    pg.push(paint(g, i % 2 ? 0xa88a62 : 0xbfa078));
    ox += 0.09;
  }
  const topY = segs * 1.4;
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const fr = new THREE.ConeGeometry(0.42, 3.4, 4);
    fr.translate(0, 1.7, 0);
    // eje +Y -> hacia afuera y abajo
    xform(fr, [0, 0, 0], [0, 0, -Math.PI / 2 + 0.55]);
    xform(fr, [0, 0, 0], [0, a, 0], [1, 0.35, 1]);
    xform(fr, [ox, topY, 0]);
    pg.push(paint(fr, k % 2 ? 0x3fb04a : 0x56c85a));
  }
  for (let k = 0; k < 3; k++) {
    const c = new THREE.IcosahedronGeometry(0.2, 0);
    pg.push(paint(xform(c, [ox + Math.cos(k * 2.1) * 0.3, topY - 0.25, Math.sin(k * 2.1) * 0.3]), 0x6b4a2a));
  }
  const palm = mergeAll(pg);

  // Árbol de copa ancha (verdes frescos y luminosos)
  const tg: THREE.BufferGeometry[] = [];
  tg.push(paint(xform(new THREE.CylinderGeometry(0.35, 0.6, 4.2, 6), [0, 2.1, 0]), 0x8a6a48));
  tg.push(paint(xform(new THREE.CylinderGeometry(0.12, 0.2, 2, 5), [0.9, 4.2, 0], [0, 0, -0.9]), 0x8a6a48));
  tg.push(paint(xform(new THREE.CylinderGeometry(0.12, 0.2, 2, 5), [-0.8, 4.3, 0.4], [0.3, 0, 0.9]), 0x8a6a48));
  tg.push(paint(xform(new THREE.IcosahedronGeometry(2.6, 1), [0, 5.6, 0], [0, 0, 0], [1.25, 0.8, 1.25]), 0x58c25a));
  tg.push(paint(xform(new THREE.IcosahedronGeometry(1.9, 1), [1.8, 5, 0.5]), 0x74d26a));
  tg.push(paint(xform(new THREE.IcosahedronGeometry(1.8, 1), [-1.7, 5.2, -0.6]), 0x46b058));
  const tree = mergeAll(tg);

  // Árbol florecido (copa rosada y amarilla, más bajo)
  const fg: THREE.BufferGeometry[] = [];
  fg.push(paint(xform(new THREE.CylinderGeometry(0.2, 0.34, 3.0, 6), [0, 1.5, 0]), 0x7a5a3c));
  fg.push(paint(xform(new THREE.IcosahedronGeometry(1.9, 1), [0, 3.7, 0], [0, 0, 0], [1.2, 0.85, 1.2]), 0xff8fb8));
  fg.push(paint(xform(new THREE.IcosahedronGeometry(1.3, 1), [1.4, 3.3, 0.4]), 0xffb0cc));
  fg.push(paint(xform(new THREE.IcosahedronGeometry(1.2, 1), [-1.3, 3.5, -0.5]), 0xffd24d));
  fg.push(paint(xform(new THREE.IcosahedronGeometry(0.7, 0), [0.2, 4.7, 0.2]), 0xfff0a0));
  const blossom = mergeAll(fg);

  // Arbusto redondo con bayas
  const bg: THREE.BufferGeometry[] = [];
  bg.push(paint(xform(new THREE.IcosahedronGeometry(0.8, 1), [0, 0.5, 0], [0, 0, 0], [1.2, 0.8, 1.2]), 0x6fd45a));
  bg.push(paint(xform(new THREE.IcosahedronGeometry(0.55, 0), [0.6, 0.35, 0.2]), 0x8be86a));
  bg.push(paint(xform(new THREE.IcosahedronGeometry(0.4, 0), [-0.55, 0.3, -0.3]), 0x58c24a));
  for (let k = 0; k < 5; k++) bg.push(paint(xform(new THREE.IcosahedronGeometry(0.07, 0), [Math.cos(k * 1.7) * 0.7, 0.6 + (k % 3) * 0.12, Math.sin(k * 1.7) * 0.7]), 0xff5a6e));
  const bush = mergeAll(bg);

  // Arbusto florido (hibisco): follaje oscuro con flores grandes
  const sg: THREE.BufferGeometry[] = [];
  sg.push(paint(xform(new THREE.IcosahedronGeometry(0.75, 1), [0, 0.65, 0], [0, 0, 0], [1, 1.1, 1]), 0x3fa84c));
  sg.push(paint(xform(new THREE.IcosahedronGeometry(0.5, 0), [0.5, 0.45, 0.25]), 0x4fbf58));
  [0xff3f6c, 0xff8a3d, 0xff3f6c, 0xffd23f, 0xff8a3d, 0xff3f6c].forEach((c, k) => {
    const a2 = k * 1.05;
    sg.push(paint(xform(new THREE.IcosahedronGeometry(0.15, 0), [Math.cos(a2) * 0.62, 0.75 + (k % 3) * 0.22, Math.sin(a2) * 0.62], [0, 0, 0], [1, 0.6, 1]), c));
  });
  const shrubFlower = mergeAll(sg);

  // Heliconia: hojas anchas y brácteas rojas / naranja
  const hg: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 5; k++) {
    const a2 = (k / 5) * Math.PI * 2;
    const leaf = new THREE.ConeGeometry(0.2, 1.7 + (k % 2) * 0.4, 4);
    xform(leaf, [Math.cos(a2) * 0.18, 0.85, Math.sin(a2) * 0.18], [Math.sin(a2) * 0.28, 0, -Math.cos(a2) * 0.28], [1, 1, 0.35]);
    hg.push(paint(leaf, k % 2 ? 0x4fc25a : 0x6ad66a));
  }
  [0xff4d3a, 0xff7a2f, 0xffc233].forEach((c, k) => {
    hg.push(paint(xform(new THREE.ConeGeometry(0.1, 0.34, 4), [0.12 * (k - 1), 1.35 + k * 0.2, 0.05 * k], [0, k, 0.5 * (k - 1)], [1, 1, 0.6]), c));
  });
  const heliconia = mergeAll(hg);

  // Helecho bajo
  const eg: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 7; k++) {
    const a2 = (k / 7) * Math.PI * 2;
    const fr = new THREE.ConeGeometry(0.16, 1.1, 3);
    xform(fr, [0, 0.55, 0], [0, 0, -Math.PI / 2 + 0.45]);
    xform(fr, [0, 0, 0], [0, a2, 0], [1, 0.3, 1]);
    xform(fr, [0, 0.12, 0]);
    eg.push(paint(fr, k % 2 ? 0x7fdc62 : 0x5cc84e));
  }
  const fern = mergeAll(eg);

  const flowerY = flowerPatch(0xffd62e, 0xff9d1c);
  const flowerP = flowerPatch(0xff6fa8, 0xffe27a);
  const flowerV = flowerPatch(0xa070ff, 0xffffff);
  const flowerW = flowerPatch(0xffffff, 0xffc22e);
  const flowerR = flowerPatch(0xff5a3c, 0xffe066);

  const rg: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const c = new THREE.ConeGeometry(0.07, 1.4 + (k % 3) * 0.3, 3);
    rg.push(paint(xform(c, [Math.cos(a) * 0.25, 0.7, Math.sin(a) * 0.25], [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]), k % 2 ? 0x9ad65a : 0x78c250));
  }
  const reed = mergeAll(rg);

  const rock = mergeAll([paint(xform(new THREE.IcosahedronGeometry(0.8, 0), [0, 0.2, 0], [0.3, 0.6, 0], [1.3, 0.8, 1]), 0xb5b3a6)]);

  const lg: THREE.BufferGeometry[] = [];
  lg.push(paint(xform(new THREE.CylinderGeometry(1.2, 1.3, 0.08, 8), [0, 0.05, 0]), 0x6fcf5c));
  lg.push(paint(xform(new THREE.CylinderGeometry(0.7, 0.8, 0.08, 7), [1.1, 0.07, 0.6]), 0x5bc04e));
  lg.push(paint(xform(new THREE.ConeGeometry(0.12, 0.35, 5), [0.1, 0.25, 0.1]), 0xff9ac8));
  lg.push(paint(xform(new THREE.ConeGeometry(0.1, 0.3, 5), [1.0, 0.25, 0.6]), 0xffd1e6));
  const lily = mergeAll(lg);

  return { palm, tree, blossom, bush, shrubFlower, heliconia, fern, flowerY, flowerP, flowerV, flowerW, flowerR, reed, rock, lily };
}

export function getVeg() {
  if (!VEG) VEG = buildVeg();
  return VEG;
}

/* ---------------------------- Construcción ---------------------------- */

export interface Exclusion {
  x: number;
  z: number;
  r: number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Color();

export function buildTile(tx: number, tz: number, q: QualityCfg, excl: Exclusion[]): Tile {
  const group = new THREE.Group();
  const seg = q.seg;
  const x0 = tx * TILE;
  const z0 = tz * TILE;
  const step = TILE / seg;
  const n = seg + 1;
  const pos = new Float32Array(n * n * 3);
  const col = new Float32Array(n * n * 3);
  const idx: number[] = [];

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const wx = x0 + i * step;
      const wz = z0 + j * step;
      const nr = river.nearest(wx, wz);
      const h = river.heightFrom(wx, wz, nr);
      const k = (j * n + i) * 3;
      pos[k] = wx;
      pos[k + 1] = h;
      pos[k + 2] = wz;
      // color por altura y ruido (paleta viva y armónica)
      const nz = fbm(wx * 0.05, wz * 0.05);
      const n2 = fbm(wx * 0.13 + 5, wz * 0.13 - 3);
      if (h < 0.05) _c.setHex(0xa39266).lerp(_c.clone().setHex(0xc2ad78), nz);
      else if (h < 0.75) _c.setHex(0xf3e2ac).lerp(_c.clone().setHex(0x9bd864), smoothstep(0.3, 0.75, h));
      else if (h > 15) _c.setHex(0x86c460).lerp(_c.clone().setHex(0xb4b6a2), smoothstep(15, 22, h));
      else {
        _c.setHex(0x74cc52).lerp(_c.clone().setHex(0x58b349), nz * 1.4 - 0.2);
        _c.lerp(_c.clone().setHex(0xb2e070), smoothstep(0.52, 0.72, n2) * 0.6);
      }
      col[k] = _c.r;
      col[k + 1] = _c.g;
      col[k + 2] = _c.b;
    }
  }
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * n + i;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Vegetación instanciada
  const V = getVeg();
  const rnd = mulberry32(Math.floor(hash2(tx, tz) * 4294967295));
  const keys = Object.keys(V) as (keyof VegGeos)[];
  const buckets = Object.fromEntries(keys.map((k) => [k, [] as number[]])) as Record<keyof VegGeos, number[]>;
  const colliders: Circle[] = [];
  const flowerKinds = ['flowerY', 'flowerP', 'flowerV', 'flowerW', 'flowerR'] as const;
  const total = q.veg + Math.round(q.veg * 1.4); // candidatos extra para flores y arbustos bajos
  for (let c = 0; c < total; c++) {
    const wx = x0 + rnd() * TILE;
    const wz = z0 + rnd() * TILE;
    const nr = river.nearest(wx, wz);
    const e = nr.d - river.w[nr.i];
    const h = river.heightFrom(wx, wz, nr);
    const r = rnd();
    const sc = 0.8 + rnd() * 0.7;
    const rot = rnd() * Math.PI * 2;
    if (excl.some((x) => Math.hypot(wx - x.x, wz - x.z) < x.r)) continue;
    const extra = c >= q.veg; // fase de flores y plantas bajas
    if (e > 4.5) {
      type K = keyof VegGeos;
      let type: K;
      if (extra) {
        // flores y plantas bajas (sin colisión)
        type = r < 0.55 ? flowerKinds[Math.floor(rnd() * flowerKinds.length)] : r < 0.7 ? 'fern' : r < 0.82 ? 'bush' : r < 0.92 ? 'shrubFlower' : 'heliconia';
        buckets[type].push(wx, h - 0.03, wz, type.startsWith('flower') ? 1.1 + rnd() * 1.1 : sc, rot);
        continue;
      }
      // pocos árboles: más variedad de plantas
      if (r < 0.1) type = 'palm';
      else if (r < 0.18) type = 'tree';
      else if (r < 0.26) type = 'blossom';
      else if (r < 0.42) type = 'bush';
      else if (r < 0.54) type = 'shrubFlower';
      else if (r < 0.62) type = 'heliconia';
      else if (r < 0.74) type = 'fern';
      else type = flowerKinds[Math.floor(rnd() * flowerKinds.length)];
      if (h > 17 && (type === 'palm' || type === 'blossom')) type = 'tree';
      const isFlower = type.startsWith('flower');
      buckets[type].push(wx, h - 0.05, wz, isFlower ? 1.1 + rnd() * 1.1 : sc, rot);
      if (type === 'tree' || type === 'blossom') colliders.push({ x: wx, z: wz, r: type === 'tree' ? 0.6 * sc : 0.4 * sc });
      else if (type === 'palm') colliders.push({ x: wx, z: wz, r: 0.35 * sc });
    } else if (e > 0.6 && e <= 4.5) {
      if (extra) {
        if (r < 0.35) buckets[flowerKinds[Math.floor(rnd() * flowerKinds.length)]].push(wx, Math.max(h, 0) - 0.03, wz, 0.9 + rnd() * 0.7, rot);
        continue;
      }
      buckets.reed.push(wx, Math.max(h, 0) - 0.05, wz, 0.9 + rnd() * 0.8, rot);
      if (rnd() < 0.25) buckets.rock.push(wx + 1, Math.max(h, 0) - 0.15, wz - 1, 0.5 + rnd() * 0.8, rot);
    } else if (!extra && e < -1.5 && e > -8 && r < 0.5) {
      buckets.lily.push(wx, 0.0, wz, 0.7 + rnd() * 0.9, rot);
    }
  }

  const instanced: THREE.InstancedMesh[] = [];
  keys.forEach((k) => {
    const arr = buckets[k];
    const count = arr.length / 5;
    if (!count) return;
    const mesh = new THREE.InstancedMesh(V[k], vertexMat, count);
    for (let i = 0; i < count; i++) {
      const sc = arr[i * 5 + 3];
      _p.set(arr[i * 5], arr[i * 5 + 1], arr[i * 5 + 2]);
      _q.setFromEuler(_e.set(0, arr[i * 5 + 4], 0));
      _s.set(sc, sc * (k === 'palm' ? 1 + (i % 3) * 0.12 : 1), sc);
      mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
      const tint = 0.94 + ((i * 37) % 14) / 100;
      mesh.setColorAt(i, _c.setRGB(tint, tint, tint));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = q.shadows && (k === 'palm' || k === 'tree' || k === 'blossom');
    mesh.receiveShadow = false;
    group.add(mesh);
    instanced.push(mesh);
  });

  return {
    key: `${tx},${tz}`,
    tx,
    tz,
    group,
    colliders,
    dispose: () => {
      geo.dispose();
      instanced.forEach((m) => m.dispose());
    },
  };
}
