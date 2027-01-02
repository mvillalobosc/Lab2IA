# assets/

[Español](#español) · [English](#english)

## Español

Esta carpeta reúne los recursos estáticos que cargan las tres páginas de [PaleoColor CL](../README.md): el logo institucional y el catálogo de personajes. Las hojas de estilo, `styles.css` y `shell.css`, están en la raíz del proyecto.

| Archivo o carpeta | Qué es y quién lo usa |
|---|---|
| `brand/diinf.png` | Logo del Departamento de Ingeniería Informática (PNG de 329 x 110 px). `js/credits.js` lo declara en `BRAND.logo`; el visor lo muestra en la portada y en la barra superior, y `js/template.js` lo dibuja en el pie de cada plantilla imprimible y en el editor. |
| [`characters/`](characters/README.md) | Catálogo `index.json` y los 50 manifiestos JSON de los personajes. Tiene su propio README con el formato de cada archivo. |
| `sounds/` | 16 clips MP3 con las voces de los animales. `js/voice.js` asigna uno a cada especie. |

Las tres páginas piden las hojas de estilo con el sufijo `?v=<versión>` (por ejemplo `styles.css?v=106`). `tools/sellar_version.py` actualiza ese sufijo cuando cambia `APP_VERSION` en `js/config.js`, así que si se agrega otra hoja conviene enlazarla de la misma forma.

## English

This folder holds the static resources that the three pages of [PaleoColor CL](../README.md) load: the institutional logo and the character catalogue. The stylesheets, `styles.css` and `shell.css`, are at the project root.

| File or folder | What it is and who uses it |
|---|---|
| `brand/diinf.png` | Logo of the Department of Informatics Engineering (PNG, 329 x 110 px). `js/credits.js` declares it in `BRAND.logo`; the viewer shows it on the start screen and in the top bar, and `js/template.js` draws it in the footer of every printable template and in the editor. |
| [`characters/`](characters/README.md) | The `index.json` catalogue and the 50 JSON character manifests. It has its own README that describes the format of each file. |
| `sounds/` | 16 MP3 clips with the animal voices. `js/voice.js` assigns one to each species. |

The three pages request the stylesheets with a `?v=<version>` suffix (for example `styles.css?v=106`). `tools/sellar_version.py` updates that suffix when `APP_VERSION` changes in `js/config.js`, so any new stylesheet should be linked the same way.
