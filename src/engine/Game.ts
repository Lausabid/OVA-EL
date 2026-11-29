// Motor del juego: bucle, estado de jugador y barco, navegación, cámara, colisiones,
// carga progresiva de escenarios e interacciones. La lógica educativa vive en la UI (React).
import * as THREE from 'three';
import { clamp, damp, dampAngle, smoothstep, wrapAngle } from '../core/math';
import { input } from '../core/input';
import { audio } from '../core/audio';
import { speech } from '../core/speech';
import { pick } from '../content/dialogue';
import { STATIONS } from '../content/stations';
import {
  hudStore,
  isModuleDone,
  nextModule,
  nextStationIndex,
  openOverlay,
  progressStore,
  settingsStore,
  toast,
  uiStore,
} from '../core/state';
import { disposeAssets, refreshMaterials } from './assets';
import { createBoat, type Boat } from './boat';
import { createCharacter, type Character } from './character';
import { createPonchi, type Ponchi } from './companion';
import { Environment, Sky, Water } from './environment';
import { Barrier, Beam, Fauna, Guide, Wake } from './fx';
import { buildStartDock, buildStation, type StartDock, type StationScene } from './house';
import { QUALITY, QUALITY_ORDER, type QualityCfg, type QualityName } from './quality';
import { DECK, PIER, SLOT, river } from './river';
import { buildTile, TILE, type Circle, type Exclusion, type Tile } from './terrain';

type BoatState = 'moored' | 'free' | 'docking' | 'docked';

interface Interactable {
  label: string;
  enabled: boolean;
  run: () => void;
}

