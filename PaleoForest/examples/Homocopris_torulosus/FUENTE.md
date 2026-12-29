# Homocopris torulosus

## Registro fósil en Chile

*Homocopris torulosus* es un escarabajo coprófago que aún vive en Chile. [Tello y colaboradores (2017)](https://doi.org/10.1016/j.quaint.2017.05.046) estudiaron la asociación de coleópteros del estrato PB-7 de Pilauco, Osorno, Región de Los Lagos, fechada entre 15.754 y 14.697 años calibrados antes del presente. La [revisión de Tello y colaboradores (2025), tabla A1](https://fr.pensoft.net/article_preview.php?id=168711) vincula expresamente el registro de esta especie con ese trabajo. [Tello y colaboradores (2024), p. 387](https://doi.org/10.11646/palaeoentomology.7.3.8) sitúan los fósiles atribuidos a la especie en un marco regional más amplio, entre 16.400 y 12.800 años antes del presente.

El intervalo local representa el contexto del hallazgo. La matriz compara ejemplares modernos y la codificación de la especie procede de ese estudio anatómico. Las piezas fósiles de Pilauco no permiten observar por sí solas los 205 caracteres. *Gomphocopris ashworthi*, también registrado en Pilauco, es un taxón distinto.

## Matriz de referencia

[Tarasov y Génier (2015), PLOS ONE 10(3), e0116671](https://doi.org/10.1371/journal.pone.0116671). [S1 Matrix, NEXUS de Mesquite](https://doi.org/10.1371/journal.pone.0116671.s009), publicado bajo licencia [CC BY](https://creativecommons.org/licenses/by/4.0/). SHA-256 del archivo descargado antes de adaptarlo a PaleoForest, `7dc1aabc2b0f94a656bc08830a6c71cd7a5653d18f5957b5a6ca1fa9ee47066b`.

La matriz tiene 110 terminales y 205 caracteres no ordenados, todos activos y con peso uno. Los caracteres 181 y 182 tienen tres estados cada uno. Los otros 203 son binarios. La fila 65, `Homocopris_torulosus`, tiene 205 estados registrados. En el conjunto de 22.550 celdas hay 22 incógnitas y 588 guiones de inaplicabilidad.

Las versiones `matrix.nex` y `matrix.tnt` conservan las celdas, el orden y los rótulos originales de los 110 taxones. En NEXUS se reunieron las secciones TAXA y CHARACTERS en DATA, se limitó el alfabeto a los estados utilizados (0, 1 y 2), se normalizaron espacios y comillas y se omitieron los bloques auxiliares de Mesquite. El archivo `characters.txt` transcribe las etiquetas inglesas de CHARSTATELABELS con estados numerados desde cero. Los números de las columnas empiezan en uno.

## Cálculo local y límites

PaleoForest realizó una búsqueda heurística TBR de tres réplicas con adición aleatoria, semilla 1, dos iteraciones de ratchet y fusión de árboles. Usó las 205 columnas, sin eliminar las que no aportan información sobre las relaciones entre taxones. Se eligió *Aphodius erraticus*, uno de los cuatro taxones externos del trabajo, para orientar la representación. Las 50 topologías distintas retenidas tienen 561 pasos y alcanzan el límite de almacenamiento. Los archivos `trees.nwk` y `trees.tre` representan las mismas topologías.

El [análisis 1 de la tabla 6](https://doi.org/10.1371/journal.pone.0116671.t006) informa 25.723 árboles de 529 pasos después de 3.000 réplicas en TNT. En el cálculo local, las 29 columnas no informativas para parsimonia aportan 30 pasos constantes. Aun descontándolos quedarían 531 pasos. La búsqueda local es una muestra exploratoria y no reproduce el mínimo publicado. Los parámetros completos se encuentran en `info.json`.
