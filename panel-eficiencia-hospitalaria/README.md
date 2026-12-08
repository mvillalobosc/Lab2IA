# panel-eficiencia-hospitalaria

[Español](#español) · [English](#english)

![Resumen del panel / Dashboard overview](assets/captura-resumen.png)

## Español

Este panel mide la eficiencia técnica de los hospitales públicos de Chile entre 2014 y 2023 con análisis envolvente de datos (DEA), frontera estocástica (SFA) e índice de Malmquist. Es una versión rehecha del panel que construyó Rodrigo Javier Escobar Zamorano, estudiante de Ingeniería Civil en Informática del Departamento de Ingeniería Informática (DIINF) de la Universidad de Santiago de Chile, en el repositorio [rez-dev/panel-eficiencia-hospitalaria](https://github.com/rez-dev/panel-eficiencia-hospitalaria), que usaba FastAPI, React y PostgreSQL. Esta versión hace todos los cálculos en el navegador, abre con doble clic y tiene la interfaz en castellano, inglés y portugués.

### Cómo abrirlo

Con doble clic en `index.html`, sin servidor ni instalación. El mapa base de CARTO necesita internet; sin conexión el panel funciona igual y el mapa muestra los contornos regionales que vienen incluidos. El panel no usa los mosaicos de OpenStreetMap porque sus servidores bloquean con un error 403 los pedidos que salen de una página abierta con doble clic, ya que el navegador no envía la cabecera Referer desde `file://`.

### Qué muestra

La página tiene una zona para cada cosa. Arriba está la cabecera, con el buscador de hospitales, el idioma y la ayuda; debajo van las pestañas, una por pregunta, y una sola fila de filtros (año, complejidad y región) que vale para todas las pestañas menos Datos. El botón «Ajustar el cálculo» de esa fila abre un cajón con las opciones que se tocan de vez en cuando: con quién se compara cada hospital, el efecto del tamaño, la orientación, los recursos, la producción, el producto que usa el segundo método y la calidad de datos. Los cambios se aplican al instante, y cuando el cálculo difiere del inicial la fila muestra «Volver al cálculo inicial».

En el cuerpo, el país va a la izquierda (cifras, mapa, gráficos y tablas) y el hospital elegido a la derecha, en una columna fija que explica en palabras qué dicen sus cifras en la pestaña abierta. La columna parte por un veredicto en una frase y sigue con la posición del hospital dentro de su grupo (una tira con una raya por hospital), sus cifras frente al hospital típico, qué tan seguro es el resultado y qué mirar, con sus hospitales de referencia y su eficiencia por año. En Resumen y Eficiencia, la tabla lo compara con el hospital típico de su grupo (gasto por egreso ajustado, gasto total, egresos ajustados, urgencias, camas, ocupación, estada y letalidad), el veredicto distingue a los hospitales que son modelo de otros de los que están en la frontera solo por ser distintos, y la sección de seguridad dice si el segundo método (SFA) coincide, cuántos años estuvo en la frontera y si el año es de pandemia. Productividad explica cómo cambiaron su gasto real y cada cosa que produce; Determinantes, cuánto explica el modelo (R²) y qué característica pesa más en su caso; Grupos, a qué hospitales se parece más y qué tan separados están los grupos; Comparar, su lugar y su gasto frente a los otros.

El panel parte sin hospital elegido: la columna dice qué hacer y ofrece cinco ejemplos. Un hospital se elige con el buscador de la cabecera, que es el único del panel y también encuentra por servicio de salud o región, o con un clic en un punto del mapa o de un gráfico o en una fila de una tabla, siempre sin cambiar de pestaña; en Comparar, además, se suma a la comparación. Cada pestaña abre con la pregunta que responde. Los controles propios de una pestaña (año de partida, características, número de grupos) van en una fila sobre sus gráficos y nunca dentro de un panel; el detalle técnico queda en filas que se abren, y la «i» junto al título de cada gráfico explica cómo leerlo. Las cifras clave del Resumen llevan rótulo, valor y contexto en palabras simples, y los términos técnicos (DEA, SFA, Malmquist, frontera, VRS, CRS, GRD, silueta, elasticidad) van subrayados con puntos y muestran su definición al pasar el mouse o con el teclado. Los gráficos de puntos son una sola parada de tabulación, se recorren con las flechas y eligen con Enter; los de líneas se leen año a año con las flechas, y cada gráfico trae su tabla para lectores de pantalla. Bajo 1.180 px de ancho el análisis del hospital pasa arriba del contenido, plegado a lo esencial, y en el teléfono los filtros se abren con un botón que resume lo elegido. La pestaña Datos abre con «Fuentes y descargas»: los enlaces a cada fuente y dos botones para bajar la base organizada (con servicio de salud, coordenadas, montos en pesos de 2023 y marcas de calidad) y la base original; el pie de página lleva ahí.

| Pestaña | Qué tiene |
| --- | --- |
| Resumen | Cuatro cifras clave, mapa de eficiencia, eficiencia por nivel de complejidad, recursos que se podrían ahorrar y eficiencia mediana por año |
| Eficiencia | Tabla ordenable de hospitales y, como detalle, los dos métodos frente a frente (DEA y SFA) y la estimación del segundo |
| Productividad | Índice de Malmquist entre dos años con su descomposición, productividad acumulada, gasto por egreso ponderado y, como detalle, el cambio de cada hospital |
| Comparar | Hasta cinco hospitales año a año, variable por variable |
| Determinantes | Regresión de la eficiencia sobre indicadores de gestión, con errores estándar robustos, dicha también en palabras |
| Grupos | Componentes principales, k-medias, silueta y perfil de cada grupo |
| Datos | Fuentes y descargas, calidad de la base por variable y año, problemas conocidos, carga de un CSV con años nuevos, IPC y diccionario de variables |

### Usabilidad

La estructura sale de una evaluación con las diez heurísticas de Nielsen hecha sobre capturas de todas las pestañas. Estos fueron los hallazgos de severidad mayor y lo que cambió con cada uno.

| Hallazgo | Heurística | Qué cambió |
| --- | --- | --- |
| Controles en cuatro zonas (cabecera, pestañas, barra lateral y dentro de los paneles) | Consistencia, diseño minimalista | Una fila de filtros arriba, un cajón para el cálculo y una fila de controles por pestaña; ningún control dentro de un panel |
| El análisis del hospital empujaba mapa, gráficos y tabla fuera de la pantalla | Reconocer antes que recordar | Columna fija a la derecha: el texto se lee junto al gráfico del que habla |
| En Eficiencia el hospital aparecía dos veces, en el análisis y en la ficha | Consistencia | La ficha se unió al análisis: el hospital elegido está en un solo lugar |
| Seis mecanismos de ayuda distintos | Consistencia, ayuda | «Ayuda» para el panel completo, una «i» por gráfico y los términos subrayados |
| Barra lateral fija de 318 px para tres controles | Diseño minimalista | Se eliminó; sus controles pasaron a la fila de filtros y al cajón |
| Jerga en la cabecera y en las cifras clave | Lenguaje del usuario | Rótulos en palabras simples; la sigla queda entre paréntesis donde hace falta |
| Paneles plegados que parecían cajas vacías | Diseño minimalista | Un panel muestra contenido o es una fila que se abre |
| Un clic en el Resumen cambiaba de pestaña y en las demás no | Consistencia, control del usuario | Un clic siempre elige el hospital y nunca cambia de pestaña |
| No se veía si el cálculo estaba cambiado | Visibilidad del estado | «Volver al cálculo inicial» aparece solo cuando hay algo que deshacer |
| Cada punto de un gráfico era una parada de tabulación y el foco apenas se veía | Flexibilidad, visibilidad | Una parada por gráfico, flechas para recorrer y anillo de foco sólido |

### Datos

La base es el archivo `db/hospitals.csv` del repositorio original (commit `c9d5785`, 30 de noviembre de 2025): 1.872 filas de 191 hospitales entre 2014 y 2023, con datos de FONASA y DEIS según su documentación. Los valores numéricos no se modificaron; solo se corrigieron cuatro nombres: dos con caracteres dañados por la codificación y dos con «Hospitalario» cortado como «Hosp.ario». El cuaderno de preprocesamiento del repositorio lee un archivo ya consolidado (`df_consolidado_final_v2.csv`), así que el repositorio no documenta de qué archivo sale cada variable, en particular remuneraciones y bienes y servicios. El IPC viene de la serie FP.CPI.TOTL.ZG del Banco Mundial (publicada en FRED como FPCPITOTLZGCHL), de 2014 a 2024, con 2023 = 100. Los contornos regionales son los mismos de [StrokeAccessCL](../StrokeAccessCL/).

La app limpia la base al abrirse con estas reglas:

- Un cero o un negativo se trata como dato faltante.
- Remuneraciones y bienes y servicios vienen en miles de pesos de cada año y se pasan a miles de pesos de 2023 con el IPC.
- El nivel habitual de un hospital en una variable es su mediana en los años sin quiebre, con al menos 3 años con dato.
- Un año es quiebre de serie si la mediana, entre hospitales, de la razón entre el valor del año y el nivel habitual supera 2,5 o baja de 0,4, con al menos 5 hospitales comparables. La prueba se hace dos veces: la segunda calcula el nivel habitual sin los años marcados en la primera.
- En los años sin quiebre, un valor es atípico si es más de 5 veces o menos de un quinto del nivel habitual de su hospital.

Por defecto los modelos dejan fuera los años con quiebre y los valores atípicos, y «Ajustar el cálculo» permite incluirlos. Con esas reglas, la base tiene 10 quiebres de serie: consultas (2021 y 2023), consultas de urgencia (2021 y 2023), exámenes (2021 a 2023) y quirófanos (2021 a 2023). Tiene además 159 valores atípicos. Hay otros problemas que la pestaña Datos calcula sobre la base cargada: los días cama disponibles tienen el mismo valor todos los años en los 189 hospitales que tienen al menos dos años con dato; desde 2021 solo 1 de 98 hospitales de baja complejidad y 11 de 29 de mediana tienen un GRD × egresos válido; en el año mediano, el 72 % de los hospitales tiene la variable quirófanos en cero o vacía, y sus valores no calzan con un conteo de pabellones; y 3 hospitales no tienen nivel de complejidad. Por todo esto, con el modelo inicial los análisis completos llegan a 2020, a 2022 en alta complejidad, y el gasto llega a 2023.

Para sumar años nuevos, la pestaña Datos carga un CSV con el formato de `db/hospitals.csv`: basta con las columnas `hospital_id` y `año` más las variables que se tengan, con coma o punto y coma como separador. Las filas de un hospital y año que ya existen se reemplazan. Si un año no tiene IPC (después de 2024), la tabla del IPC deja escribir su variación anual para deflactar los montos.

### Métodos

- **DEA.** Modelo envolvente con retornos variables o constantes, orientado a recursos o a producción, resuelto con un simplex de dos fases con la regla de Bland. Una segunda etapa maximiza la suma de holguras con los datos escalados por la media de cada variable, y de ahí salen las metas y los hospitales de referencia. Por defecto la frontera se arma por nivel de complejidad.
- **SFA.** Función de producción Cobb-Douglas con ineficiencia semi-normal (Aigner, Lovell y Schmidt, 1977), estimada por máxima verosimilitud con BFGS y gradiente analítico; los errores estándar salen de la hessiana numérica y la eficiencia de cada hospital es la de Battese y Coelli (1988). Usa un solo producto. Si los residuos tienen asimetría positiva, o si la estimación queda en el borde (casi toda la variación como ineficiencia), la app lo avisa. En el borde el gradiente no se anula, así que la búsqueda se cierra cuando la verosimilitud deja de mejorar durante cinco pasos seguidos.
- **Malmquist.** Índice de Färe y otros (1994) con retornos constantes y medidas de Farrell orientadas a recursos, sobre los hospitales con datos en los dos años, descompuesto en cambio de eficiencia y cambio técnico. La productividad acumulada encadena años consecutivos con datos y se corta si un grupo tiene menos de tres hospitales por variable.
- **Determinantes.** Mínimos cuadrados de la eficiencia sobre indicadores estandarizados, con errores estándar HC1 y valores p de la t de Student.
- **Grupos.** Componentes principales sobre la matriz de correlaciones y k-medias (k-means++, 25 arranques, semilla fija y refinamiento de Hartigan) sobre todas las variables estandarizadas, con las de volumen en logaritmo. El número de grupos se elige o se deja en el de mejor silueta.

### Cambios respecto del panel original

- Los hospitales con datos incompletos quedan fuera de los cálculos. El original les asignaba eficiencia 0 y los incluía en los promedios.
- Los montos se deflactan a pesos de 2023.
- La frontera se arma por nivel de complejidad.
- Malmquist usa retornos constantes.
- La regresión usa errores estándar robustos HC1.
- Los grupos se forman con todas las variables estandarizadas y no solo con dos componentes.
- Se agregan las metas, los hospitales de referencia, la revisión de quiebres de serie y valores atípicos, la carga de años nuevos y los tres idiomas.

### Cifras del modelo inicial

Con DEA de retornos variables orientado a recursos, frontera por nivel de complejidad, remuneraciones, bienes y servicios y días cama como recursos, GRD × egresos y consultas de urgencia como producción, y el año 2020, el panel muestra estas cifras. [`test/auditoria.py`](test/auditoria.py) las recalcula por separado en Python y coinciden.

| Cifra | Valor |
| --- | --- |
| Hospitales evaluados | 169 de 188 con registro en 2020 |
| Eficiencia del hospital típico (mediana, DEA) | 88,2 % |
| Hospitales en 100 % (en la frontera) | 52 (31 %) |
| Gasto que se podría ahorrar | $992,3 mil millones de 2023 (17,3 % del gasto en remuneraciones y bienes y servicios) |
| Productividad frente a 2019 (Malmquist) | −19,8 % (169 hospitales) |
| Productividad por nivel, 2019 a 2020 | alta −3,9 %, media −15,3 %, baja −28,6 % |
| Gasto por egreso ponderado, alta complejidad | $4,59 millones (2014), $5,64 (2020) y $7,13 (2023), en pesos de 2023 |
| Regresión de la eficiencia DEA | días de estada −0,044 por desviación estándar (p < 0,001); R² = 0,096; n = 168 |
| Grupos | k = 3 (silueta 0,521): 103, 64 y 2 hospitales |

### Contenido

```
panel-eficiencia-hospitalaria/
├── index.html          la página
├── css/                estilos, ver css/README.md
├── js/                 motor de cálculo, datos, gráficos, textos y vistas, ver js/README.md
├── data/               base de hospitales, IPC y contornos regionales, ver data/README.md
├── img/                logo del DIINF
├── lib/                Leaflet y la letra Atkinson Hyperlegible Next, ver lib/README.md
├── assets/             capturas de este README
├── test/               pruebas y auditoría, ver test/README.md
├── herramientas/       script en R que baja las fuentes oficiales de 2021 a 2025, ver herramientas/README.md
├── LICENSE.md
└── README.md
```

### Pruebas

La carpeta [`test/`](test/) trae la referencia en Python de la limpieza, la comparación de la capa de datos con esa referencia, la revisión de los textos en los tres idiomas, las pruebas de interacción con Playwright (sin red, en escritorio, a 1.024 px y en un teléfono de 390 px) y la auditoría de las cifras. Su README explica cómo correrlas. La carpeta [`herramientas/`](herramientas/) trae `completar_datos_panel.R`, que baja de DEIS y FONASA las fuentes oficiales de 2021 a 2025 que le faltan a la base y las resume por hospital y año.

### Licencia

El código es MIT (ver [`LICENSE.md`](LICENSE.md)). La base de hospitales viene del repositorio original, el IPC del Banco Mundial y el mapa base de CARTO y OpenStreetMap; Leaflet y la letra conservan sus licencias, que también resume `LICENSE.md`.

### Cómo citar

Panel original: Escobar Zamorano, R. J. (2025). *Panel de eficiencia hospitalaria* [software]. Departamento de Ingeniería Informática, Universidad de Santiago de Chile. <https://github.com/rez-dev/panel-eficiencia-hospitalaria>

## English

This dashboard measures the technical efficiency of Chilean public hospitals between 2014 and 2023 with data envelopment analysis (DEA), stochastic frontier analysis (SFA) and the Malmquist index. It is a rebuilt version of the dashboard that Rodrigo Javier Escobar Zamorano, a Computer Engineering student at the Department of Informatics Engineering (DIINF) of Universidad de Santiago de Chile, built in the repository [rez-dev/panel-eficiencia-hospitalaria](https://github.com/rez-dev/panel-eficiencia-hospitalaria) with FastAPI, React and PostgreSQL. This version runs every calculation in the browser, opens with a double click and has its interface in Spanish, English and Portuguese.

### How to open it

Double-click `index.html`; no server or installation is needed. The CARTO base map needs internet; offline the dashboard works the same and the map shows the regional outlines that come with it. The dashboard does not use the OpenStreetMap tiles because their servers block, with a 403 error, requests coming from a page opened with a double click, since the browser sends no Referer header from `file://`.

### What it shows

The page has one zone for each thing. At the top is the header, with the hospital search box, the language and the help; below come the tabs, one per question, and a single filter row (year, complexity and region) that applies to every tab except Data. The “Adjust the calculation” button in that row opens a drawer with the options touched now and then: who each hospital is compared with, the effect of size, the orientation, the resources, the outputs, the output used by the second method and data quality. Changes apply at once, and when the calculation differs from the initial one the row shows “Back to the initial calculation”.

In the body, the country is on the left (figures, map, charts and tables) and the selected hospital on the right, in a fixed column that explains in words what its figures say in the open tab. The column starts with a one-sentence verdict and goes on with the hospital's position within its group (a strip with one tick per hospital), its figures against the typical hospital, how solid the result is and what to look at, with its reference hospitals and its efficiency by year. In Overview and Efficiency, the table compares it with the typical hospital of its group (spending per adjusted discharge, total spending, adjusted discharges, emergency visits, beds, occupancy, length of stay and mortality), the verdict tells hospitals that are models for others apart from those on the frontier only because they are different, and the reliability section says whether the second method (SFA) agrees, how many years it was on the frontier and whether the year is a pandemic year. Productivity explains how its real spending and each thing it produces changed; Determinants, how much the model explains (R²) and which characteristic weighs most in its case; Clusters, which hospitals it most resembles and how well separated the clusters are; Compare, its place and spending against the others.

The dashboard starts with no hospital selected: the column says what to do and offers five examples. A hospital is selected with the search box in the header, which is the only one in the dashboard and also finds by health service or region, or by clicking a dot on the map or in a chart or a row in a table, always without leaving the tab; in Compare it also joins the comparison. Each tab opens with the question it answers. A tab's own controls (base year, characteristics, number of clusters) sit in a row above its charts and never inside a panel; technical detail stays in rows that open, and the “i” next to the title of each chart explains how to read it. The key figures of the Overview carry a label, a value and context in plain words, and technical terms (DEA, SFA, Malmquist, frontier, VRS, CRS, DRG, silhouette, elasticity) are dotted-underlined and show their definition on hover or keyboard focus. Dot charts are a single tab stop, browsed with the arrow keys and selected with Enter; line charts are read year by year with the arrow keys, and every chart has its table for screen readers. Below 1,180 px wide the hospital analysis moves above the content, folded to the essentials, and on a phone the filters open with a button that summarises what is chosen. The Data tab opens with “Sources and downloads”: links to each source and two buttons to download the organized base (with health service, coordinates, amounts in 2023 pesos and quality flags) and the original base; the footer links there.

| Tab | Contents |
| --- | --- |
| Overview | Four key figures, efficiency map, efficiency by complexity level, resources that could be saved and median efficiency by year |
| Efficiency | Sortable table of hospitals and, as detail, the two methods side by side (DEA and SFA) and the estimate of the second |
| Productivity | Malmquist index between two years with its decomposition, cumulative productivity, spending per weighted discharge and, as detail, the change of each hospital |
| Compare | Up to five hospitals year by year, variable by variable |
| Determinants | Regression of efficiency on management indicators with robust standard errors, also put in words |
| Clusters | Principal components, k-means, silhouette and the profile of each cluster |
| Data | Sources and downloads, data quality by variable and year, known problems, loading a CSV with new years, CPI and variable dictionary |

### Usability

The structure comes from an evaluation with Nielsen's ten heuristics made on screenshots of every tab. These were the major findings and what changed with each.

| Finding | Heuristic | What changed |
| --- | --- | --- |
| Controls in four zones (header, tabs, sidebar and inside panels) | Consistency, minimalist design | One filter row at the top, a drawer for the calculation and one control row per tab; no control inside a panel |
| The hospital analysis pushed map, charts and table off the screen | Recognition rather than recall | Fixed column on the right: the text is read next to the chart it talks about |
| In Efficiency the hospital appeared twice, in the analysis and in the profile | Consistency | The profile was merged into the analysis: the selected hospital is in one place |
| Six different help mechanisms | Consistency, help | “Help” for the whole dashboard, one “i” per chart and the underlined terms |
| Fixed 318 px sidebar for three controls | Minimalist design | Removed; its controls moved to the filter row and the drawer |
| Jargon in the header and the key figures | Match with the user's language | Labels in plain words; the acronym stays in parentheses where needed |
| Folded panels that looked like empty boxes | Minimalist design | A panel shows content or is a row that opens |
| A click in the Overview changed tabs and elsewhere it did not | Consistency, user control | A click always selects the hospital and never changes tabs |
| No sign that the calculation had been changed | Visibility of system status | “Back to the initial calculation” appears only when there is something to undo |
| Every dot of a chart was a tab stop and focus was barely visible | Flexibility, visibility | One stop per chart, arrow keys to browse and a solid focus ring |

### Data

The base is the file `db/hospitals.csv` of the original repository (commit `c9d5785`, 30 November 2025): 1,872 rows for 191 hospitals between 2014 and 2023, with data from FONASA and DEIS according to its documentation. Numeric values were not changed; only four names were fixed: two with characters damaged by encoding and two with «Hospitalario» cut to «Hosp.ario». The repository's preprocessing notebook reads an already consolidated file (`df_consolidado_final_v2.csv`), so the repository does not document which file each variable comes from, in particular staff spending and goods and services. The CPI comes from the World Bank series FP.CPI.TOTL.ZG (published in FRED as FPCPITOTLZGCHL), 2014 to 2024, with 2023 = 100. The regional outlines are the same as in [StrokeAccessCL](../StrokeAccessCL/).

The app cleans the base when it opens, with these rules:

- A zero or negative value is treated as missing.
- Staff spending and goods and services come in thousands of pesos of each year and are converted to thousands of 2023 pesos with the CPI.
- The usual level of a hospital in a variable is its median over the years without breaks, with at least 3 years with data.
- A year is a series break if the median, across hospitals, of the ratio between that year's value and the usual level is above 2.5 or below 0.4, with at least 5 comparable hospitals. The test runs twice: the second pass computes the usual level without the years flagged in the first.
- In the years without breaks, a value is an outlier if it is more than 5 times or less than one fifth of its hospital's usual level.

By default the models leave out break years and outliers, and “Adjust the calculation” lets the user include them. With these rules the base has 10 series breaks: consultations (2021 and 2023), emergency visits (2021 and 2023), tests (2021 to 2023) and operating rooms (2021 to 2023). It also has 159 outliers. Other problems, computed by the Data tab on the loaded base: available bed-days have the same value every year in the 189 hospitals with at least two years of data; since 2021 only 1 of 98 low complexity hospitals and 11 of 29 medium complexity hospitals have a valid DRG × discharges value; in the median year, 72% of hospitals have the operating rooms variable at zero or empty, and its values do not match a count of rooms; and 3 hospitals have no complexity level. Because of all this, with the initial model complete analyses reach 2020, 2022 for high complexity, and spending reaches 2023.

To add new years, the Data tab loads a CSV with the format of `db/hospitals.csv`: the columns `hospital_id` and `año` plus whatever variables are available, with comma or semicolon separators. Rows for a hospital and year that already exist are replaced. If a year has no CPI (after 2024), the CPI table lets the user type its annual change to deflate amounts.

### Methods

- **DEA.** Envelopment model with variable or constant returns, input or output oriented, solved with a two-phase simplex with Bland's rule. A second stage maximises the sum of slacks with data scaled by each variable's mean, which gives the targets and the reference hospitals. By default the frontier is built per complexity level.
- **SFA.** Cobb-Douglas production function with half-normal inefficiency (Aigner, Lovell and Schmidt, 1977), estimated by maximum likelihood with BFGS and an analytic gradient; standard errors come from the numerical Hessian and each hospital's efficiency is the Battese and Coelli (1988) estimator. It uses a single output. If the residuals are positively skewed, or if the estimate sits on the boundary (almost all variation as inefficiency), the app says so. On the boundary the gradient does not vanish, so the search stops when the likelihood fails to improve for five steps in a row.
- **Malmquist.** Färe et al. (1994) index with constant returns and input-oriented Farrell measures, on the hospitals with data in both years, decomposed into efficiency change and technical change. Cumulative productivity chains consecutive years with data and stops if a group has fewer than three hospitals per variable.
- **Determinants.** Least squares of efficiency on standardised indicators, with HC1 standard errors and p-values from the Student t distribution.
- **Clusters.** Principal components on the correlation matrix and k-means (k-means++, 25 starts, fixed seed and Hartigan refinement) on all standardised variables, with volume variables in logarithms. The number of groups is chosen or left at the one with the best silhouette.

### Changes from the original dashboard

- Hospitals with incomplete data are left out of the calculations. The original gave them efficiency 0 and included them in averages.
- Amounts are deflated to 2023 pesos.
- The frontier is built per complexity level.
- Malmquist uses constant returns.
- The regression uses HC1 robust standard errors.
- Clusters use all standardised variables, not only two components.
- Targets, reference hospitals, series break and outlier checks, loading new years and the three languages are added.

### Figures of the initial model

With variable-returns DEA, input oriented, a frontier per complexity level, staff spending, goods and services and bed-days as resources, DRG × discharges and emergency visits as outputs, and the year 2020, the dashboard shows these figures. [`test/auditoria.py`](test/auditoria.py) recomputes them separately in Python and they match.

| Figure | Value |
| --- | --- |
| Hospitals evaluated | 169 of 188 with records in 2020 |
| Efficiency of the typical hospital (median, DEA) | 88.2% |
| Hospitals at 100% (on the frontier) | 52 (31%) |
| Spending that could be saved | CLP 992.3 billion in 2023 pesos (17.3% of staff and goods and services spending) |
| Productivity compared with 2019 (Malmquist) | −19.8% (169 hospitals) |
| Productivity by level, 2019 to 2020 | high −3.9%, medium −15.3%, low −28.6% |
| Spending per weighted discharge, high complexity | CLP 4.59 million (2014), 5.64 (2020) and 7.13 (2023), in 2023 pesos |
| Regression of DEA efficiency | length of stay −0.044 per standard deviation (p < 0.001); R² = 0.096; n = 168 |
| Clusters | k = 3 (silhouette 0.521): 103, 64 and 2 hospitals |

### Contents

```
panel-eficiencia-hospitalaria/
├── index.html          the page
├── css/                styles, see css/README.md
├── js/                 calculation engine, data, charts, texts and views, see js/README.md
├── data/               hospital base, CPI and regional outlines, see data/README.md
├── img/                DIINF logo
├── lib/                Leaflet and the Atkinson Hyperlegible Next typeface, see lib/README.md
├── assets/             screenshots for this README
├── test/               tests and audit, see test/README.md
├── herramientas/       R script that downloads the official 2021 to 2025 sources, see herramientas/README.md
├── LICENSE.md
└── README.md
```

### Tests

The [`test/`](test/) folder has the Python reference for the cleaning, the comparison of the data layer with that reference, the check of the texts in the three languages, the Playwright interaction tests (offline, on desktop, at 1,024 px and on a 390 px phone) and the audit of the figures. Its README explains how to run them. The [`herramientas/`](herramientas/) folder has `completar_datos_panel.R`, which downloads from DEIS and FONASA the official 2021 to 2025 sources the base is missing and summarizes them by hospital and year.

### Licence

The code is MIT (see [`LICENSE.md`](LICENSE.md)). The hospital base comes from the original repository, the CPI from the World Bank and the base map from CARTO and OpenStreetMap; Leaflet and the typeface keep their own licences, which `LICENSE.md` also summarises.

### How to cite

Original dashboard: Escobar Zamorano, R. J. (2025). *Panel de eficiencia hospitalaria* [software]. Departamento de Ingeniería Informática, Universidad de Santiago de Chile. <https://github.com/rez-dev/panel-eficiencia-hospitalaria>
