# js

[Español](#español) · [English](#english)

## Español

Esta carpeta tiene el código que corre en el navegador. Son seis scripts clásicos, sin módulos ni dependencias aparte de Leaflet, que `index.html` carga en este orden después de los archivos de [data/](../data/).

| Archivo | Variable global | Qué hace |
|---|---|---|
| `motor.js` | `window.Motor` | Cálculo numérico sin tocar la página: simplex de dos fases con la regla de Bland, DEA envolvente con segunda etapa de holguras, metas y pares de referencia, índice de Malmquist, SFA semi-normal por máxima verosimilitud (BFGS), mínimos cuadrados con errores HC1, PCA, k-medias con refinamiento de Hartigan, silueta y las distribuciones normal y t de Student. También corre en Node. |
| `datos.js` | `window.Datos` | Limpieza de la base: ceros y negativos como faltantes, deflactación con el IPC, quiebres de serie, valores atípicos, lectura y fusión de un CSV con años nuevos y escritura de CSV. También corre en Node. |
| `i18n.js` | `window.I18N` | Los textos de la interfaz en castellano (`es`), inglés (`en`) y portugués (`pt`), con las mismas claves en los tres idiomas. `{n}` recibe un valor y `{n?singular\|plural}` elige la forma según `n`. |
| `graficos.js` | `window.Graficos` | Gráficos en SVG dibujados con el ancho real de su contenedor: líneas por año, dispersión (con escalas logarítmicas y flechas de biplot), barras horizontales, enjambre por grupo, bosque de coeficientes y tira de posición, todos con globo de ayuda. Los de puntos responden al punto más cercano al puntero y se recorren con las flechas; los de líneas y barras llevan una tabla oculta para lectores de pantalla. |
| `app.js` | `window.PE` | Estado del panel (filtros, cálculo, pestaña, hospital elegido), llamadas al motor con memoria de resultados, fila de filtros, cajón «Ajustar el cálculo», pestañas, idioma, carga de CSV y descarga de datos limpios. |
| `vistas.js` | `window.PE.vistas` | Arma cada pestaña (Resumen, Eficiencia, Productividad, Comparar, Determinantes, Grupos y Datos), el mapa de Leaflet con el mapa base de CARTO, las tablas ordenables y la columna del hospital elegido, con su análisis en palabras. |

`motor.js` y `datos.js` no dependen de la página, así que las pruebas de [test/](../test/) los cargan directo en Node.

## English

This folder holds the code that runs in the browser. There are six classic scripts, with no modules or dependencies other than Leaflet, which `index.html` loads in this order after the files in [data/](../data/).

| File | Global variable | What it does |
|---|---|---|
| `motor.js` | `window.Motor` | Numerical engine that does not touch the page: two-phase simplex with Bland's rule, envelopment DEA with a second slack stage, targets and reference peers, Malmquist index, half-normal SFA by maximum likelihood (BFGS), least squares with HC1 errors, PCA, k-means with Hartigan refinement, silhouette, and the normal and Student t distributions. It also runs in Node. |
| `datos.js` | `window.Datos` | Data cleaning: zeros and negatives as missing, CPI deflation, series breaks, outliers, reading and merging a CSV with new years, and writing CSV. It also runs in Node. |
| `i18n.js` | `window.I18N` | Interface texts in Spanish (`es`), English (`en`) and Portuguese (`pt`), with the same keys in the three languages. `{n}` takes a value and `{n?singular\|plural}` picks the form according to `n`. |
| `graficos.js` | `window.Graficos` | SVG charts drawn at the real width of their container: lines by year, scatter (with log scales and biplot arrows), horizontal bars, beeswarm by group, coefficient forest and position strip, all with tooltips. Dot charts respond to the dot nearest the pointer and are browsed with the arrow keys; line and bar charts carry a hidden table for screen readers. |
| `app.js` | `window.PE` | Dashboard state (filters, calculation, tab, selected hospital), engine calls with a result cache, filter row, “Adjust the calculation” drawer, tabs, language, CSV loading and clean data download. |
| `vistas.js` | `window.PE.vistas` | Builds each tab (Overview, Efficiency, Productivity, Compare, Determinants, Clusters and Data), the Leaflet map with the CARTO base map, the sortable tables and the selected hospital column, with its analysis in words. |

`motor.js` and `datos.js` do not depend on the page, so the tests in [test/](../test/) load them directly in Node.
