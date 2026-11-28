// Ponchi: compañero capibara (llamado «ponche» en Córdoba) que sigue a la protagonista.
import * as THREE from 'three';
import { damp } from '../core/math';
import { mat } from './assets';

export interface Ponchi {
  group: THREE.Group;
  sitting: boolean;
  update: (dt: number, t: number, speed: number, talking: boolean) => void;
  dispose: () => void;
}

export function createPonchi(): Ponchi {
  const geos: THREE.BufferGeometry[] = [];
  const add = (geo: THREE.BufferGeometry, color: number, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    geos.push(geo);
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = add(new THREE.SphereGeometry(0.3, 12, 10), 0x8a6444, body, 0, 0.36, 0);
  torso.scale.set(1, 0.85, 1.55);
  const back = add(new THREE.SphereGeometry(0.28, 10, 8), 0x7a5538, body, 0, 0.45, -0.05);
  back.scale.set(0.95, 0.5, 1.4);

  const head = new THREE.Group();
  head.position.set(0, 0.48, 0.46);
  body.add(head);
  const skull = add(new THREE.SphereGeometry(0.2, 12, 10), 0x8a6444, head);
  skull.scale.set(1, 0.95, 1.1);
  const snout = add(new THREE.BoxGeometry(0.28, 0.2, 0.22), 0x98714d, head, 0, -0.04, 0.2);
  snout.scale.set(1, 1, 1);
  add(new THREE.SphereGeometry(0.035, 8, 8), 0x1d1410, head, -0.06, 0.0, 0.31);
  add(new THREE.SphereGeometry(0.035, 8, 8), 0x1d1410, head, 0.06, 0.0, 0.31);
  add(new THREE.BoxGeometry(0.1, 0.02, 0.02), 0x3a251a, head, 0, -0.11, 0.3);
  const eyeL = add(new THREE.SphereGeometry(0.03, 8, 8), 0x120c08, head, -0.12, 0.09, 0.12);
  const eyeR = add(new THREE.SphereGeometry(0.03, 8, 8), 0x120c08, head, 0.12, 0.09, 0.12);
  add(new THREE.SphereGeometry(0.01, 6, 6), 0xffffff, head, -0.125, 0.1, 0.145);
  add(new THREE.SphereGeometry(0.01, 6, 6), 0xffffff, head, 0.125, 0.1, 0.145);
  const earL = add(new THREE.SphereGeometry(0.06, 8, 8), 0x6e4a30, head, -0.13, 0.19, -0.04);
  const earR = add(new THREE.SphereGeometry(0.06, 8, 8), 0x6e4a30, head, 0.13, 0.19, -0.04);
  earL.scale.set(1, 0.7, 0.5);
  earR.scale.set(1, 0.7, 0.5);
  // pañoleta naranja
  const scarf = add(new THREE.TorusGeometry(0.19, 0.04, 6, 12), 0xef8a3c, body, 0, 0.44, 0.36);
  scarf.rotation.x = Math.PI / 2 - 0.4;
  add(new THREE.ConeGeometry(0.07, 0.16, 4), 0xef8a3c, body, 0, 0.3, 0.46).rotation.x = Math.PI;

  const legs: THREE.Group[] = [];
  const mk = (x: number, z: number) => {
    const l = new THREE.Group();
    l.position.set(x, 0.22, z);
    body.add(l);
    add(new THREE.CylinderGeometry(0.055, 0.05, 0.24, 6), 0x7a5538, l, 0, -0.1, 0);
    add(new THREE.BoxGeometry(0.1, 0.04, 0.13), 0x4a3524, l, 0, -0.22, 0.02);
    legs.push(l);
  };
  mk(-0.17, 0.36);
  mk(0.17, 0.36);
  mk(-0.17, -0.34);
  mk(0.17, -0.34);

  let phase = 0;
  let blink = 0;
  let nextBlink = 3;
  const p: Ponchi = {
    group: root,
    sitting: false,
    update: (dt, t, speed, talking) => {
      const mv = Math.min(1, speed);
      phase += dt * (6 + mv * 8);
      const sit = p.sitting;
      legs.forEach((l, i) => {
        const dir = i === 0 || i === 3 ? 1 : -1;
        l.rotation.x = damp(l.rotation.x, sit ? 0 : Math.sin(phase) * 0.7 * mv * dir, 14, dt);
      });
      body.position.y = damp(body.position.y, sit ? -0.1 : Math.abs(Math.sin(phase)) * 0.05 * mv, 12, dt);
      body.rotation.x = damp(body.rotation.x, sit ? -0.08 : 0, 6, dt);
      head.rotation.x = Math.sin(t * 1.4) * 0.04 + (talking ? Math.sin(t * 12) * 0.05 : 0);
      head.rotation.y = Math.sin(t * 0.7) * 0.15;
      earL.rotation.z = Math.sin(t * 5 + 1) * 0.06 * (Math.sin(t * 0.4) > 0.8 ? 3 : 0.5);
      torso.scale.y = 0.85 + Math.sin(t * 2.4) * 0.012;
      nextBlink -= dt;
      if (nextBlink < 0) {
        blink = 0.12;
        nextBlink = 2 + Math.random() * 3;
      }
      if (blink > 0) blink -= dt;
      eyeL.scale.y = eyeR.scale.y = blink > 0 ? 0.1 : 1;
    },
    dispose: () => geos.forEach((g) => g.dispose()),
  };
  return p;
}
