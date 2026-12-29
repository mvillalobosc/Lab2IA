# PaleoForest 2.6.0

**28 de diciembre de 2026** · [Portada](index.html) · [Guía de uso](README.md) · [Matrices](examples/README.md) · [Edades de referencia](EDADES_CHILE.md) · [Auditoría](AUDITORIA_260.md) · [Fuentes de 2.5.0](FUENTES_250.md)

[Español](#ver-los-árboles-desde-cada-ficha) · [English](#english) · [Português](#português)

## Ver los árboles desde cada ficha

Las **71 fichas** abren una matriz y al menos un árbol. Elige **Ver árboles** para ver dónde aparece el taxón resaltado antes de iniciar los cálculos. Pulsa **Ver caracteres y estados** para revisar su fila o **Analizar árboles** para comparar las topologías en Paisajes.

### Siete fichas nuevas y una segunda matriz para Caragua

El catálogo incluye **71 fichas, 83 combinaciones de fila y matriz, 34 matrices, 7.043 columnas rotuladas y 2.407 árboles de análisis**. En la portada, **Registro fósil** reúne 64 fichas y **Arqueozoología** permite consultar seis aves y un lobo marino de especies actuales. La [auditoría](AUDITORIA_260.md) detalla las comprobaciones y los límites de las asignaciones taxonómicas.

| Taxón | Región del registro | Datos de la fila | Matriz y alcance |
|---|---|---:|---|
| *Domeykodactylus ceciliae* | Antofagasta | 30 de 220 | [Longrich et al. (2018)](https://doi.org/10.1371/journal.pbio.2001663). Los 50 árboles exploratorios de 907 pasos proceden del bloque discreto. El [suplemento original](examples/Domeykodactylus_ceciliae/S1-original.txt) conserva las 51 columnas continuas. |
| *Megatherium medinae* | Tarapacá | 25 de 34 | [Brandoni (2006)](examples/Megatherium_medinae/FUENTE.md). Se guardaron 300 árboles de 55 pasos sin colapsar. La tesis comunica 39 árboles de la misma longitud con colapso de ramas. |
| *Nematherium* | Biobío | 302 de 383 | [Boscaini et al. (2019)](https://doi.org/10.1111/zsc.12376). La fila corresponde al género. El registro de referencia es la mandíbula de Laguna del Laja. |
| *Catonyx* | Tarapacá | 367 de 383 | Boscaini et al. (2019). El registro del Tamarugal se compara a nivel de género. Parte de la bibliografía usa *Scelidodon*. |
| *Otaria flavescens* | Magallanes | 85 de 85 | Dewaele et al. (2017). El [fémur de Punta Santa Ana 1](https://doi.org/10.4067/S0718-22442010000100011) corresponde al registro arqueozoológico de una especie actual. |
| *Eohyrax* | O’Higgins | 18 de 22 | Croft et al. (2003). Identificación genérica en Tapado. |
| *Notostylops* | O’Higgins | 6 de 6 | Bradham et al. (2015). Identificación genérica en Tapado. |

En *Caraguatypotherium munozi*, **Matriz y ejemplar** permite comparar la fila `Caragua_New_Taxon` de Croft et al. (2004), con datos para 32 de 33 caracteres, y la de Flynn et al. (2005), con 31 de 32.

La [revisión de edades](PBDB_260.tsv) conserva 77 de 88 filas de *Arackar* y 87 de 111 de *Burkesuchus* con intervalos de PBDB. Las 35 restantes carecen de coincidencia única verificada. La [tabla de cobertura](COBERTURA_260.tsv) muestra la fuente y el alcance temporal de cada selección. El [listado de estados](ESTADOS_260.tsv) identifica los códigos que siguen sin definición.

La corrección del cálculo de parsimonia en politomías cambia a 2.853 pasos el puntaje local del árbol de referencia `MorphWWilaru`. Su topología se conserva. Los tres árboles de análisis del mismo estudio siguen teniendo 2.850 pasos. Para contrastar los puntajes con una implementación independiente de Sankoff, ejecuta `node tests/numeric-audit.cjs --completa`.

### Incorporaciones de la versión 2.5.0

La versión 2.5.0 incorporó **19 fichas**. Dieciocho enlazan con filas de matrices anteriores. Para *Pelagornis chilensis* se incorporaron dos matrices nuevas. Las 32 matrices de esa versión sumaban 6.789 columnas rotuladas y 2.057 árboles de análisis. Cada conjunto se cuenta una sola vez. Las [fuentes de esa versión](FUENTES_250.md) documentan los hallazgos y el material que representa cada fila.

| Grupo | Nuevas fichas | Identificación y procedencia |
|---|---|---|
| Mamíferos | *Pseudoglyptodon*, *Antepithecus* cf. *brachystephanus*, *Pseudhyrax*, *Protarchaeohyrax*, *Protypotherium*, *Interatherium*, *Hapalops*, *Hegetotherium* y *Piscophoca pacifica* | En *Antepithecus* se selecciona el ejemplar juvenil `SGOPV_3604`. La identificación específica de la foca de Bahía Inglesa es incierta. La matriz incluye la especie descrita en Perú. |
| Ave fósil | *Pelagornis chilensis* | La ficha de Atacama presenta dos matrices, cuatro árboles para análisis y un árbol de referencia. |
| Ave fósil | *Spheniscus muizoni* | La atribución de los huesos de bahía Salado a este pingüino extinto es preliminar. |
| Aves con registro arqueozoológico | *Spheniscus magellanicus*, *Aptenodytes patagonicus*, *Spheniscus humboldti*, *Pygoscelis papua*, *Procellaria cinerea* y *Diomedea exulans* | Las seis especies viven en la actualidad. Las edades corresponden a los registros del Holoceno en sitios arqueológicos de Chile. |
| Reptiles marinos | *Muraenosaurus* y *Temnodontosaurus* | Las filas representan los géneros documentados en Cerritos Bayos y Mantos Blancos, respectivamente. |

En la versión 2.5.0, **Registro fósil** reunía 58 fichas y **Arqueozoología** reunía seis. Los dos filtros daban acceso a árboles y matrices.

### Pelagornis chilensis

En **Matriz y ejemplar**, elige un estudio. Pulsa **Ver árboles** para localizar a *Pelagornis* en los árboles de ese estudio. Una edad estimada para el registro de Atacama permite situar a esta ave en la vista temporal. Ninguna de las dos matrices incorpora edades de origen.

| Estudio | Matriz | Caracteres ordenados | Datos en la fila | Árboles de análisis |
|---|---|---:|---:|---|
| [Field et al. (2020)](https://doi.org/10.1038/s41586-020-2096-0) | 39 × 297 | 64 | 161 de 297 | Búsqueda TBR local de 50 réplicas con semilla 1. El árbol obtuvo 1.492 pasos. |
| [Musser y Clarke (2024)](https://doi.org/10.1371/journal.pone.0278737) | 41 × 719 | 3 | 269 de 719 | Búsqueda TBR local sin restricciones de 10 réplicas con semilla 1. Los tres árboles de 2.850 pasos coinciden en cantidad y longitud con el registro de PAUP sin restricciones. |

En la opción de Musser y Clarke, **Ver árbol depositado** muestra `MorphWWilaru` de [MorphoBank P4001](https://doi.org/10.7934/P4001). Este árbol de referencia obtiene 2.853 pasos en PaleoForest y queda fuera del análisis. Los 2.928 pasos corresponden a otra búsqueda de PAUP con la restricción `BayesTree+ NO Wilaru`.

En la segunda matriz, cuatro caracteres están excluidos. De las 715 columnas activas, 268 tienen datos para *Pelagornis*. La columna 424 tiene rótulo y la fila de esta ave conserva el código 3. Falta una definición verificada de ese estado.

### Cómo se cuentan las 83 combinaciones de la versión 2.6.0

Hay 60 fichas con una opción, diez con dos y una con tres. Las diez de dos opciones son *Caraguatypotherium munozi*, *Stegouros elengassen*, *Pelagornis chilensis* y siete pingüinos. En *Aristonectes quiriquinensis* puedes elegir la matriz de Sachs et al. (2024) o una de dos filas de Otero et al. (2014). En esta última, el adulto presenta datos en 58 de 90 columnas y el juvenil `SGO_PV_260` en 38 de 90. Ambos figuran en los mismos 54 árboles. La ficha cuenta una sola vez en el catálogo.

En la matriz, pulsa el nombre de un taxón para leer su ficha o el resumen de su fila. Usa el lápiz para editarlo. Las etiquetas vinculadas de los árboles permiten volver a consultar la ficha.

## Historial de versiones y cambios

Abre **Historial** en la barra superior de la portada, Inferencia o Paisajes. Despliega una versión para consultar sus cambios y abrir sus fichas. Desde un módulo, los enlaces a otra matriz o a un análisis abren una pestaña nueva para conservar el trabajo en curso.

## Matrices y taxones de la versión 2.4.0

Busca **Algarrobo** para localizar el pez *Belonostomus*. El filtro **Plantas** reúne los dos helechos. **Artrópodos** muestra dos cangrejos y un escarabajo.

La última columna cuenta las celdas con un estado conocido en la fila indicada. La localidad y la edad corresponden al registro chileno, que puede proceder de material distinto del que se usó para codificar esa fila.

| Ficha y registro | Localidad | Fila y procedencia de la matriz | Caracteres con estado |
|---|---|---|---:|
| [*Goeppertella taverai*](https://doi.org/10.4067/S0716-02082000000100005) | Punta del Viento, Coquimbo | [`Goeppertella_taverai` · Choo y Escapa (2018)](examples/Goeppertella_taverai/FUENTE.md) | 11 de 51 |
| [*Dictyophyllum fuenzalidai*](https://doi.org/10.4067/S0716-02082000000100005) | Quebrada El Carbón, Atacama | [`Dictyophyllum_fuensalidai` · Choo y Escapa (2018)](examples/Goeppertella_taverai/FUENTE.md) | 8 de 51 |
| [*Lyreidus lebuensis*](https://doi.org/10.1590/2358-2936e2017025) | Lebu, Biobío | [`Lyreidus` · Karasawa et al. (2014)](examples/Lyreidus/FUENTE.md) | 72 de 72 |
| [*Raninoides araucana*](https://doi.org/10.1590/2358-2936e2017025) | Lebu, Biobío | [`Raninoides` · Karasawa et al. (2014)](examples/Lyreidus/FUENTE.md) | 71 de 72 |
| [*Homocopris torulosus*](https://fr.pensoft.net/article_preview.php?id=168711) | Pilauco, Osorno, Los Lagos | [`Homocopris_torulosus` · Tarasov y Génier (2015)](examples/Homocopris_torulosus/FUENTE.md) | 205 de 205 |
| [*Belonostomus*](https://www.andeangeology.cl/index.php/revista1/article/view/424/html) | Algarrobo, Valparaíso | [`Belonostomus` · Arratia et al. (2021)](examples/Atacamichthys_greeni/FUENTE.txt) | 112 de 130 |

Los dos helechos son del Triásico tardío. La ficha de *Dictyophyllum* conserva la grafía de Herbst (2000) y la fila conserva la variante de la matriz. En la tabla original de MorphoBank hay tres codificaciones de cada una de cuatro especies de *Goeppertella*. La matriz de trabajo conserva las cuatro filas sin sufijo y deja fuera las ocho variantes numéricas. Se incluye el [original de 80 filas](examples/Goeppertella_taverai/MorphoBank_P1192.tnt) para comparar los tratamientos.

Las fichas de los cangrejos y del pez se abren por **género**. Sus matrices carecen de filas exclusivas para los ejemplares chilenos. El Eoceno sitúa los hallazgos de Lebu y el Maastrichtiano sitúa el pez de Algarrobo. Estos intervalos describen los registros locales. En *Homocopris*, los 205 estados proceden de ejemplares modernos de una especie que aún vive en Chile. El estrato PB-7 de Pilauco tiene entre 15.754 y 14.697 años calibrados antes del presente.

Las [ilustraciones](assets/README.md) son reconstrucciones artísticas generadas con IA. No comparten escala y el color, los tejidos blandos y las partes que faltan en los fósiles son interpretativos.

## Las 13 incorporaciones de la versión 2.3.0

| Ficha | Región | Matriz | Caracteres con estado |
|---|---|---|---:|
| *Domeykos profetaensis* | Antofagasta | Arratia et al. (2021) | 95 de 130 |
| *Eudyptes calauina* | Valparaíso | Chávez Hoffmeister et al. (2014) | 55 de 254 |
| *Glossotherium robustum* | La Araucanía | Boscaini et al. (2019) | 358 de 383 |
| *Hadrokirus martini* | Atacama | Dewaele et al. (2017) | 46 de 85 |
| *Metriorhynchus casamiquelai* | Antofagasta | Novas et al. (2021) | 125 de 448 |
| *Protoclupea* | Antofagasta | Arratia et al. (2021) | 95 de 130 |
| *Pygoscelis calderensis* | Atacama | Cole et al. (2022) | 8 de 281 |
| *Pygoscelis grandis* | Atacama | Chávez Hoffmeister et al. (2014) / Cole et al. (2022) | 33 de 254 / 35 de 281 |
| *Spheniscus chilensis* | Antofagasta | Cole et al. (2022) | 69 de 281 |
| *Spheniscus megaramphus* | Atacama | Chávez Hoffmeister et al. (2014) / Cole et al. (2022) | 133 de 254 / 55 de 281 |
| *Spheniscus urbinai* | Atacama | Chávez Hoffmeister et al. (2014) / Cole et al. (2022) | 149 de 254 / 126 de 281 |
| *Thalassocnus carolomartini* | Coquimbo | de Muizon et al. (2003) | 33 de 33 |
| *Varasichthys ariasi* | Antofagasta | Arratia et al. (2021) | 118 de 130 |

El [registro chileno](EDADES_CHILE.md) determina la región y el intervalo de referencia. La matriz puede representar al taxón mediante ejemplares de otras localidades. La identificación del material de *T. carolomartini* de Coquimbo es tentativa. Los tres peces nuevos se codificaron a nivel de género. La ficha de *Protoclupea* conserva ese nivel. La matriz de Novas y colaboradores denomina `M._casamequelai` a la fila de *Metriorhynchus casamiquelai*.

Para los tres pingüinos de esta tabla con dos estudios, usa **Matriz y ejemplar** en la ficha. Cada selección mantiene los caracteres, taxones y topologías del estudio correspondiente. Las dos matrices se analizan por separado. La posición de *P. calderensis* es especialmente incierta por su escasa cobertura. Los intervalos estimados sirven para visualizar los fósiles en el tiempo y se pueden editar.

## Caracteres de las 71 fichas

Cada ficha distingue entre las columnas descritas en el estudio y aquellas con un estado registrado para el taxón. En *Arackar licanantay* hay 405 columnas descritas y 83 con datos para la especie. El primer estado registrado es el 1 del carácter 156, que corresponde a la presencia de pleurocelos en los centros de las vértebras dorsales.

En **Inferencia** y **Paisajes**, el filtro **Con dato** omite las celdas `?` y `-` solo en la vista de caracteres. Con **Todos** se puede consultar la matriz completa. Cambiar de filtro conserva la numeración, la activación y los pesos. El botón **Lista completa · TXT** de Inferencia descarga todas las descripciones con el estado del taxón elegido, incluso cuando hay un filtro activo.

La importación manual de una matriz reconoce las definiciones incorporadas si los taxones, su orden y todas las celdas coinciden con un ejemplo. El lector respeta las descripciones que aporta el archivo. Las configuraciones de búsqueda se comparan por separado.

## Ver caracteres y estados

Elige una ficha en la portada y pulsa **Ver caracteres y estados**. Debajo de cada descripción aparece el código de la especie seleccionada y su significado cuando se conoce. En **Estado en** puedes comparar cualquier otro taxón de la matriz. Busca por texto o usa **Ir al carácter** para consultar una columna concreta.

Las 34 matrices incluyen rótulos para sus 7.043 columnas, contadas por matriz. Algunas listas proceden de estudios anteriores que los autores adaptaron. Los enlaces de la tabla llevan a las fuentes y notas de cada lista. *Arackar* conserva el bloque de nombres en su TNT original. Las descripciones están en español o inglés, según la fuente.

El signo `?` representa un dato desconocido y `-` en una celda indica que el carácter no se aplica. Si hay un código pero falta una definición inequívoca, el lector conserva el código y lo señala. Editar el texto deja intactas las puntuaciones de la matriz. Puedes guardar las descripciones en el proyecto JSON o exportarlas a TNT y NEXUS.

| Taxón | Matriz y definiciones | Columnas rotuladas |
|---|---|---:|
| *Altitypotherium chucalensis* | [Croft et al. (2004)](examples/Altitypotherium_chucalensis/characters.txt) | 33 |
| *Arackar licanantay* | [Rubilar-Rogers et al. (2021)](examples/Arackar_licanantay/characters.txt) | 405 |
| *Archaeotypotherium tinguiriricaense* | [Croft et al. (2003)](examples/Archaeotypotherium_tinguiriricaense/characters.txt) | 22 |
| *Aristonectes quiriquinensis* | [Otero et al. (2014)](examples/Aristonectes_Otero/characters.txt) | 90 |
| *Aristonectes quiriquinensis* | [Sachs et al. (2024)](examples/Aristonectes_quiriquinensis/characters.txt) | 270 |
| *Atacamatitan chilensis* | [Rubilar-Rogers y Gutstein (2012)](examples/Atacamatitan_chilensis/characters.txt) | 364 |
| *Atacamichthys greeni* | [Arratia et al. (2021)](examples/Atacamichthys_greeni/characters.txt) | 130 |
| *Burkesuchus mallingrandensis* | [Novas et al. (2021)](examples/Burkesuchus_mallingrandensis/characters.txt) | 448 |
| *Caraguatypotherium munozi* | [Flynn et al. (2005)](examples/Caraguatypotherium_munozi/characters.txt) | 32 |
| *Chilesaurus diegosuarezi* | [Novas et al. (2015)](examples/Chilesaurus_diegosuarezi/characters.txt) | 412 |
| *Chilestylops davidsoni* | [Bradham et al. (2015)](examples/Chilestylops_davidsoni/characters.txt) | 6 |
| *Eudyptes calauina* | [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/characters.txt) | 254 |
| *Hadrokirus martini* | [Dewaele et al. (2017)](examples/Hadrokirus_martini/characters.txt) | 85 |
| *Pygoscelis calderensis* | [Cole et al. (2022)](examples/Pygoscelis_calderensis/characters.txt) | 281 |
| *Gondwananectes osvaldoi* | [Otero et al. (2026)](examples/Gondwananectes_osvaldoi/characters.txt) | 290 |
| *Gonkoken nanoi* | [Alarcón-Muñoz et al. (2023)](examples/Gonkoken_nanoi/characters.txt) | 365 |
| *Johnbell hatcheri* | [Hitz et al. (2006)](examples/Johnbell_hatcheri/characters.txt) | 43 |
| *Kaikaifilu hervei* | [Otero et al. (2017)](examples/Kaikaifilu_hervei/characters.txt) | 131 |
| *Mylodon darwinii* | [Boscaini et al. (2019)](examples/Mylodon_darwinii/characters.txt) | 383 |
| *Myobradypterygius hauthali* | [Campos et al. (2024)](examples/Myobradypterygius_CPAP_2011_0019/characters.txt) | 130 |
| *Notiomastodon platensis* | [Mothé et al. (2016)](examples/Notiomastodon_platensis/characters.txt) | 24 |
| *Orretherium tzen* | [Martinelli et al. (2021)](examples/Orretherium_tzen/characters.txt) | 321 |
| *Smilodon populator* | [Christiansen (2013)](examples/Smilodon_populator/characters.txt) | 50 |
| *Stegouros elengassen* | [Frauenfelder et al. (2022)](examples/Stegouros_Frauenfelder/characters.txt) | 190 |
| *Stegouros elengassen* | [Riguetti et al. (2022)](examples/Stegouros_elengassen/characters.txt) | 383 |
| *Thalassocnus natans* | [de Muizon et al. (2003)](examples/Thalassocnus_natans/characters.txt) | 33 |
| *Wunyelfia maulensis* | [Otero y Soto-Acuña (2021)](examples/Wunyelfia_maulensis/characters.txt) | 270 |
| *Goeppertella taverai* | [Choo y Escapa (2018)](examples/Goeppertella_taverai/characters.txt) | 51 |
| *Lyreidus* | [Karasawa et al. (2014)](examples/Lyreidus/characters.txt) | 72 |
| *Homocopris torulosus* | [Tarasov y Génier (2015)](examples/Homocopris_torulosus/characters.txt) | 205 |
| *Pelagornis chilensis* | [Field et al. (2020)](examples/Pelagornis_chilensis/characters.txt) | 297 |
| *Pelagornis chilensis* | [Musser y Clarke (2024)](examples/Pelagornis_Musser/characters.txt) | 719 |
| *Megatherium medinae* | [Brandoni (2006)](examples/Megatherium_medinae/characters.txt) | 34 |
| *Domeykodactylus ceciliae* | [Longrich et al. (2018), caracteres discretos](examples/Domeykodactylus_ceciliae/characters.txt) | 220 |

## Datos y búsquedas de once casos

| Taxón | Matriz | Árboles locales | Pasos | Procedencia y diferencias con la publicación |
|---|---|---:|---:|---|
| Thalassocnus natans | 9 × 33 | 2 | 45 | [de Muizon et al. 2003](examples/Thalassocnus_natans/FUENTE.md) |
| Atacamichthys greeni | 35 × 130 | 6 | 354 | [Arratia et al. 2021](examples/Atacamichthys_greeni/FUENTE.txt) |
| Caraguatypotherium munozi | 15 × 32 | 81 | 80 | [Flynn et al. 2005](examples/Caraguatypotherium_munozi/FUENTE.md) |
| Mylodon darwinii | 40 × 383 | 100 | 1147 | [Boscaini et al. 2019](examples/Mylodon_darwinii/FUENTE.md) |
| Smilodon populator | 22 × 50 | 100 | 117 | [Christiansen 2013](examples/Smilodon_populator/FUENTE.md) |
| Eudyptes calauina | 70 × 254 | 100 | 739 | [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/FUENTE.md) |
| Hadrokirus martini | 31 × 85 | 100 | 254 | [Dewaele et al. (2017)](examples/Hadrokirus_martini/FUENTE.md) |
| Pygoscelis calderensis | 72 × 281 | 100 | 581 | [Cole et al. (2022)](examples/Pygoscelis_calderensis/FUENTE.md) |
| Goeppertella taverai | 72 × 51 | 100 | 162 | [Choo y Escapa (2018)](examples/Goeppertella_taverai/FUENTE.md) |
| Lyreidus | 56 × 72 | 45 | 171 | [Karasawa et al. (2014)](examples/Lyreidus/FUENTE.md) |
| Homocopris torulosus | 110 × 205 | 50 | 561 | [Tarasov y Génier (2015)](examples/Homocopris_torulosus/FUENTE.md) |

Los tres cálculos de la versión 2.4.0 son exploratorios. En los helechos se analizaron solo datos morfológicos y se alcanzó el límite de 100 topologías. Para los cangrejos, el tratamiento de los polimorfismos y de las ramas de longitud cero difiere del estudio, que informó dos árboles de 180 pasos. Para *Homocopris*, la búsqueda local llegó al límite de 50 topologías y quedó por encima del mínimo publicado de 529 pasos.

Las tres búsquedas incorporadas en la versión 2.3.0 llegaron al límite de 100 topologías. Para la matriz de Chávez Hoffmeister y colaboradores, el cálculo local obtiene 739 pasos al tratar los polimorfismos como conjuntos de estados permitidos. El trabajo original informa 802 pasos. En las notas de cada matriz se detallan las adaptaciones y los estados ambiguos.

Las notas de cada conjunto explican las diferencias entre los resultados locales y los publicados. Cada carpeta incluye los datos TNT, árboles, configuración y notas de transcripción. Se conservan todos los caracteres ordenados durante la optimización porque pueden cambiar de costo según la topología.

## Cuatro fichas compartidas desde la versión 2.2

Ignigena minisculus y Santiagorothia chiliensis usan la matriz de Hitz et al. (2006) de Johnbell. Altitypotherium paucidens y Eotypotherium chico usan la de Croft et al. (2004) de Altitypotherium chucalensis. Cada ficha abre el conjunto completo de su estudio.

## Edades de respaldo

Los taxones reconocidos que carecen de una edad reciben un intervalo de referencia. La vista temporal marca las estimaciones con ≈ y permite consultar su fuente. Puedes reemplazarlas por registros de PaleoDB, importar un CSV o editarlas. Consulta las [fuentes y limitaciones](EDADES_CHILE.md).

## English

Version 2.6.0 includes **71 profiles with both matrices and trees**. Select **View trees** on any profile to see the highlighted taxon before running an analysis. **View characters and states** opens the corresponding row. Clicking a taxon name in the matrix opens its profile or row summary. The pencil opens the editor.

Seven profiles join the catalogue. *Domeykodactylus ceciliae* has 30 scores across 220 discrete characters. The 50 exploratory trees of 907 steps exclude the 51 continuous characters preserved in the original supplement. *Megatherium medinae* has 25 scores across 34 characters. The search retained 300 uncollapsed trees of 55 steps. Brandoni’s thesis reports 39 trees of the same length with branch collapse.

The [PBDB review](PBDB_260.tsv) found intervals for 77 of 88 *Arackar* rows and 87 of 111 *Burkesuchus* rows. The other 35 lack a unique verified match. See [profile coverage](COBERTURA_260.tsv) and [undefined state codes](ESTADOS_260.tsv).

The other additions are *Nematherium*, *Catonyx*, *Eohyrax*, *Notostylops* and *Otaria flavescens*. **Fossil record** returns 64 profiles. **Zooarchaeology** covers six living bird species and the South American sea lion. *Caraguatypotherium munozi* now has a second study available under **Matrix and specimen**. See the [audit](AUDITORIA_260.md) and [sources for version 2.5.0](FUENTES_250.md).

The *Pelagornis chilensis* profile from Atacama has four trees for analysis. Local TBR searches recovered one tree of 1,492 steps using Field et al. (2020) and three of 2,850 steps using Musser and Clarke (2024). The second search used 10 replicates, seed 1 and no constraints. Its tree count and length match the unconstrained PAUP log. The latter matrix has 719 labelled characters, 715 active. State 3 of character 424 has no verified definition.

**View deposited tree** shows `MorphWWilaru` from MorphoBank P4001 for reference only. The corrected handling of polytomies gives a local score of 2,853 steps. A separate PAUP search using the `BayesTree+ NO Wilaru` constraint produced the 2,928-step result.

The 34 matrices contain 7,043 labelled columns and 2,407 trees for analysis, counting each dataset once. There are 83 combinations of row and matrix. Ten profiles offer two matrices. *Aristonectes quiriquinensis* has three options, including the juvenile `SGO_PV_260` from Quiriquina Island. In Otero et al. (2014), the adult and juvenile share 54 trees but have scores for 58 and 38 of the 90 characters, respectively.

## Português

A versão 2.6.0 reúne **71 fichas com matrizes e árvores**. Clique em **Ver árvores** em qualquer ficha para localizar o táxon destacado antes de executar uma análise. **Ver caracteres e estados** abre a linha correspondente. Na matriz, o nome do táxon abre a ficha ou o resumo da linha. O lápis abre o editor.

Sete fichas foram acrescentadas ao catálogo. *Domeykodactylus ceciliae* tem dados para 30 dos 220 caracteres discretos. As 50 árvores exploratórias de 907 passos excluem os 51 caracteres contínuos preservados no suplemento original. *Megatherium medinae* tem dados para 25 de 34 caracteres. A busca reteve 300 árvores de 55 passos sem colapso de ramos. A tese de Brandoni relata 39 árvores com o mesmo comprimento após o colapso.

A [revisão da PBDB](PBDB_260.tsv) identificou intervalos para 77 de 88 linhas de *Arackar* e 87 de 111 de *Burkesuchus*. As outras 35 não têm correspondência única verificada. Veja a [cobertura por ficha](COBERTURA_260.tsv) e os [códigos sem definição](ESTADOS_260.tsv).

As outras fichas são *Nematherium*, *Catonyx*, *Eohyrax*, *Notostylops* e *Otaria flavescens*. **Registro fóssil** reúne 64 fichas. **Zooarqueologia** inclui seis aves e um leão-marinho de espécies atuais. Em *Caraguatypotherium munozi*, **Matriz e exemplar** permite consultar um segundo estudo. Consulte a [auditoria](AUDITORIA_260.md) e as [fontes da versão 2.5.0](FUENTES_250.md).

A ficha de *Pelagornis chilensis*, do Atacama, tem quatro árvores para análise. As buscas TBR locais resultaram em uma árvore de 1.492 passos com a matriz de Field et al. (2020) e três de 2.850 passos com a de Musser e Clarke (2024). A segunda busca usou 10 réplicas, semente 1 e nenhuma restrição. A quantidade de árvores e o comprimento coincidem com o registro do PAUP sem restrições. A segunda matriz tem 719 caracteres rotulados, dos quais 715 estão ativos. O estado 3 do caractere 424 ainda não tem definição verificada.

**Ver árvore depositada** mostra `MorphWWilaru` do MorphoBank P4001 apenas para consulta. Após a correção do cálculo de politomias, a avaliação local resulta em 2.853 passos. Os 2.928 passos correspondem a outra busca do PAUP com a restrição `BayesTree+ NO Wilaru`.

As 34 matrizes contêm 7.043 colunas rotuladas e 2.407 árvores para análise, contando cada conjunto uma vez. Há 83 combinações de linha e matriz. Dez fichas oferecem duas matrizes. *Aristonectes quiriquinensis* tem três opções, incluindo o juvenil `SGO_PV_260` da ilha Quiriquina. Em Otero et al. (2014), o adulto e o juvenil compartilham 54 árvores e apresentam dados para 58 e 38 dos 90 caracteres, respectivamente.
