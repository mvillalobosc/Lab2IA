# PaleoForest 2.3.0

[Edades estimadas para los fósiles de Chile](EDADES_CHILE.md) · [39 fichas y 27 matrices · Novedades y fuentes](NOVEDADES.md)

**Filogenia morfológica y paisajes topológicos · DIINF, Universidad de Santiago de Chile**

[Español](#español) · [English](#english) · [Português](#português) · [Métodos, fuentes y reproducibilidad de los nuevos casos](METODOS.md)

## Español

### Inicio rápido

En **Historial** puedes consultar los cambios de cada versión y abrir las 13 fichas nuevas. El botón está en la barra superior de las tres páginas.

1. **Descomprime el ZIP y abre [index.html](index.html)** en un navegador moderno. Mantén juntas las carpetas de la aplicación. Los ejemplos funcionan sin conexión.
2. En **Fósiles de Chile**, elige una especie. Para *Stegouros*, *Aristonectes*, *Pygoscelis grandis*, *Spheniscus urbinai* y *S. megaramphus* puedes elegir entre dos matrices. Pulsa **Ver caracteres y estados** para consultar la fila de la especie, buscar una descripción o cambiar de taxón.
3. Para ver resultados con los árboles incluidos, pulsa **Analizar árboles** y luego **Ejecutar análisis** en Configuración. Prueba *Arackar* para explorar el bosque y el árbol en el tiempo geológico.
4. Para repetir la búsqueda o modificar los datos, pulsa **Abrir matriz**. Revisa los caracteres, pasa a **Búsqueda** y pulsa **Ejecutar**. Una búsqueda grande puede tardar varios minutos.

También puedes entrar directamente en [Inferencia](inferencia.html) o [Paisajes](pipeline.html) con archivos propios. La portada incluye una guía rápida y referencias.

En **Caracteres**, usa **Con dato** para revisar lo registrado en el taxón elegido y **Todos** para consultar cada columna de la matriz. **Lista completa · TXT** descarga las descripciones con el código de la especie. En **Paisajes**, pulsa **Ver caracteres y estados** desde Configuración o Datos.

### Intercambio con Mesquite y TNT

1. En **Inferencia**, abre un NEXUS morfológico de Mesquite (`.nex` o `.nexus`) o una matriz TNT (`.tnt`). La pantalla muestra los avisos sobre bloques omitidos.
2. Revisa las celdas y los caracteres. **Mesquite · .nex** descarga la matriz en NEXUS. **TNT · .tnt** genera `xread` y `ccode` con índices desde cero.
3. Tras la búsqueda, usa **Matriz y árboles · .nex** para abrir el conjunto en un lector NEXUS. Para TNT abre la matriz `.tnt` y luego el `.tre` de la misma búsqueda. Cada número de hoja identifica una fila de esa matriz. El archivo Newick conserva los nombres.
4. Para puntuar árboles externos en **Paisajes topológicos**, combina un `.tre` o `.nwk` con su matriz NEXUS o TNT. Si la matriz está dentro de un NEXUS combinado, el lector de matrices utiliza únicamente sus caracteres y ajustes. Selecciona los árboles por separado.

La búsqueda ocurre dentro de PaleoForest. El intercambio se realiza por archivos. Esta versión admite una sola matriz `STANDARD` etiquetada, sin intercalado. Guarda el proyecto JSON para preservar el tratamiento de vacíos y los costos Sankoff. Consulta [los límites del intercambio](METODOS.md) antes de comparar resultados.

### Casos disponibles en ambos módulos

| Especie y matriz | Taxones | Caracteres | Árboles incluidos en el análisis | Taxones con edades de origen |
|---|---:|---:|---:|---:|
| *Arackar licanantay* | 88 | 405 | 96 | 88 |
| *Stegouros elengassen* · Riguetti et al. (2022) | 75 | 383 | 100¹ | 71 (PBDB) |
| *Stegouros elengassen* · Frauenfelder et al. (2022) | 66 | 190 | 100¹ | 58 (PBDB) |
| *Gonkoken nanoi* | 77 | 365 | 6 | 77 |
| *Chilesaurus diegosuarezi* | 62 | 412 | 100 | 0 |
| *Burkesuchus mallingrandensis* | 111 | 448 | 100 | 111 |
| *Atacamatitan chilensis* · Rubilar-Rogers y Gutstein (2012) | 34 | 364 | 100¹ | 0 |
| *Orretherium tzen* · Martinelli et al. (2021) | 59 | 321 | 36 | 0 |
| *Aristonectes quiriquinensis* · Sachs et al. (2024) | 130 | 270 | 100¹ | 0 |
| *Aristonectes quiriquinensis* · Otero et al. (2014) | 23 | 90 | 54 | 0 |
| *Notiomastodon platensis* · Mothé et al. (2016) | 8 | 24 | 1 | 0 |
| *Gondwananectes osvaldoi* · Otero et al. (2026) | 130 | 290 | 100¹ | 0 |
| *Wunyelfia maulensis* · Otero y Soto-Acuña (2021) | 88 | 270 | 100¹ | 0 |
| *Myobradypterygius hauthali* (CPAP 2011-0019) · Campos et al. (2024) | 54 | 130 | 100¹ | 0 |
| *Kaikaifilu hervei* · Otero et al. (2017) | 43 | 131 | 60 | 0 |
| *Chilestylops davidsoni* · Bradham et al. (2015) | 6 | 6 | 3 | 0 |
| *Archaeotypotherium tinguiriricaense* · Croft et al. (2003) | 8 | 22 | 4 | 0 |
| *Johnbell hatcheri* · Hitz et al. (2006) | 21 | 43 | 100¹ | 0 |
| *Altitypotherium chucalensis* · Croft et al. (2004) | 18 | 33 | 9 | 0 |
| *Thalassocnus natans* · de Muizon et al. (2003) | 9 | 33 | 2 | 0 |
| *Atacamichthys greeni* · Arratia et al. (2021) | 35 | 130 | 6 | 0 |
| *Caraguatypotherium munozi* · Flynn et al. (2005) | 15 | 32 | 81 | 0 |
| *Mylodon darwinii* · Boscaini et al. (2019) | 40 | 383 | 100¹ | 0 |
| *Smilodon populator* · Christiansen (2013) | 22 | 50 | 100¹ | 0 |
| *Eudyptes calauina* · Chávez Hoffmeister et al. (2014) | 70 | 254 | 100¹ | 0 |
| *Hadrokirus martini* · Dewaele et al. (2017) | 31 | 85 | 100¹ | 0 |
| *Pygoscelis calderensis* · Cole et al. (2022) | 72 | 281 | 100¹ | 0 |

¹ Las dos búsquedas de *Stegouros*, la de *Atacamatitan*, la de *Aristonectes*, la de *Gondwananectes*, la de *Wunyelfia*, la de *Myobradypterygius*, la de *Johnbell*, la de *Mylodon*, la de *Smilodon* y las tres de esta versión (pingüinos y focas) alcanzaron el límite de almacenamiento de 100 topologías. Las matrices de *Stegouros* son ampliaciones distintas publicadas en 2022; la de *Atacamatitan* es la matriz de Curry Rogers (2005) modificada por Rubilar-Rogers (2008), transcrita del apéndice escaneado de su tesis doctoral. Para consultar sus fuentes, las cinco matrices originales de 2021 y el caso de *Gonkoken*, revisa [METODOS.md](METODOS.md).

En *Arackar* se excluye por defecto el consenso estricto al final del archivo de 97 árboles. El ejemplo integrado conserva los 24 caracteres ordenados del proyecto original y su referencia de 1322 pasos. El bloque `ccode` del TNT de origen difiere. Para repetir el ejemplo elígelo desde la portada.

### Editar, guardar y buscar

- En **Celdas**, busca un taxón, salta al número de carácter o pulsa **Ampliar tabla**. Usa las flechas y Enter para recorrerla. Puedes pegar una selección rectangular desde una planilla y deshacer o rehacer cambios. Un clic en el nombre permite renombrar o eliminar un taxón.
- Usa `?` para datos faltantes, `-` para vacíos y `01` para polimorfismo. En **Caracteres**, ajusta la activación, el peso y el modelo de costo. La tabla comienza en 1. La exportación TNT utiliza índices desde 0.
- **Guardar proyecto** descarga un archivo `.inference.json` con la matriz, los costos Sankoff, el tratamiento de vacíos y la configuración. Vuelve a abrirlo en la zona de carga de Inferencia. Descarga los árboles, los consensos y la bitácora CSV por separado. Editar la matriz invalida los resultados previos.
- Registra la semilla, los hilos, las réplicas, la fusión, el ratchet y el tope de árboles. La búsqueda heurística puede omitir otras soluciones óptimas aunque no alcance el tope.

### Comparar árboles y revisar edades

**Enviar al módulo 2** transfiere la matriz, sus parámetros y los árboles retenidos, sin los consensos. La transferencia se consume una vez mediante el almacenamiento local del navegador y caduca a los diez minutos. Se recuperan las edades disponibles del ejemplo para los taxones coincidentes. Si tu navegador bloquea la transferencia, exporta los archivos y ábrelos desde **Datos**.

En **Bosque**, cada punto representa un árbol. Selecciona un grupo o usa **Comparar árboles** para examinar dos topologías. La distancia RF se calcula con los árboles completos. La proyección PCA o MDS puede distorsionar las distancias. **Informe JSON** descarga un registro `.landscape.json` con datos, parámetros, fuentes de edades, métricas y medoides.

La vista temporal muestra solo los taxones con rango disponible e identifica los que quedan fuera de la figura. El agrupamiento y los puntajes se mantienen sobre el conjunto completo.

**Edades** permite cargar un CSV, editar rangos o consultar PaleoDB y Macrostrat. Estas consultas opcionales requieren conexión. Los registros chilenos reconocidos sin edad reciben un intervalo estimado con la marca ≈. Los demás se mantienen vacíos. Cuando hay rangos disponibles, **Imputar faltantes con la media** asigna las medias de primera y última aparición solo si lo solicitas. Los valores imputados son estimaciones. Revisa su procedencia antes de interpretar la temporalidad.

### Métodos implementados

#### Inferencia morfológica

| Componente | Métodos disponibles |
|---|---|
| Costo por carácter | Fitch, Wagner y Sankoff. |
| Pesos | Iguales, pesos declarados y pesos implícitos. |
| Árbol inicial | Adición aleatoria, Neighbor Joining y aleatorio. |
| Rearreglo | NNI, SPR y TBR. |
| Intensificación | Ratchet y fusión de árboles. |
| Consensos | Estricto, mayoría de 50% y mayoría extendida. |
| Análisis complementario | Puntaje Mk/Mkv de los árboles ya encontrados. |

El cálculo Mk/Mkv no realiza una búsqueda completa de máxima verosimilitud. Optimiza una longitud de rama global para ordenar los árboles de la meseta parsimoniosa.

#### Paisaje topológico

| Componente | Métodos disponibles |
|---|---|
| Distancia | Robinson–Foulds normalizada. |
| Agrupamiento | PAM, K-Means, FANNY, CLARA, SOM, DBSCAN y MST-kNN. |
| Evaluación | Dunn, Connectivity y Silhouette. |
| Selección | Hipervolumen sobre cuatro objetivos: minimizar `k`, maximizar Dunn, minimizar Connectivity y maximizar Silhouette. |
| Representación | PCA o MDS clásico. |
| Árbol representativo | Medoide general y medoides por clúster. |
| Temporalidad | `basic`, `equal`, `aba`, `zlba` y `mbl`. |

DBSCAN y MST-kNN determinan su número de grupos de manera interna. Los demás métodos se evalúan en el rango de `k` definido por el usuario.

### Formatos de entrada y salida

#### Entradas

| Formato | Uso |
|---|---|
| `.nex`, `.nexus` | Matriz NEXUS de caracteres morfológicos de Mesquite. |
| `.tnt` | Matriz de caracteres, `xread`, `ccode`, pesos y activación. |
| `.tre`, `.tree` | Conjunto de árboles en sintaxis compatible con TNT/Newick. |
| `.nwk`, `.newick` | Árboles en Newick. |
| `.csv` | Rangos fósiles y metadatos temporales. |

El archivo de edades incluido usa `;` como separador y contiene, entre otras, las columnas `TIPS`, `FIRST` y `LAST`.

#### Salidas

| Formato | Contenido |
|---|---|
| `.tnt` | Matriz editada y configuración `ccode`. |
| `.tre`, `.nwk`, `.nex` | Árboles retenidos y consensos. |
| `.csv` | Edades, métricas, resultados de agrupamiento o puntajes Mk/Mkv. |
| `.svg`, `.png` | Bosque filogenético, árboles y otras visualizaciones. |

### Ejecución local y mantenimiento

La aplicación se ejecuta en el navegador. Si hay restricciones al abrir archivos locales, ejecuta `python3 -m http.server 8000` en la carpeta del proyecto y abre [localhost](http://localhost:8000/). Para GitHub Pages, conserva la estructura de carpetas con `index.html` en la raíz.

El catálogo está en `js/cases.js` y los archivos fuente en `examples/`. El caso de *Arackar* se conserva aparte en `data/arackar/`. Ejecuta `node tools/build.cjs` para regenerar `data/cases.js` y `js/local-worker.js` tras editar los datos o el motor. Para verificar los archivos sin repetir la búsqueda añade `--solo-verificar` al final del comando de cálculo. Con Node.js 18 o posterior, las siguientes órdenes repiten las búsquedas documentadas y comparan puntajes y topologías con los archivos guardados.

```bash
node tests/mesquite.cjs
node tools/calcular.cjs gonkoken
node tools/calcular.cjs stegouros
node tools/calcular.cjs stegouros-f
```

### Cita sugerida

#### Publicación del método

> Concha-Toro, C., Riquelme-Zamora, C., Aranciaga-Rolando, M., & Villalobos-Cid, M. (2026). *Exploring topological landscapes in morphological phylogenetics using clustering and medoid selection: case studies from Chilean fossil taxa*. Organisms Diversity & Evolution. https://doi.org/10.1007/s13127-026-00702-8

#### Plataforma original

> Acosta Méndez, C. A. (2024). *Desarrollo de aplicación web para el análisis filogenético de datos paleontológicos*. Tesis para optar al título de Ingeniero Civil en Informática. Bajo la guía de Manuel Villalobos Cid. Departamento de Ingeniería en Informática, Universidad de Santiago de Chile.

#### Pipeline de medoides

> Concha, C. (2023). *Tratamiento de politomías en análisis filogenéticos morfológicos mediante algoritmos de agrupamiento: estudio de Burkesuchus mallingrandensis y Arackar licanantay*. Universidad de Santiago de Chile.

#### Datos del ejemplo

> Rubilar-Rogers, D., Vargas, A. O., González Riga, B., Soto-Acuña, S., Alarcón-Muñoz, J., Iriarte-Díaz, J., Arévalo, C., & Gutstein, C. S. (2021). *Arackar licanantay gen. et sp. nov. a new lithostrotian (Dinosauria, Sauropoda) from the Upper Cretaceous of the Atacama Region, northern Chile*. Cretaceous Research, 124, 104802.

### Créditos

Desarrollo académico vinculado al **Departamento de Ingeniería en Informática de la Universidad de Santiago de Chile (DIINF–USACH)**.

#### Fuentes y servicios complementarios

- Paleobiology Database para ocurrencias y edades fósiles.
- Macrostrat para unidades estratigráficas.
- International Commission on Stratigraphy para la escala temporal.
- Datos morfológicos y árboles de los trabajos citados.

---

## English

### Quick start

1. Extract the ZIP and open [index.html](index.html) in a modern browser. Keep the folders together. The examples work offline.
2. Under **Fossils of Chile**, select a species. For *Stegouros*, *Aristonectes*, *Pygoscelis grandis*, *Spheniscus urbinai* and *S. megaramphus*, choose one of the two matrices. Select **View characters and states** to inspect the species, search descriptions or switch taxa.
3. Choose **Analyze trees**, then **Run analysis** in Settings to explore the bundled trees. Try *Arackar* for both a forest and a time-scaled tree.
4. Choose **Open matrix** to edit the data or repeat the search. Check character settings and select **Run** in Search. Large searches may take several minutes.

For your own data open [Inference](inferencia.html) or [Landscapes](pipeline.html). The home page includes a quick guide and references.

### Exchanging files with Mesquite and TNT

Open a single labeled, non-interleaved `STANDARD` NEXUS matrix in **Inference**. Edit and export it as NEXUS or TNT. **Matrix and trees · .nex** saves the resulting topologies with their matrix. In TNT open the matching `.tnt` before the numeric `.tre`. In the landscape module, select a tree file and its matrix separately. Search runs inside PaleoForest. The two external programs are not invoked. Keep the project JSON to preserve custom costs and gap settings.

### Cases available in both modules

| Species and matrix | Taxa | Characters | Trees analysed | Taxa with source ages |
|---|---:|---:|---:|---:|
| *Arackar licanantay* | 88 | 405 | 96 | 88 |
| *Stegouros elengassen* · Riguetti et al. (2022) | 75 | 383 | 100¹ | 71 (PBDB) |
| *Stegouros elengassen* · Frauenfelder et al. (2022) | 66 | 190 | 100¹ | 58 (PBDB) |
| *Gonkoken nanoi* | 77 | 365 | 6 | 77 |
| *Chilesaurus diegosuarezi* | 62 | 412 | 100 | 0 |
| *Burkesuchus mallingrandensis* | 111 | 448 | 100 | 111 |
| *Atacamatitan chilensis* · Rubilar-Rogers and Gutstein (2012) | 34 | 364 | 100¹ | 0 |
| *Orretherium tzen* · Martinelli et al. (2021) | 59 | 321 | 36 | 0 |
| *Aristonectes quiriquinensis* · Sachs et al. (2024) | 130 | 270 | 100¹ | 0 |
| *Aristonectes quiriquinensis* · Otero et al. (2014) | 23 | 90 | 54 | 0 |
| *Notiomastodon platensis* · Mothé et al. (2016) | 8 | 24 | 1 | 0 |
| *Gondwananectes osvaldoi* · Otero et al. (2026) | 130 | 290 | 100¹ | 0 |
| *Wunyelfia maulensis* · Otero y Soto-Acuña (2021) | 88 | 270 | 100¹ | 0 |
| *Myobradypterygius hauthali* (CPAP 2011-0019) · Campos et al. (2024) | 54 | 130 | 100¹ | 0 |
| *Kaikaifilu hervei* · Otero et al. (2017) | 43 | 131 | 60 | 0 |
| *Chilestylops davidsoni* · Bradham et al. (2015) | 6 | 6 | 3 | 0 |
| *Archaeotypotherium tinguiriricaense* · Croft et al. (2003) | 8 | 22 | 4 | 0 |
| *Johnbell hatcheri* · Hitz et al. (2006) | 21 | 43 | 100¹ | 0 |
| *Altitypotherium chucalensis* · Croft et al. (2004) | 18 | 33 | 9 | 0 |
| *Thalassocnus natans* · de Muizon et al. (2003) | 9 | 33 | 2 | 0 |
| *Atacamichthys greeni* · Arratia et al. (2021) | 35 | 130 | 6 | 0 |
| *Caraguatypotherium munozi* · Flynn et al. (2005) | 15 | 32 | 81 | 0 |
| *Mylodon darwinii* · Boscaini et al. (2019) | 40 | 383 | 100¹ | 0 |
| *Smilodon populator* · Christiansen (2013) | 22 | 50 | 100¹ | 0 |
| *Eudyptes calauina* · Chávez Hoffmeister et al. (2014) | 70 | 254 | 100¹ | 0 |
| *Hadrokirus martini* · Dewaele et al. (2017) | 31 | 85 | 100¹ | 0 |
| *Pygoscelis calderensis* · Cole et al. (2022) | 72 | 281 | 100¹ | 0 |

¹ The two *Stegouros* searches, the *Atacamatitan*, *Aristonectes*, *Gondwananectes*, *Wunyelfia*, *Myobradypterygius*, *Johnbell*, *Mylodon*, *Smilodon*, *Eudyptes*, *Pygoscelis* and *Hadrokirus* searches reached the storage limit of 100 topologies. The *Stegouros* matrices are two distinct extensions published in 2022; the *Atacamatitan* matrix is the Curry Rogers (2005) matrix modified by Rubilar-Rogers (2008), transcribed from the scanned appendix of his doctoral thesis. See [METODOS.md](METODOS.md) for sources, the five original 2021 matrices and the *Gonkoken* case.

For *Arackar*, the final strict consensus in the 97-tree file is excluded by default. The built-in case preserves the original project’s 24 ordered characters and 1322-step reference. The source TNT has different `ccode` settings. Select the built-in case to reproduce that reference.

### Edit, save and search

- In **Cells**, search for a taxon, jump to a character or expand the grid. Navigate with arrows and Enter. Paste a rectangular spreadsheet range, undo or redo edits and click a taxon name to rename or delete it.
- Use `?` for missing data, `-` for gaps and `01` for polymorphism. In **Characters**, set activity, weights and cost models. Table numbering starts at 1. TNT exports use zero-based indices.
- **Save project** downloads an `.inference.json` file with matrix, Sankoff costs, gap handling and search settings. Reopen it in Inference. Download trees, consensus trees and the CSV log separately. Editing the matrix invalidates previous results.
- Record the seed, thread count, replicates, fusion, ratchet and tree limit. Even below this limit a heuristic search may miss optimal solutions.

### Compare trees and check ages

**Send to module 2** transfers the matrix, settings and retained trees, excluding consensus trees. The browser reads the local transfer once within ten minutes. Available example ages are restored for matching taxa. If browser storage is blocked, export the files and open them under **Data**.

In **Forest** each point represents a tree. Select a cluster or use **Compare trees** to examine two topologies. RF distances are computed from full trees. PCA and MDS projections may distort these distances. **JSON report** exports a `.landscape.json` record with data, settings, age sources, metrics and medoids.

The time tree shows taxa with ranges and identifies missing taxa. Clusters and scores use the full trees.

In **Ages**, load a CSV, enter ranges or optionally query PaleoDB and Macrostrat online. Recognized Chilean records without ages receive an approximate range marked ≈. Other gaps remain empty unless you explicitly select **Impute missing ages with means**. This uses mean first and last appearances from available ranges. Review imputed estimates before interpreting time-scaled trees.

### Implemented methods

#### Morphological inference

| Component | Available methods |
|---|---|
| Character cost | Fitch, Wagner and Sankoff. |
| Weights | Equal, declared and implied weights. |
| Starting tree | Random addition, Neighbor Joining and random. |
| Rearrangement | NNI, SPR and TBR. |
| Intensification | Ratchet and tree fusing. |
| Consensus | Strict, 50% majority rule and extended majority. |
| Complementary analysis | Mk/Mkv scoring of the already discovered trees. |

The Mk/Mkv calculation is not a full maximum-likelihood search. It optimises one global branch length to rank trees on the parsimony plateau.

#### Topological landscape

| Component | Available methods |
|---|---|
| Distance | Normalised Robinson–Foulds. |
| Clustering | PAM, K-Means, FANNY, CLARA, SOM, DBSCAN and MST-kNN. |
| Evaluation | Dunn, Connectivity and Silhouette. |
| Selection | Hypervolume over four objectives: minimise `k`, maximise Dunn, minimise Connectivity and maximise Silhouette. |
| Representation | PCA or classical MDS. |
| Representative tree | Global medoid and cluster medoids. |
| Time-scaling | `basic`, `equal`, `aba`, `zlba` and `mbl`. |

DBSCAN and MST-kNN determine their number of groups internally. The remaining methods are evaluated across the user-defined `k` range.

### Input and output formats

#### Inputs

| Format | Use |
|---|---|
| `.nex`, `.nexus` | Morphological NEXUS matrix from Mesquite. |
| `.tnt` | Character matrix, `xread`, `ccode`, weights and activation. |
| `.tre`, `.tree` | Tree set in TNT/Newick-compatible syntax. |
| `.nwk`, `.newick` | Trees in Newick format. |
| `.csv` | Fossil ranges and temporal metadata. |

The bundled age file uses `;` as delimiter and includes the `TIPS`, `FIRST` and `LAST` columns, among others.

#### Outputs

| Format | Content |
|---|---|
| `.tnt` | Edited matrix and `ccode` configuration. |
| `.tre`, `.nwk`, `.nex` | Optimal trees and consensuses. |
| `.csv` | Ages, metrics, clustering results or Mk/Mkv scores. |
| `.svg`, `.png` | Phylogenetic forest, trees and other visualisations. |

### Local use and maintenance

The app runs in your browser. If local file access is restricted, run `python3 -m http.server 8000` in the project directory and open [localhost](http://localhost:8000/). For GitHub Pages keep the folder structure and `index.html` at the root.

The catalogue is in `js/cases.js` and source files are in `examples/`. The *Arackar* case is stored separately in `data/arackar/`. Run `node tools/build.cjs` to rebuild `data/cases.js` and `js/local-worker.js` after editing data or the engine. Append `--solo-verificar` to a calculation command to check files without rerunning the search. With Node.js 18 or newer, the following commands repeat the documented searches and check scores and topologies against saved files.

```bash
node tests/mesquite.cjs
node tools/calcular.cjs gonkoken
node tools/calcular.cjs stegouros
node tools/calcular.cjs stegouros-f
```

### Suggested citation

#### Method publication

> Concha-Toro, C., Riquelme-Zamora, C., Aranciaga-Rolando, M., & Villalobos-Cid, M. (2026). *Exploring topological landscapes in morphological phylogenetics using clustering and medoid selection: case studies from Chilean fossil taxa*. Organisms Diversity & Evolution. https://doi.org/10.1007/s13127-026-00702-8

#### Original platform

> Acosta Méndez, C. A. (2024). *Desarrollo de aplicación web para el análisis filogenético de datos paleontológicos*. Thesis submitted for the degree of Civil Engineer in Computer Science. Supervised by Manuel Villalobos Cid. Department of Computer Science, Universidad de Santiago de Chile.

#### Medoid pipeline

> Concha, C. (2023). *Tratamiento de politomías en análisis filogenéticos morfológicos mediante algoritmos de agrupamiento: estudio de Burkesuchus mallingrandensis y Arackar licanantay*. Universidad de Santiago de Chile.

#### Example data

> Rubilar-Rogers, D., Vargas, A. O., González Riga, B., Soto-Acuña, S., Alarcón-Muñoz, J., Iriarte-Díaz, J., Arévalo, C., & Gutstein, C. S. (2021). *Arackar licanantay gen. et sp. nov. a new lithostrotian (Dinosauria, Sauropoda) from the Upper Cretaceous of the Atacama Region, northern Chile*. Cretaceous Research, 124, 104802.

### Credits

Academic development associated with the **Department of Computer Science, Universidad de Santiago de Chile (DIINF–USACH)**.

#### Complementary sources and services

- Paleobiology Database for fossil occurrences and ages.
- Macrostrat for stratigraphic units.
- International Commission on Stratigraphy for the geological time scale.
- Morphological data and trees from the cited studies.

---

## Português

### Início rápido

1. Extraia o ZIP e abra [index.html](index.html) em um navegador moderno. Mantenha as pastas juntas. Os exemplos funcionam sem conexão.
2. Em **Fósseis do Chile**, escolha uma espécie. Para *Stegouros*, *Aristonectes*, *Pygoscelis grandis*, *Spheniscus urbinai* e *S. megaramphus*, escolha uma das duas matrizes. Selecione **Ver caracteres e estados** para consultar a espécie, pesquisar descrições ou mudar de táxon.
3. Clique em **Analisar árvores** e em **Executar análise** na Configuração para explorar as árvores incluídas. Experimente *Arackar* para ver a floresta e a árvore no tempo geológico.
4. Para editar os dados ou repetir a busca, clique em **Abrir matriz**. Confira os caracteres e selecione **Executar** em Busca. Buscas grandes podem levar vários minutos.

Para usar arquivos próprios, abra [Inferência](inferencia.html) ou [Paisagens](pipeline.html). A página inicial inclui um guia rápido e referências.

### Intercâmbio com Mesquite e TNT

Abra uma matriz NEXUS `STANDARD` única, com rótulos e sem intercalação em **Inferência**. Edite e exporte em NEXUS ou TNT. **Matriz e árvores · .nex** reúne os resultados e a matriz. No TNT, abra a matriz `.tnt` antes do `.tre` com índices numéricos. No módulo de paisagens, escolha separadamente o arquivo de árvores e sua matriz. A busca ocorre no PaleoForest. O intercâmbio é feito por arquivos. Guarde o projeto JSON para manter os custos personalizados e o tratamento das lacunas.

### Casos disponíveis nos dois módulos

| Espécie e matriz | Táxons | Caracteres | Árvores analisadas | Táxons com idades originais |
|---|---:|---:|---:|---:|
| *Arackar licanantay* | 88 | 405 | 96 | 88 |
| *Stegouros elengassen* · Riguetti et al. (2022) | 75 | 383 | 100¹ | 71 (PBDB) |
| *Stegouros elengassen* · Frauenfelder et al. (2022) | 66 | 190 | 100¹ | 58 (PBDB) |
| *Gonkoken nanoi* | 77 | 365 | 6 | 77 |
| *Chilesaurus diegosuarezi* | 62 | 412 | 100 | 0 |
| *Burkesuchus mallingrandensis* | 111 | 448 | 100 | 111 |
| *Atacamatitan chilensis* · Rubilar-Rogers e Gutstein (2012) | 34 | 364 | 100¹ | 0 |
| *Orretherium tzen* · Martinelli et al. (2021) | 59 | 321 | 36 | 0 |
| *Aristonectes quiriquinensis* · Sachs et al. (2024) | 130 | 270 | 100¹ | 0 |
| *Aristonectes quiriquinensis* · Otero et al. (2014) | 23 | 90 | 54 | 0 |
| *Notiomastodon platensis* · Mothé et al. (2016) | 8 | 24 | 1 | 0 |
| *Gondwananectes osvaldoi* · Otero et al. (2026) | 130 | 290 | 100¹ | 0 |
| *Wunyelfia maulensis* · Otero y Soto-Acuña (2021) | 88 | 270 | 100¹ | 0 |
| *Myobradypterygius hauthali* (CPAP 2011-0019) · Campos et al. (2024) | 54 | 130 | 100¹ | 0 |
| *Kaikaifilu hervei* · Otero et al. (2017) | 43 | 131 | 60 | 0 |
| *Chilestylops davidsoni* · Bradham et al. (2015) | 6 | 6 | 3 | 0 |
| *Archaeotypotherium tinguiriricaense* · Croft et al. (2003) | 8 | 22 | 4 | 0 |
| *Johnbell hatcheri* · Hitz et al. (2006) | 21 | 43 | 100¹ | 0 |
| *Altitypotherium chucalensis* · Croft et al. (2004) | 18 | 33 | 9 | 0 |
| *Thalassocnus natans* · de Muizon et al. (2003) | 9 | 33 | 2 | 0 |
| *Atacamichthys greeni* · Arratia et al. (2021) | 35 | 130 | 6 | 0 |
| *Caraguatypotherium munozi* · Flynn et al. (2005) | 15 | 32 | 81 | 0 |
| *Mylodon darwinii* · Boscaini et al. (2019) | 40 | 383 | 100¹ | 0 |
| *Smilodon populator* · Christiansen (2013) | 22 | 50 | 100¹ | 0 |
| *Eudyptes calauina* · Chávez Hoffmeister et al. (2014) | 70 | 254 | 100¹ | 0 |
| *Hadrokirus martini* · Dewaele et al. (2017) | 31 | 85 | 100¹ | 0 |
| *Pygoscelis calderensis* · Cole et al. (2022) | 72 | 281 | 100¹ | 0 |

¹ As duas buscas de *Stegouros*, a de *Atacamatitan*, a de *Aristonectes*, a de *Gondwananectes*, a de *Wunyelfia*, a de *Myobradypterygius*, a de *Johnbell*, a de *Mylodon*, a de *Smilodon* e as três desta versão (pinguins e focas) atingiram o limite de armazenamento de 100 topologias. As matrizes de *Stegouros* são ampliações distintas publicadas em 2022; a de *Atacamatitan* é a matriz de Curry Rogers (2005) modificada por Rubilar-Rogers (2008), transcrita do apêndice digitalizado da sua tese de doutorado. Veja [METODOS.md](METODOS.md) para consultar as fontes, as cinco matrizes originais de 2021 e o caso de *Gonkoken*.

Em *Arackar*, o consenso estrito no fim do arquivo de 97 árvores é excluído por padrão. O exemplo integrado conserva os 24 caracteres ordenados do projeto original e a referência de 1322 passos. O `ccode` do TNT de origem difere. Escolha o exemplo integrado para reproduzir a referência.

### Editar, salvar e buscar

- Em **Células**, procure um táxon, vá até o número do caractere ou amplie a tabela. Use as setas e Enter para navegar. Cole um bloco retangular de uma planilha, desfaça ou refaça alterações e clique no nome de um táxon para renomeá-lo ou excluí-lo.
- Use `?` para dados ausentes, `-` para lacunas e `01` para polimorfismo. Em **Caracteres**, ajuste a ativação, os pesos e os custos. A tabela começa em 1. A exportação TNT usa índices a partir de 0.
- **Salvar projeto** baixa um arquivo `.inference.json` com matriz, custos Sankoff, tratamento de lacunas e configurações de busca. Reabra o arquivo em Inferência. Baixe separadamente as árvores, os consensos e o registro CSV. Editar a matriz invalida os resultados anteriores.
- Registre a semente, o número de threads, as réplicas, a fusão, o ratchet e o limite de árvores. Mesmo abaixo desse limite a busca heurística pode deixar soluções ótimas inexploradas.

### Comparar árvores e conferir idades

**Enviar ao módulo 2** transfere a matriz, as configurações e as árvores salvas, sem os consensos. O navegador lê a transferência local uma vez em até dez minutos. As idades disponíveis no exemplo são recuperadas para os táxons correspondentes. Se o armazenamento estiver bloqueado, exporte os arquivos e abra-os em **Dados**.

Em **Floresta**, cada ponto representa uma árvore. Selecione um grupo ou use **Comparar árvores** para examinar duas topologias. A distância RF usa as árvores completas. As projeções PCA e MDS podem distorcer essas distâncias. **Relatório JSON** exporta um registro `.landscape.json` com dados, parâmetros, fontes das idades, métricas e medoides.

A árvore temporal mostra os táxons com intervalos e identifica os ausentes. Grupos e pontuações usam as árvores completas.

Em **Idades**, carregue um CSV, edite os intervalos ou consulte PaleoDB e Macrostrat pela internet. Registros chilenos reconhecidos sem idade recebem um intervalo estimado marcado com ≈. As outras lacunas permanecem vazias até que você escolha **Imputar lacunas com as médias**. A opção usa as médias da primeira e da última ocorrência dos intervalos disponíveis. Confira as estimativas imputadas antes de interpretar a escala temporal.

### Métodos implementados

#### Inferência morfológica

| Componente | Métodos disponíveis |
|---|---|
| Custo por caractere | Fitch, Wagner e Sankoff. |
| Pesos | Iguais, declarados e implícitos. |
| Árvore inicial | Adição aleatória, Neighbor Joining e aleatória. |
| Rearranjo | NNI, SPR e TBR. |
| Intensificação | Ratchet e fusão de árvores. |
| Consenso | Estrito, maioria de 50% e maioria estendida. |
| Análise complementar | Pontuação Mk/Mkv das árvores já encontradas. |

O cálculo Mk/Mkv não realiza uma busca completa de máxima verossimilhança. Ele otimiza um único comprimento global de ramo para ordenar as árvores do platô parcimonioso.

#### Paisagem topológica

| Componente | Métodos disponíveis |
|---|---|
| Distância | Robinson–Foulds normalizada. |
| Agrupamento | PAM, K-Means, FANNY, CLARA, SOM, DBSCAN e MST-kNN. |
| Avaliação | Dunn, Connectivity e Silhouette. |
| Seleção | Hipervolume com quatro objetivos: minimizar `k`, maximizar Dunn, minimizar Connectivity e maximizar Silhouette. |
| Representação | PCA ou MDS clássico. |
| Árvore representativa | Medoide global e medoides por cluster. |
| Escala temporal | `basic`, `equal`, `aba`, `zlba` e `mbl`. |

DBSCAN e MST-kNN determinam internamente o número de grupos. Os demais métodos são avaliados no intervalo de `k` definido pelo usuário.

### Formatos de entrada e saída

#### Entradas

| Formato | Uso |
|---|---|
| `.nex`, `.nexus` | Matriz morfológica NEXUS do Mesquite. |
| `.tnt` | Matriz de caracteres, `xread`, `ccode`, pesos e ativação. |
| `.tre`, `.tree` | Conjunto de árvores em sintaxe compatível com TNT/Newick. |
| `.nwk`, `.newick` | Árvores em formato Newick. |
| `.csv` | Intervalos fósseis e metadados temporais. |

O arquivo de idades incluído usa `;` como separador e contém, entre outras, as colunas `TIPS`, `FIRST` e `LAST`.

#### Saídas

| Formato | Conteúdo |
|---|---|
| `.tnt` | Matriz editada e configuração `ccode`. |
| `.tre`, `.nwk`, `.nex` | Árvores salvas e consensos. |
| `.csv` | Idades, métricas, resultados de agrupamento ou escores Mk/Mkv. |
| `.svg`, `.png` | Floresta filogenética, árvores e outras visualizações. |

### Uso local e manutenção

O aplicativo roda no navegador. Em caso de restrições a arquivos locais, execute `python3 -m http.server 8000` na pasta do projeto e abra [localhost](http://localhost:8000/). Para GitHub Pages mantenha a estrutura das pastas e o `index.html` na raiz.

O catálogo está em `js/cases.js` e os arquivos de origem em `examples/`. O caso de *Arackar* fica separado em `data/arackar/`. Execute `node tools/build.cjs` para regenerar `data/cases.js` e `js/local-worker.js` após alterações nos dados ou no motor. Acrescente `--solo-verificar` ao fim do comando de cálculo para conferir os arquivos sem repetir a busca. Com Node.js 18 ou superior, os comandos abaixo repetem as buscas documentadas e comparam as pontuações e topologias com os arquivos salvos.

```bash
node tests/mesquite.cjs
node tools/calcular.cjs gonkoken
node tools/calcular.cjs stegouros
node tools/calcular.cjs stegouros-f
```

### Citação sugerida

#### Publicação do método

> Concha-Toro, C., Riquelme-Zamora, C., Aranciaga-Rolando, M., & Villalobos-Cid, M. (2026). *Exploring topological landscapes in morphological phylogenetics using clustering and medoid selection: case studies from Chilean fossil taxa*. Organisms Diversity & Evolution. https://doi.org/10.1007/s13127-026-00702-8

#### Plataforma original

> Acosta Méndez, C. A. (2024). *Desarrollo de aplicación web para el análisis filogenético de datos paleontológicos*. Tese para obtenção do título de Engenheiro Civil em Informática. Sob orientação de Manuel Villalobos Cid. Departamento de Engenharia Informática, Universidad de Santiago de Chile.

#### Pipeline de medoides

> Concha, C. (2023). *Tratamiento de politomías en análisis filogenéticos morfológicos mediante algoritmos de agrupamiento: estudio de Burkesuchus mallingrandensis y Arackar licanantay*. Universidad de Santiago de Chile.

#### Dados do exemplo

> Rubilar-Rogers, D., Vargas, A. O., González Riga, B., Soto-Acuña, S., Alarcón-Muñoz, J., Iriarte-Díaz, J., Arévalo, C., & Gutstein, C. S. (2021). *Arackar licanantay gen. et sp. nov. a new lithostrotian (Dinosauria, Sauropoda) from the Upper Cretaceous of the Atacama Region, northern Chile*. Cretaceous Research, 124, 104802.

### Créditos

Desenvolvimento acadêmico associado ao **Departamento de Engenharia Informática da Universidad de Santiago de Chile (DIINF–USACH)**.

#### Fontes e serviços complementares

- Paleobiology Database para ocorrências e idades fósseis.
- Macrostrat para unidades estratigráficas.
- International Commission on Stratigraphy para a escala do tempo geológico.
- Dados morfológicos e árvores dos estudos citados.
