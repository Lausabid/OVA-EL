// Referencias curriculares y metadatos del OVA.
// Solo se citan documentos oficiales publicados por el MEN; los textos de los
// estándares y DBA se parafrasean y se remite al documento original.

export const MEN_REFERENCES = [
  {
    title: 'Estándares Básicos de Competencias del Lenguaje',
    source: 'Ministerio de Educación Nacional de Colombia (2006)',
    detail:
      'Grupo de grados 6.º–7.º · Factor «Comprensión e interpretación textual» (comprensión del sentido global del texto, intención de quien lo produce y contexto en el que se produce).',
    url: 'https://www.mineducacion.gov.co/1621/articles-116042_archivo_pdf1.pdf',
  },
  {
    title: 'Derechos Básicos de Aprendizaje de Lenguaje, versión 2 · Grado 7.º',
    source: 'Ministerio de Educación Nacional de Colombia (2016)',
    detail:
      'DBA de grado 7.º relacionados: comprender diversos tipos de texto a partir de sus contenidos, características formales e intenciones comunicativas (evidencia: inferir la intención comunicativa); inferir el significado de palabras y expresiones según el contexto; e interpretar el lenguaje gestual y corporal como complemento del sentido de los mensajes. Se incluyen también refranes y dichos populares de las regiones de Colombia.',
    url: 'https://www.colombiaaprende.edu.co/sites/default/files/files_public/2022-06/DBA_Lenguaje-min.pdf',
  },
];

export const STATION_CURRICULUM: Record<number, string> = {
  0: 'Nivel 1 · Información explícita e implícita; uso de pistas del texto para inferir (DBA Lenguaje V.2 · grado 7.º).',
  1: 'Nivel 2 · Lenguaje gestual y corporal en la construcción del sentido; intención y emociones (DBA Lenguaje V.2 · grado 7.º).',
  2: 'Nivel 3 · Organización secuencial de ideas, relaciones causa–efecto y reconstrucción de sucesos (EBC Lenguaje, comprensión e interpretación textual).',
  3: 'Nivel 4 · Significado de palabras y expresiones según el contexto; dichos populares, metáforas y poesía (DBA Lenguaje V.2 · grado 7.º).',
  4: 'Nivel 5 · Intención comunicativa, voces del texto y comparación de textos (DBA Lenguaje V.2 · grado 7.º).',
  5: 'Nivel 6 · Inferencia integrada y justificada con evidencias textuales (EBC Lenguaje y DBA Lenguaje V.2).',
};

export const REDA = {
  titulo: 'Navegando entre Líneas: lee, deduce e infiere',
  tipoRecurso: 'Objeto Virtual de Aprendizaje (OVA) · videojuego educativo 3D',
  autor: 'Lausabid Polo Romero',
  institucion: 'Universidad de Córdoba (Colombia)',
  curso: 'Inteligencia Artificial Aplicada a la Educación',
  idioma: 'es-CO',
  area: 'Lenguaje · Comprensión lectora inferencial',
  poblacion: 'Estudiantes de 12 a 13 años (grado séptimo)',
  descripcion:
    'Juego educativo en tercera persona para fortalecer la comprensión inferencial y el paso del pensamiento concreto al abstracto, mediante la navegación por un río y seis casas flotantes con misiones de dificultad creciente.',
  palabrasClave: ['comprensión lectora', 'inferencia', 'pensamiento abstracto', 'literatura', 'lenguaje', 'videojuego educativo', 'Three.js'],
  formato: 'text/html · aplicación web (React, TypeScript, Vite, Three.js)',
  requisitosTecnicos: 'Navegador moderno con WebGL2. Funciona sin conexión después de la primera carga (PWA).',
  licencia: 'CC BY-NC-SA 4.0',
  licenciaUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es',
  identificadorRepositorio: 'Pendiente de asignación por el repositorio institucional',
  version: '1.1.0',
};
