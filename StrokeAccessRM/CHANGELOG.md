# Changelog

[Español](#español) · [English](#english)

## Español

Este archivo registra los cambios relevantes de StrokeAccessRM. El formato sigue [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) y el proyecto usa versionado semántico.

### [1.1.0] - 2026-12-07

#### Agregado

- Población del Censo 2024 (INE, publicada por manzana el 16-12-2025) según el tiempo de viaje al establecimiento con ACV más cercano, en `data/censo2024.js`: personas y personas de 60 años o más a 10, 20, 30, 40, 50 y 60 minutos o menos para la RM, las 52 comunas y 2.121 zonas censales.
- Tarjeta de resumen de toda la RM visible al abrir, con una barra por banda de tiempo y una tabla de valores acumulados, y aviso de qué parte de los habitantes vive en manzanas censales.
- Diferencia en puntos porcentuales de cada comuna con la RM en FONASA A/B, diabetes e hipertensión.
- Personas del Censo 2024 en el popup de cada zona y en la consulta de un punto, y enlace «Cómo llegar» en los establecimientos.
- Letra Atkinson Hyperlegible Next y logo del DIINF guardados en la carpeta, para no depender de internet.
- Comprobaciones de `data/censo2024.js`, de la letra y del logo en `scripts/validate-data.mjs`.

#### Cambiado

- Red e isócronas iguales a las de StrokeAccessCL: los 40 establecimientos con atención de ACV de la RM llevan pin rojo (antes, los 21 de la base GRD, que siguen mostrando sus egresos), se agregaron seis clínicas que no estaban en la planilla (119 establecimientos) y las isócronas son las de 30, 45 y 60 minutos de StrokeAccessCL, en vez de las seis bandas de 10 minutos del estudio. Las personas por tiempo de viaje se recalcularon con esas isócronas y coinciden con las de la RM en StrokeAccessCL. El indicador «Minutos a hospital» de cada zona es ahora la banda donde vive la mayoría de sus personas. Las bandas usan los colores de StrokeAccessCL; los tipos de establecimiento pasaron a azul, violeta y rosado, y el contorno de la comuna a tinta oscura, para no confundirse con ellas.
- Diseño igual al de StrokeAccessCL: encabezado blanco con el logo, panel fijo de cuatro pasos, leyenda abajo a la derecha del mapa y, en el teléfono, mapa arriba y panel debajo, en lugar del panel flotante que se deslizaba.
- Leyendas con unidades y rangos escritos («34,78% o menos», «10 a 20 min») y números en el formato de cada idioma.
- Colores de los cinco grupos de clustering y de los tres tipos de establecimiento reemplazados por paletas validadas para daltonismo; los 21 establecimientos con ACV llevan un pin rojo. La rampa roja de diabetes se cambió por una de un solo tono con saltos de luminosidad parejos, porque sus tonos más oscuros casi no se distinguían; las demás rampas de indicadores y sus cortes siguen siendo los del estudio.
- El resumen comunal ya no muestra el promedio simple de minutos de sus zonas: la tabla de personas por tiempo de viaje lo reemplaza, porque pondera por población.
- La consulta de un punto muestra la banda de tiempo del estudio («10 min o menos», «entre 10 y 20 min») en vez de un valor de minutos que era el límite superior de esa banda.
- Interruptores, botones de alternancia y diálogos accesibles por teclado (`role="switch"`, `aria-pressed`, Escape y foco controlado).
- La documentación tiene ahora un README bilingüe en cada carpeta (`assets/`, `data/`, `lib/` y `scripts/`).
- La documentación dejó de mencionar flujos de GitHub Actions, plantillas de GitHub y archivos `.gitignore` o `.nojekyll` dentro de esta carpeta, porque no forman parte de ella. La entrada 1.0.0 se corrigió por el mismo motivo.

#### Corregido

- Coordenadas de la Clínica Indisa, el Hospital Militar y la Clínica Hospital del Profesor, que en la planilla del DEIS no calzaban con su dirección (la del Profesor quedaba en La Florida y no en Estación Central). Las isócronas de cuatro establecimientos de StrokeAccessCL con coordenadas corregidas siguen calculadas desde su ubicación antigua hasta que se recalculen.
- La consulta de un punto leía el tiempo de la zona censal completa, que es un solo valor por zona. En zonas grandes de cerro, como una de Lo Barnechea, un punto del borde urbano a 20 o 30 minutos aparecía con más de 60. Ahora el tiempo se lee en el punto con las isócronas, y si la zona figura con otra banda la app lo dice.
- Al cambiar de comuna varias veces seguidas (por ejemplo, con las flechas del teclado) el mapa podía quedar fuera de la comuna elegida.
- Los textos de la interfaz ya no usan rayas largas ni flechas decorativas.

### [1.0.0] - 2026-07-13

#### Agregado

- Visor estático en Leaflet para 2.371 zonas censales de la Región Metropolitana de Santiago.
- Indicadores de FONASA A/B, diabetes, hipertensión, adulto mayor, tiempo de viaje y clustering.
- Selección de comunas y resúmenes agregados para 52 comunas.
- Red asistencial con 113 hospitales, clínicas e institutos.
- Resaltado de 21 hospitales asociados a la atención de ACV isquémico en los registros GRD analizados.
- Isócronas de tiempo de viaje de 10 a 60 minutos.
- Búsqueda de direcciones, geolocalización del navegador, consultas de punto en polígono y cálculo del establecimiento más cercano.
- Interfaz en español, inglés y portugués.
- Copias locales de Leaflet y Leaflet.markercluster.
- Script de validación de datos (`scripts/validate-data.mjs`), capturas de pantalla y documentación bilingüe.

## English

This file records the notable changes to StrokeAccessRM. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses semantic versioning.

### [1.1.0] - 2026-12-07

#### Added

- 2024 Census population (INE, published by census block on 16-12-2025) by travel time to the nearest stroke facility, in `data/censo2024.js`: people and people aged 60 or older within 10, 20, 30, 40, 50 and 60 minutes for the RM, the 52 municipalities and 2,121 census zones.
- Summary card of the whole RM shown on opening, with a bar by travel-time band and a table of cumulative values, and a note on the share of inhabitants living in census blocks.
- Difference in percentage points between each municipality and the RM for FONASA A/B, diabetes and hypertension.
- 2024 Census people in each zone pop-up and in the point query, and a "Directions" link for facilities.
- Atkinson Hyperlegible Next typeface and DIINF logo stored in the folder, so the app does not depend on the internet for them.
- Checks of `data/censo2024.js`, the typeface and the logo in `scripts/validate-data.mjs`.

#### Changed

- Network and isochrones the same as in StrokeAccessCL: the 40 facilities with stroke care in the RM carry a red pin (before, the 21 of the DRG dataset, which still show their discharges), six clinics missing from the spreadsheet were added (119 facilities), and the isochrones are the 30, 45 and 60 minute ones of StrokeAccessCL instead of the study's six 10 minute bands. People by travel time were recomputed with those isochrones and match the RM figures in StrokeAccessCL. The «Minutes to hospital» indicator of each zone is now the band where most of its people live. The bands use the StrokeAccessCL colours; facility types moved to blue, violet and pink, and the comuna outline to dark ink, so they are not confused with them.
- Same design as StrokeAccessCL: white header with the logo, fixed four-step panel, legend at the bottom right of the map and, on phones, the map on top and the panel below, instead of the floating panel that slid in.
- Legends with written units and ranges ("34.78% or less", "10 to 20 min") and numbers in each language's format.
- Colours of the five clustering groups and the three facility types replaced by palettes validated for colour-vision deficiency; the 21 stroke facilities carry a red pin. The red diabetes ramp was replaced by a single-hue ramp with even lightness steps, because its darkest steps were nearly indistinguishable; the other indicator ramps and their breaks are still those of the study.
- The municipality summary no longer shows the simple average of its zones' minutes: the table of people by travel time replaces it, because it is weighted by population.
- The point query shows the study's travel-time band ("10 min or less", "between 10 and 20 min") instead of a minute value that was the upper limit of that band.
- Switches, toggle buttons and dialogs accessible by keyboard (`role="switch"`, `aria-pressed`, Escape and managed focus).
- The documentation now has a bilingual README in each folder (`assets/`, `data/`, `lib/` and `scripts/`).
- The documentation no longer mentions GitHub Actions workflows, GitHub templates or `.gitignore` and `.nojekyll` files inside this folder, because they are not part of it. The 1.0.0 entry was corrected for the same reason.

#### Fixed

- Coordinates of Clínica Indisa, Hospital Militar and Clínica Hospital del Profesor, which in the DEIS table did not match their address (the Profesor sat in La Florida instead of Estación Central). The isochrones of four StrokeAccessCL facilities with corrected coordinates are still computed from their old location until they are recomputed.
- The point query read the time of the whole census zone, which is a single value per zone. In large hillside zones, such as one in Lo Barnechea, a point on the urban edge 20 or 30 minutes away appeared as more than 60. The time is now read at the point with the isochrones, and the app says so when the zone has a different band.
- Changing municipality several times in a row (for example, with the keyboard arrows) could leave the map outside the selected municipality.
- Interface texts no longer use em dashes or decorative arrows.

### [1.0.0] - 2026-07-13

#### Added

- Static Leaflet viewer for 2,371 census zones in the Santiago Metropolitan Region.
- FONASA A/B, diabetes, hypertension, older-adult, travel-time, and clustering indicators.
- Municipality selection and aggregated summaries for 52 municipalities.
- Healthcare network with 113 hospitals, clinics, and institutes.
- Highlighting of 21 hospitals associated with ischaemic stroke care in the analysed DRG records.
- Travel-time isochrones from 10 to 60 minutes.
- Address search, browser geolocation, point-in-polygon queries, and nearest-facility calculations.
- Spanish, English, and Portuguese interface.
- Local copies of Leaflet and Leaflet.markercluster.
- Data validation script (`scripts/validate-data.mjs`), screenshots, and bilingual documentation.
