# Derrame de Los Bronces en el río Mapocho

[Español](#español) · [English](#english)

## Español

Esta aplicación muestra el derrame de Los Bronces en el río Mapocho desde la mina hasta el mar. Reúne las descargas informadas, las mediciones públicas del agua y una simulación que estima cómo cambiaron el manganeso, el cobre, el sulfato y el pH en cada tramo del río y a qué hora. Los datos del mapa llegan hasta el 22 de diciembre de 2026 a las 06:00.

Los autores son Miguel Cárcamo Vásquez y Manuel Villalobos Cid, del Departamento de Ingeniería Informática de la Universidad de Santiago de Chile. El análisis de la deriva oceánica es de Jorge Álvarez Ossandón ([@jaossandon](https://github.com/jaossandon)) y usa OpenDrift. La simulación del río viene del modelo [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) de Miguel Cárcamo Vásquez.

### Cómo abrirla

Se abre con doble clic en `index.html`. Ese archivo trae integrados los mapas, los gráficos, las tablas y la letra, así que funciona sin servidor y solo necesita internet para visitar los enlaces externos. Para publicarla basta con copiar `index.html` al servidor. Está en español, inglés y portugués, y el idioma se puede fijar en la dirección con `?lang=es`, `?lang=en` o `?lang=pt`.

### Qué muestra

| Pestaña | Contenido |
| --- | --- |
| Resumen | El mapa de los 216,72 km entre Los Bronces y Llolleo, con los canales de riego y el mar, una línea de tiempo y la lectura del punto elegido. |
| Canales | El directorio de los canales de riego y la simulación del tiempo que tarda el agua en recorrer cada uno. |
| Cronología | Los hechos, las descargas y las cifras principales, con sus fuentes. |
| Mediciones | Las muestras publicadas por la SMA y las lecturas de la DGA en Los Almendros. |
| Impacto | La vida acuática, los cultivos y el riego, las especies marinas y la salud de las personas, con 631 fichas de especies y otros grupos registrados en el Mapocho, el humedal y el litoral. |
| Recuperación | La última muestra comparada con los niveles previos al derrame y la proyección del manganeso. |
| Metodología | Las ecuaciones, los supuestos, las limitaciones y los análisis interactivos del río, del canal Las Mercedes y del mar. |
| Simulador | El cálculo de qué habría pasado en el río con una descarga distinta. |
| Fuentes | Las referencias con sus enlaces. |

### Límites

- El color del río corresponde a una simulación calibrada con muestras. No es una medición en cada punto.
- El color de un canal supone que la toma estuvo abierta. No confirma que el agua del derrame haya entrado ni que haya llegado a un cultivo.
- El límite de 0,20 mg/L es la referencia de manganeso para agua de riego de la NCh 1333. Los otros cortes de la escala son ayudas visuales y no son categorías oficiales de riesgo.
- Las fichas de especies muestran el agua del lugar donde se registraron. No demuestran daño ni mortalidad.
- Las simulaciones del océano no se han validado con muestras tomadas en el mar.

Los supuestos completos están en [`LEEME.txt`](LEEME.txt) y en la pestaña Metodología.

### Archivos

| Ruta | Qué es |
| --- | --- |
| `index.html` | La aplicación completa en un solo archivo. La arma `generar.py`. |
| `fuentes/` | La plantilla, los estilos, el código JavaScript, los datos integrados, los textos en los tres idiomas y las imágenes. |
| `generar.py` | Une los archivos de `fuentes/` y escribe `index.html`. Usa solo la biblioteca estándar de Python. |
| `datos.json` | Los datos del panel antes de los cálculos que hace la página. |
| `biodiversidad/` | El inventario de especies, sus estaciones y sus referencias, con el script `inventario.py` que escribe `fuentes/inventario.js`. |
| `modelo-miguel-dc9cbce6.zip` | El repositorio [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim/tree/dc9cbce6e7fa0cb1c7d76bf3939ce6869a0b02ff) de Miguel Cárcamo Vásquez, con los datos de origen, la calibración, los análisis y las pruebas. |
| `LEEME.txt` | El detalle del uso, los cálculos, los supuestos y las fuentes. |
| `LICENSE` | La licencia GPL 3.0. |

### Rehacer la aplicación

Después de editar algo en `fuentes/`, se reconstruye `index.html` con Python 3.11 o posterior:

```
python generar.py
```

Para repetir el cálculo del río hay que descomprimir `modelo-miguel-dc9cbce6.zip` y seguir su README. Para repetir la extracción de especies, `LEEME.txt` explica qué documentos necesita `inventario.py`.

### Licencias y créditos

El código usa la licencia GPL 3.0, que está en [`LICENSE`](LICENSE). Los datos y materiales de terceros conservan sus propios términos:

- Cartografía © colaboradores de OpenStreetMap (ODbL), OpenMapTiles y OpenFreeMap. El relieve es de Mapzen Terrain Tiles.
- La serie de la DGA en Los Almendros la recopiló Minería Transparente (CC BY 4.0).
- Los trazados de los canales son de la Comisión Nacional de Riego y de la Asociación de Canalistas de Mallarauco.
- Los registros de especies vienen de los estudios citados en `biodiversidad/referencias.csv`.
- La letra DM Sans usa la licencia SIL OFL, incluida en `fuentes/assets/OFL.txt`. Los gráficos usan D3, © Mike Bostock.
- El logo es del DIINF USACH.

## English

This application shows the Los Bronces spill in the Mapocho River, from the mine to the sea. It brings together the reported discharges, the public water measurements and a simulation that estimates how manganese, copper, sulphate and pH changed in each stretch of the river and at what time. The map data end on 22 December 2026 at 06:00.

The authors are Miguel Cárcamo Vásquez and Manuel Villalobos Cid, from the Department of Informatics Engineering of the Universidad de Santiago de Chile. The ocean drift analysis is by Jorge Álvarez Ossandón ([@jaossandon](https://github.com/jaossandon)) and uses OpenDrift. The river simulation comes from the model [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) by Miguel Cárcamo Vásquez.

### How to open it

Double-click `index.html`. That file contains the maps, charts, tables and font, so it works without a server and only needs the internet to visit external links. To publish it, copy `index.html` to the server. It is available in Spanish, English and Portuguese, and the language can be set in the address with `?lang=es`, `?lang=en` or `?lang=pt`.

### What it shows

| Tab | Contents |
| --- | --- |
| Overview | The map of the 216.72 km between Los Bronces and Llolleo, with the irrigation canals and the sea, a timeline and the reading at the selected point. |
| Canals | The directory of irrigation canals and the simulation of how long the water takes to travel along each one. |
| Timeline | The events, the discharges and the main figures, with their sources. |
| Measurements | The samples published by the environmental regulator (SMA) and the readings of the water authority (DGA) at Los Almendros. |
| Impact | Aquatic life, crops and irrigation, marine species and human health, with 631 records of species and other groups reported in the Mapocho, the wetland and the coast. |
| Recovery | The latest sample compared with the levels before the spill and the projection of manganese. |
| Methods | The equations, assumptions, limitations and the interactive analyses of the river, the Las Mercedes canal and the sea. |
| Simulator | The calculation of what would have happened in the river with a different discharge. |
| Sources | The references with their links. |

### Limits

- The colour of the river comes from a simulation calibrated with samples. It is not a measurement at each point.
- The colour of a canal assumes that its intake was open. It does not confirm that water from the spill entered the canal or reached a crop.
- The 0.20 mg/L limit is the manganese reference for irrigation water in the Chilean standard NCh 1333. The other breaks of the scale are visual aids and not official risk categories.
- The species records show the water at the place where they were reported. They do not prove harm or mortality.
- The ocean simulations have not been validated with samples taken at sea.

The full assumptions are in [`LEEME.txt`](LEEME.txt) (in Spanish) and in the Methods tab.

### Files

| Path | What it is |
| --- | --- |
| `index.html` | The complete application in a single file, built by `generar.py`. |
| `fuentes/` | The template, styles, JavaScript code, embedded data, texts in the three languages and images. |
| `generar.py` | Joins the files in `fuentes/` and writes `index.html`. It only uses the Python standard library. |
| `datos.json` | The data of the dashboard before the calculations made by the page. |
| `biodiversidad/` | The species inventory, its stations and its references, with the script `inventario.py` that writes `fuentes/inventario.js`. |
| `modelo-miguel-dc9cbce6.zip` | The repository [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim/tree/dc9cbce6e7fa0cb1c7d76bf3939ce6869a0b02ff) by Miguel Cárcamo Vásquez, with the source data, calibration, analyses and tests. |
| `LEEME.txt` | The details of use, calculations, assumptions and sources, in Spanish. |
| `LICENSE` | The GPL 3.0 licence. |

### Rebuild the application

After editing anything in `fuentes/`, rebuild `index.html` with Python 3.11 or later:

```
python generar.py
```

To repeat the river calculation, unzip `modelo-miguel-dc9cbce6.zip` and follow its README. To repeat the species extraction, `LEEME.txt` explains which documents `inventario.py` needs.

### Licences and credits

The code uses the GPL 3.0 licence, included in [`LICENSE`](LICENSE). Third-party data and materials keep their own terms:

- Cartography © OpenStreetMap contributors (ODbL), OpenMapTiles and OpenFreeMap. The relief comes from Mapzen Terrain Tiles.
- The DGA series at Los Almendros was compiled by Minería Transparente (CC BY 4.0).
- The canal layouts come from the National Irrigation Commission and the Asociación de Canalistas de Mallarauco.
- The species records come from the studies cited in `biodiversidad/referencias.csv`.
- The DM Sans font uses the SIL OFL licence, included in `fuentes/assets/OFL.txt`. The charts use D3, © Mike Bostock.
- The logo belongs to DIINF USACH.
