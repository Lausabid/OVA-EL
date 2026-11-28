# Sinú entre Líneas: navega, descubre e infiere

OVA / videojuego educativo 3D en tercera persona para estudiantes de **12 a 13 años** (grado 7.º) que fortalece la
**comprensión inferencial** y el paso del pensamiento concreto al abstracto. La protagonista, Lía, navega el **río Sinú**
(Córdoba, Colombia), visita **seis casas flotantes** y resuelve desafíos de lectura acompañada de **Ponchi**, un capibara
(«ponche») que actúa como asistente con voz en español.

- **Autor:** Lausabid Polo Romero · Universidad de Córdoba · Curso: Inteligencia Artificial Aplicada a la Educación
- **Licencia de los contenidos educativos:** CC BY-NC-SA 4.0 (ver `LICENSE-CONTENIDOS.md`)

> **Nota sobre los documentos adjuntos.** Al desarrollar este proyecto no se recibieron archivos adjuntos (documento de
> necesidad cognitiva, objetivos ni rúbrica del profesor); el diseño se basó en el enunciado. Conviene contrastar el OVA con
> esa rúbrica y ajustar textos/objetivos si hay diferencias.

## Stack

React 19 · TypeScript · Vite · Three.js · HTML5/CSS3 (Tailwind 4 para utilidades) · SVG · Web Audio API · Web Speech API ·
LocalStorage · PWA (service worker). Sin backend, sin base de datos, sin autenticación, sin servicios de pago.
Todo (modelos, animaciones, ilustraciones, sonidos) es **procedural**: no hay archivos GLB ni audio de terceros.

## Ejecutar

```bash
npm install
npm run dev       # desarrollo
npm run build     # genera dist/index.html (archivo único con todo inlined)
npm run preview   # sirve dist/
```

Despliegue:

- **Vercel:** importar el repositorio; `vercel.json` ya define build, salida y cabeceras (el service worker no se cachea).
- **GitHub Pages:** el flujo `.github/workflows/pages.yml` compila con `npx vite build --base=./` (ruta relativa, sirve en
  `https://usuario.github.io/repositorio/`) y publica `dist/`. Activar *Settings → Pages → GitHub Actions*.

Depuración: abrir con `?debug` expone `window.__game` (solo para pruebas).

## Estructura

```
src/
  core/        tipos, stores, estado/progreso (LocalStorage), audio, voz, entrada, habilidades
  content/     estaciones 1–6 (lecturas y actividades), bitácora, diálogos, referencias curriculares y REDA
  engine/      motor 3D: Game (bucle, navegación, cámara, colisiones, carga progresiva), río, terreno y vegetación
               instanciada, agua, cielo, personaje, barco, compañero, casas, efectos
  ui/          menú, introducción, HUD, controles táctiles, ejecutor de módulos, actividades, bitácora, mapa,
               ajustes, créditos/REDA, informe y cierre
public/        sw.js, manifest, iconos, offline.html, reda.json
```

## Jugabilidad

1. Comienzas en tierra firme, caminas al muelle, **desamarras** el barco, **abordas** y **enciendes el motor**.
2. Navegas con aceleración, giro y frenado reales; colisiones con orillas, cubiertas y muelle. La ruta luminosa, la baliza de
   destino, la distancia por el río y el mapa te guían. **No se puede pasar de largo una estación** sin completarla
   (barrera de boyas).
3. **Atracas**, desembarcas y exploras la casa. Cada casa tiene tres puestos (módulos) que se desbloquean en orden.
4. Regresas al barco y zarpas. Al completar las seis estaciones: cierre narrativo e **informe de resultados**.

Controles: `W A S D`/flechas, `Shift` correr, `Espacio` frenar, `E` acción, `Q` bajar del barco, `T` piloto asistido,
`J` bitácora, `M` mapa, `H` repetir instrucción, `Esc` ajustes; ratón/táctil para la cámara; joystick táctil.
**No se penaliza la habilidad de navegación:** ningún dato de navegación entra al informe, y el *piloto asistido*
(opcional en Ajustes) sigue la ruta y atraca solo.

## Diseño pedagógico

