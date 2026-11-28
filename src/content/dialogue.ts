// Líneas de diálogo con variantes (se evita repetir la misma dos veces seguidas)

const last: Record<string, number> = {};

export function pick(key: keyof typeof LINES): string {
  const arr = LINES[key];
  let i = Math.floor(Math.random() * arr.length);
  if (arr.length > 1 && last[key] === i) i = (i + 1) % arr.length;
  last[key] = i;
  return arr[i];
}

export const LINES = {
  correct: [
    '¡Eso es! Tu inferencia tiene evidencias.',
    'Muy bien, cada pista encajó en su lugar.',
    '¡Excelente! Eso es leer entre líneas.',
    'Correcto. Se nota que miraste con atención.',
  ],
  wrong: [
    'Casi. Revisa de nuevo las pistas y prueba otra vez.',
    'Todavía no. Mira qué parte del texto apoya tu idea.',
    'No pasa nada, equivocarse ayuda a aprender. Inténtalo de nuevo.',
    'Aún falta. Pide una pista si la necesitas.',
  ],
  recorded: [
    'Respuesta registrada. Sigamos.',
    'Anotado. Vamos con la siguiente.',
    'Listo, guardé tu respuesta.',
  ],
  hintOffer: [
    '¿Quieres una pista? Estoy aquí.',
    'Si te atascas, puedo darte una pista.',
  ],
  reveal: [
    'Veamos juntos la respuesta y por qué es así.',
    'Te muestro la solución con su explicación; la usaremos para aprender.',
  ],
  navStart: [
    'Sigue las flechas luminosas del agua: te llevan a la próxima casa.',
    'La ruta brillante marca el camino; yo te aviso cuando estemos cerca.',
  ],
  navNear: [
    'Ya casi llegamos. Reduce la velocidad para atracar.',
    'Se ve el muelle. Baja la velocidad y pulsa la acción para atracar.',
  ],
  barrier: [
    'No podemos pasar de largo: esa casa guarda algo que necesitamos antes de seguir.',
    'Aún no. Primero debemos completar la casa de esta estación.',
  ],
  bank: [
    'Cuidado con la orilla; mantente en el centro del río.',
    'Eso fue cerca de la orilla. Sin prisa, el río no se va a ir.',
  ],
  stationDoneLeave: [
    'Casa completada. Cuando quieras, vuelve al barco y zarpamos.',
    'Hemos terminado aquí. Regresemos al barco.',
  ],
} as const;

export const INTRO_PANELS: { speaker: string; text: string }[] = [
  {
    speaker: 'Lía',
    text: 'Me llamo Lía, tengo doce años y vivo en Montería, a orillas del río Sinú, en Córdoba. Este año me nombraron aprendiz de cronista del periódico de mi escuela.',
  },
  {
    speaker: 'Lía',
    text: 'Mi abuelo Eusebio, pescador y cronista del río, me dejó una misión: recorrer seis casas flotantes y reunir las páginas de su Cuaderno de Pistas para la crónica de la Feria del Río.',
  },
  {
    speaker: 'Ponchi',
    text: 'Yo soy Ponchi, un ponche, como llaman aquí a los capibaras. Seré tu compañero: te guiaré, te daré pistas y celebraré tus aciertos.',
  },
  {
    speaker: 'Ponchi',
    text: 'En este viaje aprenderás a inferir: descubrir lo que un texto sugiere sin decirlo, usando pistas y lo que ya sabes. Primero veremos cómo lees hoy, sin ayuda; luego practicaremos; y al final lo comprobarás con textos nuevos.',
  },
  {
    speaker: 'Ponchi',
    text: 'Para navegar no necesitas ser veloz: nadie te califica por eso. Camina hasta el muelle, desamarra el barco, enciende el motor y sigue la ruta luminosa. ¡Zarpemos!',
  },
];
