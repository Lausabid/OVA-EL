// Líneas de diálogo con variantes (se evita repetir la misma dos veces seguidas).
// Tono sobrio: Ponchi no elogia ni consuela; solo orienta.

const last: Record<string, number> = {};

export function pick(key: keyof typeof LINES): string {
  const arr = LINES[key];
  let i = Math.floor(Math.random() * arr.length);
  if (arr.length > 1 && last[key] === i) i = (i + 1) % arr.length;
  last[key] = i;
  return arr[i];
}

export const LINES = {
  correct: ['Correcto. Pasa a la siguiente.', 'Correcto. Continúa.'],
  wrong: ['Inténtalo de nuevo.', 'Revisa el texto e inténtalo de nuevo.'],
  recorded: ['Respuesta registrada.', 'Anotado. Sigue.'],
  hintOffer: ['Puedes pedir una pista.'],
  reveal: ['Esta es la solución y su explicación.'],
  navStart: ['Sigue las flechas luminosas del agua.'],
  navNear: ['Ya casi llegas. Baja la velocidad para atracar.'],
  barrier: ['Primero completa la misión de la casa.'],
  bank: ['Mantente en el centro del río.'],
  stationDoneLeave: ['Misión cumplida. Vuelve al barco para zarpar.'],
} as const;

export const INTRO_PANELS: { speaker: string; text: string }[] = [
  {
    speaker: 'Lía',
    text: 'Soy Lía, aprendiz de cronista. Mi abuelo Eusebio me encargó reunir las páginas de su Cuaderno de Pistas, escondidas en seis casas flotantes.',
  },
  {
    speaker: 'Ponchi',
    text: 'Yo soy Ponchi, un capibara. Te acompaño durante el viaje.',
  },
  {
    speaker: 'Ponchi',
    text: 'En cada casa hay una misión de lectura. Debes inferir: descubrir lo que un texto sugiere sin decirlo. Las primeras son sencillas y poco a poco se complican.',
  },
  {
    speaker: 'Ponchi',
    text: 'Camina al muelle, desamarra el barco, enciende el motor y sigue la ruta luminosa. Para ir más rápido, mantén Shift o toca el botón Correr.',
  },
];
