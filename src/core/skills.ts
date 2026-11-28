import type { SkillId, SkillInfo } from './types';

export const SKILLS: SkillInfo[] = [
  {
    id: 'observacion',
    name: 'Observar y distinguir lo explícito de lo implícito',
    short: 'Pistas explícitas e implícitas',
    badge: 'Ojo de Garza',
    badgeDesc: 'Localizas pistas y distingues lo que el texto dice de lo que sugiere.',
    color: '#f2b632',
  },
  {
    id: 'emociones',
    name: 'Inferir emociones, intenciones y motivaciones',
    short: 'Emociones e intenciones',
    badge: 'Mirada de Tejedora',
    badgeDesc: 'Lees gestos, acciones y silencios para interpretar lo que sienten y quieren los personajes.',
    color: '#e0607e',
  },
  {
    id: 'causa',
    name: 'Reconocer causas, consecuencias y reconstruir sucesos',
    short: 'Causas y consecuencias',
    badge: 'Huella del Cronista',
    badgeDesc: 'Reconstruyes lo ocurrido a partir de huellas, causas y consecuencias.',
    color: '#4aa3df',
  },
  {
    id: 'implicito',
    name: 'Interpretar significados implícitos y lenguaje figurado',
    short: 'Significados implícitos',
    badge: 'Clave del Dicho',
    badgeDesc: 'Interpretas expresiones, ironías y sentidos que no están dichos de forma literal.',
    color: '#58b368',
  },
  {
    id: 'perspectiva',
    name: 'Diferenciar hechos, opiniones, intenciones y perspectivas',
    short: 'Hechos, opiniones y perspectivas',
    badge: 'Voz del Texto',
    badgeDesc: 'Distingues datos de opiniones y reconoces desde dónde habla cada voz.',
    color: '#a073d9',
  },
  {
    id: 'integracion',
    name: 'Integrar pistas y justificar inferencias con evidencias',
    short: 'Inferencia justificada',
    badge: 'Horizonte de Palabras',
    badgeDesc: 'Combinas pistas de varios textos y defiendes tu inferencia con evidencias.',
    color: '#ef8a3c',
  },
];

export const skillById = (id: SkillId) => SKILLS.find((s) => s.id === id)!;

export const EXTRA_BADGES = [
  { id: 'diagnostico', name: 'Primera mirada', desc: 'Completaste el calentamiento inicial sin ayudas.' },
  { id: 'perseverante', name: 'Perseverante', desc: 'Lograste una actividad después de reintentarla.' },
  { id: 'capitan', name: 'Capitán del Viaje', desc: 'Visitaste las seis casas flotantes y terminaste el viaje.' },
];
