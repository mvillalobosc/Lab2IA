# css

[Español](#español) · [English](#english)

## Español

`estilos.css` tiene todos los estilos del panel. Usa la letra Atkinson Hyperlegible Next que viene en [lib/fonts/](../lib/) y el verde azulado oscuro de la USACH `#00756F` para las acciones. Los colores de los datos siguen la skill de dataviz y están validados con su script: los niveles de complejidad, que tienen orden, van en una sola tonalidad azul de claro a oscuro (`--baja` `#84B9F3`, `--media` `#338CED`, `--alta` `#1757AC`, y gris `#8A949B` para sin clasificar); los grupos y los hospitales que se comparan usan cinco colores que se distinguen entre todos los pares (definidos en `js/app.js`); el mapa usa una rampa de un solo tono naranjo; y la tabla de calidad de la base es divergente, azul `#2370CD` y rojo `#B83A3A` con gris neutro en ×1. El texto va siempre en tinta, nunca en el color de la serie, y el quiebre de serie se marca con un borde en tinta. Bajo 1.240 px las columnas se apilan, bajo 1.024 px el modelo se pliega sobre el contenido y bajo 720 px se ajustan el encabezado, las cifras y los gráficos para un teléfono.

## English

`estilos.css` holds every style of the dashboard. It uses the Atkinson Hyperlegible Next typeface bundled in [lib/fonts/](../lib/) and the dark USACH teal `#00756F` for actions. Data colours follow the dataviz skill and are checked with its script: complexity levels, which are ordered, use a single blue hue from light to dark (`--baja` `#84B9F3`, `--media` `#338CED`, `--alta` `#1757AC`, and grey `#8A949B` for unclassified); groups and compared hospitals use five colours that stay distinct across all pairs (defined in `js/app.js`); the map uses a single-hue orange ramp; and the data-quality table is diverging, blue `#2370CD` and red `#B83A3A` with a neutral grey at ×1. Text is always in ink, never in the series colour, and series breaks are marked with an ink outline. Below 1,240 px the columns stack, below 1,024 px the model folds over the content and below 720 px the header, figures and charts adjust for a phone.
