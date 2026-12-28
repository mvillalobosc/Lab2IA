# Pingüinos fósiles de Chile en la matriz de Cole et al.

## Procedencia

Cole et al. (2022), [Genomic insights into the secondary aquatic transition of penguins](https://doi.org/10.1038/s41467-022-31508-9), *Nature Communications* 13, 3912. La fuente es el archivo **Supplementary Data 5.1 Morphological dataset.nex** en [Supplementary Data 5](https://pmc-oa-opendata.s3.amazonaws.com/PMC9296559.1/41467_2022_31508_MOESM8_ESM.zip). La matriz y sus descripciones se adaptaron bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Se conservaron las 72 filas del archivo, incluidos los dos grupos externos (*Gavia immer* y *Phoebastria albatrus*), las 281 columnas morfológicas y las 20.232 celdas. El recuento corresponde al archivo NEXUS, que contiene 70 pingüinos además de los dos externos. Se dejó fuera la información molecular. Los sufijos numéricos de los terminales se separaron de los nombres en [taxa.tsv](taxa.tsv). También se simplificaron las comillas del terminal Burnside. NA señala la ausencia de sufijo en los dos grupos externos. Los sufijos de edad son puntos de referencia de la fuente, no intervalos de distribución ni dataciones de cada hallazgo chileno.

| Taxón | Fila desde 1 | Caracteres con estado | Primer carácter con estado | Sufijo de edad (Ma) |
|---|---:|---:|---:|---:|
| *Pygoscelis calderensis* | 59 | 8 | 82 | 8,965 |
| *Pygoscelis grandis* | 60 | 35 | 128 | 5,7 |
| *Spheniscus chilensis* | 64 | 69 | 127 | 3,09 |
| *Spheniscus megaramphus* | 68 | 55 | 75 | 8,15 |
| *Spheniscus urbinai* | 71 | 126 | 75 | 7,665 |

La matriz conserva a *P. calderensis* como terminal, aunque Cole et al. retiraron la calibración temporal basada en esta especie en otra parte de su estudio, según la página 6 de la [información suplementaria](https://pmc-oa-opendata.s3.amazonaws.com/PMC9296559.1/41467_2022_31508_MOESM1_ESM.pdf). Solo ocho estados están codificados para ella. Es especialmente importante comprobar la sensibilidad del consenso a los taxones incompletos. La especie fue descrita en Bahía Inglesa, Atacama, y *S. chilensis* procede de la península de Mejillones, Antofagasta. Véase [Acosta Hospitaleche, Chávez y Fritis (2006)](https://www.andeangeology.cl/index.php/revista1/article/view/V33n2-a06/html).

## Definiciones y códigos

El archivo [characters.txt](characters.txt) deriva de las etiquetas de caracteres y estados del NEXUS 5.1. Se normalizaron espaciado, puntuación y erratas tipográficas. Para los caracteres 162, 176 y 204 el original solo contiene el rótulo. Las definiciones de sus estados se resumieron a partir de las entradas 162, 174 y 202 de la [lista comparativa](https://www.scribd.com/document/810899614/Supplement-Character-Descriptions) del [estudio de Ksepka et al.](https://doi.org/10.1017/jpa.2022.88), [datos en Dryad](https://doi.org/10.5061/dryad.ttdz08m1r). Esa lista identifica explícitamente las correspondencias G162, G176 y G204. Los datos numéricos siguen siempre a Cole et al.

El umbral de 249(4) se superpone a otros intervalos. La definición de 250(2) contiene una comparación de una medida consigo misma. Se conservaron ambas puntuaciones y se señaló la ambigüedad en los textos. El archivo contiene 49 celdas con llaves de incertidumbre. En TNT se representan como conjuntos admitidos entre corchetes. Se mantuvieron los signos de incógnita y los guiones originales.

## Análisis de PaleoForest

Las topologías de este ejemplo se calcularon con el motor de parsimonia de PaleoForest. El NEXUS de origen informa una búsqueda morfológica en IQ-TREE. La comparación entre métodos requiere tener en cuenta esta diferencia. El artículo de Cole et al. también incluyó análisis moleculares y temporales.

Se emplearon pesos iguales y caracteres no ordenados, sin excluir columnas. La búsqueda se hizo por adición aleatoria con TBR, diez réplicas, semilla 1, cuatro iteraciones de ratchet por réplica y fusión de árboles. Se conservaron 100 topologías distintas con 581 pasos y se enraizaron en *Gavia immer* para la visualización. La búsqueda alcanzó el límite de almacenamiento. La muestra no permite afirmar que se recuperaron todas las soluciones óptimas. La configuración y el registro están en [info.json](info.json).
