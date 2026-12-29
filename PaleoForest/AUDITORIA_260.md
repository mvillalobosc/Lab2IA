# Auditoría de PaleoForest 2.6.0

28 de diciembre de 2026 · [Buscar un taxón o una fila](Auditoria_PaleoForest_260.html) · [Abrir la app](index.html) · [Métodos](METODOS.md)

## Hasta dónde llega la revisión

Se revisaron las 71 fichas por separado. El informe distingue entre especie, género, atribución provisional, ejemplar y comparación externa. Cada ficha vincula la fuente del registro con una o más filas de estudio. También se comprobó que se acceda desde la app a una matriz con datos y a sus árboles. Las imágenes son reconstrucciones artísticas y se revisó su asignación en pantalla. No sirven como evidencia anatómica.

Hay 83 selecciones de ficha, matriz y ejemplar. Las 34 matrices suman 1.863 filas y 1.592 rótulos distintos. Las filas de comparación pasaron controles de estructura, caracteres, edades y presencia en árboles. No se revisó individualmente la historia taxonómica de cada uno de esos terminales externos ni se reconstruyeron todas las puntuaciones desde las publicaciones originales. La revisión bibliográfica de las fichas incluye descripciones originales, suplementos y revisiones posteriores. Por ejemplo, para *Raninoides* se consultaron las revisiones del género y de los decápodos fósiles, sin acceso al original de 1887.

| Archivo de control | Contenido |
|---|---|
| [COBERTURA_260.tsv](COBERTURA_260.tsv) | Las 83 selecciones, con su fila, edad, fuentes, nivel de identificación y observación individual. |
| [FILAS_260.tsv](FILAS_260.tsv) | Las 1.863 filas con sus recuentos, códigos pendientes, referencias de edad y origen de los árboles. La posición sigue el orden de la matriz integrada. |
| [ESTADOS_260.tsv](ESTADOS_260.tsv) | Cada combinación de matriz, columna y código para la que falta una definición verificable. Las columnas se numeran desde 1. |
| [PBDB_260.tsv](PBDB_260.tsv) | Las 199 etiquetas evaluadas de *Arackar* y *Burkesuchus*, con identificadores, fecha, dirección del lote y motivos de exclusión. |
| [EDADES_CHILE.md](EDADES_CHILE.md) | Criterios, referencias locales, comparaciones y procedencia de los CSV. |
| [BUSQUEDA_260.md](BUSQUEDA_260.md) | Candidatos revisados y motivos para conservar o descartar las asociaciones. |

## Qué se corrigió

