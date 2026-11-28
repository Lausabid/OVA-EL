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
  bush: THREE.BufferGeometry;
  reed: THREE.BufferGeometry;
  rock: THREE.BufferGeometry;
  lily: THREE.BufferGeometry;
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
    pg.push(paint(g, i % 2 ? 0x8a7458 : 0x9c8664));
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
    pg.push(paint(fr, k % 2 ? 0x2f8f3a : 0x3fa648));
  }
  for (let k = 0; k < 3; k++) {
    const c = new THREE.IcosahedronGeometry(0.2, 0);
    pg.push(paint(xform(c, [ox + Math.cos(k * 2.1) * 0.3, topY - 0.25, Math.sin(k * 2.1) * 0.3]), 0x6b4a2a));
  }
  const palm = mergeAll(pg);

  // Árbol de copa ancha (campano / ceiba)
  const tg: THREE.BufferGeometry[] = [];
  tg.push(paint(xform(new THREE.CylinderGeometry(0.35, 0.6, 4.2, 6), [0, 2.1, 0]), 0x6b4f35));
  tg.push(paint(xform(new THREE.CylinderGeometry(0.12, 0.2, 2, 5), [0.9, 4.2, 0], [0, 0, -0.9]), 0x6b4f35));
  tg.push(paint(xform(new THREE.CylinderGeometry(0.12, 0.2, 2, 5), [-0.8, 4.3, 0.4], [0.3, 0, 0.9]), 0x6b4f35));
  tg.push(paint(xform(new THREE.IcosahedronGeometry(2.6, 1), [0, 5.6, 0], [0, 0, 0], [1.25, 0.8, 1.25]), 0x3c8a45));
  tg.push(paint(xform(new THREE.IcosahedronGeometry(1.9, 1), [1.8, 5, 0.5]), 0x4aa050));
  tg.push(paint(xform(new THREE.IcosahedronGeometry(1.8, 1), [-1.7, 5.2, -0.6]), 0x337a3d));
  const tree = mergeAll(tg);

  const bg: THREE.BufferGeometry[] = [];
  bg.push(paint(xform(new THREE.IcosahedronGeometry(0.8, 0), [0, 0.5, 0], [0, 0, 0], [1.2, 0.8, 1.2]), 0x4f9a42));
  bg.push(paint(xform(new THREE.IcosahedronGeometry(0.55, 0), [0.6, 0.35, 0.2]), 0x5fae4d));
  const bush = mergeAll(bg);

  const rg: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const c = new THREE.ConeGeometry(0.07, 1.4 + (k % 3) * 0.3, 3);
    rg.push(paint(xform(c, [Math.cos(a) * 0.25, 0.7, Math.sin(a) * 0.25], [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]), k % 2 ? 0x7aa84a : 0x5f9a3d));
  }
  const reed = mergeAll(rg);

  const rock = mergeAll([paint(xform(new THREE.IcosahedronGeometry(0.8, 0), [0, 0.2, 0], [0.3, 0.6, 0], [1.3, 0.8, 1]), 0x8b8a80)]);

  const lg: THREE.BufferGeometry[] = [];
  lg.push(paint(xform(new THREE.CylinderGeometry(1.2, 1.3, 0.08, 8), [0, 0.05, 0]), 0x58a04a));
  lg.push(paint(xform(new THREE.CylinderGeometry(0.7, 0.8, 0.08, 7), [1.1, 0.07, 0.6]), 0x4c9640));
  lg.push(paint(xform(new THREE.ConeGeometry(0.12, 0.35, 5), [0.1, 0.25, 0.1]), 0xb48be0));
  lg.push(paint(xform(new THREE.ConeGeometry(0.1, 0.3, 5), [1.0, 0.25, 0.6]), 0xc79af0));
  const lily = mergeAll(lg);

  return { palm, tree, bush, reed, rock, lily };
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
      // color por altura y ruido
      const nz = fbm(wx * 0.05, wz * 0.05);
      if (h < 0.05) _c.setHex(0x5b5030).lerp(_c.clone().setHex(0x7a6a44), nz);
      else if (h < 0.75) _c.setHex(0xc8b27c).lerp(_c.clone().setHex(0x8fa860), smoothstep(0.3, 0.75, h));
      else if (h > 15) _c.setHex(0x6f8a52).lerp(_c.clone().setHex(0x8a8a78), smoothstep(15, 22, h));
      else _c.setHex(0x5a9a45).lerp(_c.clone().setHex(0x3f7b3a), nz * 1.4 - 0.2);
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
  const buckets: Record<keyof VegGeos, number[]> = { palm: [], tree: [], bush: [], reed: [], rock: [], lily: [] };
  const colliders: Circle[] = [];
  for (let c = 0; c < q.veg; c++) {
    const wx = x0 + rnd() * TILE;
    const wz = z0 + rnd() * TILE;
    const nr = river.nearest(wx, wz);
    const e = nr.d - river.w[nr.i];
    const h = river.heightFrom(wx, wz, nr);
    const r = rnd();
    const sc = 0.8 + rnd() * 0.7;
    const rot = rnd() * Math.PI * 2;
    if (excl.some((x) => Math.hypot(wx - x.x, wz - x.z) < x.r)) continue;
    if (e > 4.5) {
      let type: 'palm' | 'tree' | 'bush';
      if (e < 18) type = r < 0.55 ? 'palm' : r < 0.78 ? 'bush' : 'tree';
      else type = r < 0.5 ? 'tree' : r < 0.78 ? 'palm' : 'bush';
      if (h > 17 && type === 'palm') type = 'tree';
      buckets[type].push(wx, h - 0.05, wz, sc, rot);
      if (type !== 'bush') colliders.push({ x: wx, z: wz, r: type === 'tree' ? 0.6 * sc : 0.35 * sc });
    } else if (e > 0.6 && e <= 4.5) {
      buckets.reed.push(wx, Math.max(h, 0) - 0.05, wz, 0.9 + rnd() * 0.8, rot);
      if (rnd() < 0.25) buckets.rock.push(wx + 1, Math.max(h, 0) - 0.15, wz - 1, 0.5 + rnd() * 0.8, rot);
    } else if (e < -1.5 && e > -8 && r < 0.5) {
      buckets.lily.push(wx, 0.0, wz, 0.7 + rnd() * 0.9, rot);
    }
  }

  const instanced: THREE.InstancedMesh[] = [];
  (Object.keys(buckets) as (keyof VegGeos)[]).forEach((k) => {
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
      const tint = 0.85 + ((i * 37) % 30) / 100;
      mesh.setColorAt(i, _c.setRGB(tint, tint, tint));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = q.shadows && (k === 'palm' || k === 'tree');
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
