# tests/

[Español](#español) · [English](#english)

## Español

Esta carpeta tiene las pruebas automáticas de [PaleoColor CL](../README.md). Usan cámara y hojas simuladas, y la aplicación no las carga. Necesitan Node 22.12 o superior y se ejecutan desde la raíz del proyecto:

```bash
npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
node tests/catalogo.cjs
node tests/rig.mjs
node tests/rig-render.cjs
node tests/texture.cjs
node tests/photo.cjs
node tests/trazos.cjs
node tests/tracker.cjs
node tests/visor.cjs
node tests/movimientos.mjs
```

| Archivo | Qué comprueba |
|---|---|
| `catalogo.cjs` | Lee las 50 láminas generadas y comprueba QR, marcas y textura. |
| `rig.mjs` | Revisa amplitudes, fases y continuidad del movimiento de los 50 perfiles. |
| `rig-render.cjs` | Comprueba que las uniones entre partes queden cubiertas durante la animación. |
| `texture.cjs` | Prueba la captura del color en las 50 láminas y en tres escalas. |
| `photo.cjs` | Prueba la lectura de fotos en cuatro orientaciones y sus errores. |
| `trazos.cjs` | Sigue la pintura de tres láminas desde el escaneo hasta los píxeles de la animación. |
| `tracker.cjs` | Mide el seguimiento de la hoja con movimiento, perspectiva y marcas perturbadas. |
| `visor.cjs` | Recorre el visor completo con un DOM simulado; acepta también la ruta del HTML portátil. |
| `movimientos.mjs` | Revisa los tres movimientos de las 50 especies y sus nombres en los tres idiomas. |

[VERIFICACION.md](../VERIFICACION.md) describe los resultados y lo que estas pruebas no cubren.

## English

This folder holds the automated tests of [PaleoColor CL](../README.md). They use a simulated camera and simulated sheets, and the application does not load them. They need Node 22.12 or later and run from the project root:

```bash
npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
node tests/catalogo.cjs
node tests/rig.mjs
node tests/rig-render.cjs
node tests/texture.cjs
node tests/photo.cjs
node tests/trazos.cjs
node tests/tracker.cjs
node tests/visor.cjs
node tests/movimientos.mjs
```

| File | What it checks |
|---|---|
| `catalogo.cjs` | Reads the 50 generated templates and checks QR code, markers and texture. |
| `rig.mjs` | Checks amplitudes, phases and continuity of movement in the 50 profiles. |
| `rig-render.cjs` | Checks that the joints between parts stay covered during the animation. |
| `texture.cjs` | Tests colour capture on the 50 templates at three scales. |
| `photo.cjs` | Tests photo reading in four orientations and its error cases. |
| `trazos.cjs` | Follows the paint of three templates from the scan to the pixels of the animation. |
| `tracker.cjs` | Measures sheet tracking with movement, perspective and perturbed markers. |
| `visor.cjs` | Walks through the whole viewer with a simulated DOM; it also accepts the path of the portable HTML. |
| `movimientos.mjs` | Checks the three movements of the 50 species and their names in the three languages. |

[VERIFICACION.md](../VERIFICACION.md) (in Spanish) describes the results and what these tests do not cover.
