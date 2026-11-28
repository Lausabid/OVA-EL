// Personaje juvenil procedural (Lía): rostro, cabello, ropa, libro y animaciones.
import * as THREE from 'three';
import { damp } from '../core/math';
import { mat } from './assets';

export type CharMode = 'stand' | 'sit';

export interface Character {
  group: THREE.Group;
  mode: CharMode;
  update: (dt: number, t: number, speed: number, steer: number) => void;
  cheer: () => void;
  setBook: (open: boolean) => void;
  dispose: () => void;
}

const SKIN = 0xc68863;
const SKIN_D = 0xb5775a;
const HAIR = 0x23150f;
const SHIRT = 0xf2b632;
const TRIM = 0x1fa6a0;
const SHORTS = 0x3b4a8f;
const SHOE = 0xf4f1ea;
const SOLE = 0xd9443a;
const BAG = 0x2f8f6b;

export function createCharacter(): Character {
  const geos: THREE.BufferGeometry[] = [];
  const g = <T extends THREE.BufferGeometry>(x: T): T => {
    geos.push(x);
    return x;
  };
  const mesh = (geo: THREE.BufferGeometry, color: number, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(g(geo), mat(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.76;
  root.add(hips);

  // pelvis y shorts
  const pelvis = mesh(new THREE.CapsuleGeometry(0.12, 0.08, 4, 8), SHORTS, hips, 0, 0.02, 0);
  pelvis.scale.set(1.15, 0.8, 0.85);

  // torso
  const torso = new THREE.Group();
  hips.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(0.125, 0.2, 4, 10), SHIRT, torso, 0, 0.23, 0);
  chest.scale.set(1.15, 1, 0.8);
  mesh(new THREE.TorusGeometry(0.075, 0.016, 5, 12), TRIM, torso, 0, 0.44, 0.0).rotation.x = Math.PI / 2;
  // franja turquesa
  const band = mesh(new THREE.CylinderGeometry(0.128, 0.132, 0.045, 10, 1, true), TRIM, torso, 0, 0.1, 0);
  band.scale.set(1.15, 1, 0.8);
  // correa y bolso cruzado
  const strap = mesh(new THREE.BoxGeometry(0.035, 0.52, 0.012), BAG, torso, 0.0, 0.23, 0.108);
  strap.rotation.z = 0.75;
  const bag = mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), BAG, torso, -0.17, 0.0, 0.03);
  bag.rotation.z = 0.15;
  mesh(new THREE.BoxGeometry(0.05, 0.03, 0.065), 0xf2b632, torso, -0.17, 0.03, 0.031).rotation.z = 0.15;
  // cuello
  mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.07, 8), SKIN, torso, 0, 0.48, 0);

  // cabeza
  const head = new THREE.Group();
  head.position.y = 0.6;
  hips.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.13, 16, 14), SKIN, head);
  skull.scale.set(1, 1.08, 1.02);
  const eyeL = mesh(new THREE.SphereGeometry(0.024, 8, 8), 0xffffff, head, -0.05, 0.015, 0.112);
  const eyeR = mesh(new THREE.SphereGeometry(0.024, 8, 8), 0xffffff, head, 0.05, 0.015, 0.112);
  eyeL.scale.z = eyeR.scale.z = 0.5;
  const pupL = mesh(new THREE.SphereGeometry(0.014, 8, 8), 0x2a1a12, head, -0.05, 0.013, 0.123);
  const pupR = mesh(new THREE.SphereGeometry(0.014, 8, 8), 0x2a1a12, head, 0.05, 0.013, 0.123);
  mesh(new THREE.BoxGeometry(0.045, 0.01, 0.012), HAIR, head, -0.05, 0.062, 0.115).rotation.z = 0.12;
  mesh(new THREE.BoxGeometry(0.045, 0.01, 0.012), HAIR, head, 0.05, 0.062, 0.115).rotation.z = -0.12;
  mesh(new THREE.SphereGeometry(0.019, 8, 8), SKIN_D, head, 0, -0.012, 0.132);
  const smile = mesh(new THREE.TorusGeometry(0.03, 0.0055, 4, 10, Math.PI), 0xa8433f, head, 0, -0.03, 0.12);
  smile.rotation.z = Math.PI;
  mesh(new THREE.SphereGeometry(0.02, 8, 8), 0xe8908a, head, -0.075, -0.025, 0.1).scale.z = 0.4;
  mesh(new THREE.SphereGeometry(0.02, 8, 8), 0xe8908a, head, 0.075, -0.025, 0.1).scale.z = 0.4;
  mesh(new THREE.SphereGeometry(0.028, 8, 8), SKIN, head, -0.13, 0, 0).scale.x = 0.5;
  mesh(new THREE.SphereGeometry(0.028, 8, 8), SKIN, head, 0.13, 0, 0).scale.x = 0.5;

  // cabello: casquete, flequillo, cola de caballo con lazo
  const cap = mesh(new THREE.SphereGeometry(0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), HAIR, head, 0, 0.01, -0.012);
  cap.scale.set(1, 1.1, 1.05);
  cap.rotation.x = -0.28;
  const fringe = mesh(new THREE.SphereGeometry(0.08, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), HAIR, head, 0.035, 0.1, 0.07);
  fringe.rotation.x = 0.9;
  fringe.rotation.z = -0.4;
  mesh(new THREE.SphereGeometry(0.05, 8, 8), HAIR, head, -0.115, 0.0, -0.05);
  mesh(new THREE.SphereGeometry(0.05, 8, 8), HAIR, head, 0.115, 0.0, -0.05);
  const pony = new THREE.Group();
  pony.position.set(0, 0.05, -0.14);
  head.add(pony);
  mesh(new THREE.TorusGeometry(0.03, 0.01, 5, 8), 0xe0607e, pony, 0, 0, 0);
  const tail = mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 8), HAIR, pony, 0, -0.14, -0.03);
  tail.rotation.x = 0.25;

  // piernas
  const mkLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.085, -0.04, 0);
    hips.add(leg);
    mesh(new THREE.CapsuleGeometry(0.068, 0.24, 4, 8), SHORTS, leg, 0, -0.19, 0);
    const shin = new THREE.Group();
    shin.position.y = -0.38;
    leg.add(shin);
    mesh(new THREE.CapsuleGeometry(0.052, 0.24, 4, 8), SKIN, shin, 0, -0.17, 0);
    mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.05, 8), 0xffffff, shin, 0, -0.3, 0);
    mesh(new THREE.BoxGeometry(0.1, 0.07, 0.21), SHOE, shin, 0, -0.35, 0.04);
    mesh(new THREE.BoxGeometry(0.104, 0.025, 0.215), SOLE, shin, 0, -0.385, 0.04);
    return { leg, shin };
  };
  const L = mkLeg(-1);
  const R = mkLeg(1);

  // brazos
  const mkArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.185, 0.42, 0);
    torso.add(arm);
    mesh(new THREE.SphereGeometry(0.058, 8, 8), SHIRT, arm);
    mesh(new THREE.CapsuleGeometry(0.048, 0.14, 4, 8), SHIRT, arm, 0, -0.11, 0);
    const fore = new THREE.Group();
    fore.position.y = -0.25;
    arm.add(fore);
    mesh(new THREE.CapsuleGeometry(0.04, 0.16, 4, 8), SKIN, fore, 0, -0.11, 0);
    mesh(new THREE.TorusGeometry(0.043, 0.008, 4, 8), 0xe0607e, fore, 0, -0.04, 0).rotation.x = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.045, 8, 8), SKIN, fore, 0, -0.25, 0);
    return { arm, fore };
  };
  const AL = mkArm(-1);
  const AR = mkArm(1);

  // libro en la mano izquierda
  const book = new THREE.Group();
  book.position.set(0.02, -0.25, 0.07);
  book.rotation.set(-0.2, 0.2, 0);
  AL.fore.add(book);
  mesh(new THREE.BoxGeometry(0.16, 0.22, 0.032), 0x9b2d30, book);
  mesh(new THREE.BoxGeometry(0.145, 0.205, 0.026), 0xf4ecd6, book, 0.005, 0, 0.004);
  mesh(new THREE.BoxGeometry(0.02, 0.22, 0.036), 0x7c2024, book, -0.08, 0, 0);
  mesh(new THREE.BoxGeometry(0.05, 0.012, 0.034), 0xf2b632, book, 0.04, 0.115, 0).position.z = 0;

  const ch: Character = {
    group: root,
    mode: 'stand',
    update: () => {},
    cheer: () => {},
    setBook: () => {},
    dispose: () => geos.forEach((x) => x.dispose()),
  };

  let phase = 0;
  let cheerT = 0;
  let blink = 0;
  let nextBlink = 2;
  let bookOpen = false;

  ch.cheer = () => {
    cheerT = 1.6;
  };
  ch.setBook = (o) => {
    bookOpen = o;
  };

  ch.update = (dt, t, speed, steer) => {
    const sit = ch.mode === 'sit';
    const mv = Math.min(1, speed);
    phase += dt * (5 + mv * 7);
    const amp = sit ? 0 : Math.min(1, mv * 2.2);
    const sw = Math.sin(phase) * 0.85 * amp;
    const k = 14;

    // piernas
    const thighTarget = sit ? -1.45 : 0;
    L.leg.rotation.x = damp(L.leg.rotation.x, thighTarget + sw, k, dt);
    R.leg.rotation.x = damp(R.leg.rotation.x, thighTarget - sw, k, dt);
    const shinSit = sit ? 1.45 : 0;
    L.shin.rotation.x = damp(L.shin.rotation.x, shinSit + Math.max(0, -Math.cos(phase)) * 0.9 * amp, k, dt);
    R.shin.rotation.x = damp(R.shin.rotation.x, shinSit + Math.max(0, Math.cos(phase)) * 0.9 * amp, k, dt);

    // brazos
    let alx = -0.55 + Math.sin(phase) * 0.12 * amp;
    let alf = -1.25;
    let arx = -sw * 0.9;
    let arf = -0.15 - amp * 0.35;
    let arz = 0.08;
    let alz = 0;
    if (sit) {
      alx = -0.85 - steer * 0.1;
      alf = -0.55;
      arx = -0.95 + steer * 0.1;
      arf = -0.5;
      arz = 0.05;
    }
    if (bookOpen && !sit) {
      alx = -0.9;
      alf = -1.0;
    }
    if (cheerT > 0) {
      cheerT -= dt;
      arx = -2.9;
      arz = 0.35 + Math.sin(t * 14) * 0.25;
      arf = -0.3;
      hips.position.y = 0.76 + Math.abs(Math.sin(t * 9)) * 0.05;
    }
    AL.arm.rotation.x = damp(AL.arm.rotation.x, alx, k, dt);
    AL.arm.rotation.z = damp(AL.arm.rotation.z, alz, k, dt);
    AL.fore.rotation.x = damp(AL.fore.rotation.x, alf, k, dt);
    AR.arm.rotation.x = damp(AR.arm.rotation.x, arx, k, dt);
    AR.arm.rotation.z = damp(AR.arm.rotation.z, arz, k, dt);
    AR.fore.rotation.x = damp(AR.fore.rotation.x, arf, k, dt);

    // cuerpo
    if (cheerT <= 0) {
      const base = sit ? 0.2 : 0.76;
      const bob = sit ? 0 : Math.abs(Math.sin(phase)) * 0.035 * amp;
      hips.position.y = damp(hips.position.y, base + bob, 16, dt);
    }
    torso.rotation.x = damp(torso.rotation.x, 0.08 * mv + (sit ? 0.08 : 0), 8, dt);
    torso.rotation.y = damp(torso.rotation.y, sit ? steer * 0.25 : Math.sin(phase) * 0.12 * amp, 8, dt);
    torso.scale.y = 1 + Math.sin(t * 2.2) * 0.008;
    head.rotation.y = damp(head.rotation.y, sit ? -steer * 0.2 : Math.sin(t * 0.6) * 0.06, 4, dt);
    head.rotation.x = damp(head.rotation.x, bookOpen ? 0.25 : 0, 5, dt);
    pony.rotation.x = Math.sin(phase * 0.5) * 0.08 * amp + 0.1 * mv;
    pony.rotation.z = Math.sin(phase) * 0.12 * amp;

    // parpadeo
    nextBlink -= dt;
    if (nextBlink <= 0) {
      blink = 0.12;
      nextBlink = 2 + Math.random() * 3;
    }
    if (blink > 0) blink -= dt;
    const bs = blink > 0 ? 0.1 : 1;
    eyeL.scale.y = eyeR.scale.y = bs;
    pupL.scale.y = pupR.scale.y = bs;
  };

  root.traverse((o) => {
    o.matrixAutoUpdate = true;
  });
  return ch;
}
