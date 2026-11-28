// Casas flotantes (una por estación) con interiores diferenciados, y el muelle inicial en tierra firme.
import * as THREE from 'three';
import { glowMat, mat, plankTexture, signTexture, thatchTexture, vueltiaoTexture } from './assets';
import { DECK, PIER, SLOT } from './river';
import type { Place } from './river';
import type { ModuleDef, StationDef } from '../core/types';

export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface Spot {
  moduleId: string;
  name: string;
  lx: number;
  lz: number;
  root: THREE.Group;
  icon: THREE.Object3D;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
}

export interface SpotState {
  done: boolean;
  active: boolean;
}

export interface StationScene {
  index: number;
  place: Place;
  group: THREE.Group;
  colliders: Box[];
  spots: Spot[];
  roof: THREE.Group;
  inside: Box;
  beacon: THREE.Mesh;
  update: (t: number, st: { spots: SpotState[]; target: boolean }) => void;
  setRoofVisible: (v: boolean) => void;
  dispose: () => void;
}

const FY = DECK.y + 0.012;
const WALL_H = 2.8;
const HOUSE = { x0: -6, x1: 6, z0: 7.6, z1: 15.4 };

interface Ctx {
  group: THREE.Group;
  colliders: Box[];
  mats: { dispose: () => void }[];
  box: (w: number, h: number, d: number, color: number, x: number, z: number, o?: { y?: number; collide?: boolean; rotY?: number; parent?: THREE.Object3D }) => THREE.Mesh;
  cyl: (rt: number, rb: number, h: number, color: number, x: number, z: number, o?: { y?: number; collide?: boolean; seg?: number; parent?: THREE.Object3D }) => THREE.Mesh;
  sph: (r: number, color: number, x: number, y: number, z: number, parent?: THREE.Object3D) => THREE.Mesh;
}

function makeCtx(group: THREE.Group, colliders: Box[], mats: { dispose: () => void }[]): Ctx {
  const ctx: Ctx = {
    group,
    colliders,
    mats,
    box: (w, h, d, color, x, z, o = {}) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
      const y = o.y ?? FY;
      m.position.set(x, y + h / 2, z);
      if (o.rotY) m.rotation.y = o.rotY;
      m.castShadow = true;
      m.receiveShadow = true;
      (o.parent ?? group).add(m);
      if (o.collide) colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
      return m;
    },
    cyl: (rt, rb, h, color, x, z, o = {}) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 10), mat(color));
      const y = o.y ?? FY;
      m.position.set(x, y + h / 2, z);
      m.castShadow = true;
      (o.parent ?? group).add(m);
      if (o.collide) colliders.push({ x0: x - rb, x1: x + rb, z0: z - rb, z1: z + rb });
      return m;
    },
    sph: (r, color, x, y, z, parent) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(color));
      m.position.set(x, y, z);
      m.castShadow = true;
      (parent ?? group).add(m);
      return m;
    },
  };
  return ctx;
}

interface Opening {
  c: number;
  w: number;
  y0: number;
  y1: number;
}

function wall(ctx: Ctx, axis: 'x' | 'z', fixed: number, a0: number, a1: number, th: number, h: number, ops: Opening[], color: number, trim: number) {
  const base = DECK.y;
  const piece = (s0: number, s1: number, y0: number, y1: number, collide: boolean) => {
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
    const len = s1 - s0;
    const mid = (s0 + s1) / 2;
    const w = axis === 'x' ? len : th;
    const d = axis === 'x' ? th : len;
    const x = axis === 'x' ? mid : fixed;
    const z = axis === 'x' ? fixed : mid;
    ctx.box(w, y1 - y0, d, color, x, z, { y: base + y0, collide });
  };
  const sorted = ops.slice().sort((p, q) => p.c - q.c);
  let cur = a0;
  for (const o of sorted) {
    const l = o.c - o.w / 2;
    const r = o.c + o.w / 2;
    piece(cur, l, 0, h, true);
    piece(l, r, 0, o.y0, true);
    piece(l, r, o.y1, h, false);
    if (o.y0 > 0) {
      // marco y vidrio
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(o.w, o.y1 - o.y0),
        new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide }),
      );
      ctx.mats.push(glass.material as THREE.Material);
      glass.position.set(axis === 'x' ? o.c : fixed, base + (o.y0 + o.y1) / 2, axis === 'x' ? fixed : o.c);
      if (axis === 'z') glass.rotation.y = Math.PI / 2;
      ctx.group.add(glass);
      const t = 0.07;
      const fr = (w2: number, h2: number, dx: number, dy: number) => {
        const ww = axis === 'x' ? w2 : th + 0.06;
        const dd = axis === 'x' ? th + 0.06 : w2;
        ctx.box(ww, h2, dd, trim, axis === 'x' ? o.c + dx : fixed, axis === 'x' ? fixed : o.c + dx, { y: base + o.y0 + dy });
      };
      fr(o.w + t, t, 0, -t / 2);
      fr(o.w + t, t, 0, o.y1 - o.y0 - t / 2);
      fr(t, o.y1 - o.y0, -o.w / 2, 0);
      fr(t, o.y1 - o.y0, o.w / 2, 0);
      fr(t, o.y1 - o.y0, 0, 0);
    } else {
      // marco de puerta
      const t = 0.12;
      const fr = (w2: number, h2: number, dx: number, y: number) => {
        const ww = axis === 'x' ? w2 : th + 0.1;
        const dd = axis === 'x' ? th + 0.1 : w2;
        ctx.box(ww, h2, dd, trim, axis === 'x' ? o.c + dx : fixed, axis === 'x' ? fixed : o.c + dx, { y: base + y });
      };
      fr(t, o.y1, -o.w / 2 - t / 2, 0);
      fr(t, o.y1, o.w / 2 + t / 2, 0);
      fr(o.w + t * 2, t, 0, o.y1);
    }
    cur = r;
  }
  piece(cur, a1, 0, h, true);
}

