# Derrame de Los Bronces en el río Mapocho

[Español](#español) · [English](#english)

## Español

Esta aplicación muestra el derrame de Los Bronces en el río Mapocho desde la mina hasta el mar. Reúne las descargas informadas, las mediciones públicas del agua y una simulación que estima cómo cambiaron el manganeso, el cobre, el sulfato y el pH en cada tramo del río y a qué hora. Esta carpeta tiene la edición 2026.12.29.1, que reorganiza la navegación y agrega datos complementarios sobre la versión 2026.12.28.1 de [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) (commit `e012e45` del 29 de diciembre de 2026). La simulación es la de esa versión y llega hasta el 26 de diciembre de 2026 a las 23:00. Los datos posteriores se muestran en conjuntos aparte y no entran al modelo. La portada simula además otros doce derrames mineros de 2026 en Chile.

Los autores son Miguel Cárcamo Vásquez y Manuel Villalobos Cid, del Departamento de Ingeniería Informática de la Universidad de Santiago de Chile. La simulación del río y la deriva en el mar vienen del modelo [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) de Miguel Cárcamo Vásquez, con los ajustes que describe [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md). Jorge Álvarez Ossandón ([@jaossandon](https://github.com/jaossandon)) hizo el análisis oceanográfico previo.

### Cómo abrirla

Se abre con doble clic en `index.html`. Ese archivo trae integrados los mapas, los gráficos, las tablas y la letra, así que funciona sin servidor y solo necesita internet para visitar los enlaces externos. Para publicarla en un servidor conviene copiar la carpeta `web/`, que tiene la misma aplicación con los datos grandes en archivos aparte y carga más rápido. Está en español, inglés y portugués.

### Qué muestra

| Menú | Contenido |
| --- | --- |
| Mapa | El recorrido de los 216,72 km entre Los Bronces y Llolleo, con los canales de riego, los pozos y el mar. Se elige un tramo, un parámetro y una hora, y se puede reproducir el paso de la descarga. |
| Simulador | El cálculo de qué habría pasado en el río con una descarga distinta, y un simulador para otros ríos de Chile. |
| Datos | Las mediciones (muestras entregadas a la SMA hasta el 27 de diciembre, lecturas de la DGA en Los Almendros hasta el 28, informes del laboratorio de la DGA y controles de agua potable de la SISS), los canales de riego y el diagrama de kilómetro y tiempo. |
| Informe | El reporte de la cuenca con el último parte del Gobierno, la cronología, el impacto del derrame y la recuperación del río. |
| Método y fuentes | Las ecuaciones, los supuestos, las limitaciones, la comparación del modelo con las muestras, las referencias y los créditos. |

### Límites

- El color del río corresponde a una simulación calibrada con muestras. No es una medición en cada punto.
- La cifra de cobre que llega al mar probablemente está sobreestimada. En el Maipo bajo, el 20 de diciembre, el modelo da más cobre que el mayor valor medido.
- El modelo no descuenta el agua que toman los canales.
- El color de un canal supone que la toma estuvo abierta. No confirma que el agua del derrame haya entrado ni que haya llegado a un cultivo.
- Los mapas del mar llegan hasta el 23 de diciembre a las 08:00, porque dependen de las corrientes disponibles.
- El color de los pozos sale de un cálculo con supuestos. No es una medición, y no se encontraron muestras publicadas de esos pozos después del derrame.
- El límite de 0,20 mg/L es la referencia de manganeso para agua de riego de la NCh 1333. Los otros cortes de la escala son ayudas visuales y no son categorías oficiales de riesgo.
- La muerte de un animal no se atribuye al derrame mientras un organismo competente no la confirme.
- Las simulaciones del océano no se han validado con muestras tomadas en el mar.
- En los otros derrames de 2026, el volumen está publicado en tres de los doce casos. En los otros nueve, la aplicación usa un supuesto, lo marca en la ficha y permite cambiarlo. El caudal sale de las series mensuales de la DGA, así que no es el del día del derrame. En Planta Delta no hay estación, y el caudal también es un supuesto.
- El derrame de Punitaqui no está confirmado, y Codelco niega que el material de El Teniente haya llegado al río. La simulación de esos dos casos muestra qué habría pasado si hubiera llegado.

El detalle de los cálculos y los supuestos está en [`codigo/panel/LEEME.txt`](codigo/panel/LEEME.txt) y en la sección Método y fuentes.

### Archivos

| Ruta | Qué es |
| --- | --- |
| `index.html` | La aplicación completa en un solo archivo. |
| `web/` | La misma aplicación para alojar en un servidor, con los datos grandes en archivos `.js` aparte. |
| `edicion/editor/` | Los estilos, los controles, los datos complementarios y el generador `build.py` que aplica la edición sobre la página de mapocho_sim. |
| `edicion/base/original.html.gz` | La página de mapocho_sim sobre la que se aplicó la edición, construida desde el commit `e012e45`. |
| [`edicion/FUENTES.md`](edicion/FUENTES.md) | El origen, la fecha de corte y las precauciones de uso de cada conjunto de datos complementarios. |
| `codigo/` | El proyecto mapocho_sim en el commit `e012e45`: el modelo, los datos, el panel, la documentación y las pruebas. |
| [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md) | La revisión científica, numérica y de uso, con el archivo de donde sale cada cifra. |
| [`codigo/CHANGELOG.md`](codigo/CHANGELOG.md) | Los cambios de cada versión. |
| [`codigo/docs/COMPARACION_PLATAFORMAS.md`](codigo/docs/COMPARACION_PLATAFORMAS.md) | La comparación con otras plataformas sobre el derrame. |
| `FUENTES_ACTUALIZADAS.csv` | Las fuentes consultadas hasta la versión 2026.12.26.2, con la fecha, el enlace y si se pudieron abrir. |
| `EVIDENCIA_AMBIENTAL.csv` | Las publicaciones sobre animales, plantas y sectores, con su nivel de evidencia. |
| `LICENSE` | La licencia GPL 3.0. |

### Rehacer la aplicación

Primero se construye la página de mapocho_sim. Se necesita Python 3.12 con las dependencias de `codigo/pyproject.toml`. Desde la carpeta `codigo/`:

```
python scripts/build.py
python scripts/panel_datos.py
cd panel/analisis && python -X utf8 recalcular.py && cd ../..
python panel/generar.py
```

El resultado queda en `codigo/panel/index.html`. Después se aplica la edición, que solo necesita Python 3.10 o posterior. Desde esta carpeta:

```
python edicion/editor/build.py codigo/panel/index.html salida
python edicion/editor/build.py codigo/panel/index.html salida_web --web
```

El generador comprueba que la página de entrada sea la versión 2026.12.28.1. Con una versión posterior hay que revisar las referencias a secciones y las fechas de corte antes de aplicarlo. Las pruebas de mapocho_sim se corren con `pytest` desde `codigo/` y necesitan Node.js.

### Licencias y créditos

El código usa la licencia GPL 3.0, que está en [`LICENSE`](LICENSE). Los datos y materiales de terceros conservan sus propios términos:

- Cartografía © colaboradores de OpenStreetMap (ODbL), OpenMapTiles y OpenFreeMap. El relieve es de Mapzen Terrain Tiles.
- La serie de la DGA en Los Almendros la recopiló Minería Transparente (CC BY 4.0). Las lecturas del 23 al 26 de diciembre vienen directo de la DGA.
- Los trazados de los canales son de la Comisión Nacional de Riego y de la Asociación de Canalistas de Mallarauco.
- Los registros de especies vienen de los estudios citados en `codigo/panel/biodiversidad/referencias.csv`.
- Los reportes ciudadanos son del Observatorio Ciudadano Río Mapocho y se citan con su folio.
- Los otros derrames de 2026 usan la geoquímica de relaves de SERNAGEOMIN, los informes de la SMA, los caudales de la DGA compilados por el CR2, los canales de la Comisión Nacional de Riego y los pozos de la DGA y la DOH. Cada caso enlaza a su noticia o informe.
- La letra DM Sans usa la licencia SIL OFL, incluida en `codigo/panel/fuentes/assets/OFL.txt`. Los gráficos usan D3, © Mike Bostock.
- El logo es del DIINF USACH.

## English

This application shows the Los Bronces spill in the Mapocho River, from the mine to the sea. It brings together the reported discharges, the public water measurements and a simulation that estimates how manganese, copper, sulfate and pH changed in each reach of the river and at what time. This folder holds edition 2026.12.29.1, which reorganises the navigation and adds complementary data on top of version 2026.12.28.1 of [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) (commit `e012e45`, 29 December 2026). The simulation is the one in that version and runs until 26 December 2026 at 23:00. Later data are shown as separate sets and do not enter the model. The front page also simulates twelve other mining spills of 2026 in Chile.

The authors are Miguel Cárcamo Vásquez and Manuel Villalobos Cid, from the Department of Informatics Engineering of the Universidad de Santiago de Chile. The river simulation and the ocean drift come from the model [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) by Miguel Cárcamo Vásquez, with the adjustments described in [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md) (in Spanish). Jorge Álvarez Ossandón ([@jaossandon](https://github.com/jaossandon)) made the earlier oceanographic analysis.

### How to open it

Double-click `index.html`. That file embeds the maps, charts, tables and font, so it works without a server and only needs the internet to follow external links. To publish it on a server, copy the `web/` folder, which holds the same application with the large data sets in separate files and loads faster. It is available in Spanish, English and Portuguese.

### What it shows

| Menu | Contents |
| --- | --- |
| Map | The 216.72 km route between Los Bronces and Llolleo, with the irrigation canals, the wells and the sea. You choose a reach, a parameter and a time, and you can replay the passage of the discharge. |
| Simulator | What would have happened in the river with a different discharge, and a simulator for other rivers in Chile. |
| Data | The measurements (samples submitted to the SMA until 27 December, DGA readings at Los Almendros until the 28th, DGA laboratory reports and SISS drinking-water controls), the irrigation canals and the kilometre-time diagram. |
| Report | The basin report with the latest Government bulletin, the timeline, the impact of the spill and the recovery of the river. |
| Methods and sources | The equations, assumptions, limitations, the comparison of the model with the samples, the references and the credits. |

### Limits

- The colour of the river comes from a simulation calibrated with samples. It is not a measurement at each point.
- The amount of copper reaching the sea is probably overestimated. In the lower Maipo, on 20 December, the model gives more copper than the highest measured value.
- The model does not subtract the water taken by the canals.
- The colour of a canal assumes that its intake was open. It does not confirm that water from the spill entered the canal or reached a crop.
- The sea maps end on 23 December at 08:00, because they depend on the available currents.
- The colour of the wells comes from a calculation with assumptions. It is not a measurement, and no published samples of those wells after the spill were found.
- The 0.20 mg/L limit is the manganese reference for irrigation water in the Chilean standard NCh 1333. The other breaks of the scale are visual aids and not official risk categories.
- The death of an animal is not attributed to the spill until a competent authority confirms it.
- The ocean simulations have not been validated with samples taken at sea.
- For the other 2026 spills, the volume was published in three of the twelve cases. In the other nine, the application uses an assumption, marks it on the card and lets the user change it. The flow comes from the DGA monthly series, so it is not the flow on the day of the spill. Planta Delta has no gauging station, and its flow is also an assumption.
- The Punitaqui spill is not confirmed, and Codelco denies that the material from El Teniente reached the river. The simulation of these two cases shows what would have happened if it had.

The details of the calculations and assumptions are in [`codigo/panel/LEEME.txt`](codigo/panel/LEEME.txt) (in Spanish) and in the Methods and sources section.

### Files

| Path | What it is |
| --- | --- |
| `index.html` | The complete application in a single file. |
| `web/` | The same application for hosting on a server, with the large data sets in separate `.js` files. |
| `edicion/editor/` | The styles, controls, complementary data and the `build.py` generator that applies the edition to the mapocho_sim page. |
| `edicion/base/original.html.gz` | The mapocho_sim page the edition was applied to, built from commit `e012e45`. |
| [`edicion/FUENTES.md`](edicion/FUENTES.md) | The origin, cut-off date and usage cautions of each complementary data set, in Spanish. |
| `codigo/` | The mapocho_sim project at commit `e012e45`: the model, the data, the dashboard, the documentation and the tests. |
| [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md) | The scientific, numerical and usability review, with the file behind each figure, in Spanish. |
| [`codigo/CHANGELOG.md`](codigo/CHANGELOG.md) | The changes in each version, in Spanish. |
| [`codigo/docs/COMPARACION_PLATAFORMAS.md`](codigo/docs/COMPARACION_PLATAFORMAS.md) | The comparison with other platforms about the spill, in Spanish. |
| `FUENTES_ACTUALIZADAS.csv` | The sources consulted up to version 2026.12.26.2, with the date, the link and whether they could be opened. |
| `EVIDENCIA_AMBIENTAL.csv` | The publications about animals, plants and sectors, with their level of evidence. |
| `LICENSE` | The GPL 3.0 licence. |

### Rebuild the application

First build the mapocho_sim page. It needs Python 3.12 with the dependencies in `codigo/pyproject.toml`. From the `codigo/` folder:

```
python scripts/build.py
python scripts/panel_datos.py
cd panel/analisis && python -X utf8 recalcular.py && cd ../..
python panel/generar.py
```

The result is `codigo/panel/index.html`. Then apply the edition, which only needs Python 3.10 or later. From this folder:

```
python edicion/editor/build.py codigo/panel/index.html salida
python edicion/editor/build.py codigo/panel/index.html salida_web --web
```

The generator checks that the input page is version 2026.12.28.1. With a later version, review the section references and cut-off dates before applying it. The mapocho_sim tests run with `pytest` from `codigo/` and need Node.js.

### Licences and credits

The code uses the GPL 3.0 licence, included in [`LICENSE`](LICENSE). Third-party data and materials keep their own terms:

- Cartography © OpenStreetMap contributors (ODbL), OpenMapTiles and OpenFreeMap. The relief comes from Mapzen Terrain Tiles.
- The DGA series at Los Almendros was compiled by Minería Transparente (CC BY 4.0). The readings from 23 to 26 December come directly from the DGA.
- The canal layouts come from the National Irrigation Commission and the Asociación de Canalistas de Mallarauco.
- The species records come from the studies cited in `codigo/panel/biodiversidad/referencias.csv`.
- The citizen reports belong to the Observatorio Ciudadano Río Mapocho and are cited with their folio number.
- The other 2026 spills use the tailings geochemistry from SERNAGEOMIN, the SMA reports, the DGA flows compiled by CR2, the canals of the National Irrigation Commission and the wells of the DGA and the DOH. Each case links to its news report or official document.
- The DM Sans font uses the SIL OFL licence, included in `codigo/panel/fuentes/assets/OFL.txt`. The charts use D3, © Mike Bostock.
- The logo belongs to DIINF USACH.
