export interface JournalPage {
  title: string;
  summary: string[];
  strategies: string[];
}

export const INTRO_PAGE: JournalPage = {
  title: 'Quién soy',
  summary: [
    'Me llamo Lía y soy aprendiz de cronista del periódico de mi escuela.',
    'Mi abuelo Eusebio me encargó recorrer seis casas flotantes para reunir las páginas de su Cuaderno de Pistas.',
    'Mi compañero de viaje es Ponchi, un capibara muy curioso.',
  ],
  strategies: ['Voy a buscar pistas antes de responder', 'Voy a justificar mis respuestas con el texto'],
};

export const JOURNAL: JournalPage[] = [
  {
    title: 'Página 1 · Primeras pistas',
    summary: [
      'Lo explícito está escrito en el texto. Lo implícito se deduce.',
      'Inferir = pistas del texto + lo que ya sé → conclusión que puedo justificar.',
    ],
    strategies: ['Subrayo lo que el texto dice', 'Busco al menos dos pistas', 'Conecto las pistas con lo que sé', 'Escribo: «Creo que… porque…»'],
  },
  {
    title: 'Página 2 · Gestos y emociones',
    summary: [
      'Los gestos, las acciones y los silencios muestran emociones.',
      'La intención es lo que el personaje quiere lograr; la motivación es la razón por la que actúa.',
    ],
    strategies: ['Observo qué hace y qué no dice el personaje', 'Pienso qué pasó antes', 'Nombro la emoción y la pista que la muestra'],
  },
  {
    title: 'Página 3 · Huellas de lo ocurrido',
    summary: [
      'Causa: por qué ocurre algo. Consecuencia: lo que ocurre después.',
      'Conectores: porque, debido a, por eso, entonces, así que.',
      'Una consecuencia puede convertirse en causa de otro hecho.',
    ],
    strategies: ['Busco el hecho que empezó todo', 'Ordeno los sucesos en cadena', 'Uso conectores para explicar'],
  },
  {
    title: 'Página 4 · Secretos entre líneas',
    summary: [
      'Literal: lo que dicen las palabras. Figurado: otro sentido (dichos, comparaciones, metáforas).',
      'La ironía dice lo contrario de lo que piensa quien habla; se nota por la situación.',
      'El contexto decide el significado.',
    ],
    strategies: ['Pruebo si lo literal encaja con la situación', 'Miro quién habla y a quién', 'Explico el significado con una pista'],
  },
  {
    title: 'Página 5 · Voces y perspectivas',
    summary: [
      'Hecho: se puede comprobar. Opinión: valoración personal.',
      'Intención comunicativa: informar, convencer, entretener, advertir.',
      'Cada voz habla desde lo que vive: su perspectiva.',
    ],
    strategies: ['Pregunto: ¿se puede comprobar?', 'Identifico qué busca el texto', 'Comparo desde dónde habla cada voz'],
  },
  {
    title: 'Página 6 · El horizonte',
    summary: [
      'Una inferencia fuerte integra pistas de varias partes del texto.',
      'Siempre la justifico: qué infiero, por qué y con qué evidencias.',
    ],
    strategies: ['Reúno pistas de todo el texto', 'Descarto lo que no tiene evidencia', 'Redacto la inferencia con su justificación'],
  },
];

export const SKILL_TIPS: Record<string, string> = {
  observacion: 'Estrategia: separa lo que el texto dice (puedes subrayarlo) de lo que tú concluyes con pistas.',
  emociones: 'Estrategia: observa gestos, acciones y silencios; luego nombra la emoción y cita la pista.',
  causa: 'Estrategia: pregunta «¿por qué pasó?» y «¿qué pasó después?» y busca conectores como «por eso».',
  implicito: 'Estrategia: si lo literal no encaja con la situación, piensa en un sentido figurado o irónico.',
  perspectiva: 'Estrategia: pregunta «¿se puede comprobar?» y «¿desde dónde habla esta voz?».',
  integracion: 'Estrategia: reúne pistas de varias partes y escribe qué infieres, por qué y con qué evidencia.',
};
