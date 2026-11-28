// Tipos compartidos del OVA "Navegando entre Líneas"

export type SkillId =
  | 'observacion'
  | 'emociones'
  | 'causa'
  | 'implicito'
  | 'perspectiva'
  | 'integracion';

export interface SkillInfo {
  id: SkillId;
  name: string;
  short: string;
  badge: string;
  badgeDesc: string;
  color: string;
}

export type Emotion =
  | 'alegria'
  | 'tristeza'
  | 'enojo'
  | 'sorpresa'
  | 'miedo'
  | 'verguenza'
  | 'preocupacion'
  | 'orgullo'
  | 'neutral';

export interface SceneFigure {
  id: string;
  x: number;
  y: number;
  scale?: number;
  emotion: Emotion;
  shirt: string;
  skin?: string;
  hair?: string;
  flip?: boolean;
  head?: 'down' | 'up' | 'front';
}

export type PropType =
  | 'canoa'
  | 'canoaVolcada'
  | 'red'
  | 'pez'
  | 'lluvia'
  | 'regalo'
  | 'carta'
  | 'trofeo'
  | 'libro'
  | 'reloj'
  | 'sombrero'
  | 'canasta'
  | 'planta'
  | 'nube'
  | 'sol'
  | 'rama'
  | 'lodo'
  | 'casa'
  | 'ola';

export interface SceneProp {
  type: PropType;
  x: number;
  y: number;
  s?: number;
}

export interface SceneHotspot {
  id: string;
  x: number;
  y: number;
  r?: number;
  label: string;
  note: string;
}

export interface SceneSpec {
  bg: 'muelle' | 'orilla' | 'aula' | 'casa';
  alt: string;
  figures: SceneFigure[];
  props: SceneProp[];
  hotspots: SceneHotspot[];
}

interface Base {
  id: string;
  skill: SkillId;
  title: string;
  instruction: string;
  /** Pistas graduales (de lo general a lo específico) */
  hints: string[];
  explanation: string;
  /** Texto para la voz del asistente */
  speak?: string;
  /** Si se define, sustituye el modo de la misión para esta actividad (p. ej. calentamiento diagnóstico) */
  mode?: 'diagnostic' | 'learn' | 'eval';
}

export interface ChoiceAct extends Base {
  kind: 'choice';
  text?: string;
  question: string;
  options: string[];
  answer: number;
  justify?: { question: string; options: string[]; answer: number };
}

export interface CluesAct extends Base {
  kind: 'clues';
  segments: string[];
  question: string;
  correct: number[];
  notes?: Record<number, string>;
  /** Frase de inferencia que se construye con las pistas correctas */
  inference?: string;
}

export interface ClassifyAct extends Base {
  kind: 'classify';
  texts?: { title: string; text: string }[];
  buckets: { id: string; label: string }[];
  items: { id: string; text: string; bucket: string; why?: string }[];
}

export interface SequenceAct extends Base {
  kind: 'sequence';
  text?: string;
  /** En el orden correcto */
  items: string[];
}

export interface MatchAct extends Base {
  kind: 'match';
  leftTitle?: string;
  rightTitle?: string;
  pairs: { left: string; right: string }[];
}

export interface WriteGroup {
  label: string;
  any: string[];
  required?: boolean;
}

export interface WriteAct extends Base {
  kind: 'write';
  text?: string;
  prompt: string;
  groups: WriteGroup[];
  /** Cantidad mínima de grupos NO obligatorios que deben aparecer */
  minOptional: number;
  minWords: number;
  model: string;
}

export interface SceneAct extends Base {
  kind: 'scene';
  scene: SceneSpec;
  question: string;
  options: string[];
  answer: number;
  minHotspots: number;
}

export interface ConceptAct extends Base {
  kind: 'concept';
  steps: { title: string; body: string }[];
  example: {
    title: string;
    segments: string[];
    clueIdx: number[];
    clueNotes: string[];
    knowledge: string;
    inference: string;
  };
}

export type ActivityDef =
  | ChoiceAct
  | CluesAct
  | ClassifyAct
  | SequenceAct
  | MatchAct
  | WriteAct
  | SceneAct
  | ConceptAct;

export interface ModuleDef {
  id: string;
  name: string;
  blurb: string;
  mode: 'diagnostic' | 'learn' | 'eval';
  icon: 'book' | 'lens' | 'scroll';
  activities: ActivityDef[];
}

export interface StationTheme {
  wall: number;
  trim: number;
  roof: number;
  roofKind: 'thatch' | 'tin' | 'tile';
  floor: number;
  accent: number;
  glow: number;
}

export interface StationDef {
  id: number; // 0..5
  /** Nivel de dificultad (1 = básico, 6 = complejo) */
  level?: number;
  name: string;
  place: string;
  skill: SkillId;
  intro: string;
  arrive: string;
  done: string;
  theme: StationTheme;
  modules: ModuleDef[];
}

export interface ActivityRecord {
  attempts: number;
  hints: number;
  firstTry: boolean | null;
  completed: boolean;
  revealed: boolean;
  skill: SkillId;
  mode: 'diagnostic' | 'learn' | 'eval';
  station: number;
}

export interface Progress {
  version: number;
  introDone: boolean;
  diagnosticDone: boolean;
  completedModules: string[];
  completedStations: number[];
  activities: Record<string, ActivityRecord>;
  badges: string[];
  writings: Record<string, string>;
  checklist: Record<string, boolean>;
  finished: boolean;
  startedAt: number;
  updatedAt: number;
}

export interface Settings {
  quality: 'alto' | 'lite' | 'basico';
  master: number;
  voiceVol: number;
  sfxVol: number;
  ambientVol: number;
  muted: boolean;
  voiceOn: boolean;
  subtitles: boolean;
  contrast: boolean;
  textScale: number;
  reducedMotion: boolean;
  navAssist: boolean;
}
