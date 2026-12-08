# Panel de eficiencia hospitalaria

[Español](#español) · [English](#english)

## Español

Este panel muestra cuánto produce cada hospital público de Chile con los recursos que tiene, año por año entre 2016 y 2024. Se abre con doble clic en `index.html`, sin servidor ni internet. Está hecho desde cero con datos bajados de las fuentes oficiales (DEIS, FONASA y Presupuesto Abierto); no usa bases intermedias de terceros.

![Vista de un hospital](assets/captura-hospital.png)

### Qué muestra

- **Inicio.** La tabla de los hospitales comparados en el año elegido, con su eficiencia, egresos, urgencias y camas. Se ordena por cualquier columna.
- **Hospital.** Una cifra grande con la eficiencia del año, tres o cuatro frases en palabras simples (cuánto le falta para alcanzar a los más productivos, en qué lugar quedó, cómo cambió en el tiempo) y cuatro cifras del año. Debajo hay un solo gráfico a la vez, con cinco pestañas: eficiencia, egresos, urgencias, camas y gasto. Cada gráfico tiene su tabla.
- **Plegados.** Con qué hospitales se compara, otros datos (ocupación, estada y peso medio GRD), cómo se calcula y las fuentes con sus enlaces.
- Hay un solo buscador, arriba, y la interfaz está en castellano y en inglés.

### Cómo se calcula

La eficiencia sale de un análisis envolvente de datos (DEA) orientado a la producción y con rendimientos variables a escala, calculado por separado para cada año.

| | Variable | Fuente |
| --- | --- | --- |
| Recurso | Camas disponibles (promedio del año) | DEIS, Estadísticas Hospitalarias (REM-20) |
| Recurso | Gasto en personal (subtítulo 21, devengado) | DIPRES, Presupuesto Abierto |
| Recurso | Gasto en bienes y servicios (subtítulo 22, devengado) | DIPRES, Presupuesto Abierto |
| Producción | Egresos hospitalarios | DEIS, Estadísticas Hospitalarias (REM-20) |
| Producción | Atenciones de urgencia (sección 1, total) | DEIS, Atenciones de Urgencia |

Un hospital entra en un año si tiene camas, egresos y gasto identificado ese año. Si nunca aparece en la base de urgencias de DEIS se compara solo por egresos; si aparece algunos años y falta en otro, ese año queda fuera. Entran entre 165 y 188 hospitales por año.

El peso medio GRD (FONASA, 2020 a 2024) se muestra como dato aparte y no entra en la eficiencia.

### Límites

- No considera la complejidad de los pacientes ni la calidad de la atención.
- No incluye consultas de especialidad ni cirugías ambulatorias.
- El gasto es el que Presupuesto Abierto registra en el área del hospital. Lo que el servicio de salud paga de forma centralizada no queda asignado a ningún hospital.
- Presupuesto Abierto identifica a los hospitales por nombre y no por código DEIS. El cruce está en `analisis/cruce_gasto_deis.csv` y se revisó hospital por hospital.
- Antes de 2020 la base de urgencias de DEIS no trae cerca de veinte hospitales comunitarios, que por eso no entran de 2016 a 2019.
- Los hospitales más chicos y los más grandes de cada año tienden a aparecer como referencia, porque casi no hay otros de su tamaño.

### Rehacer los datos

1. Bajar los archivos originales (las direcciones están en la sección «Fuentes y descarga» del panel) y dejarlos en una carpeta de Google Drive llamada `06 Datos en salud`, con las subcarpetas `01 GRD FONASA`, `02 DEIS Estadísticas Hospitalarias`, `03 DEIS Urgencias` y `04 Presupuesto Abierto (gasto)`.
2. Abrir `analisis/cuadernos/02_reducir_datos_panel.ipynb` en Google Colab y ejecutar todo. Lee los crudos sin modificarlos (varias decenas de GB descomprimidos) y deja las tablas por hospital y año en `05 Tablas reducidas`. Tarda unos 25 minutos. El cuaderno `01_reconocer_datos_panel.ipynb` solo lista qué trae cada archivo.
3. Copiar esas tablas a `analisis/tablas_reducidas/` y, desde la carpeta `analisis`, correr:

```
Rscript 01_armar_base.R tablas_reducidas salida .
Rscript 02_eficiencia.R salida ../data/datos.js
```

Los scripts usan R base y el paquete `lpSolve`. Las tablas reducidas con que se hizo esta versión ya vienen en el repositorio, así que el paso 3 se puede repetir sin bajar nada.

### Archivos

| Ruta | Qué es |
| --- | --- |
| `index.html`, `css/`, `js/` | El panel. `js/app.js` dibuja todo y `js/textos.js` trae los textos en los dos idiomas. |
| `data/datos.js` | Los datos que lee el panel, generados por `analisis/02_eficiencia.R`. |
| `data/eficiencia_hospital_anio.csv` | La base hospital-año con la eficiencia, que se descarga desde el panel. |
| `analisis/dea.R` | La función DEA, comprobada con un caso calculado a mano. |
| `analisis/01_armar_base.R`, `analisis/02_eficiencia.R` | Arman la base y calculan la eficiencia. |
| `analisis/cruce_gasto_deis.csv` | Capítulo y área de Presupuesto Abierto de cada hospital y su código DEIS. |
| `analisis/cuadernos/` | Los cuadernos de Colab que reducen los crudos. |
| `analisis/tablas_reducidas/` | Las tablas por hospital y año que salen de los cuadernos, con su registro. |
| `analisis/salida/` | La base armada y la lista de establecimientos sin gasto. |
| `test/prueba_panel.py` | Pruebas con Playwright en escritorio y celular, sin red. |

### Licencia

MIT para el código; ver [LICENSE.md](LICENSE.md). Los datos son públicos y conservan los términos de sus fuentes. El logo es del DIINF USACH.

## English

This dashboard shows how much each Chilean public hospital produces with the resources it has, year by year from 2016 to 2024. It opens with a double click on `index.html`, with no server and no internet. It was built from scratch with data downloaded from the official sources (DEIS, FONASA and Presupuesto Abierto); it uses no third-party intermediate tables.

### What it shows

- **Home.** The table of the hospitals compared in the chosen year, with efficiency, discharges, emergency visits and beds. It sorts by any column.
- **Hospital.** One large figure with the efficiency of the year, three or four sentences in plain words (how far it is from the most productive hospitals, where it ranked, how it changed over time) and four figures of the year. Below there is one chart at a time, with five tabs: efficiency, discharges, emergency visits, beds and spending. Each chart has its table.
- **Collapsed sections.** Which hospitals it is compared with, other data (occupancy, length of stay and mean DRG weight), how it is calculated and the sources with their links.
- There is a single search box, at the top, and the interface is in Spanish and English.

### How it is calculated

Efficiency comes from an output-oriented data envelopment analysis (DEA) with variable returns to scale, computed separately for each year.

| | Variable | Source |
| --- | --- | --- |
| Input | Available beds (yearly average) | DEIS, Hospital Statistics (REM-20) |
| Input | Staff spending (budget subtitle 21, accrued) | DIPRES, Presupuesto Abierto |
| Input | Goods and services spending (budget subtitle 22, accrued) | DIPRES, Presupuesto Abierto |
| Output | Hospital discharges | DEIS, Hospital Statistics (REM-20) |
| Output | Emergency visits (section 1, total) | DEIS, Emergency Visits |

A hospital enters a year if it has beds, discharges and identified spending that year. If it never appears in the DEIS emergency data it is compared on discharges only; if it appears in some years and is missing in another, that year is left out. Between 165 and 188 hospitals enter each year.

The mean DRG weight (FONASA, 2020 to 2024) is shown as a separate figure and is not part of the efficiency.

### Limits

- It does not account for patient complexity or quality of care.
- It leaves out specialist consultations and outpatient surgery.
- Spending is what Presupuesto Abierto records under the hospital's area. What the health service pays centrally is not assigned to any hospital.
- Presupuesto Abierto identifies hospitals by name, not by DEIS code. The mapping is in `analisis/cruce_gasto_deis.csv` and was checked hospital by hospital.
- Before 2020 the DEIS emergency data lack about twenty community hospitals, which therefore do not enter from 2016 to 2019.
- The smallest and the largest hospitals of each year tend to appear as reference, because there are almost no others of their size.

### Rebuild the data

1. Download the original files (the addresses are in the "Sources and download" section of the dashboard) and put them in a Google Drive folder called `06 Datos en salud`, with the subfolders `01 GRD FONASA`, `02 DEIS Estadísticas Hospitalarias`, `03 DEIS Urgencias` and `04 Presupuesto Abierto (gasto)`.
2. Open `analisis/cuadernos/02_reducir_datos_panel.ipynb` in Google Colab and run all. It reads the raw files without changing them (several tens of GB uncompressed) and writes the hospital-year tables to `05 Tablas reducidas`. It takes about 25 minutes. The notebook `01_reconocer_datos_panel.ipynb` only lists what each file contains.
3. Copy those tables to `analisis/tablas_reducidas/` and, from the `analisis` folder, run:

```
Rscript 01_armar_base.R tablas_reducidas salida .
Rscript 02_eficiencia.R salida ../data/datos.js
```

The scripts use base R and the `lpSolve` package. The reduced tables behind this version are already in the repository, so step 3 can be repeated without downloading anything.

### Files

| Path | What it is |
| --- | --- |
| `index.html`, `css/`, `js/` | The dashboard. `js/app.js` draws everything and `js/textos.js` holds the texts in both languages. |
| `data/datos.js` | The data the dashboard reads, generated by `analisis/02_eficiencia.R`. |
| `data/eficiencia_hospital_anio.csv` | The hospital-year table with the efficiency, downloadable from the dashboard. |
| `analisis/dea.R` | The DEA function, checked against a case worked out by hand. |
| `analisis/01_armar_base.R`, `analisis/02_eficiencia.R` | They build the table and compute the efficiency. |
| `analisis/cruce_gasto_deis.csv` | Presupuesto Abierto chapter and area of each hospital and its DEIS code. |
| `analisis/cuadernos/` | The Colab notebooks that reduce the raw files. |
| `analisis/tablas_reducidas/` | The hospital-year tables the notebooks produce, with their log. |
| `analisis/salida/` | The assembled table and the list of facilities without spending. |
| `test/prueba_panel.py` | Playwright tests on desktop and mobile, with no network. |

### Licence

MIT for the code; see [LICENSE.md](LICENSE.md). The data are public and keep the terms of their sources. The logo belongs to DIINF USACH.