/* ---------------------------- Iconos de módulos ---------------------------- */

function buildIcon(kind: ModuleDef['icon'], color: number): THREE.Group {
  const g = new THREE.Group();
  const m = (geo: THREE.BufferGeometry, c: number) => {
    const me = new THREE.Mesh(geo, c === color ? glowMat(c, 0.9) : mat(c));
    me.castShadow = true;
    return me;
  };
  if (kind === 'book') {
    const l = m(new THREE.BoxGeometry(0.34, 0.04, 0.46), 0x8b2d30);
    l.position.x = -0.18;
    l.rotation.z = 0.25;
    const r = m(new THREE.BoxGeometry(0.34, 0.04, 0.46), 0x8b2d30);
    r.position.x = 0.18;
    r.rotation.z = -0.25;
    const pl = m(new THREE.BoxGeometry(0.31, 0.03, 0.42), 0xf6efd9);
    pl.position.set(-0.18, 0.03, 0);
    pl.rotation.z = 0.25;
    const pr = pl.clone();
    pr.position.x = 0.18;
    pr.rotation.z = -0.25;
    const glow = m(new THREE.SphereGeometry(0.07, 8, 8), color);
    glow.position.y = 0.3;
    g.add(l, r, pl, pr, glow);
  } else if (kind === 'lens') {
    const ring = m(new THREE.TorusGeometry(0.22, 0.035, 8, 20), 0xc9a24a);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), glowMat(color, 0.35));
    ring.add(glass);
    const handle = m(new THREE.CylinderGeometry(0.035, 0.04, 0.3, 8), 0x5d3a1c);
    handle.position.set(0.21, -0.25, 0);
    handle.rotation.z = 0.8;
    ring.position.y = 0.1;
    g.add(ring, handle);
  } else {
    const sc = m(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 10), 0xf1e6c4);
    sc.rotation.z = Math.PI / 2;
    const e1 = m(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 10), 0xc9a24a);
    e1.rotation.z = Math.PI / 2;
    e1.position.x = 0.26;
    const e2 = e1.clone();
    e2.position.x = -0.26;
    const rib = m(new THREE.TorusGeometry(0.105, 0.02, 6, 12), color);
    rib.rotation.y = Math.PI / 2;
    g.add(sc, e1, e2, rib);
  }
  return g;
}

/* ------------------------------ Mobiliario ------------------------------ */

