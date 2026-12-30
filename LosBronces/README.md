# Derrame de Los Bronces en el río Mapocho

[Español](#español) · [English](#english)

## Español

Esta aplicación muestra el derrame de Los Bronces en los ríos Mapocho y Maipo, desde la mina hasta el mar. Reúne las descargas informadas, las mediciones públicas del agua y una simulación que estima cómo cambiaron el manganeso, el cobre, el sulfato y el pH en cada tramo del río y a qué hora. Esta carpeta tiene la versión 2026.12.30.2, que corresponde a la rama [`mejora-mapa-vida`](https://github.com/mvillalobosc/mapocho_sim/tree/mejora-mapa-vida) de [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim). La simulación llega hasta el 28 de diciembre de 2026 a las 23:00, con la calibración vigente del proyecto. Las muestras de la SMA llegan al 28 de diciembre y las lecturas de la DGA en Los Almendros al 30 a las 11:44. La portada simula además otros doce derrames mineros de 2026 en Chile.

Los autores son Miguel Cárcamo Vásquez y Manuel Villalobos Cid, del Departamento de Ingeniería Informática de la Universidad de Santiago de Chile. La simulación del río y la deriva en el mar vienen del modelo [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) de Miguel Cárcamo Vásquez, con los ajustes que describe [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md). Jorge Álvarez Ossandón ([@jaossandon](https://github.com/jaossandon)) hizo el análisis oceanográfico previo.

### Cómo abrirla

Se abre con doble clic en `index.html`. Ese archivo trae integrados los mapas, los gráficos, las tablas, la letra y las imágenes de las fichas, así que funciona sin servidor. Solo necesita internet para visitar los enlaces externos y para buscar una dirección con calle y número en el mapa. Está en español, inglés y portugués.

### Qué muestra

| Menú | Contenido |
| --- | --- |
| Mapa | El recorrido entre Los Bronces y Llolleo, con los canales de riego, los pozos y el mar. «Paso a paso» cuenta la historia en seis pantallas, la lupa busca el río o el canal más cercano a un punto y «Reporte» abre el último balance oficial. El fondo del mapa puede seguir la hora del día. |
| Simulador | El cálculo de qué habría pasado en el río con una descarga distinta, y un simulador para otros ríos de Chile. |
| Datos | Las mediciones, la tabla de muestras por día con cinco niveles respecto de la referencia elegida, los canales de riego y el diagrama de kilómetro y tiempo, que muestra también las lecturas posteriores al modelo. |
| Informe | La cronología, los seres vivos y efectos (con la guía de campo de 672 imágenes, cultivos y riego, y salud con los resultados de vigilancia del Minsal) y la recuperación del agua, el suelo agrícola y los sedimentos. |
| Método y fuentes | Las ecuaciones, los supuestos, las limitaciones, las referencias, los créditos y el historial de cambios. |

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
| [`FUENTES30.md`](FUENTES30.md) | El corte de datos del 30 de diciembre: qué se incluyó, de dónde viene y con qué limitaciones. |
| [`IMAGENES.md`](IMAGENES.md) | La revisión de licencias de las 672 imágenes de la guía de campo. Conviene leerla antes de reutilizar una imagen. |
| `CREDITOS.csv` | El autor, la licencia y el enlace de origen de cada imagen. |
| `codigo/` | El proyecto completo en la rama `mejora-mapa-vida`: el modelo, los datos, el panel, la documentación y las pruebas. |
| [`codigo/panel/LECTURA_Y_DATOS.md`](codigo/panel/LECTURA_Y_DATOS.md) | Las funciones nuevas del panel y el origen de sus datos. |
| [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md) | La revisión científica, numérica y de uso, con el archivo de donde sale cada cifra. |
| [`codigo/CHANGELOG.md`](codigo/CHANGELOG.md) | Los cambios de cada versión. |
| `FUENTES_ACTUALIZADAS.csv` | Las fuentes consultadas hasta la versión 2026.12.26.2, con la fecha, el enlace y si se pudieron abrir. |
| `EVIDENCIA_AMBIENTAL.csv` | Las publicaciones sobre animales, plantas y sectores, con su nivel de evidencia. |
| `LICENSE` | La licencia GPL 3.0. |

### Rehacer la aplicación

Se necesita Python 3.12 con las dependencias de `codigo/pyproject.toml`. Desde la carpeta `codigo/`:

```
python scripts/build.py
python scripts/panel_datos.py
cd panel/analisis && python -X utf8 recalcular.py && cd ../..
python panel/generar.py
```

El resultado queda en `codigo/panel/index.html`. Las pruebas se corren con `pytest` y necesitan Node.js.

### Licencias y créditos

El código usa la licencia GPL 3.0, que está en [`LICENSE`](LICENSE). Los datos y materiales de terceros conservan sus propios términos:

- Cartografía © colaboradores de OpenStreetMap (ODbL), OpenMapTiles y OpenFreeMap. El relieve es de Mapzen Terrain Tiles.
- La serie de la DGA en Los Almendros la recopiló Minería Transparente (CC BY 4.0). Las lecturas del 23 al 26 de diciembre vienen directo de la DGA.
- Los trazados de los canales son de la Comisión Nacional de Riego y de la Asociación de Canalistas de Mallarauco.
- Los registros de especies vienen de los estudios citados en `codigo/panel/biodiversidad/referencias.csv`.
- Los reportes ciudadanos son del Observatorio Ciudadano Río Mapocho y se citan con su folio.
- Los otros derrames de 2026 usan la geoquímica de relaves de SERNAGEOMIN, los informes de la SMA, los caudales de la DGA compilados por el CR2, los canales de la Comisión Nacional de Riego y los pozos de la DGA y la DOH. Cada caso enlaza a su noticia o informe.
- La letra DM Sans usa la licencia SIL OFL, incluida en `codigo/panel/fuentes/assets/OFL.txt`. Los gráficos usan D3, © Mike Bostock.
- Las 672 imágenes de la guía de campo vienen de Wikimedia Commons y de iNaturalist, cada una con su licencia y su autor en `CREDITOS.csv`. Los nueve dibujos de las categorías se generaron con IA.
- Los resultados de vigilancia de la calidad del agua son del Ministerio de Salud (DEIS), en su edición preliminar del 29 de diciembre.
- El logo es del DIINF USACH.

## English

This application shows the Los Bronces spill in the Mapocho and Maipo rivers, from the mine to the sea. It brings together the reported discharges, the public water measurements and a simulation that estimates how manganese, copper, sulfate and pH changed in each reach of the river and at what time. This folder holds version 2026.12.30.2, which corresponds to the [`mejora-mapa-vida`](https://github.com/mvillalobosc/mapocho_sim/tree/mejora-mapa-vida) branch of [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim). The simulation runs until 28 December 2026 at 23:00, with the project's current calibration. The SMA samples reach 28 December and the DGA readings at Los Almendros reach the 30th at 11:44. The front page also simulates twelve other mining spills of 2026 in Chile.

The authors are Miguel Cárcamo Vásquez and Manuel Villalobos Cid, from the Department of Informatics Engineering of the Universidad de Santiago de Chile. The river simulation and the ocean drift come from the model [mapocho_sim](https://github.com/miguelcarcamov/mapocho_sim) by Miguel Cárcamo Vásquez, with the adjustments described in [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md) (in Spanish). Jorge Álvarez Ossandón ([@jaossandon](https://github.com/jaossandon)) made the earlier oceanographic analysis.

### How to open it

Double-click `index.html`. That file embeds the maps, charts, tables, font and the images of the species cards, so it works without a server. It only needs the internet to follow external links and to search for a street address on the map. It is available in Spanish, English and Portuguese.

### What it shows

| Menu | Contents |
| --- | --- |
| Map | The route between Los Bronces and Llolleo, with the irrigation canals, the wells and the sea. “Step by step” tells the story in six screens, the magnifier finds the river or canal closest to a point, and “Report” opens the latest official bulletin. The map background can follow the time of day. |
| Simulator | What would have happened in the river with a different discharge, and a simulator for other rivers in Chile. |
| Data | The measurements, the samples-per-day table with five levels relative to the chosen reference, the irrigation canals and the kilometre-time diagram, which also shows the readings taken after the model ends. |
| Report | The timeline, living beings and effects (with the field guide of 672 images, crops and irrigation, and health with the Ministry of Health surveillance results) and the recovery of water, farm soil and sediments. |
| Methods and sources | The equations, assumptions, limitations, references, credits and the change log. |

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
| [`FUENTES30.md`](FUENTES30.md) | The data cut-off of 30 December: what was included, where it comes from and with what limitations, in Spanish. |
| [`IMAGENES.md`](IMAGENES.md) | The licence review of the 672 images in the field guide, in Spanish. Read it before reusing an image. |
| `CREDITOS.csv` | The author, licence and source link of each image. |
| `codigo/` | The complete project on the `mejora-mapa-vida` branch: the model, the data, the dashboard, the documentation and the tests. |
| [`codigo/panel/LECTURA_Y_DATOS.md`](codigo/panel/LECTURA_Y_DATOS.md) | The new dashboard features and the origin of their data, in Spanish. |
| [`codigo/INFORME_VALIDACION.md`](codigo/INFORME_VALIDACION.md) | The scientific, numerical and usability review, with the file behind each figure, in Spanish. |
| [`codigo/CHANGELOG.md`](codigo/CHANGELOG.md) | The changes in each version, in Spanish. |
| `FUENTES_ACTUALIZADAS.csv` | The sources consulted up to version 2026.12.26.2, with the date, the link and whether they could be opened. |
| `EVIDENCIA_AMBIENTAL.csv` | The publications about animals, plants and sectors, with their level of evidence. |
| `LICENSE` | The GPL 3.0 licence. |

### Rebuild the application

It needs Python 3.12 with the dependencies in `codigo/pyproject.toml`. From the `codigo/` folder:

```
python scripts/build.py
python scripts/panel_datos.py
cd panel/analisis && python -X utf8 recalcular.py && cd ../..
python panel/generar.py
```

The result is `codigo/panel/index.html`. The tests run with `pytest` and need Node.js.

### Licences and credits

The code uses the GPL 3.0 licence, included in [`LICENSE`](LICENSE). Third-party data and materials keep their own terms:

- Cartography © OpenStreetMap contributors (ODbL), OpenMapTiles and OpenFreeMap. The relief comes from Mapzen Terrain Tiles.
- The DGA series at Los Almendros was compiled by Minería Transparente (CC BY 4.0). The readings from 23 to 26 December come directly from the DGA.
- The canal layouts come from the National Irrigation Commission and the Asociación de Canalistas de Mallarauco.
- The species records come from the studies cited in `codigo/panel/biodiversidad/referencias.csv`.
- The citizen reports belong to the Observatorio Ciudadano Río Mapocho and are cited with their folio number.
- The other 2026 spills use the tailings geochemistry from SERNAGEOMIN, the SMA reports, the DGA flows compiled by CR2, the canals of the National Irrigation Commission and the wells of the DGA and the DOH. Each case links to its news report or official document.
- The DM Sans font uses the SIL OFL licence, included in `codigo/panel/fuentes/assets/OFL.txt`. The charts use D3, © Mike Bostock.
- The 672 images of the field guide come from Wikimedia Commons and iNaturalist, each with its licence and author in `CREDITOS.csv`. The nine category drawings were generated with AI.
- The water-quality surveillance results are from the Ministry of Health (DEIS), in its preliminary edition of 29 December.
- The logo belongs to DIINF USACH.
