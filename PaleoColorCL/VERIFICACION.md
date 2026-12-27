# Verificación de PaleoColor CL v101

Se usaron los manifiestos incluidos, los generadores de hojas y QR del proyecto, jsQR y lienzos de software con Node 24 y @napi-rs/canvas 0.1.100. Las pruebas de interacción usan un DOM simulado. Queda pendiente comprobar la cámara física, el comportamiento del navegador en cada dispositivo y la impresión en papel.

## Seguimiento en comparación con v99

La prueba de movimiento usa una plantilla de Chilesaurus en cinco resoluciones, 45 cuadros por resolución, con traslaciones y giros. El intervalo simulado es de 66 ms. Para cada cuadro visible se mide la mayor distancia entre las cuatro esquinas calculadas y sus posiciones conocidas. El promedio usa los cuadros visibles de cada versión.

| Medida sintética | v99 | v101 |
|---|---:|---:|
| Cuadros con posición disponible | 215/225 | 220/225 |
| Cuadros con nueva lectura completa de QR y marcas | 109/225 | 211/225 |
| Promedio del error máximo por cuadro visible, en píxeles de video | 5,279 | 0,410 |
| Píxeles analizados por jsQR en el recorrido | 41.945.430 | 23.635.070 |
| Escenas independientes detectadas con perspectiva, ruido y sombra | 57/84 | 69/84 |

La lectura completa indica que el rastreador obtuvo geometría nueva. La renovación efectiva del color tiene su propia cadencia, normalmente 650 ms. La prueba de perspectiva da hasta cuatro oportunidades por escena. En 15 de las 84 escenas difíciles de v101 no se obtuvo una posición válida. El recuento de píxeles indica trabajo de procesamiento y no mide FPS, autonomía o latencia en un dispositivo real.

Con marcas perturbadas artificialmente en ±1 px sobre una hoja fija, la media del error máximo fue de 1,001 px antes del filtrado y de 0,159 px al mostrar el resultado. Se verificaron además la pérdida temporal de QR o marca, la recuperación, el cambio de especie en la misma posición y el descarte de geometrías degeneradas.

## Modelos y color

- El catálogo completo obtuvo 50/50 lecturas frontales con QR, cuatro marcas y captura de textura. Se usó una cámara sintética de 720 × 1280 y una hoja de 600 × 852.
- Se evaluaron 24.050 poses de los 50 perfiles. Se verificaron amplitudes, fases, valores finitos y continuidad al cerrar los ciclos de las piezas.
- En 36 instantes por ciclo de los 50 modelos se revisaron 628.992 puntos de unión de sus piezas. Ningún punto evaluado quedó descubierto.
- Las 50 especies pasaron las pruebas de captura en tres escalas y con color. Se revisaron los cambios de hoja, los dibujos sin pintar y los degradados. Una toma con poca luz o geometría incompleta se descarta.
- Para Stegouros, Pygoscelis y Macrauchenia se probaron dos dibujos distintos con el mismo QR y una hoja en blanco. La prueba recorre los tres formatos de hoja, desde el escaneo hasta los píxeles de la animación. En 315 muestras de prueba, 150 de ellas blancas, el error máximo por canal fue de 2 niveles sobre 255. El valor más bajo en las zonas blancas evaluadas fue 254. Se trata de muestras interiores sintéticas. Esta prueba no establece la fidelidad del color de una impresora o una cámara física.
- La importación local de una lámina de Stegouros con dos colores distinguió las posiciones de ambos colores al girar la hoja 0°, 90°, 180° y 270°. Se cubrieron los formatos PNG y JPEG y los errores de QR, marcas, iluminación y archivo inválido. El lector de archivos del navegador se simuló con un decodificador local.
- Se probó el visor modular y el HTML portátil con permisos denegados, cancelación, cuatro especies consecutivas, nueva toma del mismo animal, cambio de pestaña, retiro de la hoja, paso al visor sin cámara, nueva foto después de un error y descarga del recorte con transparencia. La imagen exportada por el visor en vivo coincidió con la última toma antes de retirar la hoja.

## Repetir las pruebas

Las dependencias siguientes sólo se usan en desarrollo. Ejecuta los comandos en la raíz del proyecto.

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
python3 tools/portatil.py ../PaleoColorCL_v101.html
node tests/visor.cjs ../PaleoColorCL_v101.html
```

Para comparar con el proyecto anterior, pasa su carpeta descomprimida como único argumento a `tests/tracker.cjs` y a `tests/rig-render.cjs`. Usa únicamente copias de código y HTML de confianza, pues las pruebas ejecutan sus módulos.