function furnish(i: number, ctx: Ctx, def: StationDef) {
  const { box, cyl, sph } = ctx;
  const th = def.theme;
  const frame = (x: number, y: number, z: number, w: number, h: number, color: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    ctx.group.add(g);
    box(w + 0.12, h + 0.12, 0.05, 0x3b2d20, 0, 0, { y: -h / 2 - 0.06, parent: g });
    box(w, h, 0.06, color, 0, 0, { y: -h / 2, parent: g });
  };
  const hat = (x: number, y: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(Math.PI / 2 - 0.15, rotY, 0);
    ctx.group.add(g);
    const mm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.03, 14), mat(0xeadcb4));
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 12), mat(0xeadcb4));
    cr.position.y = 0.12;
    const bm = new THREE.MeshLambertMaterial({ map: vueltiaoTexture() });
    ctx.mats.push(bm);
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.21, 0.07, 14, 1, true), bm);
    bd.position.y = 0.05;
    g.add(mm, cr, bd);
  };
  const plant = (x: number, z: number, s = 1) => {
    cyl(0.2 * s, 0.15 * s, 0.35 * s, 0xb5623a, x, z);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 * s, 0), mat(0x3f9a45));
    m.position.set(x, FY + 0.55 * s, z);
    m.scale.y = 1.3;
    ctx.group.add(m);
  };

  switch (i) {
    case 0: {
      // Taller del Alba: banco de trabajo, estantes con frascos, red, hamaca y remos
      box(3.4, 0.95, 1.0, 0x8a5a2b, -3.6, 14.75, { collide: true });
      box(3.5, 0.08, 1.1, 0xb98a5a, -3.6, 14.75, { y: FY + 0.95 });
      cyl(0.08, 0.08, 0.22, 0x44c0b8, -4.6, 14.6, { y: FY + 1.03 });
      cyl(0.07, 0.07, 0.18, 0xffd45c, -3.9, 14.9, { y: FY + 1.03 });
      box(0.5, 0.04, 0.35, 0xf1e6c4, -2.8, 14.7, { y: FY + 1.03 });
      box(0.6, 1.9, 2.8, 0x6b4a2a, 5.5, 11.2, { collide: true });
      for (let s = 0; s < 4; s++) {
        box(0.62, 0.05, 2.7, 0x8a5a2b, 5.5, 11.2, { y: FY + 0.4 + s * 0.45 });
        for (let k = 0; k < 5; k++) cyl(0.09, 0.09, 0.26, [0xf2b632, 0x1fa6a0, 0xe0607e, 0x7bbf4a][(k + s) % 4], 5.3, 10.2 + k * 0.5, { y: FY + 0.45 + s * 0.45 });
      }
      const net = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 1.8, 14, 8),
        new THREE.MeshBasicMaterial({ color: 0xe8e2cc, wireframe: true, side: THREE.DoubleSide }),
      );
      ctx.mats.push(net.material as THREE.Material);
      net.position.set(2.4, DECK.y + 1.9, 15.25);
      ctx.group.add(net);
      cyl(0.05, 0.05, 2.2, 0x6b4a2a, -5.4, 9.0, { y: FY });
      cyl(0.05, 0.05, 2.2, 0x6b4a2a, -5.4, 11.4, { y: FY });
      const ham = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.8, 4, 8), mat(th.accent));
      ham.rotation.x = Math.PI / 2;
      ham.scale.set(1, 1, 0.35);
      ham.position.set(-5.4, FY + 0.9, 10.2);
      ctx.group.add(ham);
      for (let k = 0; k < 2; k++) {
        const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), mat(0xb98a5a));
        oar.position.set(-5.7, FY + 1.1, 12.2 + k * 0.2);
        oar.rotation.z = 0.12;
        ctx.group.add(oar);
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.03), mat(0x2c7a7b));
        bl.position.set(-5.7 + 0.13, FY + 0.2, 12.2 + k * 0.2);
        ctx.group.add(bl);
      }
      box(0.7, 0.55, 0.7, 0x9a7240, 4.6, 14.7, { collide: true });
      box(0.6, 0.45, 0.6, 0xb98a5a, 4.8, 14.7, { y: FY + 0.55 });
      plant(-5.4, 14.6);
      break;
    }
    case 1: {
      // Casa de la Tejedora: telares, canastos de fibra, espejos y sombreros
      for (const x of [-4.2, 4.2]) {
        box(0.12, 1.9, 0.12, 0x7a4a24, x - 0.9, 14.6, { collide: true });
        box(0.12, 1.9, 0.12, 0x7a4a24, x + 0.9, 14.6);
        box(2.0, 0.1, 0.12, 0x7a4a24, x, 14.6, { y: FY + 1.8 });
        box(2.0, 0.1, 0.12, 0x7a4a24, x, 14.6, { y: FY + 0.5 });
        for (let k = 0; k < 11; k++) box(0.025, 1.3, 0.03, k % 2 ? 0x16120f : 0xf1e7cf, x - 0.8 + k * 0.16, 14.62, { y: FY + 0.5 });
        box(1.3, 0.28, 0.04, k0(x), x, 14.62, { y: FY + 0.9 });
      }
      cyl(0.32, 0.26, 0.6, 0xc9a24a, 5.3, 9.0, { collide: true });
      cyl(0.3, 0.24, 0.5, 0xb5623a, 5.4, 9.8, { collide: true });
      for (let k = 0; k < 4; k++) cyl(0.1, 0.1, 0.3, [0xe0607e, 0xf2b632, 0x1fa6a0, 0xf1e7cf][k], -5.4, 9.0 + k * 0.45);
      box(1.4, 0.9, 1.0, 0xf1e7cf, -5.0, 11.8, { collide: true });
      for (let k = 0; k < 3; k++) {
        const mm = new THREE.Mesh(new THREE.CircleGeometry(0.5, 18), glowMat(0x9fd9ff, 0.35));
        mm.position.set(-5.88 + 0, DECK.y + 1.5, 12.8 + k * 0.0);
        mm.rotation.y = Math.PI / 2;
        mm.position.z = 9.2 + k * 1.3;
        ctx.group.add(mm);
        box(0.05, 1.15, 1.15, 0x7a2f4a, -5.93, 9.2 + k * 1.3, { y: DECK.y + 0.9 });
      }
      hat(2.8, DECK.y + 2.0, 15.3, 0);
      hat(0.0, DECK.y + 2.1, 15.3, 0);
      hat(-1.6, DECK.y + 1.9, 15.3, 0);
      const rock = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 14, Math.PI), mat(0x7a4a24));
      rock.rotation.x = Math.PI / 2;
      rock.position.set(5.2, FY + 0.1, 13.2);
      ctx.group.add(rock);
      box(0.8, 0.5, 0.8, 0xe0607e, 5.2, 13.2, { collide: true });
      plant(5.4, 14.7, 1.1);
      break;
    }
    case 2: {
      // Casa del Cronista: columnas con marcas de crecientes, fotografías, reloj y archivo
      [-5, 5].forEach((x, k) => {
        cyl(0.2, 0.2, WALL_H, 0x7a6a52, x, 14.4, { collide: true });
        [0.5, 1.1, 1.7].forEach((y, j) => cyl(0.215, 0.215, 0.07, [0x4aa3df, 0xf2b632, 0xe0607e][(j + k) % 3], x, 14.4, { y: FY + y }));
      });
      for (let k = 0; k < 6; k++) frame(-3.2 + k * 1.3, DECK.y + 1.7 + (k % 2) * 0.25, 15.28, 0.8, 0.6, [0x9bb8c9, 0xc9b88c, 0x8aa38a][k % 3], 0);
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 20), mat(0xf6efd9));
      clock.rotation.x = Math.PI / 2;
      clock.position.set(0, DECK.y + 2.35, 15.3);
      ctx.group.add(clock);
      box(0.04, 0.34, 0.03, 0x222222, 0, 15.22, { y: DECK.y + 2.35 });
      box(0.28, 0.04, 0.03, 0x222222, 0.1, 15.22, { y: DECK.y + 2.35 });
      box(2.2, 0.85, 0.9, 0x6b5a45, -5.0, 10.6, { collide: true });
      box(2.3, 0.07, 1.0, 0xb9a98c, -5.0, 10.6, { y: FY + 0.85 });
      for (let k = 0; k < 5; k++) box(0.4, 0.02, 0.3, 0xf6efd9, -5.3 + k * 0.28, 10.6 + (k % 2) * 0.1, { y: FY + 0.92 });
      box(1.0, 1.7, 0.7, 0x58687a, 5.2, 9.2, { collide: true });
      for (let k = 0; k < 4; k++) box(0.9, 0.02, 0.05, 0xd5dde4, 5.2, 8.84, { y: FY + 0.35 + k * 0.38 });
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 11, 4), mat(0xe8dcc0));
      line.rotation.z = Math.PI / 2;
      line.position.set(0, DECK.y + 2.45, 9.2);
      ctx.group.add(line);
      for (let k = 0; k < 8; k++) box(0.35, 0.28, 0.02, [0xf6efd9, 0xf2b632, 0x9fd9ff][k % 3], -4.5 + k * 1.3, 9.2, { y: DECK.y + 2.1 });
      plant(5.4, 13.4);
      break;
    }
    case 3: {
      // Casa de los Dichos: estantes con libros, sillón de lectura, globo y escalera
      for (const side of [-1, 1]) {
        box(0.5, 2.3, 4.4, 0x5d3a1c, side * 5.6, 11.4, { collide: true });
        for (let s = 0; s < 5; s++) {
          box(0.52, 0.05, 4.3, 0x7a4a24, side * 5.6, 11.4, { y: FY + 0.3 + s * 0.45 });
          let z = 9.35;
          let n = 0;
          while (z < 13.4) {
            const w = 0.07 + ((n * 7) % 4) * 0.025;
            box(0.26, 0.28 + ((n * 5) % 4) * 0.05, w, [0xc4423a, 0x2f6fb5, 0xf2b632, 0x3f8f4a, 0x7a4fb0][(n + s) % 5], side * 5.38, z + w / 2, { y: FY + 0.35 + s * 0.45 });
            z += w + 0.012;
            n++;
          }
        }
      }
      box(3.6, 2.2, 0.5, 0x5d3a1c, 0, 15.1, { collide: true });
      for (let s = 0; s < 5; s++) {
        box(3.5, 0.05, 0.5, 0x7a4a24, 0, 15.1, { y: FY + 0.3 + s * 0.42 });
        for (let k = 0; k < 14; k++) box(0.1, 0.3 + (k % 3) * 0.05, 0.28, [0xc4423a, 0x2f6fb5, 0xf2b632, 0x3f8f4a][(k + s) % 4], -1.6 + k * 0.24, 15.0, { y: FY + 0.33 + s * 0.42 });
      }
      box(1.0, 0.45, 1.0, 0xb5623a, 4.2, 9.2, { collide: true });
      box(1.0, 0.7, 0.2, 0xb5623a, 4.2, 9.65, { y: FY + 0.2 });
      cyl(0.04, 0.06, 0.6, 0x3b2d20, -4.0, 9.2, { collide: false });
      sph(0.38, 0x2f6fb5, -4.0, FY + 0.95, 9.2);
      const tl = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 5, 14), mat(0xc9a24a));
      tl.position.set(-4.0, FY + 0.95, 9.2);
      tl.rotation.set(0.4, 0, 0.3);
      ctx.group.add(tl);
      plant(-4.8, 14.4, 1.2);
      break;
    }
    case 4: {
      // Radio Río: consola, micrófonos, parlantes, discos y letrero ON AIR
      box(4.2, 0.9, 1.1, 0x3b3340, -3.2, 14.6, { collide: true });
      box(4.3, 0.07, 1.2, 0x8a64c8, -3.2, 14.6, { y: FY + 0.9 });
      box(2.0, 0.08, 0.7, 0x22222a, -3.4, 14.5, { y: FY + 0.97 });
      for (let k = 0; k < 10; k++) cyl(0.04, 0.04, 0.06, [0xf0a43a, 0xe0607e, 0x44c0b8][k % 3], -4.2 + k * 0.2, 14.45, { y: FY + 1.05 });
      for (const x of [-2.6, -1.6]) {
        cyl(0.02, 0.02, 0.6, 0x555555, x, 14.9, { y: FY + 0.98 });
        sph(0.07, 0x222222, x, FY + 1.65, 14.9);
      }
      for (const x of [-5.4, 5.4]) {
        box(0.6, 1.3, 0.6, 0x2b2530, x, 9.2, { collide: true });
        cyl(0.2, 0.2, 0.05, 0x888888, x, 9.2, { y: FY + 0.4 }).rotation.x = Math.PI / 2;
        sph(0.12, 0x444444, x, FY + 0.9, 9.52);
      }
      for (let k = 0; k < 5; k++) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 18), mat([0x111111, 0xa073d9, 0xf0a43a][k % 3]));
        d.rotation.x = Math.PI / 2;
        d.position.set(1.4 + k * 0.95, DECK.y + 1.8 + (k % 2) * 0.3, 15.3);
        ctx.group.add(d);
      }
      const onair = box(1.2, 0.4, 0.1, 0xff3030, 0, 7.9, { y: DECK.y + 2.2 });
      onair.material = glowMat(0xff3030, 1.1);
      box(2.6, 0.45, 1.0, 0xf0a43a, 4.2, 12.0, { collide: true });
      box(2.6, 0.6, 0.2, 0xf0a43a, 4.2, 12.5, { y: FY + 0.45 });
      plant(-5.4, 9.2);
      break;
    }
    default: {
      // El Mirador: telescopio, mesa de cartas, rosa de los vientos y campanillas
      const rose = new THREE.Mesh(new THREE.CircleGeometry(1.8, 20), mat(0xf6efd9));
      rose.rotation.x = -Math.PI / 2;
      rose.position.set(0, FY + 0.005, 10.4);
      ctx.group.add(rose);
      for (let k = 0; k < 4; k++) {
        const st = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.8, 4), mat(k % 2 ? 0xd2a23b : 0xc4572f));
        st.rotation.x = -Math.PI / 2;
        st.rotation.z = (k * Math.PI) / 2;
        st.position.set(0, FY + 0.012, 10.4);
        st.scale.set(1, 1, 0.02);
        ctx.group.add(st);
      }
      const tp = new THREE.Group();
      tp.position.set(-4.6, FY, 14.2);
      ctx.group.add(tp);
      for (let k = 0; k < 3; k++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 5), mat(0x5d3a1c));
        const a = (k / 3) * Math.PI * 2;
        leg.position.set(Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3);
        leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
        tp.add(leg);
      }
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.5, 10), mat(0xd2a23b));
      tube.position.set(0, 1.35, 0);
      tube.rotation.set(0.9, 0.5, 0);
      tp.add(tube);
      ctx.colliders.push({ x0: -5.0, x1: -4.2, z0: 13.8, z1: 14.6 });
      box(2.2, 0.8, 1.2, 0x8a5a2b, 3.8, 14.4, { collide: true });
      box(2.1, 0.02, 1.0, 0xf6efd9, 3.8, 14.4, { y: FY + 0.82 });
      cyl(0.05, 0.05, 0.4, 0xc4572f, 3.2, 14.4, { y: FY + 0.84 });
      for (let k = 0; k < 6; k++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6 + k * 0.08, 6), mat(0xd2a23b));
        c.position.set(-1.2 + k * 0.5, DECK.y + 2.4 - (0.6 + k * 0.08) / 2, 8.4);
        ctx.group.add(c);
      }
      plant(5.4, 14.4, 1.3);
      plant(-5.4, 9.0, 1.1);
      break;
    }
  }
}

