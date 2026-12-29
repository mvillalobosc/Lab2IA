# Domeykodactylus ceciliae

[Martill y colaboradores (2000)](https://doi.org/10.1017/S0016756800003502) describieron el material de quebrada La Carreta, en la región de Antofagasta. Se usó el Cretácico temprano como intervalo de referencia. Sus extremos no fechan directamente al animal.

## Matriz y transformación

El [suplemento S1 de Longrich, Martill y Andres (2018)](https://doi.org/10.1371/journal.pbio.2001663.s001), publicado en PLOS Biology bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), incluye 132 filas y 271 caracteres. Se conserva una copia íntegra en [S1-original.txt](S1-original.txt). La app lee una adaptación de los datos discretos.

- Las primeras 51 columnas son continuas. La fila 108 del pterosaurio tiene una medición en ese bloque. Las mediciones continuas se conservaron en el suplemento y se excluyeron del cálculo local.
- Se usaron los 220 caracteres discretos completos, con 30 puntuados para el taxón focal. La columna local 1 equivale a la columna original 52, índice TNT 51. Para traducir un índice TNT original a un índice TNT local se resta 51.
- Se preservaron los 32 caracteres ordenados del bloque discreto según `ccode +`. El archivo de caracteres adapta los rótulos de `cnames`. En el índice original 63 aparece el estado 3 sin definición, en el 131 el estado 2 y en el 141 el estado 3. Ninguno de esos tres casos afecta a la fila focal. No se asignó significado anatómico a los códigos sin etiqueta.
- El archivo [info.json](info.json) contiene las opciones y la bitácora de la búsqueda por parsimonia. Se usaron 12 réplicas de TBR, semilla 1 y un límite de 50 árboles. Las 50 topologías conservadas puntúan 907 pasos. Se alcanzó el límite y podrían existir otras soluciones del mismo coste.

La búsqueda sobre este subconjunto no reproduce el análisis completo de [la publicación](https://doi.org/10.1371/journal.pbio.2001663). Para puntuar el archivo guardado, ejecuta `node tools/calcular.cjs domeykodactylus --solo-verificar` en la raíz de PaleoForest. Al omitir `--solo-verificar` se repite la búsqueda.
