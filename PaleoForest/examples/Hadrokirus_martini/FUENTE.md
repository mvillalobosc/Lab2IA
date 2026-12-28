# Hadrokirus martini

## Registro chileno y unidad de análisis

[Valenzuela-Toro y colaboradores](https://doi.org/10.1080/08912963.2023.2301671) identificaron *Hadrokirus martini* en la Formación Bahía Inglesa, región de Atacama. Se trata de una foca extinta con mandíbulas robustas. El estudio señala el primer registro de la especie fuera del Perú. La fila `Hadrokirus_martini` de esta matriz comparativa representa a la especie y es anterior a esa publicación. No constituye una codificación independiente del ejemplar chileno.

## Matriz y caracteres

[Dewaele, Amson, Lambert y Louwye (2017), PeerJ 5:e3316](https://doi.org/10.7717/peerj.3316), [suplemento 1](https://doi.org/10.7717/peerj.3316/supp-1), publicado bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). El archivo `matrix.nex` conserva el contenido del [NEXUS de Mesquite](https://pmc-oa-opendata.s3.amazonaws.com/PMC5436577.1/peerj-05-3316-s001.nex) en UTF-8, sin espacios al final de línea. El SHA-256 del original descargado antes de normalizar la codificación y los espacios es `392f12c8be79385a7eae5cb4c58000ac5e00e12cd3c9d380597144343ea06c93`.

Hay 31 taxones y 85 caracteres. La fila focal tiene datos para 46 caracteres y 39 incógnitas. La exportación `matrix.tnt` conserva las 2.635 celdas en su orden original, incluidos 13 polimorfismos en el conjunto. En TNT los estados múltiples se escriben entre corchetes. La app conserva la información de polimorfismo del NEXUS de origen. Los caracteres 32, 33 y 81 de la tabla son ordenados, equivalentes a 31, 32 y 80 en TNT. Los demás son no ordenados. Todos están activos y tienen el mismo peso.

El archivo `characters.txt` resume en español las definiciones inglesas de `CHARSTATELABELS`. Se normalizó la notación de los índices y se mantuvo la secuencia original de estados. En particular, los límites de 45° del carácter 4 se solapan en la fuente. Para revisar esos casos conviene consultar el NEXUS junto con la codificación publicada.

## Búsqueda local

PaleoForest usó TBR con 20 réplicas, adición aleatoria, semilla 1, cuatro iteraciones de ratchet y fusión de árboles. Se enraizó la representación en *Enaliarctos mealsi*. Los parámetros y la bitácora están en `info.json`. Se conservaron 100 topologías distintas de 254 pasos, el límite de almacenamiento de esta corrida. Una segunda búsqueda con semilla 2 también obtuvo 254 pasos.

En el análisis de los 31 taxones sin el criterio de Goloboff, Dewaele y colaboradores obtuvieron 736 árboles de 254 pasos con PAUP. Coincide el largo mínimo. Las frecuencias y consensos que calcula la app corresponden únicamente a la muestra local de 100 árboles. Los archivos `trees.nwk` y `trees.tre` contienen el mismo conjunto, generado en PaleoForest.
