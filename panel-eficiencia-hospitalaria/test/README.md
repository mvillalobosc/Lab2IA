# test

[Español](#español) · [English](#english)

## Español

Pruebas del panel. Los comandos se corren desde la carpeta `panel-eficiencia-hospitalaria/`. Hacen falta Node, Python 3 con `numpy`, `pandas`, `scipy`, `statsmodels`, `scikit-learn` y `playwright`, y el Chromium de Playwright (`python3 -m playwright install chromium`).

| Archivo | Qué hace | Cómo se corre |
|---|---|---|
| `referencia_datos.py` | Programa de nuevo en Python las reglas de limpieza de `js/datos.js` y escribe `valid_datos.json` con los quiebres, los atípicos, las medianas por variable y año y dos montos deflactados. | `python3 test/referencia_datos.py . test/valid_datos.json` |
| `validar_datos.js` | Compara la capa de datos de la app con `valid_datos.json` y prueba la lectura de un CSV con punto y coma, la fusión de filas nuevas y el IPC de años sin dato (151 comprobaciones). | `node test/validar_datos.js . test/valid_datos.json` |
| `claves_i18n.js` | Revisa que cada texto que usa la app exista en castellano, inglés y portugués, con los mismos marcadores. | `node test/claves_i18n.js .` |
| `pruebas.py` | Abre el panel con `file://` y sin red (los mosaicos de CARTO se reemplazan por una imagen lisa) y prueba los tres idiomas, la estructura de la página (una fila de filtros, la columna del hospital, ningún control dentro de un panel), las interacciones de cada pestaña, el cajón «Ajustar el cálculo», la carga de un CSV con 2024, las descargas, el teclado, una pantalla de 1.024 px y un teléfono de 390 px; guarda capturas en la carpeta que se le indique (163 comprobaciones). | `python3 test/pruebas.py . /tmp/capturas` |
| `extraer_cifras.py` | Abre el panel y guarda en JSON las cifras que muestra con el modelo inicial. | `python3 test/extraer_cifras.py . /tmp/app_cifras.json` |
| `auditoria.py` | Recalcula esas cifras en Python desde los mismos datos, con DEA, Malmquist, SFA, regresión y k-medias programados de nuevo con scipy, statsmodels y scikit-learn, y las compara con las del panel. | `python3 test/auditoria.py . /tmp/app_cifras.json` |

## English

Tests for the dashboard. Run the commands from the `panel-eficiencia-hospitalaria/` folder. They need Node, Python 3 with `numpy`, `pandas`, `scipy`, `statsmodels`, `scikit-learn` and `playwright`, and Playwright's Chromium (`python3 -m playwright install chromium`).

| File | What it does | How to run it |
|---|---|---|
| `referencia_datos.py` | Rewrites in Python the cleaning rules of `js/datos.js` and writes `valid_datos.json` with the breaks, the outliers, the medians by variable and year and two deflated amounts. | `python3 test/referencia_datos.py . test/valid_datos.json` |
| `validar_datos.js` | Compares the app's data layer with `valid_datos.json` and tests reading a semicolon CSV, merging new rows and the CPI of years without data (151 checks). | `node test/validar_datos.js . test/valid_datos.json` |
| `claves_i18n.js` | Checks that every text the app uses exists in Spanish, English and Portuguese, with the same placeholders. | `node test/claves_i18n.js .` |
| `pruebas.py` | Opens the dashboard with `file://` and no network (CARTO tiles are replaced by a plain image) and tests the three languages, the page structure (one filter row, the hospital column, no control inside a panel), the interactions of each tab, the “Adjust the calculation” drawer, loading a CSV with 2024, downloads, the keyboard, a 1,024 px screen and a 390 px phone; it saves screenshots in the folder given (163 checks). | `python3 test/pruebas.py . /tmp/capturas` |
| `extraer_cifras.py` | Opens the dashboard and saves in JSON the figures it shows with the initial model. | `python3 test/extraer_cifras.py . /tmp/app_cifras.json` |
| `auditoria.py` | Recomputes those figures in Python from the same data, with DEA, Malmquist, SFA, regression and k-means rewritten with scipy, statsmodels and scikit-learn, and compares them with the dashboard's. | `python3 test/auditoria.py . /tmp/app_cifras.json` |