- **Descripción de los restos.** Se retiró la forma del radio atribuida a [*Pygoscelis grandis*](https://doi.org/10.1080/08912960600640796) porque los bordes del radio y el cúbito están dañados. La ficha de *Spheniscus chilensis* ahora describe el húmero izquierdo. La de *S. megaramphus* distingue la proporción medida sobre el holotipo peruano de los restos chilenos. La longitud de *Arackar* se presenta como estimación del individuo conocido. Se eliminó la extrapolación a la talla adulta.
- **Identificación.** Se mantuvo la grafía de la matriz cuando difiere de la usada en las publicaciones. *Piscophoca pacifica* queda como comparación externa. La identificación en Chile solo permite sostener el género. El registro de *Smilodon* de Cueva del Medio es tentativo. El fósil de Tyndall y el material argentino de *Myobradypterygius* usan filas y edades independientes. *Kaikaifilu* procede de la Antártica.
- **Cronología.** Se retiraron 35 intervalos heredados de las matrices de *Arackar* y *Burkesuchus*. En 17 casos el nombre abreviado carecía de equivalencia inequívoca y se evitó enviar una consulta ambigua. En los otros 18 no se verificó una coincidencia única en los lotes de PaleoDB. También se retiró la edad general de *Smilodon fatalis*. Se sustituyeron otras referencias generales por intervalos documentados. [*Glossotherium*](https://doi.org/10.54830/bmnhn.v66.n2.2017.60) usa el fechado del colágeno de SGO.PV.2, 12.975–12.700 años calibrados AP. Los límites de un piso geológico son referencias de contexto y a menudo sobrestiman la duración del registro. Una fecha del carbón de un estrato tampoco es una datación directa de un hueso.
- **Consultas.** Las coincidencias parciales o múltiples en PaleoDB requieren selección. PaleoDB y Macrostrat rechazan límites vacíos, inválidos, invertidos o negativos. Los intervalos editados se distinguen de las referencias incluidas. Los identificadores se conservan al exportar. Las pruebas del flujo interactivo en navegador utilizaron respuestas controladas.
- **Análisis.** Se corrigieron el cálculo en politomías, el tratamiento de estados ambiguos, la búsqueda TBR, los modelos Mk y Mkv y la conservación de datos durante el intercambio. El árbol depositado de *Pelagornis* en MorphWWilaru puntúa 2.853 pasos en la app con la politomía conservada. Su referencia se mantiene separada de los árboles estimados para análisis. El consenso de *Arackar* puntúa 1.379 y se excluye del conjunto de 96 árboles de 1.322 pasos. En *Chilesaurus* los 100 árboles heredados puntúan entre 1.256 y 1.260 con la configuración integrada.

## Cobertura y límites

Las matrices contienen 7.043 columnas rotuladas. De las 488.143 celdas, 255.769 contienen datos, 226.575 son desconocidas y 5.799 son inaplicables. El rótulo de un carácter no garantiza que todos sus estados estén descritos. Se identificaron 39 combinaciones sin definición comprobable en 36 columnas y 236 celdas, entre ellas 29 celdas de 16 fichas. La app muestra el código y la advertencia. Esos códigos siguen participando en el cálculo si el carácter está activo.

Trece celdas ordenadas y activas contienen conjuntos de estados no contiguos en las matrices de *Orretherium*, *Aristonectes* de Sachs, *Mylodon*, *Pelagornis* de Field y *Goeppertella*. El cálculo de Wagner las trata como el intervalo entre sus extremos. En esos casos, una comprobación con la misma convención de intervalos no valida otras interpretaciones de la ambigüedad.

Hay 452 filas con edad y 1.411 sin ella. De las primeras, 293 se cotejaron con PaleoDB y 77 con el [suplemento S8 de Gonkoken](https://doi.org/10.5281/zenodo.7804684). Las 82 restantes son 79 referencias locales y 3 externas. El intervalo agregado de un género en PaleoDB puede abarcar varias especies o localidades. La ausencia de edad permite conservar la fila en la matriz y en el árbol sin escala. Para 1.525 árboles con dos o más terminales fechados se probaron cinco modos de escala con parámetro de 1 Ma. En 7.625 ejecuciones no se observaron edades no finitas, ramas negativas ni desplazamientos de las edades de las puntas.

## Árboles y reproducción

Se comprobaron 2.407 árboles de análisis. De ellos, 296 pertenecían a los tres conjuntos heredados y 2.111 proceden de búsquedas locales sobre 31 matrices. En 17 búsquedas se alcanzó el límite de almacenamiento. Los árboles guardados son muestras de soluciones. La búsqueda heurística no demuestra optimalidad global. Las dos matrices nuevas tienen notas específicas para [Domeykodactylus](examples/Domeykodactylus_ceciliae/FUENTE.md) y [Megatherium](examples/Megatherium_medinae/FUENTE.md).

Las pruebas numéricas cotejaron 2.409 árboles, incluidos el consenso y el árbol de referencia, con una implementación independiente de Sankoff bajo los mismos supuestos. Se realizaron 492.523 evaluaciones de caracteres variables. También se abrieron las 83 selecciones, se probaron los 34 archivos TNT mediante la opción de importación manual y se probaron 5.040 vistas de árboles, incluidas vistas repetidas al cambiar de fila. Estos controles verifican funcionamiento y consistencia interna. No certifican cada hipótesis evolutiva ni que se hayan localizado todos los fósiles chilenos.

Desde la raíz de la app, con Node.js 18 o posterior, estos comandos regeneran el informe y ejecutan los controles incluidos.

```sh
node tools/build.cjs
node tools/auditar.cjs --exportar
node tests/catalogue.cjs
node tests/characters.cjs
node tests/chile-ages.cjs
node tests/imports.cjs
node tests/mesquite.cjs
node tests/nexus-labels.cjs
node tests/numeric-audit.cjs --completa
node tests/sources.cjs
node tests/trees.cjs
```

Las pruebas de navegador se realizaron en Chromium durante la preparación del paquete. La aplicación y el informe funcionan sin instalar Node.js.
