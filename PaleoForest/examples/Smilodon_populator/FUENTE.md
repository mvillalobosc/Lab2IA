# Smilodon populator

## Procedencia

La matriz es la de [Christiansen (2013), *Cladistics* 29(5), 543-559](https://doi.org/10.1111/cla.12008), publicada en MorphoBank como proyecto 681, matriz 1583 (doi 10.7934/X1583), descargada en formato TNT el 2026-12-28 con la aceptación del aviso de uso de MorphoBank. Son 22 taxones y 50 caracteres craneomandibulares y dentales, todos no ordenados según el propio archivo (`ccode - 0.49`). El bloque `cnames` del TNT trae el nombre de cada carácter y de cada estado; esa información está en `characters.txt`.

El registro chileno de *Smilodon populator* corresponde al Pleistoceno del centro y sur del país. En la matriz, la especie se codifica a partir de material sudamericano revisado por el autor; la lista de ejemplares está en los documentos del proyecto en MorphoBank.

## Transcripción y cálculo

El archivo TNT se trajo íntegro desde MorphoBank y se comprobó con una suma de verificación (CRC32 759c57e9, 6152 caracteres). Solo se reescribió la cabecera y se quitó el bloque `cnames`, que pasó a `characters.txt`.

PaleoForest usó pesos iguales, caracteres no ordenados, *Canis lupus* como grupo externo y la configuración guardada en `info.json` (TBR, 16 réplicas, semilla 1). Obtuvo 117 pasos y llenó el tope de 100 árboles; la semilla 2 dio el mismo largo. El número de árboles y el largo publicados por el artículo no se han cotejado todavía con el texto completo, que es de acceso por suscripción.

## Créditos

La matriz y los nombres de caracteres son de Christiansen (2013) vía MorphoBank. Los árboles y la bitácora proceden del cálculo local.
