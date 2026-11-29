import { createStore } from './store';
import type { ActivityDef, ActivityRecord, ModuleDef, Progress, Settings, SkillId } from './types';
import { STATIONS, allActivities } from '../content/stations';
import { SKILLS } from './skills';
import { detectQuality } from '../engine/quality';

const PROGRESS_KEY = 'sinu-entre-lineas:progress:v1';
const SETTINGS_KEY = 'sinu-entre-lineas:settings:v1';


export const defaultSettings: Settings = {
  quality: detectQuality(),
  master: 0.8,
  voiceVol: 1,
  sfxVol: 0.8,
  ambientVol: 0.6,
  muted: false,
  voiceOn: true,
  subtitles: true,
  contrast: false,
  textScale: 1,
  reducedMotion:
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  navAssist: false,
};

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJSON(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function freshProgress(): Progress {
  return {
    version: 1,
    introDone: false,
    diagnosticDone: false,
    completedModules: [],
    completedStations: [],
    activities: {},
    badges: [],
    writings: {},
    checklist: {},
    finished: false,
    startedAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export const settingsStore = createStore<Settings>({ ...defaultSettings, ...(readJSON<Partial<Settings>>(SETTINGS_KEY) ?? {}) });
settingsStore.subscribe(() => writeJSON(SETTINGS_KEY, settingsStore.get()));

export const hasSavedProgress = () => {
  const p = readJSON<Progress>(PROGRESS_KEY);
  return !!p && (p.introDone || Object.keys(p.activities).length > 0);
};

export const progressStore = createStore<Progress>(readJSON<Progress>(PROGRESS_KEY) ?? freshProgress());

export function savePatch(p: Partial<Progress>) {
  progressStore.set({ ...p, updatedAt: Date.now() });
  writeJSON(PROGRESS_KEY, progressStore.get());
}

export function resetProgress() {
  progressStore.set(freshProgress());
  writeJSON(PROGRESS_KEY, progressStore.get());
}

/* ----------------------------- UI / HUD ----------------------------- */

export type Overlay =
  | null
  | { type: 'module'; station: number; moduleId: string }
  | { type: 'journal' }
  | { type: 'map' }
  | { type: 'settings' }
  | { type: 'credits' }
  | { type: 'help' }
  | { type: 'contents' }
  | { type: 'badge'; ids: string[] };

export interface UIState {
  screen: 'menu' | 'intro' | 'game' | 'report' | 'ending';
  overlay: Overlay;
  loading: number; // 0..1
  ready: boolean;
  subtitle: { speaker: string; text: string; id: number } | null;
  toast: { text: string; id: number } | null;
}

export const uiStore = createStore<UIState>({
  screen: 'menu',
  overlay: null,
  loading: 0,
  ready: false,
  subtitle: null,
  toast: null,
});

export interface HudState {
  mode: 'foot' | 'boat' | 'docked' | 'docking';
  speed: number;
  motorOn: boolean;
  objective: string;
  prompt: string | null;
  promptEnabled: boolean;
  distance: number | null; // m a lo largo del río
  bearing: number | null; // rad relativo a la cámara
  nearDock: boolean;
  px: number;
  pz: number;
  heading: number;
  progressU: number;
  autopilot: boolean;
  fps: number;
  targetStation: number;
}

export const hudStore = createStore<HudState>({
  mode: 'foot',
  speed: 0,
  motorOn: false,
  objective: '',
  prompt: null,
  promptEnabled: true,
  distance: null,
  bearing: null,
  nearDock: false,
  px: 0,
  pz: 0,
  heading: 0,
  progressU: 0,
  autopilot: false,
  fps: 60,
  targetStation: 0,
});

let toastId = 0;
export function toast(text: string) {
  uiStore.set({ toast: { text, id: ++toastId } });
}

export function openOverlay(o: Overlay) {
  uiStore.set({ overlay: o });
}
export function closeOverlay() {
  uiStore.set({ overlay: null });
}

/* ------------------------- Lógica de progreso ------------------------- */

export function moduleOf(moduleId: string): { module: ModuleDef; station: number } | null {
  for (const s of STATIONS) {
    const m = s.modules.find((mm) => mm.id === moduleId);
    if (m) return { module: m, station: s.id };
  }
  return null;
}

export function nextStationIndex(p: Progress = progressStore.get()): number {
  for (let i = 0; i < STATIONS.length; i++) if (!p.completedStations.includes(i)) return i;
  return STATIONS.length;
}

export function isModuleDone(id: string, p: Progress = progressStore.get()) {
  return p.completedModules.includes(id);
}

/** Primer módulo pendiente de una estación (secuencial) */
export function nextModule(station: number, p: Progress = progressStore.get()): ModuleDef | null {
  const st = STATIONS[station];
  return st.modules.find((m) => !p.completedModules.includes(m.id)) ?? null;
}

export function recordAttempt(act: ActivityDef, mode: ModuleDef['mode'], station: number, ok: boolean) {
  const p = progressStore.get();
  const prev: ActivityRecord = p.activities[act.id] ?? {
    attempts: 0,
    hints: 0,
    firstTry: null,
    completed: false,
    revealed: false,
    skill: act.skill,
    mode,
    station,
  };
  const rec: ActivityRecord = { ...prev, attempts: prev.attempts + 1 };
  if (rec.firstTry === null) rec.firstTry = ok;
  if (ok) rec.completed = true;
  const newBadges = [...p.badges];
  if (ok && rec.attempts > 1 && mode === 'learn' && !newBadges.includes('perseverante')) newBadges.push('perseverante');
  savePatch({ activities: { ...p.activities, [act.id]: rec }, badges: newBadges });
  if (newBadges.length !== p.badges.length) uiStore.set({ overlay: uiStore.get().overlay });
}

export function recordHint(act: ActivityDef, mode: ModuleDef['mode'], station: number) {
  const p = progressStore.get();
  const prev: ActivityRecord = p.activities[act.id] ?? {
    attempts: 0,
    hints: 0,
    firstTry: null,
    completed: false,
    revealed: false,
    skill: act.skill,
    mode,
    station,
  };
  savePatch({ activities: { ...p.activities, [act.id]: { ...prev, hints: prev.hints + 1 } } });
}

export function recordRevealed(act: ActivityDef, mode: ModuleDef['mode'], station: number) {
  const p = progressStore.get();
  const prev = p.activities[act.id];
  const rec: ActivityRecord = {
    attempts: prev?.attempts ?? 1,
    hints: prev?.hints ?? 0,
    firstTry: prev?.firstTry ?? false,
    completed: true,
    revealed: true,
    skill: act.skill,
    mode,
    station,
  };
  savePatch({ activities: { ...p.activities, [act.id]: rec } });
}

export function recordConceptSeen(act: ActivityDef, station: number) {
  const p = progressStore.get();
  if (p.activities[act.id]?.completed) return;
  savePatch({
    activities: {
      ...p.activities,
      [act.id]: { attempts: 0, hints: 0, firstTry: null, completed: true, revealed: false, skill: act.skill, mode: 'learn', station },
    },
  });
}

export function saveWriting(actId: string, text: string) {
  const p = progressStore.get();
  savePatch({ writings: { ...p.writings, [actId]: text } });
}

/** Marca un módulo como completo y evalúa estación, insignias y diagnóstico. Devuelve las insignias nuevas. */
export function completeModule(moduleId: string): string[] {
  const p = progressStore.get();
  const info = moduleOf(moduleId);
  if (!info) return [];
  const modules = p.completedModules.includes(moduleId) ? p.completedModules : [...p.completedModules, moduleId];
  const badges = [...p.badges];
  const added: string[] = [];
  const addBadge = (b: string) => {
    if (!badges.includes(b)) {
      badges.push(b);
      added.push(b);
    }
  };
  let diagnosticDone = p.diagnosticDone;
  if (info.module.mode === 'diagnostic' || info.module.activities.some((a) => a.mode === 'diagnostic')) {
    diagnosticDone = true;
    addBadge('diagnostico');
  }
  const st = STATIONS[info.station];
  const stationDone = st.modules.every((m) => modules.includes(m.id));
  const stations = [...p.completedStations];
  let finished = p.finished;
  if (stationDone && !stations.includes(st.id)) {
    stations.push(st.id);
    addBadge(`skill:${st.skill}`);
    if (stations.length === STATIONS.length) {
      addBadge('capitan');
      finished = true;
    }
  }
  savePatch({ completedModules: modules, completedStations: stations, badges, diagnosticDone, finished });
  return added;
}

/**
 * Atajo de presentación: da por superada la casa flotante que toca (sin responder sus actividades)
 * para habilitar la siguiente. No registra intentos, así que el informe no se altera.
 * Devuelve el número de la casa habilitada (1..6) o null si ya no quedan casas por saltar.
 */
export function skipToNextHouse(): number | null {
  const next = nextStationIndex();
  if (next >= STATIONS.length) return null;
  for (const m of STATIONS[next].modules) completeModule(m.id);
  return next + 2 <= STATIONS.length ? next + 2 : STATIONS.length;
}

export function toggleChecklist(key: string) {
  const p = progressStore.get();
  savePatch({ checklist: { ...p.checklist, [key]: !p.checklist[key] } });
}

/* ------------------------------ Informe ------------------------------ */

export interface SkillReport {
  skill: SkillId;
  diag: boolean | null;
  practice: { items: number; firstTry: number; retries: number; hints: number; revealed: number };
  final: { items: number; firstTry: number };
}

export interface Report {
  totalActivities: number;
  completed: number;
  firstTry: number;
  retries: number;
  hints: number;
  revealed: number;
  skills: SkillReport[];
}

export function computeReport(p: Progress = progressStore.get()): Report {
  const acts = allActivities();
  const recs = acts.map((a) => ({ a, r: p.activities[a.act.id] })).filter((x) => x.a.act.kind !== 'concept');
  const scored = recs.filter((x) => x.r && x.r.completed);
  const r: Report = {
    totalActivities: recs.length,
    completed: scored.length,
    firstTry: scored.filter((x) => x.r!.firstTry).length,
    retries: scored.filter((x) => !x.r!.firstTry && !x.r!.revealed && x.r!.attempts > 1).length,
    hints: scored.reduce((n, x) => n + x.r!.hints, 0),
    revealed: scored.filter((x) => x.r!.revealed).length,
    skills: [],
  };
  for (const s of SKILLS) {
    const sk: SkillReport = {
      skill: s.id,
      diag: null,
      practice: { items: 0, firstTry: 0, retries: 0, hints: 0, revealed: 0 },
      final: { items: 0, firstTry: 0 },
    };
    for (const { a, r: rec } of recs) {
      if (a.act.skill !== s.id || !rec || !rec.completed) continue;
      if (a.mode === 'diagnostic') sk.diag = !!rec.firstTry;
      else if (a.mode === 'eval') {
        sk.final.items++;
        if (rec.firstTry) sk.final.firstTry++;
      } else {
        sk.practice.items++;
        if (rec.firstTry) sk.practice.firstTry++;
        else if (rec.revealed) sk.practice.revealed++;
        else if (rec.attempts > 1) sk.practice.retries++;
        sk.practice.hints += rec.hints;
      }
    }
    r.skills.push(sk);
  }
  return r;
}

/** Habilidades que el diagnóstico mostró como "para reforzar" */
export function weakSkills(p: Progress = progressStore.get()): SkillId[] {
  const out: SkillId[] = [];
  for (const a of allActivities()) {
    if (a.mode !== 'diagnostic') continue;
    const rec = p.activities[a.act.id];
    if (rec && rec.completed && !rec.firstTry) out.push(a.act.skill);
  }
  return out;
}
