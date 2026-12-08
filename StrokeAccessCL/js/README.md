# js

[Español](#español) · [English](#english)

## Español

Esta carpeta tiene el código de la aplicación que corre en el navegador. Son scripts clásicos, sin módulos ni empaquetador, que `index.html` carga al final de la página en este orden: `clave.js`, `i18n.js` y `app.js`, cuando ya están cargados Leaflet ([vendor/](../vendor/README.md)) y los datos ([data/](../data/README.md)). Para el contexto general, revisa el [README del proyecto](../README.md).

### `app.js`

El archivo tiene 1147 líneas y contiene toda la lógica de la aplicación. Lee las variables globales `window.ESTABLISHMENTS`, `window.REGIONES`, `window.COMUNAS`, `window.ISOCRONAS`, `window.COBERTURA` y `window.ORS_KEY_PROYECTO`, y usa `window.I18N` para todos los textos que arma en pantalla. Está dividido en bloques con comentarios:

| Bloque | Qué hace |
|---|---|
| Constantes | Define los tres tiempos (`TIERS`), sus colores (`TIER_COLOR`: `#08524D`, `#1F7F77` y `#4FA39A`, una rampa de una sola tonalidad), el gris de más de 60 minutos (`COLOR_FUERA`), la dirección de la API de OpenRouteService (`ORS_URL`) y el encuadre de Chile (`CHILE_BOUNDS`). Toma la cobertura de `window.COBERTURA`. |
| Estado | Define el objeto `S` con los filtros, los tiempos activos (los tres parten encendidos), las geometrías y capas de isócronas, el establecimiento destacado, los modos de consulta y de simulación, el último punto consultado, el contorno del área elegida y las copias de las isócronas del destacado. |
| Utilidades | Normaliza textos, traduce con `window.I18N`, da formato a los números, nombra las regiones con su artículo (`regionLabel()`: «Región del Maule», «Región Metropolitana»), calcula distancias con la fórmula de Haversine, decide si un punto cae en un polígono (ray casting) y calcula cajas y áreas en km². |
| Mapa base y marcadores | Crea el mapa Leaflet con teselas de `tile.openstreetmap.org` y la escala (abajo a la izquierda; arriba en pantallas de 820 px o menos, donde abajo va la leyenda). `crearGrupo()` arma tres grupos de capas para las isócronas (`isoBase`, `isoSel` e `isoSim`), cada uno con una capa por tiempo y la de 30 minutos arriba: dentro del grupo los rellenos son opacos y la transparencia se aplica al grupo completo en `css/estilos.css`, así que cada lugar toma el color del menor tiempo que lo alcanza y la superposición de hospitales no oscurece el mapa. Dibuja los 93 marcadores agrupados con Leaflet.markercluster (los grupos se deshacen desde el zoom 9). |
| Selección de hospital | `seleccionarHospital()` abre la ficha del establecimiento con las personas que alcanza en 30 minutos, y `destacar()` dibuja sus isócronas en el grupo `isoSel`, con borde oscuro, mientras el resto se atenúa. |
| Preparación y avisos | Muestra la píldora de avance y los mensajes transitorios sobre el mapa. |
| Isócronas | `cargarCoberturaNacional()` usa primero `data/isocronas.js`; si le faltan establecimientos, toma lo que haya en la caché del navegador (`iso_<id>`) y calcula el resto con OpenRouteService en lotes de tres, con una espera de 20 segundos si la API responde 429. `orsKey()` devuelve la clave que ingresó la persona (`acv_key`, o el campo `inpKey` si el navegador bloquea el almacenamiento) o, si no hay, la del proyecto (`claveProyecto()`). `esVisible()` deja a la vista todos los establecimientos, salvo en el modo de búsqueda por nombre. `pintarHospital()` crea las capas sin respuesta al clic: con decenas de hospitales superpuestos, el clic elegía uno cualquiera. `actualizarLeyenda()` ajusta la leyenda a los tiempos encendidos. |
| Paso 1 y buscador | Llena el selector de regiones de norte a sur y el de comunas con todas las comunas de la región, agrupadas por provincia y marcando las que tienen establecimiento; dibuja el contorno del área elegida (`dibujarContorno()`) y maneja la búsqueda de establecimientos con selección múltiple. |
| Paso 3 | `actualizarCobertura()` arma la tarjeta según el contexto (establecimiento destacado, establecimientos elegidos, país, región o comuna) con los datos de `window.COBERTURA`: `bloquePoblacion()` (barra por bandas excluyentes y leyenda con valores acumulados), `bloqueTerritorio()`, `bloqueSalud()` (CASEN 2022 y 60 años o más del Censo 2024, con la diferencia en puntos respecto de Chile), `bloqueRanking()`, `bloquePeores()` y `bloqueEstablecimientos()`. `verTarjeta()` sube el panel al título del paso 3 cuando se elige algo al final de una lista larga. |
| Paso 4 | Busca direcciones en Nominatim (Chile, hasta cinco resultados), usa el GPS del navegador si la página está en un contexto seguro y, con `evaluarPunto()`, informa el menor tiempo cuya isócrona contiene el punto (o más de 60 minutos) y los tres establecimientos más cercanos en línea recta, con enlaces de ruta a Google Maps. |
| Funciones avanzadas | Pide a OpenRouteService las coberturas de un establecimiento hipotético y las dibuja en el grupo `isoSim`, con línea punteada morada; la simulación no se guarda. Sin ninguna clave, `actualizarEstadoSim()` desactiva el botón y muestra un aviso con un enlace a la ayuda. |
| Ayudas | Maneja la bienvenida (`acv_bienv`), la ventana de ayuda, el campo de la clave propia, las ventanas de las preguntas "?" y `textosDinamicos()`, que llena los textos de la ayuda que dependen de los datos (número de establecimientos, porcentaje de la población en manzanas) o de si la app trae clave del proyecto. |
| Descargas | `descargarIsocronas()` arma un nuevo `isocronas.js` cuando están todas las coberturas. `descargarCSV()` descarga `establecimientos_acv_chile.csv` (UTF-8 con BOM) con las columnas `id`, `codigo`, `nombre`, `comuna`, `provincia`, `region`, `lat` y `lon`. `descargarCSVComunas()` descarga `cobertura_comunas_censo2024.csv` con la población y la superficie a cada tiempo por comuna (las columnas están en el [README de data/](../data/README.md)). |
| Eventos, arranque e idioma | Conecta los botones y, al cambiar el idioma, vuelve a dibujar los elementos dinámicos sin perder la selección. Al final del archivo, el arranque traduce la página, calcula los promedios nacionales de salud, crea el mapa, llena los selectores, la leyenda y la tarjeta y carga las isócronas. |

### `clave.js`

Define `window.ORS_KEY_PROYECTO`, la clave de OpenRouteService del proyecto. En el repositorio va vacía; la clave real está cifrada en [`claves.zip`](../../claves.zip) y se escribe aquí solo en la copia que se publica en el servidor (sección 10 del README del proyecto). `generar_isocronas.mjs` también la lee cuando no se define `ORS_KEY`.

### `i18n.js`

El archivo tiene 761 líneas y define `window.I18N`. Su diccionario `DICT` tiene 207 claves en cada idioma (`es`, `en` y `pt`) y acepta reemplazos con la forma `{token}`. Expone estas funciones:

| Función | Qué hace |
|---|---|
| `t(clave, parámetros)` | Devuelve el texto en el idioma activo; si la clave no existe en ese idioma, usa el español, y si tampoco existe, devuelve la clave. |
| `applyStatic()` | Traduce los elementos de `index.html` marcados con `data-i18n`, `data-i18n-html`, `data-i18n-ph`, `data-i18n-title` y `data-i18n-aria`, además del título de la página. |
| `setLang(idioma)` | Cambia el idioma, lo guarda en `localStorage` (`acv_lang`) si el navegador lo permite, vuelve a traducir la página y avisa a quienes se registraron con `onChange`. |
| `lang()`, `locale()` | Devuelven el idioma activo y su configuración regional (`es-CL`, `en-US` o `pt-BR`). |
| `syncSwitcher()` | Marca el botón del idioma activo (ES, EN o PT) con `aria-pressed`. |

Al abrir, la aplicación usa el idioma guardado; si no hay ninguno, o si el navegador bloquea el almacenamiento, usa el del navegador cuando es español, inglés o portugués, y si no, el español. Los textos que trae `index.html` son solo el contenido inicial: `applyStatic()` los reemplaza por los de `DICT`, así que cualquier cambio de texto se hace en `DICT` y en los tres idiomas. Los textos de la leyenda, de la tarjeta y de algunos párrafos de la ayuda los arma `app.js` con `t()`.

## English

This folder holds the application code that runs in the browser. They are classic scripts, without modules or a bundler, which `index.html` loads at the end of the page in this order: `clave.js`, `i18n.js` and `app.js`, once Leaflet ([vendor/](../vendor/README.md)) and the data ([data/](../data/README.md)) are loaded. For the general context, see the [project README](../README.md).

### `app.js`

The file has 1147 lines and holds all the application logic. It reads the global variables `window.ESTABLISHMENTS`, `window.REGIONES`, `window.COMUNAS`, `window.ISOCRONAS`, `window.COBERTURA` and `window.ORS_KEY_PROYECTO`, and uses `window.I18N` for every text it builds on screen. It is divided into blocks marked by comments:

| Block | What it does |
|---|---|
| Constants | Defines the three travel times (`TIERS`), their colours (`TIER_COLOR`: `#08524D`, `#1F7F77` and `#4FA39A`, a single-hue ramp), the grey for more than 60 minutes (`COLOR_FUERA`), the OpenRouteService API address (`ORS_URL`) and the map bounds of Chile (`CHILE_BOUNDS`). It takes the coverage from `window.COBERTURA`. |
| State | Defines the `S` object with the filters, active travel times (all three start switched on), isochrone geometries and layers, the highlighted facility, the query and simulation modes, the last queried point, the outline of the selected area and the copies of the highlighted facility's isochrones. |
| Utilities | Normalises text, translates through `window.I18N`, formats numbers, names regions with their article (`regionLabel()`: "Región del Maule", "Región Metropolitana"), computes distances with the Haversine formula, tests whether a point lies in a polygon (ray casting) and computes bounding boxes and areas in km². |
| Base map and markers | Creates the Leaflet map with tiles from `tile.openstreetmap.org` and the scale (bottom left; top left on screens of 820 px or less, where the legend sits at the bottom). `crearGrupo()` builds three groups of isochrone layers (`isoBase`, `isoSel` and `isoSim`), each with one layer per travel time and the 30 minute layer on top: inside a group the fills are opaque and the transparency applies to the whole group in `css/estilos.css`, so each place takes the colour of the shortest time that reaches it and overlapping hospitals do not darken the map. It draws the 93 markers grouped with Leaflet.markercluster (clusters break apart from zoom level 9). |
| Facility selection | `seleccionarHospital()` opens the facility pop-up with the people it reaches within 30 minutes, and `destacar()` draws its isochrones in the `isoSel` group, with a dark outline, while the rest are dimmed. |
| Preparation and notices | Shows the progress pill and the temporary messages over the map. |
| Isochrones | `cargarCoberturaNacional()` uses `data/isocronas.js` first; if facilities are missing, it takes whatever is in the browser cache (`iso_<id>`) and computes the rest with OpenRouteService in batches of three, waiting 20 seconds when the API answers 429. `orsKey()` returns the key the user entered (`acv_key`, or the `inpKey` field when the browser blocks storage) or, if there is none, the project key (`claveProyecto()`). `esVisible()` keeps every facility visible except in search-by-name mode. `pintarHospital()` creates layers that do not respond to clicks: with dozens of overlapping hospitals, a click used to pick an arbitrary one. `actualizarLeyenda()` adapts the legend to the times that are switched on. |
| Step 1 and facility search | Fills the region selector from north to south and the commune selector with every commune of the region, grouped by province and marking those with a facility; draws the outline of the selected area (`dibujarContorno()`) and handles the multiple-choice facility search. |
| Step 3 | `actualizarCobertura()` builds the card for the current context (highlighted facility, selected facilities, country, region or commune) from `window.COBERTURA`: `bloquePoblacion()` (bar split into exclusive bands and a legend with cumulative values), `bloqueTerritorio()`, `bloqueSalud()` (CASEN 2022 and people aged 60 or older from the 2024 Census, with the difference in points from Chile), `bloqueRanking()`, `bloquePeores()` and `bloqueEstablecimientos()`. `verTarjeta()` scrolls the panel up to the step 3 title when something is chosen at the end of a long list. |
| Step 4 | Searches addresses in Nominatim (Chile, up to five results), uses the browser GPS when the page runs in a secure context and, through `evaluarPunto()`, reports the shortest travel time whose isochrone contains the point (or more than 60 minutes) and the three nearest facilities in a straight line, with route links to Google Maps. |
| Advanced functions | Asks OpenRouteService for the coverage of a hypothetical facility and draws it in the `isoSim` group with a dashed purple line; the simulation is not saved. Without any key, `actualizarEstadoSim()` disables the button and shows a notice with a link to the help window. |
| Help | Handles the welcome screen (`acv_bienv`), the help window, the personal key field, the "?" pop-overs and `textosDinamicos()`, which fills the help texts that depend on the data (number of facilities, share of the population in census blocks) or on whether the app carries a project key. |
| Downloads | `descargarIsocronas()` builds a new `isocronas.js` once all coverages are available. `descargarCSV()` downloads `establecimientos_acv_chile.csv` (UTF-8 with BOM) with the columns `id`, `codigo`, `nombre`, `comuna`, `provincia`, `region`, `lat` and `lon`. `descargarCSVComunas()` downloads `cobertura_comunas_censo2024.csv` with the population and land within each time per commune (the columns are listed in the [data/ README](../data/README.md)). |
| Events, start-up and language | Wires the buttons and, when the language changes, redraws everything dynamic while keeping the current selection. At the end of the file, the start-up sequence translates the page, computes the national health averages, creates the map, fills the selectors, the legend and the card and loads the isochrones. |

### `clave.js`

Defines `window.ORS_KEY_PROYECTO`, the project OpenRouteService key. It is empty in the repository; the real key is stored encrypted in [`claves.zip`](../../claves.zip) and is written here only in the copy published on the server (section 10 of the project README). `generar_isocronas.mjs` also reads it when `ORS_KEY` is not set.

### `i18n.js`

The file has 761 lines and defines `window.I18N`. Its `DICT` dictionary has 207 keys per language (`es`, `en` and `pt`) and accepts substitutions written as `{token}`. It exposes these functions:

| Function | What it does |
|---|---|
| `t(key, params)` | Returns the text in the active language; if the key is missing in that language it uses Spanish, and if it is missing there too it returns the key. |
| `applyStatic()` | Translates the `index.html` elements marked with `data-i18n`, `data-i18n-html`, `data-i18n-ph`, `data-i18n-title` and `data-i18n-aria`, plus the page title. |
| `setLang(language)` | Changes the language, stores it in `localStorage` (`acv_lang`) when the browser allows it, translates the page again and notifies the listeners registered with `onChange`. |
| `lang()`, `locale()` | Return the active language and its locale (`es-CL`, `en-US` or `pt-BR`). |
| `syncSwitcher()` | Marks the button of the active language (ES, EN or PT) with `aria-pressed`. |

On start-up the application uses the stored language; if there is none, or if the browser blocks storage, it uses the browser language when it is Spanish, English or Portuguese, and Spanish otherwise. The texts written in `index.html` are only the initial content: `applyStatic()` replaces them with the ones in `DICT`, so any text change must be made in `DICT`, in all three languages. The legend, the card and some help paragraphs are built by `app.js` with `t()`.
