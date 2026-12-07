# OncoGRDCL_code

**Español** | [English](#english)

## Español

Código en R que busca perfiles de pacientes oncológicos en los egresos hospitalarios GRD públicos de Fonasa (2019-2024). Con información disponible al ingreso, el pipeline predice tres desenlaces (mortalidad intrahospitalaria, nivel de severidad IR-GRD y tercil de consumo de recursos según el peso GRD) y explica los modelos con valores SHAP.

El código reentrena el trabajo de titulación de Branco García ([BrancoGarciaS/Branco-Garcia-Tesis-](https://github.com/BrancoGarciaS/Branco-Garcia-Tesis-)) con tres cambios de diseño respecto de los notebooks originales:

1. La cohorte incluye solo egresos con diagnóstico principal C00 a C97, como dice la propuesta del trabajo. El código original entrenaba con episodios oncológicos y con controles sin cáncer en la misma proporción.
2. Los predictores son solo datos conocidos al ingreso. El código original usaba la estadía, el número de procedimientos, el tipo de procedimiento y las comorbilidades, que se registran al alta y alimentan al agrupador IR-GRD.
3. La validación es temporal, con entrenamiento entre 2019 y 2023 y prueba en 2024, como dice la propuesta. El código original separaba los datos al azar.

---

### Contenido

```
OncoGRDCL_code/
├── LICENSE
├── README.md
├── grd_oncologia.R          pipeline completo: cohorte, modelos, prueba en 2024 y SHAP
└── Resultados_R/
    ├── tablas/              tablas de la corrida descrita en Resultados
    └── modelos/             puntos de control de la validación cruzada ya terminada
```

`grd_oncologia.R` está dividido en cinco secciones, cada una con su banda de comentario:

1. **Preparación de la cohorte.** Lee los seis archivos, filtra el diagnóstico principal, construye los desenlaces y recodifica los predictores con las tablas de Branco. Los valores desconocidos quedan como categoría `UNKNOWN`; solo se excluyen episodios sin desenlace válido o con edad imposible, y cada exclusión queda contada en `01_flujo_cohorte.csv`.
2. **Predictores y variables proxy.** Arma un one-hot completo, sin categoría de referencia, para que ningún nivel quede fuera del SHAP por estrato. Descarta un predictor si su V de Cramér o su Spearman con el desenlace supera 0,8, o si su AUC univariado supera 0,90 (criterios de la propuesta).
3. **Validación cruzada.** Usa cinco pliegues agrupados por paciente y el espacio de búsqueda de la Tabla 7 de la propuesta para regresión logística (glmnet), Random Forest (ranger) y XGBoost. Dentro de cada modelo elige la configuración con mayor F1 medio, descartando las que tienen una desviación estándar sobre 0,10. Entre modelos, si la diferencia de F1 es menor a 0,03, decide el menor Brier, luego el mayor AUPRC y luego el mayor AUC.
4. **Modelos finales y prueba en 2024.** Reajusta cada modelo con todo el entrenamiento, lo evalúa en 2024 con intervalos bootstrap de 500 remuestreos y revisa los criterios de éxito de la propuesta.
5. **Explicabilidad.** Calcula la importancia global SHAP, los perfiles por nivel de cada variable, las cinco interacciones más fuertes, 50 casos locales, la estabilidad en 20 réplicas bootstrap, submodelos por estrato cuando una variable concentra más del 30 % de la importancia, y una sensibilidad que entrena sin 2020 y 2021.

El código se aparta de la propuesta en tres puntos, y cada uno está justificado en los comentarios del script:

- El desbalance de la mortalidad se maneja con el umbral de decisión que maximiza F1 en las predicciones fuera de pliegue, en vez de pesos de clase o SMOTE, porque los pesos y el sobremuestreo deforman las probabilidades y el Brier.
- En XGBoost el número de árboles se fija con parada temprana (máximo 2000, paciencia 50) sobre un 10 % de los pacientes del pliegue de entrenamiento.
- SHAP se calcula siempre sobre XGBoost, con TreeSHAP exacto. Con un Random Forest de 500 árboles sin límite de profundidad, TreeSHAP no es viable: en una prueba, las interacciones de 40 episodios en un bosque de 100 árboles de profundidad 10 tardaron más de 20 minutos. Para la regresión logística, el script guarda sus odds ratios en `06_odds_ratios_LR.csv`, con las categorías de referencia de `06_referencias_LR.csv`.

---

### Requisitos

R 4.2 o superior y cinco paquetes de CRAN:

```r
install.packages(c("data.table", "glmnet", "ranger", "xgboost", "ggplot2"))
```

El script usa `iconv` y `awk` del sistema para convertir la codificación de cada año y descartar filas mal formadas, así que está pensado para Linux o macOS. El código se probó con R 4.4 y xgboost 3.4.2 en Linux.

---

### Datos

Los seis archivos `GRD_PUBLICO_2019.txt` a `GRD_PUBLICO_2024.txt` (el de 2022 se llama `GRD_PUBLICO_EXTERNO_2022.txt`) se descargan del portal de datos abiertos de Fonasa, igual que en [Zodiaco_grd_Code](../Zodiaco_grd_Code/README.md) y [StrokeGRDCL](../StrokeGRDCL/data/README.md), y se dejan en una carpeta `datos_grd/` junto al script. El script busca en esa carpeta un archivo cuyo nombre contenga `GRD` y el año.

Cada año viene con una codificación distinta (UTF-8, UTF-8 con BOM, UTF-16 en 2022 y 2023, Latin-1 en 2024) y el script la detecta por los primeros bytes. Además, 2022 trae una fila con un campo de más, que el script descarta y cuenta, y 2023 trae las fechas como dd-mm-aaaa.

Los datos no se suben al repositorio: el `.gitignore` de la raíz deja fuera `datos_grd/` y los archivos grandes que el script escribe en `Resultados_R/modelos/`.

---

### Ejecución

Desde la carpeta del proyecto:

```bash
Rscript grd_oncologia.R datos_grd Resultados_R
```

El tercer argumento opcional corre una sola etapa: `preparacion` (sección 1), `modelos` (secciones 2 a 4), `shap` (sección 5) o `todo` (por defecto). Cada validación cruzada guarda un punto de control en `Resultados_R/modelos/`, y el Random Forest guarda uno por combinación de hiperparámetros. Si la corrida se corta, al relanzarla el script sigue desde el último punto guardado. Como el repositorio ya trae los puntos de control de mortalidad, una corrida nueva parte por severidad.

Con 2 núcleos, la validación cruzada de mortalidad tardó cerca de 90 minutos, casi todos del Random Forest. Para hacer una prueba rápida de punta a punta, `GRD_PRUEBA=1 Rscript grd_oncologia.R datos_grd salida_prueba` usa una submuestra de 4.000 episodios de entrenamiento y 1.500 de prueba.

---

### Resultados

Esta sección muestra la corrida del 6 y 7 de diciembre de 2026, con los archivos GRD descargados por Manuel Villalobos Cid. Cada cifra sale de un archivo de `Resultados_R/tablas/`, que se indica en cada tabla.

**Estado de la corrida.** La preparación de la cohorte y los modelos de mortalidad están completos. La validación cruzada de severidad y de consumo, y toda la sección 5 (SHAP, bootstrap, estratos y sensibilidad), corrieron solo en la submuestra de prueba. Faltan en la corrida completa, y por eso no hay figuras ni tablas 07 a 13 en esta carpeta.

#### Cohorte

Tabla de `01_flujo_cohorte.csv`:

| Año | Codificación | Filas | Filas mal formadas | Diagnóstico principal C00-C97 | Excluidos | Cohorte final |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 2019 | UTF-8 | 1.151.475 | 0 | 46.241 | 1 | 46.240 |
| 2020 | UTF-8 | 781.912 | 0 | 35.294 | 1 | 35.293 |
| 2021 | UTF-8 | 816.909 | 0 | 38.836 | 1 | 38.835 |
| 2022 | UTF-16 | 932.840 | 1 | 44.827 | 1 | 44.826 |
| 2023 | UTF-16 | 1.039.587 | 0 | 51.784 | 0 | 51.784 |
| 2024 | LATIN1 | 1.085.813 | 0 | 55.111 | 3 | 55.108 |
| Total |  | 5.808.536 | 1 | 272.093 | 7 | 272.086 |

La cohorte final tiene 216.978 episodios de entrenamiento y 55.108 de prueba. La edad media es de 59,1 años en entrenamiento y de 60,1 en 2024 (`02_resumen_conjuntos.csv`). Los terciles de consumo se cortan en un peso GRD de 0,8905 y 1,2665, calculados solo con entrenamiento (`01_cortes_terciles_peso.csv`). De los 43.343 pacientes de 2024, 6.565 ya aparecen en 2022 o 2023 (`01_solapamiento_pacientes_2024.csv`); el identificador cambió de formato en 2022, así que la comparación con 2019 a 2021 no es posible.

Distribución de los desenlaces por año (`02_desenlaces_por_anio.csv`):

| Desenlace | Clase | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mortalidad | 0 | 94,0 % | 94,3 % | 94,8 % | 94,9 % | 94,7 % | 94,5 % |
| Mortalidad | 1 | 6,0 % | 5,7 % | 5,2 % | 5,1 % | 5,3 % | 5,5 % |
| Severidad | 0 | 12,4 % | 7,9 % | 11,7 % | 14,1 % | 15,9 % | 16,0 % |
| Severidad | 1 | 38,0 % | 37,2 % | 35,4 % | 32,7 % | 29,2 % | 28,6 % |
| Severidad | 2 | 30,6 % | 32,5 % | 31,5 % | 30,8 % | 32,0 % | 31,2 % |
| Severidad | 3 | 19,1 % | 22,4 % | 21,4 % | 22,4 % | 22,9 % | 24,2 % |
| Consumo | 0 | 37,4 % | 31,6 % | 31,9 % | 33,1 % | 33,5 % | 33,6 % |
| Consumo | 1 | 32,9 % | 34,2 % | 34,0 % | 33,3 % | 32,5 % | 30,9 % |
| Consumo | 2 | 29,8 % | 34,2 % | 34,0 % | 33,6 % | 34,1 % | 35,5 % |

#### Variables proxy

Ninguno de los 11 predictores cumple los criterios de proxy en ningún desenlace (0 descartes, `03_chequeo_proxies.csv`). El AUC univariado más alto es 0,792 para mortalidad (`ADMISSION_TYPE`), 0,651 para severidad (`CANCER_GROUP`) y 0,706 para consumo (`CANCER_GROUP`).

#### Mortalidad: validación cruzada

Mejor configuración de cada modelo en los cinco pliegues (`04_cv_MORTALIDAD.csv`):

| Modelo | Mejor configuración | F1 medio (DE) | AUC | AUPRC | Brier | Minutos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Regresión logística | `penalty=l1;C=0.1` | 0,316 (0,007) | 0,858 | 0,230 | 0,0456 | 1,8 |
| Random Forest | `num.trees=500;max.depth=20;min.node.size=10` | 0,321 (0,009) | 0,862 | 0,234 | 0,0455 | 83,6 |
| XGBoost | `learning_rate=0.01;max_depth=6` | 0,322 (0,008) | 0,863 | 0,235 | 0,0454 | 4,4 |

#### Mortalidad: prueba en 2024

Modelos reajustados con todo el entrenamiento (`05_prueba_2024_MORTALIDAD.csv`). El asterisco marca el modelo elegido por la regla de selección de la validación cruzada. La tasa de mortalidad en 2024 es de 5,51 %, y el lift es el AUPRC dividido por esa tasa.

| Modelo | Umbral | F1 (IC 95 %) | AUC (IC 95 %) | AUPRC (IC 95 %) | Lift | Brier |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Regresión logística | 0,146 | 0,317 (0,305 a 0,329) | 0,858 (0,853 a 0,864) | 0,230 (0,218 a 0,243) | 4,18 | 0,0460 |
| Random Forest | 0,166 | 0,318 (0,306 a 0,329) | 0,863 (0,858 a 0,869) | 0,233 (0,221 a 0,246) | 4,23 | 0,0458 |
| XGBoost * | 0,167 | 0,322 (0,310 a 0,334) | 0,866 (0,861 a 0,871) | 0,236 (0,224 a 0,248) | 4,28 | 0,0457 |

Frente a los criterios de éxito de la propuesta, el modelo elegido cumple el AUC sobre 0,75 (sí), el lift sobre 3 (sí) y el Brier bajo 0,20 (sí), pero no el F1 sobre 0,60 (no). El F1 de 0,42 del código original incluía la estadía entre los predictores. Los tres modelos quedan muy cerca: con datos de ingreso, los modelos no lineales mejoran poco a la regresión logística.

---

### Licencia

MIT, como indica [`LICENSE`](LICENSE). Los archivos GRD son de Fonasa y conservan sus propios términos.

---

<a id="english"></a>

## English

R code that looks for profiles of cancer patients in the public FONASA DRG (GRD) hospital discharge records (2019-2024). Using information available at admission, the pipeline predicts three outcomes (in-hospital mortality, IR-GRD severity level and resource-use tercile from the DRG weight) and explains the models with SHAP values.

The code retrains the undergraduate thesis of Branco García ([BrancoGarciaS/Branco-Garcia-Tesis-](https://github.com/BrancoGarciaS/Branco-Garcia-Tesis-)) with three design changes with respect to the original notebooks:

1. The cohort includes only discharges with a main diagnosis between C00 and C97, as the thesis proposal states. The original code trained on cancer episodes together with an equal number of non-cancer controls.
2. Predictors are only data known at admission. The original code used length of stay, number of procedures, procedure type and comorbidities, which are recorded at discharge and feed the IR-GRD grouper.
3. Validation is temporal, with training from 2019 to 2023 and testing on 2024, as the proposal states. The original code split the data at random.

---

### Contents

```
OncoGRDCL_code/
├── LICENSE
├── README.md
├── grd_oncologia.R          full pipeline: cohort, models, 2024 test and SHAP
└── Resultados_R/
    ├── tablas/              tables of the run described in Results
    └── modelos/             checkpoints of the cross-validation already finished
```

`grd_oncologia.R` has five sections, each with its own comment band:

1. **Cohort preparation.** Reads the six files, filters the main diagnosis, builds the outcomes and recodes the predictors with Branco's tables. Unknown values are kept as an `UNKNOWN` category; only episodes without a valid outcome or with an impossible age are excluded, and each exclusion is counted in `01_flujo_cohorte.csv`.
2. **Predictors and proxy variables.** Builds a full one-hot encoding, without a reference category, so that no level is left out of the stratified SHAP analysis. A predictor is dropped if its Cramér's V or Spearman correlation with the outcome is above 0.8, or if its univariate AUC is above 0.90 (proposal criteria).
3. **Cross-validation.** Uses five folds grouped by patient and the search space of Table 7 of the proposal for logistic regression (glmnet), random forest (ranger) and XGBoost. Within each model it keeps the configuration with the highest mean F1, discarding those with a standard deviation above 0.10. Between models, if the F1 difference is below 0.03, the lowest Brier score decides, then the highest AUPRC and then the highest AUC.
4. **Final models and 2024 test.** Refits each model on the full training set, evaluates it on 2024 with bootstrap intervals from 500 resamples and checks the success criteria of the proposal.
5. **Explainability.** Computes the global SHAP importance, the profile of each variable by level, the five strongest interactions, 50 local cases, stability over 20 bootstrap replicates, stratified submodels when one variable holds more than 30% of the importance, and a sensitivity analysis that trains without 2020 and 2021.

The code departs from the proposal in three points, each justified in the script comments:

- The mortality class imbalance is handled with the decision threshold that maximises F1 on the out-of-fold predictions, instead of class weights or SMOTE, because weighting and oversampling distort the probabilities and the Brier score.
- In XGBoost the number of trees is set by early stopping (at most 2000, patience 50) on 10% of the patients of the training fold.
- SHAP is always computed on XGBoost, with exact TreeSHAP. For a random forest of 500 trees without a depth limit, TreeSHAP is not feasible: in a test, the interactions of 40 episodes on a forest of 100 trees of depth 10 took more than 20 minutes. For logistic regression, the script saves the odds ratios in `06_odds_ratios_LR.csv`, with the reference categories listed in `06_referencias_LR.csv`.

---

### Requirements

R 4.2 or later and five CRAN packages:

```r
install.packages(c("data.table", "glmnet", "ranger", "xgboost", "ggplot2"))
```

The script calls the system tools `iconv` and `awk` to convert the encoding of each year and to drop malformed rows, so it targets Linux or macOS. The code was tested with R 4.4 and xgboost 3.4.2 on Linux.

---

### Data

The six files `GRD_PUBLICO_2019.txt` to `GRD_PUBLICO_2024.txt` (the 2022 file is named `GRD_PUBLICO_EXTERNO_2022.txt`) are downloaded from the FONASA open data portal, as in [Zodiaco_grd_Code](../Zodiaco_grd_Code/README.md) and [StrokeGRDCL](../StrokeGRDCL/data/README.md), and placed in a `datos_grd/` folder next to the script. The script looks in that folder for a file whose name contains `GRD` and the year.

Each year comes with a different encoding (UTF-8, UTF-8 with BOM, UTF-16 in 2022 and 2023, Latin-1 in 2024), which the script detects from the first bytes. The 2022 file also has one row with an extra field, which the script drops and counts, and the 2023 file stores dates as dd-mm-yyyy.

The data are not stored in the repository: the root `.gitignore` excludes `datos_grd/` and the large files that the script writes to `Resultados_R/modelos/`.

---

### Running

From the project folder:

```bash
Rscript grd_oncologia.R datos_grd Resultados_R
```

The optional third argument runs a single stage: `preparacion` (section 1), `modelos` (sections 2 to 4), `shap` (section 5) or `todo` (default). Each cross-validation saves a checkpoint in `Resultados_R/modelos/`, and the random forest saves one per hyperparameter combination. If a run stops, running it again continues from the last saved checkpoint. Since the repository already includes the mortality checkpoints, a new run starts with severity.

With 2 cores, the mortality cross-validation took about 90 minutes, almost all of it in the random forest. For a quick end-to-end test, `GRD_PRUEBA=1 Rscript grd_oncologia.R datos_grd salida_prueba` uses a subsample of 4,000 training and 1,500 test episodes.

---

### Results

This section reports the run of 6 and 7 December 2026, with the DRG files downloaded by Manuel Villalobos Cid. Every figure comes from a file in `Resultados_R/tablas/`, named in each table.

**Run status.** Cohort preparation and the mortality models are complete. The severity and resource-use cross-validation, and all of section 5 (SHAP, bootstrap, strata and sensitivity), ran only on the test subsample. They are still missing from the full run, so this folder has no figures and no tables 07 to 13.

#### Cohort

Table from `01_flujo_cohorte.csv`:

| Year | Encoding | Rows | Malformed rows | Main diagnosis C00-C97 | Excluded | Final cohort |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 2019 | UTF-8 | 1,151,475 | 0 | 46,241 | 1 | 46,240 |
| 2020 | UTF-8 | 781,912 | 0 | 35,294 | 1 | 35,293 |
| 2021 | UTF-8 | 816,909 | 0 | 38,836 | 1 | 38,835 |
| 2022 | UTF-16 | 932,840 | 1 | 44,827 | 1 | 44,826 |
| 2023 | UTF-16 | 1,039,587 | 0 | 51,784 | 0 | 51,784 |
| 2024 | LATIN1 | 1,085,813 | 0 | 55,111 | 3 | 55,108 |
| Total |  | 5,808,536 | 1 | 272,093 | 7 | 272,086 |

The final cohort has 216,978 training and 55,108 test episodes. Mean age is 59.1 years in training and 60.1 in 2024 (`02_resumen_conjuntos.csv`). The resource-use terciles are cut at DRG weights of 0.8905 and 1.2665, computed on training data only (`01_cortes_terciles_peso.csv`). Of the 43,343 patients in 2024, 6,565 already appear in 2022 or 2023 (`01_solapamiento_pacientes_2024.csv`); the identifier changed format in 2022, so the comparison with 2019 to 2021 is not possible.

Outcome distribution by year (`02_desenlaces_por_anio.csv`):

| Outcome | Class | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mortality | 0 | 94.0 % | 94.3 % | 94.8 % | 94.9 % | 94.7 % | 94.5 % |
| Mortality | 1 | 6.0 % | 5.7 % | 5.2 % | 5.1 % | 5.3 % | 5.5 % |
| Severity | 0 | 12.4 % | 7.9 % | 11.7 % | 14.1 % | 15.9 % | 16.0 % |
| Severity | 1 | 38.0 % | 37.2 % | 35.4 % | 32.7 % | 29.2 % | 28.6 % |
| Severity | 2 | 30.6 % | 32.5 % | 31.5 % | 30.8 % | 32.0 % | 31.2 % |
| Severity | 3 | 19.1 % | 22.4 % | 21.4 % | 22.4 % | 22.9 % | 24.2 % |
| Resource use | 0 | 37.4 % | 31.6 % | 31.9 % | 33.1 % | 33.5 % | 33.6 % |
| Resource use | 1 | 32.9 % | 34.2 % | 34.0 % | 33.3 % | 32.5 % | 30.9 % |
| Resource use | 2 | 29.8 % | 34.2 % | 34.0 % | 33.6 % | 34.1 % | 35.5 % |

#### Proxy variables

None of the 11 predictors meets the proxy criteria for any outcome (0 predictors dropped, `03_chequeo_proxies.csv`). The highest univariate AUC is 0.792 for mortality (`ADMISSION_TYPE`), 0.651 for severity (`CANCER_GROUP`) and 0.706 for resource use (`CANCER_GROUP`).

#### Mortality: cross-validation

Best configuration of each model over the five folds (`04_cv_MORTALIDAD.csv`):

| Model | Best configuration | Mean F1 (SD) | AUC | AUPRC | Brier | Minutes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Logistic regression | `penalty=l1;C=0.1` | 0.316 (0.007) | 0.858 | 0.230 | 0.0456 | 1.8 |
| Random forest | `num.trees=500;max.depth=20;min.node.size=10` | 0.321 (0.009) | 0.862 | 0.234 | 0.0455 | 83.6 |
| XGBoost | `learning_rate=0.01;max_depth=6` | 0.322 (0.008) | 0.863 | 0.235 | 0.0454 | 4.4 |

#### Mortality: 2024 test

Models refitted on the full training set (`05_prueba_2024_MORTALIDAD.csv`). The asterisk marks the model chosen by the cross-validation selection rule. The 2024 mortality rate is 5.51%, and the lift is the AUPRC divided by that rate.

| Model | Threshold | F1 (95% CI) | AUC (95% CI) | AUPRC (95% CI) | Lift | Brier |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Logistic regression | 0.146 | 0.317 (0.305 to 0.329) | 0.858 (0.853 to 0.864) | 0.230 (0.218 to 0.243) | 4.18 | 0.0460 |
| Random forest | 0.166 | 0.318 (0.306 to 0.329) | 0.863 (0.858 to 0.869) | 0.233 (0.221 to 0.246) | 4.23 | 0.0458 |
| XGBoost * | 0.167 | 0.322 (0.310 to 0.334) | 0.866 (0.861 to 0.871) | 0.236 (0.224 to 0.248) | 4.28 | 0.0457 |

Against the success criteria of the proposal, the chosen model meets an AUC above 0.75 (yes), a lift above 3 (yes) and a Brier score below 0.20 (yes), but not an F1 above 0.60 (no). The F1 of 0.42 of the original code included length of stay among the predictors. The three models are very close: with admission data, the non-linear models add little to logistic regression.

---

### License

MIT, as stated in [`LICENSE`](LICENSE). The DRG files belong to FONASA and keep their own terms.