function k0(x: number) {
  return x < 0 ? 0xe0607e : 0x1fa6a0;
}

/* ------------------------------- Casa ------------------------------- */

export function buildStation(index: number, def: StationDef, place: Place): StationScene {
  const th = def.theme;
  const group = new THREE.Group();
  group.position.set(place.ax, 0, place.az);
  group.rotation.y = place.yaw;
  const colliders: Box[] = [];
  const mats: { dispose: () => void }[] = [];
  const ctx = makeCtx(group, colliders, mats);
  const { box, cyl } = ctx;

  // cubierta flotante
  const deckW = DECK.x1 - DECK.x0;
  const deckD = DECK.z1 - DECK.z0;
  const cx = (DECK.x0 + DECK.x1) / 2;
  const cz = (DECK.z0 + DECK.z1) / 2;
  box(deckW, 0.3, deckD, 0x5b3f26, cx, cz, { y: DECK.y - 0.3 });
  const deckTex = plankTexture('#a67c4e');
  deckTex.repeat.set(6, 3);
  const deckTop = new THREE.Mesh(new THREE.PlaneGeometry(deckW, deckD), new THREE.MeshLambertMaterial({ map: deckTex }));
  mats.push(deckTop.material as THREE.Material);
  deckTop.rotation.x = -Math.PI / 2;
  deckTop.position.set(cx, DECK.y + 0.003, cz);
  deckTop.receiveShadow = true;
  group.add(deckTop);
  // bidones flotadores
  const barrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.7, 10);
  const barrels = new THREE.InstancedMesh(barrelGeo, mat(0x2b6fb5), 14);
  const bm = new THREE.Matrix4();
  for (let k = 0; k < 14; k++) {
    const row = k % 2;
    bm.makeRotationZ(Math.PI / 2);
    bm.setPosition(DECK.x0 + 1.6 + Math.floor(k / 2) * 2.5, -0.05, DECK.z0 + 1.2 + row * (deckD - 2.4));
    barrels.setMatrixAt(k, bm);
  }
  barrels.castShadow = true;
  group.add(barrels);
  // barandilla
  const railMat = th.trim;
  for (let x = DECK.x0 + 0.3; x <= DECK.x1 - 0.3; x += 1.8) {
    if (Math.abs(x) < 2.9) continue;
    box(0.1, 1.0, 0.1, railMat, x, DECK.z0 + 0.1, {});
  }
  box(6.0, 0.08, 0.08, railMat, -6.0, DECK.z0 + 0.1, { y: FY + 0.95 });
  box(6.0, 0.08, 0.08, railMat, 6.0, DECK.z0 + 0.1, { y: FY + 0.95 });
  box(0.08, 0.08, deckD - 0.4, railMat, DECK.x0 + 0.1, cz, { y: FY + 0.95 });
  box(0.08, 0.08, deckD - 0.4, railMat, DECK.x1 - 0.1, cz, { y: FY + 0.95 });
  box(0.08, 0.08, 18, railMat, 0, DECK.z1 - 0.1, { y: FY + 0.95 });
  // colisión de barandilla (bordes de la cubierta)
  colliders.push({ x0: DECK.x0 - 0.3, x1: DECK.x0, z0: DECK.z0 - 0.3, z1: DECK.z1 + 0.3 });
  colliders.push({ x0: DECK.x1, x1: DECK.x1 + 0.3, z0: DECK.z0 - 0.3, z1: DECK.z1 + 0.3 });
  colliders.push({ x0: DECK.x0, x1: DECK.x1, z0: DECK.z1, z1: DECK.z1 + 0.3 });
  colliders.push({ x0: DECK.x0, x1: -2.9, z0: DECK.z0 - 0.3, z1: DECK.z0 });
  colliders.push({ x0: 2.9, x1: DECK.x1, z0: DECK.z0 - 0.3, z1: DECK.z0 });
  // bolardos y faroles
  for (const x of [-3.6, 3.6]) {
    cyl(0.14, 0.18, 0.5, 0x2a2a2a, x, DECK.z0 + 0.45);
    cyl(0.1, 0.1, 0.5, 0x2a2a2a, x, DECK.z0 + 0.45, { y: FY + 0.5, seg: 6 });
  }
  for (const x of [-8.5, 8.5]) {
    cyl(0.06, 0.06, 2.4, 0x3b2d20, x, DECK.z0 + 0.2);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), glowMat(th.glow, 1.0));
    l.position.set(x, FY + 2.5, DECK.z0 + 0.2);
    group.add(l);
  }
  // macetas exteriores y canoa decorativa
  for (const x of [-7.8, 7.8]) {
    cyl(0.28, 0.2, 0.5, 0xb5623a, x, DECK.z1 - 0.9);
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), mat(0x3f9a45));
    p.position.set(x, FY + 0.9, DECK.z1 - 0.9);
    p.scale.y = 1.4;
    group.add(p);
  }
  const canoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 2.2, 4, 8), mat(th.accent));
  canoe.rotation.z = Math.PI / 2;
  canoe.scale.set(1, 0.55, 0.9);
  canoe.position.set(7.4, FY + 0.2, DECK.z0 + 1.6);
  group.add(canoe);
  colliders.push({ x0: 6.2, x1: 8.6, z0: DECK.z0 + 1.1, z1: DECK.z0 + 2.2 });

  // paredes
  const H = HOUSE;
  wall(ctx, 'x', H.z0, H.x0, H.x1, 0.22, WALL_H, [{ c: 0, w: 2.2, y0: 0, y1: 2.25 }, { c: -3.8, w: 1.6, y0: 0.95, y1: 2.0 }, { c: 3.8, w: 1.6, y0: 0.95, y1: 2.0 }], th.wall, th.trim);
  wall(ctx, 'x', H.z1, H.x0, H.x1, 0.22, WALL_H, [{ c: -4.2, w: 1.4, y0: 1.2, y1: 2.1 }, { c: 4.2, w: 1.4, y0: 1.2, y1: 2.1 }], th.wall, th.trim);
  wall(ctx, 'z', H.x0, H.z0, H.z1, 0.22, WALL_H, [{ c: 11.5, w: 1.8, y0: 0.95, y1: 2.0 }], th.wall, th.trim);
  wall(ctx, 'z', H.x1, H.z0, H.z1, 0.22, WALL_H, [{ c: 11.5, w: 1.8, y0: 0.95, y1: 2.0 }], th.wall, th.trim);
  // zócalo exterior
  box(12.4, 0.35, 0.06, th.trim, 0, H.z0 - 0.14, {});
  // piso interior
  const floorHex = '#' + th.floor.toString(16).padStart(6, '0');
  const ft = plankTexture(floorHex);
  ft.repeat.set(4, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(H.x1 - H.x0 - 0.3, H.z1 - H.z0 - 0.3), new THREE.MeshLambertMaterial({ map: ft }));
  mats.push(floor.material as THREE.Material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, DECK.y + 0.01, (H.z0 + H.z1) / 2);
  floor.receiveShadow = true;
  group.add(floor);
  box(5.0, 0.012, 3.2, th.accent, 0, 11.2, { y: DECK.y + 0.012 });

  // techo (se oculta al entrar)
  const roof = new THREE.Group();
  group.add(roof);
  const roofCol = th.roof;
  let roofMat: THREE.Material;
  if (th.roofKind === 'thatch') {
    const t = thatchTexture('#' + roofCol.toString(16).padStart(6, '0'));
    t.repeat.set(5, 2);
    roofMat = new THREE.MeshLambertMaterial({ map: t });
    mats.push(roofMat);
  } else if (th.roofKind === 'tile') {
    const t = plankTexture('#' + roofCol.toString(16).padStart(6, '0'));
    t.repeat.set(8, 3);
    roofMat = new THREE.MeshLambertMaterial({ map: t });
    mats.push(roofMat);
  } else roofMat = mat(roofCol);
  const midZ = (H.z0 + H.z1) / 2;
  const rise = 1.7;
  const half = (H.z1 - H.z0) / 2 + 1.2;
  const slope = Math.atan2(rise, half);
  const slopeLen = Math.hypot(rise, half);
  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.16, slopeLen), roofMat);
    slab.position.set(0, DECK.y + WALL_H + rise / 2 + 0.05, midZ + side * (half / 2));
    slab.rotation.x = side * slope;
    slab.castShadow = true;
    roof.add(slab);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(13.7, 0.14, 0.3), mat(th.trim));
  ridge.position.set(0, DECK.y + WALL_H + rise + 0.12, midZ);
  roof.add(ridge);
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(-(H.z1 - H.z0) / 2, 0);
    sh.lineTo((H.z1 - H.z0) / 2, 0);
    sh.lineTo(0, rise - 0.1);
    const g = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat(th.wall));
    g.rotation.y = sx * Math.PI / 2;
    g.position.set(sx * 6.0, DECK.y + WALL_H, midZ);
    roof.add(g);
  }
  // vigas visibles dentro
  for (let x = -5; x <= 5; x += 2.5) box(0.14, 0.18, H.z1 - H.z0, 0x4a3320, x, midZ, { y: DECK.y + WALL_H - 0.18, parent: group });
  // porche: postes
  for (const x of [-5.6, 5.6]) cyl(0.09, 0.09, WALL_H, th.trim, x, H.z0 - 1.2);
  box(12.6, 0.14, 0.14, th.trim, 0, H.z0 - 1.2, { y: DECK.y + WALL_H - 0.05 });

  // letrero
  const st = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.9),
    new THREE.MeshBasicMaterial({ map: signTexture(`NIVEL ${index + 1}`, def.name, '#' + th.trim.toString(16).padStart(6, '0'), '#f6ecd2'), side: THREE.DoubleSide }),
  );
  mats.push(st.material as THREE.Material);
  st.position.set(0, DECK.y + 3.05, H.z0 - 1.1);
  group.add(st);
  for (const x of [-1.3, 1.3]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), mat(0xe8dcc0));
    r.position.set(x, DECK.y + 3.55, H.z0 - 1.1);
    group.add(r);
  }
  // exterior específico (antenas / faro)
  if (index === 4) {
    cyl(0.07, 0.1, 5.5, 0xcfd3d8, 6.5, 12.0, { y: DECK.y + 2.9 });
    for (let k = 0; k < 4; k++) box(1.2 - k * 0.2, 0.05, 0.05, 0xcfd3d8, 6.5, 12.0, { y: DECK.y + 4.5 + k * 0.9 });
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat(0xff3030, 1.5));
    tip.position.set(6.5, DECK.y + 8.5, 12.0);
    group.add(tip);
  }
  if (index === 5) {
    cyl(1.2, 1.5, 2.2, 0xf3efe6, 0, 11.4, { y: DECK.y + WALL_H + rise - 0.1, parent: roof });
    cyl(1.3, 1.3, 0.12, 0xc4572f, 0, 11.4, { y: DECK.y + WALL_H + rise + 2.0, parent: roof });
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 10), glowMat(0xffc46b, 1.6));
    lamp.position.set(0, DECK.y + WALL_H + rise + 2.65, 11.4);
    group.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.9, 10), mat(0xc4572f));
    cap.position.set(0, DECK.y + WALL_H + rise + 3.6, 11.4);
    group.add(cap);
  }

  furnish(index, ctx, def);

  // marcadores de módulos
  const spotPos: [number, number][] = [
    [-3.6, 12.2],
    [0.2, 12.9],
    [3.8, 12.1],
  ];
  const spots: Spot[] = def.modules.map((m, k) => {
    // una sola misión por casa: va en el centro
    const [lx, lz] = def.modules.length === 1 ? spotPos[1] : spotPos[k];
    const root = new THREE.Group();
    root.position.set(lx, DECK.y, lz);
    group.add(root);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.85, 10), mat(0x3b2d20));
    ped.position.y = 0.425;
    ped.castShadow = true;
    root.add(ped);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 10), mat(th.trim));
    top.position.y = 0.88;
    root.add(top);
    const icon = buildIcon(m.icon, th.glow);
    icon.position.y = 1.35;
    root.add(icon);
    const ringMat = new THREE.MeshBasicMaterial({ color: th.glow, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    root.add(ring);
    const beamMat = new THREE.MeshBasicMaterial({ color: th.glow, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.6, 12, 1, true), beamMat);
    beam.position.y = 1.5;
    root.add(beam);
    mats.push(ringMat, beamMat);
    colliders.push({ x0: lx - 0.5, x1: lx + 0.5, z0: lz - 0.5, z1: lz + 0.5 });
    return { moduleId: m.id, name: m.name, lx, lz, root, icon, ring, beam, ringMat, beamMat };
  });

  // baliza de navegación
  const beaconMat = new THREE.MeshBasicMaterial({ color: th.glow, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  mats.push(beaconMat);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 90, 14, 1, true), beaconMat);
  beacon.position.set(0, 45, 10.5);
  group.add(beacon);
  const dockRingMat = new THREE.MeshBasicMaterial({ color: th.glow, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  mats.push(dockRingMat);
  const dockRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.0, 40), dockRingMat);
  dockRing.rotation.x = -Math.PI / 2;
  dockRing.position.set(SLOT.x, 0.08, SLOT.z);
  beacon.add(dockRing);
  dockRing.position.set(SLOT.x, -45 + 0.08, SLOT.z - 10.5);

  const roofHidden = { v: false };
  return {
    index,
    place,
    group,
    colliders,
    spots,
    roof,
    inside: { x0: H.x0 + 0.1, x1: H.x1 - 0.1, z0: H.z0 - 0.4, z1: H.z1 - 0.1 },
    beacon,
    setRoofVisible: (v) => {
      if (roofHidden.v === !v) return;
      roofHidden.v = !v;
      roof.visible = v;
    },
    update: (t, s) => {
      beacon.visible = s.target;
      if (s.target) {
        beaconMat.opacity = 0.12 + Math.sin(t * 2.2) * 0.04;
        dockRingMat.opacity = 0.5 + Math.sin(t * 3) * 0.2;
        dockRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
      }
      spots.forEach((sp, k) => {
        const state = s.spots[k];
        sp.icon.rotation.y = t * 1.4 + k;
        sp.icon.position.y = 1.35 + Math.sin(t * 2 + k) * 0.06;
        const act = state.active && !state.done;
        sp.beam.visible = act;
        sp.ringMat.opacity = state.done ? 0.35 : act ? 0.65 + Math.sin(t * 4) * 0.25 : 0.2;
        sp.ringMat.color.setHex(state.done ? 0x62d67a : th.glow);
        sp.ring.scale.setScalar(act ? 1 + Math.sin(t * 4) * 0.08 : 1);
        sp.icon.visible = true;
        sp.icon.scale.setScalar(state.done ? 0.7 : 1);
      });
    },
    dispose: () => {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      mats.forEach((m) => m.dispose());
      group.removeFromParent();
    },
  };
}

