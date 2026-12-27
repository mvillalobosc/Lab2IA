# Verificación técnica · v37

## Recursos

- Píxeles de silueta sin máscara: **0**
- Píxeles con máscaras superpuestas: **0**
- Las 7 máscaras de partes particionan exactamente la silueta (89 889 px).
- El `lineart` renderizado en `TEMPLATE.character` = (300, 590)–(900, 1390) coincide con la
  plantilla impresa; el mejor desplazamiento por correlación es (0, 0).
- `TEMPLATE.markerSize = 67` corresponde al lado real medido de los cuadrados impresos.

## Banco de pruebas sintético

Fotografías simuladas de la hoja (gradiente de iluminación, ruido y desenfoque), medidas
contra la posición esperada del contorno.

| Escena | v27 | v30 |
|---|---|---|
| frontal | four-markers, despl. (1, 0) | 4/4, despl. **(0, 0)** |
| perspectiva leve | **no detecta el QR** | 4/4, despl. (0, 0) |
| perspectiva moderada | four-markers, despl. (1, 1) | 4/4, despl. (0, 0) |
| perspectiva fuerte | **no detecta el QR** | 4/4, despl. (0, 0) |
| hoja girada | four-markers, despl. (0, 1) | 4/4, despl. (0, 0) |
| **una marca tapada por un dedo** | top-markers+qr, despl. **(0, 9)** | *no captura*, conserva la buena |
| **sombra dura sobre la hoja** | top-markers+qr, despl. **(0, 9)** | 4/4, despl. (0, 0) |
| trazos fuera del contorno | four-markers, despl. (1, 1) | 4/4, despl. (0, 0) |
| video 720p | — | 4/4, despl. (0, 0) |
| hoja lejos | — | 4/4, despl. (−1, 0) |

### Barrido de giro (0°–90°, inclinación 25°)

| Giro | 0° | 10° | 20° | 30° | 40° | 50° | 60° | 70° | 80° | 90° |
|---|---|---|---|---|---|---|---|---|---|---|
| v27 | sin QR | sin QR | ok | sin QR | sin QR | ok | ok | ok | ok | sin QR |
| v30 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |

Error de reproyección del QR en v30: 7,1–10,9 px de página (umbral de cordura: 58).
Desplazamiento del registro en todo el barrido: (0, 0), salvo (0, 1) a 90°.

## Refresco de la textura, con el ciclo real de `app.js`

Secuencia: hoja sin pintar 3 s, luego pintada 5 s, con movimiento de mano realista
(~15 px de video por frame) en las dos fases.

| | fase sin pintar | fase pintada |
|---|---|---|
| v29 | 1 captura | **0 capturas nuevas**, `colouredPixels` 0 |
| v30 | 5 capturas | 8 capturas nuevas, `colouredPixels` 80 119 |

Tolerancia real al desenfoque de movimiento (arrastre durante la exposición):

| arrastre | 0 px | 8 px | 16 px | 30 px | 50 px | 80 px |
|---|---|---|---|---|---|---|
| resultado | 4/4, (0,0) | 4/4, (−1,0) | jsQR pierde el QR | sin QR | sin QR | sin QR |

Por eso no hace falta un umbral explícito de movimiento: el frame movido se descarta solo.

## Animación

Amplitud de rotación pico a pico durante la caminata, medida instrumentando el contexto 2D:

| parte | v29 | v30 | referencia |
|---|---|---|---|
| piernas | 5,7° | **45,6°** | una caminata pide ~45° |
| brazos | 18,3° | **49,5°** | |
| cabeza | 1,1° | 9,9° | con retardo sobre la zancada |
| torso | 1,4° | 4,5° | ahora arrastra al resto |
| cola | 8,6° | 35,1° | con retardo |

- Recorrido horizontal: 40,5 px → **91,5 px** (personaje de 210 px de alto).
- Recorrido vertical: 11,5 px → 29,6 px.
- Saludo: la mano sube **34 px** sobre el reposo (v29: 10 px, y parte del tramo la bajaba —
  el ángulo era +33° cuando la geometría del brazo pide −150°).
- Avance lineal en vez de `easeInOut`: antes frenaba en los extremos con las piernas a
  amplitud máxima, o sea patinaba.
- Rotura en articulaciones con amplitudes reales: **1,32% → 0,05%** del cuerpo.
- En un viewport de 390×780, el personaje ocupa x[32..357] y[222..526]: 0 px tocando el borde.

## Voz y coreografía

Por cada 2 ciclos (12,8 s), medido instrumentando `KuromiAnimator`:

| | v30 | v31 |
|---|---|---|
| saludos hablados | 2 | **4** (los 2 segmentos de saludo por ciclo) |
| saltos | 2 | **4** (uno en cada caminata) |
| idioma de la voz | `en-US` siempre | sigue al selector ES/EN/PT |
| frase | `"Hello! I am Kuromi!"` fija | 5 frases por idioma, rotativas |
| globo | `"Hello!"` fijo | localizado |

Elección de voz contra catálogos de dispositivos reales:

