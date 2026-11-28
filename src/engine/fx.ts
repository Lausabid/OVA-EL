// Efectos y ambiente vivo: aves, peces, estela, ruta luminosa, barrera de estación y baliza.
import * as THREE from 'three';
import { clamp, smoothstep } from '../core/math';
import { mat } from './assets';
import { river } from './river';

/* -------------------------------- Aves -------------------------------- */

interface Bird {
  g: THREE.Group;
  wl: THREE.Mesh;
  wr: THREE.Mesh;
  ang: number;
  rad: number;
  h: number;
  spd: number;
  cx: number;
  cz: number;
  ph: number;
}

export class Fauna {
  private birds: Bird[] = [];
  private geos: THREE.BufferGeometry[] = [];
  private group = new THREE.Group();
  private fish: { m: THREE.Mesh; t: number; dur: number; from: THREE.Vector3; to: THREE.Vector3; ring: THREE.Mesh }[] = [];
  private nextFish = 3;
  private ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
  private ringGeo = new THREE.RingGeometry(0.3, 0.42, 16);

  constructor(
    private scene: THREE.Scene,
    count: number,
  ) {
    scene.add(this.group);
    const body = new THREE.BoxGeometry(0.22, 0.2, 0.7);
    const wing = new THREE.BoxGeometry(1.0, 0.03, 0.36);
    wing.translate(0.5, 0, 0);
    const wingL = wing.clone().scale(-1, 1, 1);
    const neck = new THREE.BoxGeometry(0.07, 0.07, 0.5);
    this.geos.push(body, wing, wingL, neck);
    for (let i = 0; i < count; i++) {
      const col = i % 4 === 3 ? 0x3da04a : 0xf3f1ea;
      const g = new THREE.Group();
      g.add(new THREE.Mesh(body, mat(col)));
      const n = new THREE.Mesh(neck, mat(col));
      n.position.set(0, 0.04, 0.5);
      g.add(n);
      const wl = new THREE.Mesh(wingL, mat(i % 4 === 3 ? 0xd9443a : col));
      const wr = new THREE.Mesh(wing, mat(i % 4 === 3 ? 0xd9443a : col));
      wl.position.set(-0.1, 0.05, 0);
      wr.position.set(0.1, 0.05, 0);
      g.add(wl, wr);
      this.group.add(g);
      this.birds.push({ g, wl, wr, ang: Math.random() * 6.28, rad: 25 + Math.random() * 70, h: 10 + Math.random() * 18, spd: 0.15 + Math.random() * 0.2, cx: 0, cz: 0, ph: Math.random() * 6 });
    }
    const fg = new THREE.SphereGeometry(0.25, 8, 6);
    fg.scale(1.8, 0.7, 0.6);
    this.geos.push(fg);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(fg, mat(0xc5ccd4));
      m.visible = false;
      this.group.add(m);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 4), mat(0xa6aeb8));
      tail.rotation.z = Math.PI / 2;
      tail.position.x = -0.5;
      this.geos.push(tail.geometry);
      m.add(tail);
      const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      this.group.add(ring);
      this.fish.push({ m, t: 1, dur: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), ring });
    }
  }

  update(dt: number, t: number, focus: THREE.Vector3, riverIdx: number) {
    for (const b of this.birds) {
      // reubica el centro de vuelo cerca del foco
      if (Math.hypot(b.cx - focus.x, b.cz - focus.z) > 160) {
        b.cx = focus.x + (Math.random() - 0.5) * 120;
        b.cz = focus.z + (Math.random() - 0.5) * 120;
      }
      b.ang += b.spd * dt;
      const x = b.cx + Math.cos(b.ang) * b.rad;
      const z = b.cz + Math.sin(b.ang) * b.rad;
      b.g.position.set(x, b.h + Math.sin(t * 0.5 + b.ph) * 1.5, z);
      b.g.rotation.y = -b.ang + Math.PI;
      b.g.rotation.z = -0.15;
      const f = Math.sin(t * 7 + b.ph) * 0.6;
      b.wl.rotation.z = -f;
      b.wr.rotation.z = f;
    }
    // peces saltarines cerca del jugador
    this.nextFish -= dt;
    if (this.nextFish <= 0) {
      this.nextFish = 4 + Math.random() * 6;
      const f = this.fish.find((q) => q.t >= q.dur);
      if (f) {
        const i = clamp(riverIdx + Math.floor((Math.random() - 0.3) * 60), 2, river.N - 3);
        const lat = (Math.random() - 0.5) * (river.w[i] - 4) * 1.4;
        const x = river.px[i] + river.rx[i] * lat;
        const z = river.pz[i] + river.rz[i] * lat;
        f.from.set(x, 0, z);
        f.to.set(x + river.tx[i] * 2.5, 0, z + river.tz[i] * 2.5);
        f.t = 0;
        f.dur = 0.9;
        f.m.visible = true;
        f.ring.visible = true;
        f.ring.position.set(x, 0.07, z);
      }
    }
    for (const f of this.fish) {
      if (f.t >= f.dur) continue;
      f.t += dt;
      const k = clamp(f.t / f.dur, 0, 1);
      f.m.position.lerpVectors(f.from, f.to, k);
      f.m.position.y = Math.sin(k * Math.PI) * 1.1;
      f.m.rotation.y = Math.atan2(f.to.z - f.from.z, f.to.x - f.from.x) * -1;
      f.m.rotation.z = (k - 0.5) * -1.6;
      f.ring.scale.setScalar(1 + f.t * 4);
      if (f.t >= f.dur) {
        f.m.visible = false;
        f.ring.visible = false;
      } else f.ring.visible = true;
    }
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.ringGeo.dispose();
    this.ringMat.dispose();
    this.scene.remove(this.group);
  }
}

