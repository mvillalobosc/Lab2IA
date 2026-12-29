# Cangrejos de Lebu y la matriz de Raninoida

El [inventario de Luque y colaboradores (2017), sección Chile](https://doi.org/10.1590/2358-2936e2017025), registra dos especies del Eoceno en las cercanías de Lebu, Biobío. La [matriz de Karasawa, Schweitzer, Feldmann y Luque (2014)](https://doi.org/10.1163/1937240X-00002216) incluye sus **géneros** como terminales. Cada código corresponde a la unidad indicada por los autores en la [tabla S1, página 58 del PDF](https://stri-sites.si.edu/docs/publications/pdfs/2014_Karasawa_Luque_crabs.pdf#page=58).

| Registro de Lebu | Terminal analizable | Fila desde 1 | Caracteres con estado |
|---|---|---:|---:|
| *Lyreidus lebuensis* | *Lyreidus* | 20 | 72 de 72 |
| *Raninoides araucana* | *Raninoides* | 37 | 71 de 72 |

La tabla 1 enumera los representantes usados en la filogenia. Las especies de Lebu se citan en la revisión sistemática, pero carecen de filas propias. En particular, la fila 27 corresponde a *Raninoides willapensis*, una especie diferente. Las puntuaciones del género se deben mantener separadas de los ejemplares de Lebu. El Eoceno de los hallazgos locales tampoco representa la duración completa de los dos géneros, que tienen representantes actuales. Se omite la tabla de edades.

## Archivos y verificación

Abre `matrix.nex` en Inferencia para conservar los nueve polimorfismos explícitos. La alternativa `matrix.tnt` codifica las celdas múltiples entre corchetes. Ambos archivos incluyen las 72 descripciones breves en español de `characters.txt`, con sus estados en el orden de la [tabla 2, páginas 5 y 6](https://stri-sites.si.edu/docs/publications/pdfs/2014_Karasawa_Luque_crabs.pdf#page=5). En Paisajes se puede cargar cualquiera de las matrices junto con `trees.nwk` o `trees.tre`.

Se recuperaron las 4.032 celdas de la tabla S1 a partir de los trazados vectoriales de los glifos y sus coordenadas. La matriz contiene 54 terminales de Raninoida y dos externos. Se mantuvo el orden de la tabla S1. El primer terminal es *Homolodromia*, como en las tablas 1 y S1, aunque el texto de métodos menciona *Dicranodromia*. El segundo es *Homola*. Se sustituyeron los espacios por guiones bajos en los binomios y se omitieron las cruces de extinción en los identificadores.

Hay 55 caracteres binarios y 17 multiestado, todos sin ordenar y de igual peso. Se registran 514 incógnitas, 22 celdas inaplicables y nueve polimorfismos. Los lectores de PaleoForest 2.3.0 coinciden en los taxones, las 4.032 celdas, las etiquetas y la configuración de los caracteres.

## Árboles de ejemplo

PaleoForest calculó los árboles en esta carpeta con búsqueda TBR y 20 réplicas. La semilla 1 produjo 45 topologías de 171 pasos. Una segunda búsqueda con semilla 2 dio el mismo número de topologías y pasos. La configuración completa se conserva en `info.json`. Se utilizó *Homolodromia* para representar la raíz. Se verificó que los dos formatos de árbol producen el mismo conjunto de biparticiones y el mismo puntaje.

El artículo informa dos árboles de 180 pasos en PAUP*, con mil réplicas, polimorfismos explícitos y colapso de ramas cuya longitud máxima es cero. El motor local admite cualquiera de los estados de una celda múltiple al calcular el costo y retiene las resoluciones binarias. Las diferencias de tratamiento impiden interpretar las topologías y longitudes locales como una réplica exacta del artículo.
