# Dos helechos del Triásico superior de Chile

[Rafael Herbst (2000)](https://doi.org/10.4067/S0716-02082000000100005) describió las dos especies a partir de impresiones de frondes conservadas en el Museo Nacional de Historia Natural de Santiago. La lámina 3 ilustra la nervadura de *Dictyophyllum* y la lámina 4 muestra las pínnulas, las interpínnulas y los esporangios de *Goeppertella*.

| Especie y holotipo | Localidad | Fila de la matriz de trabajo | Con estado | Primer carácter con estado |
|---|---|---|---:|---:|
| *Goeppertella taverai*, SGO.Pb 1350 | Punta del Viento, formación Las Breas, Coquimbo | `Goeppertella_taverai` | 11 de 51 | 1 |
| *Dictyophyllum fuenzalidai*, SGO.Pb 1340 | Quebrada El Carbón, formación La Ternera, Atacama | `Dictyophyllum_fuensalidai` | 8 de 51 | 35 |

La ficha usa la grafía original de Herbst, *fuenzalidai*. Se conserva la grafía *fuensalidai* de la matriz en los archivos y árboles. Los recuentos excluyen las celdas desconocidas e inaplicables. La escasa cobertura limita la precisión con que se puede ubicar cada fósil.

## Procedencia y selección de las filas

La fuente es la [Protomatrix de MorphoBank, matriz 2691](https://doi.org/10.7934/X2691), [proyecto 1192](https://beta.morphobank.org/project/1192/matrices), de T. Y. S. Choo e I. H. Escapa (2018), [American Journal of Botany 105, 1315–1328](https://doi.org/10.1002/ajb2.1121). El archivo `MorphoBank_P1192.tnt` conserva la descarga original de 80 filas y 51 caracteres con los rótulos en inglés.

En esa tabla hay tres codificaciones de cada una de cuatro especies de *Goeppertella*. Para evitar contar cada especie tres veces se retuvo solo la fila sin sufijo numérico. La tabla indica qué columnas cambian al comparar cada variante con la elegida. La numeración comienza en 1.

| Terminal retenido | Columnas que cambian en la variante 1 | Columnas que cambian en la variante 2 |
|---|---|---|
| *G. microloba* | 35 y 36 | 30, 31, 32, 33, 34, 35 y 36 |
| *G. memoria-watanabei* | 36 | 36 |
| *G. taverai* | 34 y 36 | 36 |
| *G. varida* | 35 y 36 | 30, 31, 32, 33, 34 y 36 |

En *G. taverai*, el carácter 34 trata la unión de la lámina entre segmentos primarios y el 36, entre nervaduras terciarias. La fila retenida admite `[10]` y `[13]`, respectivamente. La variante 1 usa `1` y `1`, y la variante 2 usa `[10]` y `3`. Cada una tiene 11 celdas con estado.

## Cálculo de PaleoForest

La matriz exploratoria `matrix.tnt` conserva las 3.672 celdas de las 72 filas seleccionadas en el orden original, incluidas 120 celdas con conjuntos de estados permitidos. Se aplican pesos iguales y se conserva el bloque `ccode` de la descarga. Los caracteres ordenados son 4, 10, 12, 19, 22, 33, 34, 35, 36, 41 y 44. Las definiciones traducidas al español y los códigos de estado están en `characters.txt`.

PaleoForest usó 50 réplicas TBR con semilla 1, cuatro iteraciones de ratchet y fusión de árboles. Se orientó la representación con *Christensenia aesculifolia*. El archivo `info.json` conserva la configuración. Se alcanzó el límite de 100 topologías distintas de 162 pasos. Las mismas topologías se guardan en `trees.nwk` y `trees.tre`. Una segunda búsqueda exploratoria con 10 réplicas y semilla 2 alcanzó 162 pasos.

Choo y Escapa combinaron los caracteres morfológicos con datos moleculares y estudiaron tres tratamientos de las nervaduras de *Goeppertella*. Su análisis «Reconstructed» incorpora *G. taverai* bajo una hipótesis de reconstrucción. La selección de filas aquí descrita permite explorar solo la morfología. Los largos y árboles calculados localmente corresponden a esta selección y no reproducen los análisis combinados del artículo.
