# css

[Español](#español) · [English](#english)

## Español

Esta carpeta tiene la única hoja de estilos propia de la aplicación y la letra que usa. `index.html` carga la hoja después de las hojas de Leaflet que están en [vendor/](../vendor/README.md). Para el contexto general del proyecto, revisa el [README principal](../README.md).

### `estilos.css`

El archivo tiene 295 líneas. Parte con la letra y las variables de `:root` y sigue con bloques marcados con comentarios:

| Bloque | Qué define |
|---|---|
| Letra y variables | Las cuatro `@font-face` de Atkinson Hyperlegible Next (`fonts/`) y las variables de `:root`: tintas (`--ink` `#1F2A33`, `--muted` `#56636D`), líneas y fondos, el color de acción (`--acc` `#00756F`, verde azulado oscuro con contraste AA sobre blanco), el rojo de los establecimientos (`--rojo` `#C8102E`), el morado de la simulación (`--sim` `#8C4799`), los colores de los tres tiempos (`--t30` `#00A499`, `--t45` `#EAAA00`, `--t60` `#D35400`), el gris de más de 60 minutos, radios, sombra y medidas del panel y la cabecera. |
| Grupos de isócronas | La transparencia de cada grupo de capas de isócronas: `.leaflet-isoBase-pane` (0,42, que baja a 0,14 cuando hay un establecimiento destacado), `.leaflet-isoSel-pane` (0,62) y `.leaflet-isoSim-pane` (0,5). Dentro de cada grupo los rellenos son opacos; la función `crearGrupo` de `js/app.js` explica por qué. |
| estructura | La grilla de la página (cabecera de 60 px y panel lateral de 400 px junto al mapa), la cabecera blanca con el logo del DIINF, el título, los botones ES/EN/PT y los botones de guía y de ayuda. |
| pasos del panel | Los cuatro pasos numerados, los selectores, los botones de modo y los botones de 30, 45 y 60 minutos. |
| tarjeta de cobertura | La cabecera de la tarjeta, la barra segmentada por bandas de tiempo (2 px entre bandas), su leyenda con valores acumulados, las tres cifras de territorio, el ranking de regiones, las listas de establecimientos y comunas y los indicadores de salud. |
| establecimientos (modo búsqueda) | El buscador por nombre, sus sugerencias y las fichas de los establecimientos elegidos. |
| consulta de punto | El buscador de direcciones, los botones, el veredicto con el color del tiempo (texto oscuro sobre un fondo suave) y la lista de hospitales cercanos. |
| funciones avanzadas y pie | El bloque desplegable de la simulación y el pie del panel. |
| sobre el mapa | Los avisos, la píldora de preparación y la leyenda, cuyas muestras imitan al mapa: relleno claro y borde del color. |
| marcadores | Los pines propios (`.pin-h`), los grupos de marcadores (`.marker-cluster`), las ventanas emergentes, el marcador del punto consultado (`.punto-marker`) y el cursor de mira. |
| diálogos | El velo de fondo, la bienvenida, la ventana de ayuda, los enlaces de descarga y los globos de las preguntas "?". |

La hoja tiene cuatro reglas `@media`. Bajo 1180 px, el panel baja a 360 px, se oculta el subtítulo y los botones de la cabecera quedan solo con su ícono. Bajo 820 px (teléfonos y tabletas en vertical), el mapa va arriba con el 58 % del alto de la pantalla, el panel va debajo, la leyenda se pliega y los pasos de la bienvenida van uno por fila; en ese ancho `js/app.js` pone la escala del mapa arriba a la izquierda para que no choque con la leyenda. Bajo 420 px se oculta el título de la cabecera y la bienvenida se compacta para que su botón quede a la vista. La cuarta quita las transiciones cuando el sistema pide reducir el movimiento.

Los colores de los tiempos también están en `js/app.js` (constante `TIER_COLOR`), así que un cambio de color se hace en los dos archivos. Los tres colores se revisaron para daltonismo (protanopía, deuteranopía y tritanopía); el de 60 minutos es más oscuro que en la versión anterior (`#EA7600`) para distinguirlo del de 45.

### `fonts/`

Cuatro archivos WOFF2 de Atkinson Hyperlegible Next (normal, cursiva, negrita y extra negrita), una letra diseñada por el Braille Institute para lectura fácil. Van en la carpeta para que la aplicación no pida tipografías a internet. La letra tiene licencia SIL Open Font License 1.1 (Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors, https://github.com/googlefonts/atkinson-hyperlegible-next), y cada archivo trae ese aviso y el enlace a la licencia en sus metadatos.

## English

This folder holds the application's only stylesheet of its own and the typeface it uses. `index.html` loads the stylesheet after the Leaflet stylesheets stored in [vendor/](../vendor/README.md). For the general context of the project, see the [main README](../README.md).

### `estilos.css`

The file has 295 lines. It starts with the typeface and the `:root` variables and continues with blocks marked by comments:

| Block | What it defines |
|---|---|
| Typeface and variables | The four `@font-face` rules for Atkinson Hyperlegible Next (`fonts/`) and the `:root` variables: inks (`--ink` `#1F2A33`, `--muted` `#56636D`), lines and backgrounds, the action colour (`--acc` `#00756F`, a dark teal with AA contrast on white), the facility red (`--rojo` `#C8102E`), the simulation purple (`--sim` `#8C4799`), the colours of the three travel times (`--t30` `#00A499`, `--t45` `#EAAA00`, `--t60` `#D35400`), the grey for more than 60 minutes, radii, shadow and the sizes of the panel and header. |
| Isochrone groups | The transparency of each group of isochrone layers: `.leaflet-isoBase-pane` (0.42, lowered to 0.14 when a facility is highlighted), `.leaflet-isoSel-pane` (0.62) and `.leaflet-isoSim-pane` (0.5). Inside each group the fills are opaque; the `crearGrupo` function in `js/app.js` explains why. |
| estructura | The page grid (a 60 px header and a 400 px side panel next to the map), the white header with the DIINF logo, the title, the ES/EN/PT buttons and the guide and help buttons. |
| pasos del panel | The four numbered steps, the selectors, the mode buttons and the 30, 45 and 60 minute buttons. |
| tarjeta de cobertura | The card header, the bar split into travel-time bands (2 px between bands), its legend with cumulative values, the three land figures, the region ranking, the facility and commune lists and the health indicators. |
| establecimientos (modo búsqueda) | The search-by-name box, its suggestions and the chips of the selected facilities. |
| consulta de punto | The address search box, the buttons, the verdict in the travel-time colour (dark text on a soft background) and the list of nearby hospitals. |
| funciones avanzadas y pie | The collapsible simulation block and the panel footer. |
| sobre el mapa | Notices, the preparation pill and the legend, whose swatches imitate the map: a light fill and a border in the full colour. |
| marcadores | Custom pins (`.pin-h`), marker clusters (`.marker-cluster`), pop-ups, the queried-point marker (`.punto-marker`) and the crosshair cursor. |
| diálogos | The background veil, the welcome card, the help window, the download links and the "?" pop-overs. |

The stylesheet has four `@media` rules. Below 1180 px, the panel narrows to 360 px, the subtitle is hidden and the header buttons keep only their icon. Below 820 px (phones and portrait tablets), the map goes on top with 58% of the screen height, the panel goes below, the legend folds and the welcome steps go one per row; at that width `js/app.js` places the map scale at the top left so it does not collide with the legend. Below 420 px, the header title is hidden and the welcome card is tightened so its button stays in view. The fourth rule removes transitions when the system asks for reduced motion.

The travel-time colours are also defined in `js/app.js` (the `TIER_COLOR` constant), so a colour change must be made in both files. The three colours were checked for colour blindness (protanopia, deuteranopia and tritanopia); the 60 minute colour is darker than in the previous version (`#EA7600`) to tell it apart from the 45 minute one.

### `fonts/`

Four WOFF2 files of Atkinson Hyperlegible Next (regular, italic, bold and extra bold), a typeface designed by the Braille Institute for easy reading. They are stored in the folder so the application requests no fonts from the internet. The typeface is licensed under the SIL Open Font License 1.1 (Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors, https://github.com/googlefonts/atkinson-hyperlegible-next), and each file carries that notice and the licence link in its metadata.