/** Velocidad de referencia del barco (m/s). Subida para que la navegación sea ágil, también en el teléfono. */
const MAX_SPEED = 30;
const WALK = 4.6;
const RUN = 9.2;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private q: QualityCfg;
  private water: Water;
  private sky: Sky;
  private env: Environment;
  private character: Character;
  private ponchi: Ponchi;
  private boat: Boat;
  private fauna: Fauna;
  private wake: Wake;
  private guide: Guide;
  private barrier: Barrier;
  private beam: Beam;
  private rope: THREE.Line;
  private ropeGeo = new THREE.BufferGeometry();

  private tiles = new Map<string, Tile>();
  private stations = new Map<number, StationScene>();
  private startDock: StartDock | null = null;
  private excl: Exclusion[] = [];

  private raf = 0;
  private last = 0;
  private t = 0;
  private running = false;
  private paused = false;
  private overlayOpen = false;
  private lowFpsSeconds = 0;
  private downgraded = false;
  private disposed = false;
  private ro: ResizeObserver;
  private pixelRatio = 1;
  private fpsAcc = 0;
  private fpsN = 0;
  private fps = 60;
  private fpsTimer = 0;
  private slowTime = 0;
  private fastTime = 0;

  // jugador
  private px = 0;
  private pz = 0;
  private py = 1.2;
  private ph = Math.PI;
  private aboard = false;
  private walkSpeed = 0;
  private stepT = 0;

  // barco
  private bx = 0;
  private bz = 0;
  private bh = 0;
  private bvx = 0;
  private bvz = 0;
  private bSpeed = 0;
  private yawRate = 0;
  private bState: BoatState = 'moored';
  private tied = true;
  private motorOn = false;
  private dockIdx = -1;
  private boatIdx = 0;
  private steerVis = 0;
  private throttleVis = 0;
  private dockAnim: { t: number; dur: number; fx: number; fz: number; fh: number; tx: number; tz: number; th: number } | null = null;
  private autopilot = false;
  private lastBump = 0;
  private arrived = new Set<number>();

  // cámara
  private yaw = Math.PI;
  private pitch = 0.4;
  private dist = 5.5;
  private camFocus = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private lastLook = 0;
  private insideMix = 0;

  // interacción / hud
  private cur: Interactable | null = null;
  private hudTimer = 0;
  private objTimer = 0;
  private objText = '';
  private objPos: THREE.Vector3 | null = null;
  private prevQ = false;
  private tileTimer = 0;
  private stationTimer = 0;
  private navSpeech = 0;
  private lastSpeechT = 0;
  private unsub: (() => void)[] = [];
  private loadedInitial = false;
  private tmpV = new THREE.Vector3();

  constructor(
    private canvas: HTMLCanvasElement,
    resumeStation: number,
  ) {
    const s = settingsStore.get();
    this.q = QUALITY[s.quality];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.q.antialias, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = this.q.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.q.maxPixelRatio);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.3, 1600);

    this.water = new Water(this.q.waterAcross);
    this.sky = new Sky(s.reducedMotion ? 0 : this.q.clouds);
    this.scene.add(this.water.mesh, this.sky.mesh, this.sky.clouds);
    this.env = new Environment(this.scene, this.sky, this.water, this.q);

    this.character = createCharacter();
    this.ponchi = createPonchi();
    this.boat = createBoat();
    this.scene.add(this.boat.group);
    this.fauna = new Fauna(this.scene, s.reducedMotion ? 0 : this.q.fauna);
    this.wake = new Wake(this.scene);
    this.guide = new Guide(this.scene);
    this.barrier = new Barrier(this.scene);
    this.beam = new Beam(this.scene);
    this.rope = new THREE.Line(this.ropeGeo, new THREE.LineBasicMaterial({ color: 0x8a6a3c }));
    this.rope.frustumCulled = false;
    this.scene.add(this.rope);

    this.computeExclusions();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);

    this.initWorld(resumeStation);
    this.bindPointer();
    this.unsub.push(
      uiStore.subscribe(() => {
        const u = uiStore.get();
        this.paused = u.overlay !== null || u.screen !== 'game';
        this.overlayOpen = u.overlay !== null;
        input.enabled = !this.paused;
        if (this.paused) input.clear();
      }),
      settingsStore.subscribe(() => this.onSettings()),
      progressStore.subscribe(() => {
        this.objTimer = 0;
      }),
    );
  }

  /* ----------------------------- Inicio ----------------------------- */

  private computeExclusions() {
    const st = river.start;
    const add = (lx: number, lz: number, r: number) => {
      const w = river.toWorld(st, lx, lz);
      this.excl.push({ x: w.x, z: w.z, r });
    };
    for (let z = 14; z <= 40; z += 4) add(0, z, 7);
    add(-9, 29, 8);
    add(7, 27, 5);
    const sp = river.spawnPoint();
    this.excl.push({ x: sp.x, z: sp.z, r: 9 });
  }

  private initWorld(resume: number) {
    this.startDock = buildStartDock(river.start);
    this.scene.add(this.startDock.group);
    if (resume < 0) {
      const slot = river.toWorld(river.start, 0, 2.9);
      this.bx = slot.x;
      this.bz = slot.z;
      this.bh = river.headingAt(river.start.i);
      this.bState = 'moored';
      this.tied = true;
      this.dockIdx = -1;
      const sp = river.spawnPoint();
      this.px = sp.x;
      this.pz = sp.z;
      const pier = river.toWorld(river.start, 0, PIER.z0 + 6);
      this.ph = Math.atan2(pier.x - sp.x, pier.z - sp.z);
      this.yaw = this.ph;
      this.aboard = false;
      this.py = river.heightAt(sp.x, sp.z);
      // la mascota empieza junto a la protagonista
      this.ponchi.group.position.set(sp.x + 1.2, this.py, sp.z - 1.2);
      this.scene.add(this.ponchi.group, this.character.group);
      this.character.group.position.set(this.px, this.py, this.pz);
      this.boatTo(this.bx, this.bz, this.bh);
      this.camFocus.set(this.px, this.py + 1.3, this.pz);
    } else {
      const sc = this.ensureStation(resume);
      const slot = river.toWorld(sc.place, SLOT.x, SLOT.z);
      this.bx = slot.x;
      this.bz = slot.z;
      this.bh = river.headingAt(sc.place.i);
      this.bState = 'docked';
      this.tied = true;
      this.dockIdx = resume;
      this.arrived.add(resume);
      this.scene.add(this.ponchi.group, this.character.group);
      this.boatTo(this.bx, this.bz, this.bh);
      this.board(true);
      this.yaw = this.bh;
      this.camFocus.set(this.bx, 1.2, this.bz);
    }
    this.boatIdx = river.nearest(this.bx, this.bz).i;
    this.camera.position.copy(this.camFocus);
    this.camPos.copy(this.camFocus);
    this.updateBarrier();
    this.objTimer = 0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    input.attach();
    audio.init();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  /* ---------------------------- Utilidades ---------------------------- */

  private resize() {
    const p = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, p.clientWidth);
    const h = Math.max(1, p.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private say(text: string, interrupt = false) {
    if (speech.say(text, 'Ponchi', interrupt)) this.lastSpeechT = this.t;
  }

  private onSettings() {
    const name = settingsStore.get().quality;
    if (name !== this.q.name) this.applyQuality(name);
  }

  private applyQuality(name: QualityName) {
    this.q = QUALITY[name];
    this.renderer.shadowMap.enabled = this.q.shadows;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.q.maxPixelRatio);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.resize();
    this.env.configure(this.q);
    refreshMaterials();
    this.tiles.forEach((t) => {
      t.group.removeFromParent();
      t.dispose();
    });
    this.tiles.clear();
    this.fauna.dispose();
    this.fauna = new Fauna(this.scene, settingsStore.get().reducedMotion ? 0 : this.q.fauna);
    this.stations.forEach((sc) => sc.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.castShadow = this.q.shadows && m.castShadow;
    }));
  }

  private boatTo(x: number, z: number, h: number) {
    this.boat.group.position.set(x, 0, z);
    this.boat.group.rotation.y = h;
  }

  private ensureStation(i: number): StationScene {
    let sc = this.stations.get(i);
    if (!sc) {
      sc = buildStation(i, STATIONS[i], river.stations[i]);
      this.stations.set(i, sc);
      this.scene.add(sc.group);
      sc.group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.receiveShadow = this.q.shadows;
      });
    }
    return sc;
  }

  private focusPoint(out: THREE.Vector3) {
    if (this.aboard) out.set(this.bx, 0, this.bz);
    else out.set(this.px, this.py, this.pz);
    return out;
  }

  /* --------------------------- Plataformas --------------------------- */

  private platformAt(wx: number, wz: number) {
    for (const sc of this.stations.values()) {
      const l = river.toLocal(sc.place, wx, wz);
      if (l.x >= DECK.x0 && l.x <= DECK.x1 && l.z >= DECK.z0 && l.z <= DECK.z1) return { kind: 'deck' as const, sc, lx: l.x, lz: l.z };
    }
    if (this.startDock) {
      const l = river.toLocal(this.startDock.place, wx, wz);
      if (l.x >= PIER.x0 && l.x <= PIER.x1 && l.z >= PIER.z0 && l.z <= PIER.z1) return { kind: 'pier' as const, sc: null, lx: l.x, lz: l.z };
    }
    return null;
  }

  private resolveWalk(nx: number, nz: number, r = 0.35): { x: number; z: number; y: number } | null {
    const p = this.platformAt(nx, nz);
    if (p) {
      if (p.kind === 'deck' && p.sc) {
        let lx = p.lx;
        let lz = p.lz;
        for (const b of p.sc.colliders) {
          const cx = clamp(lx, b.x0, b.x1);
          const cz = clamp(lz, b.z0, b.z1);
          const dx = lx - cx;
          const dz = lz - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 > 1e-6) {
              const d = Math.sqrt(d2);
              lx = cx + (dx / d) * r;
              lz = cz + (dz / d) * r;
            } else {
              const l = lx - b.x0;
              const rr = b.x1 - lx;
              const tt = lz - b.z0;
              const bb = b.z1 - lz;
              const m = Math.min(l, rr, tt, bb);
              if (m === l) lx = b.x0 - r;
              else if (m === rr) lx = b.x1 + r;
              else if (m === tt) lz = b.z0 - r;
              else lz = b.z1 + r;
            }
          }
        }
        if (lx < DECK.x0 || lx > DECK.x1 || lz < DECK.z0 || lz > DECK.z1) return null;
        const w = river.toWorld(p.sc.place, lx, lz);
        return { x: w.x, z: w.z, y: DECK.y };
      }
      const h = river.heightAt(nx, nz);
      return { x: nx, z: nz, y: Math.max(PIER.y, h) };
    }
    const h = river.heightAt(nx, nz);
    if (h < 0.12) return null;
    let x = nx;
    let z = nz;
    for (const t of this.tiles.values()) {
      if (Math.abs(t.tx * TILE + TILE / 2 - x) > TILE && Math.abs(t.tz * TILE + TILE / 2 - z) > TILE) continue;
      for (const c of t.colliders as Circle[]) {
        const dx = x - c.x;
        const dz = z - c.z;
        const rr = c.r + r;
        const d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          x = c.x + (dx / d) * rr;
          z = c.z + (dz / d) * rr;
        }
      }
    }
    return { x, z, y: h };
  }

  private insideStation(): StationScene | null {
    for (const sc of this.stations.values()) {
      const l = river.toLocal(sc.place, this.px, this.pz);
      const b = sc.inside;
      if (l.x > b.x0 && l.x < b.x1 && l.z > b.z0 && l.z < b.z1) return sc;
    }
    return null;
  }

  /* ----------------------------- Embarque ----------------------------- */

  private board(silent = false) {
    this.aboard = true;
    this.character.mode = 'sit';
    this.character.group.removeFromParent();
    this.boat.body.add(this.character.group);
    this.character.group.position.copy(this.boat.seat);
    this.character.group.rotation.set(0, 0, 0);
    this.ponchi.group.removeFromParent();
    this.boat.body.add(this.ponchi.group);
    this.ponchi.group.position.copy(this.boat.pet);
    this.ponchi.group.rotation.set(0, 0, 0);
    this.ponchi.sitting = true;
    this.character.setBook(false);
    if (!silent) audio.sfx('splash');
    this.objTimer = 0;
  }

  private disembark() {
    const place = this.dockIdx >= 0 ? river.stations[this.dockIdx] : river.start;
    const lz = this.dockIdx >= 0 ? 6.9 : PIER.z0 + 1.6;
    const w = river.toWorld(place, this.dockIdx >= 0 ? 0 : 0.0, lz);
    this.aboard = false;
    this.character.mode = 'stand';
    this.character.group.removeFromParent();
    this.scene.add(this.character.group);
    this.ponchi.group.removeFromParent();
    this.scene.add(this.ponchi.group);
    this.ponchi.sitting = false;
    this.px = w.x;
    this.pz = w.z;
    this.py = this.dockIdx >= 0 ? DECK.y : PIER.y;
    this.character.group.position.set(this.px, this.py, this.pz);
    const l = river.toWorld(place, 0, this.dockIdx >= 0 ? 11 : PIER.z1);
    this.ph = Math.atan2(l.x - w.x, l.z - w.z);
    this.character.group.rotation.y = this.ph;
    this.yaw = this.ph;
    const side = river.toWorld(place, 1.4, lz);
    this.ponchi.group.position.set(side.x, this.py, side.z);
    audio.sfx('step');
    this.objTimer = 0;
  }

  private boardingPoint() {
    if (this.dockIdx >= 0) return river.toWorld(river.stations[this.dockIdx], 0, 6.3);
    return river.toWorld(river.start, 0, PIER.z0 + 1.2);
  }

  private bollardWorld(): { x: number; z: number; y: number } {
    if (this.dockIdx >= 0) {
      const place = river.stations[this.dockIdx];
      const bow = this.tmpV.set(0, 0, 2.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.bh);
      const bl = river.toLocal(place, this.bx + bow.x, this.bz + bow.z);
      const lx = bl.x < 0 ? -3.6 : 3.6;
      const w = river.toWorld(place, lx, DECK.z0 + 0.45);
      return { x: w.x, z: w.z, y: DECK.y + 1.0 };
    }
    const w = river.toWorld(river.start, this.startDock!.bollard.lx, this.startDock!.bollard.lz);
    return { x: w.x, z: w.z, y: PIER.y + 0.7 };
  }

  /* ------------------------------ Acciones ------------------------------ */

  private canDockInfo() {
    const next = nextStationIndex();
    let best: { idx: number; dist: number } | null = null;
    for (const [idx, sc] of this.stations) {
      if (idx > next) continue;
      const slot = river.toWorld(sc.place, SLOT.x, SLOT.z);
      const d = Math.hypot(this.bx - slot.x, this.bz - slot.z);
      if (!best || d < best.dist) best = { idx, dist: d };
    }
    return best;
  }

  private beginDock(idx: number) {
    const sc = this.stations.get(idx);
    if (!sc) return;
    const slot = river.toWorld(sc.place, SLOT.x, SLOT.z);
    this.dockAnim = { t: 0, dur: 1.9, fx: this.bx, fz: this.bz, fh: this.bh, tx: slot.x, tz: slot.z, th: river.headingAt(sc.place.i) };
    this.bState = 'docking';
    this.motorOn = false;
    this.autopilot = false;
    this.dockIdx = idx;
    audio.sfx('dock');
  }

  private depart() {
    const idx = this.dockIdx;
    const place = river.stations[idx];
    this.bState = 'free';
    this.tied = false;
    this.motorOn = true;
    this.bSpeed = 5;
    const fwd = this.tmpV.set(Math.sin(this.bh), 0, Math.cos(this.bh));
    this.bvx = fwd.x * 5 - place.lx * 1.6;
    this.bvz = fwd.z * 5 - place.lz * 1.6;
    this.dockIdx = -2;
    audio.sfx('engine');
    audio.sfx('rope');
    this.say(pick('navStart'), true);
    this.objTimer = 0;
  }

  private computeInteract(): Interactable | null {
    const st = this.bState;
    const next = nextStationIndex();
    if (this.aboard) {
      if (st === 'free') {
        if (!this.motorOn) {
          return {
            label: 'Encender el motor',
            enabled: true,
            run: () => {
              this.motorOn = true;
              audio.sfx('engine');
              this.say('Motor encendido. Avanza y sigue la ruta luminosa.', true);
            },
          };
        }
        const d = this.canDockInfo();
        if (d && d.dist < 14) {
          const ok = Math.abs(this.bSpeed) < 9;
          return {
            label: ok ? `Atracar en la casa ${d.idx + 1}` : 'Reduce la velocidad para atracar',
            enabled: ok,
            run: () => this.beginDock(d.idx),
          };
        }
        return null;
      }
      if (st === 'docked') {
        const done = this.dockIdx >= 0 && progressStore.get().completedStations.includes(this.dockIdx);
        const last = this.dockIdx === STATIONS.length - 1;
        if (done && !last) {
          return { label: 'Zarpar hacia la siguiente estación', enabled: true, run: () => this.depart() };
        }
        if (done && last) {
          return { label: 'Desembarcar', enabled: true, run: () => this.disembark() };
        }
        return { label: 'Desembarcar y entrar a la casa', enabled: true, run: () => this.disembark() };
      }
      return null;
    }
    // a pie
    const cands: { d: number; it: Interactable }[] = [];
    if (this.bState === 'moored' && this.tied && this.dockIdx === -1) {
      const b = this.bollardWorld();
      const d = Math.hypot(this.px - b.x, this.pz - b.z);
      if (d < 2.6) {
        cands.push({
          d,
          it: {
            label: 'Desamarrar el barco',
            enabled: true,
            run: () => {
              this.tied = false;
              this.bState = 'free';
              audio.sfx('rope');
              this.objTimer = 0;
            },
          },
        });
      }
    }
    if (this.bState === 'docked' || this.bState === 'moored' || (this.bState === 'free' && this.dockIdx === -1)) {
      const bp = this.boardingPoint();
      const d = Math.hypot(this.px - bp.x, this.pz - bp.z);
      if (d < 3.4) {
        const blocked = this.tied && this.dockIdx === -1;
        cands.push({
          d: d + 0.01,
          it: {
            label: blocked ? 'Primero desamarra el barco en el bolardo' : 'Subir al barco',
            enabled: !blocked,
            run: () => this.board(),
          },
        });
      }
    }
    const here = this.insideDeck();
    if (here) {
      const def = STATIONS[here.index];
      const p = progressStore.get();
      here.spots.forEach((sp, k) => {
        const w = river.toWorld(here.place, sp.lx, sp.lz);
        const d = Math.hypot(this.px - w.x, this.pz - w.z);
        if (d > 2.1) return;
        const mod = def.modules[k];
        const done = isModuleDone(mod.id, p);
        const prevDone = def.modules.slice(0, k).every((m) => isModuleDone(m.id, p));
        const unlocked = here.index <= next;
        cands.push({
          d,
          it: {
            label: done ? `${mod.name} · completado` : prevDone && unlocked ? mod.name : `Antes completa: ${def.modules[k - 1]?.name ?? 'la estación anterior'}`,
            enabled: !done && prevDone && unlocked,
            run: () => {
              audio.sfx('page');
              input.clear();
              openOverlay({ type: 'module', station: here.index, moduleId: mod.id });
            },
          },
        });
      });
    }
    cands.sort((a, b) => a.d - b.d);
    return cands[0]?.it ?? null;
  }

  private insideDeck(): StationScene | null {
    for (const sc of this.stations.values()) {
      const l = river.toLocal(sc.place, this.px, this.pz);
      if (l.x >= DECK.x0 - 0.5 && l.x <= DECK.x1 + 0.5 && l.z >= DECK.z0 - 0.5 && l.z <= DECK.z1 + 0.5) return sc;
    }
    return null;
  }

  /* ------------------------------- Bucle ------------------------------- */

  private frame = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.frame);
    // Tope de fotogramas: en equipos sencillos 30 estables rinden mejor que 60 entrecortados.
    // Con un panel abierto (la escena queda tapada) se dibuja muy poco para ahorrar batería.
    const cap = this.overlayOpen ? 12 : this.q.maxFps;
    if (cap < 60 && now - this.last < 1000 / cap - 2) return;
    const dt = Math.min(0.05, Math.max(0.0001, (now - this.last) / 1000));
    this.last = now;
    this.t += dt;
    this.measureFps(dt);
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private measureFps(dt: number) {
    this.fpsAcc += dt;
    this.fpsN++;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 1) {
      this.fps = this.fpsN / this.fpsAcc;
      this.fpsAcc = 0;
      this.fpsN = 0;
      this.fpsTimer = 0;
      // El tiempo con un panel abierto (render reducido a propósito) no cuenta para medir la fluidez
      if (this.overlayOpen) {
        this.slowTime = 0;
        this.fastTime = 0;
        this.lowFpsSeconds = 0;
        return;
      }
      // resolución adaptable
      const max = Math.min(window.devicePixelRatio || 1, this.q.maxPixelRatio);
      const target = this.q.maxFps >= 60 ? 56 : this.q.maxFps - 4;
      const slow = this.fps < Math.min(38, this.q.maxFps - 6);
      if (slow) {
        this.slowTime++;
        this.fastTime = 0;
      } else if (this.fps > target) {
        this.fastTime++;
        this.slowTime = 0;
      } else {
        this.slowTime = 0;
        this.fastTime = 0;
      }
      if (this.slowTime >= 2 && this.pixelRatio > this.q.minPixelRatio) {
        this.pixelRatio = Math.max(this.q.minPixelRatio, this.pixelRatio - 0.15);
        this.renderer.setPixelRatio(this.pixelRatio);
        this.resize();
        this.slowTime = 0;
      } else if (this.fastTime >= 5 && this.pixelRatio < max) {
        this.pixelRatio = Math.min(max, this.pixelRatio + 0.1);
        this.renderer.setPixelRatio(this.pixelRatio);
        this.resize();
        this.fastTime = 0;
      }
      // Si ya está en la resolución mínima y aún así no fluye, baja un nivel gráfico (una sola vez por sesión)
      if (slow && this.pixelRatio <= this.q.minPixelRatio + 0.01) this.lowFpsSeconds++;
      else this.lowFpsSeconds = 0;
      if (this.lowFpsSeconds >= 6 && !this.downgraded && this.loadedInitial) {
        const i = QUALITY_ORDER.indexOf(this.q.name);
        if (i >= 0 && i < QUALITY_ORDER.length - 1) {
          this.downgraded = true;
          settingsStore.set({ quality: QUALITY_ORDER[i + 1] });
          toast('Ajusté los gráficos para que el juego fluya mejor en este dispositivo.');
        }
        this.lowFpsSeconds = 0;
      }
    }
  }

  private update(dt: number) {
    const t = this.t;
    const look = input.consumeLook();
    const s = settingsStore.get();

    // --- streaming ---
    this.streamTiles();
    this.stationTimer -= dt;
    if (this.stationTimer <= 0) {
      this.stationTimer = 0.4;
      this.streamStations();
    }

    if (!this.paused && this.loadedInitial) {
      this.handleInput(dt, look, s.navAssist);
    } else if (look.dx || look.dy) {
      this.applyLook(look);
    }

    // --- visuales del personaje ---
    const walking = !this.aboard ? this.walkSpeed / RUN : 0;
    this.character.update(dt, t, walking, this.steerVis);
    this.ponchi.update(dt, t, this.aboard ? 0 : this.ponchiSpeed, this.t - this.lastSpeechT < 3);
    if (!this.aboard) {
      this.character.group.position.set(this.px, this.py, this.pz);
      this.character.group.rotation.y = this.ph;
    }
    this.boat.update(dt, t, { speed: this.bSpeed, steer: this.steerVis, throttle: this.throttleVis, motorOn: this.motorOn, turn: this.yawRate });
    this.boatTo(this.bx, this.bz, this.bh);
    this.updateRope();

    // --- cámara ---
    this.updateCamera(dt);

    // --- mundo ---
    const focus = this.focusPoint(this.tmpV);
    const prog = this.progressU();
    this.env.update(prog, focus, dt);
    audio.setNight(this.env.night);
    this.sky.update(dt, this.camera.position);
    this.water.update(s.reducedMotion ? t * 0.35 : t);
    this.fauna.update(dt, t, focus, this.boatIdx);
    this.wake.emit(this.bx, this.bz, this.bh, this.bState === 'free' && this.aboard ? this.bSpeed : 0, dt);
    this.wake.update(dt);
    this.barrier.update(t);
    this.beam.update(t);

    // estaciones: estado de marcadores
    const p = progressStore.get();
    const next = nextStationIndex(p);
    this.stations.forEach((sc) => {
      const def = STATIONS[sc.index];
      let activeSet = false;
      const sp = def.modules.map((m) => {
        const done = isModuleDone(m.id, p);
        const active = !done && !activeSet && sc.index <= next;
        if (!done) activeSet = true;
        return { done, active };
      });
      sc.update(t, { spots: sp, target: sc.index === next && !(this.aboard === false && this.bState === 'docked' && this.dockIdx === sc.index) });
      const inside = !this.aboard && this.insideStation() === sc;
      sc.setRoofVisible(!inside);
    });

    // guía luminosa
    const sailing = this.aboard && this.bState === 'free' && this.motorOn;
    if (next < STATIONS.length) {
      const target = river.stations[next];
      this.guide.update(t, this.boatIdx, target.i, target.side, sailing);
    } else this.guide.update(t, 0, 0, 1, false);

    // objetivo y HUD
    this.objTimer -= dt;
    if (this.objTimer <= 0) {
      this.objTimer = 0.3;
      this.computeObjective();
    }
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = this.q.maxFps < 60 ? 0.2 : 0.1;
      this.updateHud();
    }
    if (this.loadedInitial && !uiStore.get().ready) uiStore.set({ ready: true, loading: 1 });
  }

  private progressU() {
    if (this.aboard || this.bState !== 'moored') return this.aboard ? this.boatIdx / (river.N - 1) : river.nearestNear(this.px, this.pz, this.boatIdx, 80).i / (river.N - 1);
    return river.nearestNear(this.px, this.pz, this.boatIdx, 80).i / (river.N - 1);
  }

  /* ------------------------------- Entrada ------------------------------- */

  private applyLook(look: { dx: number; dy: number; zoom: number }) {
    if (look.dx || look.dy) this.lastLook = this.t;
    this.yaw -= look.dx * 0.0055;
    this.pitch = clamp(this.pitch + look.dy * 0.004, 0.12, 1.25);
    this.dist = clamp(this.dist + look.zoom * 0.006, 3.2, this.aboard ? 16 : 9);
  }

  private handleInput(dt: number, look: { dx: number; dy: number; zoom: number }, navAssist: boolean) {
    this.applyLook(look);
    const mv = input.move();
    const q = input.keys.has('q');
    const qEdge = q && !this.prevQ;
    this.prevQ = q;

    // acción contextual
    this.cur = this.computeInteract();
    if (input.consumeAction() && this.cur && this.cur.enabled) {
      this.cur.run();
      audio.sfx('click');
    } else if (qEdge && this.aboard && this.bState === 'docked') {
      this.disembark();
    }
    if (input.keys.has('t') && navAssist && this.aboard && this.bState === 'free' && this.motorOn) {
      input.keys.delete('t');
      this.toggleAutopilot();
    }

    if (this.aboard) this.updateBoat(dt, mv, navAssist);
    else this.updateWalk(dt, mv);

    if (this.bState === 'docking' && this.dockAnim) {
      const a = this.dockAnim;
      a.t += dt;
      const k = clamp(a.t / a.dur, 0, 1);
      const e = k * k * (3 - 2 * k);
      this.bx = a.fx + (a.tx - a.fx) * e;
      this.bz = a.fz + (a.tz - a.fz) * e;
      this.bh = a.fh + wrapAngle(a.th - a.fh) * e;
      this.bSpeed = damp(this.bSpeed, 0, 4, dt);
      if (k >= 1) {
        this.bState = 'docked';
        this.tied = true;
        this.dockAnim = null;
        this.bSpeed = 0;
        this.bvx = this.bvz = 0;
        audio.sfx('rope');
        const idx = this.dockIdx;
        if (!this.arrived.has(idx)) {
          this.arrived.add(idx);
          this.say(STATIONS[idx].arrive, true);
        }
        this.objTimer = 0;
      }
    }

    // sonido de motor / agua
    audio.setMotor(this.aboard && this.motorOn && this.bState !== 'docked', Math.abs(this.bSpeed) / MAX_SPEED);
    audio.setWater(this.aboard ? Math.abs(this.bSpeed) / MAX_SPEED : 0);
  }

  private toggleAutopilot() {
    this.autopilot = !this.autopilot;
    toast(this.autopilot ? 'Piloto asistido activado' : 'Piloto asistido desactivado');
  }

  setAutopilot(v: boolean) {
    if (v !== this.autopilot && this.aboard && this.bState === 'free' && this.motorOn) this.toggleAutopilot();
    else if (!v) this.autopilot = false;
  }
  isAutopilot() {
    return this.autopilot;
  }

  /* ---------------------------- A pie (Lía) ---------------------------- */

  private updateWalk(dt: number, mv: { x: number; y: number }) {
    const m = Math.hypot(mv.x, mv.y);
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const dx = sinY * mv.y + -cosY * mv.x;
    const dz = cosY * mv.y + sinY * mv.x;
    const speedTarget = m > 0.05 ? (input.run ? RUN : WALK) * Math.min(1, m) : 0;
    this.walkSpeed = damp(this.walkSpeed, speedTarget, 12, dt);
    if (m > 0.05) {
      const dir = Math.atan2(dx, dz);
      this.ph = dampAngle(this.ph, dir, 12, dt);
      const stepLen = this.walkSpeed * dt;
      const nx = this.px + (dx / m) * stepLen;
      const nz = this.pz + (dz / m) * stepLen;
      let r = this.resolveWalk(nx, nz);
      if (!r) r = this.resolveWalk(nx, this.pz);
      if (!r) r = this.resolveWalk(this.px, nz);
      if (r) {
        this.px = r.x;
        this.pz = r.z;
        this.py = damp(this.py, r.y, 14, dt);
      }
      this.stepT += dt * (this.walkSpeed > 6.5 ? 4 : 2.8);
      if (this.stepT >= 1) {
        this.stepT = 0;
        audio.sfx('step');
      }
    } else {
      const g = this.resolveWalk(this.px, this.pz);
      if (g) this.py = damp(this.py, g.y, 14, dt);
    }
    // Ponchi sigue a la protagonista
    const pg = this.ponchi.group;
    const bx = this.px - Math.sin(this.ph) * 1.6 + Math.cos(this.ph) * 0.9;
    const bz = this.pz - Math.cos(this.ph) * 1.6 - Math.sin(this.ph) * 0.9;
    const dxp = bx - pg.position.x;
    const dzp = bz - pg.position.z;
    const dp = Math.hypot(dxp, dzp);
    if (dp > 12) {
      pg.position.set(this.px + 1, this.py, this.pz + 1);
    } else if (dp > 0.5) {
      const sp = Math.min(dp * 2.2, RUN * 1.1);
      const nx = pg.position.x + (dxp / dp) * sp * dt;
      const nz = pg.position.z + (dzp / dp) * sp * dt;
      const r = this.resolveWalk(nx, nz, 0.3);
      if (r) {
        pg.position.x = r.x;
        pg.position.z = r.z;
        pg.position.y = damp(pg.position.y, r.y, 12, dt);
        pg.rotation.y = dampAngle(pg.rotation.y, Math.atan2(dxp, dzp), 8, dt);
      }
      this.ponchi.sitting = false;
      this.ponchiSpeed = sp / RUN;
    } else this.ponchiSpeed = 0;
  }
  private ponchiSpeed = 0;

  /* ------------------------------ Barco ------------------------------ */

  private updateBoat(dt: number, mvIn: { x: number; y: number }, navAssist: boolean) {
    if (this.bState !== 'free') {
      this.steerVis = damp(this.steerVis, 0, 6, dt);
      this.throttleVis = 0;
      this.yawRate = damp(this.yawRate, 0, 6, dt);
      return;
    }
    let mv = mvIn;
    const userMoved = Math.abs(mvIn.x) > 0.1 || Math.abs(mvIn.y) > 0.1;
    if (this.autopilot && (!navAssist || userMoved || input.brake)) this.autopilot = false;
    if (this.autopilot) mv = this.autopilotInput();
    const nrst = river.nearestNear(this.bx, this.bz, this.boatIdx, 60);
    this.boatIdx = nrst.i;

    const throttle = this.motorOn ? mv.y : 0;
    const steer = mv.x;
    this.steerVis = damp(this.steerVis, steer, 7, dt);
    this.throttleVis = damp(this.throttleVis, throttle, 6, dt);

    const fx = Math.sin(this.bh);
    const fz = Math.cos(this.bh);
    const rx = -fz;
    const rz = fx;
    let vF = this.bvx * fx + this.bvz * fz;
    let vR = this.bvx * rx + this.bvz * rz;

    let acc = 0;
    // Motor más potente y menos fricción: el barco acelera rápido y llega a ≈ 80 km/h
    if (throttle > 0) acc = 17 * throttle * (1 - Math.max(0, vF) / MAX_SPEED);
    else if (throttle < 0) acc = 9 * throttle * (1 + Math.min(0, vF) / 8);
    vF += acc * dt;
    vF *= Math.exp(-(this.motorOn && throttle === 0 ? 0.6 : 0.2) * dt);
    if (input.brake) vF *= Math.exp(-3.6 * dt);
    // Frenado suave al acercarse a la casa que toca: evita pasarse de largo con tanta velocidad
    if (!this.autopilot && vF > 8) {
      const nd = this.canDockInfo();
      if (nd && nd.idx === nextStationIndex() && nd.dist < 50) vF *= Math.exp(-1.8 * (1 - nd.dist / 50) * dt);
    }
    vR *= Math.exp(-2.4 * dt);

    const sgn = vF >= 0 ? 1 : -1;
    const turnMax = 1.5 - 0.65 * Math.min(1, Math.abs(vF) / MAX_SPEED);
    const target = -steer * turnMax * clamp(Math.abs(vF) / 3, 0, 1) * sgn;
    this.yawRate = damp(this.yawRate, target, 4.2, dt);
    this.bh += this.yawRate * dt;

    const nfx = Math.sin(this.bh);
    const nfz = Math.cos(this.bh);
    this.bvx = nfx * vF + -nfz * vR;
    this.bvz = nfz * vF + nfx * vR;
    this.bSpeed = vF;
    let nx = this.bx + this.bvx * dt;
    let nz = this.bz + this.bvz * dt;

    // colisión con cubiertas y muelle (círculos a proa y popa)
    const circles = [1.5, -1.5];
    for (const off of circles) {
      const cxw = nx + nfx * off;
      const czw = nz + nfz * off;
      const hit = this.boatObstacle(cxw, czw, 1.15);
      if (hit) {
        nx += hit.x;
        nz += hit.z;
        this.bump(hit.mag);
      }
    }
    // orillas
    const n2 = river.nearestNear(nx, nz, this.boatIdx, 60);
    const limit = river.w[n2.i] - 2.0;
    if (Math.abs(n2.lat) > limit) {
      const over = Math.abs(n2.lat) - limit;
      const sgnL = n2.lat > 0 ? 1 : -1;
      nx -= river.rx[n2.i] * sgnL * over;
      nz -= river.rz[n2.i] * sgnL * over;
      const vn = this.bvx * river.rx[n2.i] * sgnL + this.bvz * river.rz[n2.i] * sgnL;
      if (vn > 0) {
        this.bvx -= river.rx[n2.i] * sgnL * vn * 1.4;
        this.bvz -= river.rz[n2.i] * sgnL * vn * 1.4;
        this.bump(vn);
      }
    }
    // límite por estación obligatoria
    const next = nextStationIndex();
    const limitS = next < STATIONS.length ? river.s[river.stations[next].i] + 16 : river.length - 14;
    const n3 = river.nearestNear(nx, nz, n2.i, 40);
    if (n3.s > limitS) {
      const over = n3.s - limitS;
      nx -= river.tx[n3.i] * over;
      nz -= river.tz[n3.i] * over;
      const vt = this.bvx * river.tx[n3.i] + this.bvz * river.tz[n3.i];
      if (vt > 0) {
        this.bvx -= river.tx[n3.i] * vt;
        this.bvz -= river.tz[n3.i] * vt;
        this.bSpeed *= 0.5;
      }
      if (this.t - this.navSpeech > 8) {
        this.navSpeech = this.t;
        if (next < STATIONS.length) {
          toast(`Debes completar la Estación ${next + 1} antes de continuar`);
        } else toast('Has llegado al final del río');
      }
    }
    if (n3.i < 8) {
      const over = river.s[8] - n3.s;
      nx += river.tx[n3.i] * over;
      nz += river.tz[n3.i] * over;
    }
    this.bx = nx;
    this.bz = nz;

    // aviso de proximidad con voz (no repetitivo)
    const info = this.canDockInfo();
    if (info && info.dist < 40 && info.idx === next && !this.arrived.has(info.idx) && this.t - this.navSpeech > 14 && this.t - this.lastSpeechT > 6) {
      this.navSpeech = this.t;
    }
    // piloto: atraque automático
    if (this.autopilot && info && info.dist < 5 && Math.abs(this.bSpeed) < 5) {
      this.beginDock(info.idx);
    }
  }

  private bump(mag: number) {
    if (this.t - this.lastBump > 1.2 && mag > 0.6) {
      this.lastBump = this.t;
      audio.sfx('dock');
      if (this.t - this.navSpeech > 10) {
        this.navSpeech = this.t;
      }
    }
  }

  /** Devuelve un vector de corrección (sale del obstáculo) si el círculo choca con cubiertas/muelle */
  private boatObstacle(x: number, z: number, r: number): { x: number; z: number; mag: number } | null {
    let out: { x: number; z: number; mag: number } | null = null;
    const test = (place: typeof river.start, x0: number, x1: number, z0: number, z1: number) => {
      const l = river.toLocal(place, x, z);
      const cx = clamp(l.x, x0, x1);
      const cz = clamp(l.z, z0, z1);
      let dx = l.x - cx;
      let dz = l.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) return;
      let push: number;
      if (d2 < 1e-6) {
        dx = 0;
        dz = -1;
        push = r;
      } else {
        const d = Math.sqrt(d2);
        push = r - d;
        dx /= d;
        dz /= d;
      }
      // al mundo (rotación)
      const c = Math.cos(place.yaw);
      const s = Math.sin(place.yaw);
      const wx = (dx * c + dz * s) * push;
      const wz = (-dx * s + dz * c) * push;
      out = { x: wx, z: wz, mag: push * 4 };
    };
    for (const sc of this.stations.values()) {
      if (this.bState === 'free' && this.dockIdx === sc.index) continue;
      test(sc.place, DECK.x0, DECK.x1, DECK.z0, DECK.z1);
    }
    if (this.startDock) test(this.startDock.place, PIER.x0, PIER.x1, PIER.z0, PIER.z1);
    return out;
  }

  private autopilotInput(): { x: number; y: number } {
    const next = nextStationIndex();
    if (next >= STATIONS.length) return { x: 0, y: 0 };
    const target = river.stations[next];
    const i0 = this.boatIdx;
    const ahead = Math.min(target.i, i0 + 16);
    const remaining = river.s[target.i] - river.s[i0];
    const blend = smoothstep(80, 6, remaining);
    const lat = blend * 3.9 * target.side;
    const tx = river.px[ahead] + river.rx[ahead] * lat;
    const tz = river.pz[ahead] + river.rz[ahead] * lat;
    const slot = river.toWorld(target, SLOT.x, SLOT.z);
    const useSlot = remaining < 14;
    const gx = useSlot ? slot.x : tx;
    const gz = useSlot ? slot.z : tz;
    const desired = Math.atan2(gx - this.bx, gz - this.bz);
    const diff = wrapAngle(desired - this.bh);
    const steer = clamp(-diff * 1.8, -1, 1);
    const wantSpeed = useSlot ? 2.5 : clamp(remaining * 0.2, 3, 17);
    const y = this.bSpeed < wantSpeed ? clamp((wantSpeed - this.bSpeed) * 0.6, 0, 1) : this.bSpeed > wantSpeed + 1.5 ? -0.5 : 0;
    return { x: steer, y: Math.abs(diff) > 1.0 ? Math.min(y, 0.3) : y };
  }

  private updateRope() {
    const tied = this.tied && this.bState !== 'free' && (this.bState === 'moored' || this.dockIdx >= -1);
    const show = tied && (this.bState === 'moored' || this.bState === 'docked' || this.bState === 'docking') && !(this.dockIdx < -1);
    this.rope.visible = show;
    if (!show) return;
    const bow = this.boat.bow.clone();
    this.boat.group.localToWorld(bow);
    const b = this.bollardWorld();
    const mid = new THREE.Vector3((bow.x + b.x) / 2, Math.min(bow.y, b.y) - 0.2, (bow.z + b.z) / 2);
    this.ropeGeo.setFromPoints([bow, mid, new THREE.Vector3(b.x, b.y, b.z)]);
  }

  /* ------------------------------- Cámara ------------------------------- */

  private updateCamera(dt: number) {
    const sailing = this.aboard && this.bState === 'free';
    const insideSc = !this.aboard ? this.insideStation() : null;
    this.insideMix = damp(this.insideMix, insideSc ? 1 : 0, 4, dt);

    // seguimiento automático del rumbo del barco
    if (this.aboard && this.t - this.lastLook > 1.6 && (sailing || this.bState === 'docking')) {
      this.yaw = dampAngle(this.yaw, this.bh, 1.6, dt);
    }
    const baseDist = this.aboard ? this.dist : Math.min(this.dist, 5.8);
    const dist = lerpN(baseDist, Math.min(baseDist, 6.2), this.insideMix);
    const pitchMin = lerpN(0.12, 0.62, this.insideMix);
    const pitch = Math.max(this.pitch, pitchMin);
    const eye = this.aboard ? 1.3 : 1.35;
    const tx = this.aboard ? this.bx : this.px;
    const tz = this.aboard ? this.bz : this.pz;
    const ty = (this.aboard ? 0.6 : this.py) + eye;
    const k = 1 - Math.exp(-(this.aboard && sailing ? 9 : 12) * dt);
    this.camFocus.x += (tx - this.camFocus.x) * k;
    this.camFocus.y += (ty - this.camFocus.y) * k;
    this.camFocus.z += (tz - this.camFocus.z) * k;
    const speedPull = sailing ? clamp(this.bSpeed / MAX_SPEED, 0, 1) * 1.6 : 0;
    const horiz = (dist + speedPull) * Math.cos(pitch);
    const vert = (dist + speedPull) * Math.sin(pitch);
    const cx = this.camFocus.x - Math.sin(this.yaw) * horiz;
    const cz = this.camFocus.z - Math.cos(this.yaw) * horiz;
    let cy = this.camFocus.y + vert;
    const ground = river.heightAt(cx, cz);
    cy = Math.max(cy, Math.max(ground, 0) + 0.7);
    this.camPos.set(cx, cy, cz);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camFocus.x, this.camFocus.y + 0.2, this.camFocus.z);
    const targetFov = 58 + (sailing ? clamp(this.bSpeed / MAX_SPEED, 0, 1) * 7 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = damp(this.camera.fov, targetFov, 3, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private bindPointer() {
    const c = this.canvas;
    let id: number | null = null;
    let lx = 0;
    let ly = 0;
    const down = (e: PointerEvent) => {
      if (id !== null) return;
      id = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      c.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      input.lookDX += e.clientX - lx;
      input.lookDY += e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === id) id = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      input.zoom += e.deltaY;
    };
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', wheel, { passive: false });
    this.unsub.push(() => {
      c.removeEventListener('pointerdown', down);
      c.removeEventListener('pointermove', move);
      c.removeEventListener('pointerup', up);
      c.removeEventListener('pointercancel', up);
      c.removeEventListener('wheel', wheel);
    });
  }

  /* ----------------------- Carga progresiva de escenarios ----------------------- */

  private streamTiles() {
    const f = this.focusPoint(this.tmpV);
    const ftx = Math.floor(f.x / TILE);
    const ftz = Math.floor(f.z / TILE);
    const ring = this.q.tileRing;
    const need: { tx: number; tz: number; d: number }[] = [];
    for (let dz = -ring; dz <= ring; dz++) {
      for (let dx = -ring; dx <= ring; dx++) {
        const tx = ftx + dx;
        const tz = ftz + dz;
        if (!this.tiles.has(`${tx},${tz}`)) need.push({ tx, tz, d: Math.abs(dx) + Math.abs(dz) });
      }
    }
    need.sort((a, b) => a.d - b.d);
    const budget = this.loadedInitial ? 1 : 3;
    for (let i = 0; i < Math.min(budget, need.length); i++) {
      const tile = buildTile(need[i].tx, need[i].tz, this.q, this.excl);
      this.tiles.set(tile.key, tile);
      this.scene.add(tile.group);
    }
    if (!this.loadedInitial) {
      const total = (ring * 2 + 1) ** 2;
      const have = total - need.length + Math.min(budget, need.length);
      uiStore.set({ loading: clamp(have / total, 0, 0.98) });
      if (need.length <= budget) this.loadedInitial = true;
    }
    this.tileTimer -= 1;
    if (this.tileTimer <= 0) {
      this.tileTimer = 30;
      for (const [k, t] of this.tiles) {
        if (Math.abs(t.tx - ftx) > ring + 1 || Math.abs(t.tz - ftz) > ring + 1) {
          t.group.removeFromParent();
          t.dispose();
          this.tiles.delete(k);
        }
      }
    }
  }

  private streamStations() {
    const f = this.focusPoint(this.tmpV);
    const next = nextStationIndex();
    for (let i = 0; i < STATIONS.length; i++) {
      const pl = river.stations[i];
      const d = Math.hypot(f.x - pl.ax, f.z - pl.az);
      const loaded = this.stations.has(i);
      const keep = this.dockIdx === i || (!this.aboard && this.insideDeck()?.index === i);
      if (!loaded && d < 330 && i <= Math.min(5, next + 1)) {
        this.ensureStation(i);
        break; // una por tanda para no bloquear el cuadro
      }
      if (loaded && d > 440 && !keep) {
        const sc = this.stations.get(i)!;
        sc.dispose();
        this.stations.delete(i);
      }
    }
    if (this.startDock && Math.hypot(f.x - river.start.ax, f.z - river.start.az) > 480 && !(this.dockIdx === -1)) {
      this.startDock.dispose();
      this.startDock = null;
    }
    this.updateBarrier();
  }

  private updateBarrier() {
    const next = nextStationIndex();
    if (next >= STATIONS.length) {
      this.barrier.setIndex(-1);
      return;
    }
    const limitS = river.s[river.stations[next].i] + 16;
    let i = river.stations[next].i;
    while (i < river.N - 1 && river.s[i] < limitS) i++;
    this.barrier.setIndex(i);
  }

  /* --------------------------- Objetivo y HUD --------------------------- */

  private computeObjective() {
    const p = progressStore.get();
    const next = nextStationIndex(p);
    let text = '';
    let pos: THREE.Vector3 | null = null;
    if (next >= STATIONS.length && !this.aboard) {
      text = 'Has completado todas las estaciones. Abre la bitácora o el informe desde el menú.';
    } else if (!this.aboard) {
      const here = this.insideDeck();
      if (this.bState === 'moored' && this.tied && this.dockIdx === -1) {
        const b = this.bollardWorld();
        text = 'Camina hasta el muelle y desamarra el barco';
        pos = new THREE.Vector3(b.x, b.y, b.z);
      } else if (here && here.index === next && nextModule(next, p)) {
        const m = nextModule(next, p)!;
        const k = STATIONS[next].modules.findIndex((mm) => mm.id === m.id);
        const sp = here.spots[k];
        const w = river.toWorld(here.place, sp.lx, sp.lz);
        text = `Entra a la casa y acércate a: ${m.name}`;
        pos = new THREE.Vector3(w.x, DECK.y + 1, w.z);
      } else {
        const bp = this.boardingPoint();
        text = next < STATIONS.length && here && here.index === next ? 'Regresa al barco' : 'Sube al barco';
        if (here && here.index === next && !nextModule(next, p)) text = 'Casa completada: regresa al barco y zarpa';
        pos = new THREE.Vector3(bp.x, (this.dockIdx >= 0 ? DECK.y : PIER.y) + 1, bp.z);
      }
    } else if (this.bState === 'free') {
      if (!this.motorOn) text = 'Enciende el motor';
      else if (next < STATIONS.length) {
        const d = this.canDockInfo();
        text = d && d.dist < 16 && d.idx === next ? 'Reduce la velocidad y atraca' : `Navega hacia la estación ${next + 1}: ${STATIONS[next].name}`;
      }
    } else if (this.bState === 'docked') {
      const done = this.dockIdx >= 0 && p.completedStations.includes(this.dockIdx);
      if (done && this.dockIdx < STATIONS.length - 1) text = 'Zarpa hacia la siguiente estación';
      else if (done) text = 'Viaje completado';
      else text = 'Desembarca y entra a la casa';
    }
    this.objText = text;
    this.objPos = pos;
    this.beam.set(!this.aboard ? pos : null);
  }

  private updateHud() {
    const next = nextStationIndex();
    let distance: number | null = null;
    let bearing: number | null = null;
    const camFwd = this.yaw;
    if (this.aboard && next < STATIONS.length && this.bState === 'free') {
      const target = river.stations[next];
      distance = Math.max(0, river.s[target.i] - river.s[this.boatIdx]);
      const ahead = Math.min(target.i, this.boatIdx + 24);
      const dx = river.px[ahead] - this.bx;
      const dz = river.pz[ahead] - this.bz;
      bearing = wrapAngle(Math.atan2(dx, dz) - camFwd);
    } else if (!this.aboard && this.objPos) {
      const dx = this.objPos.x - this.px;
      const dz = this.objPos.z - this.pz;
      distance = Math.hypot(dx, dz);
      bearing = wrapAngle(Math.atan2(dx, dz) - camFwd);
    }
    const info = this.canDockInfo();
    hudStore.set({
      mode: !this.aboard ? 'foot' : this.bState === 'docked' ? 'docked' : this.bState === 'docking' ? 'docking' : 'boat',
      speed: Math.round(Math.abs(this.bSpeed) * 3.6),
      motorOn: this.motorOn,
      objective: this.objText,
      prompt: this.cur ? this.cur.label : null,
      promptEnabled: this.cur ? this.cur.enabled : true,
      distance: distance === null ? null : Math.round(distance),
      bearing,
      nearDock: !!info && info.dist < 30 && this.aboard && this.bState === 'free',
      px: this.aboard ? this.bx : this.px,
      pz: this.aboard ? this.bz : this.pz,
      heading: this.aboard ? this.bh : this.ph,
      progressU: this.boatIdx / (river.N - 1),
      autopilot: this.autopilot,
      fps: Math.round(this.fps),
      targetStation: next,
    });
  }

  /* --------------------------- API pública --------------------------- */

  speakObjective() {
    if (this.objText) speech.say(this.objText, 'Ponchi', true);
  }

  celebrate() {
    this.character.cheer();
    audio.sfx('ok');
  }

  setReadingPose(v: boolean) {
    this.character.setBook(v && !this.aboard);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.unsub.forEach((u) => u());
    input.detach();
    audio.setMotor(false, 0);
    this.tiles.forEach((t) => t.dispose());
    this.stations.forEach((s) => s.dispose());
    this.startDock?.dispose();
    this.fauna.dispose();
    this.wake.dispose();
    this.guide.dispose();
    this.barrier.dispose();
    this.beam.dispose();
    this.water.dispose();
    this.sky.dispose();
    this.boat.dispose();
    this.character.dispose();
    this.ponchi.dispose();
    this.ropeGeo.dispose();
    this.scene.clear();
    disposeAssets();
    this.renderer.dispose();
  }
}

function lerpN(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

