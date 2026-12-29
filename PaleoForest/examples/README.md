# examples/

[PaleoForest 2.6.0](../README.md) · 2026-12-28 · [Español](#español) · [English](#english) · [Português](#português)

## Español

Las **71 fichas** permiten consultar 83 combinaciones de fila y matriz. Las **34 matrices independientes** contienen 7.043 columnas rotuladas. Cada carpeta incluye su matriz y árboles. Pulsa **Ver árboles** en cualquier ficha para localizar el taxón antes de ejecutar el análisis.

### Las siete fichas de la versión 2.6.0

Los 2.407 árboles de análisis se cuentan una vez por matriz. *Nematherium*, *Catonyx*, *Eohyrax*, *Notostylops* y *Otaria flavescens* utilizan filas de matrices anteriores. *Otaria* se incorpora al filtro de arqueozoología. Para *Caraguatypotherium munozi*, la opción `caragua-croft` abre la fila `Caragua_New_Taxon` de Croft et al. (2004).

- `medinae` abre la [matriz combinada de Brandoni (2006)](Megatherium_medinae/FUENTE.md). La fila 14 de *Megatherium medinae* tiene 25 caracteres con dato. Con los caracteres 6 y 11 ordenados, la búsqueda TBR local alcanzó el tope de 300 árboles de 55 pasos sin colapsar ramas. La tesis informa 39 árboles de 55 pasos con colapso de ramas.
- `domeykodactylus` incluye los 220 caracteres discretos de [Longrich et al. (2018)](https://doi.org/10.1371/journal.pbio.2001663). *Domeykodactylus ceciliae* tiene datos para 30. La búsqueda TBR exploratoria conserva 50 árboles de 907 pasos. Los 51 caracteres continuos permanecen en [S1-original.txt](Domeykodactylus_ceciliae/S1-original.txt) y quedan fuera del cálculo. Los índices TNT 63, 131 y 141 incluyen códigos sin rótulo de estado.

### Versiones anteriores

De las 19 fichas de la versión 2.5.0, 18 corresponden a filas de matrices ya incluidas y una presenta dos matrices nuevas de *Pelagornis chilensis*. La versión 2.5.0 también permite seleccionar el ejemplar juvenil `SGO_PV_260` en la ficha de *Aristonectes quiriquinensis*. Comparte con el adulto los 54 árboles de `Aristonectes_Otero/`. Las [fuentes](../FUENTES_250.md) precisan las atribuciones a nivel de género, las identificaciones tentativas y los seis registros arqueozoológicos del Holoceno.

La versión 2.4.0 incorporó las matrices de [helechos](Goeppertella_taverai/FUENTE.md), [cangrejos](Lyreidus/FUENTE.md) y [escarabajos](Homocopris_torulosus/FUENTE.md). *Dictyophyllum* comparte matriz con *Goeppertella* y *Raninoides* con *Lyreidus*. El pez *Belonostomus* ya tenía una fila en la de [*Atacamichthys*](Atacamichthys_greeni/FUENTE.txt). Los dos cangrejos y el pez se analizan a nivel de género. Los estados de *Homocopris* proceden de ejemplares modernos.

### Pelagornis chilensis en Atacama

- `pelagornis` abre la [matriz de Field et al.](Pelagornis_chilensis/FUENTE.md). La fila 38 conserva datos para 161 de 297 caracteres. Una búsqueda local TBR de 50 réplicas con semilla 1 obtuvo un árbol de 1.492 pasos.
- `pelagornis-musser` abre la matriz de Musser y Clarke. Hay 269 caracteres con datos de 719. Al excluir cuatro columnas, quedan 268 con datos entre las 715 activas. El programa conserva el estado 3 del carácter 424 sin asignarle una definición.

Para repetir la búsqueda TBR local sin restricciones de Musser y Clarke, ejecuta `node tools/calcular.cjs pelagornis-musser`. Con 10 réplicas y semilla 1 se obtuvieron tres árboles de 2.850 pasos, guardados en [`trees.nwk`](Pelagornis_Musser/trees.nwk) y [`trees.tre`](Pelagornis_Musser/trees.tre). La cantidad de árboles y su longitud coinciden con el registro de PAUP sin restricciones.

**Ver árbol depositado** muestra `MorphWWilaru` del [archivo de los autores](Pelagornis_Musser/P4001.nex) en [MorphoBank P4001](https://doi.org/10.7934/P4001). Se conserva en [`autores.nwk`](Pelagornis_Musser/autores.nwk) y [`autores.tre`](Pelagornis_Musser/autores.tre) solo como referencia visual. PaleoForest lo puntúa en 2.853 pasos. Los 2.928 pasos corresponden a otra búsqueda de PAUP con la restricción `BayesTree+ NO Wilaru`.

Los cuatro árboles de análisis y el de referencia contienen la hoja `Pelagornis_chilensis`. Cada opción muestra una edad estimada para este taxón.

### Las 34 matrices

La tabla indica los árboles del archivo y las edades aportadas con los datos, antes de las [estimaciones locales](../EDADES_CHILE.md). En *Arackar* se excluye del análisis la línea 97, que contiene el consenso estricto. Se analizan los 96 árboles restantes.

| Carpeta | Fuente de la matriz | Taxones | Caracteres | Ordenados | Árboles | Pasos | Edades |
|---|---|---:|---:|---:|---:|---:|---:|
| `Arackar_licanantay/` | Rubilar-Rogers et al. (2021) | 88 | 405 | 24 | 97 | 1322 | 77 |
| `Burkesuchus_mallingrandensis/` | Novas et al. (2021) | 111 | 448 | 0 | 100 | — | 87 |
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
| `Goeppertella_taverai/` | Choo & Escapa (2018) | 72 | 51 | 11 | 100 | 162 | 0 |
| `Lyreidus/` | Karasawa et al. (2014) | 56 | 72 | 0 | 45 | 171 | 0 |
| `Homocopris_torulosus/` | Tarasov & Génier (2015) | 110 | 205 | 0 | 50 | 561 | 0 |
| `Pelagornis_chilensis/` | [Field et al. (2020)](https://doi.org/10.1038/s41586-020-2096-0) | 39 | 297 | 64 | 1 | 1492 | 0 |
| `Pelagornis_Musser/` | [Musser & Clarke (2024)](https://doi.org/10.1371/journal.pone.0278737) | 41 | 719 | 3 | 3 | 2850 | 0 |
| `Megatherium_medinae/` | [Brandoni (2006)](https://doi.org/10.35537/10915/4453) | 18 | 34 | 2 | 300 | 55 | 0 |
| `Domeykodactylus_ceciliae/` | [Longrich et al. (2018)](https://doi.org/10.1371/journal.pbio.2001663) | 132 | 220 | 32 | 50 | 907 | 0 |

### Archivos y reproducción de los cálculos

| Archivo | Contenido |
|---|---|
| `matrix.tnt`, `characters.txt` | Matriz de trabajo y lista numerada de caracteres. La importación manual recupera los rótulos cuando reconoce las filas, su orden y sus celdas. |
| `matrix.nex`, `S1.nex`, `Soto.nex` | Alternativas NEXUS cuando están disponibles. Para conservar los nueve polimorfismos de *Lyreidus*, abre su `matrix.nex`. |
| `MorphoBank_P1192.tnt` | En los helechos, la tabla original tiene 80 filas. La matriz de trabajo usa 72 y conserva una sola codificación de cada especie de *Goeppertella*. |
| `trees.tre`, `trees.nwk` | Árboles en TNT con índices de fila y en Newick con nombres. Usa la matriz de la misma carpeta. |
| `ages.csv` | Intervalos de la tabla S8 de *Gonkoken* o de PBDB para *Stegouros*, *Arackar* y *Burkesuchus*. [Consultas de los dos últimos](../PBDB_260.tsv). |
| `info.json` | Metadatos del conjunto y, para las búsquedas locales, configuración y resultados guardados. |
| `FUENTE.md` o `FUENTE.txt` | Notas de procedencia y adaptación cuando las hay. |

Desde la raíz, `node tools/build.cjs` empaqueta los ejemplos en [data/cases.js](../data/README.md) y extrae los 405 rótulos de *Arackar* del bloque `cnames` del TNT. *Arackar* también está integrado en `data/arackar/dataset.js`. Sus árboles y los de *Burkesuchus* y *Chilesaurus* proceden del proyecto R de la memoria.

Ejecuta `node tools/calcular.cjs goeppertella --solo-verificar` para comprobar los puntajes y la unicidad de los árboles guardados. Omite `--solo-verificar` para repetir la búsqueda y comparar las topologías. También puedes usar las claves `lyreidus` y `homocopris`. Consulta [Métodos](../METODOS.md) y las notas de cada carpeta antes de comparar los resultados locales con los publicados.

## English

The **71 profiles** give access to 83 combinations of row and matrix. The **34 independent matrices** contain 7,043 labelled columns. Each folder holds its matrix and trees. Select **View trees** on any profile to locate the taxon before running an analysis.

### Seven profiles added in version 2.6.0

The 2,407 trees for analysis are counted once per matrix. *Nematherium*, *Catonyx*, *Eohyrax*, *Notostylops* and *Otaria flavescens* use existing rows. Find *Otaria* under zooarchaeology. In *Caraguatypotherium munozi*, `caragua-croft` opens the `Caragua_New_Taxon` row of Croft et al. (2004).

- `medinae` opens [Brandoni’s 2006 combined matrix](Megatherium_medinae/FUENTE.md). Row 14 has 25 scores for *Megatherium medinae*. With characters 6 and 11 ordered, the local TBR search reached its cap of 300 uncollapsed trees of 55 steps. The thesis reports 39 trees of 55 steps with branch collapse.
- `domeykodactylus` includes the 220 discrete characters from [Longrich et al. (2018)](https://doi.org/10.1371/journal.pbio.2001663). *Domeykodactylus ceciliae* has scores for 30. The exploratory TBR search retained 50 trees of 907 steps. The 51 continuous characters remain in [S1-original.txt](Domeykodactylus_ceciliae/S1-original.txt) and are excluded from scoring. TNT indices 63, 131 and 141 include unlabelled state codes.

### Earlier releases

Of the 19 profiles introduced in version 2.5.0, 18 link to rows in existing matrices. The remaining profile features two new matrices containing *Pelagornis chilensis*. In the *Aristonectes quiriquinensis* profile, you can also select the juvenile `SGO_PV_260`. It shares the 54 trees in `Aristonectes_Otero/` with the adult. The [sources](../FUENTES_250.md) detail genus-level assignments, tentative identifications and six Holocene zooarchaeological records.

Version 2.4.0 added the [fern](Goeppertella_taverai/FUENTE.md), [crab](Lyreidus/FUENTE.md) and [beetle](Homocopris_torulosus/FUENTE.md) matrices. *Dictyophyllum* shares a matrix with *Goeppertella*, and *Raninoides* with *Lyreidus*. *Belonostomus* already had a row in the [*Atacamichthys* matrix](Atacamichthys_greeni/FUENTE.txt). The two crabs and the fish use genus-level rows. The *Homocopris* states come from modern specimens.

### Pelagornis chilensis from Atacama

- `pelagornis` opens the [Field et al. matrix](Pelagornis_chilensis/FUENTE.md). Row 38 has scores for 161 of 297 characters. A local TBR search with 50 replicates and seed 1 recovered one tree of 1,492 steps.
- `pelagornis-musser` opens the Musser and Clarke matrix. The row has scores for 269 of 719 characters. After excluding four columns, 268 of the 715 active characters have scores. The app retains state 3 of character 424 without assigning it a definition.

Run `node tools/calcular.cjs pelagornis-musser` to repeat the local unconstrained TBR search on the Musser and Clarke matrix. With 10 replicates and seed 1, it recovered three trees of 2,850 steps, stored in [`trees.nwk`](Pelagornis_Musser/trees.nwk) and [`trees.tre`](Pelagornis_Musser/trees.tre). Tree count and length match the unconstrained PAUP log.

**View deposited tree** shows `MorphWWilaru` from the [authors’ file](Pelagornis_Musser/P4001.nex) in [MorphoBank P4001](https://doi.org/10.7934/P4001). It is stored in [`autores.nwk`](Pelagornis_Musser/autores.nwk) and [`autores.tre`](Pelagornis_Musser/autores.tre) for visual reference only. PaleoForest scores it at 2,853 steps. The 2,928-step result comes from a separate PAUP search with the `BayesTree+ NO Wilaru` constraint.

All four trees for analysis and the reference tree contain the `Pelagornis_chilensis` tip. Each option shows an estimated age for that taxon.

### The 34 matrices

The table counts trees in each file and ages supplied with the data, before [local estimates](../EDADES_CHILE.md). For *Arackar*, line 97 contains the strict consensus. The analysis uses the other 96 trees.

| Folder | Matrix source | Taxa | Characters | Ordered | Trees | Steps | Ages |
|---|---|---:|---:|---:|---:|---:|---:|
| `Arackar_licanantay/` | Rubilar-Rogers et al. (2021) | 88 | 405 | 24 | 97 | 1322 | 77 |
| `Burkesuchus_mallingrandensis/` | Novas et al. (2021) | 111 | 448 | 0 | 100 | — | 87 |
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
| `Goeppertella_taverai/` | Choo & Escapa (2018) | 72 | 51 | 11 | 100 | 162 | 0 |
| `Lyreidus/` | Karasawa et al. (2014) | 56 | 72 | 0 | 45 | 171 | 0 |
| `Homocopris_torulosus/` | Tarasov & Génier (2015) | 110 | 205 | 0 | 50 | 561 | 0 |
| `Pelagornis_chilensis/` | [Field et al. (2020)](https://doi.org/10.1038/s41586-020-2096-0) | 39 | 297 | 64 | 1 | 1492 | 0 |
| `Pelagornis_Musser/` | [Musser & Clarke (2024)](https://doi.org/10.1371/journal.pone.0278737) | 41 | 719 | 3 | 3 | 2850 | 0 |
| `Megatherium_medinae/` | [Brandoni (2006)](https://doi.org/10.35537/10915/4453) | 18 | 34 | 2 | 300 | 55 | 0 |
| `Domeykodactylus_ceciliae/` | [Longrich et al. (2018)](https://doi.org/10.1371/journal.pbio.2001663) | 132 | 220 | 32 | 50 | 907 | 0 |

### Files and reproducibility

| File | Contents |
|---|---|
| `matrix.tnt`, `characters.txt` | Working matrix and numbered character list. Manual import restores labels when the rows, their order and cell contents match a known example. |
| `matrix.nex`, `S1.nex`, `Soto.nex` | NEXUS alternatives where available. Open `matrix.nex` to retain the nine explicit polymorphisms in *Lyreidus*. |
| `MorphoBank_P1192.tnt` | The original fern matrix has 80 rows. The working matrix retains 72, using one coding per *Goeppertella* species. |
| `trees.tre`, `trees.nwk` | Trees in TNT with row indices and in Newick with names. Use the matrix in the same folder. |
| `ages.csv` | Ranges from *Gonkoken* Table S8 or from PBDB for *Stegouros*, *Arackar* and *Burkesuchus*. [Queries for the last two](../PBDB_260.tsv). |
| `info.json` | Dataset metadata and, for local searches, settings and stored results. |
| `FUENTE.md` or `FUENTE.txt` | Sources and adaptation notes where available. |

From the project root, `node tools/build.cjs` packages the examples into [data/cases.js](../data/README.md) and extracts the 405 *Arackar* labels from the TNT `cnames` block. *Arackar* is also embedded in `data/arackar/dataset.js`. Its trees and those of *Burkesuchus* and *Chilesaurus* come from the thesis R project.

Run `node tools/calcular.cjs goeppertella --solo-verificar` to check stored tree scores and uniqueness. Omit `--solo-verificar` to repeat the search and compare topologies. You can also use the keys `lyreidus` and `homocopris`. See [Methods](../METODOS.md) and each folder’s notes before comparing local results with published analyses.

## Português

As **71 fichas** permitem consultar 83 combinações de linha e matriz. As **34 matrizes independentes** reúnem 7.043 colunas rotuladas. Cada pasta contém sua matriz e suas árvores. Clique em **Ver árvores** em qualquer ficha para localizar o táxon antes de executar a análise.

### As sete fichas da versão 2.6.0

As 2.407 árvores para análise são contadas uma vez por matriz. *Nematherium*, *Catonyx*, *Eohyrax*, *Notostylops* e *Otaria flavescens* usam linhas de matrizes anteriores. *Otaria* aparece no filtro de zooarqueologia. Em *Caraguatypotherium munozi*, a opção `caragua-croft` abre a linha `Caragua_New_Taxon` de Croft et al. (2004).

- `medinae` abre a [matriz combinada de Brandoni (2006)](Megatherium_medinae/FUENTE.md). A linha 14 tem 25 caracteres com dados para *Megatherium medinae*. Com os caracteres 6 e 11 ordenados, a busca TBR local atingiu o limite de 300 árvores de 55 passos sem colapso de ramos. A tese relata 39 árvores de 55 passos com colapso de ramos.
- `domeykodactylus` inclui os 220 caracteres discretos de [Longrich et al. (2018)](https://doi.org/10.1371/journal.pbio.2001663). *Domeykodactylus ceciliae* tem dados para 30. A busca TBR exploratória reteve 50 árvores de 907 passos. Os 51 caracteres contínuos permanecem em [S1-original.txt](Domeykodactylus_ceciliae/S1-original.txt) e ficam fora do cálculo. Os índices TNT 63, 131 e 141 incluem códigos de estado sem rótulo.

### Versões anteriores

Das 19 fichas da versão 2.5.0, 18 correspondem a linhas de matrizes já incluídas e uma apresenta duas novas matrizes com *Pelagornis chilensis*. Na ficha de *Aristonectes quiriquinensis*, também é possível selecionar o juvenil `SGO_PV_260`. Ele compartilha com o adulto as 54 árvores da pasta `Aristonectes_Otero/`. As [fontes](../FUENTES_250.md) detalham as atribuições em nível de gênero, as identificações provisórias e os seis registros arqueozoológicos do Holoceno.

A versão 2.4.0 incorporou as matrizes de [samambaias](Goeppertella_taverai/FUENTE.md), [caranguejos](Lyreidus/FUENTE.md) e [besouros](Homocopris_torulosus/FUENTE.md). *Dictyophyllum* compartilha a matriz com *Goeppertella* e *Raninoides* com *Lyreidus*. O peixe *Belonostomus* já tinha uma linha na [matriz de Atacamichthys](Atacamichthys_greeni/FUENTE.txt). Os dois caranguejos e o peixe são analisados em nível de gênero. Os estados de *Homocopris* vêm de exemplares modernos.

### Pelagornis chilensis do Atacama

- `pelagornis` abre a [matriz de Field et al.](Pelagornis_chilensis/FUENTE.md). A linha 38 tem dados para 161 dos 297 caracteres. Uma busca TBR local com 50 réplicas e semente 1 resultou em uma árvore de 1.492 passos.
- `pelagornis-musser` abre a matriz de Musser e Clarke. A linha tem dados para 269 de 719 caracteres. Após excluir quatro colunas, restam 268 com dados entre as 715 ativas. O programa preserva o estado 3 do caractere 424 sem atribuir uma definição.

Para repetir a busca TBR local sem restrições na matriz de Musser e Clarke, execute `node tools/calcular.cjs pelagornis-musser`. Com 10 réplicas e semente 1, a busca resultou em três árvores de 2.850 passos, salvas em [`trees.nwk`](Pelagornis_Musser/trees.nwk) e [`trees.tre`](Pelagornis_Musser/trees.tre). A quantidade de árvores e o comprimento coincidem com o registro do PAUP sem restrições.

**Ver árvore depositada** mostra `MorphWWilaru` do [arquivo dos autores](Pelagornis_Musser/P4001.nex) no [MorphoBank P4001](https://doi.org/10.7934/P4001). A árvore está disponível em [`autores.nwk`](Pelagornis_Musser/autores.nwk) e [`autores.tre`](Pelagornis_Musser/autores.tre) apenas para consulta visual. O cálculo local indica 2.853 passos. Os 2.928 passos correspondem a outra busca do PAUP com a restrição `BayesTree+ NO Wilaru`.

As quatro árvores para análise e a de referência contêm a folha `Pelagornis_chilensis`. Cada opção apresenta uma idade estimada para esse táxon.

### As 34 matrizes

A tabela conta as árvores do arquivo e as idades dos arquivos, antes das [estimativas locais](../EDADES_CHILE.md). Em *Arackar*, a linha 97 contém o consenso estrito. A análise usa as outras 96 árvores.

| Pasta | Fonte da matriz | Táxons | Caracteres | Ordenados | Árvores | Passos | Idades |
|---|---|---:|---:|---:|---:|---:|---:|
| `Arackar_licanantay/` | Rubilar-Rogers et al. (2021) | 88 | 405 | 24 | 97 | 1322 | 77 |
| `Burkesuchus_mallingrandensis/` | Novas et al. (2021) | 111 | 448 | 0 | 100 | — | 87 |
| `Chilesaurus_diegosuarezi/` | Novas et al. (2015) | 62 | 412 | 34 | 100 | — | 0 |
| `Gonkoken_nanoi/` | Alarcón-Muñoz et al. (2023) | 77 | 365 | 0 | 6 | 1335 | 77 |
| `Stegouros_elengassen/` | Riguetti et al. (2022) | 75 | 383 | 21 | 100 | 1268 | 71 |
| `Stegouros_Frauenfelder/` | Frauenfelder et al. (2022) | 66 | 190 | 0 | 100 | 698 | 58 |
| `Atacamatitan_chilensis/` | Rubilar-Rogers e Gutstein (2012) | 34 | 364 | 0 | 100 | 811 | 0 |
| `Orretherium_tzen/` | Martinelli et al. (2021) | 59 | 321 | 47 | 36 | 1196 | 0 |
| `Aristonectes_quiriquinensis/` | Sachs et al. (2024) | 130 | 270 | 67 | 100 | 2085 | 0 |
| `Aristonectes_Otero/` | Otero et al. (2014) | 23 | 90 | 0 | 54 | 254 | 0 |
| `Notiomastodon_platensis/` | Mothé et al. (2016) | 8 | 24 | 0 | 1 | 32 | 0 |
| `Gondwananectes_osvaldoi/` | Otero et al. (2026) | 130 | 290 | 0 | 100 | 1993 | 0 |
| `Wunyelfia_maulensis/` | Otero e Soto-Acuña (2021) | 88 | 270 | 0 | 100 | 1551 | 0 |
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
| `Goeppertella_taverai/` | Choo & Escapa (2018) | 72 | 51 | 11 | 100 | 162 | 0 |
| `Lyreidus/` | Karasawa et al. (2014) | 56 | 72 | 0 | 45 | 171 | 0 |
| `Homocopris_torulosus/` | Tarasov & Génier (2015) | 110 | 205 | 0 | 50 | 561 | 0 |
| `Pelagornis_chilensis/` | [Field et al. (2020)](https://doi.org/10.1038/s41586-020-2096-0) | 39 | 297 | 64 | 1 | 1492 | 0 |
| `Pelagornis_Musser/` | [Musser & Clarke (2024)](https://doi.org/10.1371/journal.pone.0278737) | 41 | 719 | 3 | 3 | 2850 | 0 |
| `Megatherium_medinae/` | [Brandoni (2006)](https://doi.org/10.35537/10915/4453) | 18 | 34 | 2 | 300 | 55 | 0 |
| `Domeykodactylus_ceciliae/` | [Longrich et al. (2018)](https://doi.org/10.1371/journal.pbio.2001663) | 132 | 220 | 32 | 50 | 907 | 0 |

### Arquivos e reprodução dos cálculos

| Arquivo | Conteúdo |
|---|---|
| `matrix.tnt`, `characters.txt` | Matriz de trabalho e lista numerada de caracteres. O leitor recupera os rótulos quando reconhece as linhas, sua ordem e suas células. |
| `matrix.nex`, `S1.nex`, `Soto.nex` | Alternativas NEXUS quando disponíveis. Para preservar os nove polimorfismos de *Lyreidus*, abra `matrix.nex`. |
| `MorphoBank_P1192.tnt` | A tabela original das samambaias tem 80 linhas. A matriz de trabalho usa 72 e mantém uma codificação por espécie de *Goeppertella*. |
| `trees.tre`, `trees.nwk` | Árvores em TNT com índices de linha e em Newick com nomes. Use a matriz da mesma pasta. |
| `ages.csv` | Intervalos da tabela S8 de *Gonkoken* ou da PBDB para *Stegouros*, *Arackar* e *Burkesuchus*. [Consultas dos dois últimos](../PBDB_260.tsv). |
| `info.json` | Metadados e, para as buscas locais, configurações e resultados armazenados. |
| `FUENTE.md` ou `FUENTE.txt` | Notas sobre a origem e adaptação dos dados quando disponíveis. |

Na raiz do projeto, `node tools/build.cjs` reúne os exemplos em [data/cases.js](../data/README.md) e extrai os 405 rótulos de *Arackar* do bloco `cnames` do TNT. *Arackar* também está integrado em `data/arackar/dataset.js`. Suas árvores e as de *Burkesuchus* e *Chilesaurus* vêm do projeto em R da monografia.

Execute `node tools/calcular.cjs goeppertella --solo-verificar` para conferir as pontuações e a unicidade das topologias salvas. Omita `--solo-verificar` para repetir a busca e comparar topologias. Também é possível usar as chaves `lyreidus` e `homocopris`. Consulte [Métodos](../METODOS.md) e as notas de cada pasta antes de comparar os resultados locais com os publicados.
