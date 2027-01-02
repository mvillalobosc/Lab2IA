# Pruebas de PaleoColor CL v106

- En Chromium con emulación móvil se activaron los tres controles de cada una de las 50 especies. Se comparó el dibujo en instantes sucesivos y se comprobó la pausa y reanudación. Las acciones comparten 38 rutinas. Los cambios de perspectiva usan los perfiles dibujados de cada animal. Diez especies tienen giro volumétrico y 39 tienen parpadeo calibrado.
- La impresión se revisó en el formato de servidor y el portátil. Se probaron la búsqueda, la selección de una sola ficha, la vuelta al listado, la recarga, el cierre de la vista ampliada y el regreso con el almacenamiento de sesión bloqueado. Se generó una página A4 en Chromium y se simuló el cierre del cuadro de impresión.
- Se abrieron las tres fotos recibidas de la lámina 18 en un navegador con pantalla móvil emulada. También se ensayaron variantes de formato y de acceso al archivo. Se reconoció Domeykodactylus ceciliae en los 33 casos. Las fotos personales quedan fuera de la distribución.
- En una prueba aparte, las 50 láminas se procesaron bajo 14 variaciones simuladas de encuadre, iluminación, perspectiva, nitidez y visibilidad del QR. En las 700 pruebas se identificó la especie esperada y se mostró el dibujo. Las simulaciones proceden de las propias láminas y no estiman una tasa de acierto para fotos nuevas.

Las pruebas de software no cubren el dispositivo físico, la impresora ni el sitio web de producción. Los movimientos y las vocalizaciones son recreaciones ilustrativas.

## Repetir las pruebas locales

Desde la raíz del proyecto, con Node 24 y la dependencia de desarrollo @napi-rs/canvas, ejecuta los comandos siguientes.

```sh
node tests/movimientos.mjs
node tests/rig.mjs
node tests/rig-render.cjs
node tests/catalogo.cjs
node tests/texture.cjs
node tests/trazos.cjs
node tests/photo.cjs
node tests/tracker.cjs
node tests/visor.cjs
node tests/visor.cjs portatil/PaleoColorCL.html
```