/* -------------------------------- Estela -------------------------------- */

export class Wake {
  private mesh: THREE.InstancedMesh;
  private N = 56;
  private age = new Float32Array(56).fill(99);
  private px = new Float32Array(56);
  private pz = new Float32Array(56);
  private vx = new Float32Array(56);
  private vz = new Float32Array(56);
  private head = 0;
  private acc = 0;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private p = new THREE.Vector3();
  private geo = new THREE.CircleGeometry(0.6, 8);
  private material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });

  constructor(scene: THREE.Scene) {
    this.geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(this.geo, this.material, this.N);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.N; i++) this.mesh.setMatrixAt(i, zero);
  }

  emit(x: number, z: number, heading: number, speed: number, dt: number) {
    const sp = Math.abs(speed);
    if (sp < 1.2) return;
    this.acc += dt * (4 + sp * 1.6);
    while (this.acc >= 1) {
      this.acc -= 1;
      for (const side of [-1, 0, 1]) {
        const i = this.head;
        this.head = (this.head + 1) % this.N;
        const rx = -Math.cos(heading);
        const rz = Math.sin(heading);
        const back = -2.6;
        this.px[i] = x + Math.sin(heading) * back + rx * side * 0.5;
        this.pz[i] = z + Math.cos(heading) * back + rz * side * 0.5;
        this.vx[i] = rx * side * 0.9;
        this.vz[i] = rz * side * 0.9;
        this.age[i] = 0;
      }
    }
  }

  update(dt: number) {
    for (let i = 0; i < this.N; i++) {
      if (this.age[i] > 2.2) {
        this.s.set(0, 0, 0);
        this.p.set(0, -5, 0);
        this.mesh.setMatrixAt(i, this.m4.compose(this.p, this.q, this.s));
        continue;
      }
      this.age[i] += dt;
      this.px[i] += this.vx[i] * dt;
      this.pz[i] += this.vz[i] * dt;
      const a = this.age[i] / 2.2;
      const sc = (0.5 + a * 2.2) * (1 - a * a);
      this.s.set(sc, 1, sc);
      this.p.set(this.px[i], 0.09, this.pz[i]);
      this.mesh.setMatrixAt(i, this.m4.compose(this.p, this.q, this.s));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.material.dispose();
    this.mesh.dispose();
    this.mesh.removeFromParent();
  }
}

/* --------------------------- Ruta luminosa (guía) --------------------------- */

