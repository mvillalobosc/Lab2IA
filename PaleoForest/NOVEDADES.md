# PaleoForest 2.2

Descomprime la carpeta y abre index.html. La portada permite buscar por especie o región y filtrar las siete nuevas fichas. Las 24 ilustraciones son reconstrucciones artísticas generadas con IA, sin escala común. Los colores, los tejidos blandos y las partes desconocidas son interpretativos.

## Tres matrices nuevas

| Especie | Matriz | Árboles locales | Pasos | Procedencia y diferencias con la publicación |
|---|---|---:|---:|---|
| Thalassocnus natans | 9 × 33 | 2 | 45 | [de Muizon et al. 2003](examples/Thalassocnus_natans/FUENTE.md) |
| Atacamichthys greeni | 35 × 130 | 6 | 354 | [Arratia et al. 2021](examples/Atacamichthys_greeni/FUENTE.txt) |
| Caraguatypotherium munozi | 15 × 32 | 81 | 80 | [Flynn et al. 2005](examples/Caraguatypotherium_munozi/FUENTE.md) |
| Mylodon darwinii | 40 × 383 | 100 | 1147 | [Boscaini et al. 2019](examples/Mylodon_darwinii/FUENTE.md) |
| Smilodon populator | 22 × 50 | 100 | 117 | [Christiansen 2013](examples/Smilodon_populator/FUENTE.md) |

Los tres puntajes locales difieren de los resultados publicados. Las fichas muestran la comparación. Cada carpeta incluye los datos TNT, árboles, configuración y notas de transcripción. Se conservan todos los caracteres ordenados durante la optimización porque pueden cambiar de costo según la topología.

## Cuatro fichas de especies presentes en las matrices originales

Ignigena minisculus y Santiagorothia chiliensis usan la matriz de Hitz et al. (2006) de Johnbell. Altitypotherium paucidens y Eotypotherium chico usan la de Croft et al. (2004) de Altitypotherium chucalensis. Cada ficha abre el conjunto completo de su estudio.

## Edades por defecto y botón principal

Cada ficha trae ahora al menos la edad de su especie chilena, tomada de Wikipedia el 2026-12-28 (tabla `defaultAges` en `js/cases.js`, con el enlace a la página en la columna SOURCE). Solo se usa cuando el CSV del caso no trae ese taxón, así que PaleoDB y los CSV propios la reemplazan. Cuando Wikipedia da un piso y no cifras (Maastrichtiense, Bajociense, Tithoniense, Mioceno tardío), se usa el rango del piso según la ICS 2023; para *Chilestylops*, sin página propia, se usa el rango de la edad Tinguiririquense. En las fichas de ejemplo el botón principal pasa a ser «Analizar árboles», porque la matriz ya viene incluida.

## Significado de los caracteres

La pestaña Caracteres de Inferencia tiene ahora una columna Descripción, editable, con el nombre de cada carácter y el significado de cada estado. Se guarda en el proyecto (.inference.json) y se exporta en el TNT como bloque `cnames`, que también se lee al importar un TNT. En los casos de ejemplo la descripción sale de `characters.txt` de la carpeta del caso (Mylodon, Smilodon) o del bloque `cnames` del TNT (Arackar); los demás casos todavía no la traen porque sus apéndices están en PDF y se transcriben uno a uno. El pie de página ya no cita solo a Arackar: lista las fuentes de todos los casos.
