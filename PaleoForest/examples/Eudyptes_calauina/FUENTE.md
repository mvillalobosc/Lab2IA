# Pingüinos fósiles de la corriente de Humboldt

Martín Chávez Hoffmeister, Jorge D. Carrillo Briceño y Sven N. Nielsen (2014). [The Evolution of Seabirds in the Humboldt Current: New Clues from the Pliocene of Central Chile](https://doi.org/10.1371/journal.pone.0090043). *PLOS ONE* 9(3), e90043. © 2014 Chávez Hoffmeister et al. [Creative Commons Atribución 4.0](https://creativecommons.org/licenses/by/4.0/).

## Datos y adaptación

- El [Dataset S1](https://doi.org/10.1371/journal.pone.0090043.s002) contiene 70 taxones y 8.399 columnas. Se extrajeron las columnas morfológicas 1–254, conservando el orden de las filas, los códigos, los 7.829 valores desconocidos y los 628 guiones. Las columnas de secuencias se excluyeron. La muestra comprende 55 pingüinos y 15 taxones externos.
- `matrix.nex` y `matrix.tnt` conservan las 36 columnas ordenadas de `TYPESET`. El artículo indica que las codificaciones múltiples representan polimorfismos. Por ello, los 63 pares de estados escritos entre llaves en el original se representan entre paréntesis en el NEXUS reducido y entre corchetes en TNT. Se comprobaron los 17.780 conjuntos de estados contra el original.
- La etiqueta `Eudyptes_kalaoina` se normalizó a `Eudyptes_calauina` según el nombre de la especie en el artículo. El terminal Burnside “Palaeudyptes” se escribe `Burnside_Palaeudyptes` para evitar las comillas anidadas en los formatos de intercambio.
- `characters.txt` resume en español las definiciones del [Documento S1](https://doi.org/10.1371/journal.pone.0090043.s001), pp. 13–40. Los estados 125(6), 133(2) y 178(3) aparecen en la matriz sin una definición numerada en esa lista. Los caracteres 146 y 196 presentan una segunda alternativa sin número explícito, respectivamente la expansión craneocaudal de la región del tubérculo braquial y el metacarpiano III que sobrepasa distalmente al II. Por cautela se mantuvo el guion en sus etiquetas de estado 1. Los límites parcialmente superpuestos de 182 y 184 se conservan como aparecen en el suplemento.

## Cobertura

| Taxón | Columnas con dato | Primera, contando desde 1 |
|---|---:|---:|
| *Eudyptes calauina* | 55 | 154 |
| *Pygoscelis grandis* | 33 | 126 |
| *Spheniscus urbinai* | 149 | 2 |
| *Spheniscus megaramphus* | 133 | 2 |

El estudio describe *E. calauina* en la Formación Horcón, Chile central. Para los otros tres taxones, véanse la [revisión de los registros de Bahía Inglesa](https://www.scielo.cl/scielo.php?script=sci_arttext&pid=S0716-078X2007000200010) y la [descripción de restos diagnósticos de *S. megaramphus*](https://www.sgp.org.pe/wp-content/uploads/Bolet%D0%B1n102.pdf#page=102). La matriz representa especies. No todas sus observaciones proceden necesariamente de fósiles de Chile.

## Árboles calculados en PaleoForest

La búsqueda heurística empleó pesos iguales, TBR, 12 réplicas con adición aleatoria, semilla 1, cuatro iteraciones de ratchet por réplica y fusión de árboles. Se incluyeron todas las columnas y se usó *Gavia immer* para orientar la visualización. Las 100 topologías guardadas son distintas por biparticiones y puntúan 739 pasos al reevaluarlas con el motor de la aplicación. Se alcanzó el límite de almacenamiento.

El análisis exclusivamente morfológico de los autores con PAUP* informa 704 árboles de 802 pasos en la figura S3.3 del Documento S1. Los autores colapsaron ramas de longitud mínima cero e interpretaron como polimorfismos las celdas con varios estados. PaleoForest preserva los estados y los optimiza como conjuntos de alternativas sin añadir un paso intraterminal por cada par. La diferencia de 63 pasos coincide con el número de pares, sin demostrar equivalencia topológica. Las búsquedas y los límites de almacenamiento también difieren. Los árboles incluidos son un cálculo local y no reproducen el conjunto publicado.
