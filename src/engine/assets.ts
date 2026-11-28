// Materiales reutilizables, texturas procedurales y utilidades de geometría.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const matCache = new Map<string, THREE.MeshLambertMaterial>();

export function mat(color: number, flat = true): THREE.MeshLambertMaterial {
  const key = `${color}|${flat}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, flatShading: flat });
    matCache.set(key, m);
  }
  return m;
}

const emissiveCache = new Map<string, THREE.MeshStandardMaterial>();
export function glowMat(color: number, intensity = 1.2): THREE.MeshStandardMaterial {
  const key = `${color}|${intensity}`;
  let m = emissiveCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.5, flatShading: true });
    emissiveCache.set(key, m);
  }
  return m;
}

export const vertexMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

/** Todos los materiales que dependen de sombras (para actualizar al cambiar de calidad) */
export function refreshMaterials() {
  matCache.forEach((m) => (m.needsUpdate = true));
  emissiveCache.forEach((m) => (m.needsUpdate = true));
  vertexMat.needsUpdate = true;
  terrainMat.needsUpdate = true;
}

export function paint(geo: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const n = g.getAttribute('position').count;
  const c = new THREE.Color(color);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

export function mergeAll(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const m = mergeGeometries(geos, false);
  if (!m) throw new Error('No se pudo combinar la geometría');
  m.computeVertexNormals();
  m.computeBoundingSphere();
  return m;
}

export function xform(
  geo: THREE.BufferGeometry,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  scl: [number, number, number] = [1, 1, 1],
): THREE.BufferGeometry {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scl),
  );
  geo.applyMatrix4(m);
  return geo;
}

/* ---------------------------- Texturas ---------------------------- */

const texCache = new Map<string, THREE.CanvasTexture>();

function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

export function plankTexture(base = '#b98a5a') {
  return canvasTex(`plank${base}`, 256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      g.fillStyle = `rgba(0,0,0,${0.06 + (i % 3) * 0.03})`;
      g.fillRect(0, y, 256, 32);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(0, y, 256, 2);
      for (let k = 0; k < 10; k++) {
        g.fillStyle = 'rgba(60,35,10,0.12)';
        g.fillRect(Math.random() * 256, y + 4 + Math.random() * 24, 20 + Math.random() * 60, 1);
      }
    }
  });
}

/** Franja inspirada en el sombrero vueltiao: rombos blancos y negros */
export function vueltiaoTexture() {
  return canvasTex('vueltiao', 256, 32, (g) => {
    g.fillStyle = '#16120f';
    g.fillRect(0, 0, 256, 32);
    g.fillStyle = '#f1e7cf';
    for (let x = 0; x < 256; x += 32) {
      g.beginPath();
      g.moveTo(x, 16);
      g.lineTo(x + 16, 4);
      g.lineTo(x + 32, 16);
      g.lineTo(x + 16, 28);
      g.closePath();
      g.fill();
      g.fillStyle = '#16120f';
      g.beginPath();
      g.moveTo(x + 16, 10);
      g.lineTo(x + 22, 16);
      g.lineTo(x + 16, 22);
      g.lineTo(x + 10, 16);
      g.closePath();
      g.fill();
      g.fillStyle = '#f1e7cf';
    }
    g.fillRect(0, 0, 256, 3);
    g.fillRect(0, 29, 256, 3);
  }, [3, 1]);
}

export function thatchTexture(base = '#b8893b') {
  return canvasTex(`thatch${base}`, 128, 128, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? '80,50,10' : '240,200,120'},0.25)`;
      g.beginPath();
      const x = Math.random() * 128;
      g.moveTo(x, 0);
      g.lineTo(x + (Math.random() - 0.5) * 6, 128);
      g.stroke();
    }
  });
}

export function signTexture(line1: string, line2: string, bg: string, fg: string) {
  const key = `sign${line1}${line2}${bg}`;
  return canvasTex(key, 512, 160, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = fg;
    g.lineWidth = 6;
    g.strokeRect(8, 8, 496, 144);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.font = 'bold 34px Georgia, serif';
    g.fillText(line1, 256, 62);
    g.font = 'bold 30px Georgia, serif';
    const words = line2.split(' ');
    const mid = Math.ceil(words.length / 2);
    const l1 = words.slice(0, mid).join(' ');
    const l2 = words.slice(mid).join(' ');
    if (l2) {
      g.fillText(l1, 256, 102);
      g.fillText(l2, 256, 138);
    } else g.fillText(l1, 256, 112);
  });
}

export function disposeAssets() {
  matCache.forEach((m) => m.dispose());
  emissiveCache.forEach((m) => m.dispose());
  texCache.forEach((t) => t.dispose());
  matCache.clear();
  emissiveCache.clear();
  texCache.clear();
}
