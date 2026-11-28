// Apartado «Contenidos» del OVA: fichas de conceptos, cuentos, historietas, lecturas en la web y consejos.
// Todos los textos y las historietas son originales del autor del OVA (CC BY-NC-SA 4.0).
// Los enlaces externos remiten a sitios públicos de lectura; no se copian sus textos.

/* ------------------------------- Conceptos ------------------------------- */

export interface QuizItem {
  text: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Ficha {
  id: string;
  level: number;
  title: string;
  lead: string;
  points: string[];
  example: { text: string; notes: [string, string][] };
  compare?: { title: string; left: { head: string; items: string[] }; right: { head: string; items: string[] } };
  quiz?: { title: string; items: QuizItem[] };
  tip: string;
}

export const FICHAS: Ficha[] = [
  {
    id: 'explicito',
    level: 1,
    title: 'Lo explícito y lo implícito',
    lead: 'Un texto dice algunas cosas con todas sus letras y deja otras para que el lector las construya. Leer bien es captar las dos.',
    points: [
      'Explícito: se puede señalar con el dedo en el texto (quién, qué, dónde, cuándo).',
      'Implícito: no está escrito, pero el texto lo vuelve probable mediante pistas.',
      'Una pista es un detalle concreto: una acción, un objeto, una palabra elegida, un silencio.',
      'Lo implícito no es lo que a ti se te ocurre: es lo que el texto permite concluir.',
    ],
    example: {
      text: '«Mateo dejó el paraguas junto a la puerta y se sacudió el agua de las botas antes de entrar.»',
      notes: [
        ['Lo que dice', 'Mateo dejó el paraguas y se sacudió las botas.'],
        ['Lo que sugiere', 'Afuera llueve y Mateo cuida la casa donde entra.'],
        ['Pistas', '«paraguas», «agua de las botas», «antes de entrar».'],
      ],
    },
    quiz: {
      title: 'Pruébalo: ¿explícito o implícito?',
      items: [
        { text: 'Carmen llegó a la ciénaga a las cinco de la tarde.', options: ['Explícito', 'Implícito'], answer: 0, why: 'Dice quién, adónde y cuándo; todo está escrito.' },
        { text: 'Al ver la nota, Carmen guardó el lápiz y no volvió a abrir el cuaderno. (¿Que se desanimó?)', options: ['Explícito', 'Implícito'], answer: 1, why: 'El texto no nombra la emoción: se infiere desánimo a partir de sus acciones.' },
        { text: 'Había un hueco en el casco y el agua subía entre las tablas. El bote se hundiría pronto. (¿Que el bote se hundiría?)', options: ['Explícito', 'Implícito'], answer: 0, why: 'La conclusión está dicha en la segunda oración; sería implícita si solo se mencionara el hueco y el agua.' },
      ],
    },
    tip: 'Antes de responder, señala la frase exacta que apoya tu respuesta. Si no puedes señalarla, probablemente es implícito.',
  },
  {
    id: 'inferencia',
    level: 1,
    title: 'Qué es inferir',
    lead: 'Inferir es llegar a una conclusión que el texto no escribe, pero que puedes justificar con pistas y con lo que ya sabes.',
    points: [
      'Una inferencia tiene tres partes: lo que infieres, la pista que la apoya y el conocimiento que conecta ambas.',
      'Es más fuerte cuanto más pistas independientes la sostienen.',
      'Es probable, no segura: una pista nueva puede obligarte a cambiarla.',
      'Fórmula: «Creo que… porque el texto dice… y yo sé que…».',
    ],
    example: {
      text: '«La abuela miró el reloj por tercera vez, apartó la olla del fuego y volvió a asomarse a la ventana.»',
      notes: [
        ['Inferencia', 'Espera a alguien que se está demorando y le preocupa.'],
        ['Pistas', 'Mira el reloj tres veces, aparta la comida, se asoma a la ventana.'],
        ['Lo que sé', 'Quien revisa la hora una y otra vez suele esperar a alguien.'],
      ],
    },
    compare: {
      title: 'Inferencia o suposición',
      left: { head: 'Inferencia sólida', items: ['«La abuela espera a alguien, porque mira el reloj tres veces y se asoma a la ventana.»'] },
      right: { head: 'Suposición', items: ['«La abuela espera a su hijo, que viene de Bogotá.» (Ninguna pista dice quién es ni de dónde viene.)'] },
    },
    tip: 'Si no puedes decir «porque el texto dice…», estás suponiendo, no infiriendo.',
  },
  {
    id: 'emociones',
    level: 2,
    title: 'Gestos, emociones e intenciones',
    lead: 'Los gestos, la voz, las acciones y los silencios muestran lo que siente y quiere un personaje, aunque el texto no lo nombre.',
    points: [
      'Emoción: lo que siente. Intención: lo que quiere lograr. Motivación: la razón profunda por la que actúa.',
      'Una misma acción puede significar cosas distintas; el contexto decide (una risa puede ser alegría o nervios).',
      'Cuando lo que el personaje dice contradice lo que hace, suele pesar más lo que hace.',
      'Nombra la emoción y cita la pista que la muestra: sin la pista, solo es una opinión.',
    ],
    example: {
      text: '«—Estoy bien —dijo Sofía, y siguió doblando la misma camiseta por cuarta vez, sin levantar la mirada.»',
      notes: [
        ['Lo que dice', 'Que está bien.'],
        ['Lo que muestra', 'Nerviosismo o tristeza que prefiere ocultar.'],
        ['Pistas', 'Repite la acción, evita la mirada.'],
      ],
    },
    compare: {
      title: 'Lo que dice y lo que muestra',
      left: { head: 'Lo que dice', items: ['«No me importa.»', '«Estoy bien.»', '«Ya me da lo mismo.»'] },
      right: { head: 'Lo que puede mostrar', items: ['Que sí le importa: se muerde el labio.', 'Que no lo está: no levanta la mirada.', 'Que se contiene: aprieta los puños.'] },
    },
    quiz: {
      title: 'Pruébalo: ¿qué emoción sugiere?',
      items: [
        { text: 'Pedro se tapó la cara con la gorra y caminó pegado a la pared.', options: ['Orgullo', 'Vergüenza', 'Aburrimiento'], answer: 1, why: 'Esconder el rostro y evitar a los demás son pistas de vergüenza.' },
        { text: 'Lucía cruzó los brazos y golpeó el piso con el pie cuando le dijeron que esperara.', options: ['Impaciencia', 'Gratitud', 'Sorpresa'], answer: 0, why: 'Golpear el piso y cruzar los brazos muestran molestia por la demora.' },
        { text: 'Don Beto repasó dos veces el discurso, tomó agua y se aflojó el cuello de la camisa.', options: ['Alegría', 'Nervios', 'Enojo'], answer: 1, why: 'Repasar, tomar agua y aflojarse el cuello son señales de tensión antes de hablar.' },
      ],
    },
    tip: 'Lee el cuerpo del personaje como un segundo texto: manos, mirada, voz, pausas.',
  },
  {
    id: 'causa',
    level: 3,
    title: 'Causas y consecuencias',
    lead: 'Los sucesos de un texto se encadenan. Reconocer qué provocó qué permite reconstruir lo ocurrido, incluso lo que nadie escribió.',
    points: [
      'Causa: por qué ocurre algo. Consecuencia: lo que ocurre después.',
      'Conectores de causa: porque, ya que, debido a. De consecuencia: por eso, así que, en consecuencia.',
      'Una consecuencia puede ser causa del siguiente hecho: así se forma una cadena.',
      'A veces la causa no aparece escrita: se reconstruye con las huellas que dejó.',
      'Cuidado: que un hecho ocurra después de otro no prueba que sea su consecuencia.',
    ],
    example: {
      text: '«El río amaneció color barro. Los pescadores guardaron las atarrayas y los niños no tomaron el camino de la orilla.»',
      notes: [
        ['Causa no escrita', 'Lluvias fuertes aguas arriba.'],
        ['Cadena', 'Lluvia → río crecido y turbio → no se puede pescar → camino peligroso.'],
        ['Pistas', 'Agua «color barro», atarrayas guardadas, camino evitado.'],
      ],
    },
    quiz: {
      title: 'Pruébalo: ¿causa o consecuencia?',
      items: [
        { text: 'Como el motor se quedó sin gasolina, la lancha tuvo que remar hasta el muelle. (Se quedó sin gasolina)', options: ['Causa', 'Consecuencia'], answer: 0, why: 'Es el motivo por el que ocurrió lo demás.' },
        { text: 'Llovió toda la noche; por eso el patio amaneció inundado. (El patio amaneció inundado)', options: ['Causa', 'Consecuencia'], answer: 1, why: 'Ocurre después y como resultado de la lluvia; el conector «por eso» lo anuncia.' },
      ],
    },
    tip: 'Pregunta dos veces: «¿por qué pasó?» y «¿qué pasó después?». Anota el orden antes de explicar.',
  },
  {
    id: 'figurado',
    level: 4,
    title: 'Sentido literal, figurado e ironía',
    lead: 'Las palabras no siempre significan lo que dicen. El contexto —quién habla, a quién y en qué situación— decide el sentido.',
    points: [
      'Literal: las palabras significan exactamente lo que dicen. Figurado: significan otra cosa (dichos, comparaciones, metáforas).',
      'Prueba: si lo literal no encaja con la situación, busca un sentido figurado.',
      'Ironía: se dice lo contrario de lo que se piensa; la situación delata el verdadero sentido.',
      'Un mismo dicho puede cambiar de sentido según el contexto en el que se use.',
    ],
    example: {
      text: '«Después de tres horas de trancón, Rafa suspiró: —Qué bueno que salimos temprano.»',
      notes: [
        ['Lo que dice', 'Que fue bueno salir temprano.'],
        ['Lo que quiere decir', 'Que salir temprano no sirvió de nada: es una ironía.'],
        ['Pistas', 'Tres horas de trancón, el suspiro, el contraste con la frase.'],
      ],
    },
    compare: {
      title: 'Mismas palabras, distinto sentido',
      left: { head: 'Literal', items: ['«Dejé el agua en la mesa.»', '«Se rompió una teja.»'] },
      right: { head: 'Figurado', items: ['«Se me hizo agua la boca al ver el sancocho.» (Me provocó muchas ganas.)', '«Le tocó cargar con el muerto.» (Asumir la culpa o la tarea ajena.)'] },
    },
    quiz: {
      title: 'Pruébalo: ¿literal, figurado o irónico?',
      items: [
        { text: 'A María le tocó cargar con el muerto en el trabajo en grupo.', options: ['Literal', 'Figurado', 'Irónico'], answer: 1, why: 'Nadie carga un muerto: significa asumir una responsabilidad que no era suya.' },
        { text: 'Con el aguacero se rompió una teja y cayó agua en la cocina.', options: ['Literal', 'Figurado', 'Irónico'], answer: 0, why: 'Las palabras describen exactamente lo ocurrido.' },
        { text: 'Llegó empapado a la casa y dijo: «¡Qué día tan seco!».', options: ['Literal', 'Figurado', 'Irónico'], answer: 2, why: 'Dice lo contrario de lo que ocurre; la situación (empapado) revela la ironía.' },
      ],
    },
    tip: 'Pregunta: ¿tiene sentido si lo tomo al pie de la letra? Si no, busca el otro sentido en la situación.',
  },
  {
    id: 'hecho',
    level: 5,
    title: 'Hecho y opinión',
    lead: 'Un hecho se puede comprobar; una opinión expresa lo que alguien piensa o siente. Distinguirlos protege al lector de dejarse convencer sin pruebas.',
    points: [
      'Pregunta clave: ¿se puede comprobar con datos, documentos o pruebas?',
      'Un hecho puede ser verdadero o falso; lo importante es que se puede verificar. «El Sinú mide 10 km» es un hecho (falso).',
      'Las opiniones suelen traer palabras valorativas: mejor, peor, hermoso, injusto, debería, creo que.',
      'Algunas opiniones se disfrazan de dato: «Todos saben que…» no es una prueba.',
      'Un buen texto apoya sus opiniones con hechos.',
    ],
    example: {
      text: '«Según el boletín, llovió 80 mm en tres horas; fue la peor tormenta que ha visto este pueblo.»',
      notes: [
        ['Hecho', '«Llovió 80 mm en tres horas»: se puede revisar en el boletín.'],
        ['Opinión', '«Fue la peor tormenta…»: es una valoración de quien habla.'],
        ['Pista', 'La fuente («según el boletín») y la cifra frente a «peor».'],
      ],
    },
    compare: {
      title: 'Cómo reconocerlos',
      left: { head: 'Hecho', items: ['Montería es la capital del departamento de Córdoba.', 'El agua hierve a 100 °C al nivel del mar.', 'El muelle cerró el sábado.'] },
      right: { head: 'Opinión', items: ['El Sinú es el río más hermoso del país.', 'Estudiar de noche es mejor que de día.', 'Es injusto que cierren el muelle.'] },
    },
    quiz: {
      title: 'Pruébalo: ¿hecho u opinión?',
      items: [
        { text: 'Montería es la capital de Córdoba.', options: ['Hecho', 'Opinión'], answer: 0, why: 'Se puede comprobar en un mapa o en un documento oficial.' },
        { text: 'Las tardes junto al río son lo mejor que tiene el pueblo.', options: ['Hecho', 'Opinión'], answer: 1, why: '«Lo mejor» es una valoración personal.' },
        { text: 'Según el boletín, llovió 80 mm en tres horas.', options: ['Hecho', 'Opinión'], answer: 0, why: 'Hay una medición y una fuente que se pueden revisar.' },
        { text: 'Todos saben que el pescado de aquí es el más fresco.', options: ['Hecho', 'Opinión'], answer: 1, why: 'Parece un dato, pero «todos saben» y «el más fresco» no se pueden comprobar: es una opinión disfrazada.' },
        { text: 'El 12 de mayo el muelle estuvo cerrado por mantenimiento.', options: ['Hecho', 'Opinión'], answer: 0, why: 'Una fecha y un suceso concreto se pueden verificar con registros.' },
      ],
    },
    tip: 'Subraya las palabras valorativas. Si quitas esas palabras y todavía queda algo comprobable, ahí está el hecho.',
  },
  {
    id: 'perspectiva',
    level: 5,
    title: 'Intención y perspectiva',
    lead: 'Todo texto se escribe para algo y desde algún lugar. Descubrirlos te dice cuánto confiar y cómo leer lo que se afirma.',
    points: [
      'Intención comunicativa: para qué se produjo el texto: informar, convencer, entretener, advertir o expresar sentimientos.',
      'Pistas de intención: el formato (noticia, aviso, cuento), el tono y las palabras elegidas.',
      'Perspectiva: el lugar desde el que habla cada voz. Un pescador y un turista cuentan distinto la misma creciente.',
      'Comparar textos ayuda a separar lo que todos afirman de lo que depende del punto de vista.',
      'Pregúntate: ¿quién habla?, ¿a quién le habla?, ¿qué quiere lograr?',
    ],
    example: {
      text: '«¡Última oportunidad! Solo hoy, lanchas a mitad de precio al Caño Viejo.»',
      notes: [
        ['Intención', 'Convencer de comprar ya.'],
        ['Pistas', 'Exclamación, «última oportunidad», «solo hoy»: crean urgencia.'],
        ['Pregunta', '¿Quién gana si yo compro hoy?'],
      ],
    },
    compare: {
      title: 'Un mismo suceso, dos perspectivas',
      left: { head: 'Pescador', items: ['«La creciente nos dejó sin faena: perdimos tres días de trabajo.»'] },
      right: { head: 'Turista', items: ['«La creciente fue un espectáculo: el río parecía un mar.»'] },
    },
    tip: 'Antes de aceptar una afirmación, nombra quién la dice y qué podría ganar o sentir al decirla.',
  },
  {
    id: 'justificar',
    level: 6,
    title: 'Justificar una inferencia',
    lead: 'Inferir sin justificar es adivinar. Justificar es mostrar el camino: qué infieres, con qué pistas y por qué esas pistas llevan allí.',
    points: [
      'Reúne pistas de distintas partes del texto: una sola rara vez basta.',
      'Descarta explicaciones que el texto contradice o que no tienen ninguna pista.',
      'Estructura: «Infiero que… / porque el texto dice… / y además… / lo sé porque…».',
      'Revisa: ¿alguien que no pensó como tú entendería de dónde sacaste la idea?',
    ],
    example: {
      text: '«La lancha de don Elías seguía amarrada, cubierta de hojas secas. En la tienda nadie lo veía desde el martes. Su vecina regaba, cada tarde, las matas de su patio.»',
      notes: [
        ['Inferencia', 'Don Elías lleva días ausente y alguien de confianza cuida su casa.'],
        ['Evidencias', 'Hojas secas (lleva días sin moverse), nadie lo ve desde el martes, la vecina riega.'],
        ['Descartada', '«Se fue de viaje a Cartagena»: ninguna pista lo dice.'],
      ],
    },
    compare: {
      title: 'Débil frente a justificada',
      left: { head: 'Débil', items: ['«Don Elías se fue.» (No dice por qué lo cree.)'] },
      right: { head: 'Justificada', items: ['«Don Elías lleva días fuera, porque su lancha está cubierta de hojas secas y nadie lo ve desde el martes; además, su vecina cuida el patio.»'] },
    },
    tip: 'Cuenta tus evidencias: si tienes menos de dos, busca otra pista antes de escribir la conclusión.',
  },
];

/* ------------------------------- Consejos ------------------------------- */

export const TIPS: { title: string; items: string[] }[] = [
  {
    title: 'Antes de leer',
    items: ['Mira el título y el formato: ¿es cuento, noticia, aviso o poema?', 'Pregúntate para qué te sirve leerlo.', 'Anticipa de qué podría tratar y revísalo al terminar.'],
  },
  {
    title: 'Mientras lees',
    items: ['Subraya pistas: acciones, objetos y palabras que llamen tu atención.', 'Detente cuando algo no cuadre y vuelve a leer ese fragmento.', 'Anota dudas: algunas se resuelven más adelante.'],
  },
  {
    title: 'Después de leer',
    items: ['Resume en una frase lo que el texto dice y en otra lo que sugiere.', 'Escribe tu inferencia con «porque».', 'Compárala con la de un compañero y discutan las pistas.'],
  },
  {
    title: 'Errores frecuentes al inferir',
    items: ['Inventar datos que el texto no da.', 'Quedarse con una sola pista.', 'Confundir lo que tú opinas con lo que el texto dice.', 'No revisar si una pista posterior contradice tu idea.'],
  },
];

/* ------------------------------- Cuentos ------------------------------- */

export interface Story {
  id: string;
  title: string;
  kind: string;
  focus: string;
  blurb: string;
  pages: string[];
  questions: { q: string; a: string }[];
}

export const STORIES: Story[] = [
  {
    id: 'abuelo',
    title: 'La olla fría del abuelo',
    kind: 'Cuento',
    focus: 'Emociones e implícitos',
    blurb: 'Una casa en silencio, objetos fuera de lugar y un abuelo que no cuenta todo.',
    pages: [
      'Cuando Mateo llegó a la casa del abuelo, la puerta estaba entreabierta. No era raro: Anselmo vivía junto a la ciénaga y casi nunca cerraba con llave. Lo raro era el silencio. Ni radio, ni el golpe del pilón, ni el tarareo de boleros.',
      'En la cocina, el café seguía en la olla, frío y con una nata oscura. Sobre la mesa estaban el sombrero y las gafas, uno encima de las otras, puestos con cuidado. Mateo los miró un buen rato antes de atreverse a tocar algo.',
      'Salió al patio. La hamaca se mecía sola con la brisa y, en el suelo, había un cuaderno abierto con la letra temblorosa del abuelo: una lista de nombres, cada uno con una fecha. El último renglón estaba incompleto: «Para Mateo, cuando cumpla trece: …».',
      '—¿Abuelo? —llamó, bajito.\n\nDesde el muelle llegó un tosido y el chapoteo de un remo. Mateo corrió. Anselmo remaba despacio, con una bolsa de tela mojada sobre las rodillas.\n\n—Fui por tu regalo —dijo sin mirarlo, como quien confiesa una travesura—. No quería que lo vieras antes de tiempo.',
      'Mateo sonrió, aunque le ardían los ojos. Ayudó a amarrar el bote y, sin decir palabra, guardó las gafas del abuelo en el bolsillo de su camisa. Esa noche el café se calentó dos veces.',
    ],
    questions: [
      {
        q: '¿Qué siente Mateo al entrar a la casa? ¿Qué pistas lo muestran?',
        a: 'Preocupación o miedo. El texto nunca lo dice, pero Mateo nota el silencio, mira los objetos «un buen rato» antes de tocarlos y llama «bajito».',
      },
      {
        q: '¿Por qué el abuelo no mira a Mateo cuando le habla?',
        a: 'Se siente como alguien que hizo una travesura y quiere sorprender a su nieto; evitar la mirada sugiere pena y ternura. La pista es la comparación «como quien confiesa una travesura».',
      },
      {
        q: '¿Qué quiere decir «esa noche el café se calentó dos veces»?',
        a: 'Que la conversación se alargó: volvieron a calentar el café porque se enfrió mientras hablaban. Es una forma indirecta de decir que pasaron un buen rato juntos.',
      },
    ],
  },
  {
    id: 'mohan',
    title: 'Lo que el Mohán le dijo a Tomás',
    kind: 'Leyenda',
    focus: 'Causas y significado',
    blurb: 'Una leyenda de la ciénaga que puede leerse como relato y como advertencia.',
    pages: [
      'Dicen los viejos de la ciénaga que, hace mucho, un pescador llamado Tomás nunca devolvía al agua los peces pequeños. «Pescado es pescado», decía, y llenaba la canoa hasta que el borde casi rozaba la superficie.',
      'Con los años, las redes de Tomás empezaron a salir cada vez más livianas. Los demás pescadores culpaban al verano; Tomás culpaba a la mala suerte. Nadie notó que ya casi no se veían bocachicos jóvenes cerca de los juncos.',
      'Una noche sin luna, Tomás remó hasta lo más hondo. Del agua negra salió una voz grave: «Quien se lleva todo el río termina sin río». Alcanzó a ver unos ojos como brasas, y la canoa se llenó de neblina.',
      'A la mañana siguiente encontraron la canoa a la deriva, vacía, con la red seca y los remos bien atados. Desde entonces cuentan que, en las noches oscuras, el Mohán vigila la ciénaga y que a quien pesca de más se le enreda la red en el fondo.',
      'Hoy los pescadores respetan la veda: durante algunos meses dejan descansar el agua. Dicen que es por el Mohán. Los biólogos dicen que es para que los peces crezcan y se reproduzcan. Quizá, piensan los abuelos, sean la misma razón contada de dos maneras.',
    ],
    questions: [
      {
        q: '¿Por qué las redes de Tomás salían cada vez más livianas? ¿Quién lo nota en el texto?',
        a: 'Porque pescaba en exceso y se llevaba incluso los peces pequeños, que no alcanzaban a crecer. Ningún personaje lo nota: lo infiere el lector con la pista de los «bocachicos jóvenes» que ya no se ven.',
      },
      {
        q: '¿Qué función cumple esta leyenda en la comunidad?',
        a: 'Transmite una norma de cuidado del río: enseña a no pescar de más. Se infiere porque el relato termina conectándose con la veda de hoy.',
      },
      {
        q: '¿A qué se refiere la frase «la misma razón contada de dos maneras»?',
        a: 'A que la explicación de la leyenda y la científica llevan a la misma conducta —proteger a los peces—: una usa un relato que impone respeto y la otra usa datos.',
      },
    ],
  },
  {
    id: 'creciente',
    title: 'Una noche, tres versiones',
    kind: 'Crónica',
    focus: 'Hechos, opiniones y perspectivas',
    blurb: 'Un cronista, una vendedora, un niño y una ingeniera cuentan la misma creciente.',
    pages: [
      'EL CRONISTA\nEl sábado llovió durante dos días seguidos. Entre las seis de la tarde y la medianoche, el río subió 90 centímetros, según la regla del muelle. El alcalde ordenó cerrar el puerto hasta el lunes.',
      'DOÑA ROSA, vendedora de pescado\n«Es la peor creciente de mi vida. Perdí tres días de venta y el pescado se dañó en la nevera. El alcalde cerró el puerto sin avisar: una falta de respeto con la gente que vive del río.»',
      'SAMUEL, 11 años\n«Fue lo más bonito del año. Desde el balcón vi pasar troncos enteros y una canoa sola, como un barco fantasma. Mi papá dice que hay que tener miedo, pero yo solo sentí emoción.»',
      'PAOLA RUIZ, ingeniera de gestión del riesgo\n«Con 90 centímetros en seis horas, el agua quedó a menos de 20 centímetros del borde del muelle. Cerrar el puerto fue prudente: evitó que alguien resbalara o que una lancha se soltara.»',
      'EL CRONISTA\nAl amanecer del domingo el río empezó a bajar. Nadie resultó herido. Doña Rosa reabrió su puesto el lunes; Samuel pidió, para el próximo invierno, un balcón más grande.',
    ],
    questions: [
      {
        q: 'Señala dos hechos y dos opiniones del texto.',
        a: 'Hechos: el río subió 90 centímetros; el puerto se cerró hasta el lunes. Opiniones: «la peor creciente de mi vida», «lo más bonito del año»; también «cerrar el puerto fue prudente».',
      },
      {
        q: '¿Por qué valoran de forma distinta el cierre del puerto Doña Rosa y la ingeniera?',
        a: 'Hablan desde lugares distintos: Doña Rosa pierde ventas y vive del río; la ingeniera evalúa el riesgo para las personas. Cada perspectiva destaca lo que le afecta o le preocupa.',
      },
      {
        q: '¿En qué se diferencia la intención del cronista de la de los demás?',
        a: 'El cronista busca informar con datos medibles y sin juicios; los testimonios expresan sentimientos o defienden una postura.',
      },
    ],
  },
];

/* ------------------------------ Historietas ------------------------------ */

export type SceneId = 'dock' | 'shore' | 'room' | 'river';
export type PropId = 'hammock' | 'thermos' | 'boat' | 'prints' | 'hat' | 'gauge' | 'rain' | 'umbrella';
export type CharId = 'lia' | 'ponchi' | 'ramiro' | 'sara';

export interface ComicPanel {
  scene: SceneId;
  props?: PropId[];
  chars?: { who: CharId; x: number; flip?: boolean }[];
  caption?: string;
  bubbles?: { text: string; x: number; y: number; think?: boolean }[];
  board?: { title: string; cols: { head: string; items: string[] }[] };
}

export interface Comic {
  id: string;
  title: string;
  focus: string;
  blurb: string;
  pages: ComicPanel[][];
  closing: { q: string; a: string };
}

export const COMICS: Comic[] = [
  {
    id: 'hamaca',
    title: 'La hamaca vacía',
    focus: 'Inferir con pistas',
    blurb: 'Lía llega al muelle y el abuelo no está. ¿Qué pasó?',
    pages: [
      [
        {
          scene: 'dock',
          props: ['hammock'],
          chars: [{ who: 'lia', x: 8 }],
          caption: 'Lunes, 6:00 a. m. Muelle de la ciénaga.',
          bubbles: [{ text: '¡Abuelo! Ya traje el pan.', x: 28, y: 6 }],
        },
        {
          scene: 'dock',
          props: ['thermos', 'boat'],
          chars: [
            { who: 'lia', x: 6 },
            { who: 'ponchi', x: 40, flip: true },
          ],
          bubbles: [
            { text: 'Su termo está lleno… y su bote sigue amarrado.', x: 4, y: 6 },
            { text: '¿?', x: 54, y: 34, think: true },
          ],
        },
      ],
      [
        {
          scene: 'shore',
          props: ['prints'],
          chars: [
            { who: 'lia', x: 4 },
            { who: 'ponchi', x: 28, flip: true },
          ],
          caption: 'En el barro, huellas de botas. Van hacia el pueblo.',
          bubbles: [
            { text: 'Pasos largos y muy separados…', x: 52, y: 22 },
            { text: 'Iba apurado.', x: 4, y: 22 },
          ],
        },
        {
          scene: 'room',
          props: ['hat'],
          chars: [
            { who: 'lia', x: 6 },
            { who: 'ponchi', x: 38, flip: true },
          ],
          bubbles: [
            { text: 'Y su sombrero sigue en el gancho. Salió sin él.', x: 34, y: 6 },
            { text: 'El abuelo nunca sale sin sombrero.', x: 2, y: 44, think: true },
          ],
        },
      ],
      [
        {
          scene: 'room',
          chars: [{ who: 'lia', x: 4 }],
          caption: 'Lía anota en su Cuaderno de Pistas:',
          board: {
            title: 'Cuaderno de Pistas',
            cols: [{ head: 'Lo que vi', items: ['Termo lleno', 'Bote amarrado', 'Huellas hacia el pueblo, con pasos largos', 'Sombrero en el gancho'] }],
          },
        },
        {
          scene: 'dock',
          chars: [
            { who: 'lia', x: 8 },
            { who: 'ponchi', x: 42, flip: true },
          ],
          bubbles: [
            { text: 'Entonces creo que…', x: 4, y: 8, think: true },
            { text: '¿Y qué pista lo sostiene?', x: 50, y: 20 },
          ],
        },
      ],
    ],
    closing: {
      q: '¿Qué infieres que pasó con el abuelo? ¿Con qué pistas lo justificas?',
      a: 'Una inferencia sólida: el abuelo salió de prisa y a pie hacia el pueblo, por algo urgente. Lo sostienen las pistas: dejó el termo lleno y el sombrero (no se preparó), no usó el bote y las huellas con pasos largos indican prisa. En cambio, decir que «le pasó algo malo» o «viajó a Cartagena» sería suponer, porque ninguna pista lo dice.',
    },
  },
  {
    id: 'lluvia',
    title: 'Tres versiones de una lluvia',
    focus: 'Hechos, opiniones y perspectivas',
    blurb: 'Lía investiga una creciente para el periódico escolar y escucha voces distintas.',
    pages: [
      [
        {
          scene: 'river',
          props: ['gauge', 'rain'],
          chars: [
            { who: 'lia', x: 6 },
            { who: 'ponchi', x: 38, flip: true },
          ],
          caption: 'Domingo. Lía investiga la creciente para el periódico escolar.',
          bubbles: [
            { text: 'La regla del muelle marca 90 cm más que ayer.', x: 3, y: 30 },
            { text: 'Eso se puede medir.', x: 44, y: 8 },
          ],
        },
        {
          scene: 'dock',
          chars: [
            { who: 'ramiro', x: 54, flip: true },
            { who: 'lia', x: 6 },
          ],
          bubbles: [
            { text: '¡La peor tormenta en cien años! Nadie vio nada igual.', x: 50, y: 4 },
            { text: '¿Cien años? ¿Quién lo comprobó?', x: 2, y: 30, think: true },
          ],
        },
      ],
      [
        {
          scene: 'shore',
          props: ['umbrella'],
          chars: [
            { who: 'sara', x: 52, flip: true },
            { who: 'ponchi', x: 14 },
          ],
          bubbles: [
            { text: 'Para mí fue lindo: el río cantó toda la noche.', x: 50, y: 4 },
            { text: 'Eso es lo que ella sintió.', x: 2, y: 14, think: true },
          ],
        },
        {
          scene: 'room',
          chars: [{ who: 'lia', x: 6 }],
          caption: 'Boletín del muelle: «80 mm de lluvia en 3 horas».',
          bubbles: [{ text: 'Esto sí es un dato: hay una medición y una fuente.', x: 34, y: 30 }],
        },
      ],
      [
        {
          scene: 'room',
          chars: [{ who: 'lia', x: 4 }],
          caption: 'Lía ordena lo que escuchó:',
          board: {
            title: 'Para mi crónica',
            cols: [
              { head: 'Hechos', items: ['Regla: +90 cm', '80 mm en 3 horas'] },
              { head: 'Opiniones', items: ['«La peor tormenta en cien años»', '«El río cantó toda la noche»'] },
            ],
          },
        },
        {
          scene: 'dock',
          chars: [
            { who: 'lia', x: 8 },
            { who: 'ponchi', x: 42, flip: true },
          ],
          bubbles: [
            { text: 'Misma lluvia, voces distintas.', x: 4, y: 8 },
            { text: '¿Por qué cuentan tan distinto?', x: 50, y: 20, think: true },
          ],
        },
      ],
    ],
    closing: {
      q: '¿Qué diferencia a Don Ramiro y a Sara, si vivieron la misma lluvia?',
      a: 'Cada uno habla desde lo que vive. Don Ramiro depende de la pesca y la creciente le preocupa; por eso la exagera («la peor en cien años», algo que no se puede comprobar). Sara la vive como espectáculo y la describe con belleza. Ambas son opiniones desde perspectivas distintas; los hechos son lo medible: +90 cm y 80 mm en tres horas.',
    },
  },
];

/* ------------------------------ Lecturas en la web ------------------------------ */

export interface WebReading {
  title: string;
  source: string;
  group: 'Cuentos, fábulas y poesía' | 'Historietas y cómics';
  desc: string;
  practice: string;
  url: string;
}

export const WEB_READINGS: WebReading[] = [
  {
    title: 'Leer es mi cuento 1',
    source: 'Colombia Aprende · MEN y MinCultura',
    group: 'Cuentos, fábulas y poesía',
    desc: 'Colección de cuentos ilustrados del Plan Nacional de Lectura y Escritura, para leer en línea o descargar.',
    practice: 'Para practicar: intención y emociones de los personajes.',
    url: 'https://www.colombiaaprende.edu.co/recurso-coleccion/leer-es-mi-cuento-1',
  },
  {
    title: 'Leer es mi cuento 2',
    source: 'Colombia Aprende · MEN y MinCultura',
    group: 'Cuentos, fábulas y poesía',
    desc: 'Segunda entrega con Cuentos de la selva, fábulas de Samaniego, poesía en español y más.',
    practice: 'Para practicar: sentido figurado y moraleja.',
    url: 'https://colombiaaprende.edu.co/recurso-coleccion/leer-es-mi-cuento-2',
  },
  {
    title: 'Cuentos de la selva',
    source: 'Horacio Quiroga · Wikisource',
    group: 'Cuentos, fábulas y poesía',
    desc: 'Relatos con animales que piensan y toman decisiones. Empieza por «Las medias de los flamencos».',
    practice: 'Para practicar: causas, consecuencias e intenciones.',
    url: 'https://es.wikisource.org/wiki/Cuentos_de_la_selva',
  },
  {
    title: 'El dinosaurio',
    source: 'Augusto Monterroso · Ciudad Seva',
    group: 'Cuentos, fábulas y poesía',
    desc: 'Un cuento de una sola línea que dice muy poco y sugiere muchísimo.',
    practice: 'Para practicar: lo implícito y la interpretación abierta.',
    url: 'https://ciudadseva.com/texto/el-dinosaurio/',
  },
  {
    title: 'Simón el bobito',
    source: 'Rafael Pombo · Wikisource',
    group: 'Cuentos, fábulas y poesía',
    desc: 'Un clásico colombiano en verso: humor, diálogo y personajes que no entienden lo que se les dice.',
    practice: 'Para practicar: ironía y lenguaje figurado.',
    url: 'https://es.wikisource.org/wiki/Sim%C3%B3n_el_bobito',
  },
  {
    title: 'Fábulas de Esopo',
    source: 'Wikisource',
    group: 'Cuentos, fábulas y poesía',
    desc: 'Fábulas breves con moraleja, ideales para leer y explicar con tus palabras.',
    practice: 'Para practicar: significado implícito y moraleja.',
    url: 'https://es.wikisource.org/wiki/F%C3%A1bulas_de_Esopo',
  },
  {
    title: 'Cómics colombianos para leer gratis',
    source: 'Biblored · Biblioteca Digital de Bogotá',
    group: 'Historietas y cómics',
    desc: 'Selección de historietas y novelas gráficas de autores colombianos, con sinopsis de cada obra.',
    practice: 'Para practicar: leer imagen y texto a la vez.',
    url: 'https://www.biblored.gov.co/noticias/recomendados-comic-colombiano',
  },
  {
    title: 'Cómics colombianos para leer en línea',
    source: 'Altais Comics',
    group: 'Historietas y cómics',
    desc: 'Lista de historietas colombianas disponibles en internet. Revisa la sinopsis y la edad recomendada antes de leer.',
    practice: 'Para practicar: perspectiva del narrador.',
    url: 'https://altais-comics.com/2020/05/04/comics-colombianos-en-linea',
  },
];
