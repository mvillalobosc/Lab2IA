# scripts

[Español](#español) · [English](#english)

## Español

Esta carpeta tiene el único script de desarrollo del proyecto. No forma parte de la aplicación que ve el usuario: sirve para revisar los datos antes de publicar un cambio. Para el contexto general, revisa el [README del proyecto](../README.md).

### `validate-data.mjs`

El script solo lee archivos y no escribe nada. Necesita Node.js 20.11 o superior, porque ubica la carpeta del proyecto con `import.meta.dirname`, y usa únicamente módulos de Node (`node:fs`, `node:path` y `node:process`), así que no hay que instalar paquetes. Se puede correr desde cualquier carpeta:

```bash
node scripts/validate-data.mjs
```

El script hace estas comprobaciones:

1. Revisa que `index.html` nombre los cinco archivos de [lib/](../lib/README.md), los cuatro de `lib/fonts/`, los cinco de [data/](../data/README.md) y el logo de `img/`, y que todos existan.
2. Lee cada archivo de datos, exige que empiece con `window.DATA_<NOMBRE>=` y termine con punto y coma, y comprueba que el contenido sea un GeoJSON `FeatureCollection` válido.
3. Exige 2.371 zonas censales, 52 comunas, 3 isócronas y 119 establecimientos.
4. Revisa que cada elemento tenga geometría, propiedades y los campos obligatorios de su capa, y que los establecimientos con `acv` verdadero que traen `fprom` traigan también `f2019`, `f2020` y `f2021`.
5. Exige que las isócronas sean exactamente las de 30, 45 y 60 minutos, que existan los tres tipos de establecimiento (`Hospital`, `Clínica` e `Instituto`), que haya 40 establecimientos con `acv` verdadero y que 21 de ellos traigan sus egresos GRD.
6. Lee `data/censo2024.js` y exige las bandas de 30, 45 y 60 minutos y las 52 comunas de `comunas.js`; que habitantes, personas en manzanas y personas de 60+ de la RM sean la suma exacta de las comunas, y que las listas acumuladas `c` y `a` difieran de esa suma solo por redondeo; que ningún valor acumulado baje de una banda a la siguiente ni supere a su total, y que cada zona exista en `resultados.js` con conteos válidos.

Si los datos calzan, imprime «Validation passed» con los conteos y termina con código 0; si algo falla, imprime cada error y termina con código 1. Las cantidades esperadas están escritas en el script, de modo que un cambio intencional en los datos obliga a actualizarlas aquí.

## English

This folder holds the project's only development script. It is not part of the application that users see: it checks the data before a change is published. For the general context, see the [project README](../README.md).

### `validate-data.mjs`

The script only reads files and writes nothing. It needs Node.js 20.11 or newer, because it finds the project folder through `import.meta.dirname`, and it uses only Node modules (`node:fs`, `node:path` and `node:process`), so no packages need to be installed. It can run from any folder:

```bash
node scripts/validate-data.mjs
```

The script performs these checks:

1. It verifies that `index.html` names the five files in [lib/](../lib/README.md), the four in `lib/fonts/`, the five in [data/](../data/README.md) and the logo in `img/`, and that all of them exist.
2. It reads each data file, requires it to start with `window.DATA_<NAME>=` and end with a semicolon, and checks that the content is a valid GeoJSON `FeatureCollection`.
3. It requires 2,371 census zones, 52 municipalities, 3 isochrones and 119 facilities.
4. It checks that each feature has a geometry, properties and the required fields of its layer, and that facilities whose `acv` is true and that carry `fprom` also carry `f2019`, `f2020` and `f2021`.
5. It requires the isochrones to be exactly the 30, 45 and 60 minute ones, the three facility types (`Hospital`, `Clínica` and `Instituto`) to be present, 40 facilities to have `acv` set to true, and 21 of them to carry their DRG discharges.
6. It reads `data/censo2024.js` and requires the 30, 45 and 60 minute bands and the 52 municipalities of `comunas.js`; the RM inhabitants, people in census blocks and people aged 60+ to be the exact sum of the municipalities, and the cumulative lists `c` and `a` to differ from that sum by rounding only; no cumulative value to decrease from one band to the next or exceed its total, and every zone to exist in `resultados.js` with valid counts.

When everything matches, it prints "Validation passed" with the counts and exits with code 0; when something fails, it prints each error and exits with code 1. The expected counts are written in the script, so an intentional change in the data requires updating them here.