| catálogo | es | en | pt |
|---|---|---|---|
| Android/Chrome | Google español | Microsoft Zira | Google português do Brasil |
| iOS/Safari | Mónica | Samantha | Luciana |
| sólo voces masculinas | Jorge | Daniel | Felipe |
| sin voces del idioma | ninguna forzada, `lang=es-ES` | ninguna, `lang=en-US` | ninguna, `lang=pt-BR` |

## Versionado de caché

Simulando la caché del navegador (una URL ya vista devuelve siempre la copia guardada) sobre
un usuario que ya tenía la v27:

| publicación | app.js | animation.js | config.js | i18n.js | resultado |
|---|---|---|---|---|---|
| v31, sólo la entrada versionada | red | **CACHÉ** | **CACHÉ** | **CACHÉ** | mezcla v31+v27 → `setLanguage is not a function` |
| v32, todo sellado | red | red | red | red | grafo completo fresco |

`sellar_version.py` verifica además que no convivan dos queries para el mismo módulo, porque
eso lo instanciaría dos veces.

## Limpieza (v33)

Auditoría estática de exports, claves de config, miembros de clase, i18n, CSS e ids.
Eliminado sólo lo que la auditoría probó muerto:

| qué | por qué |
|---|---|
| `geometry.homography()` | sin una sola referencia; era un alias de `homographyLS` |
| exports de `solveLinearSystem`, `matMul3`, `matInverse3`, `transformPoints` | se usan sólo dentro de `geometry.js`; siguen existiendo, dejan de ser públicos |
| `app.fail()` | nunca se llamaba; el handler de error escribe en `#fatal` directamente |
| `tracker.markerFlags` | se asignaba y no se leía nunca |
| `texture.rectifiedCanvas` / `rectifiedContext` | canvas que nadie leía. Sólo servía de fábrica de `ImageData` y recibía un `putImageData` de **768 KB en cada captura, cada 650 ms, a la nada**. Reemplazado por `new ImageData()` |
| `texture.lastCapture` | estado de instancia que se expandía en el return del mismo bloque: era una local disfrazada |
| `ASSETS.lineart` | ningún módulo lo carga (el archivo se conserva como arte maestro) |

Sin cambios en CSS ni en el HTML: 32 clases y 8 ids definidos, **todos en uso**; ningún id del
HTML queda huérfano; ninguna clave de i18n sin usar; ningún import sin usar.

Regresión posterior a la limpieza: idéntica en las 16 escenas, en el ciclo real de `app.js`
y en la elección de voz.

## Cadena de color, medida capa por capa (v34)

Hoja sin pintar y luego pintada, mismo encuadre:

| capa | sin pintar | pintada |
|---|---|---|
| `capture()` `colouredPixels` | 0 | 80 129 |
| `sourceCanvas` (textura) | 0 con color, medio [189,189,189] | 79 862 con color, medio [154,63,84] |
| `getParts().head` | 0 con color, medio [193,193,193] | 57 499 con color, medio [176,51,74] |
| `getParts().torso` | 0 con color | 12 422 con color, medio [89,92,125] |
| canvas de RA (lo que se dibuja) | — | 22 028 con color, medio [153,62,83] |

Las cuatro capas propagan la pintura. Los mismos módulos v27 también propagan color
(24 900 px, medio [161,78,98]), así que "no aparecen los colores" **no** se explica por
módulos viejos en caché.

## Guarda de versión

| escenario | resultado |
|---|---|
| app.js v34 + config.js v27 (caché) | overlay: "Módulos de versiones distintas… Recargá forzado" |
| todo v34 | no salta |

## Generalización (v37)

La aplicación no sabe de ningún personaje. Auditado: **0 apariciones** de un nombre de
personaje en `js/`, `index.html` y `styles.css` (eran 35).

| era | es |
|---|---|
| `KuromiAnimator` | `CharacterAnimator` |
| `window.__KUROMI_DEBUG__` | `window.__COLOREA_DEBUG__` |
| `QR_PAYLOAD = "clr2:kuromi"` | `QR_PREFIX = "clr2:"` + id en el manifiesto |
| `PART_META` congelado en config | pivotes por personaje |
| `GROUND_Y = 474` constante | `groundY` por personaje |
| textos "Kuromi animada", "Colorea a Kuromi…" | genéricos, en los 3 idiomas |
| plantilla PNG por personaje | se genera desde el manifiesto |

Kuromi queda sólo como **contenido** en `assets/`, igual que cualquier otro personaje.

## Paleta

| token | valor |
|---|---|
| teal | `#00A499` |
| naranjo | `#EA7600` |
| pizarra | `#394049` |

El teal medido en el logo es `#00A79A`. ΔE contra el institucional = **1,68**: imperceptible,
así que se usa el institucional y el logo no desentona al lado. CSS auditado: 0 clases sin
usar, 0 ids sin usar, 0 ids del HTML sin buscar.

## Costo

Con enganche, `update()` gasta 83,8 ms en jsQR y 3,4 ms en los recortes de marcas y el ajuste
(medido con node-canvas, que es bastante más lento que un navegador; sirve de cota superior).
El presupuesto lo domina jsQR, igual que en v27.

## Notas

- La animación no se renderiza hasta que `TextureSampler.ready` es verdadero.
- No existen `models.js`, `vision.js`, Three.js, glTF ni texturas neutras de respaldo.
