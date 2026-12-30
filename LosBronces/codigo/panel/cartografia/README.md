# Base cartográfica del Mapocho y el Maipo

[OpenFreeMap](https://openfreemap.org/) · [© OpenMapTiles](https://openmaptiles.org/) · [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright)

La base derivada `cuenca_px.json.gz` se distribuye bajo la licencia [Open Data Commons Open Database License 1.0 (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/). Las decisiones cartográficas del [esquema OpenMapTiles](https://github.com/openmaptiles/openmaptiles#license) están sujetas a CC BY. Al reutilizar el mapa, conserva visibles los créditos y enlaces de OpenMapTiles y OpenStreetMap.

La capa representa el contexto geográfico del mapa. El archivo contiene 19.117 geometrías simples de 40 teselas vectoriales de OpenFreeMap de la edición `20261227_080001_pt`, obtenidas el 29 de diciembre de 2026. La fecha corresponde a la descarga y cada elemento puede reflejar observaciones de fechas distintas.

## Formato

La estructura JSON sigue el modelo FeatureCollection con geometrías Polygon y LineString. **Las coordenadas son píxeles locales**, medidos desde la esquina superior izquierda en un plano Web Mercator de 4.096 × 2.560 píxeles. El eje Y crece hacia abajo. Para evitar confundirlas con coordenadas geográficas, convierte los puntos antes de importar la colección en software que espere GeoJSON WGS84.

La cuadrícula XYZ usa zoom 10, columnas 306 a 313 y filas 611 a 615, con teselas de 512 píxeles por lado. Para convertir un punto a longitud y latitud en grados puedes usar Python.

```python
from math import atan, pi, sinh, degrees

def lonlat(x, y):
    u = (x / 512 + 306) / 1024
    v = (y / 512 + 611) / 1024
    return 360 * u - 180, degrees(atan(sinh(pi * (1 - 2 * v))))
```

El atributo `properties.layer` distingue áreas urbanas (urban), bosques (forest), glaciares (glacier), humedales (wetland), otras coberturas (land), océano (ocean), superficies de agua (water), ejes de ríos (river), red vial (road) y ferrocarriles (rail). Se conserva la clase original de cada elemento en `properties.class`.

Las geometrías se recortaron al marco de cada tesela y se separaron en elementos simples. Los conteos representan fragmentos y una misma vía o superficie puede aparecer en varios de ellos. La generalización cartográfica corresponde al zoom de la fuente.

Para reconstruir la base desde las teselas, consulta las [instrucciones de generación](generacion/README.md).

## Mapas del tablero

Los tres fondos WebP comparten la proyección de esta base. El [procedimiento de dibujo](render/README.md) documenta la combinación de los vectores con la elevación de Copernicus, la batimetría de NOAA y la línea de costa de GSHHG, además de las licencias y los créditos adicionales.