| Estación | Habilidad | Mecánicas |
|---|---|---|
| 1 El despertar de las pistas | Observación; explícito/implícito | **Diagnóstico sin ayudas (5 ítems)**, concepto con ejemplo interactivo, selección de pistas, elección + justificación, clasificación, escritura |
| 2 El lenguaje de las miradas | Emociones e intenciones | Escena SVG con puntos de observación, elección + justificación, asociación de evidencias, selección de pistas, escritura |
| 3 Las huellas de lo ocurrido | Causas, consecuencias, reconstrucción | Escena de huellas, clasificación causa/consecuencia, secuenciación, causa implícita, escritura |
| 4 Secretos entre líneas | Significados implícitos y figurados | Asociación de expresiones, literal/figurado, contexto, ironía (pistas), interpretación escrita |
| 5 Voces del Sinú | Hechos, opiniones, intención, perspectivas | Clasificación, intención comunicativa, **comparación de dos documentos**, perspectivas, opinión argumentada |
| 6 El horizonte de las palabras | Integración | **Evaluación final** con textos nuevos, sin pistas, una oportunidad por actividad y explicación posterior |

- Cada estación (1–5) incluye conceptualización, ejemplo interactivo, práctica guiada y retroalimentación explicativa.
- **Diagnóstico antes de enseñar:** las primeras respuestas se registran sin ayuda ni corrección inmediata. Las habilidades
  marcadas «para reforzar» **activan apoyo extra** en las prácticas posteriores de esa habilidad (una pista de estrategia
  adicional y el aviso de apoyo).
- Se distingue y registra: **correcta al primer intento**, **lograda con reintentos**, **pistas usadas**, **solución explicada**
  y **actividades completadas** (informe, sin inventar resultados: todo sale de los datos guardados del estudiante).
- Las actividades de escritura se revisan por **ideas clave** (palabras clave por grupos); es una revisión formativa que no
  reemplaza la valoración docente, y así se informa en pantalla.
- Insignias por habilidad, bitácora con páginas desbloqueables (lista de estrategias marcable y tus inferencias escritas),
  mapa, guardado/recuperación y reinicio.

## Referencias curriculares (MEN)

- Ministerio de Educación Nacional (2006). *Estándares Básicos de Competencias del Lenguaje*, grupo 6.º–7.º, factor
  «Comprensión e interpretación textual». https://www.mineducacion.gov.co/1621/articles-116042_archivo_pdf1.pdf
- Ministerio de Educación Nacional (2016). *Derechos Básicos de Aprendizaje de Lenguaje, versión 2*, grado 7.º (intención
  comunicativa, significado según el contexto, lenguaje gestual y corporal, refranes y dichos populares).
  https://www.colombiaaprende.edu.co/sites/default/files/files_public/2022-06/DBA_Lenguaje-min.pdf

Se parafrasean los documentos y se remite al original; conviene verificar la numeración exacta de cada DBA/estándar antes de
citarlos en el informe académico.

## Metadatos REDA

Ver `public/reda.json` y el panel **Créditos y REDA** del juego (título, autor, institución, curso, idioma, población,
descripción, palabras clave, formato, requisitos y licencia). El identificador de repositorio queda **pendiente** de asignación
institucional.

## Rendimiento y accesibilidad

- Gráficos **Alto** (sombras, más vegetación y fauna) y **Lite**; ambos conservan todas las actividades.
- Escenarios por teselas: terreno y vegetación (geometrías **instanciadas**, materiales compartidos) se cargan alrededor del
  jugador y se descargan; las **casas se construyen al acercarse y se liberan al alejarse** (no hay seis estaciones
  permanentes en memoria). Resolución adaptable según los fps.
- Volumen general/voz/efectos/ambiente, silencio, subtítulos, repetir instrucción, alto contraste, texto grande,
  movimiento reducido. Actividades operables por teclado y táctil (sin arrastrar obligatorio) y con descripción textual de las
  escenas.
- **PWA:** `sw.js` usa *network-first* para navegación y recursos, respaldo en caché y `offline.html`, limpia cachés antiguas y
  se activa de inmediato para no mostrar versiones viejas. Tras la primera carga funciona sin conexión.

## Verificación realizada

- `tsc --noEmit` y `npm run build` sin errores.
- Pruebas automáticas en Chromium headless (renderizado por software): carga de la escena, recorrido
  desamarrar → abordar → motor → navegar → atracar → desembarcar → abrir módulo, y un bot que completó **los 18 módulos** de
  las 6 estaciones por la interfaz (desbloqueo, insignias y guardado) sin errores de consola.
- **No** se probó en dispositivos móviles reales, con lector de pantalla ni con estudiantes; la calidad de la voz depende de las
  voces en español instaladas en el navegador/sistema (sin voz se muestran subtítulos). No hay resultados de evaluación con
  estudiantes.
#   O V A - E L  
 