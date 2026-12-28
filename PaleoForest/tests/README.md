# tests/

[Español](#español) · [English](#english)

## Español

Pruebas automáticas de [PaleoForest](../README.md) en Node.js (18 o posterior), sin paquetes externos. Cargan los scripts de [`../js/`](../js/README.md) con `vm.runInThisContext` sobre un `window` simulado y se ejecutan desde la raíz del proyecto. Cada una termina con una línea `OK · ...` y falla con una excepción si algo no coincide.

| Prueba | Qué comprueba | Comando |
|---|---|---|
| `catalogue.cjs` | Comprueba las fichas, la lectura de Arackar y las etiquetas al importar las 27 matrices manualmente. | `node tests/catalogue.cjs` |
| `characters.cjs` | Comprueba las descripciones, el estado por taxón y la reimportación de TNT. | `node tests/characters.cjs` |
| `nexus-labels.cjs` | Compara etiquetas y celdas de cada matriz al exportar y reimportar NEXUS. | `node tests/nexus-labels.cjs` |
| `chile-ages.cjs` | Comprueba las edades de todas las fichas y la prioridad de los datos existentes. | `node tests/chile-ages.cjs` |
| `imports.cjs` | Los lectores de `PFImport` sobre las carpetas de [`../examples/`](../examples/README.md) (taxones, caracteres, caracteres ordenados, árboles y edades esperados, y que `trees.tre` y `trees.nwk` identifican las mismas topologías), el ejemplo integrado de `data/arackar/dataset.js`, los formatos de entrada, los cálculos de parsimonia y distancias Robinson-Foulds con 32 y 64 taxones, el agrupamiento, el puntaje con pesos y el rechazo de entradas no válidas. | `node tests/imports.cjs` |
| `mesquite.cjs` | El intercambio con Mesquite y TNT: para cada carpeta de `examples/`, que `matrix.tnt` coincide con el NEXUS original cuando lo hay (`S1.nex`, `Soto.nex`), que los árboles sobreviven al ciclo Newick → TNT → Newick y al ciclo NEXUS exportado → leído, y que los polimorfismos se conservan; además, sobre un NEXUS pequeño escrito en la prueba, los estados múltiples, los bloques `TYPESET`, `WTSET` y `EXSET`, los nombres con comillas y los errores de formato. | `node tests/mesquite.cjs` |

Las comprobaciones de los tres casos calculados por PaleoForest (puntajes y topologías guardadas) están en [`../tools/`](../tools/README.md): `build.cjs` las hace al reconstruir los archivos generados y `calcular.cjs` repite la búsqueda completa.

## English

Automated tests of [PaleoForest](../README.md) in Node.js (18 or newer), with no external packages. They load the scripts of [`../js/`](../js/README.md) with `vm.runInThisContext` on a simulated `window` and run from the project root. Each one ends with an `OK · ...` line and fails with an exception when something does not match.

| Test | What it checks | Command |
|---|---|---|
| `catalogue.cjs` | Checks species descriptions, the focal Arackar state and labels on manual import of all 27 datasets. | `node tests/catalogue.cjs` |
| `characters.cjs` | Checks descriptions, per-taxon states and TNT round trips. | `node tests/characters.cjs` |
| `nexus-labels.cjs` | Checks labels and cells across NEXUS round trips in every matrix. | `node tests/nexus-labels.cjs` |
| `chile-ages.cjs` | Checks reference ages on all cards and preservation of existing dates. | `node tests/chile-ages.cjs` |
| `imports.cjs` | The `PFImport` readers on the folders of [`../examples/`](../examples/README.md) (expected taxa, characters, ordered characters, trees and ages, and that `trees.tre` and `trees.nwk` identify the same topologies), the embedded example in `data/arackar/dataset.js`, the input formats, the parsimony and Robinson-Foulds computations with 32 and 64 taxa, the clustering, weighted scoring and the rejection of invalid inputs. | `node tests/imports.cjs` |
| `mesquite.cjs` | The exchange with Mesquite and TNT: for each folder of `examples/`, that `matrix.tnt` matches the original NEXUS when there is one (`S1.nex`, `Soto.nex`), that trees survive the Newick → TNT → Newick cycle and the exported NEXUS → read cycle, and that polymorphisms are kept; also, on a small NEXUS written inside the test, multiple states, the `TYPESET`, `WTSET` and `EXSET` blocks, quoted names and format errors. | `node tests/mesquite.cjs` |

The checks of the three cases computed by PaleoForest (stored scores and topologies) live in [`../tools/`](../tools/README.md): `build.cjs` runs them when rebuilding the generated files and `calcular.cjs` repeats the full search.
