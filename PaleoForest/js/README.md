# js/

[Español](#español) · [English](#english)

## Español

Esta carpeta contiene toda la lógica de [PaleoForest](../README.md), escrita en JavaScript nativo sin dependencias externas ni empaquetador. Los archivos se cargan como scripts clásicos (no como módulos ES) y comparten variables globales, así que el orden de carga en cada página importa:

| Página | Scripts, en el orden en que se cargan |
|---|---|
| `index.html` | `i18n.js`, `i18n-inf.js`, `cite.js`, `../data/cases.js`, `cases.js`, `ui.js`, `hub.js` |
| `inferencia.html` | `i18n.js`, `i18n-inf.js`, `cite.js`, `../data/cases.js`, `cases.js`, `ui.js`, `tour.js`, `pipeline.js`, `nexus.js`, `interchange.js`, `search.js`, `local-worker.js`, `search-pool.js`, `mk.js`, `../data/arackar/dataset.js`, `inferencia.js` |
| `pipeline.html` | `geoscale.js`, `i18n.js`, `i18n-inf.js`, `cite.js`, `../data/cases.js`, `cases.js`, `ui.js`, `tour.js`, `pipeline.js`, `nexus.js`, `interchange.js`, `paleodb.js`, `macrostrat.js`, `search.js`, `../data/arackar/dataset.js`, `app.js` |

### Qué hace cada archivo

| Archivo | Función |
|---|---|
| `hub.js` | Dibuja la portada, que lleva al módulo 1 (`inferencia.html`) o al módulo 2 (`pipeline.html`), y guarda el idioma en `localStorage` con la clave `pf_lang`. |
| `cases.js` | Define `PFCases`, el catálogo de los seis casos de *Fósiles de Chile* (clave, especie, carpeta en `examples/`, región, referencia, DOI y los conteos esperados de taxones, caracteres, árboles y edades). Arma cada conjunto en memoria a partir de los textos de `data/cases.js` usando los lectores de `PFImport`, comprueba que los conteos coincidan con el catálogo y dibuja el selector de casos que comparten las tres páginas. *Arackar* sale de `window.PF_DATA` (`data/arackar/dataset.js`). |
| `ui.js` | Define `PFUI` (copiar al portapapeles e idioma vigente), mantiene los atributos de accesibilidad de la barra de pasos y de los botones de idioma, e inserta el selector de casos en el módulo 1 cuando este emite el evento `pf:inference-ready`. Si la URL trae `?example=<clave>`, carga ese caso al abrir. |
| `inferencia.js` | Controla el módulo 1: estado, editor de la matriz (`PFEditor`), configuración de caracteres, búsqueda, resultados y exportación. Al pulsar el botón para enviar al módulo 2 escribe los árboles en `localStorage` con la clave `pf_handoff` y abre `pipeline.html?from=inferencia`. |
| `nexus.js` | Define `PFNexus.read`, el lector de NEXUS morfológicos de Mesquite (bloques `DATA` o `CHARACTERS`): símbolos de estados, pesos, caracteres ordenados, exclusiones y polimorfismos. Devuelve avisos sobre los bloques que omite. |
| `interchange.js` | Define `PFExchange`: convierte una matriz importada (NEXUS o TNT) al formato del editor y viceversa, exporta NEXUS, lee árboles TNT (`tntTrees`) y empareja una matriz cargada a mano con un caso del catálogo (`match`). En NEXUS los caracteres se numeran desde 1 y en el editor desde 0. |
| `search.js` | Implementa el motor de parsimonia: árboles iniciales por adición aleatoria (Wagner), Neighbor Joining o al azar, rearreglos NNI, SPR y TBR con búfer de meseta, ratchet, fusión de árboles, consensos y soporte de biparticiones. No toca el DOM, así que corre dentro de un Web Worker. |
| `search-pool.js` | Reparte las réplicas entre varios Web Workers. Bajo `http://` los crea desde `js/search-worker.js`; bajo `file://` los crea desde un Blob con el texto de `PFWorkerSource`, porque los navegadores no permiten cargar un worker desde un archivo local. Si tampoco puede crear un Worker, la búsqueda corre en el hilo principal. |
| `search-worker.js` | Código de cada hilo de búsqueda. Carga `search.js` con `importScripts` (ruta relativa al propio worker) y devuelve los árboles encontrados. |
| `local-worker.js` | Archivo generado por `tools/build.cjs`: define `PFWorkerSource` con el texto de `search.js` y `search-worker.js` concatenados, que `search-pool.js` usa bajo `file://`. No se edita a mano; tras cambiar el motor hay que correr `node tools/build.cjs`. |
| `mk.js` | Calcula la verosimilitud Mk/Mkv (Lewis 2001) de los árboles que la parsimonia ya encontró, para ordenar una meseta de árboles empatados. No busca árboles. |
| `pipeline.js` | Núcleo numérico del módulo 2, adaptado del pipeline de medoides en R: lector de Newick, distancias Robinson-Foulds, PCA y MDS, los siete métodos de agrupamiento, índices de evaluación, hipervolumen, medoides y soporte. También define `PFImport`, con los lectores de matrices TNT, árboles TNT o Newick y edades CSV que usan el módulo 1, `cases.js` y las herramientas de `tools/` y `tests/`. |
| `app.js` | Controla el módulo 2: interfaz, pasos del análisis, visualizaciones (bosque, árboles, temporalidad) y exportaciones. Al abrirse lee y borra `pf_handoff`. Al inicio define el bloque `UX` con textos propios en castellano, inglés y portugués (ayudas, recorrido guiado, glosario y atajos). |
| `paleodb.js` | Cliente de la Paleobiology Database: busca ocurrencias y rangos temporales por taxón y empareja nombres por distancia de edición, como el pipeline original en R. |
| `macrostrat.js` | Cliente de Macrostrat: busca la edad de una formación o unidad estratigráfica cuando PaleoDB no tiene el taxón. |
| `geoscale.js` | Define la escala de tiempo geológico ICS/IUGS v2023 (eón, era, período, época y piso) con sus colores oficiales y rangos en millones de años, más alias para las variantes que aparecen en los CSV de edades. |
| `i18n.js` | Diccionario ES/EN/PT del módulo 2 y de los elementos compartidos, banderas en SVG, logo y la constante `PAPER` con la referencia del artículo. |
| `i18n-inf.js` | Diccionario ES/EN/PT de la portada y del módulo 1, más la constante `ARACKAR` con la procedencia del conjunto de ejemplo. |
| `cite.js` | Arma el pie de referencias que comparten la portada y los módulos, con la cita y el BibTeX del artículo. |
| `tour.js` | Recorrido guiado genérico (`PFTour`) que usan los dos módulos. |

Los textos de la interfaz están repartidos en tres lugares: `i18n.js`, `i18n-inf.js` y el bloque `UX` de `app.js`. Cada clave debe existir en los tres idiomas. La portada y los dos módulos comparten el idioma elegido mediante la clave `pf_lang` de `localStorage`, y si el navegador bloquea ese almacenamiento, cada página usa el idioma del navegador y sigue funcionando.

## English

This folder holds all the logic of [PaleoForest](../README.md), written in plain JavaScript with no external dependencies and no bundler. The files load as classic scripts (not ES modules) and share global variables, so the loading order of each page matters:

| Page | Scripts, in loading order |
|---|---|
| `index.html` | `i18n.js`, `i18n-inf.js`, `cite.js`, `../data/cases.js`, `cases.js`, `ui.js`, `hub.js` |
| `inferencia.html` | `i18n.js`, `i18n-inf.js`, `cite.js`, `../data/cases.js`, `cases.js`, `ui.js`, `tour.js`, `pipeline.js`, `nexus.js`, `interchange.js`, `search.js`, `local-worker.js`, `search-pool.js`, `mk.js`, `../data/arackar/dataset.js`, `inferencia.js` |
| `pipeline.html` | `geoscale.js`, `i18n.js`, `i18n-inf.js`, `cite.js`, `../data/cases.js`, `cases.js`, `ui.js`, `tour.js`, `pipeline.js`, `nexus.js`, `interchange.js`, `paleodb.js`, `macrostrat.js`, `search.js`, `../data/arackar/dataset.js`, `app.js` |

### What each file does

| File | Role |
|---|---|
| `hub.js` | Draws the landing page, which leads to module 1 (`inferencia.html`) or module 2 (`pipeline.html`), and stores the language in `localStorage` under the `pf_lang` key. |
| `cases.js` | Defines `PFCases`, the catalogue of the six *Fossils of Chile* cases (key, species, folder in `examples/`, region, reference, DOI and the expected counts of taxa, characters, trees and ages). It builds each dataset in memory from the texts in `data/cases.js` with the `PFImport` readers, checks that the counts match the catalogue and draws the case selector shared by the three pages. *Arackar* comes from `window.PF_DATA` (`data/arackar/dataset.js`). |
| `ui.js` | Defines `PFUI` (copy to clipboard and current language), keeps the accessibility attributes of the step bar and the language buttons, and inserts the case selector into module 1 when it fires the `pf:inference-ready` event. When the URL carries `?example=<key>`, it loads that case on open. |
| `inferencia.js` | Runs module 1: state, matrix editor (`PFEditor`), character settings, search, results and export. When the user clicks the button that sends trees to module 2, it writes them to `localStorage` under the `pf_handoff` key and opens `pipeline.html?from=inferencia`. |
| `nexus.js` | Defines `PFNexus.read`, the reader for Mesquite morphological NEXUS files (`DATA` or `CHARACTERS` blocks): state symbols, weights, ordered characters, exclusions and polymorphisms. It returns warnings about the blocks it skips. |
| `interchange.js` | Defines `PFExchange`: converts an imported matrix (NEXUS or TNT) to the editor format and back, exports NEXUS, reads TNT trees (`tntTrees`) and matches a hand-loaded matrix with a catalogue case (`match`). NEXUS numbers characters from 1 and the editor from 0. |
| `search.js` | Implements the parsimony engine: random-addition (Wagner), Neighbor Joining or random starting trees, NNI, SPR and TBR rearrangements with a plateau buffer, ratchet, tree fusing, consensus trees and bipartition support. It does not touch the DOM, so it runs inside a Web Worker. |
| `search-pool.js` | Spreads the replicates over several Web Workers. Under `http://` it creates them from `js/search-worker.js`; under `file://` it creates them from a Blob holding the text of `PFWorkerSource`, because browsers do not load a worker from a local file. When it cannot create a Worker at all, the search runs on the main thread. |
| `search-worker.js` | Code of each search thread. It loads `search.js` through `importScripts` (a path relative to the worker itself) and returns the trees it finds. |
| `local-worker.js` | File generated by `tools/build.cjs`: it defines `PFWorkerSource` with the concatenated text of `search.js` and `search-worker.js`, which `search-pool.js` uses under `file://`. Do not edit it by hand; after changing the engine, run `node tools/build.cjs`. |
| `mk.js` | Computes the Mk/Mkv likelihood (Lewis 2001) of the trees that parsimony already found, to rank a plateau of tied trees. It does not search for trees. |
| `pipeline.js` | Numerical core of module 2, ported from the R medoid pipeline: Newick reader, Robinson-Foulds distances, PCA and MDS, the seven clustering methods, evaluation indices, hypervolume, medoids and support. It also defines `PFImport`, with the readers for TNT matrices, TNT or Newick trees and age CSV files used by module 1, `cases.js` and the tools in `tools/` and `tests/`. |
| `app.js` | Runs module 2: interface, analysis steps, visualisations (forest, trees, time-scaling) and exports. When it opens, it reads and deletes `pf_handoff`. At the top it defines the `UX` block with its own Spanish, English and Portuguese texts (help, guided tour, glossary and shortcuts). |
| `paleodb.js` | Paleobiology Database client: it searches occurrences and temporal ranges by taxon and matches names by edit distance, as the original R pipeline did. |
| `macrostrat.js` | Macrostrat client: it looks up the age of a formation or stratigraphic unit when PaleoDB lacks the taxon. |
| `geoscale.js` | Defines the ICS/IUGS v2023 geological time scale (eon, era, period, epoch and stage) with its official colours and ranges in millions of years, plus aliases for the variants found in age CSV files. |
| `i18n.js` | ES/EN/PT dictionary of module 2 and the shared elements, SVG flags, logo and the `PAPER` constant with the article reference. |
| `i18n-inf.js` | ES/EN/PT dictionary of the landing page and module 1, plus the `ARACKAR` constant with the provenance of the example dataset. |
| `cite.js` | Builds the references footer shared by the landing page and the modules, with the article citation and BibTeX. |
| `tour.js` | Generic guided tour (`PFTour`) used by both modules. |

Interface texts live in three places: `i18n.js`, `i18n-inf.js` and the `UX` block of `app.js`. Every key must exist in all three languages. The landing page and both modules share the chosen language through the `pf_lang` key in `localStorage`, and when the browser blocks that storage, each page uses the browser language and keeps working.
