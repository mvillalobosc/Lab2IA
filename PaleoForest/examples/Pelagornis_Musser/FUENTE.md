# Pelagornis chilensis en Musser y Clarke (2024)

La [publicación en PLOS ONE](https://doi.org/10.1371/journal.pone.0278737) y el [proyecto P4001 de MorphoBank](https://doi.org/10.7934/P4001) permiten distinguir la matriz morfológica, la bitácora de PAUP y los árboles guardados en el archivo de trabajo. El ejemplar chileno procede de [El Morro, Atacama](https://doi.org/10.1080/02724634.2010.501465). La edad de referencia en la aplicación corresponde al Mioceno tardío.

## Datos incorporados

- En MorphoBank, consulta **Data Matrices → Morphology Only Matrix**. En `P4001.nex` se conservaron los bloques científicos de la matriz hasta el final de los árboles. Se omitieron notas y preferencias de sesión de Mesquite.
- Las 29.479 celdas pertenecen a 41 taxones y 719 caracteres. `Pelagornis_chilensis` ocupa la fila 18. Tiene 269 caracteres con dato, de los cuales 268 permanecen activos para la inferencia.
- `matrix.nex` y `matrix.tnt` usan `Anser_Chen_caerulescens` para la etiqueta `Anser (Chen) caerulescens`. Se comprobó que conservan los conjuntos de estados de cada celda. El NEXUS de intercambio incluye los rótulos ampliados del apéndice.
- La instrucción TYPESET ordena los caracteres 712, 714 y 716. La bitácora de PAUP excluye 712, 713, 715 y 717 (numeración desde 1). Quedan 715 activos, dos de ellos ordenados. La numeración de las instrucciones TNT y de los índices de `info.json` comienza en cero.
- Los textos de `characters.txt` proceden del [apéndice S1](https://doi.org/10.1371/journal.pone.0278737.s008), Musser y Clarke, 2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Las notas de transcripción al principio del archivo identifican ocho códigos sin definición inequívoca y las diferencias en 691 y 714. La fila de *Pelagornis* contiene el estado 3 del carácter 424. Se conserva ese valor tal como está en la matriz y se indica que falta la definición.

## Cómo comparar los árboles

| Procedencia | Árboles | Pasos | Dónde se consultan |
|---|---:|---:|---|
| PaleoForest, búsqueda TBR sin restricciones | 3 | 2.850 | **Ver árboles** y **Analizar árboles**, `trees.nwk` y `trees.tre` |
| PAUP, búsqueda sin restricciones con los 41 taxones | 3 | 2.850 | Bitácora de los autores en MorphoBank, **Documents → Synapomorphies/PAUP Logs**, búsquedas de 100 y 1.000 réplicas |
| Árbol depositado `MorphWWilaru` | 1 | 2.853 al evaluarlo localmente | **Ver árbol depositado**, `autores.nwk` y `autores.tre` |
| PAUP, búsqueda con la restricción `BayesTree+ NO Wilaru` | 1 | 2.928 | Bitácora de PAUP, búsqueda de 10.000 réplicas con restricción |

El nombre de la restricción proviene del archivo de los autores. Para reproducir los tres árboles de análisis, ejecuta `node tools/calcular.cjs pelagornis-musser` desde la raíz de PaleoForest. Se usaron diez réplicas, semilla 1, adición aleatoria y capacidad para 100 árboles. Los resultados coinciden con la búsqueda libre de PAUP en cantidad de árboles y longitud. Esta coincidencia por sí sola no establece identidad topológica. Cada topología guardada se verificó por sus biparticiones y su puntaje.

El árbol de referencia procede del bloque `AncestralStateRecon` del NEXUS, con los identificadores numéricos sustituidos por las etiquetas de la tabla TRANSLATE. Se conserva la politomía. Se puede abrir además desde **Paisajes** con `matrix.tnt` y `autores.nwk`. Los otros árboles del depósito incluyen restricciones, análisis bayesianos y un muestreo de 40 taxones sin *Wilaru*. El conjunto de análisis de la ficha contiene exclusivamente los tres árboles de la búsqueda local sin restricciones.
