# PaleoForest 2.3.0

Descomprime el ZIP y abre [index.html](index.html). Las 39 fichas de la portada incluyen una ilustración propia. Las reconstrucciones, incluidas las de *Mylodon* y *Smilodon*, se generaron con IA y no comparten escala. Los tejidos blandos y los colores son interpretativos.

## Historial de versiones y cambios

Pulsa **Historial** en la barra superior de la portada, Inferencia o Paisajes. Cada versión se puede desplegar de forma independiente. En la versión 2.3.0, **Ver las 13 fichas nuevas** permite abrir cada ficha directamente. Al consultar una ficha desde el historial de un módulo, el análisis o la edición se abren en otra pestaña para conservar tu trabajo actual.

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

Para los tres pingüinos con dos estudios, usa **Matriz publicada** en la ficha. Cada selección mantiene los caracteres, taxones y topologías del estudio correspondiente. Las dos matrices se analizan por separado. La posición de *P. calderensis* es especialmente incierta por su escasa cobertura. Los intervalos estimados sirven para visualizar los fósiles en el tiempo y se pueden editar.

## Descripciones en las 39 fichas

En la portada, la ficha de cada especie describe al animal y distingue entre las columnas descritas en el estudio y aquellas con un estado registrado para el taxón. En *Arackar licanantay* hay 405 columnas descritas y 83 con datos para la especie. El primer estado registrado es el 1 del carácter 156, que corresponde a la presencia de pleurocelos en los centros de las vértebras dorsales.

En **Inferencia** y **Paisajes**, el filtro **Con dato** omite las celdas `?` y `-` solo en la vista de caracteres. Con **Todos** se puede consultar la matriz completa. Cambiar de filtro conserva la numeración, la activación y los pesos. El botón **Lista completa · TXT** de Inferencia descarga todas las descripciones con el estado del taxón elegido, incluso cuando hay un filtro activo.

La importación manual de una matriz reconoce las definiciones incorporadas si los taxones, su orden y todas las celdas coinciden con un ejemplo. El lector respeta las descripciones que aporta el archivo. Las configuraciones de búsqueda se comparan por separado.

## Ver caracteres y estados

Elige una especie en la portada y pulsa **Ver caracteres y estados**. Debajo de cada descripción aparece el código de la especie seleccionada y su significado cuando se conoce. En **Estado en** puedes comparar cualquier otro taxón de la matriz. Busca por texto o usa **Ir al carácter** para consultar una columna concreta.

Las 27 matrices incluyen descripciones para sus 5.445 columnas, contadas por matriz. Algunas listas proceden de estudios anteriores que los autores adaptaron. Los enlaces de la tabla llevan a las fuentes y notas de cada lista. *Arackar* conserva el bloque de nombres en su TNT original. Las descripciones están en español o inglés, según la fuente.

El signo `?` representa un dato desconocido y `-` en una celda indica que el carácter no se aplica. Si hay un código pero falta una definición inequívoca, el lector conserva el código y lo señala. Editar el texto deja intactas las puntuaciones de la matriz. Puedes guardar las descripciones en el proyecto JSON o exportarlas a TNT y NEXUS.

| Especie | Matriz y definiciones | Columnas descritas |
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

## Datos y búsquedas de ocho casos

| Especie | Matriz | Árboles locales | Pasos | Procedencia y diferencias con la publicación |
|---|---|---:|---:|---|
| Thalassocnus natans | 9 × 33 | 2 | 45 | [de Muizon et al. 2003](examples/Thalassocnus_natans/FUENTE.md) |
| Atacamichthys greeni | 35 × 130 | 6 | 354 | [Arratia et al. 2021](examples/Atacamichthys_greeni/FUENTE.txt) |
| Caraguatypotherium munozi | 15 × 32 | 81 | 80 | [Flynn et al. 2005](examples/Caraguatypotherium_munozi/FUENTE.md) |
| Mylodon darwinii | 40 × 383 | 100 | 1147 | [Boscaini et al. 2019](examples/Mylodon_darwinii/FUENTE.md) |
| Smilodon populator | 22 × 50 | 100 | 117 | [Christiansen 2013](examples/Smilodon_populator/FUENTE.md) |
| Eudyptes calauina | 70 × 254 | 100 | 739 | [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/FUENTE.md) |
| Hadrokirus martini | 31 × 85 | 100 | 254 | [Dewaele et al. (2017)](examples/Hadrokirus_martini/FUENTE.md) |
| Pygoscelis calderensis | 72 × 281 | 100 | 581 | [Cole et al. (2022)](examples/Pygoscelis_calderensis/FUENTE.md) |

Las tres búsquedas nuevas llegaron al límite de 100 topologías. Para la matriz de Chávez Hoffmeister y colaboradores, el cálculo local obtiene 739 pasos al tratar los polimorfismos como conjuntos de estados permitidos. El trabajo original informa 802 pasos. En las notas de cada matriz se detallan las adaptaciones y los estados ambiguos.

Las notas de cada conjunto explican las diferencias entre los resultados locales y los publicados. Cada carpeta incluye los datos TNT, árboles, configuración y notas de transcripción. Se conservan todos los caracteres ordenados durante la optimización porque pueden cambiar de costo según la topología.

## Cuatro fichas compartidas desde la versión 2.2

Ignigena minisculus y Santiagorothia chiliensis usan la matriz de Hitz et al. (2006) de Johnbell. Altitypotherium paucidens y Eotypotherium chico usan la de Croft et al. (2004) de Altitypotherium chucalensis. Cada ficha abre el conjunto completo de su estudio.

## Edades de respaldo

Los taxones reconocidos que carecen de una edad reciben un intervalo de referencia. La vista temporal marca las estimaciones con ≈ y permite consultar su fuente. Puedes reemplazarlas por registros de PaleoDB, importar un CSV o editarlas. Consulta las [fuentes y limitaciones](EDADES_CHILE.md).
