# js/

[Español](#español) · [English](#english)

## Español

Esta carpeta contiene el código fuente de [PaleoColor CL](../README.md), escrita como módulos ES nativos sin dependencias externas ni empaquetador. Cada página carga un módulo de entrada y ese módulo importa el resto:

| Página | Scripts que carga |
|---|---|
| `index.html` | `vendor/jsQR.js` como script clásico y `app.js` como módulo. |
| `plantillas.html` | `vendor/qrcode.js` como script clásico y `plantillas.js` como módulo. |
| `textos.html` | `textos.js` como módulo. |

Todos los `import` relativos llevan el sufijo `?v=<versión>` (hoy `?v=106`). `tools/sellar_version.py` los reescribe cuando cambia `APP_VERSION` en `config.js`, para que el navegador no mezcle módulos de dos versiones guardados en su caché. Un módulo nuevo debe importarse con ese mismo sufijo.

### Módulos

| Archivo | Qué hace |
|---|---|
| `app.js` | Controla el visor: pantalla de inicio, cámara, ciclo de detección, menú e idioma. Une el seguimiento de la hoja, la captura de color, la animación y la tarjeta de datos. Su constante `BUILD` debe coincidir con `APP_VERSION`. |
| `config.js` | Define las constantes compartidas: `APP_VERSION`, la geometría de la hoja (1200 x 1704 px de página, el QR entre los puntos 480,126 y 720,366, cuatro marcas negras de 67 px), los marcos `vertical`, `apaisado` y `cuadrado`, las rutas de `assets/characters/`, el prefijo `clr2:` del QR y los parámetros de captura, registro y despliegue. |
| `characters.js` | Lee `assets/characters/index.json` y los manifiestos, valida cada manifiesto y obtiene el `id` del personaje a partir del texto del QR. |
| `tracker.js` | Busca el QR y las cuatro marcas en cada cuadro de video, calcula la homografía de la hoja y sostiene la pose mientras la hoja se mueve poco. |
| `geometry.js` | Implementa el álgebra de homografías (normalización de Hartley y ajuste por mínimos cuadrados) y utilidades de puntos que usan el seguimiento y la captura. |
| `texture.js` | Muestrea desde el video los colores pintados dentro del marco del personaje y arma la textura de cada parte. |
| `tear.js` | Atenúa el dibujo impreso bajo el personaje animado con un velo que sigue su silueta. |
| `animation.js` | Anima al personaje con su textura: aplica la coreografía, mueve las partes, dispara la voz y el ambiente y elige la voz del sistema según el idioma. |
| `rig.js` | Define los movimientos de las partes y las coreografías (`correteo`, `nada`, `vuela`, `alzada`, `parada`, `camina` y `desfile`), y prepara cada personaje con su perfil de `motion-profiles.js`. |
| `motion-profiles.js` | Guarda el perfil de movimiento de las 50 especies: sentido, duración del ciclo y función y radio de unión de cada parte. |
| `projection.js` | Calcula la proyección de la capa animada con la perspectiva de la hoja. |
| `photo.js` | Lee una foto local de la hoja: busca el QR y las marcas, revisa la iluminación y captura la pintura. |
| `gallery.js` | Controla la ventana con los dibujos sin pintar y con la animación ya capturada: pausa, comparación con los trazos, datos y descarga del PNG. |
| `voice.js` | Reproduce la voz de cada personaje con los clips de `assets/sounds/`. |
| `ambient.js` | Sintetiza el sonido de ambiente según el hábitat (tierra, agua o aire) y exporta las etiquetas y colores de cada hábitat. |
| `facts.js` | Dibuja la tarjeta de datos en realidad aumentada junto a la hoja, siempre derecha para que se pueda leer. |
| `icons.js` | Dibuja los íconos vectoriales con trazos, sin archivos de imagen ni fuentes de íconos. |
| `cover.js` | Dibuja en la portada del visor la lámina de *Stegouros*. |
| `i18n.js` | Guarda los textos del visor en castellano, inglés y portugués (`TRANSLATIONS`) y crea el traductor. La galería y el editor no lo usan. |
| `credits.js` | Reúne el nombre de la aplicación, la marca institucional (logo y colores), la cita de la memoria de origen y el correo de contacto que se imprimen en cada plantilla. |
| `template.js` | Genera la hoja imprimible de un personaje: QR, marcas, dibujo y pie con logo, cita y contacto. Comparte la geometría de `config.js`, de modo que el visor reconoce cualquier hoja. |
| `plantillas.js` | Controla la galería: búsqueda, filtros por hábitat y periodo, miniaturas, impresión y descarga de cada hoja como `plantilla_<id>.png`. |
| `textos.js` | Controla el editor de fichas: carga un manifiesto, muestra la tarjeta con `drawFactCard` tal como la verá el visor y descarga el manifiesto completo como `<id>.json`. |
| `adjust.js` | Controla el ajuste manual de una foto: muestra el dibujo guía y permite mover sus cuatro puntos. |
| `behavior.js` | Define los gestos de cada especie y calcula la pose en cada instante del ciclo. |
| `camera-photo.js` | Busca en la cámara una hoja sin QR legible antes de la primera captura. |
| `contours.js` | Guarda los contornos de las 50 láminas que usa el reconocimiento. |
| `history.js` | Muestra el historial de versiones dentro de la aplicación. |
| `import-photo.js` | Abre la foto elegida, la reduce si es muy grande y recurre a `vendor/heif-worker.js` para las HEIC. |
| `marks.js` | Busca las cuatro marcas negras sin depender del QR. |
| `panels.js` | Abre y cierra las ventanas, también en navegadores sin diálogos modales. |
| `recognition.js` | Identifica la lámina comparando los trazos impresos con los contornos del catálogo. |
| `turn.js` | Calcula el giro con volumen de los animales dibujados de perfil. |
| `routines.js` | Define los tres movimientos de cada especie, sus nombres y sus tiempos. |
| `flex.js` | Flexiona las piezas articuladas desde su unión. |
| `eyes.js` | Dibuja los parpadeos según la posición de los ojos de cada lámina. |
| [`vendor/`](vendor/README.md) | Bibliotecas de terceros para leer y generar códigos QR. |

## English

This folder holds the source code of [PaleoColor CL](../README.md), written as native ES modules with no external dependencies and no bundler. Each page loads one entry module, and that module imports the rest:

| Page | Scripts it loads |
|---|---|
| `index.html` | `vendor/jsQR.js` as a classic script and `app.js` as a module. |
| `plantillas.html` | `vendor/qrcode.js` as a classic script and `plantillas.js` as a module. |
| `textos.html` | `textos.js` as a module. |

Every relative `import` carries the `?v=<version>` suffix (today `?v=106`). `tools/sellar_version.py` rewrites them when `APP_VERSION` changes in `config.js`, so that the browser does not mix cached modules from two versions. A new module must be imported with the same suffix.

### Modules

| File | What it does |
|---|---|
| `app.js` | Runs the viewer: start screen, camera, detection loop, menu and language. It joins sheet tracking, colour capture, animation and the fact card. Its `BUILD` constant must match `APP_VERSION`. |
| `config.js` | Defines the shared constants: `APP_VERSION`, the sheet geometry (1200 x 1704 page pixels, the QR code between points 480,126 and 720,366, four 67 px black markers), the `vertical`, `apaisado` and `cuadrado` frames, the `assets/characters/` paths, the `clr2:` QR prefix and the capture, registration and display parameters. |
| `characters.js` | Reads `assets/characters/index.json` and the manifests, validates each manifest and extracts the character `id` from the QR text. |
| `tracker.js` | Finds the QR code and the four markers in each video frame, computes the sheet homography and holds the pose while the sheet moves little. |
| `geometry.js` | Implements homography algebra (Hartley normalisation and least-squares fitting) and point utilities used by tracking and capture. |
| `texture.js` | Samples the painted colours from the video inside the character frame and builds the texture of each part. |
| `tear.js` | Dims the printed drawing under the animated character with a veil that follows its silhouette. |
| `animation.js` | Animates the character with its texture: it applies the choreography, moves the parts, triggers voice and ambience and picks the system voice for the current language. |
| `rig.js` | Defines the movements of the parts and the choreographies (`correteo`, `nada`, `vuela`, `alzada`, `parada`, `camina` and `desfile`), and prepares each character with its profile from `motion-profiles.js`. |
| `motion-profiles.js` | Stores the movement profile of the 50 species: facing direction, cycle length, and role and joint radius of each part. |
| `projection.js` | Computes the projection of the animated layer with the perspective of the sheet. |
| `photo.js` | Reads a local photo of the sheet: it finds the QR code and the markers, checks the lighting and captures the paint. |
| `gallery.js` | Runs the window with the unpainted drawings and with the captured animation: pause, comparison with the strokes, facts and PNG download. |
| `voice.js` | Plays each character's voice with the clips in `assets/sounds/`. |
| `ambient.js` | Synthesises the ambient sound for each habitat (land, water or air) and exports the habitat labels and colours. |
| `facts.js` | Draws the augmented-reality fact card next to the sheet, always upright so that it stays readable. |
| `icons.js` | Draws vector icons from paths, with no image files or icon fonts. |
| `cover.js` | Draws the *Stegouros* template on the viewer start screen. |
| `i18n.js` | Stores the viewer texts in Spanish, English and Portuguese (`TRANSLATIONS`) and creates the translator. The gallery and the editor do not use it. |
| `credits.js` | Gathers the application name, the institutional brand (logo and colours), the citation of the original thesis and the contact address printed on every template. |
| `template.js` | Generates the printable sheet of a character: QR code, markers, drawing and a footer with logo, citation and contact. It shares the geometry in `config.js`, so the viewer recognises any sheet. |
| `plantillas.js` | Runs the gallery: search, habitat and period filters, thumbnails, printing and download of each sheet as `plantilla_<id>.png`. |
| `textos.js` | Runs the fact editor: it loads a manifest, previews the card with `drawFactCard` exactly as the viewer will show it and downloads the whole manifest as `<id>.json`. |
| `adjust.js` | Runs the manual adjustment of a photo: it shows the guide drawing and lets the user move its four points. |
| `behavior.js` | Defines the gestures of each species and computes the pose at each instant of the cycle. |
| `camera-photo.js` | Looks in the camera feed for a sheet without a readable QR code before the first capture. |
| `contours.js` | Stores the outlines of the 50 sheets used for recognition. |
| `history.js` | Shows the version history inside the application. |
| `import-photo.js` | Opens the chosen photo, scales it down when it is too large and uses `vendor/heif-worker.js` for HEIC files. |
| `marks.js` | Finds the four black markers without relying on the QR code. |
| `panels.js` | Opens and closes the windows, also in browsers without modal dialogs. |
| `recognition.js` | Identifies the sheet by comparing the printed strokes with the catalogue outlines. |
| `turn.js` | Computes the turn with volume of the animals drawn in profile. |
| `routines.js` | Defines the three movements of each species, with their names and timing. |
| `flex.js` | Bends the jointed parts from their joint. |
| `eyes.js` | Draws the blinks from the position of the eyes on each sheet. |
| [`vendor/`](vendor/README.md) | Third-party libraries for reading and generating QR codes. |