/* --------------------------- Muelle inicial --------------------------- */

export interface StartDock {
  place: Place;
  group: THREE.Group;
  bollard: { lx: number; lz: number };
  dispose: () => void;
}

export function buildStartDock(place: Place): StartDock {
  const group = new THREE.Group();
  group.position.set(place.ax, 0, place.az);
  group.rotation.y = place.yaw;
  const colliders: Box[] = [];
  const mats: { dispose: () => void }[] = [];
  const ctx = makeCtx(group, colliders, mats);
  const { box, cyl } = ctx;
  const len = PIER.z1 - PIER.z0;
  const cz = (PIER.z0 + PIER.z1) / 2;
  const top = PIER.y;
  const tex = plankTexture('#a67c4e');
  tex.repeat.set(1, 8);
  const planks = new THREE.Mesh(new THREE.PlaneGeometry(PIER.x1 - PIER.x0, len), new THREE.MeshLambertMaterial({ map: tex }));
  mats.push(planks.material as THREE.Material);
  planks.rotation.x = -Math.PI / 2;
  planks.position.set(0, top + 0.004, cz);
  planks.receiveShadow = true;
  group.add(planks);
  box(PIER.x1 - PIER.x0, 0.22, len, 0x5b3f26, 0, cz, { y: top - 0.22 });
  for (let z = PIER.z0 + 0.4; z < PIER.z1; z += 3.2) {
    for (const x of [-1.5, 1.5]) {
      cyl(0.1, 0.1, 2.0 + 0.3, 0x3b2d20, x, z, { y: -1.4 });
      box(0.06, 0.06, 3.2, 0x7a4a24, x, z + 1.6, { y: top + 0.85 });
      if (z < PIER.z1 - 3) cyl(0.07, 0.07, 0.9, 0x5d3a1c, x, z, { y: top });
    }
  }
  // bolardo de amarre (extremo del muelle)
  const bl = { lx: 1.2, lz: PIER.z0 + 0.5 };
  cyl(0.15, 0.2, 0.55, 0x2a2a2a, bl.lx, bl.lz, { y: top });
  cyl(0.1, 0.1, 0.35, 0x2a2a2a, bl.lx, bl.lz, { y: top + 0.55, seg: 6 });
  // cartel
  cyl(0.06, 0.06, 2.0, 0x3b2d20, -2.4, PIER.z1 - 11, { y: top });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.82),
    new THREE.MeshBasicMaterial({ map: signTexture('MUELLE', 'Bienvenida, Lía', '#2c7a7b', '#f6ecd2'), side: THREE.DoubleSide }),
  );
  mats.push(sign.material as THREE.Material);
  sign.position.set(-2.4, top + 2.1, PIER.z1 - 11);
  sign.rotation.y = Math.PI / 2;
  group.add(sign);
  // caseta, canoa varada y bultos en tierra
  box(4.4, 2.5, 3.6, 0xe9d7a6, -9, 29, { y: 1.2, collide: false });
  const hr = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.15, 4.6), mat(0xb8893b));
  hr.position.set(-9, 3.9, 29);
  hr.rotation.z = 0.12;
  group.add(hr);
  box(0.9, 1.7, 0.1, 0x7a4a24, -9, 27.15, { y: 1.2 });
  const canoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 3.2, 4, 8), mat(0xc4423a));
  canoe.rotation.z = Math.PI / 2;
  canoe.rotation.y = 0.5;
  canoe.scale.set(1, 0.6, 1);
  canoe.position.set(7, 1.5, 27);
  canoe.castShadow = true;
  group.add(canoe);
  for (let k = 0; k < 4; k++) box(0.6, 0.5, 0.5, 0xa87a3c, 5 + (k % 2) * 0.7, 21.5 + k * 0.6, { y: 1.22 });
  mats.push();
  return {
    place,
    group,
    bollard: bl,
    dispose: () => {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      mats.forEach((m) => m.dispose());
      group.removeFromParent();
    },
  };
}
