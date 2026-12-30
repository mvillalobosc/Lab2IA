# Relieve terrestre y submarino

Las tres matrices sirven para dibujar el fondo del mapa. La simulación no utiliza sus valores. Consulta de las fuentes el 29 de diciembre de 2026.

## Reproducción

Se necesitan Python 3, NumPy, Pillow, GDAL con sus herramientas de consola y curl. Desde la raíz del repositorio, usa el archivo de costa generado por scripts/panel_datos.py.

```sh
python panel/cartografia/alturas/relieve.py panel/fuentes/mar_deriva.js geo --descargar
```

El script descarga los once GeoTIFF que falten, comprueba sus huellas SHA-256 y genera las matrices NPY en el directorio de salida. Para repetir la operación con los TIFF locales, omite `--descargar`. El archivo `metadatos.json` detalla la extensión, la versión de GDAL y las huellas de cada archivo. Los redondeos pueden variar según la versión de GDAL. Se comprobó la reproducción con el HTML de la aplicación y con el bloque original de JavaScript que contiene la línea de costa.

La cuadrícula Web Mercator EPSG:3857 de 4096 × 2560 píxeles coincide con la proyección de la aplicación. Su origen corresponde a la tesela 306, 611 en el nivel 10, con 512 píxeles por tesela. Se usa interpolación bilineal para las alturas en metros relativos a EGM2008, sin modificar el datum vertical.

## Superficie terrestre

`dem.npy` usa [Copernicus DEM GLO-30 Public](https://registry.opendata.aws/copernicus-dem/), edición 2021, resolución nominal de 30 m. El modelo digital de superficie incluye edificios y vegetación. Se combinan diez teselas, se reproyectan y se asigna cero al mar. Las dos teselas íntegramente oceánicas no existen en el registro. Se aplica la [licencia WorldDEM-30](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf).

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

Las organizaciones a cargo del programa Copernicus por ley o delegación no asumen responsabilidad alguna por el uso de Copernicus WorldDEM-30. Esta adaptación es independiente y carece de respaldo oficial. Toda redistribución debe conservar los avisos y respetar las obligaciones del artículo 6 de la licencia.

## Fondo marino

`bathy.npy` conserva las alturas negativas del fondo en la zona oceánica, con cero en tierra. NOAA National Centers for Environmental Information (2022), [ETOPO 2022 15 Arc-Second Global Relief Model](https://doi.org/10.25921/fd45-gt74), tesela superficial S30W075, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). La rejilla original de 15 segundos de arco tiene una resolución más gruesa que el mapa. La interpolación no añade detalle medido. NOAA y NCEI no garantizan la exactitud de los datos. Cartografía ilustrativa sin uso para navegación.

## Máscara oceánica

`ocean.npy` contiene valores booleanos, verdaderos en el mar. Se rasteriza el polígono terrestre de `window.__COSTA` de la [aplicación original](https://miguelcarcamov.github.io/mapocho_sim/), que identifica la fuente como [GSHHG](https://www.soest.hawaii.edu/wessel/gshhg/) de Wessel y Smith, resolución completa, nivel 1, simplificado a unos 150 m. [Licencia GNU LGPL](https://www.gnu.org/licenses/lgpl.html). El límite costero es aproximado y puede diferir de las otras dos fuentes.
