# src

[Español](#español) · [English](#english)

## Español

Código fuente de la app. `scripts/build_app.py` lo junta con los datos de `build/` y las bibliotecas en un solo `index.html`; para probar un cambio hay que reconstruirlo con `sh scripts/construir.sh`.

| Archivo | Qué hace |
|---|---|
| `index.template.html` | Plantilla de la página: barra superior (Ayuda, Abrir evaluación, Guardar evaluación e idioma), arco de pasos, las cinco secciones, el diálogo de ayuda y los avisos. Los marcadores `/*__CSS__*/`, `//__CHARTJS__`, `//__LEAFLET__`, `//__LIMITES__`, `//__DATOS__`, `//__HORARIO__`, `//__MOTOR__`, `//__I18N__` y `//__APP__` se reemplazan al construir. |
| `app.css` | Estilos: colores corporativos USACH con un significado por color, fuente Lexend (los marcadores `__FUENTE400__` y `__FUENTE700__` se reemplazan por la fuente en base64), filas de campos alineadas, botones segmentados, ayudas, tablas, mapa, impresión y pantallas pequeñas. |
| `i18n.js` | `window.TEXTOS`: todos los textos en castellano (`es`), inglés (`en`) y portugués (`pt`), con las mismas claves en los tres. Incluye la ayuda completa (uso, glosario, método y fuentes). |
| `motor.js` | `window.Motor`: el cálculo, sin interfaz. Calendario con feriados y horas de punta; geometría solar, generación horaria a partir de los datos horarios de NASA POWER 2025 (`decodificarHorario`) e inclinación óptima; consumo desde perfiles; simulación horaria con batería; boleta de cada opción tarifaria con FET y net billing; costos por tamaño; VAN, TIR y recuperación; y el optimizador que recorre las combinaciones de paneles y baterías. Funciona también en Node.js (`require('./motor.js')`), que es como lo usan las pruebas. |
| `app.js` | La interfaz: estado de la evaluación, los cinco pasos, el mapa del modo avanzado (búsqueda de direcciones, marcador, dibujo y superficie sobre el elipsoide WGS84), lectura de archivos CSV, gráficos con Chart.js, resultado, guardar y abrir evaluaciones, impresión e idioma. |

## English

Source code of the app. `scripts/build_app.py` joins it with the data in `build/` and the libraries into a single `index.html`; to try a change, rebuild it with `sh scripts/construir.sh`.

| File | What it does |
|---|---|
| `index.template.html` | Page template: top bar (Help, Open assessment, Save assessment and language), step arc, the five sections, the help dialog and the notices. The markers `/*__CSS__*/`, `//__CHARTJS__`, `//__LEAFLET__`, `//__LIMITES__`, `//__DATOS__`, `//__HORARIO__`, `//__MOTOR__`, `//__I18N__` and `//__APP__` are replaced at build time. |
| `app.css` | Styles: USACH corporate colours with one meaning per colour, Lexend typeface (the markers `__FUENTE400__` and `__FUENTE700__` are replaced by the base64 font), aligned field rows, segmented buttons, help popovers, tables, map, print and small screens. |
| `i18n.js` | `window.TEXTOS`: every text in Spanish (`es`), English (`en`) and Portuguese (`pt`), with the same keys in all three. It includes the full help (usage, glossary, method and sources). |
| `motor.js` | `window.Motor`: the computation, without interface. Calendar with holidays and peak hours; solar geometry, hourly generation from the NASA POWER 2025 hourly data (`decodificarHorario`) and optimal tilt; consumption from profiles; hourly simulation with battery; bill of each tariff option with FET and net billing; costs by size; NPV, IRR and payback; and the optimiser that goes through the panel and battery combinations. It also runs in Node.js (`require('./motor.js')`), which is how the tests use it. |
| `app.js` | The interface: assessment state, the five steps, the advanced-mode map (address search, marker, drawing and area on the WGS84 ellipsoid), CSV reading, Chart.js charts, results, saving and opening assessments, printing and language. |