export class Guide {
  private mesh: THREE.InstancedMesh;
  private geo: THREE.BufferGeometry;
  private material = new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, fog: false });
  private max = 48;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 1.1);
    sh.lineTo(0.95, -0.5);
    sh.lineTo(0.35, -0.2);
    sh.lineTo(0, -0.9);
    sh.lineTo(-0.35, -0.2);
    sh.lineTo(-0.95, -0.5);
    sh.closePath();
    this.geo = new THREE.ShapeGeometry(sh);
    this.geo.rotateX(Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(this.geo, this.material, this.max);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  update(t: number, fromIdx: number, toIdx: number, side: number, visible: boolean) {
    if (!visible || toIdx <= fromIdx + 4) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.visible = true;
    const stride = 5;
    const start = fromIdx + 6;
    let n = 0;
    for (let i = start, k = 0; i < toIdx && n < this.max; i += stride, k++) {
      const toEnd = river.s[toIdx] - river.s[i];
      const blend = smoothstep(90, 4, toEnd);
      const lat = blend * 3.9 * side;
      const x = river.px[i] + river.rx[i] * lat;
      const z = river.pz[i] + river.rz[i] * lat;
      const h = Math.atan2(river.tx[i], river.tz[i]);
      this.q.setFromEuler(this.e.set(0, h, 0));
      const pulse = 0.75 + 0.45 * Math.max(0, Math.sin(t * 3.2 - k * 0.55));
      this.s.set(pulse * 1.3, 1, pulse * 1.3);
      this.p.set(x, 0.22, z);
      this.mesh.setMatrixAt(n++, this.m4.compose(this.p, this.q, this.s));
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.material.dispose();
    this.mesh.dispose();
    this.mesh.removeFromParent();
  }
}

/* ---------------------- Barrera de estación obligatoria ---------------------- */

export class Barrier {
  group = new THREE.Group();
  private geos: THREE.BufferGeometry[] = [];
  private curtainMat = new THREE.MeshBasicMaterial({ color: 0xffb454, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  private buoys: THREE.Mesh[] = [];
  private curtain: THREE.Mesh | null = null;
  idx = -1;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    this.group.visible = false;
  }

  setIndex(i: number) {
    if (i === this.idx) return;
    this.idx = i;
    this.group.clear();
    this.geos.forEach((g) => g.dispose());
    this.geos = [];
    this.buoys = [];
    if (i < 0) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    const w = river.w[i] + 2;
    const cg = new THREE.PlaneGeometry(w * 2, 4);
    this.geos.push(cg);
    this.curtain = new THREE.Mesh(cg, this.curtainMat);
    this.curtain.position.set(river.px[i], 2.0, river.pz[i]);
    this.curtain.rotation.y = Math.atan2(river.tx[i], river.tz[i]) + Math.PI / 2;
    this.group.add(this.curtain);
    const bg = new THREE.SphereGeometry(0.55, 8, 6);
    this.geos.push(bg);
    const n = Math.floor(w * 2 / 3);
    for (let k = 0; k <= n; k++) {
      const lat = -w + (k / n) * w * 2;
      const b = new THREE.Mesh(bg, mat(k % 2 ? 0xf3f1ea : 0xe0452f));
      b.position.set(river.px[i] + river.rx[i] * lat, 0.1, river.pz[i] + river.rz[i] * lat);
      this.group.add(b);
      this.buoys.push(b);
    }
  }

  update(t: number) {
    this.buoys.forEach((b, k) => (b.position.y = 0.1 + Math.sin(t * 1.8 + k) * 0.12));
    this.curtainMat.opacity = 0.12 + Math.sin(t * 2) * 0.04;
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.curtainMat.dispose();
    this.group.removeFromParent();
  }
}

/* ------------------------- Baliza de objetivo ------------------------- */

export class Beam {
  mesh: THREE.Mesh;
  private material = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  private geo = new THREE.CylinderGeometry(0.5, 0.5, 40, 12, 1, true);
  private ring: THREE.Mesh;
  private ringGeo = new THREE.RingGeometry(1.1, 1.4, 28);

  constructor(scene: THREE.Scene) {
    this.mesh = new THREE.Mesh(this.geo, this.material);
    this.mesh.visible = false;
    this.ring = new THREE.Mesh(this.ringGeo, this.material);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = -19.9;
    this.mesh.add(this.ring);
    scene.add(this.mesh);
  }

  set(pos: THREE.Vector3 | null) {
    if (!pos) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.visible = true;
    this.mesh.position.set(pos.x, pos.y + 20, pos.z);
  }

  update(t: number) {
    this.material.opacity = 0.22 + Math.sin(t * 3) * 0.08;
    this.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.1);
  }

  dispose() {
    this.geo.dispose();
    this.ringGeo.dispose();
    this.material.dispose();
    this.mesh.removeFromParent();
  }
}
