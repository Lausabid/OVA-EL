// Agua animada, cielo, nubes, luz y ambiente según el avance por el río.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math';
import { river } from './river';
import type { QualityCfg } from './quality';

/* ------------------------------- Agua ------------------------------- */

export class Water {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;

  constructor(across: number) {
    const N = river.N;
    const cols = across + 1;
    const pos = new Float32Array(N * cols * 3);
    const uv = new Float32Array(N * cols * 2);
    const idx: number[] = [];
    for (let i = 0; i < N; i++) {
      const half = river.w[i] + 4.5;
      for (let c = 0; c < cols; c++) {
        const v = c / across;
        const lat = (v * 2 - 1) * half;
        const k = i * cols + c;
        pos[k * 3] = river.px[i] + river.rx[i] * lat;
        pos[k * 3 + 1] = 0;
        pos[k * 3 + 2] = river.pz[i] + river.rz[i] * lat;
        uv[k * 2] = v;
        uv[k * 2 + 1] = river.s[i];
      }
      if (i < N - 1) {
        for (let c = 0; c < across; c++) {
          const a = i * cols + c;
          const b = a + 1;
          const d = a + cols;
          const e = d + 1;
          idx.push(a, d, b, b, d, e);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeBoundingSphere();

    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      fog: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color(0x2c7c70) },
          uShallow: { value: new THREE.Color(0x8da266) },
          uSky: { value: new THREE.Color(0xbfe3f0) },
          uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
        },
      ]),
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWorld;
        varying vec2 vUv;
        #include <fog_pars_vertex>
        void main(){
          vec3 p = position;
          float w = sin(p.x*0.35+uTime*1.2)*0.06 + sin(p.z*0.42-uTime*0.9)*0.05 + sin((p.x+p.z)*0.8+uTime*2.0)*0.02;
          p.y += w;
          vec4 mvPosition = modelViewMatrix * vec4(p,1.0);
          vWorld = (modelMatrix * vec4(p,1.0)).xyz;
          vUv = uv;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uSky;
        uniform vec3 uSun;
        varying vec3 vWorld;
        varying vec2 vUv;
        #include <fog_pars_fragment>
        void main(){
          vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
          if (n.y < 0.0) n = -n;
          vec3 V = normalize(cameraPosition - vWorld);
          float edge = abs(vUv.x - 0.5) * 2.0;
          vec3 col = mix(uDeep, uShallow, smoothstep(0.45, 0.98, edge));
          float flow = sin(vUv.y*0.55 - uTime*1.4 + sin(vUv.x*9.0)*1.5) * 0.5 + 0.5;
          float flow2 = sin(vUv.y*1.3 - uTime*2.1 + vUv.x*21.0) * 0.5 + 0.5;
          col += (flow*0.05 + flow2*0.03) * vec3(0.6,0.9,0.8);
          float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
          col = mix(col, uSky, fres*0.55);
          vec3 H = normalize(normalize(uSun) + V);
          float spec = pow(max(dot(n, H), 0.0), 90.0);
          col += vec3(1.0,0.95,0.8) * spec * 0.9;
          float foam = smoothstep(0.9, 1.0, edge) * (0.55 + 0.45*sin(vUv.y*2.2 + uTime*1.2 + vWorld.x*0.3));
          col = mix(col, vec3(0.92,0.96,0.92), foam*0.6);
          float alpha = mix(0.93, 0.62, smoothstep(0.8, 1.0, edge));
          gl_FragColor = vec4(col, alpha);
          #include <fog_fragment>
        }
      `,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.position.y = 0;
    this.mesh.renderOrder = 1;
    this.mesh.frustumCulled = false;
  }

  update(t: number) {
    this.mat.uniforms.uTime.value = t;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

/* -------------------------------- Cielo ------------------------------- */

export class Sky {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  clouds: THREE.Group;
  private cloudMat: THREE.MeshBasicMaterial;
  private cloudGeo: THREE.BufferGeometry;

  constructor(cloudCount: number) {
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x3a86d8) },
        uBottom: { value: new THREE.Color(0xbfe3f0) },
        uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3) },
        uSunCol: { value: new THREE.Color(0xfff0cf) },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uSunDir; uniform vec3 uSunCol;
        varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uBottom, uTop, pow(h, 0.55));
          float s = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
          col += uSunCol * (pow(s, 600.0) * 1.6 + pow(s, 12.0) * 0.28);
          if (vDir.y < 0.0) col = uBottom;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), this.mat);
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;

    this.clouds = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false });
    const parts: THREE.BufferGeometry[] = [];
    const offs: [number, number, number, number][] = [
      [0, 0, 0, 14],
      [14, -2, 3, 10],
      [-13, -2, -2, 11],
      [6, 3, -6, 9],
    ];
    offs.forEach(([x, y, z, r]) => {
      const g = new THREE.IcosahedronGeometry(r, 1);
      g.scale(1, 0.5, 1);
      g.translate(x, y, z);
      g.deleteAttribute('uv');
      parts.push(g.index ? g.toNonIndexed() : g);
    });
    const merged = new THREE.BufferGeometry();
    let total = 0;
    parts.forEach((p) => (total += p.getAttribute('position').count));
    const arr = new Float32Array(total * 3);
    let o = 0;
    parts.forEach((p) => {
      arr.set(p.getAttribute('position').array as Float32Array, o);
      o += p.getAttribute('position').count * 3;
    });
    merged.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    merged.computeVertexNormals();
    this.cloudGeo = merged;
    for (let i = 0; i < cloudCount; i++) {
      const m = new THREE.Mesh(merged, this.cloudMat);
      const a = (i / cloudCount) * Math.PI * 2 + i;
      const rad = 350 + (i % 4) * 90;
      m.position.set(Math.cos(a) * rad, 150 + (i % 3) * 30, Math.sin(a) * rad);
      m.scale.setScalar(1 + (i % 5) * 0.35);
      m.rotation.y = i;
      this.clouds.add(m);
    }
  }

  update(dt: number, camPos: THREE.Vector3) {
    this.mesh.position.copy(camPos);
    this.clouds.position.set(camPos.x, 0, camPos.z);
    this.clouds.rotation.y += dt * 0.004;
  }

  dispose() {
    (this.mesh.geometry as THREE.BufferGeometry).dispose();
    this.mat.dispose();
    this.cloudGeo.dispose();
    this.cloudMat.dispose();
  }
}

/* ---------------------------- Ambiente / luz ---------------------------- */

interface EnvKey {
  u: number;
  top: number;
  bottom: number;
  fog: number;
  sun: number;
  sunInt: number;
  hemiSky: number;
  hemiGround: number;
  hemiInt: number;
  elev: number;
  deep: number;
  shallow: number;
}

const KEYS: EnvKey[] = [
  { u: 0.0, top: 0x4a90d9, bottom: 0xcfe8ee, fog: 0xd3e8e6, sun: 0xfff0cf, sunInt: 2.1, hemiSky: 0xbfe0ff, hemiGround: 0x5b6b3c, hemiInt: 0.95, elev: 0.62, deep: 0x2c7c70, shallow: 0x8da266 },
  { u: 0.25, top: 0x2f86e0, bottom: 0xb2dcf0, fog: 0xc9e4ee, sun: 0xfff4dc, sunInt: 2.4, hemiSky: 0xc4e4ff, hemiGround: 0x5b6b3c, hemiInt: 1.0, elev: 0.85, deep: 0x27766d, shallow: 0x86a064 },
  { u: 0.5, top: 0x2e7fdc, bottom: 0xbfe4f5, fog: 0xd2e9f2, sun: 0xfff7e6, sunInt: 2.5, hemiSky: 0xc4e4ff, hemiGround: 0x5e6c3c, hemiInt: 1.0, elev: 1.0, deep: 0x2a7a72, shallow: 0x8aa266 },
  { u: 0.68, top: 0x4a86c8, bottom: 0xf0d9a8, fog: 0xe8dcc0, sun: 0xffdca0, sunInt: 2.2, hemiSky: 0xffe6c0, hemiGround: 0x6a5c38, hemiInt: 0.9, elev: 0.6, deep: 0x2d7468, shallow: 0x9aa460 },
  { u: 0.82, top: 0x5a78b8, bottom: 0xf5b06a, fog: 0xf0c79a, sun: 0xffb070, sunInt: 1.9, hemiSky: 0xffd2a0, hemiGround: 0x6a4c30, hemiInt: 0.85, elev: 0.3, deep: 0x2c6a62, shallow: 0xa09a5c },
  { u: 1.0, top: 0x3b4a9a, bottom: 0xff8a4a, fog: 0xf2a070, sun: 0xff7a3a, sunInt: 1.6, hemiSky: 0xffb890, hemiGround: 0x5a3c2c, hemiInt: 0.8, elev: 0.14, deep: 0x2a5a5c, shallow: 0xa58a58 },
];

const _a = new THREE.Color();
const _b = new THREE.Color();
function mix(ca: number, cb: number, t: number, out: THREE.Color) {
  _a.setHex(ca);
  _b.setHex(cb);
  out.copy(_a).lerp(_b, t);
}

export class Environment {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.Fog;
  sunDir = new THREE.Vector3(0.5, 0.6, 0.3);
  private u = 0;

  constructor(
    private scene: THREE.Scene,
    private sky: Sky,
    private water: Water,
    q: QualityCfg,
  ) {
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.hemi = new THREE.HemisphereLight(0xbfe0ff, 0x5b6b3c, 1);
    this.fog = new THREE.Fog(0xd3e8e6, q.fogNear, q.fogFar);
    scene.fog = this.fog;
    scene.add(this.sun, this.sun.target, this.hemi);
    this.configure(q);
  }

  configure(q: QualityCfg) {
    this.fog.near = q.fogNear;
    this.fog.far = q.fogFar;
    this.sun.castShadow = q.shadows;
    if (q.shadows) {
      const c = this.sun.shadow.camera;
      c.left = -50;
      c.right = 50;
      c.top = 50;
      c.bottom = -50;
      c.near = 1;
      c.far = 260;
      this.sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      this.sun.shadow.bias = -0.0007;
      this.sun.shadow.normalBias = 0.04;
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  /** u: avance 0..1 por el río. focus: punto alrededor del cual sigue la sombra */
  update(u: number, focus: THREE.Vector3, dt: number) {
    this.u += (u - this.u) * (1 - Math.exp(-dt * 0.8));
    const uu = clamp(this.u, 0, 1);
    let k0 = KEYS[0];
    let k1 = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) {
      if (uu >= KEYS[i].u && uu <= KEYS[i + 1].u) {
        k0 = KEYS[i];
        k1 = KEYS[i + 1];
        break;
      }
    }
    const t = k1.u === k0.u ? 0 : (uu - k0.u) / (k1.u - k0.u);
    const sk = this.sky.mat.uniforms;
    mix(k0.top, k1.top, t, sk.uTop.value);
    mix(k0.bottom, k1.bottom, t, sk.uBottom.value);
    mix(k0.sun, k1.sun, t, sk.uSunCol.value);
    mix(k0.fog, k1.fog, t, this.fog.color);
    mix(k0.sun, k1.sun, t, this.sun.color);
    mix(k0.hemiSky, k1.hemiSky, t, this.hemi.color);
    mix(k0.hemiGround, k1.hemiGround, t, this.hemi.groundColor);
    this.sun.intensity = lerp(k0.sunInt, k1.sunInt, t);
    this.hemi.intensity = lerp(k0.hemiInt, k1.hemiInt, t);
    const elev = lerp(k0.elev, k1.elev, t);
    const az = 2.2 + uu * 0.5;
    const ce = Math.sqrt(Math.max(0, 1 - elev * elev));
    this.sunDir.set(Math.cos(az) * ce, elev, Math.sin(az) * ce).normalize();
    sk.uSunDir.value.copy(this.sunDir);
    this.sun.position.copy(focus).addScaledVector(this.sunDir, 120);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
    const wu = this.water.mat.uniforms;
    mix(k0.deep, k1.deep, t, wu.uDeep.value);
    mix(k0.shallow, k1.shallow, t, wu.uShallow.value);
    wu.uSky.value.copy(sk.uBottom.value);
    wu.uSun.value.copy(this.sunDir);
    this.scene.background = null;
  }

  get night() {
    return clamp((this.u - 0.8) / 0.2, 0, 1);
  }
}
