# tools/

[Español](#español) · [English](#english)

## Español

Esta carpeta tiene las herramientas de mantenimiento de [PaleoColor CL](../README.md). `contours.cjs` regenera con Node los contornos de `js/contours.js`. Las otras tres son scripts de Python 3 que usan solo la biblioteca estándar y ubican el proyecto a partir de su propia ruta, así que se pueden ejecutar desde cualquier directorio.

### `sellar_version.py`

```bash
python tools/sellar_version.py
```

El script lee `APP_VERSION` en `js/config.js` y escribe esa versión como sufijo `?v=<versión>` en tres lugares: los `import` relativos de todos los módulos de `js/` (salvo `js/vendor/`), la constante `BUILD` de `js/app.js` y los `href` y `src` que apuntan a `.js` o `.css` en los HTML de la raíz del proyecto, que descubre solo. Modifica esos archivos en el mismo repositorio. Después verifica que ningún `import` relativo quede sin sellar, que no convivan dos versiones y que ningún símbolo en mayúsculas se use sin importarlo ni declararlo; si algo falla, termina con código 1. Hay que correrlo cada vez que cambia `APP_VERSION`. Cuando no queda nada por sellar, lo informa y no cambia ningún archivo.

### `reempacar_proyecto.py`

```bash
python tools/reempacar_proyecto.py [salida.zip] [--no-stamp] [--include-tests]
```

El script corre primero `sellar_version.py` (salvo con `--no-stamp`), regenera `portatil/PaleoColorCL.html` y luego empaqueta el proyecto completo en un zip con compresión máxima, dentro de una carpeta `PaleoColorCL/`. Deja fuera `__pycache__`, `.git`, `node_modules`, `package-lock.json` y `.DS_Store`. Sin argumento de salida escribe `PaleoColorCL_v<versión>.zip` en la carpeta que contiene a `PaleoColorCL/`; en este monorepo esa carpeta es la raíz del repositorio y el `.gitignore` ignora ese zip. La opción `--include-tests` agrega la carpeta `tests/`.

### `portatil.py`

```bash
python tools/portatil.py salida.html
```

El script sella la versión y reúne en un único HTML las tres páginas, los estilos, los módulos, las bibliotecas de `js/vendor/`, los sonidos, el logo y los 50 personajes. El archivo resultante pesa cerca de 15 MB y se abre sin servidor. Si el proyecto suma imágenes o audios externos, hay que incorporarlos también en este script.

## English

This folder holds the maintenance tools of [PaleoColor CL](../README.md). `contours.cjs` uses Node to regenerate the outlines in `js/contours.js`. The other three are Python 3 scripts that use only the standard library and locate the project from their own path, so they can run from any directory.

### `sellar_version.py`

```bash
python tools/sellar_version.py
```

The script reads `APP_VERSION` from `js/config.js` and writes that version as a `?v=<version>` suffix in three places: the relative `import` statements of every module in `js/` (except `js/vendor/`), the `BUILD` constant in `js/app.js` and the `href` and `src` attributes that point to `.js` or `.css` files in the HTML pages at the project root, which it finds on its own. It modifies those files in the repository. It then checks that no relative `import` is left unstamped, that no two versions coexist and that no uppercase symbol is used without being imported or declared; when a check fails, it exits with code 1. Run it every time `APP_VERSION` changes. When nothing is left to stamp, it says so and changes no file.

### `reempacar_proyecto.py`

```bash
python tools/reempacar_proyecto.py [output.zip] [--no-stamp] [--include-tests]
```

The script first runs `sellar_version.py` (unless it receives `--no-stamp`), regenerates `portatil/PaleoColorCL.html` and then packs the whole project into a zip with maximum compression, inside a `PaleoColorCL/` folder. It leaves out `__pycache__`, `.git`, `node_modules`, `package-lock.json` and `.DS_Store`. Without an output argument it writes `PaleoColorCL_v<version>.zip` to the folder that contains `PaleoColorCL/`; in this monorepo that folder is the repository root, and `.gitignore` ignores that zip. The `--include-tests` option adds the `tests/` folder.

### `portatil.py`

```bash
python tools/portatil.py output.html
```

The script stamps the version and gathers in a single HTML file the three pages, the styles, the modules, the libraries in `js/vendor/`, the sounds, the logo and the 50 characters. The resulting file is about 15 MB and opens without a server. If the project gains external images or audio files, they must be added to this script as well.
