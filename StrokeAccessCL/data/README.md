# data

[Español](#español) · [English](#english)

## Español

Esta carpeta trae los datos que la aplicación carga al abrir. Cada archivo `.js` asigna un objeto a una variable global de `window`, de modo que `index.html` los carga con etiquetas `<script>` y la página funciona sin un servidor de datos. Los tres archivos `.csv` son tablas para revisar las cifras fuera de la app, que no los carga. Para el contexto general, revisa el [README del proyecto](../README.md).

`index.html` carga los cinco archivos `.js` en este orden, antes de `js/clave.js`, `js/i18n.js` y `js/app.js`:

| Archivo | Tamaño | Variable global | Contenido |
|---|---|---|---|
| `establecimientos.js` | 23 KB | `window.ESTABLISHMENTS` | Arreglo con los 93 establecimientos con atención de ACV, repartidos en 16 regiones y 67 comunas. |
| `regiones.js` | 32 KB | `window.REGIONES` | GeoJSON `FeatureCollection` con las 16 regiones de Chile. |
| `comunas.js` | 930 KB | `window.COMUNAS` | GeoJSON `FeatureCollection` con las 345 comunas de Chile. |
| `isocronas.js` | 18 MB | `window.ISOCRONAS` | Coberturas en auto de 30, 45 y 60 minutos de 89 de los 93 establecimientos (faltan 20, 21, 28 y 31, con coordenadas corregidas). |
| `cobertura.js` | 64 KB | `window.COBERTURA` | Población (Censo 2024) y superficie a 30, 45 y 60 minutos para el país, cada región, cada comuna y cada establecimiento. |

Según la ayuda de la aplicación, los establecimientos vienen de las planillas georreferenciadas del proyecto, con coordenadas depuradas, y los límites administrativos vienen de la cartografía oficial de comunas y regiones con códigos CUT. El repositorio no incluye scripts que generen `establecimientos.js`, `regiones.js` ni `comunas.js`.

### `establecimientos.js`

Cada registro tiene diez campos:

| Campo | Contenido |
|---|---|
| `code` | Código del establecimiento (por ejemplo, `101100`). |
| `name` | Nombre del establecimiento. |
| `lat`, `lon` | Coordenadas en WGS84. |
| `comuna`, `provincia`, `region` | Nombres de la comuna, la provincia y la región. |
| `cod_comuna` | Código CUT de la comuna; debe existir en `comunas.js`. |
| `codregion` | Código de la región; debe existir en `regiones.js`. |
| `id` | Identificador interno único, de 1 a 93. Es la clave que usan `isocronas.js`, `cobertura.js`, el estado de `js/app.js`, la caché del navegador (`iso_<id>`) y la columna `id` del CSV que descarga la app. |

`generar_isocronas.mjs` lee este archivo quitando el prefijo `window.ESTABLISHMENTS=` y el punto y coma final, así que el contenido debe seguir siendo JSON válido. En diciembre de 2026 se corrigieron nombres de provincia y una comuna para que coincidan con la división vigente: Diguillín (antes «Ñuble»), Biobío, Chiloé, Última Esperanza y Los Ángeles. El 7 de diciembre de 2026 se corrigieron además las coordenadas de cuatro establecimientos de la RM que estaban en otro lugar, con la posición de la planilla del DEIS, que calza con su dirección: 20 (Clínica Alemana La Dehesa), 21 (Hospital Clínico Fach), 28 (Hospital Clínico U. de Chile) y 31 (Hospital Clínico UC Christus, que además pasó de Recoleta a Santiago).

### `regiones.js` y `comunas.js`

Las 16 regiones tienen las propiedades `codregion` y `Region`. Las 345 comunas (52 de ellas en la Región Metropolitana) tienen `cod_comuna`, `codregion`, `Comuna`, `Provincia` y `Region`. En los dos archivos hay geometrías `Polygon` y `MultiPolygon`. La aplicación usa `regiones.js` para llenar el selector de regiones y encuadrar el mapa en la región elegida, y usa `comunas.js` para llenar el selector de comunas (todas las de la región, agrupadas por provincia), encuadrar y dibujar el contorno de la comuna elegida y saber en qué comuna cae un punto consultado. La comuna de Antártica no tiene polígono.

En diciembre de 2026 se corrigió la propiedad `Provincia` de 14 comunas, sin tocar las geometrías: Camiña, Colchane, Huara, Pica y Pozo Almonte pasan a Tamarugal (antes figuraban en Iquique), las nueve comunas de Diguillín dejan de figurar como «Ñuble», y se corrigieron las tildes de Biobío, Chiloé, Última Esperanza, Los Álamos y Los Ángeles.

### `isocronas.js`

El archivo tiene dos líneas de comentario y una línea de datos. La variable `window.ISOCRONAS` es un objeto cuyas claves son los `id` de los establecimientos (89 de los 93; faltan `"20"`, `"21"`, `"28"` y `"31"`, que se sacaron al corregir sus coordenadas); cada una trae las claves `"30"`, `"45"` y `"60"` con una geometría GeoJSON `Polygon` en coordenadas `[lon, lat]` redondeadas a cuatro decimales. En total hay 267 polígonos. El encabezado indica que el archivo se descargó desde la propia aplicación y que las coberturas se calcularon con OpenRouteService, perfil `driving-car`.

El archivo pesa 18 MB y el navegador tiene que descargarlo entero para abrir la página. Si falta o le faltan establecimientos, la aplicación calcula en vivo lo que falta con OpenRouteService y lo guarda en el navegador. Para regenerarlo hay dos caminos, que el README del proyecto explica en la sección 13.3: descargarlo desde la ventana de ayuda cuando están todas las coberturas o correr `generar_isocronas.mjs`, que lo escribe aquí. Si cambia, hay que recalcular `cobertura.js`.

### `cobertura.js`

El archivo tiene cuatro líneas de comentario y una línea de datos. `window.COBERTURA` trae `generado` (fecha del cálculo), `fuente` (origen de cada dato y método) y cuatro niveles: `nacional`, `regiones` (por `codregion`), `comunas` (por `cod_comuna`) y `establecimientos` (por `id`). Los campos de cada área son:

| Campo | Contenido |
|---|---|
| `pob_total` | Población total del Censo 2024. |
| `per` | Personas que viven en manzanas censales. La población rural dispersa no está en las manzanas. |
| `p60` | De ellas, las personas de 60 años o más. |
| `c30`, `c45`, `c60` | Personas en manzanas a 30, 45 o 60 minutos o menos de algún establecimiento. |
| `ter30`, `ter45`, `ter60` | Porcentaje de la superficie a 30, 45 o 60 minutos o menos. |
| `area_km2`, `n_est` | Superficie del área y número de establecimientos que tiene. |
| `hta`, `dm` | Solo en regiones y en el país: porcentaje con hipertensión y con diabetes en tratamiento (CASEN 2022, tabla A.6 de la memoria). |

Los establecimientos traen `c30`, `c45` y `c60` y la superficie de sus isócronas (`km2_30`, `km2_45` y `km2_60`), calculados solo con sus propias isócronas. Las 11 comunas sin manzanas censales tienen `per` igual a cero. La sección 13.4 del README del proyecto explica el cálculo.

### Tablas `.csv`

Las tres tablas usan UTF-8 con BOM, para que Excel muestre bien las tildes, y punto decimal.

| Archivo | Filas | Columnas |
|---|---|---|
| `cobertura_regiones_censo2024.csv` | 16 regiones, de norte a sur | `codregion`, `region`, `poblacion_censo2024`, `personas_en_manzanas`, `personas_hasta_30min` a `personas_hasta_60min`, `pct_hasta_30min` a `pct_hasta_60min`, `pct_superficie_30min` a `pct_superficie_60min`, `superficie_km2`, `pct_60_o_mas`, `hipertension_casen2022`, `diabetes_casen2022`, `establecimientos`, `memoria_pct_hasta_45min` y `memoria_pct_superficie_45min` (tabla 5.2 de la memoria, Censo 2017). |
| `cobertura_comunas_censo2024.csv` | 345 comunas | `cod_comuna`, `comuna`, `provincia`, `region`, `poblacion_censo2024`, `personas_en_manzanas`, `personas_hasta_30min` a `personas_hasta_60min`, `pct_hasta_30min` a `pct_hasta_60min` (vacíos en las comunas sin manzanas), `pct_superficie_30min` a `pct_superficie_60min`, `superficie_km2` y `establecimientos`. Es el mismo archivo que descarga la ayuda de la app. |
| `cobertura_establecimientos_censo2024.csv` | 89 establecimientos (faltan los 4 con coordenadas corregidas) | `id`, `codigo`, `nombre`, `comuna`, `region`, `personas_hasta_30min` a `personas_hasta_60min` y `km2_30min` a `km2_60min`, con las isócronas de cada uno. |

## English

This folder holds the data that the application loads when it opens. Each `.js` file assigns an object to a global `window` variable, so `index.html` loads them through `<script>` tags and the page works without a data server. The three `.csv` files are tables for checking the figures outside the application, which does not load them. For the general context, see the [project README](../README.md).

`index.html` loads the five `.js` files in this order, before `js/clave.js`, `js/i18n.js` and `js/app.js`:

| File | Size | Global variable | Content |
|---|---|---|---|
| `establecimientos.js` | 23 KB | `window.ESTABLISHMENTS` | Array with the 93 stroke-care facilities, spread over 16 regions and 67 communes. |
| `regiones.js` | 32 KB | `window.REGIONES` | GeoJSON `FeatureCollection` with the 16 regions of Chile. |
| `comunas.js` | 930 KB | `window.COMUNAS` | GeoJSON `FeatureCollection` with the 345 communes of Chile. |
| `isocronas.js` | 18 MB | `window.ISOCRONAS` | 30, 45 and 60 minute driving coverage for 89 of the 93 facilities (20, 21, 28 and 31, with corrected coordinates, are missing). |
| `cobertura.js` | 64 KB | `window.COBERTURA` | Population (2024 Census) and land within 30, 45 and 60 minutes for the country, each region, each commune and each facility. |

According to the application's help text, the facilities come from the project's georeferenced spreadsheets, with cleaned coordinates, and the administrative boundaries come from the official cartography of communes and regions with CUT codes. The repository includes no scripts that generate `establecimientos.js`, `regiones.js` or `comunas.js`.

### `establecimientos.js`

Each record has ten fields:

| Field | Content |
|---|---|
| `code` | Facility code (for example, `101100`). |
| `name` | Facility name. |
| `lat`, `lon` | WGS84 coordinates. |
| `comuna`, `provincia`, `region` | Names of the commune, province and region. |
| `cod_comuna` | CUT code of the commune; it must exist in `comunas.js`. |
| `codregion` | Region code; it must exist in `regiones.js`. |
| `id` | Unique internal identifier, from 1 to 93. It is the key used by `isocronas.js`, `cobertura.js`, the state in `js/app.js`, the browser cache (`iso_<id>`) and the `id` column of the CSV downloaded from the application. |

`generar_isocronas.mjs` reads this file by removing the `window.ESTABLISHMENTS=` prefix and the final semicolon, so the content must remain valid JSON. In December 2026 some province names and one commune name were corrected to match the current division: Diguillín (formerly "Ñuble"), Biobío, Chiloé, Última Esperanza and Los Ángeles. On 7 December 2026 the coordinates of four RM facilities that were placed elsewhere were also corrected, using the position from the DEIS spreadsheet, which matches their address: 20 (Clínica Alemana La Dehesa), 21 (Hospital Clínico Fach), 28 (Hospital Clínico U. de Chile) and 31 (Hospital Clínico UC Christus, which also moved from Recoleta to Santiago).

### `regiones.js` and `comunas.js`

The 16 regions have the properties `codregion` and `Region`. The 345 communes (52 of them in the Santiago Metropolitan Region) have `cod_comuna`, `codregion`, `Comuna`, `Provincia` and `Region`. Both files contain `Polygon` and `MultiPolygon` geometries. The application uses `regiones.js` to fill the region selector and frame the map on the selected region, and it uses `comunas.js` to fill the commune selector (every commune of the region, grouped by province), frame and outline the selected commune and find the commune of a queried point. The Antártica commune has no polygon.

In December 2026 the `Provincia` property of 14 communes was corrected without touching the geometries: Camiña, Colchane, Huara, Pica and Pozo Almonte move to Tamarugal (they were listed under Iquique), the nine communes of Diguillín are no longer listed as "Ñuble", and the accents of Biobío, Chiloé, Última Esperanza, Los Álamos and Los Ángeles were fixed.

### `isocronas.js`

The file has two comment lines and one data line. The `window.ISOCRONAS` variable is an object whose keys are the facility `id` values (89 of the 93; `"20"`, `"21"`, `"28"` and `"31"` were removed when their coordinates were corrected); each one holds the keys `"30"`, `"45"` and `"60"` with a GeoJSON `Polygon` geometry in `[lon, lat]` coordinates rounded to four decimals. There are 267 polygons in total. The header states that the file was downloaded from the application itself and that the coverage was computed with OpenRouteService, `driving-car` profile.

The file weighs 18 MB and the browser has to download all of it to open the page. If it is missing or lacks facilities, the application computes the missing coverage live with OpenRouteService and stores it in the browser. There are two ways to regenerate it, described in section 13.3 of the project README: download it from the help window once all coverages are available, or run `generar_isocronas.mjs`, which writes it here. If it changes, `cobertura.js` must be recomputed.

### `cobertura.js`

The file has four comment lines and one data line. `window.COBERTURA` holds `generado` (calculation date), `fuente` (origin of each datum and method) and four levels: `nacional`, `regiones` (by `codregion`), `comunas` (by `cod_comuna`) and `establecimientos` (by `id`). The fields of each area are:

| Field | Content |
|---|---|
| `pob_total` | Total 2024 Census population. |
| `per` | People living in census blocks. The scattered rural population is not in the blocks. |
| `p60` | Among them, people aged 60 or older. |
| `c30`, `c45`, `c60` | People in blocks within 30, 45 or 60 minutes of some facility. |
| `ter30`, `ter45`, `ter60` | Percentage of the land within 30, 45 or 60 minutes. |
| `area_km2`, `n_est` | Area of the territory and its number of facilities. |
| `hta`, `dm` | Regions and country only: percentage with hypertension and with diabetes under treatment (CASEN 2022, table A.6 of the thesis). |

Facilities carry `c30`, `c45` and `c60` and the area of their isochrones (`km2_30`, `km2_45` and `km2_60`), computed with their own isochrones only. The 11 communes without census blocks have `per` equal to zero. Section 13.4 of the project README explains the calculation.

### `.csv` tables

The three tables use UTF-8 with BOM, so Excel shows accented letters correctly, and a decimal point.

| File | Rows | Columns |
|---|---|---|
| `cobertura_regiones_censo2024.csv` | 16 regions, north to south | `codregion`, `region`, `poblacion_censo2024`, `personas_en_manzanas`, `personas_hasta_30min` to `personas_hasta_60min`, `pct_hasta_30min` to `pct_hasta_60min`, `pct_superficie_30min` to `pct_superficie_60min`, `superficie_km2`, `pct_60_o_mas`, `hipertension_casen2022`, `diabetes_casen2022`, `establecimientos`, `memoria_pct_hasta_45min` and `memoria_pct_superficie_45min` (table 5.2 of the thesis, 2017 Census). |
| `cobertura_comunas_censo2024.csv` | 345 communes | `cod_comuna`, `comuna`, `provincia`, `region`, `poblacion_censo2024`, `personas_en_manzanas`, `personas_hasta_30min` to `personas_hasta_60min`, `pct_hasta_30min` to `pct_hasta_60min` (empty for communes without blocks), `pct_superficie_30min` to `pct_superficie_60min`, `superficie_km2` and `establecimientos`. It is the same file that the application's help window downloads. |
| `cobertura_establecimientos_censo2024.csv` | 89 facilities (the 4 with corrected coordinates are missing) | `id`, `codigo`, `nombre`, `comuna`, `region`, `personas_hasta_30min` to `personas_hasta_60min` and `km2_30min` to `km2_60min`, with each facility's own isochrones. |
