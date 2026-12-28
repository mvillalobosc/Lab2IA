# examples/

[Español](#español) · [English](#english)

## Español

Cada una de las 27 matrices incluye un archivo `characters.txt` con una fila por carácter. Las 405 definiciones de [Arackar](Arackar_licanantay/characters.txt) se extraen del bloque `cnames` del TNT al ejecutar `node tools/build.cjs` desde la raíz.

Esta carpeta trae los conjuntos de datos morfológicos de *Fósiles de Chile* de [PaleoForest](../README.md), una carpeta por matriz publicada. Son los archivos fuente del selector de casos: `tools/build.cjs` los empaqueta en [`../data/cases.js`](../data/README.md) y la aplicación los carga desde ahí, no desde esta carpeta. También se pueden cargar a mano en el módulo 1 (**Abrir matriz**) o en el paso Datos del módulo 2.

| Carpeta | Fuente de la matriz | Taxones | Caracteres | Ordenados | Árboles | Pasos | Edades |
|---|---|---:|---:|---:|---:|---:|---:|
| `Arackar_licanantay/` | Rubilar-Rogers et al. (2021) | 88 | 405 | 24 | 97 | 1322 | 88 |
| `Burkesuchus_mallingrandensis/` | Novas et al. (2021) | 111 | 448 | 0 | 100 | — | 111 |
| `Chilesaurus_diegosuarezi/` | Novas et al. (2015) | 62 | 412 | 34 | 100 | — | 0 |
| `Gonkoken_nanoi/` | Alarcón-Muñoz et al. (2023) | 77 | 365 | 0 | 6 | 1335 | 77 |
| `Stegouros_elengassen/` | Riguetti et al. (2022) | 75 | 383 | 21 | 100 | 1268 | 71 |
| `Stegouros_Frauenfelder/` | Frauenfelder et al. (2022) | 66 | 190 | 0 | 100 | 698 | 58 |
| `Atacamatitan_chilensis/` | Rubilar-Rogers y Gutstein (2012) | 34 | 364 | 0 | 100 | 811 | 0 |
| `Orretherium_tzen/` | Martinelli et al. (2021) | 59 | 321 | 47 | 36 | 1196 | 0 |
| `Aristonectes_quiriquinensis/` | Sachs et al. (2024) | 130 | 270 | 67 | 100 | 2085 | 0 |
| `Aristonectes_Otero/` | Otero et al. (2014) | 23 | 90 | 0 | 54 | 254 | 0 |
| `Notiomastodon_platensis/` | Mothé et al. (2016) | 8 | 24 | 0 | 1 | 32 | 0 |
| `Gondwananectes_osvaldoi/` | Otero et al. (2026) | 130 | 290 | 0 | 100 | 1993 | 0 |
| `Wunyelfia_maulensis/` | Otero y Soto-Acuña (2021) | 88 | 270 | 0 | 100 | 1551 | 0 |
| `Myobradypterygius_CPAP_2011_0019/` | Campos et al. (2024) | 54 | 130 | 0 | 100 | 591 | 0 |
| `Kaikaifilu_hervei/` | Otero et al. (2017) | 43 | 131 | 0 | 60 | 427 | 0 |
| `Chilestylops_davidsoni/` | Bradham et al. (2015) | 6 | 6 | 0 | 3 | 8 | 0 |
| `Archaeotypotherium_tinguiriricaense/` | Croft et al. (2003) | 8 | 22 | 3 | 4 | 36 | 0 |
| `Johnbell_hatcheri/` | Hitz et al. (2006) | 21 | 43 | 0 | 100 | 70 | 0 |
| `Altitypotherium_chucalensis/` | Croft et al. (2004) | 18 | 33 | 0 | 9 | 85 | 0 |
| `Thalassocnus_natans/` | de Muizon et al. (2003) | 9 | 33 | 0 | 2 | 45 | 0 |
| `Atacamichthys_greeni/` | Arratia et al. (2021) | 35 | 130 | 0 | 6 | 354 | 0 |
| `Caraguatypotherium_munozi/` | Flynn et al. (2005) | 15 | 32 | 16 | 81 | 80 | 0 |
| `Mylodon_darwinii/` | Boscaini et al. (2019) | 40 | 383 | 99 | 100 | 1147 | 0 |
| `Smilodon_populator/` | Christiansen (2013) | 22 | 50 | 0 | 100 | 117 | 0 |
| `Eudyptes_calauina/` | Chávez Hoffmeister et al. (2014) | 70 | 254 | 36 | 100 | 739 | 0 |
| `Hadrokirus_martini/` | Dewaele et al. (2017) | 31 | 85 | 3 | 100 | 254 | 0 |
| `Pygoscelis_calderensis/` | Cole et al. (2022) | 72 | 281 | 0 | 100 | 581 | 0 |

Los árboles de *Arackar*, *Burkesuchus* y *Chilesaurus* vienen del proyecto R de la memoria. Los de *Gonkoken*, de las dos matrices de *Stegouros*, de *Atacamatitan*, de *Orretherium*, de *Aristonectes*, de *Notiomastodon*, de *Gondwananectes*, de *Wunyelfia*, de *Myobradypterygius*, de *Kaikaifilu*, de *Chilestylops*, de *Archaeotypotherium* y de *Altitypotherium* los calculó PaleoForest; [`../METODOS.md`](../METODOS.md) documenta la procedencia de cada matriz, la configuración de cada búsqueda y la comparación con los largos publicados, y `node tools/calcular.cjs <clave>` repite esas búsquedas. Las dos carpetas de *Stegouros* describen la misma especie en dos matrices independientes publicadas en 2022. `Arackar_licanantay/` es una copia exacta del ejemplo integrado en [`../data/arackar/`](../data/README.md); en ese conjunto, la línea 97 del archivo de árboles es un consenso estricto que la aplicación excluye, de modo que el análisis usa 96 árboles.

### Archivos de cada carpeta

| Archivo | Contenido |
|---|---|
| `matrix.tnt` | Matriz de caracteres en formato TNT (`xread`); define los nombres de los taxones. |
| `trees.tre` | Árboles más parsimoniosos en formato TNT (`tread`), con los taxones como índices numéricos; en Burkesuchus y Chilesaurus el archivo termina con la línea `proc/;`. |
| `trees.nwk` | Los mismos árboles en Newick con los nombres de los taxones, uno por línea. Es el archivo que `build.cjs` empaqueta. |
| `ages.csv` | Rangos fósiles separados por `;`. En Arackar y Burkesuchus tiene las 26 columnas de [`../data/arackar/ages.csv`](../data/README.md); en Gonkoken y en las dos de Stegouros trae `TIPS`, `FIRST`, `LAST` y `SOURCE`, con la planilla S8 del artículo o la referencia de la Paleobiology Database de cada registro. Chilesaurus no lo trae: sus edades se completan en el paso Edades con PaleoDB, Macrostrat o a mano. |
| `info.json` | En Arackar, Burkesuchus y Chilesaurus: especie, número de árboles, taxones y edades emparejadas, una nota y la lista de archivos (lo escribió `tools/prep.py`). En Gonkoken y en las dos de Stegouros: especie, conteos, `doi` y `matrixCredit` de la matriz, `generate` (cómo se calcularon los árboles) y el registro de la corrida que `build.cjs` y `calcular.cjs` verifican: `outgroup`, `cfg` (configuración de búsqueda, con semilla), `nTax`, `nChar`, `ordered`, `unique`, `truncated`, `best`, `scores` y `log`. |
| `S1.nex`, `Soto.nex` | NEXUS originales de Gonkoken (Alarcón-Muñoz et al. 2023) y de Stegouros según Frauenfelder et al. (2022). `build.cjs` comprueba que `matrix.tnt` coincide con ellos y toma de ahí los polimorfismos. |
| `FUENTE.txt` | Solo en `Stegouros_elengassen/`: origen del suplemento DOCX de Riguetti et al. (2022), licencia y cómo se convirtió a TNT. |

## English

Each of the 27 matrices includes a numbered `characters.txt` file. Running `node tools/build.cjs` from the project root extracts the 405 [Arackar](Arackar_licanantay/characters.txt) definitions from its TNT `cnames` block.

This folder holds the 27 example morphological datasets of [PaleoForest](../README.md), one folder per published matrix. They are the source files of the case selector: `tools/build.cjs` packs them into [`../data/cases.js`](../data/README.md) and the application loads them from there, not from this folder. They can also be loaded by hand in module 1 (**Open matrix**) or in the Data step of module 2.

| Folder | Matrix source | Taxa | Characters | Ordered | Trees | Steps | Ages |
|---|---|---:|---:|---:|---:|---:|---:|
| `Arackar_licanantay/` | Rubilar-Rogers et al. (2021) | 88 | 405 | 24 | 97 | 1322 | 88 |
| `Burkesuchus_mallingrandensis/` | Novas et al. (2021) | 111 | 448 | 0 | 100 | — | 111 |
| `Chilesaurus_diegosuarezi/` | Novas et al. (2015) | 62 | 412 | 34 | 100 | — | 0 |
| `Gonkoken_nanoi/` | Alarcón-Muñoz et al. (2023) | 77 | 365 | 0 | 6 | 1335 | 77 |
| `Stegouros_elengassen/` | Riguetti et al. (2022) | 75 | 383 | 21 | 100 | 1268 | 71 |
| `Stegouros_Frauenfelder/` | Frauenfelder et al. (2022) | 66 | 190 | 0 | 100 | 698 | 58 |
| `Atacamatitan_chilensis/` | Rubilar-Rogers and Gutstein (2012) | 34 | 364 | 0 | 100 | 811 | 0 |
| `Orretherium_tzen/` | Martinelli et al. (2021) | 59 | 321 | 47 | 36 | 1196 | 0 |
| `Aristonectes_quiriquinensis/` | Sachs et al. (2024) | 130 | 270 | 67 | 100 | 2085 | 0 |
| `Aristonectes_Otero/` | Otero et al. (2014) | 23 | 90 | 0 | 54 | 254 | 0 |
| `Notiomastodon_platensis/` | Mothé et al. (2016) | 8 | 24 | 0 | 1 | 32 | 0 |
| `Gondwananectes_osvaldoi/` | Otero et al. (2026) | 130 | 290 | 0 | 100 | 1993 | 0 |
| `Wunyelfia_maulensis/` | Otero y Soto-Acuña (2021) | 88 | 270 | 0 | 100 | 1551 | 0 |
| `Myobradypterygius_CPAP_2011_0019/` | Campos et al. (2024) | 54 | 130 | 0 | 100 | 591 | 0 |
| `Kaikaifilu_hervei/` | Otero et al. (2017) | 43 | 131 | 0 | 60 | 427 | 0 |
| `Chilestylops_davidsoni/` | Bradham et al. (2015) | 6 | 6 | 0 | 3 | 8 | 0 |
| `Archaeotypotherium_tinguiriricaense/` | Croft et al. (2003) | 8 | 22 | 3 | 4 | 36 | 0 |
| `Johnbell_hatcheri/` | Hitz et al. (2006) | 21 | 43 | 0 | 100 | 70 | 0 |
| `Altitypotherium_chucalensis/` | Croft et al. (2004) | 18 | 33 | 0 | 9 | 85 | 0 |
| `Thalassocnus_natans/` | de Muizon et al. (2003) | 9 | 33 | 0 | 2 | 45 | 0 |
| `Atacamichthys_greeni/` | Arratia et al. (2021) | 35 | 130 | 0 | 6 | 354 | 0 |
| `Caraguatypotherium_munozi/` | Flynn et al. (2005) | 15 | 32 | 16 | 81 | 80 | 0 |
| `Mylodon_darwinii/` | Boscaini et al. (2019) | 40 | 383 | 99 | 100 | 1147 | 0 |
| `Smilodon_populator/` | Christiansen (2013) | 22 | 50 | 0 | 100 | 117 | 0 |
| `Eudyptes_calauina/` | Chávez Hoffmeister et al. (2014) | 70 | 254 | 36 | 100 | 739 | 0 |
| `Hadrokirus_martini/` | Dewaele et al. (2017) | 31 | 85 | 3 | 100 | 254 | 0 |
| `Pygoscelis_calderensis/` | Cole et al. (2022) | 72 | 281 | 0 | 100 | 581 | 0 |

The trees of *Arackar*, *Burkesuchus* and *Chilesaurus* come from the R project of the thesis. Those of *Gonkoken*, of the two *Stegouros* matrices, of *Atacamatitan*, of *Orretherium*, of *Aristonectes*, of *Notiomastodon*, of *Gondwananectes*, of *Wunyelfia*, of *Myobradypterygius*, of *Kaikaifilu*, of *Chilestylops*, of *Archaeotypotherium* and of *Altitypotherium* were computed by PaleoForest; [`../METODOS.md`](../METODOS.md) documents the provenance of each matrix, the settings of each search and the comparison with the published lengths, and `node tools/calcular.cjs <key>` repeats those searches. The two *Stegouros* folders describe the same species in two independent matrices published in 2022. `Arackar_licanantay/` is an exact copy of the example embedded in [`../data/arackar/`](../data/README.md); in that dataset, line 97 of the tree file is a strict consensus that the application excludes, so the analysis uses 96 trees.

### Files in each folder

| File | Contents |
|---|---|
| `matrix.tnt` | Character matrix in TNT format (`xread`); it defines the taxon names. |
| `trees.tre` | Most parsimonious trees in TNT format (`tread`), with taxa as numeric indices; in Burkesuchus and Chilesaurus the file ends with a `proc/;` line. |
| `trees.nwk` | The same trees in Newick with taxon names, one per line. This is the file that `build.cjs` packs. |
| `ages.csv` | Fossil ranges separated by `;`. In Arackar and Burkesuchus it has the 26 columns of [`../data/arackar/ages.csv`](../data/README.md); in Gonkoken and the two Stegouros folders it carries `TIPS`, `FIRST`, `LAST` and `SOURCE`, with the article's S8 spreadsheet or the Paleobiology Database reference of each record. Chilesaurus has none: its ages are completed in the Ages step with PaleoDB, Macrostrat or by hand. |
| `info.json` | In Arackar, Burkesuchus and Chilesaurus: species, number of trees, taxa and matched ages, a note and the list of files (written by `tools/prep.py`). In Gonkoken and the two Stegouros folders: species, counts, `doi` and `matrixCredit` of the matrix, `generate` (how the trees were computed) and the run record that `build.cjs` and `calcular.cjs` verify: `outgroup`, `cfg` (search settings, with seed), `nTax`, `nChar`, `ordered`, `unique`, `truncated`, `best`, `scores` and `log`. |
| `S1.nex`, `Soto.nex` | Original NEXUS files of Gonkoken (Alarcón-Muñoz et al. 2023) and of Stegouros after Frauenfelder et al. (2022). `build.cjs` checks that `matrix.tnt` matches them and takes the polymorphisms from there. |
| `FUENTE.txt` | Only in `Stegouros_elengassen/`: origin of the DOCX supplement of Riguetti et al. (2022), licence and how it was converted to TNT. |
