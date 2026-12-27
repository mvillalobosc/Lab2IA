# tools/

[Español](#español) · [English](#english)

## Español

Esta carpeta tiene tres herramientas de línea de comandos de [PaleoForest](../README.md). Las dos en Node.js (18 o posterior) se ejecutan desde la raíz del proyecto y no necesitan paquetes externos. La de Python preparó los datos originales de la memoria y no se puede ejecutar aquí.

| Herramienta | Qué hace |
|---|---|
| `build.cjs` | Reconstruye los dos archivos generados: [`../data/cases.js`](../data/README.md) y [`../js/local-worker.js`](../js/README.md). Recorre el catálogo de `js/cases.js`, lee de cada carpeta de [`../examples/`](../examples/README.md) la matriz, los árboles Newick, las edades y el `info.json`, y comprueba antes de escribir que la matriz coincide con el NEXUS original cuando lo hay (`S1.nex`, `Soto.nex`), que `trees.tre` y `trees.nwk` dan los mismos árboles, y que los conteos y puntajes de los tres casos calculados por PaleoForest se reproducen con el motor actual. Luego concatena `js/search.js` y `js/search-worker.js` en `PFWorkerSource`. No recalcula árboles. Hay que correrlo tras editar un conjunto de datos, el catálogo o el motor de búsqueda: `node tools/build.cjs`. |
| `calcular.cjs` | Repite en memoria la búsqueda documentada de uno de los tres casos calculados por PaleoForest (`gonkoken`, `stegouros` o `stegouros-f`) con la configuración y la semilla guardadas en su `info.json`, y comprueba que el mejor puntaje, el número de árboles y las topologías (por biparticiones, sin depender del orden ni de la rotación) coinciden con los archivos guardados. Con `--solo-verificar` revisa los archivos sin repetir la búsqueda. No escribe nada. Uso: `node tools/calcular.cjs gonkoken [--solo-verificar]`. |
| `prep.py` | Script de Python 3 (solo biblioteca estándar, sin opciones) que preparó los datos de Arackar, Burkesuchus y Chilesaurus a partir del proyecto R de la memoria. Clasifica cada archivo de origen por su contenido (`xread` para matrices TNT, `tread` o `(` para árboles y la cabecera `TIPS;INI_EON` para edades), copia la matriz, los árboles y las edades, convierte los árboles a Newick con nombres, escribe un `info.json` y, para Arackar, arma `dataset.js` con los 24 caracteres aditivos y el largo de referencia 1322. Su catálogo `CASES` incluye además Orretherium tzen y Punatitan coughlini con Bravasaurus arrierosorum, que no vienen en el repositorio. |

### Rutas de `prep.py`

Todas son relativas al directorio desde el que se ejecuta el script, no a esta carpeta:

| Ruta | Uso |
|---|---|
| `codigo/tesis-disenio_final/data/` | Datos de origen que lee (matrices, árboles y edades de la memoria). |
| `project/data/arackar/` | Salida del ejemplo integrado: `dataset.js`, `matrix.tnt`, `trees.tre`, `trees.nwk`, `ages.csv` y `meta.json`. |
| `project/examples/<Especie>/` | Salida de cada conjunto: `matrix.tnt`, `trees.tre`, `trees.nwk`, `ages.csv` si existe e `info.json`. |
| `project/examples/README.md` | Resumen de los conjuntos que el script genera. |

Antes de escribir, el script borra `project/data/` y `project/examples/` completas con `shutil.rmtree`. Ninguna de estas carpetas existe en el repositorio, así que `prep.py` no se puede ejecutar aquí sin los datos de origen de la memoria. Para regenerar esos tres conjuntos hay que correr el script donde estén los datos de origen y copiar después su salida a `data/` y `examples/`, dejando fuera el `README.md` que escribe en `project/examples/` (es otro resumen, solo en castellano) y sin tocar las carpetas de Gonkoken y Stegouros, que no salen de este script. Después hay que correr `node tools/build.cjs`.

## English

This folder holds three command-line tools of [PaleoForest](../README.md). The two Node.js ones (18 or newer) run from the project root and need no external packages. The Python one prepared the original thesis data and cannot run here.

| Tool | What it does |
|---|---|
| `build.cjs` | Rebuilds the two generated files: [`../data/cases.js`](../data/README.md) and [`../js/local-worker.js`](../js/README.md). It walks the catalogue in `js/cases.js`, reads from each folder of [`../examples/`](../examples/README.md) the matrix, the Newick trees, the ages and the `info.json`, and checks before writing that the matrix matches the original NEXUS when there is one (`S1.nex`, `Soto.nex`), that `trees.tre` and `trees.nwk` give the same trees, and that the counts and scores of the three cases computed by PaleoForest are reproduced by the current engine. It then concatenates `js/search.js` and `js/search-worker.js` into `PFWorkerSource`. It does not recompute trees. Run it after editing a dataset, the catalogue or the search engine: `node tools/build.cjs`. |
| `calcular.cjs` | Repeats in memory the documented search of one of the three cases computed by PaleoForest (`gonkoken`, `stegouros` or `stegouros-f`) with the settings and seed stored in its `info.json`, and checks that the best score, the number of trees and the topologies (by bipartitions, independent of order and rotation) match the stored files. With `--solo-verificar` it checks the files without repeating the search. It writes nothing. Usage: `node tools/calcular.cjs gonkoken [--solo-verificar]`. |
| `prep.py` | Python 3 script (standard library only, no options) that prepared the Arackar, Burkesuchus and Chilesaurus data from the R project of the thesis. It classifies each source file by its content (`xread` for TNT matrices, `tread` or `(` for trees and the `TIPS;INI_EON` header for ages), copies the matrix, the trees and the ages, converts the trees to Newick with names, writes an `info.json` and, for Arackar, builds `dataset.js` with the 24 additive characters and the reference length 1322. Its `CASES` catalogue also lists Orretherium tzen and Punatitan coughlini with Bravasaurus arrierosorum, which are not included in the repository. |

### Paths used by `prep.py`

Every path is relative to the directory the script runs from, not to this folder:

| Path | Use |
|---|---|
| `codigo/tesis-disenio_final/data/` | Source data it reads (matrices, trees and ages from the thesis). |
| `project/data/arackar/` | Output of the embedded example: `dataset.js`, `matrix.tnt`, `trees.tre`, `trees.nwk`, `ages.csv` and `meta.json`. |
| `project/examples/<Species>/` | Output of each dataset: `matrix.tnt`, `trees.tre`, `trees.nwk`, `ages.csv` when present and `info.json`. |
| `project/examples/README.md` | Summary of the datasets that the script generates. |

Before writing, the script deletes `project/data/` and `project/examples/` entirely with `shutil.rmtree`. None of these folders exists in the repository, so `prep.py` cannot run here without the thesis source data. To regenerate those three datasets, run the script where the source data are and then copy its output into `data/` and `examples/`, leaving out the `README.md` it writes in `project/examples/` (a different summary, in Spanish only) and without touching the Gonkoken and Stegouros folders, which do not come from this script. Then run `node tools/build.cjs`.
