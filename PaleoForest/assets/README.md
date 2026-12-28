# assets/

[Español](#español) · [English](#english)

## Español

La versión 2.3.0 incorpora `aves.png` para los seis pingüinos, `hadrokirus.png` para la foca y `fauna.png` para los dos perezosos, el crocodiliforme marino y los tres peces. Son reconstrucciones artísticas generadas con IA. Los recortes se definen en `js/cases.js` y se aplican en el navegador.

Esta carpeta guarda las hojas de estilo, el ícono y las ilustraciones de [PaleoForest](../README.md). Cada página carga `styles.css` y `atlas.css`, y además su hoja propia: `editor.css` en `inferencia.html` y `forest.css` en `pipeline.html`.

| Archivo | Qué es y quién lo usa |
|---|---|
| `styles.css` | Hoja de estilos base de las tres páginas (`index.html`, `inferencia.html` y `pipeline.html`), de unos 47 KB. Define la paleta corporativa USACH (teal `#00A499`, naranjo `#EA7600`, pizarra `#394049`), los colores geológicos ICS de cada período y las reglas para pantallas móviles. No tiene `url()` ni `@import`. |
| `atlas.css` | Interfaz compartida de la versión 2.1 e ilustraciones de campo: variables de color atenuadas sobre la paleta USACH, la portada con la cordillera de fondo (`.atlas-art`, que carga `cordillera.webp`) y el selector de casos de *Fósiles de Chile*, cuyos círculos `.specimen` recortan cada ejemplar de los sprites `taxa.webp` y `austral.webp`. Es la única hoja con `url()`. |
| `editor.css` | Estilos del editor de matriz del módulo 1: los ejes de taxones y caracteres quedan fijos al desplazarse por la matriz, más la barra de título, acciones e historial del editor. |
| `forest.css` | Estilos del bosque interactivo y de la comparación de biparticiones del módulo 2. |
| `favicon.svg` | Ícono de la aplicación (un árbol claro sobre un círculo verde oscuro). Las tres páginas lo declaran como `rel="icon"`. |
| `cordillera.webp` | Ilustración de la cordillera que ocupa el fondo derecho de la portada (506 KB). |
| `taxa.webp` | Sprite con los ejemplares de *Arackar*, *Chilesaurus* y *Burkesuchus* para los círculos del selector de casos (80 KB). |
| `austral.webp` | Sprite con los ejemplares de *Stegouros* y *Gonkoken* para los mismos círculos (54 KB). |

Las rutas de los `webp` dentro de `atlas.css` son relativas a esta carpeta, así que los cuatro archivos deben moverse juntos.

## English

The 2.3.0 release adds `aves.png` for the six penguins, `hadrokirus.png` for the seal and `fauna.png` for two sloths, a marine crocodyliform and three fishes. These are AI-generated artistic reconstructions. The browser displays the regions defined in `js/cases.js`.

This folder stores the stylesheets, the icon and the illustrations of [PaleoForest](../README.md). Every page loads `styles.css` and `atlas.css`, plus its own sheet: `editor.css` in `inferencia.html` and `forest.css` in `pipeline.html`.

| File | What it is and who uses it |
|---|---|
| `styles.css` | Base stylesheet of the three pages (`index.html`, `inferencia.html` and `pipeline.html`), about 47 KB. It defines the USACH corporate palette (teal `#00A499`, orange `#EA7600`, slate `#394049`), the ICS geological colours of each period and the rules for mobile screens. It contains no `url()` or `@import`. |
| `atlas.css` | Shared interface of version 2.1 and field illustrations: muted colour variables over the USACH palette, the landing page with the mountain range in the background (`.atlas-art`, which loads `cordillera.webp`) and the *Fossils of Chile* case selector, whose `.specimen` circles crop each specimen from the `taxa.webp` and `austral.webp` sprites. It is the only sheet with `url()`. |
| `editor.css` | Styles of the module 1 matrix editor: the taxon and character axes stay fixed while scrolling through the matrix, plus the editor's title bar, actions and history. |
| `forest.css` | Styles of the interactive forest and the bipartition comparison of module 2. |
| `favicon.svg` | Application icon (a light tree on a dark green circle). The three pages declare it as `rel="icon"`. |
| `cordillera.webp` | Illustration of the mountain range that fills the right background of the landing page (506 KB). |
| `taxa.webp` | Sprite with the *Arackar*, *Chilesaurus* and *Burkesuchus* specimens for the case selector circles (80 KB). |
| `austral.webp` | Sprite with the *Stegouros* and *Gonkoken* specimens for the same circles (54 KB). |

The `webp` paths inside `atlas.css` are relative to this folder, so the four files must move together.
