# Tres fondos para la cuenca

Los archivos `relieve.webp`, `claro.webp` y `noche.webp` tienen 4096 × 2560 píxeles en Web Mercator. El fondo, las etiquetas interactivas y la capa de simulación comparten cuadrícula. La elección de estilo solo modifica la presentación.

## Cómo regenerarlos

Reúne en una carpeta las matrices `dem.npy`, `bathy.npy` y `ocean.npy` generadas por el script de relieve que se documenta en [alturas/FUENTES.md](../alturas/FUENTES.md). Conserva `cuenca_px.json.gz` en la carpeta superior a esta. Puedes especificar otra ubicación con `--vectores RUTA`.

Desde esta carpeta y con Python 3.12, sustituye las rutas de las matrices y de salida por las de tu copia. Se necesita la biblioteca compartida Cairo, disponible como `libcairo2` en Debian y Ubuntu. La ejecución de referencia utilizó Cairo 1.18.4 y libwebp 1.6.0.

```sh
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python dibujar.py /ruta/geo /ruta/panel/fuentes/assets
```

Para actualizar un solo fondo, añade por ejemplo `--temas relieve`. Los mapas se codifican en WebP con calidad 83. El archivo `sha256.txt` permite comprobar los tres resultados desde el directorio de salida mediante `sha256sum -c /ruta/render/sha256.txt`. La versión de las bibliotecas o las diferencias de redondeo de las matrices pueden modificar las huellas.

## Lectura y límites

El sombreado combina tres escalas de pendiente con iluminación desde el noroeste. Los colores terrestres varían con la altitud. Los tonos claros en las cumbres indican elevación y los polígonos de hielo proceden de OpenStreetMap. La nieve actual y el estado de los cultivos no se observan en tiempo real. Las vías principales y los cursos fluviales tienen anchos gráficos exagerados para que se distingan. La profundidad del mar se sugiere mediante un degradado, sombreado y curvas batimétricas aproximadas. Los fondos tienen fines ilustrativos y carecen de validez para navegación o deslindes.

## Datos y avisos

- [OpenFreeMap](https://openfreemap.org/) · [© OpenMapTiles](https://openmaptiles.org/) · [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright). [Base derivada y licencia ODbL 1.0](../README.md).
- [Copernicus DEM GLO-30 Public](https://registry.opendata.aws/copernicus-dem/), [licencia WorldDEM-30](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf). Se combinaron y reproyectaron las teselas para calcular el sombreado.
- NOAA National Centers for Environmental Information (2022), [ETOPO 2022 15 Arc-Second Global Relief Model](https://doi.org/10.25921/fd45-gt74), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). NOAA y NCEI no garantizan la exactitud de los datos.
- Máscara del mar adaptada de la línea de costa de [GSHHG](https://www.soest.hawaii.edu/wessel/gshhg/) de Wessel y Smith, [GNU LGPL](https://www.gnu.org/licenses/lgpl.html), incluida en el [panel original](https://miguelcarcamov.github.io/mapocho_sim/).

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

Las organizaciones a cargo del programa Copernicus por ley o delegación no asumen responsabilidad alguna por el uso de Copernicus WorldDEM-30. La adaptación es independiente y carece de respaldo oficial. Toda redistribución debe conservar estos avisos y respetar el artículo 6 de la licencia.
