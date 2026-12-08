# test

[Español](#español) · [English](#english)

## Español

Pruebas del motor y de la interfaz. Las de Node.js usan `src/motor.js` y `data/` directamente; las de Python abren `index.html` en Chrome sin cabeza con Playwright, así que antes hay que construirlo (`sh scripts/construir.sh`). Se corren desde la carpeta del proyecto.

| Archivo | Qué revisa | Cómo se corre |
|---|---|---|
| `test_motor.js` | Geometría solar, generación, boleta de cada opción tarifaria, net billing, evaluación económica y que el optimizador por tramos llegue al mismo óptimo. | `node test/test_motor.js` |
| `test_bateria.js` | El despacho de la batería en casos con consumo en horas de punta. | `node test/test_bateria.js` |
| `verifica_ui.js` | Que la interfaz arme el caso por defecto igual que una llamada directa al motor. | `node test/verifica_ui.js` |
| `prueba_area.js` | La superficie de los dibujos: compara la fórmula de la app con una integración numérica independiente sobre el elipsoide WGS84 en polígonos de 10 m a 5 km, y la detección de lados cruzados. | `node test/prueba_area.js` |
| `prueba_ui.py` | Recorrido completo por los cinco pasos, cálculo, idiomas y errores de consola. | `python3 test/prueba_ui.py` |
| `prueba_ui2.py` | Escenarios: baterías, solo baterías, comuna sin pliego propio, Magallanes, archivos CSV en los dos formatos (con consumos sintéticos que arma la propia prueba), guardar y abrir, errores e impresión. | `python3 test/prueba_ui2.py` |
| `prueba_ui3.py` | IVA, portugués, diálogo de ayuda, alerta de BT1, formato de precios y teclado. | `python3 test/prueba_ui3.py` |
| `prueba_resultado.py` | La pantalla de resultado: un gráfico a la vez con pestañas, secciones que se abren, teclado, idiomas y que el reporte impreso lleve los seis gráficos, en escritorio y en celular. | `python3 test/prueba_resultado.py` |
| `prueba_red.py` | Que en el modo simple la app no pida nada a internet y que la fuente Lexend cargue. | `python3 test/prueba_red.py` |
| `prueba_mapa.py` | El modo avanzado: búsqueda de direcciones (con respaldo, sin resultados y sin conexión), marcador, dibujo, borrar y deshacer, paso al paso 4, guardar y abrir, y que la superficie mostrada sea la de los vértices guardados. Reemplaza las teselas y los buscadores por respuestas locales. | `python3 test/prueba_mapa.py` |
| `capturas_pasos.py` | Capturas de cada paso a 1.216 px y en celular. | `python3 test/capturas_pasos.py` |
| `capturas_idiomas.py` | Capturas del paso 4 y del resultado en inglés y portugués. | `python3 test/capturas_idiomas.py` |

Las pruebas de Python necesitan `pip install playwright` (y `playwright install chromium`, o la ruta a Google Chrome en la variable `CHROME`); `prueba_mapa.py` necesita además Pillow. Las capturas quedan en `test/capturas/`, que el `.gitignore` ignora, y los archivos temporales en la carpeta temporal del sistema. Las pruebas de Python terminan con la línea `ERRORES: []` cuando la página no tuvo errores; `prueba_red.py` termina con la lista de solicitudes externas, que debe decir `ninguna`.

## English

Tests of the engine and the interface. The Node.js tests use `src/motor.js` and `data/` directly; the Python tests open `index.html` in headless Chrome with Playwright, so it must be built first (`sh scripts/construir.sh`). Run them from the project folder.

| File | What it checks | How to run |
|---|---|---|
| `test_motor.js` | Solar geometry, generation, the bill of each tariff option, net billing, economic evaluation and that the chunked optimiser reaches the same optimum. | `node test/test_motor.js` |
| `test_bateria.js` | Battery dispatch in cases with consumption in peak hours. | `node test/test_bateria.js` |
| `verifica_ui.js` | That the interface builds the default case exactly as a direct call to the engine. | `node test/verifica_ui.js` |
| `prueba_area.js` | The area of the drawings: it compares the app formula with an independent numerical integration on the WGS84 ellipsoid for polygons from 10 m to 5 km, and the detection of crossing sides. | `node test/prueba_area.js` |
| `prueba_ui.py` | Full walk through the five steps, calculation, languages and console errors. | `python3 test/prueba_ui.py` |
| `prueba_ui2.py` | Scenarios: batteries, batteries only, municipality without its own schedule, Magallanes, CSV files in both formats (with synthetic consumption built by the test itself), save and open, errors and printing. | `python3 test/prueba_ui2.py` |
| `prueba_ui3.py` | VAT, Portuguese, help dialog, BT1 alert, price format and keyboard. | `python3 test/prueba_ui3.py` |
| `prueba_resultado.py` | The results screen: one chart at a time with tabs, sections that open, keyboard, languages and that the printed report includes the six charts, on desktop and on a phone. | `python3 test/prueba_resultado.py` |
| `prueba_red.py` | That in simple mode the app requests nothing from the internet and that the Lexend font loads. | `python3 test/prueba_red.py` |
| `prueba_mapa.py` | Advanced mode: address search (with fallback, without results and offline), marker, drawing, delete and undo, transfer to step 4, save and open, and that the area shown matches the saved vertices. It replaces the tiles and the search services with local responses. | `python3 test/prueba_mapa.py` |
| `capturas_pasos.py` | Screenshots of each step at 1,216 px and on a phone. | `python3 test/capturas_pasos.py` |
| `capturas_idiomas.py` | Screenshots of step 4 and the results in English and Portuguese. | `python3 test/capturas_idiomas.py` |

The Python tests need `pip install playwright` (and `playwright install chromium`, or the path to Google Chrome in the `CHROME` variable); `prueba_mapa.py` also needs Pillow. Screenshots go to `test/capturas/`, which `.gitignore` ignores, and temporary files to the system temporary folder. The Python tests end with the line `ERRORES: []` when the page had no errors; `prueba_red.py` ends with the list of external requests, which should read `ninguna`.
