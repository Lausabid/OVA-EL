// Barco individual: casco, asiento, consola, motor fueraborda y decoración sinuana (patrón vueltiao).
import * as THREE from 'three';
import { damp } from '../core/math';
import { mat, vueltiaoTexture } from './assets';

export interface Boat {
  group: THREE.Group; // posición/rumbo en el mundo
  body: THREE.Group; // balanceo y cabeceo
  seat: THREE.Vector3; // posición local del piloto sentado
  bow: THREE.Vector3; // cornamusa a proa (amarre)
  pet: THREE.Vector3; // lugar de la mascota
  update: (dt: number, t: number, o: { speed: number; steer: number; throttle: number; motorOn: boolean; turn: number }) => void;
  dispose: () => void;
}

const HW = 1.1; // semiancho
const HL = 2.7; // semilargo
const widthAt = (z: number) => {
  const zn = z / HL;
  return zn > 0 ? 1 - Math.pow(zn, 2.2) * 0.92 : 1 - Math.pow(-zn, 3) * 0.18;
};
const riseAt = (z: number) => Math.pow(Math.max(z / HL, 0), 3) * 0.38 + Math.pow(Math.max(-z / HL, 0), 4) * 0.06;

export function createBoat(): Boat {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const add = (geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, parent: THREE.Object3D = body) => {
    const m = new THREE.Mesh(track(geo), mat(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // casco
  const hullGeo = new THREE.BoxGeometry(HW * 2, 0.9, HL * 2, 6, 3, 14);
  const pos = hullGeo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const wf = widthAt(z);
    x *= wf;
    y += riseAt(z);
    if (pos.getY(i) < 0) y -= 0.2 * (1 - Math.min(1, Math.abs(x) / (HW * wf + 0.001)));
    pos.setXYZ(i, x, y, z);
  }
  const ng = hullGeo.toNonIndexed();
  ng.deleteAttribute('uv');
  ng.computeVertexNormals();
  const np = ng.getAttribute('position');
  const cols = new Float32Array(np.count * 3);
  const cA = new THREE.Color(0x2b7fb8);
  const cB = new THREE.Color(0xf0e8d4);
  const cC = new THREE.Color(0xc4423a);
  for (let t = 0; t < np.count; t += 3) {
    const cy = (np.getY(t) + np.getY(t + 1) + np.getY(t + 2)) / 3;
    const c = cy > 0.52 ? cC : cy > 0.05 ? cB : cA;
    for (let k = 0; k < 3; k++) {
      cols[(t + k) * 3] = c.r;
      cols[(t + k) * 3 + 1] = c.g;
      cols[(t + k) * 3 + 2] = c.b;
    }
  }
  ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const hullMat = track(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const hull = new THREE.Mesh(track(ng), hullMat);
  hull.position.y = 0.1;
  hull.castShadow = true;
  hull.receiveShadow = true;
  body.add(hull);

  // piso de tablas
  const shape = new THREE.Shape();
  const pts: [number, number][] = [];
  for (let i = 0; i <= 16; i++) {
    const z = -HL + (i / 16) * 2 * HL * 0.995;
    pts.push([HW * 0.93 * widthAt(z), z]);
  }
  shape.moveTo(pts[0][0], -pts[0][1]);
  pts.forEach(([x, z]) => shape.lineTo(x, -z));
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(-pts[i][0], -pts[i][1]);
  const floorGeo = track(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }));
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, mat(0xb88a56));
  floor.position.y = 0.5;
  floor.receiveShadow = true;
  body.add(floor);

  // bordas (gunwale)
  for (const side of [-1, 1]) {
    const cp: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const z = -HL + (i / 14) * 2 * HL * 0.99;
      cp.push(new THREE.Vector3(side * HW * 0.99 * widthAt(z), 0.56 + riseAt(z), z));
    }
    const curve = new THREE.CatmullRomCurve3(cp);
    const tube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 28, 0.05, 6, false)), mat(0x8a5a2b));
    tube.castShadow = true;
    body.add(tube);
  }
  // refuerzo de proa
  add(new THREE.SphereGeometry(0.07, 8, 8), 0x8a5a2b, 0, 0.56 + riseAt(HL * 0.99), HL * 0.99);

  // franja vueltiao en ambos costados
  const vt = vueltiaoTexture();
  const stripMat = track(new THREE.MeshLambertMaterial({ map: vt }));
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.16, 3.0)), stripMat);
    strip.position.set(side * (HW * 0.99 + 0.012), 0.36, -0.35);
    body.add(strip);
  }

  // asiento y consola
  add(new THREE.BoxGeometry(1.5, 0.1, 0.5), 0x7a4a24, 0, 0.84, -0.6);
  add(new THREE.BoxGeometry(1.5, 0.45, 0.08), 0x7a4a24, 0, 1.08, -0.86).rotation.x = -0.12;
  add(new THREE.BoxGeometry(0.08, 0.34, 0.08), 0x5d3a1c, -0.6, 0.67, -0.6);
  add(new THREE.BoxGeometry(0.08, 0.34, 0.08), 0x5d3a1c, 0.6, 0.67, -0.6);
  // cojín
  add(new THREE.BoxGeometry(1.1, 0.06, 0.4), 0xe0607e, 0, 0.9, -0.6);

  add(new THREE.BoxGeometry(0.9, 0.5, 0.35), 0xf0e8d4, 0, 0.78, 0.55);
  add(new THREE.BoxGeometry(0.94, 0.06, 0.4), 0x1fa6a0, 0, 1.04, 0.55);
  const wheel = new THREE.Group();
  wheel.position.set(0, 1.28, 0.42);
  wheel.rotation.x = -0.9;
  body.add(wheel);
  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.17, 0.02, 6, 14)), mat(0x2a2a2a));
  wheel.add(rim);
  const spokeGeo = track(new THREE.BoxGeometry(0.32, 0.02, 0.02));
  for (let k = 0; k < 3; k++) {
    const s = new THREE.Mesh(spokeGeo, mat(0x2a2a2a));
    s.rotation.z = (k * Math.PI) / 3;
    wheel.add(s);
  }
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), 0x555555, 0, 1.15, 0.5).rotation.x = -0.9;

  // motor fueraborda
  const motor = new THREE.Group();
  motor.position.set(0, 0.55, -HL + 0.1);
  body.add(motor);
  add(new THREE.BoxGeometry(0.5, 0.12, 0.3), 0x333333, 0, 0.2, -0.2, motor);
  add(new THREE.BoxGeometry(0.34, 0.5, 0.4), 0xc4423a, 0, 0.1, -0.4, motor);
  add(new THREE.BoxGeometry(0.2, 0.08, 0.3), 0x222222, 0, 0.38, -0.4, motor);
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.95, 8), 0x444444, 0, -0.4, -0.5, motor);
  add(new THREE.BoxGeometry(0.1, 0.22, 0.24), 0x333333, 0, -0.9, -0.5, motor);
  const prop = new THREE.Group();
  prop.position.set(0, -0.9, -0.66);
  motor.add(prop);
  const bladeGeo = track(new THREE.BoxGeometry(0.34, 0.07, 0.015));
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(bladeGeo, mat(0xb9bcc0));
    b.rotation.z = (k * Math.PI * 2) / 3;
    prop.add(b);
  }
  add(new THREE.SphereGeometry(0.045, 6, 6), 0x777777, 0, 0, -0.01, prop);

  // decoración: poste de proa con mini sombrero vueltiao, farol, canasto y salvavidas
  add(new THREE.CylinderGeometry(0.045, 0.06, 0.55, 6), 0x5d3a1c, 0, 0.82, 2.0);
  const hat = new THREE.Group();
  hat.position.set(0, 1.18, 2.0);
  hat.rotation.x = -0.2;
  body.add(hat);
  add(new THREE.CylinderGeometry(0.34, 0.36, 0.03, 14), 0xeadcb4, 0, 0, 0, hat);
  add(new THREE.CylinderGeometry(0.14, 0.17, 0.2, 12), 0xeadcb4, 0, 0.11, 0, hat);
  const bandMat = track(new THREE.MeshLambertMaterial({ map: vt }));
  const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.172, 0.18, 0.06, 14, 1, true)), bandMat);
  band.position.y = 0.04;
  hat.add(band);
  add(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), 0x5d3a1c, 0.8, 1.0, 1.5);
  const lantern: THREE.Mesh = add(new THREE.BoxGeometry(0.16, 0.2, 0.16), 0xffd45c, 0.8, 1.45, 1.5);
  lantern.material = track(new THREE.MeshStandardMaterial({ color: 0xffd45c, emissive: 0xffb43c, emissiveIntensity: 0.9 }));
  add(new THREE.CylinderGeometry(0.26, 0.2, 0.34, 8), 0xa87a3c, 0.62, 0.7, -1.5);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 8), 0x7b5528, 0.62, 0.88, -1.5);
  const ring = add(new THREE.TorusGeometry(0.22, 0.07, 6, 14), 0xef7a2c, -1.02, 0.85, 0.2);
  ring.rotation.y = Math.PI / 2;
  // bandera
  add(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 5), 0xdddddd, -0.8, 1.15, -2.2);
  const flagGeo = track(new THREE.PlaneGeometry(0.5, 0.3, 4, 1));
  const flag = new THREE.Mesh(flagGeo, track(new THREE.MeshLambertMaterial({ map: vt, side: THREE.DoubleSide })));
  flag.position.set(-0.8, 1.62, -2.45);
  flag.rotation.y = Math.PI / 2;
  body.add(flag);
  const fpos = flagGeo.getAttribute('position');
  const fbase = Float32Array.from(fpos.array as Float32Array);

  const seat = new THREE.Vector3(0, 0.78, -0.6);
  const bow = new THREE.Vector3(0, 0.62, HL * 0.97);
  const pet = new THREE.Vector3(0.0, 0.5, 1.55);

  let prevSpeed = 0;
  let wheelAngle = 0;
  const boat: Boat = {
    group,
    body,
    seat,
    bow,
    pet,
    update: (dt, t, o) => {
      motor.rotation.y = damp(motor.rotation.y, -o.steer * 0.5, 8, dt);
      prop.rotation.z += dt * (o.motorOn ? 8 + Math.abs(o.speed) * 4 + Math.abs(o.throttle) * 20 : 0);
      wheelAngle = damp(wheelAngle, -o.steer * 1.2, 8, dt);
      wheel.rotation.z = wheelAngle;
      const acc = (o.speed - prevSpeed) / Math.max(dt, 0.001);
      prevSpeed = o.speed;
      body.position.y = Math.sin(t * 1.7) * 0.03;
      body.rotation.z = damp(body.rotation.z, -o.turn * 0.1 + Math.sin(t * 1.3) * 0.02, 5, dt);
      body.rotation.x = damp(body.rotation.x, -Math.max(-1, Math.min(1, acc * 0.03)) - o.speed * 0.006 + Math.sin(t * 1.1 + 1) * 0.015, 4, dt);
      for (let i = 0; i < fpos.count; i++) {
        const x = fbase[i * 3];
        fpos.setZ(i, Math.sin(t * 7 + x * 9) * 0.04 * (x + 0.25));
      }
      fpos.needsUpdate = true;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
  return boat;
}
