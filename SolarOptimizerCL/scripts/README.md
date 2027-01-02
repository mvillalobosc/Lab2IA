# scripts

[Español](#español) · [English](#english)

## Español

Scripts que arman los datos y la app. Todos se corren con Python 3 (`python3 -I`, sin paquetes externos) desde la carpeta del proyecto. Lo habitual es solo `sh scripts/construir.sh`; el resto sirve para rehacer los datos cuando cambian las tarifas, el clima o los límites.

| Script | Qué hace | Entradas | Salida |
|---|---|---|---|
| `construir.sh` | Reconstruye `index.html` llamando a `build_app.py`. No usa internet ni npm. | `src/`, `build/`, `vendor/` | `index.html` |
| `build_app.py` | Junta en un solo archivo la plantilla, las hojas de estilo con la fuente Lexend en base64, Chart.js 4.6.3 y Leaflet 1.9.4 (de `vendor/`, con sus avisos de licencia), los límites comunales, los datos, el motor, los textos y la interfaz con sus módulos (mapa, sistema y cuadrícula de tamaños). Escapa `</script` dentro de cada bloque. | `src/`, `build/`, `vendor/` | `index.html` |
| `build_limites.py` | Simplifica los límites comunales con Douglas-Peucker, con una tolerancia que crece con el tamaño de la comuna (de 5 a 400 m), y los codifica como polilíneas. Al terminar comprueba la codificación y compara, en puntos al azar, la comuna que asigna la app con la de los límites originales. | `comunasGeo.json` del paquete npm `comunas-chile-mjt-promesa` 1.0.1 (capa de comunas de la BCN), `data/comunas.json` | `build/limites.js` |
| `build_datos.py` | Junta comunas, tarifas, perfiles y parámetros en un solo objeto. Usa las coordenadas de la localidad de cada comuna con que se calculó el clima. | `data/*.json`, `src/data/generated.json` del proyecto energia-chile | `build/datos.js` |
| `build_horario.py` | Descarga de NASA POWER las series horarias reales de 2025 (radiación global y difusa, temperatura a 2 m) en las coordenadas de cada comuna y las codifica en base64. Las comunas con la misma serie la comparten. | API horaria de NASA POWER, `build/datos.js` | `build/horario.js` |
| `build_comunas.py` | Arma la lista de comunas con sus códigos y centroides y le une la climatología NASA POWER 2001-2025. | carpeta `data/` del paquete npm `react-chile-map` 0.2.1, `src/data/generated.json` de energia-chile | `data/comunas.json` |
| `build_tarifas.py` | Arma los conjuntos tarifarios por comuna, netos, con la calidad de cada cargo, y estima los cargos que faltan con relaciones del pliego de Enel y de CGE. | lectura de pliegos de energia-chile (un JSON por distribuidora y su `comunas.json`), cargos de potencia de CGE de tarifa-electrica-chile, `data/comunas.json` | `data/tarifas.json` |
| `build_perfiles.py` | Promedia cada perfil de 15 minutos por mes, tipo de día y hora y lo normaliza a 1 kW medio, sin guardar el nombre de la empresa ni su potencia. | perfiles de la app Shiny anterior (no se distribuyen) | `data/perfiles.json` |

Los insumos de `build_datos.py`, `build_comunas.py`, `build_tarifas.py` y `build_perfiles.py` no vienen en el repositorio: energia-chile (licencia ISC) y tarifa-electrica-chile son repositorios públicos, y los perfiles originales son de empresas reales. Por eso `data/` y `build/` se versionan ya procesados.

Ejemplo, para rehacer los límites y después la app:

```
python3 -I scripts/build_limites.py ruta/a/comunasGeo.json data/comunas.json build/limites.js
sh scripts/construir.sh
```

## English

Scripts that build the data and the app. All of them run with Python 3 (`python3 -I`, without external packages) from the project folder. Usually only `sh scripts/construir.sh` is needed; the rest rebuild the data when tariffs, climate or boundaries change.

| Script | What it does | Inputs | Output |
|---|---|---|---|
| `construir.sh` | Rebuilds `index.html` by calling `build_app.py`. It uses no internet or npm. | `src/`, `build/`, `vendor/` | `index.html` |
| `build_app.py` | Joins into one file the template, the style sheets with the Lexend font in base64, Chart.js 4.6.3 and Leaflet 1.9.4 (from `vendor/`, with their licence notices), the municipal boundaries, the data, the engine, the texts and the interface with its modules (map, system and size grid). It escapes `</script` inside each block. | `src/`, `build/`, `vendor/` | `index.html` |
| `build_limites.py` | Simplifies the municipal boundaries with Douglas-Peucker, with a tolerance that grows with the size of the municipality (from 5 to 400 m), and encodes them as polylines. At the end it checks the encoding and compares, on random points, the municipality assigned by the app with the one from the original boundaries. | `comunasGeo.json` from the npm package `comunas-chile-mjt-promesa` 1.0.1 (BCN municipal layer), `data/comunas.json` | `build/limites.js` |
| `build_datos.py` | Joins municipalities, tariffs, profiles and parameters into one object. It uses the coordinates of the locality of each municipality for which the climate was computed. | `data/*.json`, `src/data/generated.json` from the energia-chile project | `build/datos.js` |
| `build_horario.py` | Downloads the real hourly 2025 series (global and diffuse irradiance, temperature at 2 m) from NASA POWER at the coordinates of each municipality and encodes them in base64. Municipalities with the same series share it. | NASA POWER hourly API, `build/datos.js` | `build/horario.js` |
| `build_comunas.py` | Builds the list of municipalities with their codes and centroids and joins the NASA POWER 2001-2025 climatology. | `data/` folder of the npm package `react-chile-map` 0.2.1, `src/data/generated.json` from energia-chile | `data/comunas.json` |
| `build_tarifas.py` | Builds the tariff sets by municipality, before VAT, with the quality of each charge, and estimates the missing charges with ratios from the Enel and CGE schedules. | energia-chile schedule extraction (one JSON per company and its `comunas.json`), CGE power charges from tarifa-electrica-chile, `data/comunas.json` | `data/tarifas.json` |
| `build_perfiles.py` | Averages each 15-minute profile by month, day type and hour and normalises it to a mean of 1 kW, without keeping the company name or its power. | profiles of the previous Shiny app (not distributed) | `data/perfiles.json` |

The inputs of `build_datos.py`, `build_comunas.py`, `build_tarifas.py` and `build_perfiles.py` are not in the repository: energia-chile (ISC licence) and tarifa-electrica-chile are public repositories, and the original profiles belong to real companies. That is why `data/` and `build/` are versioned already processed.

Example, to rebuild the boundaries and then the app:

```
python3 -I scripts/build_limites.py path/to/comunasGeo.json data/comunas.json build/limites.js
sh scripts/construir.sh
```
