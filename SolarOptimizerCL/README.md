# SolarOptimizerCL

[Español](#español) · [English](#english)

## Español

SolarOptimizerCL ayuda a una empresa chilena a decidir si le conviene instalar paneles solares, baterías o ambos. Simula un año completo, hora a hora, con y sin el sistema, calcula las dos boletas con las tarifas vigentes y la Ley 21.118 de generación distribuida (net billing), y recomienda el tamaño de mayor valor actual neto. Cubre 343 comunas, todas las de Chile salvo Isla de Pascua, Juan Fernández y la Antártica, y está en castellano, inglés y portugués.

Es la versión nueva de una app Shiny anterior; la herramienta de decisión original se publicó en 2019 (ver [Cómo citar](#cómo-citar)). Está publicada en <https://mvillalobosc.diinf.usach.cl/SolarAPP/> y su código es abierto, con licencia MIT. Todo el cálculo corre en el navegador, así que los datos de la empresa no salen de su computador. La app es un solo archivo, `index.html`, que también abre con doble clic y en el modo simple funciona sin internet.

### Cómo abrirlo

En línea, en <https://mvillalobosc.diinf.usach.cl/SolarAPP/>. Para usarla en el propio computador, con doble clic en `index.html`. También se puede publicar copiando ese archivo en cualquier servidor de archivos estáticos.

### Contenido

```
SolarOptimizerCL/
├── README.md
├── LICENSE                  licencia MIT del código y avisos de las bibliotecas y datos de terceros
├── index.html               la app completa en un solo archivo (la arma scripts/construir.sh)
├── src/                     código fuente, ver src/README.md
│   ├── index.template.html  plantilla de la página
│   ├── app.css, interfaz.css estilos generales y de navegación
│   ├── i18n.js              textos en castellano, inglés y portugués
│   ├── *.i18n.js            textos de la interfaz, del mapa, del paso 4 y de la cuadrícula de tamaños
│   ├── motor.js             motor de cálculo
│   ├── app.js               interfaz, archivos y reporte
│   ├── mapa.js, mapa.css    mapa del modo avanzado
│   ├── sistema.js, sistema.css brújula de orientación y vista de producción del paso 4
│   └── matriz.js, matriz.css cuadrícula de VAN de la pestaña «Otros tamaños»
├── vendor/                  Chart.js 4.6.3, Leaflet 1.9.4 y la fuente Lexend (en base64) que se incrustan
├── data/                    datos de entrada, ver data/README.md
│   ├── comunas.json         comunas, clima y distribuidoras
│   ├── tarifas.json         precios de los pliegos tarifarios
│   ├── perfiles.json        formas de curva de consumo
│   └── parametros.json      costos, factores y normas
├── build/                   datos ya procesados que se incrustan en index.html
│   ├── datos.js             comunas, tarifas, perfiles y parámetros (scripts/build_datos.py)
│   ├── horario.js           radiación y temperatura horarias de 2025 (scripts/build_horario.py)
│   └── limites.js           límites comunales simplificados (scripts/build_limites.py)
├── scripts/                 construcción de los datos y de index.html, ver scripts/README.md
└── test/                    pruebas del motor y de la interfaz, ver test/README.md
```

`build/` lo escriben los scripts; se versiona porque `index.html` se arma a partir de esos archivos y algunos de sus insumos no se distribuyen (ver [`scripts/README.md`](scripts/README.md)).

### Pasos

La app avanza en cinco pasos, marcados en el arco de arriba. Cada paso tiene a la derecha un recuadro que cambia con los datos.

| Paso | Qué se hace |
|---|---|
| 1. Ubicación | Modo simple: región, comuna y distribuidora. Modo avanzado: además se busca la dirección de la empresa, se marca en un mapa satelital y se dibuja el techo o el terreno para calcular sus m². |
| 2. Consumo | Un perfil típico (38 formas de curva según la jornada de días hábiles y de fin de semana) escalado a los kWh de cada mes, o el archivo de mediciones de la empresa (CSV de 15 minutos o de una hora). |
| 3. Tarifa | La opción tarifaria de la boleta (BT1 a AT4.3) con los precios del pliego tarifario vigente de la distribuidora. Los precios quedan en la sección «Ver y editar precios»; cada uno se puede cambiar y lleva su origen: oficial, estimado o escrito por el usuario. |
| 4. Sistema | Superficie, empalme, inclinación y orientación, esta con una brújula de ocho rumbos; paneles, baterías o ambos; duración de la batería; costos por tamaño y parámetros económicos (tasa, horizonte, mantención, recambios y otros). |
| 5. Resultado | El sistema recomendado con sus cinco cifras y un gráfico a la vez, que se elige con pestañas: energía usada, inyección, un día típico, boleta, flujo de caja y otros tamaños. Esta última pestaña muestra una cuadrícula con el VAN de cada combinación de paneles y baterías; al elegir una celda se ve su detalle. El explorador para probar otros tamaños, la comparación con no hacer nada, solo paneles, solo baterías y ambos, y los supuestos y fuentes son secciones que se abren. El reporte para imprimir lleva todo. |

### Modo simple y modo avanzado

El paso 1 parte en modo simple, igual que la versión anterior: se elige la comuna y la superficie para paneles se escribe en el paso 4.

El modo avanzado agrega un mapa con tres herramientas:

- **Buscar la dirección.** Se escribe calle, número y comuna y se elige el resultado. La app marca la empresa, cambia sola la región y la comuna y acerca el mapa. La búsqueda usa Photon (Komoot) y, si no responde o no encuentra nada, Nominatim; ambos usan datos de OpenStreetMap. Si el número no aparece, se elige la calle y se arrastra el marcador.
- **Marcar la empresa.** Con un clic en el mapa o arrastrando el marcador. La comuna se obtiene de los límites comunales de la Biblioteca del Congreso Nacional (BCN), incrustados en la app, y el punto se usa para calcular la posición del sol. La radiación, la temperatura y la tarifa siguen siendo las de la comuna.
- **Dibujar la superficie.** Con clics en las esquinas del techo o del terreno, cerrando en el primer punto o con doble clic. Se pueden dibujar varias figuras, mover sus esquinas y borrarlas con opción de deshacer. La superficie se calcula sobre el elipsoide WGS84 y pasa al paso 4, donde se puede corregir. Una figura con lados que se cruzan no se suma.

"Guardar evaluación" guarda también el punto marcado y el dibujo.

### Ayudas y decisiones de uso

- **Botón "?".** Cada término, cifra y campo tiene un "?" que explica qué significa y de dónde sale.
- **Ayuda.** El botón de arriba abre un panel con cómo usar la app, un glosario, el método de cálculo y las fuentes.
- **Errores en su lugar.** Si falta un dato, la app no avanza: marca el campo y dice qué falta.
- **Guardar, abrir e imprimir.** "Guardar evaluación" descarga un archivo con todos los datos en la carpeta de descargas, "Abrir evaluación" lo carga de nuevo y el paso 5 imprime un reporte.
- **Cada acceso una sola vez.** Los pasos se recorren con el arco y los botones Anterior y Continuar; ningún botón se repite en otro lugar.
- **Colores con un solo significado.** Paleta corporativa de la USACH: naranjo para el sol, azul para la red, morado para la batería, amarillo para la inyección, turquesa para el ahorro y gris para el consumo. Ningún dato depende solo del color.
- **Lectura.** Letra Lexend, pensada para leer con facilidad, sin barra en los ceros de montos y horas. Funciona con teclado, lector de pantalla y teléfono.

### Cálculo

- **Sol.** Datos horarios reales de 2025 de cada comuna, descargados de NASA POWER en las coordenadas de la comuna: radiación global horizontal, radiación difusa y temperatura del aire, hora por hora (8.760 horas). La app no genera datos de radiación. Cada hora UTC se lleva a la hora local, la directa es la global menos la difusa, y la radiación se lleva al plano de los paneles con el modelo HDKR (Duffie y Beckman, 2013), descontando la temperatura de las celdas (modelo NOCT con la temperatura horaria) y las pérdidas del sistema. Es un solo año de datos satelitales, así que no recoge la variación entre años.
- **Consumo.** El perfil elegido se escala para que cada mes sume los kWh ingresados; si se sube un archivo, se usa el año medido.
- **Batería.** Se carga con el sol que sobra y, si conviene, desde la red fuera de punta; se descarga para bajar la demanda en punta y la máxima del mes.
- **Boleta.** Fórmulas del Decreto 5T de 2024 para cada opción tarifaria, recargo FET por tramo y horas de punta del Sistema Eléctrico Nacional o de los sistemas medianos. La inyección se valora al precio del pliego y se descuenta de toda la boleta; el saldo anual se paga o se pierde, según se elija.
- **Evaluación.** Valor actual neto, tasa interna de retorno y recuperación, en pesos de hoy, con mantención, recambio de inversores, reposición de baterías por ciclos y años, pérdida de rendimiento de los paneles y alza real de tarifas. El costo por kWp y por kWh baja con el tamaño.
- **Búsqueda del óptimo.** La app evalúa cientos de combinaciones de paneles y baterías dentro de los límites de superficie, empalme y los 300 kW de la ley, y muestra la de mayor valor actual neto.

### Datos

| Archivo | Qué trae | Fuente |
|---|---|---|
| `data/comunas.json` | 345 comunas (todas salvo la Antártica) con código, región, centroide, radiación y temperatura mensuales (climatología, ya no la usa el cálculo) y distribuidoras. La app usa 343: deja fuera Isla de Pascua y Juan Fernández, que son sistemas eléctricos aislados. Las 15 comunas sin pliego propio usan el de una comuna vecina como referencia, y la app lo avisa. | Códigos y centroides del TopoJSON de la BCN en react-chile-map 0.2.1; clima NASA POWER 2001-2025 compilado por el proyecto energia-chile |
| `data/tarifas.json` | 140 conjuntos tarifarios de 15 distribuidoras, netos y vigentes desde el 1 de noviembre de 2026, con la calidad de cada cargo (del pliego o estimado). | Pliegos oficiales de cada distribuidora, en las lecturas de energia-chile y tarifa-electrica-chile y del pliego de Enel |
| `data/perfiles.json` | 38 formas de curva: 28 anonimizadas de la versión anterior (sin nombres de empresas ni potencias) y 10 de referencia. | Perfiles de 15 minutos de la app Shiny de 2019 |
| `data/parametros.json` | Costos de paneles y baterías por tamaño, dólar, factor de emisión, horas de punta, FET, límite del net billing y feriados de 2027. | Índice de Precios de Sistemas Fotovoltaicos 2026 del Ministerio de Energía, Banco Central, Cochilco 2025, decretos 4T, 8T y 10T, Ley 21.118 |
| `build/horario.js` | Series horarias de 2025 de las 343 comunas (radiación global y difusa, temperatura), 157 series distintas porque las comunas que caen en la misma celda comparten serie. | API horaria de NASA POWER (comunidad RE, hora UTC), con `scripts/build_horario.py` |
| `build/limites.js` | Límites de las 343 comunas, simplificados entre 5 y 400 m según el tamaño de la comuna. | Capa de comunas de la BCN en el paquete comunas-chile-mjt-promesa 1.0.1 |

Cada archivo de `data/` trae en sus campos `fuente_*` o `nota` el detalle de su origen. Las tarifas cambian cada semestre: hay que revisar que los precios coincidan con la boleta.

### Qué usa internet

En el modo simple, nada. En el modo avanzado, el navegador descarga las imágenes satelitales y el callejero de Esri (World Imagery y World Street Map) y envía la dirección escrita a Photon y, si hace falta, a Nominatim. La app no envía ningún otro dato. Sin conexión, el mapa muestra igual el contorno de la comuna y la superficie se puede escribir en el paso 4.

Esri permite usar sus imágenes sin costo cuando la aplicación no genera ingresos, las atribuye, pide menos de un millón de teselas al mes y quien la publica tiene una cuenta gratuita de desarrollador de ArcGIS. Photon y Nominatim aceptan búsquedas puntuales sin clave y no garantizan disponibilidad.

### Idiomas

Todos los textos están en `src/i18n.js`, con las mismas claves en castellano, inglés y portugués. El idioma se cambia arriba a la derecha y el navegador lo recuerda.

### Reconstruir `index.html`

```
sh scripts/construir.sh
```

Necesita solo Python 3, sin internet ni npm: las bibliotecas vienen en `vendor/`. Los detalles, y cómo rehacer los datos de `build/`, están en [`scripts/README.md`](scripts/README.md).

### Pruebas

`test/` trae pruebas del motor (Node.js) y de la interfaz en Chrome (Python con Playwright). Ver [`test/README.md`](test/README.md).

### Licencia

El código está bajo licencia MIT. Las bibliotecas incrustadas en `index.html` (Chart.js, Leaflet y Lexend), los datos y los servicios de mapas conservan sus propios términos, que resume [`LICENSE`](LICENSE).

### Cómo citar

La versión anterior de la herramienta:

Troncoso, N., Rojo-González, L., Villalobos, M., Vásquez, Ó. C., & Chávez, H. (2019). *Economic decision-making tool for distributed solar photovoltaic panels and storage: The case of Chile*. Energy Procedia, 159, 388-393. <https://doi.org/10.1016/j.egypro.2018.12.071>

### Contacto

Manuel Villalobos Cid, Departamento de Ingeniería Informática, Universidad de Santiago de Chile: manuel.villalobos@usach.cl.

## English

SolarOptimizerCL helps a Chilean business decide whether it should install solar panels, batteries or both. It simulates a whole year, hour by hour, with and without the system, computes both bills with the current tariffs and Law 21,118 on distributed generation (net billing), and recommends the size with the highest net present value. It covers 343 municipalities, all of Chile except Easter Island, Juan Fernández and the Antarctic territory, and it is available in Spanish, English and Portuguese.

It is the new version of an earlier Shiny app; the original decision tool was published in 2019 (see [How to cite](#how-to-cite)). It is published at <https://mvillalobosc.diinf.usach.cl/SolarAPP/> and its code is open source under the MIT license. All the computation runs in the browser, so the business data never leave its computer. The app is a single file, `index.html`, that also opens with a double click and works offline in simple mode.

### How to open it

Online, at <https://mvillalobosc.diinf.usach.cl/SolarAPP/>. To use it on your own computer, double-click `index.html`. It can also be published by copying that file to any static file server.

### Contents

```
SolarOptimizerCL/
├── README.md
├── LICENSE                  MIT licence of the code and notices of third-party libraries and data
├── index.html               the whole app in one file (built by scripts/construir.sh)
├── src/                     source code, see src/README.md
│   ├── index.template.html  page template
│   ├── app.css, interfaz.css general and navigation styles
│   ├── i18n.js              texts in Spanish, English and Portuguese
│   ├── *.i18n.js            texts of the interface, the map, step 4 and the size grid
│   ├── motor.js             calculation engine
│   ├── app.js               interface, files and report
│   ├── mapa.js, mapa.css    advanced-mode map
│   ├── sistema.js, sistema.css orientation compass and production view of step 4
│   └── matriz.js, matriz.css NPV grid of the "Other sizes" tab
├── vendor/                  Chart.js 4.6.3, Leaflet 1.9.4 and the Lexend font (base64) that are embedded
├── data/                    input data, see data/README.md
│   ├── comunas.json         municipalities, climate and distribution companies
│   ├── tarifas.json         tariff schedule prices
│   ├── perfiles.json        load curve shapes
│   └── parametros.json      costs, factors and regulations
├── build/                   processed data embedded in index.html
│   ├── datos.js             municipalities, tariffs, profiles and parameters (scripts/build_datos.py)
│   ├── horario.js           hourly 2025 irradiance and temperature (scripts/build_horario.py)
│   └── limites.js           simplified municipal boundaries (scripts/build_limites.py)
├── scripts/                 build of the data and of index.html, see scripts/README.md
└── test/                    tests of the engine and the interface, see test/README.md
```

The scripts write `build/`; it is versioned because `index.html` is assembled from those files and some of their inputs are not distributed (see [`scripts/README.md`](scripts/README.md)).

### Steps

The app moves through five steps, shown on the arc at the top. Each step has a box on the right that changes with the data.

| Step | What you do |
|---|---|
| 1. Location | Simple mode: region, municipality and distribution company. Advanced mode: you also search for the business address, mark it on a satellite map and draw the roof or plot to compute its m². |
| 2. Consumption | A typical profile (38 curve shapes by weekday and weekend schedule) scaled to the kWh of each month, or the business's meter readings (15-minute or hourly CSV). |
| 3. Tariff | The tariff option on the bill (BT1 to AT4.3) with the prices of the distribution company's current tariff schedule. The prices are in the "View and edit rates" section; each one can be changed and shows its origin: official, estimated or typed by the user. |
| 4. System | Area, grid connection, tilt and orientation, the latter with an eight-point compass; panels, batteries or both; battery duration; costs by size and economic parameters (rate, horizon, maintenance, replacements and others). |
| 5. Results | The recommended system with its five figures and one chart at a time, chosen with tabs: energy used, export, a typical day, bill, cash flow and other sizes. This last tab shows a grid with the NPV of each combination of panels and batteries; selecting a cell shows its detail. The explorer to try other sizes, the comparison with doing nothing, panels only, batteries only and both, and the assumptions and sources are sections that open. The printable report includes everything. |

### Simple and advanced mode

Step 1 starts in simple mode, as in the previous version: you choose the municipality and type the area for panels in step 4.

Advanced mode adds a map with three tools:

- **Search for the address.** You type street, number and municipality and pick the result. The app marks the business, sets the region and municipality and zooms in. The search uses Photon (Komoot) and, if it does not answer or finds nothing, Nominatim; both use OpenStreetMap data. If the number is not found, you pick the street and drag the marker.
- **Mark the business.** With a click on the map or by dragging the marker. The municipality comes from the municipal boundaries of the Library of the National Congress of Chile (BCN), embedded in the app, and the point is used to compute the sun position. Irradiation, temperature and the tariff remain those of the municipality.
- **Draw the area.** With clicks on the corners of the roof or plot, closing on the first point or with a double click. You can draw several shapes, move their corners and delete them with an undo option. The area is computed on the WGS84 ellipsoid and goes to step 4, where it can be corrected. A shape with crossing sides is not counted.

"Save assessment" also saves the marked point and the drawing.

### Help and design decisions

- **"?" button.** Every term, figure and field has a "?" that explains what it means and where it comes from.
- **Help.** The button at the top opens a panel with how to use the app, a glossary, the calculation method and the sources.
- **Errors in place.** If a value is missing, the app does not move on: it marks the field and says what is missing.
- **Save, open and print.** "Save assessment" downloads a file with all the data to the downloads folder, "Open assessment" loads it again and step 5 prints a report.
- **Each control only once.** Steps are reached through the arc and the Back and Continue buttons; no button is repeated elsewhere.
- **Colours with a single meaning.** USACH corporate palette: orange for the sun, blue for the grid, purple for the battery, yellow for exports, turquoise for savings and grey for consumption. No value depends on colour alone.
- **Readability.** Lexend typeface, designed for easy reading, without slashed zeros in amounts and times. It works with keyboard, screen readers and phones.

### Calculation

- **Sun.** Real hourly 2025 data of each municipality, downloaded from NASA POWER at the coordinates of the municipality: global horizontal irradiance, diffuse irradiance and air temperature, hour by hour (8,760 hours). The app generates no radiation data. Each UTC hour is moved to local time, beam irradiance is global minus diffuse, and irradiance is transposed to the panel plane with the HDKR model (Duffie and Beckman, 2013), discounting cell temperature (NOCT model with the hourly temperature) and system losses. It is a single year of satellite-derived data, so it does not cover the variation between years.
- **Consumption.** The chosen profile is scaled so that each month adds up to the kWh entered; if a file is uploaded, the measured year is used.
- **Battery.** It charges with surplus sun and, when it pays off, from the grid outside peak hours; it discharges to cut peak-hour demand and the monthly maximum.
- **Bill.** Formulas of Decree 5T of 2024 for each tariff option, FET surcharge by consumption band and peak hours of the National Electric System or the medium-sized systems. Exported energy is valued at the schedule price and deducted from the whole bill; the yearly surplus is paid or lost, as chosen.
- **Evaluation.** Net present value, internal rate of return and payback, in today's pesos, with maintenance, inverter replacement, battery replacement by cycles and years, panel degradation and real tariff increase. The cost per kWp and per kWh falls with size.
- **Search for the optimum.** The app evaluates hundreds of panel and battery combinations within the area, grid connection and 300 kW legal limits, and shows the one with the highest net present value.

### Data

| File | What it holds | Source |
|---|---|---|
| `data/comunas.json` | 345 municipalities (all except the Antarctic territory) with code, region, centroid, monthly irradiation and temperature (climatology, no longer used by the calculation) and distribution companies. The app uses 343: it leaves out Easter Island and Juan Fernández, which are isolated power systems. The 15 municipalities without their own schedule use a neighbouring one as reference, and the app says so. | Codes and centroids from the BCN TopoJSON in react-chile-map 0.2.1; NASA POWER 2001-2025 climatology compiled by the energia-chile project |
| `data/tarifas.json` | 140 tariff sets of 15 distribution companies, before VAT and in force since 1 November 2026, with the quality of each charge (from the schedule or estimated). | Official schedules of each company, as read by energia-chile and tarifa-electrica-chile and from the Enel schedule |
| `data/perfiles.json` | 38 curve shapes: 28 anonymised from the previous version (without company names or power levels) and 10 reference shapes. | 15-minute profiles of the 2019 Shiny app |
| `data/parametros.json` | Panel and battery costs by size, exchange rate, emission factor, peak hours, FET, net billing limit and 2027 public holidays. | Ministry of Energy 2026 Photovoltaic System Price Index, Central Bank of Chile, Cochilco 2025, decrees 4T, 8T and 10T, Law 21,118 |
| `build/horario.js` | Hourly 2025 series of the 343 municipalities (global and diffuse irradiance, temperature), 157 distinct series because municipalities in the same grid cell share one. | NASA POWER hourly API (RE community, UTC), with `scripts/build_horario.py` |
| `build/limites.js` | Boundaries of the 343 municipalities, simplified between 5 and 400 m depending on the size of the municipality. | BCN municipal layer in the comunas-chile-mjt-promesa 1.0.1 package |

Each file in `data/` gives the detail of its origin in its `fuente_*` or `nota` fields. Tariffs change every six months: check that the prices match the bill.

### What uses the internet

In simple mode, nothing. In advanced mode, the browser downloads Esri satellite and street images (World Imagery and World Street Map) and sends the typed address to Photon and, if needed, to Nominatim. The app sends no other data. Offline, the map still shows the municipal outline and the area can be typed in step 4.

Esri allows free use of its images when the application generates no revenue, credits them, requests fewer than one million tiles a month and whoever publishes it has a free ArcGIS developer account. Photon and Nominatim accept occasional searches without a key and do not guarantee availability.

### Languages

All texts are in `src/i18n.js`, with the same keys in Spanish, English and Portuguese. The language is chosen at the top right and the browser remembers it.

### Rebuilding `index.html`

```
sh scripts/construir.sh
```

It needs only Python 3, with no internet or npm: the libraries come in `vendor/`. The details, and how to rebuild the data in `build/`, are in [`scripts/README.md`](scripts/README.md).

### Tests

`test/` has tests of the engine (Node.js) and of the interface in Chrome (Python with Playwright). See [`test/README.md`](test/README.md).

### Licence

The code is under the MIT licence. The libraries embedded in `index.html` (Chart.js, Leaflet and Lexend), the data and the map services keep their own terms, summarised in [`LICENSE`](LICENSE).

### How to cite

The previous version of the tool:

Troncoso, N., Rojo-González, L., Villalobos, M., Vásquez, Ó. C., & Chávez, H. (2019). *Economic decision-making tool for distributed solar photovoltaic panels and storage: The case of Chile*. Energy Procedia, 159, 388-393. <https://doi.org/10.1016/j.egypro.2018.12.071>

### Contact

Manuel Villalobos Cid, Department of Informatics Engineering, Universidad de Santiago de Chile: manuel.villalobos@usach.cl.
