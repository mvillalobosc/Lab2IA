# assets

[Español](#español) · [English](#english)

## Español

Esta carpeta guarda las imágenes que usa el [README del proyecto](../README.md). La aplicación no carga ninguna de ellas: `index.html` dibuja su propio ícono en SVG y usa el logo del DIINF que está en `img/`.

| Archivo | Contenido |
|---|---|
| `logo.svg` | Logo del proyecto: un marcador blanco con una cruz roja sobre fondo azul petróleo. Aparece al inicio del README. |
| `screenshot-main.png` | Captura de la Región Metropolitana con las tres bandas de tiempo y su tarjeta de cobertura, de 1440 x 900 píxeles. Aparece al inicio del README y en la sección 4. |
| `screenshot-region.png` | Captura del Hospital Clínico Regional Dr. Guillermo Grant Benavente (Concepción) destacado, con las personas que alcanza, de 1440 x 900 píxeles (sección 4). |
| `screenshot-help.png` | Captura de la ventana de ayuda y metodología, de 1440 x 900 píxeles (sección 4). |
| `architecture-code.png` | Diagrama de la arquitectura técnica, de 1400 x 667 píxeles (sección 6). |
| `pipeline-code.png` | Diagrama del flujo de datos y de ejecución, de 1400 x 615 píxeles (secciones 4 y 8). |

Las capturas se tomaron en diciembre de 2026 con la aplicación de este repositorio abierta sin conexión, en una ventana de 1440 x 900 píxeles. Como las teselas de OpenStreetMap no cargan sin internet, el fondo del mapa son los límites comunales de `data/comunas.js` sobre color de mar; en la aplicación publicada el fondo es el mapa de OpenStreetMap. Los diagramas se dibujaron a partir del código. Si cambia la interfaz, conviene reemplazar las imágenes con el mismo nombre para que los enlaces del README sigan funcionando.

## English

This folder holds the images used by the [project README](../README.md). The application loads none of them: `index.html` draws its own SVG icon and uses the DIINF logo stored in `img/`.

| File | Content |
|---|---|
| `logo.svg` | Project logo: a white map pin with a red cross on a dark teal background. It appears at the top of the README. |
| `screenshot-main.png` | Screenshot of the Santiago Metropolitan Region with the three time bands and its coverage card, 1440 x 900 pixels. It appears at the top of the README and in section 4. |
| `screenshot-region.png` | Screenshot of the Hospital Clínico Regional Dr. Guillermo Grant Benavente (Concepción) highlighted, with the people it reaches, 1440 x 900 pixels (section 4). |
| `screenshot-help.png` | Screenshot of the help and methodology window, 1440 x 900 pixels (section 4). |
| `architecture-code.png` | Technical architecture diagram, 1400 x 667 pixels (section 6). |
| `pipeline-code.png` | Data and runtime flow diagram, 1400 x 615 pixels (sections 4 and 8). |

The screenshots were taken in December 2026 with the application in this repository opened offline, in a 1440 x 900 pixel window. Since OpenStreetMap tiles do not load without internet, the map background shows the commune boundaries from `data/comunas.js` over a sea colour; in the published application the background is the OpenStreetMap map. The diagrams were drawn from the code. When the interface changes, replace the images under the same names so the README links keep working.
