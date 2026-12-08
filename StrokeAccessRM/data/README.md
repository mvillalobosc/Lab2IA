# data

[Español](#español) · [English](#english)

## Español

Esta carpeta trae las cuatro capas que dibuja el visor y la tabla de población del Censo 2024 por tiempo de viaje. Cada archivo es una sola línea de JavaScript con la forma `window.DATA_<NOMBRE>=<objeto>;`, que en las cuatro capas es un GeoJSON `FeatureCollection`: asigna los datos a una variable global, de modo que `index.html` lo carga con una etiqueta `<script>` y la página funciona sin un servidor de datos. `scripts/validate-data.mjs` exige exactamente ese prefijo y el punto y coma final. Para el contexto general, revisa el [README del proyecto](../README.md); la sección 7 de ese README describe cada campo.

`index.html` carga los archivos en este orden: `comunas.js`, `resultados.js`, `isocronas.js`, `hospitales.js` y `censo2024.js`.

| Archivo | Tamaño | Variable global | Contenido |
|---|---|---|---|
| `resultados.js` | 1,6 MB | `window.DATA_RESULTADOS` | 2.371 zonas censales de la Región Metropolitana con sus indicadores (2.327 `Polygon` y 44 `MultiPolygon`). |
| `comunas.js` | 118 KB | `window.DATA_COMUNAS` | 52 límites comunales (`Polygon`) de 6 provincias. |
| `isocronas.js` | 229 KB | `window.DATA_ISOCRONAS` | 3 bandas de tiempo en auto (`MultiPolygon`): hasta 30, de 30 a 45 y de 45 a 60 minutos, tomadas de StrokeAccessCL. |
| `hospitales.js` | 24 KB | `window.DATA_HOSPITALES` | 119 establecimientos de nivel hospitalario (`Point`). |
| `censo2024.js` | 96 KB | `window.DATA_CENSO2024` | Personas del Censo 2024 por tiempo de viaje en la RM, en las 52 comunas y en 2.121 zonas censales, y la banda de tiempo de cada zona (objeto, no GeoJSON). |

Según la ayuda de la aplicación, las capas vienen de la tesis de Garrido Delgado (2023): la microsimulación espacial combina el Censo 2017 y la encuesta CASEN 2022 con el paquete `rakeR` de R, el clustering usa K-Means de `scikit-learn` con cinco grupos, y las isócronas se calcularon con ORS Tools y OpenRouteService sobre la red vial de la BCN, a partir de los 21 hospitales de la base GRD 2019-2021. El repositorio no incluye el código que produjo estos archivos, así que no se pueden recalcular desde aquí.

### `resultados.js`

Cada zona censal trae 14 propiedades sin valores nulos. `geocodigo`, `nom_comuna` (en mayúsculas) y `codigo_com` son textos; el resto son números. Los porcentajes `P_AB`, `P_DB_Diabe` y `P_HT` se calculan sobre la población de 30 años o más, y los conteos `FonasaAoB`, `Diabetes` e `Hipertensi` permiten que el resumen comunal sume las zonas y vuelva a calcular los porcentajes. `minutos_vi` solo toma los valores 10, 20, 30, 40, 50, 60 y 70 (1.518, 491, 133, 79, 61, 29 y 60 zonas, en ese orden); el valor 70 queda fuera de las seis isócronas y la leyenda lo muestra como «> 60». `cluster` va de 0 a 4, con 199, 622, 1.049, 269 y 232 zonas por grupo.

Los 52 valores de `codigo_com` existen como `CUT` en `comunas.js`, y los nombres de `nom_comuna` coinciden con `NOM_COMUNA`.

### `comunas.js`

Cada comuna trae `NOM_COMUNA` (en mayúsculas), `CUT` (número) y `NOM_PROVIN`. El visor dibuja con esta capa los bordes punteados de todas las comunas y, al elegir una comuna, su contorno destacado y el encuadre del mapa. La lista del selector de comunas sale de `nom_comuna` en `resultados.js`.

### `isocronas.js`

Cada isócrona trae la propiedad `contour` con su tiempo en minutos (30, 45 o 60). Desde la versión 1.1.0 son las isócronas de StrokeAccessCL (OpenRouteService, perfil driving-car, desde sus 93 establecimientos del país), unidas por tiempo, recortadas al contorno de la RM y convertidas en bandas excluyentes; la aplicación no las recalcula.

### `hospitales.js`

Cada establecimiento trae `nombre`, `tipo` (`Hospital`, `Clínica` o `Instituto`: 38, 74 y 7), `comuna` (en mayúsculas) y `acv`. `acv` es verdadero en los 40 establecimientos con atención de ACV de StrokeAccessCL en la RM; seis de ellos (Clínica Alemana Chicureo, Clínica RedSalud Vitacura, Clínica Universidad de los Andes, Clínica RedSalud Santiago, Clínica Indisa Maipú y Clínica Bupa Santiago) no estaban en la planilla y se agregaron con las coordenadas de StrokeAccessCL y `fuente: "StrokeAccessCL"`. Solo los 21 de la base GRD traen además `f2019`, `f2020`, `f2021` y `fprom`, con las atenciones de ACV por año y su promedio. La ayuda de la aplicación dice que la lista viene de la planilla `Codigo_Hospital_RM`, con códigos DEIS, pero el archivo no guarda esos códigos.

### `censo2024.js`

Se agregó en la versión 1.1.0 a partir del Censo de Población y Vivienda 2024, que el INE publicó por manzana censal, con su cartografía, el 16 de diciembre de 2025. Las 66.873 manzanas de la RM (ciudades, pueblos y aldeas) se cruzaron con las isócronas de `isocronas.js`: cuando una isócrona corta una manzana, sus personas se reparten según la fracción de su área que queda dentro, y las bandas se acumulan. Los totales comunales de habitantes (`pob`) son los del Censo 2024.

El objeto trae `generado` (fecha del cálculo, 2026-12-07), `fuente`, `isocronas`, `bandas` (`[30,45,60]`), `rm` y `comunas` (con el `CUT` como clave). Cada uno de estos últimos trae `pob`, `per` y `p60` (habitantes, personas y personas de 60 años o más en manzanas) y las listas `c` y `a` con las personas y las personas de 60 años o más a 30, 45 y 60 minutos o menos. `zonas` guarda `[personas, personas de 60+]` para las 2.121 zonas censales de 2017 que tienen personas en manzanas, con el `geocodigo` como clave; su reparto sigue la superposición de áreas entre manzanas y zonas. `banda_zona.z` trae la banda de cada una de las 2.371 zonas (30, 45, 60 o 70 para más de 60): la banda donde vive al menos la mitad de sus personas, asignando cada manzana a la zona que contiene su punto interior, o, en las 386 zonas sin manzanas, la banda que cubre al menos la mitad de su superficie.

En la RM hay 7.400.741 habitantes y 7.059.040 viven en manzanas (95,4%); de ellos, 6.969.295 están a 30 minutos o menos de un establecimiento con ACV, 7.037.254 a 45 minutos o menos y 7.047.321 a 60 minutos o menos, las mismas cifras de la RM en StrokeAccessCL. Las personas de zonas rurales dispersas no tienen manzana, así que no entran en el cálculo: en San Pedro las manzanas reúnen a 933 de sus 11.108 habitantes. El código que hizo el cruce no está en el repositorio.

## English

This folder holds the four layers drawn by the viewer and the table of 2024 Census people by travel time. Each file is a single line of JavaScript of the form `window.DATA_<NAME>=<object>;`, which in the four layers is a GeoJSON `FeatureCollection`: it assigns the data to a global variable, so `index.html` loads it with a `<script>` tag and the page works without a data server. `scripts/validate-data.mjs` requires exactly that prefix and the final semicolon. For the general context, see the [project README](../README.md); section 7 of that README describes each field.

`index.html` loads the files in this order: `comunas.js`, `resultados.js`, `isocronas.js`, `hospitales.js` and `censo2024.js`.

| File | Size | Global variable | Content |
|---|---|---|---|
| `resultados.js` | 1.6 MB | `window.DATA_RESULTADOS` | 2,371 census zones of the Metropolitan Region with their indicators (2,327 `Polygon` and 44 `MultiPolygon`). |
| `comunas.js` | 118 KB | `window.DATA_COMUNAS` | 52 municipality boundaries (`Polygon`) in 6 provinces. |
| `isocronas.js` | 229 KB | `window.DATA_ISOCRONAS` | 3 driving-time bands (`MultiPolygon`): up to 30, 30 to 45 and 45 to 60 minutes, taken from StrokeAccessCL. |
| `hospitales.js` | 24 KB | `window.DATA_HOSPITALES` | 119 hospital-level facilities (`Point`). |
| `censo2024.js` | 96 KB | `window.DATA_CENSO2024` | 2024 Census people by travel time in the RM, in the 52 municipalities and in 2,121 census zones, and the time band of each zone (an object, not GeoJSON). |

According to the application's help text, the layers come from Garrido Delgado's thesis (2023): the spatial microsimulation combines the 2017 Census and the 2022 CASEN survey with the R package `rakeR`, the clustering uses `scikit-learn` K-Means with five groups, and the isochrones were computed with ORS Tools and OpenRouteService over the BCN road network, starting from the 21 hospitals in the 2019-2021 DRG dataset. The repository does not include the code that produced these files, so they cannot be recomputed from here.

### `resultados.js`

Each census zone carries 14 properties with no null values. `geocodigo`, `nom_comuna` (upper case) and `codigo_com` are strings; the rest are numbers. The percentages `P_AB`, `P_DB_Diabe` and `P_HT` are computed over the population aged 30 or older, and the counts `FonasaAoB`, `Diabetes` and `Hipertensi` let the municipality summary add up the zones and recompute the percentages. `minutos_vi` only takes the values 10, 20, 30, 40, 50, 60 and 70 (1,518, 491, 133, 79, 61, 29 and 60 zones, in that order); the value 70 lies beyond the six isochrones and the legend shows it as "> 60". `cluster` goes from 0 to 4, with 199, 622, 1,049, 269 and 232 zones per group.

All 52 `codigo_com` values exist as `CUT` in `comunas.js`, and the `nom_comuna` names match `NOM_COMUNA`.

### `comunas.js`

Each municipality carries `NOM_COMUNA` (upper case), `CUT` (a number) and `NOM_PROVIN`. The viewer uses this layer to draw the dashed borders of all municipalities and, when a municipality is selected, its highlighted outline and the map framing. The list in the municipality selector comes from `nom_comuna` in `resultados.js`.

### `isocronas.js`

Each isochrone carries the `contour` property with its time in minutes (30, 45 or 60). Since version 1.1.0 they are the StrokeAccessCL isochrones (OpenRouteService, driving-car profile, from its 93 facilities in the country), merged by time, clipped to the RM boundary and turned into exclusive bands; the application does not recompute them.

### `hospitales.js`

Each facility carries `nombre`, `tipo` (`Hospital`, `Clínica` or `Instituto`: 38, 74 and 7), `comuna` (upper case) and `acv`. `acv` is true for the 40 facilities with stroke care from StrokeAccessCL in the RM; six of them (Clínica Alemana Chicureo, Clínica RedSalud Vitacura, Clínica Universidad de los Andes, Clínica RedSalud Santiago, Clínica Indisa Maipú and Clínica Bupa Santiago) were not in the spreadsheet and were added with the StrokeAccessCL coordinates and `fuente: "StrokeAccessCL"`. Only the 21 of the DRG dataset also carry `f2019`, `f2020`, `f2021` and `fprom`, with the stroke admissions per year and their mean. The application's help text says that the list comes from the `Codigo_Hospital_RM` spreadsheet, with DEIS codes, but the file does not store those codes.

### `censo2024.js`

Added in version 1.1.0 from the 2024 Population and Housing Census, which INE published by census block, with its cartography, on 16 December 2025. The 66,873 census blocks of the RM (cities, towns and villages) were overlaid on the isochrones of `isocronas.js`: when an isochrone cuts a block, its people are split by the share of its area inside, and the bands are cumulative. The municipal inhabitant totals (`pob`) are those of the 2024 Census.

The object holds `generado` (date of the calculation, 2026-12-07), `fuente`, `isocronas`, `bandas` (`[30,45,60]`), `rm` and `comunas` (keyed by `CUT`). Each of the latter holds `pob`, `per` and `p60` (inhabitants, people and people aged 60 or older in census blocks) and the lists `c` and `a` with the people and the people aged 60 or older within 30, 45 and 60 minutes. `zonas` stores `[people, people aged 60+]` for the 2,121 census zones from 2017 that have people in census blocks, keyed by `geocodigo`; their split follows the area overlay between blocks and zones. `banda_zona.z` holds the band of each of the 2,371 zones (30, 45, 60, or 70 for more than 60): the band where at least half of its people live, assigning each block to the zone that contains its interior point, or, in the 386 zones without blocks, the band covering at least half of its area.

The RM has 7,400,741 inhabitants and 7,059,040 live in census blocks (95.4%); of them, 6,969,295 are within 30 minutes of a stroke facility, 7,037,254 within 45 minutes and 7,047,321 within 60 minutes, the same RM figures as in StrokeAccessCL. People in scattered rural areas have no block, so they are not part of the calculation: in San Pedro, blocks hold 933 of its 11,108 inhabitants. The code that did the overlay is not in the repository.
