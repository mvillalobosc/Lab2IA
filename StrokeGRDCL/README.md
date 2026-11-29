# StrokeGRDCL

[Español](#español) · [English](#english)

## Español

Este proyecto contiene el pipeline reproducible del estudio *Machine learning
characterisation of stroke in Chile using Diagnosis-Related Group records,
2019-2024*.

El flujo toma los archivos anuales de egresos hospitalarios que publica el Fondo
Nacional de Salud (FONASA), identifica los episodios de accidente
cerebrovascular (ACV) por código CIE-10, tamiza cerca de diez mil diagnósticos y
procedimientos candidatos y caracteriza nueve escenarios analíticos con un
consenso de tres modelos de selección de variables sobre 500 remuestreos
balanceados. Los modelos se usan solo para seleccionar variables, nunca para
predicción clínica individual.

El pipeline solo usa campos que cualquier sistema de egresos GRD o case-mix ya
contiene: diagnósticos y procedimientos codificados, datos demográficos básicos,
días de estada y un identificador de residencia, de modo que se puede llevar a
datos administrativos comparables de otros países.

El código, `config.yml` y `CITATION.cff` llaman al proyecto `stroke-drg-chile`;
en este repositorio vive en la carpeta `StrokeGRDCL/`.

---

### Contenido

```
StrokeGRDCL/                       stroke-drg-chile en config.yml y CITATION.cff
├── README.md
├── LICENSE                        licencia MIT del código
├── CITATION.cff                   metadatos de cita
├── config.yml                     todas las rutas, umbrales y parámetros
├── run_all.R                      ordena los trece pasos en R
├── R/                             ver R/README.md
│   ├── utils.R                    configuración, registro, DuckDB, métricas
│   ├── lib_learners.R             los tres modelos detrás de una sola interfaz
│   ├── lib_resampling.R           remuestreos balanceados del subconjunto de desarrollo
│   ├── lib_final_model.R          consenso, Lasso final y su evaluación en el subconjunto reservado
│   ├── 01_ingest_grd.R            texto crudo a parquet, por año
│   ├── 02_clean_and_derive.R      limpieza, deduplicación, variables derivadas
│   ├── 03_define_outcomes.R       definición de caso y tabla larga de códigos
│   ├── 04_municipal_indicators.R  vínculo territorial (opcional)
│   ├── 05_split_and_screen.R      partición 70/30, tamizaje chi-cuadrado
│   ├── 06_build_model_matrix.R    columnas indicadoras y dummies de comuna
│   ├── 07_select_features.R       remuestreo y selección multimodelo
│   ├── 08_consensus.R             índice de consenso, Lasso final, valores SHAP
│   ├── 09_tables_and_figures.R    tablas del manuscrito y todas las figuras
│   ├── 10_validate_reserved.R     evaluación de los modelos finales en el subconjunto reservado
│   ├── 11_reserved_other_models.R Random Forest y KNN con las variables de consenso en el subconjunto reservado
│   ├── 12_sensitivity_selection.R consenso con límites de 20 y 40 variables
│   ├── 13_sensitivity_final_models.R modelos finales y evaluación con esos límites
│   ├── lib_hypervolume.R          indicador de hipervolumen
│   └── lib_shap.R                 valores SHAP exactos y sus figuras
├── data/                          sin datos versionados, ver data/README.md
│   ├── README.md
│   └── external/
│       ├── README.md
│       └── feature_labels.example.csv
└── tests/
    ├── make_synthetic_grd.R       archivos GRD sintéticos con los formatos publicados
    └── config_synthetic.yml       configuración reducida para la prueba de punta a punta
```

La carpeta [`R/`](R/README.md) tiene la descripción de cada script, y
[`data/`](data/README.md) explica qué datos hay que descargar o preparar.

---

### Inicio rápido

**Requisitos.** R 4.1 o superior y once paquetes de CRAN; no hace falta otro
lenguaje:

```r
install.packages(c("DBI", "duckdb", "arrow", "data.table", "lubridate", "yaml",
                   "glmnet", "ranger", "caret", "ggplot2", "readr"))
```

`readr` solo se usa si algún año viene en UTF-16. El resto es R base o uno de
los otros diez paquetes. Ningún script instala paquetes: si falta alguno, el
paso se detiene y muestra la llamada a `install.packages()` lista para copiar.

**Datos.** Cree a mano la carpeta `data/raw/grd/` (el código crea las demás
carpetas de trabajo, pero no esa) y descargue ahí los seis archivos anuales. Los
detalles están en [`data/README.md`](data/README.md).

**Ejecución.** Siempre desde la carpeta del proyecto, porque `load_config()`
busca `config.yml` en el directorio de trabajo (o en la ruta que indique la
variable de entorno `STROKE_DRG_CONFIG`).

```bash
Rscript run_all.R --list          # muestra los pasos
Rscript run_all.R                 # el pipeline completo, pasos 1 a 13
```

o paso a paso, que es lo recomendable la primera vez:

```bash
Rscript run_all.R --to 6          # de la ingesta a la matriz de modelos
Rscript R/07_select_features.R    # selección, el paso largo
Rscript R/08_consensus.R          # consenso, Lasso final, valores SHAP
Rscript R/09_tables_and_figures.R # hipervolumen, tablas, todas las figuras
Rscript R/10_validate_reserved.R  # sensibilidad, especificidad y AUC en el 30 % reservado
Rscript R/11_reserved_other_models.R     # Random Forest y KNN en el 30 % reservado
Rscript R/12_sensitivity_selection.R     # consenso con límites de 20 y 40 variables
Rscript R/13_sensitivity_final_models.R  # modelos finales con esos límites
```

`run_all.R` también acepta `--from N`, `--to N` y `--only N`. Se detiene en el
primer paso que falla, salvo en el paso 4, que es opcional. El repositorio trae
`data/external/municipal_indicators.csv`, así que el paso 4 corre tal cual; si
se borra ese archivo, el paso 4 falla, `run_all.R` sigue con el paso 5 y el paso
9 omite la Tabla 2, los perfiles comunales y la correlación de la codificación
no especificada con un aviso en su registro.

Los pasos 7, 8, 11, 12 y 13 aceptan el nombre de un escenario, así que una
corrida larga se puede repartir entre sesiones o máquinas:

```bash
Rscript R/07_select_features.R D1_ACV_GENERAL
Rscript R/07_select_features.R D1_HEM_VS_ISQ
```

Cada paso deja un registro con hora en `results/logs/<paso>.log` y una copia del
entorno que lo produjo en `results/run_metadata_<paso>.txt`. Los pasos 1, 2, 3 y
5 anotan en `results/tables/record_flow.csv` cuántos registros quedan después de
cada regla; si se repite un paso, sus filas reemplazan a las anteriores, así que
el flujo de registros que el paso 9 escribe en `record_flow.tex` no se duplica.

**Tiempos aproximados:** 40 a 90 minutos para el paso 1 (unos 4 GB de texto), 20
a 40 minutos para los pasos 2 a 6 y 3 a 6 horas para el paso 7 en una máquina de
cuatro núcleos. En la corrida que informa el manuscrito, en una máquina de dos
núcleos y 8 GB, el paso 8 tomó cerca de 50 minutos, el paso 11 cerca de 35, el
paso 12 cerca de 40 y el paso 13 cerca de 100; los pasos 9 y 10 toman minutos.
Cada ajuste del Lasso final sobre un millón de registros ocupa cerca de 5 GB de
memoria, así que los pasos 8 y 13 ajustan un modelo a la vez.

El `.gitignore` de la raíz del repositorio deja fuera de git `data/raw/`,
`data/interim/`, `data/processed/` y, dentro de `results/`, los valores SHAP por
registro (`results/final_model/*_shap_values.csv` y `*_shap_features.csv`), que
el paso 8 vuelve a generar. El resto de `results/` está versionado y corresponde
a la corrida que informa el manuscrito.

---

### El pipeline

| Paso | Qué hace | Salida principal |
|---|---|---|
| 1 | lee cada año detectando su codificación, repara las líneas con un campo de más, interpreta cada fecha según su formato y conserva los códigos como texto | `data/interim/grd_<año>.parquet` |
| 2 | elimina filas vacías y fechas inconsistentes, deduplica y deriva edad, días de estada y sexo binario | `data/interim/grd_clean.parquet` |
| 3 | aplica la definición de caso CIE-10 y despivota todas las columnas de códigos en una tabla larga | `data/processed/discharges.parquet`, `data/interim/code_long.parquet` |
| 4 | vincula los indicadores comunales por nombre normalizado más distancia de Levenshtein | `data/processed/municipal_indicators.parquet` |
| 5 | hace la partición 70/30 estratificada y después el tamizaje chi-cuadrado dentro del subconjunto de desarrollo | `results/tables/selected_features.csv` |
| 6 | arma las columnas indicadoras, las dummies de comuna y la matriz de análisis | `data/processed/model_matrix.parquet` |
| 7 | toma 500 remuestreos balanceados, ajusta tres modelos en cada uno y guarda métricas y frecuencias de selección | `results/selection/*.csv` |
| 8 | calcula el índice de consenso, ajusta el Lasso final ponderado por clase y obtiene valores SHAP exactos | `results/tables/consensus_*.csv`, `results/final_model/*.csv`, incluido `<escenario>_shap_features.csv`, que el paso 9 necesita |
| 9 | calcula el hipervolumen y arma la Tabla 1, la Tabla S1, la Tabla 2 y todas las figuras | `results/tables/*.csv` y `.tex`, `results/figures/*` |
| 10 | aplica el Lasso final de cada escenario al subconjunto reservado y calcula sensibilidad, especificidad, precisión balanceada y AUC | `results/tables/reserved_validation.csv` |
| 11 | ajusta Random Forest y KNN con las variables de consenso en una muestra balanceada del subconjunto de desarrollo y los evalúa en el subconjunto reservado | `results/tables/reserved_validation_models.csv` |
| 12 | vuelve a sacar los remuestreos del paso 7, corta los ordenamientos de Random Forest y KNN en cada límite alternativo (20 y 40) y rearma el consenso | `results/sensitivity/frequency_*.csv`, `results/sensitivity/consensus_*.csv`, `results/tables/sensitivity_consensus.csv` |
| 13 | ajusta el Lasso final con el conjunto de consenso de cada límite alternativo y lo evalúa en el subconjunto reservado | `results/sensitivity/*_coefficients.csv`, `results/tables/sensitivity_reserved.csv` |

Todos los archivos intermedios son parquet y toda operación pesada corre dentro
de DuckDB, así que R nunca carga en memoria la tabla de 5,8 millones de filas.

#### Qué salida alimenta cada parte del manuscrito

| Elemento del manuscrito | Lo produce |
|---|---|
| Flujo de registros (5 808 536 a 5 804 706) | `results/tables/record_flow.csv`, que el paso 9 pasa a `record_flow.tex` |
| Tabla 1, precisión, sensibilidad y F1 de los tres modelos | paso 9, `tableS1_all_models.csv` |
| Tabla 2, modelos finales en el subconjunto reservado | paso 10, `reserved_validation.csv` |
| Tabla 3, episodios e indicadores de tres comunas | paso 9, `episodes_by_municipality.csv` y `table2_municipal_indicators.csv` |
| Tabla 4 (apéndice), los 23 indicadores comunales | paso 9, `table2_municipal_indicators.csv` |
| Tabla 5 (apéndice), Random Forest y KNN en el subconjunto reservado | paso 11, `reserved_validation_models.csv` |
| Tabla 6 (apéndice), límites de 20 y 40 variables | pasos 12 y 13, `sensitivity_consensus.csv` y `sensitivity_reserved.csv` |
| Figura 1, flujo de trabajo | paso 9, `figure1_workflow.pdf` |
| Codificación no especificada por comuna y su correlación con los indicadores | paso 9, `unspecified_share_by_municipality.csv` y `unspecified_share_vs_indicators.csv` |
| Figura 2 y Figuras 4 a 11 (apéndice), SHAP | el paso 8 calcula y el paso 9 dibuja un `figure_shap_<escenario>.pdf` por escenario; la Figura 2 es `D1_ACV_GENERAL` y las Figuras 4 a 11 siguen el orden en que el texto cita los demás escenarios |
| Figura 3, episodios y tasa cruda por 100.000 habitantes por comuna | paso 9, `figure3_episodes_by_municipality.pdf` y `stroke_rate_by_municipality.csv` (población del Censo 2024 en `data/external/municipal_population.csv`) |

El paso 9 también escribe `hypervolume.csv`, `table1_model_comparison.csv`, con
el modelo de mayor hipervolumen de cada escenario, y las figuras `figureS1` a
`figureS3` de subtipo por comuna, que el manuscrito no usa.

---

### Configuración

Ningún script tiene rutas ni valores fijos en el código. Los interruptores que
cambian resultados, y no solo la plomería, son:

```yaml
case_definition:
  mode: "manuscript"                          # o "extended"
  exclude_outcome_codes_from_predictors: true
model_matrix:
  provenance_aware_indicators: false
  min_comuna_records: 0
resampling:
  n_replicates: 500
  n_per_class: 100
models:
  lasso:
    selection_rule: "nonzero"
  random_forest:
    selection_rule: "top_k"                   # o "above_mean", "positive"
  knn:
    selection_rule: "top_k"                   # o "auc_above", "all_retained"
hypervolume:
  mode: "mean"                                # o "front"
```

Cada uno está documentado en `config.yml`.

#### Reproducibilidad

- El muestreo usa el generador aleatorio de R con una semilla explícita por
  réplica, así que la misma semilla vuelve a generar los mismos 500 remuestreos
  mientras la matriz de modelos sea el mismo archivo. El sorteo recorre los
  identificadores en el orden de las filas de `model_matrix.parquet`, y el paso 6
  no fija ese orden: si la matriz se vuelve a escribir, las filas pueden quedar
  en otro orden y la misma semilla daría otros 500 remuestreos, con resultados
  equivalentes pero no idénticos. El paso 12 comprueba, variable por variable,
  que los remuestreos que vuelve a sacar reproducen las frecuencias del paso 7.
- Los empates entre variables se resuelven por nombre comparando byte a byte
  (`method = "radix"`), de modo que el orden no depende del idioma ni de la
  configuración regional de la sesión.
- La partición 70/30 y la submuestra del ajuste final ordenan los registros por
  `HASH(RECORD_ID, seed)` en vez de `random()`, de modo que el resultado no
  depende del número de hilos.
- El ajuste del Lasso final recibe los registros ordenados por `RECORD_ID`.
  `cv.glmnet` reparte los pliegues de validación cruzada según la posición de
  cada fila, así que sin un orden fijo los mismos registros podían dar otra
  penalización y otros coeficientes de una corrida a la siguiente.
- Random Forest corre en un solo hilo, y eso es lo que le da sentido a su
  semilla.
- Los tres modelos ven los mismos remuestreos y la misma asignación de pliegues,
  así que una diferencia entre modelos es una diferencia entre modelos.
- Los valores p se comparan en escala log10. Con el umbral que usa el estudio
  (5e-100), tanto el valor p crudo como el ajustado se vuelven exactamente cero
  en doble precisión y dejan de poder ordenarse.

---

### Qué se verificó

Todo lo de esta tabla se corrió con R 4.4.3 y DuckDB 1.5.5. La prueba de punta a
punta usa datos sintéticos (`tests/make_synthetic_grd.R`, con la configuración
`tests/config_synthetic.yml`) que reproducen los formatos de los archivos
publicados: UTF-8, UTF-8 con BOM, UTF-16 con líneas que traen un campo de más,
fechas DD-MM-AAAA en 2023 y Windows-1252.

| Componente | Prueba | Resultado |
|---|---|---|
| pipeline completo | `Rscript run_all.R` con los trece pasos sobre 72 090 egresos sintéticos | corre de principio a fin |
| modelo final reproducible | dos corridas de los pasos 8 y 10 sobre los mismos datos sintéticos | archivos idénticos: coeficientes, valores SHAP y evaluación en el subconjunto reservado |
| repetición de los remuestreos | el paso 12 vuelve a sacar los 500 remuestreos de cada escenario con los datos reales y compara las frecuencias de selección de Random Forest y KNN con las del paso 7, variable por variable | idénticas en los nueve escenarios |
| lectura de los archivos | codificación detectada en cada año, líneas con un `|` dentro de `HOSPPROCEDENCIA` y fechas DD-MM-AAAA | las 1 459 líneas largas se reparan sin desplazar columnas y las fechas de 2023 se leen todas |
| edad y días de estada | contra un cálculo independiente en R sobre los 72 000 registros que quedan tras la limpieza | 0 diferencias |
| definición de caso | conteos de ACV en diagnóstico principal contra los casos plantados | idénticos (381 hemorrágicos, 1 317 isquémicos, 431 no especificados) |
| selección multimodelo | variables plantadas en los casos sintéticos | edad, días de estada, 87.03, 88.91, I10, I48.9 y R13 encabezan el consenso, y 99.10 encabeza el contraste hemorrágico versus isquémico |
| tamizaje chi-cuadrado | estadístico y valor p contra `chisq.test(correct = FALSE)` en 300 tablas 2x2 al azar | diferencias menores que 1e-13 |
| valores p en escala log | una tabla del tamaño que produce este estudio | chi-cuadrado 5 699 332 y log10(p) = -1 237 598, cuando el valor p crudo es 0 en doble precisión |
| hipervolumen | 2 y 3 dimensiones contra inclusión y exclusión | exacto |
| aditividad SHAP | valor base más contribuciones contra el predictor lineal, en cada escenario | error máximo 4.4e-15; el script se niega a escribir resultados sobre 1e-8 |
| normalización de comunas | `Maipu` contra `MAIPÚ` y `Nunoa` contra `ÑUÑOA` | se emparejan de forma exacta |

Los tiempos de este README son estimaciones.

---

### Resumen del método

**Identificación de casos.** Los casos se identifican por código CIE-10 según
`case_definition$mode`. El diagnóstico principal (`DIAGNOSTICO1`) se distingue de
los diagnósticos secundarios (`DIAGNOSTICO2` a `DIAGNOSTICO35`), un contraste que
el texto llama jerarquía diagnóstica.

**Tamizaje.** Los registros se dividen 70/30, estratificados por presencia de
ACV. Dentro del subconjunto de desarrollo, cada código distinto de diagnóstico y
procedimiento se prueba contra la presencia de ACV con una prueba chi-cuadrado de
Pearson sobre una tabla 2x2, sin corrección de continuidad, y se descartan las
tablas con algún conteo esperado menor que cinco. Los valores p se ajustan por
Bonferroni sobre el número de códigos probados y se comparan en escala log10
contra 5e-100. Es una regla pragmática de tamizaje en alta dimensión, no un
control formal de la tasa de error por familia.

**Selección.** Para cada uno de los nueve escenarios se sacan 500 remuestreos de
100 casos y 100 controles del subconjunto de desarrollo. En cada remuestreo se
ajustan tres modelos: una regresión logística con penalización Lasso (`glmnet`,
lambda por validación cruzada interna), un Random Forest (`ranger`, 500 árboles,
mtry = sqrt(p)) y K vecinos más cercanos (`caret::knn3` sobre predictores
estandarizados). La frecuencia de selección es la proporción de remuestreos en
que un modelo seleccionó la variable, y el índice de consenso es el promedio de
las tres frecuencias. Por escenario se conservan las 30 variables de mayor
consenso.

**Comparación.** La precisión, la sensibilidad, el F1 y la exactitud salen de las
predicciones fuera de pliegue agrupadas de una partición estratificada común de
10 pliegues, y se combinan con el indicador de hipervolumen, que es monótono
respecto de la dominancia de Pareto y no necesita pesos. Son diagnósticos del
flujo de selección, no afirmaciones sobre utilidad clínica.

**Interpretación.** Sobre el subconjunto de desarrollo, restringido a las
variables de consenso, se ajusta un Lasso ponderado por clase. Como el modelo es
lineal, los valores SHAP son exactos y tienen forma cerrada,
`phi_ij = beta_j * (x_ij - E[x_j])`, en escala log-odds, de modo que no hay
aproximación ni una implementación SHAP externa. El paso 8 verifica que las
contribuciones sumen el predictor lineal y no escribe nada si no lo hacen.

**Evaluación en el subconjunto reservado.** El 30 % reservado no participa en
el tamizaje, en la selección ni en el ajuste. El paso 10 le aplica el Lasso final
de cada escenario y calcula sensibilidad, especificidad, precisión balanceada y
AUC. El paso 11 ajusta Random Forest y KNN con las mismas 30 variables de consenso
en una muestra balanceada del subconjunto de desarrollo (hasta 5 000 casos y el
mismo número de controles) y los evalúa en el mismo subconjunto.

**Sensibilidad al número de variables.** El límite de 30 variables se usa dos
veces: como corte de los ordenamientos de Random Forest y KNN en cada remuestreo
y como tamaño del conjunto de consenso. Los pasos 12 y 13 repiten el análisis con
límites de 20 y 40. El paso 12 vuelve a sacar los remuestreos del paso 7,
comprueba que con el límite de 30 se obtienen las mismas frecuencias de selección
y rearma el consenso con cada límite. El paso 13 ajusta el Lasso final con cada
conjunto, con el mismo código del paso 8, y lo evalúa en el subconjunto reservado.

**Cómo leer las figuras SHAP.** Un indicador binario en un modelo lineal solo
puede tomar dos valores SHAP, así que su fila son dos marcas delgadas, mientras
una variable continua como la edad se abre en una caja con bigotes. El ancho de
una fila refleja el rango de valores de la variable, no su importancia; la
importancia la indica el orden.

---

### Limitaciones heredadas de la fuente de datos

Los registros GRD no traen puntaje NIHSS, hora de inicio de síntomas, demora
prehospitalaria, detalle de imágenes, momento de los tratamientos, estado
funcional al alta ni seguimiento. La gravedad solo se puede aproximar con
procedimientos como ventilación y cuidados críticos. La práctica de codificación
varía entre establecimientos y en el tiempo, y un código no especificado puede
reflejar incertidumbre clínica, documentación incompleta o costumbres locales de
codificación.

La unidad de análisis es el egreso, no una persona vinculada de forma única: no
se pueden excluir los ingresos repetidos y los conteos de episodios no son
conteos de personas. Los indicadores comunales son agregados y no se pueden
trasladar a individuos sin riesgo de sesgo ecológico. Los conteos absolutos por
comuna no son incidencia, porque no se aplican denominadores de población ni
estandarización por edad.

---

### Cita

[`CITATION.cff`](CITATION.cff) trae los metadatos de cita del software y del
artículo: el título, el año 2026 y la autora registrada en el archivo, Ivania
Elena Guzmán-Madriaga (Departamento de Ingeniería Informática, Universidad de
Santiago de Chile). El archivo no incluye revista ni DOI.

### Licencia

El código usa la licencia MIT; ver [`LICENSE`](LICENSE). Las fuentes de datos
(FONASA, la encuesta CASEN 2022 y el Censo 2024) tienen sus propios términos de
uso.

## English

This project holds the reproducible pipeline for the study *Machine learning
characterisation of stroke in Chile using Diagnosis-Related Group records,
2019-2024*.

The workflow takes the yearly hospital discharge files published by the National
Health Fund (FONASA), identifies stroke episodes by ICD-10 code, screens roughly
ten thousand candidate diagnoses and procedures, and characterises nine
analytical scenarios through a consensus of three feature selection models over
500 balanced resamples. Models are used for feature selection only, never for
individual clinical prediction.

Only fields that any DRG or case-mix discharge system already contains are used:
coded diagnoses, coded procedures, basic demographics, length of stay and a
residence identifier, so the pipeline can be ported to comparable administrative
data in other countries.

The code, `config.yml` and `CITATION.cff` call the project `stroke-drg-chile`;
in this repository it lives in the `StrokeGRDCL/` folder.

---

### Contents

```
StrokeGRDCL/                       stroke-drg-chile in config.yml and CITATION.cff
├── README.md
├── LICENSE                        MIT licence of the code
├── CITATION.cff                   citation metadata
├── config.yml                     every path, threshold and parameter
├── run_all.R                      sequences the thirteen R steps
├── R/                             see R/README.md
│   ├── utils.R                    configuration, logging, DuckDB, metrics
│   ├── lib_learners.R             the three models behind one interface
│   ├── lib_resampling.R           balanced resamples of the development subset
│   ├── lib_final_model.R          consensus, final Lasso and its evaluation in the reserved subset
│   ├── 01_ingest_grd.R            raw text to parquet, per year
│   ├── 02_clean_and_derive.R      cleaning, deduplication, derived variables
│   ├── 03_define_outcomes.R       case definition and long code table
│   ├── 04_municipal_indicators.R  territorial linkage (optional)
│   ├── 05_split_and_screen.R      70/30 partition, chi-square screening
│   ├── 06_build_model_matrix.R    indicator columns and comuna dummies
│   ├── 07_select_features.R       resampling and multimodel selection
│   ├── 08_consensus.R             consensus index, final Lasso, SHAP values
│   ├── 09_tables_and_figures.R    manuscript tables and all figures
│   ├── 10_validate_reserved.R     evaluation of the final models in the reserved subset
│   ├── 11_reserved_other_models.R Random Forest and KNN with the consensus features in the reserved subset
│   ├── 12_sensitivity_selection.R consensus with limits of 20 and 40 features
│   ├── 13_sensitivity_final_models.R final models and evaluation with those limits
│   ├── lib_hypervolume.R          hypervolume indicator
│   └── lib_shap.R                 exact SHAP values and the SHAP figures
├── data/                          no data committed, see data/README.md
│   ├── README.md
│   └── external/
│       ├── README.md
│       └── feature_labels.example.csv
└── tests/
    ├── make_synthetic_grd.R       synthetic DRG files with the published formats
    └── config_synthetic.yml       reduced configuration for the end-to-end test
```

The [`R/`](R/README.md) folder describes each script, and [`data/`](data/README.md)
explains which data you have to download or prepare.

---

### Quick start

**Requirements.** R 4.1 or later and eleven CRAN packages; no other runtime is
needed:

```r
install.packages(c("DBI", "duckdb", "arrow", "data.table", "lubridate", "yaml",
                   "glmnet", "ranger", "caret", "ggplot2", "readr"))
```

`readr` is only used if a year turns out to be UTF-16. Everything else is either
base R or one of the other ten packages. No script installs packages: a missing
one stops the step with a ready-to-paste `install.packages()` call.

**Data.** Create `data/raw/grd/` by hand (the code creates every other working
folder, not that one) and download the six yearly files into it. See
[`data/README.md`](data/README.md).

**Run.** Always from the project folder, because `load_config()` looks for
`config.yml` in the working directory (or at the path given by the
`STROKE_DRG_CONFIG` environment variable).

```bash
Rscript run_all.R --list          # what the steps are
Rscript run_all.R                 # the whole pipeline, steps 1 to 13
```

or step by step, which is what you want the first time:

```bash
Rscript run_all.R --to 6          # ingestion through model matrix
Rscript R/07_select_features.R    # selection, the long step
Rscript R/08_consensus.R          # consensus, final Lasso, SHAP values
Rscript R/09_tables_and_figures.R # hypervolume, tables, all figures
Rscript R/10_validate_reserved.R  # sensitivity, specificity and AUC in the reserved 30%
Rscript R/11_reserved_other_models.R     # Random Forest and KNN in the reserved 30%
Rscript R/12_sensitivity_selection.R     # consensus with limits of 20 and 40 features
Rscript R/13_sensitivity_final_models.R  # final models with those limits
```

`run_all.R` also accepts `--from N`, `--to N` and `--only N`. It stops at the
first failing step except step 4, which is optional. The repository ships
`data/external/municipal_indicators.csv`, so step 4 runs as is; if that file is
removed, step 4 fails, `run_all.R` carries on with step 5 and step 9 skips
Table 2, the municipal profiles and the correlation of unspecified coding with
a warning in its log.

Steps 7, 8, 11, 12 and 13 accept a scenario name, so a long run can be split
across sessions or machines:

```bash
Rscript R/07_select_features.R D1_ACV_GENERAL
Rscript R/07_select_features.R D1_HEM_VS_ISQ
```

Every step writes a timestamped log to `results/logs/<step>.log` and a copy of
the environment that produced it to `results/run_metadata_<step>.txt`. Steps 1,
2, 3 and 5 record in `results/tables/record_flow.csv` how many records remain
after each rule; when a step is re-run its rows replace the earlier ones, so the
record flow that step 9 writes to `record_flow.tex` has no repeated rows.

**Expect roughly:** 40 to 90 minutes for step 1 (about 4 GB of text), 20 to 40
minutes for steps 2 to 6, and 3 to 6 hours for step 7 on a four-core machine. In
the run reported in the manuscript, on a machine with two cores and 8 GB, step 8
took about 50 minutes, step 11 about 35, step 12 about 40 and step 13 about 100;
steps 9 and 10 take minutes. Each fit of the final Lasso on a million records
needs about 5 GB of memory, so steps 8 and 13 fit one model at a time.

The `.gitignore` at the root of the repository keeps `data/raw/`,
`data/interim/`, `data/processed/` and, inside `results/`, the per-record SHAP
values (`results/final_model/*_shap_values.csv` and `*_shap_features.csv`), which
step 8 regenerates, out of git. The rest of `results/` is tracked and corresponds
to the run reported in the manuscript.

---

### The pipeline

| Step | Does | Main output |
|---|---|---|
| 1 | reads each year with encoding detection, repairs lines with one field too many, parses each date by its format, keeps codes as text | `data/interim/grd_<year>.parquet` |
| 2 | drops empty rows and inconsistent dates, deduplicates, derives age, length of stay and binary sex | `data/interim/grd_clean.parquet` |
| 3 | applies the ICD-10 case definition, unpivots all code columns into a long table | `data/processed/discharges.parquet`, `data/interim/code_long.parquet` |
| 4 | links municipal indicators by normalised name plus Levenshtein distance | `data/processed/municipal_indicators.parquet` |
| 5 | makes the stratified 70/30 partition, then runs the chi-square screening inside the development subset | `results/tables/selected_features.csv` |
| 6 | builds the indicator columns, the comuna dummies and the analysis matrix | `data/processed/model_matrix.parquet` |
| 7 | draws 500 balanced resamples, fits three models on each and records metrics and selection frequencies | `results/selection/*.csv` |
| 8 | computes the consensus index, fits the final class-weighted Lasso and derives exact SHAP values | `results/tables/consensus_*.csv`, `results/final_model/*.csv`, including `<scenario>_shap_features.csv`, which step 9 needs |
| 9 | computes the hypervolume, then builds Table 1, Table S1, Table 2 and every figure | `results/tables/*.csv` and `.tex`, `results/figures/*` |
| 10 | applies the final Lasso of each scenario to the reserved subset and computes sensitivity, specificity, balanced precision and AUC | `results/tables/reserved_validation.csv` |
| 11 | fits Random Forest and KNN with the consensus features on a balanced sample of the development subset and evaluates them in the reserved subset | `results/tables/reserved_validation_models.csv` |
| 12 | draws the resamples of step 7 again, cuts the Random Forest and KNN rankings at each alternative limit (20 and 40) and rebuilds the consensus | `results/sensitivity/frequency_*.csv`, `results/sensitivity/consensus_*.csv`, `results/tables/sensitivity_consensus.csv` |
| 13 | fits the final Lasso with the consensus set of each alternative limit and evaluates it in the reserved subset | `results/sensitivity/*_coefficients.csv`, `results/tables/sensitivity_reserved.csv` |

Every intermediate file is parquet and every heavy operation runs inside DuckDB,
so R never holds the 5.8-million-row table in memory.

#### Which output feeds which part of the manuscript

| Manuscript element | Produced by |
|---|---|
| Record flow (5 808 536 to 5 804 706) | `results/tables/record_flow.csv`, which step 9 turns into `record_flow.tex` |
| Table 1, precision, sensitivity and F1 of the three models | step 9, `tableS1_all_models.csv` |
| Table 2, final models in the reserved subset | step 10, `reserved_validation.csv` |
| Table 3, episodes and indicators of three municipalities | step 9, `episodes_by_municipality.csv` and `table2_municipal_indicators.csv` |
| Table 4 (appendix), the 23 municipal indicators | step 9, `table2_municipal_indicators.csv` |
| Table 5 (appendix), Random Forest and KNN in the reserved subset | step 11, `reserved_validation_models.csv` |
| Table 6 (appendix), limits of 20 and 40 features | steps 12 and 13, `sensitivity_consensus.csv` and `sensitivity_reserved.csv` |
| Figure 1, workflow | step 9, `figure1_workflow.pdf` |
| Unspecified coding by municipality and its correlation with the indicators | step 9, `unspecified_share_by_municipality.csv` and `unspecified_share_vs_indicators.csv` |
| Figure 2 and Figures 4 to 11 (appendix), SHAP | step 8 computes, step 9 draws one `figure_shap_<scenario>.pdf` per scenario; Figure 2 is `D1_ACV_GENERAL` and Figures 4 to 11 follow the order in which the text cites the other scenarios |
| Figure 3, episodes and crude rate per 100,000 inhabitants by municipality | step 9, `figure3_episodes_by_municipality.pdf` and `stroke_rate_by_municipality.csv` (2024 Census population in `data/external/municipal_population.csv`) |

Step 9 also writes `hypervolume.csv`, `table1_model_comparison.csv`, with the
model of largest hypervolume in each scenario, and the figures `figureS1` to
`figureS3` of subtype by municipality, which the manuscript does not use.

---

### Configuration

Nothing is hard-coded in the scripts. The switches that change results rather
than plumbing:

```yaml
case_definition:
  mode: "manuscript"                          # or "extended"
  exclude_outcome_codes_from_predictors: true
model_matrix:
  provenance_aware_indicators: false
  min_comuna_records: 0
resampling:
  n_replicates: 500
  n_per_class: 100
models:
  lasso:
    selection_rule: "nonzero"
  random_forest:
    selection_rule: "top_k"                   # or "above_mean", "positive"
  knn:
    selection_rule: "top_k"                   # or "auc_above", "all_retained"
hypervolume:
  mode: "mean"                                # or "front"
```

Each is documented in place in `config.yml`.

#### Reproducibility

- Sampling uses R's RNG with an explicit per-replicate seed, so the same seed
  regenerates the same 500 resamples as long as the model matrix is the same
  file. The draw walks the identifiers in the row order of
  `model_matrix.parquet`, and step 6 does not fix that order: if the matrix is
  written again the rows can come in a different order and the same seed would
  give another 500 resamples, with equivalent but not identical results. Step 12
  checks, feature by feature, that the resamples it draws again reproduce the
  frequencies of step 7.
- Ties between features are broken by name with a byte-by-byte comparison
  (`method = "radix"`), so the order does not depend on the language or the
  locale of the session.
- The 70/30 partition and the subsample of the final fit rank records by
  `HASH(RECORD_ID, seed)` rather than by `random()`, so the result does not depend
  on the thread count.
- The fit of the final Lasso receives the records ordered by `RECORD_ID`.
  `cv.glmnet` assigns the cross-validation folds by row position, so without a
  fixed order the same records could give a different penalty and different
  coefficients from one run to the next.
- Random Forest runs single-threaded, which is what makes its seed meaningful.
- The three models see the same resamples and the same fold assignment, so a
  difference between models is a difference between models.
- p-values are compared on the log10 scale. At the threshold this study uses
  (5e-100) both the raw and the adjusted p-value underflow to exactly zero in
  double precision and stop being rankable.

---

### What has been verified

Everything in this table was run with R 4.4.3 and DuckDB 1.5.5. The end-to-end
test uses synthetic data (`tests/make_synthetic_grd.R`, with the configuration
`tests/config_synthetic.yml`) that reproduce the formats of the published files:
UTF-8, UTF-8 with a BOM, UTF-16 with lines carrying one field too many,
DD-MM-YYYY dates in 2023, and Windows-1252.

| Component | Check | Result |
|---|---|---|
| whole pipeline | `Rscript run_all.R` with the thirteen steps on 72 090 synthetic discharges | runs from start to end |
| reproducible final model | two runs of steps 8 and 10 on the same synthetic data | identical files: coefficients, SHAP values and evaluation in the reserved subset |
| replay of the resamples | step 12 draws the 500 resamples of each scenario again with the real data and compares the selection frequencies of Random Forest and KNN with those of step 7, feature by feature | identical in the nine scenarios |
| file reading | encoding detected per year, lines with a `|` inside `HOSPPROCEDENCIA`, and DD-MM-YYYY dates | the 1 459 long lines are repaired without shifting columns and every 2023 date is read |
| age and length of stay | against an independent computation in R on the 72 000 records left after cleaning | 0 differences |
| case definition | stroke counts in the principal diagnosis against the planted cases | identical (381 haemorrhagic, 1 317 ischaemic, 431 unspecified) |
| multimodel selection | features planted in the synthetic cases | age, length of stay, 87.03, 88.91, I10, I48.9 and R13 lead the consensus, and 99.10 leads the haemorrhagic versus ischaemic contrast |
| chi-square screening | statistic and p-value against `chisq.test(correct = FALSE)` on 300 random 2x2 tables | differences below 1e-13 |
| log-scale p-values | a table of the size this study produces | chi-square 5 699 332 and log10(p) = -1 237 598, where the raw p-value is 0 in double precision |
| hypervolume | 2 and 3 dimensions against inclusion and exclusion | exact |
| SHAP additivity | base value plus contributions against the linear predictor, in every scenario | maximum error 4.4e-15; the script refuses to write output above 1e-8 |
| comuna normalisation | `Maipu` against `MAIPÚ` and `Nunoa` against `ÑUÑOA` | exact match |

Runtimes in this README are estimates.

---

### Method summary

**Case identification.** Cases are identified by ICD-10 code according to
`case_definition$mode`. The principal diagnosis (`DIAGNOSTICO1`) is distinguished
from the secondary diagnoses (`DIAGNOSTICO2` to `DIAGNOSTICO35`), a contrast
referred to throughout as the diagnostic hierarchy.

**Screening.** Records are split 70/30, stratified by stroke presence. Inside the
development subset, every distinct diagnosis and procedure code is tested against
stroke presence with a Pearson chi-square test on a 2x2 table, without continuity
correction, discarding tables with any expected count below five. p-values are
Bonferroni-adjusted over the number of codes tested and compared on the log10
scale against 5e-100. This is a pragmatic high-dimensional screening rule, not
formal control of the family-wise error rate.

**Selection.** For each of nine scenarios, 500 resamples of 100 cases and 100
controls are drawn from the development subset. On each resample, three models are
fitted: a Lasso-penalised logistic model (`glmnet`, lambda by internal
cross-validation), a Random Forest (`ranger`, 500 trees, mtry = sqrt(p)) and
K-nearest neighbours (`caret::knn3` on standardised predictors). Selection
frequency is the share of resamples in which a model selected the feature, and the
consensus index is the mean of the three frequencies. The 30 highest-consensus
features are retained per scenario.

**Comparison.** Precision, sensitivity, F1 and accuracy come from pooled
out-of-fold predictions of a shared stratified 10-fold split, and are combined by
the hypervolume indicator, which is monotone with respect to Pareto dominance and
needs no weights. These are diagnostics of the selection workflow. They are not
claims about clinical utility.

**Interpretation.** A class-weighted Lasso is fitted on the development subset
restricted to the consensus features. Because the model is linear, SHAP values are
exact and closed form, `phi_ij = beta_j * (x_ij - E[x_j])`, on the log-odds scale,
so no approximation and no external SHAP implementation are involved. Step 8
verifies that the contributions add up to the linear predictor and refuses to write
anything if they do not.

**Evaluation in the reserved subset.** The reserved 30% takes no part in the
screening, the selection or the fit. Step 10 applies the final Lasso of each
scenario to it and computes sensitivity, specificity, balanced precision and AUC.
Step 11 fits Random Forest and KNN with the same 30 consensus features on a
balanced sample of the development subset (up to 5 000 cases and the same number
of controls) and evaluates them in the same subset.

**Sensitivity to the number of features.** The limit of 30 features is used
twice: as the cut of the Random Forest and KNN rankings in each resample and as
the size of the consensus set. Steps 12 and 13 repeat the analysis with limits of
20 and 40. Step 12 draws the resamples of step 7 again, checks that the limit of
30 gives back the same selection frequencies and rebuilds the consensus with each
limit. Step 13 fits the final Lasso with each set, with the same code as step 8,
and evaluates it in the reserved subset.

**Reading the SHAP figures.** A binary indicator in a linear model can take only
two SHAP values, so its row is two thin markers, while a continuous feature such
as age spreads into a box and whiskers. The width of a row reflects the value range
of the feature, not its importance. The ordering does that.

---

### Limitations inherited from the data source

DRG records carry no NIHSS score, no symptom onset time, no prehospital delay, no
imaging detail, no treatment timing, no functional status at discharge and no
follow-up. Severity can only be approximated through procedures such as
ventilation and critical care. Coding practice varies between facilities and over
time, and an unspecified code may reflect clinical uncertainty, incomplete
documentation or local coding behaviour.

The unit of analysis is the discharge, not a uniquely linked person: repeated
admissions cannot be excluded, and episode counts are not counts of individuals.
Municipal indicators are aggregate and cannot be transferred to individuals
without risking ecological bias. Absolute counts by comuna are not incidence: no
population denominators and no age standardisation are applied.

---

### Citation

[`CITATION.cff`](CITATION.cff) holds the citation metadata of the software and of
the article: the title, the year 2026 and the author recorded in the file, Ivania
Elena Guzmán-Madriaga (Departamento de Ingeniería Informática, Universidad de
Santiago de Chile). The file gives no journal and no DOI.

### Licence

Code under the MIT licence, see [`LICENSE`](LICENSE). The data sources (FONASA,
the CASEN 2022 survey and the 2024 Census) carry their own terms of use.
