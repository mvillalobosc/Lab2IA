# Pelagornis chilensis en la matriz de Field y colaboradores (2020)

Este pelagornítido aparece con su propio nombre en la **fila 38** de la [matriz X26512](https://doi.org/10.7934/X26512) del [proyecto P3665 de MorphoBank](https://doi.org/10.7934/P3665). [Field y colaboradores (2020)](https://doi.org/10.1038/s41586-020-2096-0) incorporaron a *Pelagornis chilensis* y *Protodontopteryx ruthae* como dos especies distintas al estudiar las relaciones de *Asteriornis maastrichtensis*. La fila de la especie chilena tiene **161 caracteres con estado**, 129 desconocidos y siete inaplicables.

[Mayr y Rubilar-Rogers (2010)](https://doi.org/10.1080/02724634.2010.501465) describieron el esqueleto parcial MNHN SGO.PV 1061 de El Morro, unos 10 km al sur de Bahía Inglesa, Atacama. Asignaron la secuencia marina local al Tortoniano–Mesiniano. La estimación de 6,8 ± 1,3 millones de años corresponde al techo de esa secuencia. La edad del ejemplar tiene mayor incertidumbre. El bloque de MrBayes en MorphoBank usa 4,8 millones de años para esta punta, valor que coincide con el límite más joven del intervalo atribuido entonces a toda la formación. El análisis de parsimonia de esta carpeta prescinde de las calibraciones temporales.

## Matriz y caracteres

- `matrix.tnt` conserva la exportación de MorphoBank. Los 39 terminales y 297 caracteres suman 11.583 celdas. Se mantienen los pesos iguales, 64 caracteres ordenados y 233 sin ordenar.
- `matrix.nex` conserva la distinción entre 11 polimorfismos y una celda ambigua de *Anhima cornuta*. Se usaron guiones bajos para igualar los identificadores de TNT, se normalizaron espacios en las etiquetas y se omitieron las instrucciones externas de Mesquite y MrBayes. Los dos lectores de PaleoForest coinciden en los terminales, los conjuntos de estados de cada celda, los pesos y el orden de caracteres.
- `characters.txt` reúne las 297 definiciones en el inglés original, con los estados y la numeración de la interfaz desde 1. Cada estado observado en la matriz se cotejó con el rótulo correspondiente.

## Árbol de ejemplo

PaleoForest realizó una búsqueda de máxima parsimonia por TBR, sin restricciones moleculares, con 50 réplicas, semilla 1 y capacidad para 100 árboles. Recuperó **una topología de 1.492 pasos** sin alcanzar ese límite. Con semilla 2 se obtuvo el mismo número de árboles y la misma longitud. Los archivos `trees.nwk` y `trees.tre` contienen el mismo árbol con *Ichthyornis dispar* como grupo externo. En él, *Pelagornis chilensis* se agrupa con *Protodontopteryx ruthae*. Se verificaron la identidad de la topología y el puntaje al reimportar ambos formatos. La configuración y el registro están en `info.json`.

El árbol se calculó localmente con la configuración de caracteres de la exportación TNT. El motor admite cualquiera de los estados posibles de una celda múltiple y conserva las resoluciones binarias. El estudio original también ensayó restricciones derivadas de filogenias moleculares e inferencia bayesiana. Para comparar los resultados, se pueden consultar los [archivos de análisis depositados por los autores](https://doi.org/10.5281/zenodo.3610226).

### Por qué algunas fuentes indican 1.488 pasos

La [tesis de Albert Chen (2022)](https://purehost.bath.ac.uk/ws/portalfiles/portal/242214548/AC_The_Early_Evolution_of_Crown_Birds_220704_Redacted.pdf#page=94) informa 1.488 pasos para la búsqueda sin restricciones. En los archivos originales, tanto `ccode` de TNT como `TYPESET` de NEXUS ordenan 64 caracteres. La lista `ctype ordered` de los comandos para MrBayes contiene 58 y deja fuera los caracteres 96, 97, 241, 242, 270 y 271. Al volver a puntuar el mismo árbol local con esos seis caracteres sin ordenar, se obtienen 1.488 pasos. Esta comprobación ilustra cómo influye la configuración en el puntaje. Se mantiene en la aplicación la codificación de 64 caracteres ordenados de la matriz depositada.
