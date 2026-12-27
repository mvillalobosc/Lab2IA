# PaleoColor CL · v101

Departamento de Ingeniería Informática, Universidad de Santiago de Chile

## Del papel a la animación

1. Pulsa **Imprimir una lámina**, elige uno de los 50 animales e imprime la hoja completa en A4 vertical. Puedes reutilizar las plantillas de v99 y v100.
2. Cada participante pinta en papel. Deja el QR y los cuatro cuadrados negros sin pintar. Se pueden dibujar rayas, manchas o pequeñas figuras dentro del animal y dejar parte del cuerpo en blanco.
3. Coloca la hoja plana con luz pareja. Retira las manos y los lápices del encuadre. Usa **Escanear mi dibujo** y enfoca la hoja completa desde arriba. Como alternativa, elige **Usar una foto de mi hoja** y abre un JPG o PNG donde se vean las cuatro marcas y el QR.
4. En cámara, la pintura se actualiza al volver a mostrar la hoja mientras se colorea. Pulsa **Ver mi animación** para dejar de usar la cámara y seguir viendo el animal. La foto abre directamente esta vista.
5. **Ver mis trazos** muestra la figura capturada en reposo. **Guardar dibujo** descarga el recorte de la figura como imagen PNG con el exterior transparente. Guarda antes de cerrar, pues la aplicación no crea un álbum.
6. Para el turno siguiente, toca **Otro dibujo**. Si sigues con la cámara en vivo, retira la primera hoja y usa **Escanear otra hoja** en el menú. Se puede repetir la misma especie con dibujos diferentes.

La aplicación usa el QR para identificar al animal y las marcas para enderezar el papel. Recorta la pintura dentro de la silueta y la anima por partes en 2D. Las zonas blancas se quedan en blanco. Los trazos que sobresalen del contorno se recortan. El color puede variar con la iluminación, el enfoque y la cámara. Una mano o una sombra sobre el animal podría verse en la toma. Si sucede, muestra de nuevo la hoja despejada o repite la foto.

La portada y la vista **Ver dibujos sin pintar** muestran las líneas de la plantilla. Las imágenes se procesan en el dispositivo. La aplicación solicita únicamente video para el modo de cámara y no envía imágenes a un servidor. Los controles del visor admiten español, inglés y portugués. Las láminas y las fichas están en castellano.

En la cámara puedes usar **Fijar al dibujo** para que el animal conserve su posición o **Permitir desplazamiento** para que se mueva por la hoja. Toca **Sus datos** para abrir la ficha. El movimiento y los sonidos son ilustrativos.

## Dos formas de abrir la aplicación

La opción de foto funciona sin pedir acceso a la cámara en vivo. La edición portátil incluye los modelos, las hojas y el editor en un único HTML. Descarga el archivo y ábrelo en un navegador moderno con JavaScript. Algunos visores de archivos bloquean los scripts, la navegación o el acceso a la cámara.

Para ejecutar la carpeta descomprimida en el computador, entra en la carpeta que contiene `index.html` y ejecuta lo siguiente.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

En Windows puedes usar `py -m http.server 8000 --bind 127.0.0.1`. Abre [localhost](http://localhost:8000/). Para usar la cámara desde un celular, sirve la carpeta completa por HTTPS. Si el HTML portátil encuentra restricciones en el dispositivo, utiliza la versión por HTTPS. La versión de carpeta utiliza módulos ES y necesita un servidor.

## Mantenimiento

- `index.html` contiene el visor y la galería. Prueba `index.html?model=stegouros` para abrir directamente un animal.
- `plantillas.html` permite buscar, filtrar, imprimir y descargar. Prueba `plantillas.html?id=stegouros`.
- `textos.html` es el editor. Conserva borradores al cambiar de especie dentro de la pestaña. Para persistir un cambio, descarga el JSON y reemplaza el archivo de ese identificador en `assets/characters/`. Haz una copia antes de sustituirlo. El índice se mantiene en `assets/characters/index.json`.
- `js/motion-profiles.js` asigna roles y parámetros a las piezas. `js/rig.js` y `js/animation.js` calculan su movimiento. `js/photo.js` procesa fotos locales y `js/texture.js` extrae la pintura de cada toma. La corrección de la quinta pata de Orretherium se aplica al cargar el dibujo, conservando el manifiesto y los identificadores originales.
- `js/tracker.js` separa la posición visual de la medición para capturar el color. `js/projection.js` proyecta la capa animada con la perspectiva de la hoja. La tarjeta educativa mantiene su orientación en pantalla.
- `index.html?debug=1` activa diagnóstico y una previsualización de la captura en memoria. El uso normal evita convertir cada captura a PNG.
- Los documentos en `historial/` corresponden a versiones previas. Consulta `VERIFICACION.md` para conocer las pruebas y límites de v101.

## Generar los entregables

Si modificas los recursos, cambia `APP_VERSION` en `js/config.js`. Ejecuta los dos comandos desde la raíz del proyecto con Python 3.10 o posterior. No se requiere instalar paquetes para la ejecución ni para el empaquetado.

```bash
python3 tools/portatil.py ../PaleoColorCL_v101.html
python3 tools/reempacar_proyecto.py --include-tests ../PaleoColorCL_v101.zip
```

El generador portátil está preparado para los imports nominales locales, los manifiestos con imágenes incrustadas y los recursos de esta versión. Si se agregan imágenes o audios externos hay que incorporarlos también al generador. Los scripts sellan primero las versiones de los módulos.
