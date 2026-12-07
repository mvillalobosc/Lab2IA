# publicaciones/

[Español](#español) · [English](#english)

## Español

Esta carpeta es el módulo Publicaciones de [ResearchAnalyser](../README.md). La página `index.html` carga las librerías de [lib/](lib/), los datos de [data/](data/), los scripts y estilos de esta carpeta y los archivos comunes que están en la raíz de la app, como `../theme.css` y `../asistente.js` (el [README del proyecto](../README.md#estructura) los lista todos). El módulo de tesis y la portada reutilizan las librerías de `lib/`, las tipografías de `fonts/` y `webfonts/`, y el módulo de tesis también usa la hoja `interface.css` de aquí.

### Página y scripts

`index.html` carga los scripts en este orden: librerías, `data/data.js`, `app_clave.js`, `app.js`, `app_viz.js`, `app_profile.js`, `../asistente.js`, `app_chat.js`, `app_analytics.js`, `app_init.js`, `app_i18n_ext.js`, los tres scripts comunes de la raíz (`../institutional.js`, `../theme.js` y `../academic-tools.js`) y al final `interface.js`.

| Archivo | Qué hace |
|---|---|
| `index.html` | Arma la página del módulo y su pie, que trae el contacto, la fecha de actualización de los datos y la cita del paper. |
| `app.js` | Es el núcleo: define la paleta, lee el CSV separado por `|`, calcula las métricas y guarda los textos de ayuda en castellano. Muestra los decimales con coma en castellano y portugués. |
| `app_init.js` | Trae las coordenadas y alias de países, conecta los eventos y el control de años, exporta CSV, arma los informes HTML y arranca el módulo leyendo `window.PAPERS_CSV`. |
| `app_viz.js` | Dibuja los perfiles y la vista de dominio, incluido el mapa de colaboración de Leaflet, y enlaza cada académico con Scopus y Web of Science. |
| `app_profile.js` | Arma el perfil individual de cada académico con autores, enlaces, cuartiles, citas, países e idiomas. La trayectoria muestra las citas acumuladas, y los cuartiles y tipos de documento van en barras segmentadas. |
| `app_analytics.js` | Calcula los hallazgos, la comparación con chi cuadrado y las oportunidades. |
| `app_chat.js` | Configura el asistente para esta base: campos, sinónimos y formato de las respuestas. El motor está en `../asistente.js`. |
| `app_i18n_ext.js` | Traduce al inglés y al portugués las ayudas y las tablas; el castellano vive en `app.js`. |
| `app_clave.js` | Pide la contraseña antes de descargar la base completa y guarda solo su hash SHA-256. Es idéntico al de `../tesis/`. |
| `interface.js` | Agrega la navegación por tareas, el Resumen (cifras clave, publicaciones por año y destacados), el dibujo diferido de las vistas, el catálogo completo de publicaciones y el buscador rápido de la cabecera, y construye los enlaces a `../index.html`. |
| `regenerar_datos.py` | Reescribe `data/data.js` desde `data/BD_papers.csv`. Se ejecuta con `python regenerar_datos.py` dentro de esta carpeta. |

### Estilos

| Archivo | Qué hace |
|---|---|
| `interface.css` | Importa `interface-components.css` y define la base de la interfaz. También la carga el módulo de tesis. |
| `interface-components.css` | Define tarjetas, secciones y componentes de la interfaz. |
| `summary.css` | Da estilo a la vista Resumen; todos sus selectores quedan dentro de `#p-resumen`. |

Después de estas hojas, la página carga `../institutional.css`, `../academic-tools.css` y al final `../theme.css`, que define el diseño actual y declara las tipografías.

### Recursos sin carpeta propia de documentación

- `fonts/` tiene ocho tipografías `woff2`: Atkinson Hyperlegible Next (400, 400 cursiva, 500, 700 y 800) para el texto y Fraunces (400, 400 cursiva y 600) para los títulos. Las declara `../theme.css`, que además registra Atkinson con los nombres Inter y Space Grotesk, porque las hojas originales de los módulos todavía piden esas letras. Las usan la portada y los dos módulos.
- `webfonts/` tiene los íconos de Font Awesome que carga `lib/fa.min.css`: `fa-solid-900.woff2`, `fa-regular-400.woff2`, `fa-brands-400.woff2` y `fa-v4compatibility.woff2`.
- Los logos están en `../assets/`: `logo.png` es el logo del Departamento, en la cabecera, y `logo2.png` es el ícono de la pestaña.

### Carpetas

- [data/](data/): la base de publicaciones, su versión empaquetada y el conversor en R.
- [lib/](lib/): librerías de terceros con sus versiones.

## English

This folder is the Publications module of [ResearchAnalyser](../README.md). Its `index.html` page loads the libraries in [lib/](lib/), the data in [data/](data/), the scripts and styles in this folder and the shared files at the root of the app, such as `../theme.css` and `../asistente.js` (the [project README](../README.md#structure) lists all of them). The theses module and the home page reuse the libraries in `lib/` and the fonts in `fonts/` and `webfonts/`, and the theses module also uses the `interface.css` stylesheet from here.

### Page and scripts

`index.html` loads the scripts in this order: libraries, `data/data.js`, `app_clave.js`, `app.js`, `app_viz.js`, `app_profile.js`, `../asistente.js`, `app_chat.js`, `app_analytics.js`, `app_init.js`, `app_i18n_ext.js`, the three shared scripts at the root (`../institutional.js`, `../theme.js` and `../academic-tools.js`) and finally `interface.js`.

| File | What it does |
|---|---|
| `index.html` | Builds the module page and its footer, which holds the contact address, the data update date and the paper citation. |
| `app.js` | Core of the module: it defines the colour palette, parses the `|`-separated CSV, computes the metrics and stores the Spanish help texts. It writes decimals with a comma in Spanish and Portuguese. |
| `app_init.js` | Holds country coordinates and aliases, wires the events and the year control, exports CSV files, builds the HTML reports and starts the module by reading `window.PAPERS_CSV`. |
| `app_viz.js` | Draws the profiles and the domain view, including the Leaflet collaboration map, and links each academic to Scopus and Web of Science. |
| `app_profile.js` | Builds each academic's individual profile with authors, links, quartiles, citations, countries and languages. The trajectory shows cumulative citations, and quartiles and document types are shown as segmented bars. |
| `app_analytics.js` | Computes the insights, the chi-squared comparison and the opportunities. |
| `app_chat.js` | Configures the assistant for this database: fields, synonyms and answer format. The engine lives in `../asistente.js`. |
| `app_i18n_ext.js` | Translates the help texts and tables into English and Portuguese; the Spanish text lives in `app.js`. |
| `app_clave.js` | Asks for the password before the full database is downloaded and stores only its SHA-256 hash. It is identical to the one in `../tesis/`. |
| `interface.js` | Adds the task-based navigation, the Overview (key figures, publications per year and highlights), deferred rendering of the views, the full publication catalogue and the quick search in the header, and builds the links to `../index.html`. |
| `regenerar_datos.py` | Rewrites `data/data.js` from `data/BD_papers.csv`. Run it with `python regenerar_datos.py` inside this folder. |

### Stylesheets

| File | What it does |
|---|---|
| `interface.css` | Imports `interface-components.css` and sets the base of the interface. The theses module loads it too. |
| `interface-components.css` | Defines cards, sections and interface components. |
| `summary.css` | Styles the Overview view; all its selectors stay inside `#p-resumen`. |

After these stylesheets, the page loads `../institutional.css`, `../academic-tools.css` and finally `../theme.css`, which defines the current design and declares the fonts.

### Resources without their own documentation folder

- `fonts/` holds eight `woff2` fonts: Atkinson Hyperlegible Next (400, 400 italic, 500, 700 and 800) for text and Fraunces (400, 400 italic and 600) for headings. `../theme.css` declares them and also registers Atkinson under the names Inter and Space Grotesk, because the original module stylesheets still ask for those typefaces. The home page and both modules use them.
- `webfonts/` holds the Font Awesome icon fonts loaded by `lib/fa.min.css`: `fa-solid-900.woff2`, `fa-regular-400.woff2`, `fa-brands-400.woff2` and `fa-v4compatibility.woff2`.
- The logos are in `../assets/`: `logo.png` is the department logo shown in the header, and `logo2.png` is the browser tab icon.

### Folders

- [data/](data/): the publications database, its packed version and the R converter.
- [lib/](lib/): third-party libraries with their versions.
