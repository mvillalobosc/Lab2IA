# src

[Español](#español) · [English](#english)

## Español

Código fuente de la app. `scripts/build_app.py` lo junta con los datos de `build/` y las bibliotecas en un solo `index.html`; para probar un cambio hay que reconstruirlo con `sh scripts/construir.sh`.

| Archivo | Qué hace |
|---|---|
| `index.template.html` | Plantilla de la página: barra superior (Ayuda, Abrir evaluación, Guardar evaluación e idioma), arco de pasos, las cinco secciones, el diálogo de ayuda y los avisos. Al construir, `/*__CSS__*/` se reemplaza por todas las hojas de estilo y `<!--BLOQUES-->` por los bloques `<script>`. |
| `app.css` | Estilos base: colores corporativos USACH con un significado por color, fuente Lexend (los marcadores `__FUENTE400__` y `__FUENTE700__` se reemplazan por la fuente en base64 de `vendor/`), filas de campos, botones segmentados, ayudas, tablas, impresión y pantallas pequeñas. |
| `interfaz.css` | Interfaz general y navegación: controles de formulario, barra superior, botones de idioma y arco de pasos. |
| `mapa.css` | Mapa del modo avanzado, sus controles y la rosa de los vientos. |
| `sistema.css` | Brújula de orientación y vista de producción del paso 4. |
| `matriz.css` | Cuadrícula de VAN de la pestaña «Otros tamaños», con los ejes visibles al desplazarse. |
| `i18n.js` | `window.TEXTOS`: los textos en castellano (`es`), inglés (`en`) y portugués (`pt`), con las mismas claves en los tres. Incluye la ayuda completa (uso, glosario, método y fuentes). |
| `interfaz.i18n.js`, `mapa.i18n.js`, `sistema.i18n.js`, `matriz.i18n.js` | Textos de cada módulo, agregados a `window.TEXTOS`; cada fila trae los tres idiomas en el orden `es`, `en`, `pt`. |
| `motor.js` | `window.Motor`: el cálculo, sin interfaz. Calendario con feriados y horas de punta; geometría solar, generación horaria a partir de los datos horarios de NASA POWER 2025 (`decodificarHorario`) e inclinación óptima; consumo desde perfiles; simulación horaria con batería; boleta de cada opción tarifaria con FET y net billing; costos por tamaño; VAN, TIR y recuperación; y el optimizador que recorre las combinaciones de paneles y baterías. Funciona también en Node.js (`require('./motor.js')`), que es como lo usan las pruebas. |
| `app.js` | La interfaz: estado de la evaluación, los cinco pasos, lectura de archivos CSV, gráficos con Chart.js, resultado, guardar y abrir evaluaciones, impresión e idioma. Los marcadores `/*__MAPA__*/`, `/*__SISTEMA__*/` y `/*__MATRIZ__*/` se reemplazan al construir por `mapa.js`, `sistema.js` y `matriz.js`, que comparten su estado. |
| `mapa.js` | Mapa del modo avanzado: búsqueda de direcciones, marcador, dibujo de techos y superficie sobre el elipsoide WGS84 (`areaAnillo`), y detección de lados que se cruzan (`seCruza`). |
| `sistema.js` | Brújula de ocho rumbos para la orientación de los paneles (norte geográfico = 0°, que se lleva a la convención de Duffie del motor) y vista de producción del paso 4. |
| `matriz.js` | Cuadrícula con el VAN de cada combinación de paneles y baterías del primer barrido del optimizador; al elegir una celda muestra su detalle. |

## English

Source code of the app. `scripts/build_app.py` joins it with the data in `build/` and the libraries into a single `index.html`; to try a change, rebuild it with `sh scripts/construir.sh`.

| File | What it does |
|---|---|
| `index.template.html` | Page template: top bar (Help, Open assessment, Save assessment and language), step arc, the five sections, the help dialog and the notices. At build time, `/*__CSS__*/` is replaced by all the style sheets and `<!--BLOQUES-->` by the `<script>` blocks. |
| `app.css` | Base styles: USACH corporate colours with one meaning per colour, Lexend typeface (the markers `__FUENTE400__` and `__FUENTE700__` are replaced by the base64 font from `vendor/`), field rows, segmented buttons, help popovers, tables, print and small screens. |
| `interfaz.css` | General interface and navigation: form controls, top bar, language buttons and step arc. |
| `mapa.css` | Advanced-mode map, its controls and the compass rose. |
| `sistema.css` | Orientation compass and production view of step 4. |
| `matriz.css` | NPV grid of the "Other sizes" tab, with the axes visible while scrolling. |
| `i18n.js` | `window.TEXTOS`: the texts in Spanish (`es`), English (`en`) and Portuguese (`pt`), with the same keys in all three. It includes the full help (usage, glossary, method and sources). |
| `interfaz.i18n.js`, `mapa.i18n.js`, `sistema.i18n.js`, `matriz.i18n.js` | Texts of each module, added to `window.TEXTOS`; each row holds the three languages in the order `es`, `en`, `pt`. |
| `motor.js` | `window.Motor`: the computation, without interface. Calendar with holidays and peak hours; solar geometry, hourly generation from the NASA POWER 2025 hourly data (`decodificarHorario`) and optimal tilt; consumption from profiles; hourly simulation with battery; bill of each tariff option with FET and net billing; costs by size; NPV, IRR and payback; and the optimiser that goes through the panel and battery combinations. It also runs in Node.js (`require('./motor.js')`), which is how the tests use it. |
| `app.js` | The interface: assessment state, the five steps, CSV reading, Chart.js charts, results, saving and opening assessments, printing and language. The markers `/*__MAPA__*/`, `/*__SISTEMA__*/` and `/*__MATRIZ__*/` are replaced at build time by `mapa.js`, `sistema.js` and `matriz.js`, which share its state. |
| `mapa.js` | Advanced-mode map: address search, marker, roof drawing and area on the WGS84 ellipsoid (`areaAnillo`), and detection of crossing sides (`seCruza`). |
| `sistema.js` | Eight-point compass for the panel orientation (geographic north = 0°, converted to the engine's Duffie convention) and production view of step 4. |
| `matriz.js` | Grid with the NPV of each panel and battery combination from the optimiser's first sweep; selecting a cell shows its detail. |
