# tesis/

[Español](#español) · [English](#english)

## Español

Esta carpeta es el módulo Tesis y memorias de [ResearchAnalyser](../README.md). La página `index.html` toma jQuery, DataTables, plotly.js, vis-network, Font Awesome y la hoja `interface.css` de [../publicaciones/](../publicaciones/), lee los datos de [data/](data/) y usa los archivos comunes que están en la raíz de la app.

### Página y scripts

`index.html` carga, después de las librerías y de `data/data.js`, estos scripts en orden: `app_clave.js`, `app.js`, `app_profile.js`, `app_views.js`, `app_report.js`, `app_init.js`, `app_wordcloud.js`, `app_compare.js`, `app_analytics.js`, `../asistente.js`, `app_chat.js`, `app_i18n.js`, los tres scripts comunes de la raíz (`../institutional.js`, `../theme.js` y `../academic-tools.js`) y al final `interface.js`.

| Archivo | Qué hace |
|---|---|
| `index.html` | Arma la página del módulo; su pie indica el periodo de la base (2015 a 2025) y la fecha de actualización. |
| `app.js` | Es el núcleo: paleta de colores, programas estandarizados, funciones de apoyo y filtros de la consulta (periodo, unidad, enlace al repositorio y tipo de trabajo). |
| `app_init.js` | Lee el CSV separado por comas, carga `window.MEMORIAS_CSV` y `window.ACADEMICOS_CSV` desde `data/data.js`, conecta los eventos y arranca el módulo. Si `data.js` no define esas variables, pide `data/memorias.csv` y `data/academicos.csv` con `fetch`, lo que solo funciona cuando la carpeta se sirve por http. |
| `app_views.js` | Dibuja las vistas Resumen, Indicadores, Dominio y Registros, y coordina el redibujo de todas. |
| `app_profile.js` | Arma el perfil de cada académico: tarjeta, rol de guía o co-guía, diagrama de flujo de áreas, red de coautorías y nube de palabras. |
| `app_compare.js` | Compara dos académicos, o uno contra el resto del departamento, con una prueba chi cuadrado y residuos estandarizados. |
| `app_analytics.js` | Calcula hallazgos automáticos, oportunidades de colaboración y alertas de continuidad, y ofrece un buscador global. |
| `app_wordcloud.js` | Dibuja la nube de palabras con un motor propio, sin librerías. El tamaño indica la frecuencia y el color destaca solo las seis palabras más frecuentes. |
| `app_report.js` | Genera los informes HTML y CSV de cada vista con los filtros activos; el encabezado del informe indica el tipo de trabajo cuando hay uno elegido. |
| `app_chat.js` | Configura el asistente para esta base; el motor está en `../asistente.js`. |
| `app_i18n.js` | Traduce la interfaz al portugués y al inglés y maneja las ayudas y las referencias ACM. |
| `app_clave.js` | Pide la contraseña antes de descargar la base completa y guarda solo su hash SHA-256. Es idéntico al de `../publicaciones/`. |
| `interface.js` | Agrega la capa de navegación y presentación del módulo (Resumen, catálogo, buscador rápido de la cabecera y barra de la consulta activa) sobre las funciones originales de filtro, análisis, perfiles e informes. |
| `regenerar_datos.py` | Reescribe `data/data.js` desde `data/memorias.csv` y `data/academicos.csv`. Se ejecuta con `python regenerar_datos.py` dentro de esta carpeta. |

### Programas y tipo de trabajo

La base registra el programa en dos columnas, `PREGRADO` y `POSGRADO` (ver [data/](data/)). `app.js` deja cada trabajo con la lista de sus programas oficiales, siempre con el mismo nombre, y esa lista la usan los filtros, los gráficos, las tablas, los indicadores, los informes y el asistente. Un trabajo de magíster que se convalida como trabajo de titulación de la carrera cuenta en los dos programas, así que Pregrado y Posgrado pueden sumar más que el total.

Seis trabajos de 2025 traen el programa combinado en `PREGRADO`, como "INGENIERÍA CIVIL EN INFORMÁTICA/Magister". La app los cuenta en su carrera y en el Magíster en Ingeniería Informática, que en la base es el único magíster que se cursa junto con una carrera; si `POSGRADO` indica otro magíster, vale lo que dice esa columna. Un programa que no esté en la lista de `app.js` aparece con su propio nombre.

"Tipo de trabajo", en "Cambiar filtros", es el único selector de programa del módulo. Permite elegir todo el pregrado, todo el posgrado o un programa, y cada opción muestra cuántos trabajos tiene con el resto de la consulta.

### Estilos

| Archivo | Qué hace |
|---|---|
| `styles.css` | Hoja original del módulo, que se conserva para los gráficos heredados; la página la carga. |
| `interface.css` | Ajusta el espacio de trabajo del módulo encima de `styles.css` y de `../publicaciones/interface.css`. |

Después de estas hojas, la página carga `../institutional.css`, `../academic-tools.css` y al final `../theme.css`, que define el diseño actual. Las tipografías están en `../publicaciones/fonts/` y los logos en `../assets/`: la página usa `logo.png` en la cabecera y `logo2.png` como ícono de la pestaña, y `app_profile.js` usa `logo2.png` en los perfiles.

### Carpeta de datos

- [data/](data/): trabajos de título, académicos, los Excel de origen, la versión empaquetada y el conversor en R.

## English

This folder is the Theses and projects module of [ResearchAnalyser](../README.md). Its `index.html` page takes jQuery, DataTables, plotly.js, vis-network, Font Awesome and the `interface.css` stylesheet from [../publicaciones/](../publicaciones/), reads the data in [data/](data/) and uses the shared files at the root of the app.

### Page and scripts

After the libraries and `data/data.js`, `index.html` loads these scripts in order: `app_clave.js`, `app.js`, `app_profile.js`, `app_views.js`, `app_report.js`, `app_init.js`, `app_wordcloud.js`, `app_compare.js`, `app_analytics.js`, `../asistente.js`, `app_chat.js`, `app_i18n.js`, the three shared scripts at the root (`../institutional.js`, `../theme.js` and `../academic-tools.js`) and finally `interface.js`.

| File | What it does |
|---|---|
| `index.html` | Builds the module page; its footer states the period of the database (2015 to 2025) and the update date. |
| `app.js` | Core of the module: colour palette, standardised programmes, helper functions and the query filters (period, unit, repository link and type of work). |
| `app_init.js` | Parses the comma-separated CSV, loads `window.MEMORIAS_CSV` and `window.ACADEMICOS_CSV` from `data/data.js`, wires the events and starts the module. When `data.js` does not define those variables, it requests `data/memorias.csv` and `data/academicos.csv` with `fetch`, which only works when the folder is served over http. |
| `app_views.js` | Draws the Overview, Indicators, Domain and Records views and coordinates redrawing all of them. |
| `app_profile.js` | Builds each academic's profile: card, supervisor or co-supervisor role, area flow diagram, co-authorship network and word cloud. |
| `app_compare.js` | Compares two academics, or one against the rest of the department, with a chi-squared test and standardised residuals. |
| `app_analytics.js` | Computes automatic insights, collaboration opportunities and continuity alerts, and provides a global search. |
| `app_wordcloud.js` | Draws the word cloud with its own engine, without libraries. Size shows frequency and colour highlights only the six most frequent words. |
| `app_report.js` | Generates the HTML and CSV reports of each view with the active filters; the report header states the type of work when one is selected. |
| `app_chat.js` | Configures the assistant for this database; the engine lives in `../asistente.js`. |
| `app_i18n.js` | Translates the interface into Portuguese and English and handles the help texts and the ACM references. |
| `app_clave.js` | Asks for the password before the full database is downloaded and stores only its SHA-256 hash. It is identical to the one in `../publicaciones/`. |
| `interface.js` | Adds the module's navigation and presentation layer (Overview, catalogue, quick search in the header and the bar with the active query) on top of the original filter, analysis, profile and report functions. |
| `regenerar_datos.py` | Rewrites `data/data.js` from `data/memorias.csv` and `data/academicos.csv`. Run it with `python regenerar_datos.py` inside this folder. |

### Programmes and type of work

The database records the programme in two columns, `PREGRADO` (undergraduate) and `POSGRADO` (graduate); see [data/](data/). `app.js` gives each project the list of its official programmes, always under the same name, and that list feeds the filters, charts, tables, indicators, reports and the assistant. A master's project that is accepted as the degree project of an undergraduate programme counts in both programmes, so Undergraduate and Graduate can add up to more than the total.

Six projects from 2025 carry a combined programme in `PREGRADO`, such as "INGENIERÍA CIVIL EN INFORMÁTICA/Magister". The app counts them in their undergraduate programme and in the Magíster en Ingeniería Informática, which is the only master's programme in the database taken together with an undergraduate one; when `POSGRADO` names another master's programme, that column wins. A programme that is not in the list in `app.js` appears under its own name.

"Tipo de trabajo" (type of work), under "Cambiar filtros" (change filters), is the only programme selector in the module. It selects all undergraduate projects, all graduate projects or one programme, and each option shows how many projects it has with the rest of the query.

### Stylesheets

| File | What it does |
|---|---|
| `styles.css` | Original stylesheet of the module, kept for the legacy charts; the page loads it. |
| `interface.css` | Adjusts the module workspace on top of `styles.css` and `../publicaciones/interface.css`. |

After these stylesheets, the page loads `../institutional.css`, `../academic-tools.css` and finally `../theme.css`, which defines the current design. The fonts are in `../publicaciones/fonts/` and the logos in `../assets/`: the page uses `logo.png` in the header and `logo2.png` as the browser tab icon, and `app_profile.js` uses `logo2.png` in the profiles.

### Data folder

- [data/](data/): degree projects, academics, the source Excel files, the packed version and the R converter.
