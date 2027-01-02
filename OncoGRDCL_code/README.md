# OncoGRDCL_code

**Español** | [English](#english)

## Español

Código en R que caracteriza a los pacientes oncológicos de los egresos hospitalarios GRD públicos de Fonasa (2019-2024) mediante selección de características. Con información disponible al ingreso, el pipeline selecciona los atributos asociados a tres desenlaces (mortalidad intrahospitalaria, nivel de severidad IR-GRD y tercil de consumo de recursos según el peso GRD) con modelos supervisados y valores SHAP. Los modelos se usan solo para ordenar los atributos.

El código reentrena el trabajo de titulación de Branco García ([BrancoGarciaS/Branco-Garcia-Tesis-](https://github.com/BrancoGarciaS/Branco-Garcia-Tesis-)) con tres cambios de diseño respecto de los notebooks originales:

1. La cohorte incluye solo egresos con diagnóstico principal C00 a C97, como dice la propuesta del trabajo. El código original entrenaba con episodios oncológicos y con controles sin cáncer en la misma proporción.
2. Los atributos son solo datos conocidos al ingreso. El código original usaba la estadía, el número de procedimientos, el tipo de procedimiento y las comorbilidades, que se registran al alta y alimentan al agrupador IR-GRD.
3. La validación es temporal, con entrenamiento entre 2019 y 2023 y prueba en 2024, como dice la propuesta. El código original separaba los datos al azar.

---

### Contenido

```
OncoGRDCL_code/
├── LICENSE
├── README.md
├── grd_oncologia.R          pipeline completo: cohorte, modelos, prueba en 2024 y SHAP
└── Resultados_R/
    ├── tablas/              tablas 01 a 19 de la corrida descrita en Resultados
    ├── figuras/             figuras 01 a 06 de esa corrida y figuras 2 a 4 del manuscrito (EPS y PNG)
    └── modelos/             resumen de cada validación cruzada (cv_*.rds)
```

`grd_oncologia.R` está dividido en cinco secciones, cada una con su banda de comentario:

1. **Preparación de la cohorte.** Lee los seis archivos, filtra el diagnóstico principal, construye los desenlaces y recodifica los atributos con las tablas de Branco. Los valores desconocidos quedan como categoría `UNKNOWN`; solo se excluyen episodios sin desenlace válido o con edad imposible, y cada exclusión queda contada en `01_flujo_cohorte.csv`.
2. **Atributos y variables proxy.** Arma un one-hot completo, sin categoría de referencia, para que ningún nivel quede fuera del SHAP por estrato. Descarta un atributo si su V de Cramér o su Spearman con el desenlace supera 0,8, o si su AUC univariado supera 0,90 (criterios de la propuesta).
3. **Validación cruzada.** Usa cinco pliegues agrupados por paciente y el espacio de búsqueda de la Tabla 7 de la propuesta para regresión logística (glmnet), Random Forest (ranger) y XGBoost. Dentro de cada modelo elige la configuración con mayor F1 medio, descartando las que tienen una desviación estándar sobre 0,10. Entre modelos, si la diferencia de F1 es menor a 0,03, decide el menor Brier, luego el mayor AUPRC y luego el mayor AUC.
4. **Modelos finales y prueba en 2024.** Reajusta cada modelo con todo el entrenamiento, lo evalúa en 2024 con intervalos bootstrap de 500 remuestreos y revisa los criterios de éxito de la propuesta.
5. **Explicabilidad.** Calcula la importancia global SHAP promediada sobre todas las clases de cada desenlace y selecciona las variables que quedan entre las cinco primeras con al menos 5 % de la importancia. Calcula además los perfiles por nivel de cada variable (para la clase más alta), las cinco interacciones más fuertes, 50 casos locales, la estabilidad de la selección en 20 réplicas bootstrap, submodelos por grupo de cáncer y por estrato cuando una variable concentra más del 30 % de la importancia, y una sensibilidad que entrena sin 2020 y 2021. La selección se contrasta con variantes de la cohorte y de los atributos (todos los egresos de 2024, solo adultos, sin el grupo de cáncer, con el hospital como atributo y severidad sin el código 0) y con la importancia por permutación en los tres modelos finales.
6. **Análisis complementarios (secciones 1.5 a 1.7 del script).** Compara los egresos de adultos con y sin cáncer, estima el odds ratio del ingreso de urgencia para la muerte hospitalaria con una regresión sin penalización, y mide el reingreso por urgencia a 30 y 90 días entre 2022 y 2024. Estos análisis usan los diagnósticos secundarios para marcar metástasis, cuidados paliativos y condiciones crónicas, y reportan intervalos robustos por hospital o por paciente.

El código se aparta de la propuesta en tres puntos, y cada uno está justificado en los comentarios del script:

- El desbalance de la mortalidad se maneja con el umbral de decisión que maximiza F1 en las probabilidades fuera de pliegue, en vez de pesos de clase o SMOTE, porque los pesos y el sobremuestreo deforman las probabilidades y el Brier.
- En XGBoost el número de árboles se fija con parada temprana (máximo 2000, paciencia 50) sobre un 10 % de los pacientes del pliegue de entrenamiento.
- SHAP se calcula siempre sobre XGBoost, con TreeSHAP exacto. Con un Random Forest de 500 árboles sin límite de profundidad, TreeSHAP no es viable: en una prueba, las interacciones de 40 episodios en un bosque de 100 árboles de profundidad 10 tardaron más de 20 minutos. Para la regresión logística, el script guarda sus odds ratios en `06_odds_ratios_LR.csv`, con las categorías de referencia de `06_referencias_LR.csv`.

---

### Requisitos

R 4.2 o superior y seis paquetes de CRAN:

```r
install.packages(c("data.table", "glmnet", "ranger", "xgboost", "ggplot2", "sandwich"))
```

El script usa `iconv` y `awk` del sistema para convertir la codificación de cada año y descartar filas mal formadas, así que está pensado para Linux o macOS. El código se probó con R 4.4 y R 4.5, con xgboost 3.4.2, en Linux.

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

El tercer argumento opcional corre una sola etapa: `preparacion` (sección 1), `comparacion` (solo las secciones 1.5 a 1.7, después de `preparacion`), `reingreso` (solo la 1.7), `modelos` (secciones 2 a 4), `shap` (sección 5), `figuras` (solo la sección 1.8, que dibuja las figuras 2 a 4 del manuscrito desde las tablas) o `todo` (por defecto). El script guarda puntos de control en `Resultados_R/modelos/` (por pliegue en Random Forest y XGBoost, por modelo final, por réplica bootstrap y por estrato), y si la corrida se corta, al relanzarla sigue desde el último punto guardado. Los `cv_*.rds` del repositorio resumen cada validación cruzada; con ellos, una corrida nueva se salta la validación cruzada y parte por los modelos finales.

Con 2 núcleos, la validación cruzada del Random Forest de mortalidad, que corrió de una vez, tardó 84 minutos; la de regresión logística, 1,8 minutos, y la de XGBoost, 4,4 minutos. Para hacer una prueba rápida de punta a punta, `GRD_PRUEBA=1 Rscript grd_oncologia.R datos_grd salida_prueba` usa una submuestra de 4.000 episodios de entrenamiento y 1.500 de prueba.

---

### Resultados

Esta sección muestra la corrida del 2 de enero de 2027, con los archivos GRD descargados por Manuel Villalobos Cid. Cada cifra sale de un archivo de `Resultados_R/tablas/`, que se indica en cada tabla. La validación cruzada se toma de los resúmenes `cv_*.rds` (corrida del 6 y 7 de diciembre de 2026) y los modelos finales se reajustan con la configuración elegida.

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

#### Codificación por año

El agrupador asigna la severidad con los diagnósticos codificados, así que la tendencia de la severidad se lee junto con la de la codificación (`02_codificacion_por_anio.csv`). Los diagnósticos secundarios no son atributos de los modelos.

| Año | Egresos | Hospitales | Severidad 3 (%) | Severidad 0 (%) | Diagnósticos secundarios (media) | Sin secundarios (%) | Metástasis (%) | Código paliativo (%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2019 | 46.240 | 65 | 19,1 | 12,4 | 4,14 | 14,1 | 14,8 | 3,8 |
| 2020 | 35.293 | 65 | 22,4 | 7,9 | 4,43 | 12,9 | 16,1 | 3,8 |
| 2021 | 38.835 | 65 | 21,4 | 11,7 | 4,52 | 12,5 | 15,5 | 3,0 |
| 2022 | 44.826 | 65 | 22,4 | 14,1 | 4,73 | 12,4 | 15,1 | 2,3 |
| 2023 | 51.784 | 68 | 22,9 | 15,9 | 5,07 | 11,4 | 15,5 | 2,5 |
| 2024 | 55.108 | 72 | 24,2 | 16,0 | 5,46 | 9,9 | 16,1 | 2,8 |

#### Variables proxy

Ninguno de los 11 atributos cumple los criterios de proxy en ningún desenlace (0 descartes, `03_chequeo_proxies.csv`). El AUC univariado más alto es 0,792 para mortalidad (`ADMISSION_TYPE`), 0,651 para severidad (`CANCER_GROUP`) y 0,706 para consumo (`CANCER_GROUP`).

#### Validación cruzada

Mejor configuración de cada modelo en los cinco pliegues (`04_cv_MORTALIDAD.csv`, `04_cv_SEVERIDAD.csv` y `04_cv_CONSUMO.csv`). En la regresión logística, glmnet no tiene un parámetro `C`: el script lo convierte en `lambda = 1 / (C * n)`, con `alpha = 1` para la penalización L1 y `alpha = 0` para la L2. En severidad y consumo, el F1 es el F1 macro de las clases.

| Desenlace | Modelo | Mejor configuración | F1 medio (DE) | AUC | AUPRC | Brier |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Mortalidad | Regresión logística | `penalty=l1;C=0.1` | 0,316 (0,007) | 0,858 | 0,230 | 0,0456 |
| Mortalidad | Random Forest | `num.trees=500;max.depth=20;min.node.size=10` | 0,321 (0,009) | 0,862 | 0,234 | 0,0455 |
| Mortalidad | XGBoost | `learning_rate=0.01;max_depth=6` | 0,322 (0,008) | 0,863 | 0,235 | 0,0454 |
| Severidad | Regresión logística | `penalty=l1;C=0.1` | 0,517 (0,003) | 0,746 | 0,524 | 0,1497 |
| Severidad | Random Forest | `num.trees=500;max.depth=None;min.node.size=10` | 0,550 (0,002) | 0,766 | 0,561 | 0,1435 |
| Severidad | XGBoost | `learning_rate=0.3;max_depth=6` | 0,550 (0,002) | 0,766 | 0,562 | 0,1432 |
| Consumo | Regresión logística | `penalty=l1;C=1` | 0,544 (0,002) | 0,734 | 0,587 | 0,1846 |
| Consumo | Random Forest | `num.trees=500;max.depth=None;min.node.size=10` | 0,586 (0,002) | 0,770 | 0,640 | 0,1739 |
| Consumo | XGBoost | `learning_rate=0.1;max_depth=6` | 0,585 (0,002) | 0,770 | 0,640 | 0,1737 |

En XGBoost, las configuraciones con tasa de aprendizaje 0,01 que en promedio llegaron al tope de 2000 árboles, o quedaron a menos de 10 árboles de él, fueron `learning_rate=0.01;max_depth=6`, `learning_rate=0.01;max_depth=3` en severidad y `learning_rate=0.01;max_depth=6`, `learning_rate=0.01;max_depth=3` en consumo; esas configuraciones podrían mejorar con más árboles, pero ninguna fue la elegida.

#### Prueba en 2024

Modelos reajustados con todo el entrenamiento (`05_prueba_2024_*.csv`). El asterisco marca el modelo elegido por la regla de selección de la validación cruzada. En mortalidad, el lift es el AUPRC dividido por la tasa de mortalidad de 2024 (5,51 %). En severidad y consumo, la clase se asigna por la mayor probabilidad (argmax), el AUC y el AUPRC son promedios ponderados por la frecuencia de cada clase, y el lift divide ese AUPRC por la suma de los cuadrados de las proporciones de clase, que es el AUPRC ponderado de un clasificador al azar.

| Desenlace | Modelo | Umbral | F1 (IC 95 %) | AUC (IC 95 %) | AUPRC (IC 95 %) | Lift | Brier |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mortalidad | Regresión logística | 0,146 | 0,317 (0,305 a 0,329) | 0,858 (0,853 a 0,864) | 0,230 (0,218 a 0,243) | 4,18 | 0,0460 |
| Mortalidad | Random Forest | 0,166 | 0,318 (0,306 a 0,329) | 0,863 (0,858 a 0,869) | 0,233 (0,221 a 0,246) | 4,23 | 0,0458 |
| Mortalidad | XGBoost * | 0,167 | 0,322 (0,310 a 0,334) | 0,866 (0,861 a 0,871) | 0,236 (0,224 a 0,248) | 4,28 | 0,0457 |
| Severidad | Regresión logística | argmax | 0,520 (0,515 a 0,524) | 0,770 (0,767 a 0,772) | 0,547 (0,543 a 0,551) | 2,08 | 0,1475 |
| Severidad | Random Forest | argmax | 0,551 (0,546 a 0,554) | 0,784 (0,781 a 0,786) | 0,577 (0,573 a 0,582) | 2,19 | 0,1433 |
| Severidad | XGBoost * | argmax | 0,554 (0,550 a 0,558) | 0,785 (0,782 a 0,788) | 0,577 (0,573 a 0,582) | 2,19 | 0,1428 |
| Consumo | Regresión logística | argmax | 0,553 (0,549 a 0,557) | 0,747 (0,743 a 0,750) | 0,605 (0,600 a 0,610) | 1,81 | 0,1813 |
| Consumo | Random Forest | argmax | 0,586 (0,582 a 0,590) | 0,773 (0,770 a 0,776) | 0,644 (0,639 a 0,648) | 1,92 | 0,1732 |
| Consumo | XGBoost * | argmax | 0,583 (0,579 a 0,587) | 0,774 (0,771 a 0,778) | 0,646 (0,641 a 0,650) | 1,93 | 0,1727 |

#### Criterios de éxito de la propuesta

Modelo elegido en cada desenlace (`05_criterios_exito_2024.csv`):

| Desenlace | Modelo | F1 > 0,60 | Lift > 3 | AUC > 0,75 | Brier < 0,20 |
| --- | --- | --- | --- | --- | --- |
| Mortalidad | XGBoost | 0,322 (no) | 4,28 (sí) | 0,866 (sí) | 0,0457 (sí) |
| Severidad | XGBoost | 0,554 (no) | 2,19 (no) | 0,785 (sí) | 0,1428 (sí) |
| Consumo | XGBoost | 0,583 (no) | 1,93 (no) | 0,774 (sí) | 0,1727 (sí) |

Los tres modelos elegidos cumplen el AUC y el Brier, y ninguno llega al F1 de 0,60. El lift sobre 3 se cumple en mortalidad; en severidad y consumo no se cumple, pero con la definición ponderada de arriba el lift máximo posible (un AUPRC de 1) es el inverso de la suma de los cuadrados de las proporciones de clase, que en 2024 vale 3,80 en severidad y 2,99 en consumo, así que en consumo el criterio no se puede alcanzar. El F1 de 0,42 del código original incluía la estadía entre las variables. En 2024, la diferencia de F1 entre XGBoost y Random Forest es de 0,004, 0,004, -0,003, y la diferencia entre XGBoost y la regresión logística es de 0,005, 0,035, 0,030 (mortalidad, severidad y consumo, en ese orden).

![Desenlaces por año](Resultados_R/figuras/fig01_outcomes_by_year.png)

![F1 por pliegue](Resultados_R/figuras/fig02_cv_f1_by_model.png)

![Calibración de mortalidad en 2024](Resultados_R/figuras/fig03_calibration_mortality_2024.png)

#### Importancia global SHAP

Porcentaje de la media del valor absoluto SHAP, promediada sobre todas las clases de cada desenlace, en 5.000 episodios de 2024, con el lugar de cada variable entre paréntesis (`07_shap_importancia_*.csv`). Una variable queda seleccionada (en negrita) si está entre las cinco primeras y tiene al menos el 5 % de la importancia. La tabla guarda también la importancia de la clase más alta (muerte, severidad 3 y tercil alto de consumo) como referencia. Los valores SHAP están en escala log-odds del modelo XGBoost final.

| Variable | Mortalidad | Severidad | Consumo |
| --- | ---: | ---: | ---: |
| `ADMISSION_TYPE` | **54,4 % (1)** | **29,5 % (1)** | **12,1 % (3)** |
| `CANCER_GROUP` | **12,3 % (3)** | **17,3 % (3)** | **49,4 % (1)** |
| `ADMISSION_WARD` | **13,0 % (2)** | **23,3 % (2)** | **13,5 % (2)** |
| `AGE` | **8,3 % (4)** | 5,3 % (6) | **7,7 % (4)** |
| `ADMISSION_SOURCE` | **7,8 % (5)** | **8,5 % (4)** | 3,3 % (7) |
| `REGION` | 1,7 % (6) | **8,2 % (5)** | **5,7 % (5)** |
| `HEALTH_SERVICE_ZONE` | 1,1 % (7) | 4,7 % (7) | 3,8 % (6) |
| `INSURANCE` | 0,5 % (8) | 1,7 % (8) | 1,8 % (9) |
| `SEX` | 0,5 % (9) | 1,2 % (9) | 2,2 % (8) |
| `FOREIGN` | 0,2 % (10) | 0,2 % (10) | 0,4 % (10) |
| `INDIGENOUS` | 0,1 % (11) | 0,2 % (11) | 0,1 % (11) |

![SHAP mortalidad](Resultados_R/figuras/fig04_shap_importance_mortalidad.png)
![SHAP severidad](Resultados_R/figuras/fig04_shap_importance_severidad.png)
![SHAP consumo](Resultados_R/figuras/fig04_shap_importance_consumo.png)

#### Perfiles

Para las tres variables más importantes de cada desenlace, el nivel con el SHAP medio más alto y el más bajo, entre los niveles con al menos 30 episodios (`08_perfiles_shap_*.csv`). En la edad, los niveles son deciles.

| Desenlace | Variable | Nivel con SHAP medio más alto | Nivel con SHAP medio más bajo |
| --- | --- | --- | --- |
| Mortalidad | `ADMISSION_TYPE` | `EMERGENCY`: 0,92 (n = 1.682) | `ELECTIVE`: -1,68 (n = 3.302) |
| Mortalidad | `ADMISSION_WARD` | `CRITICAL_CARE`: 0,55 (n = 495) | `OBSTETRICS_GYN`: -0,56 (n = 597) |
| Mortalidad | `CANCER_GROUP` | `C30_C39`: 0,62 (n = 248) | `C50`: -1,05 (n = 666) |
| Severidad | `ADMISSION_TYPE` | `EMERGENCY`: 0,67 (n = 1.682) | `ELECTIVE`: -0,61 (n = 3.302) |
| Severidad | `ADMISSION_WARD` | `CRITICAL_CARE`: 0,48 (n = 495) | `SURGICAL`: -0,30 (n = 2.840) |
| Severidad | `CANCER_GROUP` | `C81_C96`: 0,71 (n = 582) | `C50`: -1,49 (n = 666) |
| Consumo | `CANCER_GROUP` | `C40_C41`: 0,51 (n = 42) | `C50`: -1,78 (n = 666) |
| Consumo | `ADMISSION_WARD` | `CRITICAL_CARE`: 0,42 (n = 495) | `ONCOLOGY`: -0,21 (n = 167) |
| Consumo | `ADMISSION_TYPE` | `EMERGENCY`: 0,27 (n = 1.682) | `ELECTIVE`: -0,18 (n = 3.302) |

#### Interacciones

Las cinco parejas de variables con mayor interacción SHAP media absoluta en 1.000 episodios de 2024 (`09_interacciones_top5_*.csv`). Las explicaciones de 50 casos individuales por desenlace están en `10_casos_locales_*.csv`.

| Desenlace | Pareja de variables | Interacción media absoluta |
| --- | --- | ---: |
| Mortalidad | `ADMISSION_TYPE` × `CANCER_GROUP` | 0,2871 |
| Mortalidad | `ADMISSION_SOURCE` × `CANCER_GROUP` | 0,1170 |
| Mortalidad | `ADMISSION_TYPE` × `ADMISSION_WARD` | 0,1157 |
| Mortalidad | `ADMISSION_WARD` × `CANCER_GROUP` | 0,0941 |
| Mortalidad | `AGE` × `CANCER_GROUP` | 0,0875 |
| Severidad | `ADMISSION_TYPE` × `CANCER_GROUP` | 0,1793 |
| Severidad | `ADMISSION_WARD` × `CANCER_GROUP` | 0,1012 |
| Severidad | `ADMISSION_TYPE` × `ADMISSION_WARD` | 0,0759 |
| Severidad | `AGE` × `CANCER_GROUP` | 0,0747 |
| Severidad | `ADMISSION_SOURCE` × `CANCER_GROUP` | 0,0641 |
| Consumo | `ADMISSION_WARD` × `CANCER_GROUP` | 0,1085 |
| Consumo | `ADMISSION_TYPE` × `CANCER_GROUP` | 0,0968 |
| Consumo | `AGE` × `CANCER_GROUP` | 0,0754 |
| Consumo | `REGION` × `CANCER_GROUP` | 0,0580 |
| Consumo | `ADMISSION_TYPE` × `ADMISSION_WARD` | 0,0511 |

#### Estabilidad

El script reajusta el modelo en 20 réplicas bootstrap del entrenamiento, aplica en cada una la misma regla de selección (entre las cinco primeras y al menos 5 % de la importancia) y cuenta en cuántas réplicas queda seleccionada cada variable (`11_estabilidad_bootstrap_*.csv`).

| Desenlace | Variables seleccionadas (réplicas en que quedan seleccionadas) | Variables no seleccionadas (réplicas) |
| --- | --- | --- |
| Mortalidad | `ADMISSION_TYPE` (20/20), `ADMISSION_WARD` (20/20), `CANCER_GROUP` (20/20), `AGE` (20/20), `ADMISSION_SOURCE` (20/20) | `REGION` (0/20), `HEALTH_SERVICE_ZONE` (0/20), `INSURANCE` (0/20), `SEX` (0/20), `FOREIGN` (0/20), `INDIGENOUS` (0/20) |
| Severidad | `ADMISSION_TYPE` (20/20), `ADMISSION_WARD` (20/20), `CANCER_GROUP` (20/20), `ADMISSION_SOURCE` (20/20), `REGION` (20/20) | `AGE` (0/20), `HEALTH_SERVICE_ZONE` (0/20), `INSURANCE` (0/20), `SEX` (0/20), `FOREIGN` (0/20), `INDIGENOUS` (0/20) |
| Consumo | `CANCER_GROUP` (20/20), `ADMISSION_WARD` (20/20), `ADMISSION_TYPE` (20/20), `AGE` (20/20), `REGION` (20/20) | `HEALTH_SERVICE_ZONE` (0/20), `ADMISSION_SOURCE` (0/20), `SEX` (0/20), `INSURANCE` (0/20), `FOREIGN` (0/20), `INDIGENOUS` (0/20) |

#### Submodelos por estrato

Una variable supera el 30 % de la importancia en dos desenlaces: `ADMISSION_TYPE` en mortalidad y `CANCER_GROUP` en consumo. En severidad ninguna variable supera ese umbral, así que no hay submodelos por estrato. El script ajusta un submodelo por cada nivel de esa variable con al menos 200 episodios de entrenamiento y 20 por clase (`12_submodelos_estratificados_*.csv`). Quedaron sin submodelo `OBSTETRIC` en mortalidad (247 episodios, 5 en la clase menos frecuente); `UNKNOWN` en mortalidad (10 episodios, 2 en la clase menos frecuente); `C97` en consumo (73 episodios, 19 en la clase menos frecuente).

| Desenlace | Estrato | Episodios de entrenamiento | Episodios 2024 | F1 | AUC | Brier | Cinco variables con mayor SHAP |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Mortalidad | `ADMISSION_TYPE` = `ELECTIVE` | 142.715 | 36.667 | 0,102 | 0,812 | 0,0088 | CANCER_GROUP, ADMISSION_WARD, AGE, ADMISSION_SOURCE, REGION |
| Mortalidad | `ADMISSION_TYPE` = `EMERGENCY` | 74.006 | 18.325 | 0,333 | 0,671 | 0,1198 | ADMISSION_WARD, AGE, CANCER_GROUP, REGION, ADMISSION_SOURCE |
| Mortalidad | `ADMISSION_TYPE` = `OBSTETRIC` | 247 | 108 | sin submodelo | | | |
| Mortalidad | `ADMISSION_TYPE` = `UNKNOWN` | 10 | 8 | sin submodelo | | | |
| Consumo | `CANCER_GROUP` = `C00_C14` | 2.904 | 815 | 0,398 | 0,621 | 0,2050 | AGE, ADMISSION_WARD, ADMISSION_TYPE, REGION, INSURANCE |
| Consumo | `CANCER_GROUP` = `C15_C26` | 60.106 | 15.239 | 0,385 | 0,646 | 0,1984 | ADMISSION_WARD, ADMISSION_TYPE, REGION, AGE, HEALTH_SERVICE_ZONE |
| Consumo | `CANCER_GROUP` = `C30_C39` | 10.472 | 2.599 | 0,380 | 0,635 | 0,1698 | ADMISSION_TYPE, AGE, ADMISSION_SOURCE, ADMISSION_WARD, REGION |
| Consumo | `CANCER_GROUP` = `C40_C41` | 1.854 | 501 | 0,407 | 0,603 | 0,2268 | AGE, ADMISSION_WARD, ADMISSION_TYPE, REGION, INSURANCE |
| Consumo | `CANCER_GROUP` = `C43_C44` | 7.746 | 1.801 | 0,383 | 0,603 | 0,1800 | REGION, AGE, HEALTH_SERVICE_ZONE, INSURANCE, ADMISSION_WARD |
| Consumo | `CANCER_GROUP` = `C45_C49` | 2.343 | 692 | 0,408 | 0,594 | 0,2149 | AGE, ADMISSION_WARD, ADMISSION_TYPE, REGION, INSURANCE |
| Consumo | `CANCER_GROUP` = `C50` | 31.336 | 7.543 | 0,358 | 0,700 | 0,1145 | ADMISSION_WARD, AGE, REGION, HEALTH_SERVICE_ZONE, ADMISSION_TYPE |
| Consumo | `CANCER_GROUP` = `C51_C58` | 18.293 | 4.798 | 0,365 | 0,647 | 0,1885 | ADMISSION_WARD, AGE, REGION, ADMISSION_TYPE, ADMISSION_SOURCE |
| Consumo | `CANCER_GROUP` = `C60_C63` | 12.113 | 3.103 | 0,475 | 0,734 | 0,1663 | AGE, REGION, ADMISSION_TYPE, ADMISSION_WARD, HEALTH_SERVICE_ZONE |
| Consumo | `CANCER_GROUP` = `C64_C68` | 15.992 | 4.303 | 0,420 | 0,647 | 0,1972 | AGE, ADMISSION_WARD, REGION, HEALTH_SERVICE_ZONE, ADMISSION_TYPE |
| Consumo | `CANCER_GROUP` = `C69_C72` | 5.587 | 1.166 | 0,473 | 0,700 | 0,1894 | ADMISSION_WARD, AGE, ADMISSION_SOURCE, REGION, ADMISSION_TYPE |
| Consumo | `CANCER_GROUP` = `C73_C75` | 8.754 | 2.253 | 0,375 | 0,644 | 0,1954 | AGE, ADMISSION_WARD, REGION, HEALTH_SERVICE_ZONE, ADMISSION_TYPE |
| Consumo | `CANCER_GROUP` = `C76_C80` | 14.718 | 3.895 | 0,360 | 0,587 | 0,2027 | AGE, ADMISSION_WARD, REGION, ADMISSION_TYPE, ADMISSION_SOURCE |
| Consumo | `CANCER_GROUP` = `C81_C96` | 24.687 | 6.380 | 0,504 | 0,711 | 0,1554 | ADMISSION_TYPE, AGE, ADMISSION_WARD, ADMISSION_SOURCE, REGION |
| Consumo | `CANCER_GROUP` = `C97` | 73 | 20 | sin submodelo | | | |

#### Perfil de cada grupo de cáncer

El script describe cada grupo de cáncer (`14_descriptivo_por_cancer.csv`) y ajusta, para los tres desenlaces, un submodelo dentro de cada grupo sin la variable `CANCER_GROUP` y con el mismo mínimo de episodios (`14_submodelos_por_cancer_*.csv`). La tabla muestra los porcentajes de cada desenlace y las dos variables con mayor importancia SHAP en cada submodelo; "--" indica un grupo sin submodelo.

| Grupo de cáncer | Egresos | Urgencia (%) | Muerte (%) | Severidad 3 (%) | Consumo alto (%) | Top 2 muerte | Top 2 severidad | Top 2 consumo |
|---|---|---|---|---|---|---|---|---|
| C00_C14 | 3.719 | 23,4 | 5,4 | 19,5 | 33,9 | ADMISSION_TYPE, AGE | ADMISSION_TYPE, AGE | AGE, ADMISSION_WARD |
| C15_C26 | 75.345 | 45,7 | 6,9 | 24,8 | 46,5 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_WARD, ADMISSION_TYPE |
| C30_C39 | 13.071 | 51,2 | 15,8 | 43,2 | 60,3 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, ADMISSION_SOURCE | ADMISSION_TYPE, AGE |
| C40_C41 | 2.355 | 34,8 | 3,7 | 20,0 | 41,1 | ADMISSION_TYPE, AGE | ADMISSION_WARD, AGE | AGE, ADMISSION_WARD |
| C43_C44 | 9.547 | 8,0 | 1,3 | 4,0 | 25,4 | ADMISSION_TYPE, ADMISSION_WARD | REGION, ADMISSION_TYPE | REGION, AGE |
| C45_C49 | 3.035 | 35,4 | 6,7 | 24,7 | 39,8 | ADMISSION_TYPE, AGE | ADMISSION_TYPE, ADMISSION_WARD | AGE, ADMISSION_WARD |
| C50 | 38.879 | 5,2 | 1,0 | 3,1 | 3,2 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_WARD, REGION | ADMISSION_WARD, AGE |
| C51_C58 | 23.091 | 29,3 | 3,4 | 14,3 | 14,7 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_WARD, ADMISSION_TYPE | ADMISSION_WARD, AGE |
| C60_C63 | 15.216 | 23,5 | 3,3 | 13,5 | 8,5 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, AGE | AGE, REGION |
| C64_C68 | 20.295 | 24,3 | 3,2 | 16,0 | 25,4 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, REGION | AGE, ADMISSION_WARD |
| C69_C72 | 6.753 | 58,6 | 6,0 | 28,3 | 45,6 | ADMISSION_TYPE, AGE | ADMISSION_SOURCE, ADMISSION_WARD | ADMISSION_WARD, AGE |
| C73_C75 | 11.007 | 8,9 | 1,7 | 5,8 | 10,6 | ADMISSION_TYPE, AGE | ADMISSION_WARD, AGE | AGE, ADMISSION_WARD |
| C76_C80 | 18.613 | 57,1 | 9,9 | 31,4 | 48,4 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, ADMISSION_WARD | AGE, ADMISSION_WARD |
| C81_C96 | 31.067 | 47,7 | 7,1 | 49,8 | 58,6 | ADMISSION_TYPE, AGE | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, AGE |
| C97 | 93 | 38,7 | 4,3 | 25,8 | 36,6 | -- | -- | -- |

#### Comparación con los egresos sin cáncer

La sección 1.5 del script vuelve a leer los seis archivos completos, aplica las mismas reglas de validez que a la cohorte y compara los egresos con diagnóstico principal C00-C97 con el resto (`15_cancer_vs_sin_cancer.csv`). La comparación principal usa solo adultos (18 años o más) sin diagnóstico principal obstétrico (O00-O99), porque los partos y la pediatría no son comparables con la hospitalización oncológica; los conteos de esa restricción están en `15_cancer_vs_sin_cancer_flujo.csv`. El consumo alto usa el mismo corte de peso GRD de la cohorte oncológica de entrenamiento. Los odds ratios del egreso con cáncer, calculados en esos adultos, se ajustan por grupo de edad quinquenal, sexo y previsión con una regresión logística sobre conteos agregados por celda (`15_cancer_vs_sin_cancer_or.csv`). Las secciones 1.5 a 1.7 se pueden correr solas con la etapa `comparacion`.

| Indicador | Cáncer (adultos no obstétricos) | Sin cáncer (adultos no obstétricos) | Cáncer (todas las edades) | Sin cáncer (todas las edades) |
|---|---|---|---|---|
| Egresos | 258.373 | 3.660.580 | 272.086 | 5.536.175 |
| Edad media | 62,0 | 57,5 | 59,3 | 43,9 |
| Mujeres (%) | 56,9 | 52,8 | 56,3 | 58,9 |
| Urgencia (%) | 33,9 | 60,3 | 33,9 | 52,1 |
| Muerte (%) | 5,7 | 4,1 | 5,5 | 2,8 |
| Severidad 3 (%) | 21,4 | 21,6 | 22,2 | 19,0 |
| Peso GRD medio | 1,35 | 1,09 | 1,39 | 0,95 |
| Consumo alto (%) | 32,8 | 21,0 | 33,6 | 16,2 |
| Estadía mediana (días) | 4 | 3 | 4 | 3 |

| Ajuste | Desenlace | Egresos | Cáncer (%) | Sin cáncer (%) | OR ajustado | IC 95 % |
|---|---|---:|---:|---:|---:|---|
| Edad, sexo y previsión | Muerte | 3.918.953 | 5,7 | 4,1 | 1,31 | 1,29 a 1,34 |
| Edad, sexo y previsión | Severidad 3 | 3.918.953 | 21,4 | 21,6 | 0,94 | 0,93 a 0,95 |
| Edad, sexo y previsión | Consumo alto | 3.918.953 | 32,8 | 21,0 | 1,76 | 1,75 a 1,78 |
| Lo anterior más el año | Muerte | 3.918.953 | 5,7 | 4,1 | 1,32 | 1,30 a 1,34 |
| Lo anterior más el año | Severidad 3 | 3.918.953 | 21,4 | 21,6 | 0,93 | 0,92 a 0,94 |
| Lo anterior más el año | Consumo alto | 3.918.953 | 32,8 | 21,0 | 1,76 | 1,74 a 1,77 |
| Lo anterior más el tipo de ingreso | Muerte | 3.918.953 | 5,7 | 4,1 | 2,28 | 2,24 a 2,33 |
| Lo anterior más el tipo de ingreso | Severidad 3 | 3.918.953 | 21,4 | 21,6 | 1,75 | 1,73 a 1,77 |
| Lo anterior más el tipo de ingreso | Consumo alto | 3.918.953 | 32,8 | 21,0 | 2,26 | 2,24 a 2,28 |
| Edad, sexo, previsión y año, solo ingresos electivos | Muerte | 1.607.814 | 0,9 | 0,2 | 3,72 | 3,50 a 3,96 |
| Edad, sexo, previsión y año, solo ingresos electivos | Severidad 3 | 1.607.814 | 9,2 | 3,6 | 2,58 | 2,53 a 2,63 |
| Edad, sexo, previsión y año, solo ingresos electivos | Consumo alto | 1.607.814 | 23,8 | 12,5 | 2,05 | 2,03 a 2,08 |
| Edad, sexo, previsión y año, solo ingresos de urgencia | Muerte | 2.295.315 | 14,9 | 6,7 | 2,18 | 2,14 a 2,22 |
| Edad, sexo, previsión y año, solo ingresos de urgencia | Severidad 3 | 2.295.315 | 45,4 | 33,4 | 1,47 | 1,45 a 1,49 |
| Edad, sexo, previsión y año, solo ingresos de urgencia | Consumo alto | 2.295.315 | 50,5 | 26,7 | 2,64 | 2,61 a 2,68 |

Al ajustar por el tipo de ingreso, el odds ratio de la severidad 3 pasa de menor que 1 a mayor que 1: los egresos con cáncer tienen menos ingresos de urgencia que el resto, y los ingresos de urgencia tienen más severidad en ambos grupos.

Egresos válidos de todas las edades con cáncer solo entre los diagnósticos secundarios (`15_cancer_secundario.csv`):

| Grupo | Egresos | Muertes | Muerte (%) |
|---|---:|---:|---:|
| Cáncer como diagnóstico principal (la cohorte) | 272.086 | 14.882 | 5,5 |
| Cáncer solo entre los diagnósticos secundarios | 226.517 | 15.493 | 6,8 |
| ... con diagnóstico principal distinto de una sesión de tratamiento (Z51) | 149.584 | 15.451 | 10,3 |
| ... con una sesión de tratamiento (Z51) como diagnóstico principal | 76.933 | 42 | 0,1 |

#### Ingreso de urgencia y muerte hospitalaria

La sección 1.6 ajusta una regresión logística sin penalización sobre la cohorte, con los once atributos, para reportar el odds ratio del ingreso de urgencia frente al electivo (`16_or_urgencia_muerte.csv`). La tabla `16_or_urgencia_muerte_variantes.csv` repite la estimación en subconjuntos de la cohorte y en un modelo sin la procedencia ni la sala de ingreso, que están muy asociadas al tipo de ingreso, con el intervalo de Wald y el intervalo robusto por hospital (paquete sandwich), porque los egresos de un mismo hospital no son independientes. Los coeficientes de la regresión penalizada (`06_odds_ratios_LR.csv`) están encogidos y no tienen intervalo, por lo que no se usan para este odds ratio.

| Variante | Egresos | Muerte en urgencia (%) | Muerte en electivos (%) | OR ajustado | IC 95 % | IC 95 % robusto por hospital |
|---|---:|---:|---:|---:|---|---|
| Cohorte completa, once atributos | 272.086 | 14,4 | 0,9 | 8,72 | 8,04 a 9,45 | 7,09 a 10,72 |
| Egresos sin metástasis (C77-C79) | 229.876 | 11,9 | 0,7 | 7,42 | 6,72 a 8,19 | 5,92 a 9,30 |
| Egresos sin metástasis ni código de cuidados paliativos (Z51.5) | 225.539 | 11,4 | 0,7 | 7,42 | 6,70 a 8,22 | 5,94 a 9,27 |
| Cohorte completa, sin procedencia ni sala de ingreso en el modelo | 272.086 | 14,4 | 0,9 | 14,92 | 14,12 a 15,78 | 12,20 a 18,26 |
| Adultos (18 años o más) | 258.373 | 14,9 | 0,9 | 9,03 | 8,32 a 9,80 | 7,33 a 11,12 |

Marcadores de enfermedad avanzada entre los diagnósticos secundarios (`16_marcadores_enfermedad_avanzada.csv`):

| Marcador | Egresos con el marcador (%) | Muertes con el marcador (%) | Muerte entre los egresos con el marcador (%) |
|---|---:|---:|---:|
| Metástasis (C77-C79) | 15,5 | 38,0 | 13,4 |
| Código de cuidados paliativos (Z51.5) | 3,0 | 10,7 | 19,7 |

#### Reingreso por urgencia (2022-2024)

La sección 1.7 sigue a cada paciente entre 2022 y 2024, años que comparten identificador (se llama `CIP_ENCRIPTADO` en 2022 y 2023 e `ID_BENEFICIARIO` en 2024). El egreso índice es un egreso con cáncer de un paciente vivo al alta. El reingreso por urgencia es la siguiente hospitalización del mismo paciente, en cualquier hospital y por cualquier diagnóstico, con ingreso de urgencia entre 1 y 30 (o 90) días después del alta. Solo se usan los egresos índice con el seguimiento completo. Las comorbilidades salen de los diagnósticos secundarios del egreso índice: diabetes (E10-E14), hipertensión (I10-I15), insuficiencia cardíaca (I50), enfermedad renal crónica (N18), EPOC (J44), obesidad (E66) y metástasis (C77-C79).

| Paso | Egresos |
|---|---:|
| egresos 2022-2024 | 3.058.239 |
| egresos con cáncer | 151.722 |
| con identificador y fechas válidas | 151.705 |
| paciente vivo al alta y edad válida (egresos índice) | 143.655 |
| pacientes distintos | 104.132 |
| con 30 días de seguimiento | 139.216 |
| con 90 días de seguimiento | 130.771 |

Reingreso por tipo de ingreso del egreso índice, grupo de cáncer, número de condiciones crónicas y cada condición (`17_reingreso_urgencia.csv`):

| Estrato | Nivel | Egresos índice (30 días) | Reingreso 30 días (%) | Reingreso 90 días (%) | Días hasta el reingreso (mediana) | Muerte en el reingreso a 30 días (%) |
|---|---|---:|---:|---:|---:|---:|
| todos | todos | 139.216 | 8,3 | 14,6 | 25 | 12,6 |
| tipo_ingreso_indice | ELECTIVE | 98.302 | 5,5 | 10,1 | 27 | 7,2 |
| tipo_ingreso_indice | EMERGENCY | 40.691 | 15,3 | 25,3 | 23 | 17,2 |
| grupo_cancer | C00_C14 | 1.902 | 7,3 | 14,0 | 29 | 13,0 |
| grupo_cancer | C15_C26 | 37.748 | 8,8 | 15,5 | 25 | 12,7 |
| grupo_cancer | C30_C39 | 5.915 | 9,5 | 16,6 | 25 | 26,6 |
| grupo_cancer | C40_C41 | 1.252 | 16,4 | 31,1 | 28 | 8,8 |
| grupo_cancer | C43_C44 | 4.727 | 2,6 | 4,9 | 29 | 8,2 |
| grupo_cancer | C45_C49 | 1.603 | 10,9 | 21,1 | 29 | 12,6 |
| grupo_cancer | C50 | 21.454 | 2,0 | 3,8 | 29 | 6,1 |
| grupo_cancer | C51_C58 | 11.973 | 10,2 | 16,4 | 20 | 9,5 |
| grupo_cancer | C60_C63 | 8.082 | 6,2 | 10,4 | 23 | 9,6 |
| grupo_cancer | C64_C68 | 11.060 | 6,9 | 12,5 | 25 | 8,9 |
| grupo_cancer | C69_C72 | 3.068 | 13,2 | 24,8 | 27 | 11,4 |
| grupo_cancer | C73_C75 | 6.202 | 3,1 | 4,9 | 18 | 10,3 |
| grupo_cancer | C76_C80 | 8.976 | 12,3 | 20,1 | 22 | 21,0 |
| grupo_cancer | C81_C96 | 15.191 | 16,1 | 28,7 | 26 | 10,8 |
| grupo_cancer | C97 | 63 | 3,2 | 11,7 | 46 | 0,0 |
| n_condiciones_cronicas | 0 | 67.006 | 8,5 | 15,1 | 25 | 11,2 |
| n_condiciones_cronicas | 1 | 39.546 | 7,8 | 13,6 | 24 | 13,5 |
| n_condiciones_cronicas | 2+ | 32.664 | 8,5 | 14,6 | 24 | 14,5 |
| DIABETES | si | 29.516 | 8,5 | 14,8 | 25 | 14,0 |
| DIABETES | no | 109.700 | 8,3 | 14,5 | 25 | 12,2 |
| HYPERTENSION | si | 58.506 | 7,8 | 13,6 | 24 | 14,2 |
| HYPERTENSION | no | 80.710 | 8,7 | 15,3 | 25 | 11,5 |
| HEART_FAILURE | si | 2.959 | 11,2 | 18,6 | 24 | 17,6 |
| HEART_FAILURE | no | 136.257 | 8,3 | 14,5 | 25 | 12,4 |
| CHRONIC_KIDNEY_DISEASE | si | 5.979 | 11,9 | 19,9 | 23 | 18,4 |
| CHRONIC_KIDNEY_DISEASE | no | 133.237 | 8,2 | 14,3 | 25 | 12,2 |
| COPD | si | 4.147 | 9,3 | 16,2 | 25 | 19,7 |
| COPD | no | 135.069 | 8,3 | 14,5 | 25 | 12,3 |
| OBESITY | si | 12.381 | 8,3 | 13,9 | 22 | 9,6 |
| OBESITY | no | 126.835 | 8,3 | 14,6 | 25 | 12,9 |
| METASTASIS | si | 19.670 | 11,5 | 18,9 | 23 | 22,7 |
| METASTASIS | no | 119.546 | 7,8 | 13,9 | 25 | 10,1 |

El porcentaje acumulado de egresos índice con reingreso por urgencia, día a día hasta los 90 días, está en `17_reingreso_curva.csv` (todos los egresos, por tipo de ingreso del egreso índice y por número de condiciones crónicas; solo egresos con 90 días de seguimiento).

Odds ratios del reingreso por urgencia a 30 días, ajustados por grupo de edad, sexo, tipo de ingreso, grupo de cáncer y cada condición (`17_reingreso_urgencia_or.csv`, que trae también los de edad, sexo y grupo de cáncer). Como un paciente aporta varios egresos índice, la tabla trae el intervalo de Wald y el intervalo robusto por paciente.

| Término | OR ajustado | IC 95 % | IC 95 % robusto por paciente |
|---|---:|---|---|
| `TIPOEMERGENCY` | 2,42 | 2,32 a 2,52 | 2,31 a 2,53 |
| `DIABETESTRUE` | 1,10 | 1,04 a 1,16 | 1,04 a 1,16 |
| `HYPERTENSIONTRUE` | 1,01 | 0,96 a 1,06 | 0,96 a 1,06 |
| `HEART_FAILURETRUE` | 1,09 | 0,97 a 1,24 | 0,96 a 1,25 |
| `CHRONIC_KIDNEY_DISEASETRUE` | 1,33 | 1,22 a 1,45 | 1,22 a 1,45 |
| `COPDTRUE` | 1,07 | 0,95 a 1,19 | 0,95 a 1,20 |
| `OBESITYTRUE` | 1,01 | 0,94 a 1,08 | 0,94 a 1,09 |
| `METASTASISTRUE` | 1,25 | 1,19 a 1,32 | 1,18 a 1,33 |

El mismo modelo ajustado por separado en adultos y en menores de 18 años (`17_reingreso_urgencia_or_edad.csv`; las filas `edad` y `edad_y_tipo_ingreso_indice` de `17_reingreso_urgencia.csv` traen los porcentajes de cada grupo):

| Edad | Egresos índice | Pacientes | Reingreso 30 días (%) | Tras ingreso electivo (%) | Tras ingreso de urgencia (%) | OR del ingreso de urgencia | IC 95 % robusto por paciente |
|---|---:|---:|---:|---:|---:|---:|---|
| 18 años o más | 132.319 | 98.750 | 7,5 | 4,7 | 14,5 | 2,62 | 2,49 a 2,75 |
| Menores de 18 años | 6.674 | 2.363 | 24,0 | 21,6 | 28,9 | 1,43 | 1,26 a 1,62 |

Ingresos de urgencia por cáncer con fecha de ingreso en 2023 o 2024 (34.505 ingresos de 28.757 pacientes, con 5.065 muertes) según si el paciente tuvo un egreso anterior en los 365 días previos (`17_urgencia_hospitalizacion_previa.csv`). Un egreso anterior es el que tiene fecha de alta previa al día del ingreso. La segunda definición incluye los episodios ambulatorios y las sesiones de tratamiento que registran los archivos. El odds ratio de muerte hospitalaria compara a los pacientes con egreso previo con los que no lo tienen, ajustado por grupo de edad, sexo, grupo de cáncer y metástasis.

| Egreso previo | Sin egreso previo (%) | Muertes sin egreso previo (%) | Muerte sin egreso previo (%) | Muerte con egreso previo (%) | OR con egreso previo | IC 95 % robusto por paciente |
|---|---:|---:|---:|---:|---:|---|
| Con cáncer como diagnóstico principal | 76,0 | 71,0 | 13,7 | 17,7 | 1,49 | 1,39 a 1,60 |
| Con un código de cáncer en cualquier diagnóstico | 70,1 | 62,9 | 13,2 | 18,2 | 1,59 | 1,49 a 1,70 |

#### Sensibilidad sin pandemia

El modelo elegido, reentrenado sin 2020 ni 2021 y evaluado en 2024 (`13_sensibilidad_pandemia_metricas_*.csv`). La importancia SHAP de esa versión está en `13_sensibilidad_pandemia_shap_*.csv`.

| Desenlace | Episodios de entrenamiento | F1 | AUC | AUPRC | Brier | F1 del modelo principal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mortalidad | 142.850 | 0,322 | 0,866 | 0,232 | 0,0458 | 0,322 |
| Severidad | 142.850 | 0,559 | 0,786 | 0,580 | 0,1417 | 0,554 |
| Consumo | 142.850 | 0,589 | 0,775 | 0,645 | 0,1726 | 0,583 |

#### Figuras del manuscrito

La sección 1.8 del script dibuja las tres figuras de resultados del manuscrito solo a partir de las tablas, en EPS y PNG (`Resultados_R/figuras/`): `fig2_shap_importance` (porcentaje de la importancia SHAP de cada atributo en cada desenlace, tablas `07_*`), `fig3_shap_profiles` (contribución SHAP media a la clase más alta de cada desenlace por categoría de los atributos seleccionados, tablas `08_*`; los valores dibujados quedan en `08_perfiles_figura.csv`) y `fig4_readmission_curve` (porcentaje acumulado de egresos índice con reingreso por urgencia, `17_reingreso_curva.csv`). Se puede correr sola con `Rscript grd_oncologia.R datos_grd Resultados_R figuras`.

#### Comprobaciones de la selección

Cada comprobación usa la configuración elegida del XGBoost y la misma regla de selección (entre las cinco primeras y al menos 5 % de la importancia). Las dos primeras usan el modelo final; las demás reajustan el modelo. Entre paréntesis va el porcentaje de la importancia SHAP de cada atributo seleccionado (`18_comprobaciones_seleccion_*.csv`); el AUC es el de los egresos de 2024 de cada comprobación (`18_comprobaciones_metricas_*.csv`).

| Desenlace | Comprobación | Episodios de entrenamiento | Episodios de 2024 | AUC | Atributos seleccionados |
|---|---|---:|---:|---:|---|
| Mortalidad | Selección principal (5.000 egresos de 2024) | -- | -- | -- | ADMISSION_TYPE (54,4), ADMISSION_WARD (13,0), CANCER_GROUP (12,3), AGE (8,3), ADMISSION_SOURCE (7,8) |
| Mortalidad | SHAP sobre todos los egresos de 2024 | 216.978 | 55.108 | 0,866 | ADMISSION_TYPE (54,5), ADMISSION_WARD (12,9), CANCER_GROUP (12,3), AGE (8,2), ADMISSION_SOURCE (8,0) |
| Mortalidad | Sin pacientes con egresos en 2022 o 2023 | 216.978 | 46.057 | 0,870 | ADMISSION_TYPE (54,5), ADMISSION_WARD (12,9), CANCER_GROUP (12,5), ADMISSION_SOURCE (8,0), AGE (8,0) |
| Mortalidad | Solo adultos (18 años o más) | 205.756 | 52.617 | 0,865 | ADMISSION_TYPE (55,5), ADMISSION_WARD (13,3), CANCER_GROUP (12,9), ADMISSION_SOURCE (7,4), AGE (6,8) |
| Mortalidad | Sin el grupo de cáncer como atributo | 216.978 | 55.108 | 0,856 | ADMISSION_TYPE (57,8), ADMISSION_WARD (16,5), AGE (10,7), ADMISSION_SOURCE (7,4) |
| Mortalidad | Con el hospital como atributo adicional | 216.978 | 55.108 | 0,868 | ADMISSION_TYPE (55,7), ADMISSION_WARD (12,3), CANCER_GROUP (10,9), ADMISSION_SOURCE (8,1), AGE (7,8) |
| Severidad | Selección principal (5.000 egresos de 2024) | -- | -- | -- | ADMISSION_TYPE (29,5), ADMISSION_WARD (23,3), CANCER_GROUP (17,3), ADMISSION_SOURCE (8,5), REGION (8,2) |
| Severidad | SHAP sobre todos los egresos de 2024 | 216.978 | 55.108 | 0,785 | ADMISSION_TYPE (29,4), ADMISSION_WARD (23,4), CANCER_GROUP (17,4), ADMISSION_SOURCE (8,5), REGION (7,9) |
| Severidad | Sin pacientes con egresos en 2022 o 2023 | 216.978 | 46.057 | 0,789 | ADMISSION_TYPE (29,6), ADMISSION_WARD (23,1), CANCER_GROUP (17,4), ADMISSION_SOURCE (8,6), REGION (7,9) |
| Severidad | Solo adultos (18 años o más) | 205.756 | 52.617 | 0,786 | ADMISSION_TYPE (30,7), ADMISSION_WARD (22,5), CANCER_GROUP (17,5), ADMISSION_SOURCE (8,6), REGION (8,0) |
| Severidad | Sin el grupo de cáncer como atributo | 216.978 | 55.108 | 0,753 | ADMISSION_TYPE (36,7), ADMISSION_WARD (28,1), REGION (8,6), ADMISSION_SOURCE (8,2), AGE (6,3) |
| Severidad | Con el hospital como atributo adicional | 216.978 | 55.108 | 0,801 | ADMISSION_TYPE (27,5), ADMISSION_WARD (21,8), CANCER_GROUP (16,1), HOSPITAL (13,6), ADMISSION_SOURCE (9,1) |
| Severidad | Sin los episodios de severidad 0 (tres clases) | 189.386 | 46.303 | 0,742 | ADMISSION_TYPE (31,2), CANCER_GROUP (19,5), ADMISSION_WARD (17,6), AGE (8,2), REGION (8,0) |
| Consumo | Selección principal (5.000 egresos de 2024) | -- | -- | -- | CANCER_GROUP (49,4), ADMISSION_WARD (13,5), ADMISSION_TYPE (12,1), AGE (7,7), REGION (5,7) |
| Consumo | SHAP sobre todos los egresos de 2024 | 216.978 | 55.108 | 0,774 | CANCER_GROUP (49,7), ADMISSION_WARD (13,5), ADMISSION_TYPE (12,0), AGE (7,6), REGION (5,7) |
| Consumo | Sin pacientes con egresos en 2022 o 2023 | 216.978 | 46.057 | 0,775 | CANCER_GROUP (50,0), ADMISSION_WARD (13,2), ADMISSION_TYPE (11,9), AGE (7,6), REGION (5,7) |
| Consumo | Solo adultos (18 años o más) | 205.756 | 52.617 | 0,772 | CANCER_GROUP (49,8), ADMISSION_WARD (12,9), ADMISSION_TYPE (12,0), AGE (7,1), REGION (5,8) |
| Consumo | Sin el grupo de cáncer como atributo | 216.978 | 55.108 | 0,700 | ADMISSION_WARD (26,8), ADMISSION_TYPE (26,2), AGE (12,9), SEX (10,6), REGION (8,2) |
| Consumo | Con el hospital como atributo adicional | 216.978 | 55.108 | 0,792 | CANCER_GROUP (47,2), HOSPITAL (12,8), ADMISSION_WARD (11,8), ADMISSION_TYPE (11,2), AGE (6,4) |

#### Comparación con la importancia por permutación

La importancia por permutación de cada atributo es el aumento medio de la pérdida logarítmica en 10.000 egresos de 2024 al permutar juntas todas sus columnas (cinco permutaciones), en los tres modelos finales. La tabla muestra el lugar de cada atributo según SHAP (XGBoost) y según la permutación en cada modelo (`19_comparacion_metodos_*.csv`); el resumen con la correlación de Spearman está en `19_comparacion_metodos_resumen_*.csv`.

| Desenlace | Atributo | SHAP (%) | Seleccionado | Lugar SHAP | Lugar permutación LR | Lugar permutación RF | Lugar permutación XGBoost |
|---|---|---:|---|---:|---:|---:|---:|
| Mortalidad | `ADMISSION_TYPE` | 54,4 | sí | 1 | 1 | 1 | 1 |
| Mortalidad | `ADMISSION_WARD` | 13,0 | sí | 2 | 2 | 2 | 2 |
| Mortalidad | `CANCER_GROUP` | 12,3 | sí | 3 | 4 | 4 | 4 |
| Mortalidad | `AGE` | 8,3 | sí | 4 | 3 | 5 | 3 |
| Mortalidad | `ADMISSION_SOURCE` | 7,8 | sí | 5 | 5 | 3 | 5 |
| Mortalidad | `REGION` | 1,7 | no | 6 | 6 | 6 | 6 |
| Mortalidad | `HEALTH_SERVICE_ZONE` | 1,1 | no | 7 | 8 | 9 | 8 |
| Mortalidad | `INSURANCE` | 0,5 | no | 8 | 7 | 8 | 7 |
| Mortalidad | `SEX` | 0,5 | no | 9 | 10 | 7 | 11 |
| Mortalidad | `FOREIGN` | 0,2 | no | 10 | 9 | 10 | 9 |
| Mortalidad | `INDIGENOUS` | 0,1 | no | 11 | 11 | 11 | 10 |
| Severidad | `ADMISSION_TYPE` | 29,5 | sí | 1 | 1 | 1 | 2 |
| Severidad | `ADMISSION_WARD` | 23,3 | sí | 2 | 2 | 2 | 1 |
| Severidad | `CANCER_GROUP` | 17,3 | sí | 3 | 3 | 3 | 3 |
| Severidad | `ADMISSION_SOURCE` | 8,5 | sí | 4 | 4 | 4 | 4 |
| Severidad | `REGION` | 8,2 | sí | 5 | 5 | 5 | 5 |
| Severidad | `AGE` | 5,3 | no | 6 | 7 | 6 | 6 |
| Severidad | `HEALTH_SERVICE_ZONE` | 4,7 | no | 7 | 6 | 7 | 7 |
| Severidad | `INSURANCE` | 1,7 | no | 8 | 8 | 9 | 8 |
| Severidad | `SEX` | 1,2 | no | 9 | 9 | 8 | 9 |
| Severidad | `FOREIGN` | 0,2 | no | 10 | 11 | 11 | 11 |
| Severidad | `INDIGENOUS` | 0,2 | no | 11 | 10 | 10 | 10 |
| Consumo | `CANCER_GROUP` | 49,4 | sí | 1 | 1 | 1 | 1 |
| Consumo | `ADMISSION_WARD` | 13,5 | sí | 2 | 2 | 2 | 2 |
| Consumo | `ADMISSION_TYPE` | 12,1 | sí | 3 | 3 | 3 | 3 |
| Consumo | `AGE` | 7,7 | sí | 4 | 9 | 4 | 4 |
| Consumo | `REGION` | 5,7 | sí | 5 | 4 | 6 | 5 |
| Consumo | `HEALTH_SERVICE_ZONE` | 3,8 | no | 6 | 6 | 8 | 7 |
| Consumo | `ADMISSION_SOURCE` | 3,3 | no | 7 | 5 | 5 | 6 |
| Consumo | `SEX` | 2,2 | no | 8 | 7 | 7 | 8 |
| Consumo | `INSURANCE` | 1,8 | no | 9 | 8 | 9 | 9 |
| Consumo | `FOREIGN` | 0,4 | no | 10 | 11 | 11 | 11 |
| Consumo | `INDIGENOUS` | 0,1 | no | 11 | 10 | 10 | 10 |

| Desenlace | Modelo | Spearman con SHAP | Seleccionados por SHAP entre los cinco primeros por permutación |
|---|---|---:|---:|
| Mortalidad | LR | 0,97 | 5 de 5 |
| Mortalidad | RF | 0,94 | 5 de 5 |
| Mortalidad | XGB | 0,95 | 5 de 5 |
| Severidad | LR | 0,98 | 5 de 5 |
| Severidad | RF | 0,98 | 5 de 5 |
| Severidad | XGB | 0,98 | 5 de 5 |
| Consumo | LR | 0,85 | 4 de 5 |
| Consumo | RF | 0,95 | 4 de 5 |
| Consumo | XGB | 0,98 | 5 de 5 |

---

### Licencia

MIT, como indica [`LICENSE`](LICENSE). Los archivos GRD son de Fonasa y conservan sus propios términos.

---

<a id="english"></a>

## English

R code that characterises cancer patients in the public FONASA DRG (GRD) hospital discharge records (2019-2024) through feature selection. Using information available at admission, the pipeline selects the attributes associated with three outcomes (in-hospital mortality, IR-GRD severity level and resource-use tercile from the DRG weight) with supervised models and SHAP values. The models are used only to rank the attributes.

The code retrains the undergraduate thesis of Branco García ([BrancoGarciaS/Branco-Garcia-Tesis-](https://github.com/BrancoGarciaS/Branco-Garcia-Tesis-)) with three design changes with respect to the original notebooks:

1. The cohort includes only discharges with a main diagnosis between C00 and C97, as the thesis proposal states. The original code trained on cancer episodes together with an equal number of non-cancer controls.
2. Attributes are only data known at admission. The original code used length of stay, number of procedures, procedure type and comorbidities, which are recorded at discharge and feed the IR-GRD grouper.
3. Validation is temporal, with training from 2019 to 2023 and testing on 2024, as the proposal states. The original code split the data at random.

---

### Contents

```
OncoGRDCL_code/
├── LICENSE
├── README.md
├── grd_oncologia.R          full pipeline: cohort, models, 2024 test and SHAP
└── Resultados_R/
    ├── tablas/              tables 01 to 19 of the run described in Results
    ├── figuras/             figures 01 to 06 of that run and figures 2 to 4 of the manuscript (EPS and PNG)
    └── modelos/             summary of each cross-validation (cv_*.rds)
```

`grd_oncologia.R` has five sections, each with its own comment band:

1. **Cohort preparation.** Reads the six files, filters the main diagnosis, builds the outcomes and recodes the attributes with Branco's tables. Unknown values are kept as an `UNKNOWN` category; only episodes without a valid outcome or with an impossible age are excluded, and each exclusion is counted in `01_flujo_cohorte.csv`.
2. **Attributes and proxy variables.** Builds a full one-hot encoding, without a reference category, so that no level is left out of the stratified SHAP analysis. An attribute is dropped if its Cramér's V or Spearman correlation with the outcome is above 0.8, or if its univariate AUC is above 0.90 (proposal criteria).
3. **Cross-validation.** Uses five folds grouped by patient and the search space of Table 7 of the proposal for logistic regression (glmnet), random forest (ranger) and XGBoost. Within each model it keeps the configuration with the highest mean F1, discarding those with a standard deviation above 0.10. Between models, if the F1 difference is below 0.03, the lowest Brier score decides, then the highest AUPRC and then the highest AUC.
4. **Final models and 2024 test.** Refits each model on the full training set, evaluates it on 2024 with bootstrap intervals from 500 resamples and checks the success criteria of the proposal.
5. **Explainability.** Computes the global SHAP importance averaged over all the classes of each outcome and selects the variables that rank among the first five with at least 5% of the importance. It also computes the profile of each variable by level (for the highest class), the five strongest interactions, 50 local cases, the stability of the selection over 20 bootstrap replicates, submodels by cancer group and by stratum when one variable holds more than 30% of the importance, and a sensitivity analysis that trains without 2020 and 2021. The selection is contrasted with variants of the cohort and of the attributes (all the 2024 discharges, adults only, without the cancer group, with the hospital as an attribute, and severity without code 0) and with the permutation importance in the three final models.
6. **Complementary analyses (sections 1.5 to 1.7 of the script).** Compares adult discharges with and without cancer, estimates the odds ratio of emergency admission for in-hospital death with an unpenalised regression, and measures emergency readmission at 30 and 90 days between 2022 and 2024. These analyses use the secondary diagnoses to flag metastasis, palliative care and chronic conditions, and report intervals with standard errors clustered by hospital or by patient.

The code departs from the proposal in three points, each justified in the script comments:

- The mortality class imbalance is handled with the decision threshold that maximises F1 on the out-of-fold probabilities, instead of class weights or SMOTE, because weighting and oversampling distort the probabilities and the Brier score.
- In XGBoost the number of trees is set by early stopping (at most 2000, patience 50) on 10% of the patients of the training fold.
- SHAP is always computed on XGBoost, with exact TreeSHAP. For a random forest of 500 trees without a depth limit, TreeSHAP is not feasible: in a test, the interactions of 40 episodes on a forest of 100 trees of depth 10 took more than 20 minutes. For logistic regression, the script saves the odds ratios in `06_odds_ratios_LR.csv`, with the reference categories listed in `06_referencias_LR.csv`.

---

### Requirements

R 4.2 or later and six CRAN packages:

```r
install.packages(c("data.table", "glmnet", "ranger", "xgboost", "ggplot2", "sandwich"))
```

The script calls the system tools `iconv` and `awk` to convert the encoding of each year and to drop malformed rows, so it targets Linux or macOS. The code was tested with R 4.4 and R 4.5, with xgboost 3.4.2, on Linux.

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

The optional third argument runs a single stage: `preparacion` (section 1), `comparacion` (only sections 1.5 to 1.7, after `preparacion`), `reingreso` (only 1.7), `modelos` (sections 2 to 4), `shap` (section 5), `figuras` (only section 1.8, which draws figures 2 to 4 of the manuscript from the tables) or `todo` (default). The script saves checkpoints in `Resultados_R/modelos/` (per fold in the random forest and XGBoost, per final model, per bootstrap replicate and per stratum), and if a run stops, running it again continues from the last saved checkpoint. The `cv_*.rds` files in the repository summarise each cross-validation; with them, a new run skips the cross-validation and starts with the final models.

With 2 cores, the random forest cross-validation for mortality, which ran without interruption, took 84 minutes; logistic regression took 1.8 minutes and XGBoost 4.4 minutes. For a quick end-to-end test, `GRD_PRUEBA=1 Rscript grd_oncologia.R datos_grd salida_prueba` uses a subsample of 4,000 training and 1,500 test episodes.

---

### Results

This section reports the run of 2 January 2027, with the DRG files downloaded by Manuel Villalobos Cid. Every figure comes from a file in `Resultados_R/tablas/`, named in each table. The cross-validation is taken from the `cv_*.rds` summaries (run of 6 and 7 December 2026) and the final models are refitted with the selected configuration.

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
| Mortality | 0 | 94.0% | 94.3% | 94.8% | 94.9% | 94.7% | 94.5% |
| Mortality | 1 | 6.0% | 5.7% | 5.2% | 5.1% | 5.3% | 5.5% |
| Severity | 0 | 12.4% | 7.9% | 11.7% | 14.1% | 15.9% | 16.0% |
| Severity | 1 | 38.0% | 37.2% | 35.4% | 32.7% | 29.2% | 28.6% |
| Severity | 2 | 30.6% | 32.5% | 31.5% | 30.8% | 32.0% | 31.2% |
| Severity | 3 | 19.1% | 22.4% | 21.4% | 22.4% | 22.9% | 24.2% |
| Resource use | 0 | 37.4% | 31.6% | 31.9% | 33.1% | 33.5% | 33.6% |
| Resource use | 1 | 32.9% | 34.2% | 34.0% | 33.3% | 32.5% | 30.9% |
| Resource use | 2 | 29.8% | 34.2% | 34.0% | 33.6% | 34.1% | 35.5% |

#### Coding by year

The grouper assigns the severity level from the coded diagnoses, so the trend of severity is read together with the trend of coding (`02_codificacion_por_anio.csv`). The secondary diagnoses are not attributes of the models.

| Year | Discharges | Hospitals | Severity 3 (%) | Severity 0 (%) | Secondary diagnoses (mean) | No secondary diagnoses (%) | Metastasis (%) | Palliative code (%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2019 | 46,240 | 65 | 19.1 | 12.4 | 4.14 | 14.1 | 14.8 | 3.8 |
| 2020 | 35,293 | 65 | 22.4 | 7.9 | 4.43 | 12.9 | 16.1 | 3.8 |
| 2021 | 38,835 | 65 | 21.4 | 11.7 | 4.52 | 12.5 | 15.5 | 3.0 |
| 2022 | 44,826 | 65 | 22.4 | 14.1 | 4.73 | 12.4 | 15.1 | 2.3 |
| 2023 | 51,784 | 68 | 22.9 | 15.9 | 5.07 | 11.4 | 15.5 | 2.5 |
| 2024 | 55,108 | 72 | 24.2 | 16.0 | 5.46 | 9.9 | 16.1 | 2.8 |

#### Proxy variables

None of the 11 attributes meets the proxy criteria for any outcome (0 attributes dropped, `03_chequeo_proxies.csv`). The highest univariate AUC is 0.792 for mortality (`ADMISSION_TYPE`), 0.651 for severity (`CANCER_GROUP`) and 0.706 for resource use (`CANCER_GROUP`).

#### Cross-validation

Best configuration of each model over the five folds (`04_cv_MORTALIDAD.csv`, `04_cv_SEVERIDAD.csv` and `04_cv_CONSUMO.csv`). For logistic regression, glmnet has no `C` parameter: the script converts it into `lambda = 1 / (C * n)`, with `alpha = 1` for the L1 penalty and `alpha = 0` for L2. For severity and resource use, F1 is the macro F1 over the classes.

| Outcome | Model | Best configuration | Mean F1 (SD) | AUC | AUPRC | Brier |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Mortality | Logistic regression | `penalty=l1;C=0.1` | 0.316 (0.007) | 0.858 | 0.230 | 0.0456 |
| Mortality | Random forest | `num.trees=500;max.depth=20;min.node.size=10` | 0.321 (0.009) | 0.862 | 0.234 | 0.0455 |
| Mortality | XGBoost | `learning_rate=0.01;max_depth=6` | 0.322 (0.008) | 0.863 | 0.235 | 0.0454 |
| Severity | Logistic regression | `penalty=l1;C=0.1` | 0.517 (0.003) | 0.746 | 0.524 | 0.1497 |
| Severity | Random forest | `num.trees=500;max.depth=None;min.node.size=10` | 0.550 (0.002) | 0.766 | 0.561 | 0.1435 |
| Severity | XGBoost | `learning_rate=0.3;max_depth=6` | 0.550 (0.002) | 0.766 | 0.562 | 0.1432 |
| Resource use | Logistic regression | `penalty=l1;C=1` | 0.544 (0.002) | 0.734 | 0.587 | 0.1846 |
| Resource use | Random forest | `num.trees=500;max.depth=None;min.node.size=10` | 0.586 (0.002) | 0.770 | 0.640 | 0.1739 |
| Resource use | XGBoost | `learning_rate=0.1;max_depth=6` | 0.585 (0.002) | 0.770 | 0.640 | 0.1737 |

In XGBoost, the configurations with learning rate 0.01 that on average reached the cap of 2000 trees, or stayed less than 10 trees below it, were `learning_rate=0.01;max_depth=6`, `learning_rate=0.01;max_depth=3` for severity and `learning_rate=0.01;max_depth=6`, `learning_rate=0.01;max_depth=3` for resource use; these configurations could improve with more trees, but none of them was selected.

#### 2024 test

Models refitted on the full training set (`05_prueba_2024_*.csv`). The asterisk marks the model chosen by the cross-validation selection rule. For mortality, the lift is the AUPRC divided by the 2024 mortality rate (5.51%). For severity and resource use, the class is assigned by the highest probability (argmax), AUC and AUPRC are averages weighted by class frequency, and the lift divides that AUPRC by the sum of the squared class proportions, which is the weighted AUPRC of a random classifier.

| Outcome | Model | Threshold | F1 (95% CI) | AUC (95% CI) | AUPRC (95% CI) | Lift | Brier |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mortality | Logistic regression | 0.146 | 0.317 (0.305 to 0.329) | 0.858 (0.853 to 0.864) | 0.230 (0.218 to 0.243) | 4.18 | 0.0460 |
| Mortality | Random forest | 0.166 | 0.318 (0.306 to 0.329) | 0.863 (0.858 to 0.869) | 0.233 (0.221 to 0.246) | 4.23 | 0.0458 |
| Mortality | XGBoost * | 0.167 | 0.322 (0.310 to 0.334) | 0.866 (0.861 to 0.871) | 0.236 (0.224 to 0.248) | 4.28 | 0.0457 |
| Severity | Logistic regression | argmax | 0.520 (0.515 to 0.524) | 0.770 (0.767 to 0.772) | 0.547 (0.543 to 0.551) | 2.08 | 0.1475 |
| Severity | Random forest | argmax | 0.551 (0.546 to 0.554) | 0.784 (0.781 to 0.786) | 0.577 (0.573 to 0.582) | 2.19 | 0.1433 |
| Severity | XGBoost * | argmax | 0.554 (0.550 to 0.558) | 0.785 (0.782 to 0.788) | 0.577 (0.573 to 0.582) | 2.19 | 0.1428 |
| Resource use | Logistic regression | argmax | 0.553 (0.549 to 0.557) | 0.747 (0.743 to 0.750) | 0.605 (0.600 to 0.610) | 1.81 | 0.1813 |
| Resource use | Random forest | argmax | 0.586 (0.582 to 0.590) | 0.773 (0.770 to 0.776) | 0.644 (0.639 to 0.648) | 1.92 | 0.1732 |
| Resource use | XGBoost * | argmax | 0.583 (0.579 to 0.587) | 0.774 (0.771 to 0.778) | 0.646 (0.641 to 0.650) | 1.93 | 0.1727 |

#### Success criteria of the proposal

Chosen model for each outcome (`05_criterios_exito_2024.csv`):

| Outcome | Model | F1 > 0.60 | Lift > 3 | AUC > 0.75 | Brier < 0.20 |
| --- | --- | --- | --- | --- | --- |
| Mortality | XGBoost | 0.322 (no) | 4.28 (yes) | 0.866 (yes) | 0.0457 (yes) |
| Severity | XGBoost | 0.554 (no) | 2.19 (no) | 0.785 (yes) | 0.1428 (yes) |
| Resource use | XGBoost | 0.583 (no) | 1.93 (no) | 0.774 (yes) | 0.1727 (yes) |

The three chosen models meet the AUC and Brier criteria, and none reaches an F1 of 0.60. The lift above 3 is met for mortality; it is not met for severity and resource use, but with the weighted definition above the highest possible lift (an AUPRC of 1) is the inverse of the sum of the squared class proportions, which on 2024 is 3.80 for severity and 2.99 for resource use, so for resource use the criterion cannot be reached. The F1 of 0.42 of the original code included length of stay among the variables. On 2024, the F1 difference between XGBoost and random forest is 0.004, 0.004, -0.003, and the difference between XGBoost and logistic regression is 0.005, 0.035, 0.030 (mortality, severity and resource use, in that order).

![Outcomes by year](Resultados_R/figuras/fig01_outcomes_by_year.png)

![F1 by fold](Resultados_R/figuras/fig02_cv_f1_by_model.png)

![Mortality calibration in 2024](Resultados_R/figuras/fig03_calibration_mortality_2024.png)

#### Global SHAP importance

Share of the mean absolute SHAP value, averaged over all the classes of each outcome, on 5,000 episodes from 2024, with the rank of each variable in brackets (`07_shap_importancia_*.csv`). A variable is selected (in bold) if it ranks among the first five and holds at least 5% of the importance. The table also keeps the importance of the highest class (death, severity 3 and top resource-use tercile) as a reference. SHAP values are on the log-odds scale of the final XGBoost model.

| Variable | Mortality | Severity | Resource use |
| --- | ---: | ---: | ---: |
| `ADMISSION_TYPE` | **54.4% (1)** | **29.5% (1)** | **12.1% (3)** |
| `CANCER_GROUP` | **12.3% (3)** | **17.3% (3)** | **49.4% (1)** |
| `ADMISSION_WARD` | **13.0% (2)** | **23.3% (2)** | **13.5% (2)** |
| `AGE` | **8.3% (4)** | 5.3% (6) | **7.7% (4)** |
| `ADMISSION_SOURCE` | **7.8% (5)** | **8.5% (4)** | 3.3% (7) |
| `REGION` | 1.7% (6) | **8.2% (5)** | **5.7% (5)** |
| `HEALTH_SERVICE_ZONE` | 1.1% (7) | 4.7% (7) | 3.8% (6) |
| `INSURANCE` | 0.5% (8) | 1.7% (8) | 1.8% (9) |
| `SEX` | 0.5% (9) | 1.2% (9) | 2.2% (8) |
| `FOREIGN` | 0.2% (10) | 0.2% (10) | 0.4% (10) |
| `INDIGENOUS` | 0.1% (11) | 0.2% (11) | 0.1% (11) |

![SHAP mortalidad](Resultados_R/figuras/fig04_shap_importance_mortalidad.png)
![SHAP severidad](Resultados_R/figuras/fig04_shap_importance_severidad.png)
![SHAP consumo](Resultados_R/figuras/fig04_shap_importance_consumo.png)

#### Profiles

For the three most important variables of each outcome, the level with the highest and the lowest mean SHAP value, among levels with at least 30 episodes (`08_perfiles_shap_*.csv`). For age, the levels are deciles.

| Outcome | Variable | Level with highest mean SHAP | Level with lowest mean SHAP |
| --- | --- | --- | --- |
| Mortality | `ADMISSION_TYPE` | `EMERGENCY`: 0.92 (n = 1,682) | `ELECTIVE`: -1.68 (n = 3,302) |
| Mortality | `ADMISSION_WARD` | `CRITICAL_CARE`: 0.55 (n = 495) | `OBSTETRICS_GYN`: -0.56 (n = 597) |
| Mortality | `CANCER_GROUP` | `C30_C39`: 0.62 (n = 248) | `C50`: -1.05 (n = 666) |
| Severity | `ADMISSION_TYPE` | `EMERGENCY`: 0.67 (n = 1,682) | `ELECTIVE`: -0.61 (n = 3,302) |
| Severity | `ADMISSION_WARD` | `CRITICAL_CARE`: 0.48 (n = 495) | `SURGICAL`: -0.30 (n = 2,840) |
| Severity | `CANCER_GROUP` | `C81_C96`: 0.71 (n = 582) | `C50`: -1.49 (n = 666) |
| Resource use | `CANCER_GROUP` | `C40_C41`: 0.51 (n = 42) | `C50`: -1.78 (n = 666) |
| Resource use | `ADMISSION_WARD` | `CRITICAL_CARE`: 0.42 (n = 495) | `ONCOLOGY`: -0.21 (n = 167) |
| Resource use | `ADMISSION_TYPE` | `EMERGENCY`: 0.27 (n = 1,682) | `ELECTIVE`: -0.18 (n = 3,302) |

#### Interactions

The five variable pairs with the highest mean absolute SHAP interaction on 1,000 episodes from 2024 (`09_interacciones_top5_*.csv`). The explanations of 50 individual cases per outcome are in `10_casos_locales_*.csv`.

| Outcome | Variable pair | Mean absolute interaction |
| --- | --- | ---: |
| Mortality | `ADMISSION_TYPE` × `CANCER_GROUP` | 0.2871 |
| Mortality | `ADMISSION_SOURCE` × `CANCER_GROUP` | 0.1170 |
| Mortality | `ADMISSION_TYPE` × `ADMISSION_WARD` | 0.1157 |
| Mortality | `ADMISSION_WARD` × `CANCER_GROUP` | 0.0941 |
| Mortality | `AGE` × `CANCER_GROUP` | 0.0875 |
| Severity | `ADMISSION_TYPE` × `CANCER_GROUP` | 0.1793 |
| Severity | `ADMISSION_WARD` × `CANCER_GROUP` | 0.1012 |
| Severity | `ADMISSION_TYPE` × `ADMISSION_WARD` | 0.0759 |
| Severity | `AGE` × `CANCER_GROUP` | 0.0747 |
| Severity | `ADMISSION_SOURCE` × `CANCER_GROUP` | 0.0641 |
| Resource use | `ADMISSION_WARD` × `CANCER_GROUP` | 0.1085 |
| Resource use | `ADMISSION_TYPE` × `CANCER_GROUP` | 0.0968 |
| Resource use | `AGE` × `CANCER_GROUP` | 0.0754 |
| Resource use | `REGION` × `CANCER_GROUP` | 0.0580 |
| Resource use | `ADMISSION_TYPE` × `ADMISSION_WARD` | 0.0511 |

#### Stability

The script refits the model on 20 bootstrap replicates of the training set, applies the same selection rule in each one (among the first five and at least 5% of the importance) and counts the replicates in which each variable is selected (`11_estabilidad_bootstrap_*.csv`).

| Outcome | Selected variables (replicates in which they are selected) | Variables not selected (replicates) |
| --- | --- | --- |
| Mortality | `ADMISSION_TYPE` (20/20), `ADMISSION_WARD` (20/20), `CANCER_GROUP` (20/20), `AGE` (20/20), `ADMISSION_SOURCE` (20/20) | `REGION` (0/20), `HEALTH_SERVICE_ZONE` (0/20), `INSURANCE` (0/20), `SEX` (0/20), `FOREIGN` (0/20), `INDIGENOUS` (0/20) |
| Severity | `ADMISSION_TYPE` (20/20), `ADMISSION_WARD` (20/20), `CANCER_GROUP` (20/20), `ADMISSION_SOURCE` (20/20), `REGION` (20/20) | `AGE` (0/20), `HEALTH_SERVICE_ZONE` (0/20), `INSURANCE` (0/20), `SEX` (0/20), `FOREIGN` (0/20), `INDIGENOUS` (0/20) |
| Resource use | `CANCER_GROUP` (20/20), `ADMISSION_WARD` (20/20), `ADMISSION_TYPE` (20/20), `AGE` (20/20), `REGION` (20/20) | `HEALTH_SERVICE_ZONE` (0/20), `ADMISSION_SOURCE` (0/20), `SEX` (0/20), `INSURANCE` (0/20), `FOREIGN` (0/20), `INDIGENOUS` (0/20) |

#### Stratified submodels

One variable holds more than 30% of the importance for two outcomes: `ADMISSION_TYPE` for mortality and `CANCER_GROUP` for resource use. For severity no variable exceeds that threshold, so there are no stratified submodels. The script fits one submodel for each level of that variable with at least 200 training episodes and 20 per class (`12_submodelos_estratificados_*.csv`). No submodel was fitted for `OBSTETRIC` in mortality (247 episodes, 5 in the least frequent class); `UNKNOWN` in mortality (10 episodes, 2 in the least frequent class); `C97` in resource use (73 episodes, 19 in the least frequent class).

| Outcome | Stratum | Training episodes | 2024 episodes | F1 | AUC | Brier | Five variables with highest SHAP |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Mortality | `ADMISSION_TYPE` = `ELECTIVE` | 142,715 | 36,667 | 0.102 | 0.812 | 0.0088 | CANCER_GROUP, ADMISSION_WARD, AGE, ADMISSION_SOURCE, REGION |
| Mortality | `ADMISSION_TYPE` = `EMERGENCY` | 74,006 | 18,325 | 0.333 | 0.671 | 0.1198 | ADMISSION_WARD, AGE, CANCER_GROUP, REGION, ADMISSION_SOURCE |
| Mortality | `ADMISSION_TYPE` = `OBSTETRIC` | 247 | 108 | no submodel | | | |
| Mortality | `ADMISSION_TYPE` = `UNKNOWN` | 10 | 8 | no submodel | | | |
| Resource use | `CANCER_GROUP` = `C00_C14` | 2,904 | 815 | 0.398 | 0.621 | 0.2050 | AGE, ADMISSION_WARD, ADMISSION_TYPE, REGION, INSURANCE |
| Resource use | `CANCER_GROUP` = `C15_C26` | 60,106 | 15,239 | 0.385 | 0.646 | 0.1984 | ADMISSION_WARD, ADMISSION_TYPE, REGION, AGE, HEALTH_SERVICE_ZONE |
| Resource use | `CANCER_GROUP` = `C30_C39` | 10,472 | 2,599 | 0.380 | 0.635 | 0.1698 | ADMISSION_TYPE, AGE, ADMISSION_SOURCE, ADMISSION_WARD, REGION |
| Resource use | `CANCER_GROUP` = `C40_C41` | 1,854 | 501 | 0.407 | 0.603 | 0.2268 | AGE, ADMISSION_WARD, ADMISSION_TYPE, REGION, INSURANCE |
| Resource use | `CANCER_GROUP` = `C43_C44` | 7,746 | 1,801 | 0.383 | 0.603 | 0.1800 | REGION, AGE, HEALTH_SERVICE_ZONE, INSURANCE, ADMISSION_WARD |
| Resource use | `CANCER_GROUP` = `C45_C49` | 2,343 | 692 | 0.408 | 0.594 | 0.2149 | AGE, ADMISSION_WARD, ADMISSION_TYPE, REGION, INSURANCE |
| Resource use | `CANCER_GROUP` = `C50` | 31,336 | 7,543 | 0.358 | 0.700 | 0.1145 | ADMISSION_WARD, AGE, REGION, HEALTH_SERVICE_ZONE, ADMISSION_TYPE |
| Resource use | `CANCER_GROUP` = `C51_C58` | 18,293 | 4,798 | 0.365 | 0.647 | 0.1885 | ADMISSION_WARD, AGE, REGION, ADMISSION_TYPE, ADMISSION_SOURCE |
| Resource use | `CANCER_GROUP` = `C60_C63` | 12,113 | 3,103 | 0.475 | 0.734 | 0.1663 | AGE, REGION, ADMISSION_TYPE, ADMISSION_WARD, HEALTH_SERVICE_ZONE |
| Resource use | `CANCER_GROUP` = `C64_C68` | 15,992 | 4,303 | 0.420 | 0.647 | 0.1972 | AGE, ADMISSION_WARD, REGION, HEALTH_SERVICE_ZONE, ADMISSION_TYPE |
| Resource use | `CANCER_GROUP` = `C69_C72` | 5,587 | 1,166 | 0.473 | 0.700 | 0.1894 | ADMISSION_WARD, AGE, ADMISSION_SOURCE, REGION, ADMISSION_TYPE |
| Resource use | `CANCER_GROUP` = `C73_C75` | 8,754 | 2,253 | 0.375 | 0.644 | 0.1954 | AGE, ADMISSION_WARD, REGION, HEALTH_SERVICE_ZONE, ADMISSION_TYPE |
| Resource use | `CANCER_GROUP` = `C76_C80` | 14,718 | 3,895 | 0.360 | 0.587 | 0.2027 | AGE, ADMISSION_WARD, REGION, ADMISSION_TYPE, ADMISSION_SOURCE |
| Resource use | `CANCER_GROUP` = `C81_C96` | 24,687 | 6,380 | 0.504 | 0.711 | 0.1554 | ADMISSION_TYPE, AGE, ADMISSION_WARD, ADMISSION_SOURCE, REGION |
| Resource use | `CANCER_GROUP` = `C97` | 73 | 20 | no submodel | | | |

#### Profile of each cancer group

The script describes each cancer group (`14_descriptivo_por_cancer.csv`) and fits, for the three outcomes, one submodel within each group without the `CANCER_GROUP` variable and with the same minimum number of episodes (`14_submodelos_por_cancer_*.csv`). The table shows the percentage of each outcome and the two variables with the highest SHAP importance in each submodel; "--" marks a group without a submodel.

| Cancer group | Discharges | Emergency (%) | Death (%) | Severity 3 (%) | High use (%) | Top 2 death | Top 2 severity | Top 2 resource use |
|---|---|---|---|---|---|---|---|---|
| C00_C14 | 3,719 | 23.4 | 5.4 | 19.5 | 33.9 | ADMISSION_TYPE, AGE | ADMISSION_TYPE, AGE | AGE, ADMISSION_WARD |
| C15_C26 | 75,345 | 45.7 | 6.9 | 24.8 | 46.5 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_WARD, ADMISSION_TYPE |
| C30_C39 | 13,071 | 51.2 | 15.8 | 43.2 | 60.3 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, ADMISSION_SOURCE | ADMISSION_TYPE, AGE |
| C40_C41 | 2,355 | 34.8 | 3.7 | 20.0 | 41.1 | ADMISSION_TYPE, AGE | ADMISSION_WARD, AGE | AGE, ADMISSION_WARD |
| C43_C44 | 9,547 | 8.0 | 1.3 | 4.0 | 25.4 | ADMISSION_TYPE, ADMISSION_WARD | REGION, ADMISSION_TYPE | REGION, AGE |
| C45_C49 | 3,035 | 35.4 | 6.7 | 24.7 | 39.8 | ADMISSION_TYPE, AGE | ADMISSION_TYPE, ADMISSION_WARD | AGE, ADMISSION_WARD |
| C50 | 38,879 | 5.2 | 1.0 | 3.1 | 3.2 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_WARD, REGION | ADMISSION_WARD, AGE |
| C51_C58 | 23,091 | 29.3 | 3.4 | 14.3 | 14.7 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_WARD, ADMISSION_TYPE | ADMISSION_WARD, AGE |
| C60_C63 | 15,216 | 23.5 | 3.3 | 13.5 | 8.5 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, AGE | AGE, REGION |
| C64_C68 | 20,295 | 24.3 | 3.2 | 16.0 | 25.4 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, REGION | AGE, ADMISSION_WARD |
| C69_C72 | 6,753 | 58.6 | 6.0 | 28.3 | 45.6 | ADMISSION_TYPE, AGE | ADMISSION_SOURCE, ADMISSION_WARD | ADMISSION_WARD, AGE |
| C73_C75 | 11,007 | 8.9 | 1.7 | 5.8 | 10.6 | ADMISSION_TYPE, AGE | ADMISSION_WARD, AGE | AGE, ADMISSION_WARD |
| C76_C80 | 18,613 | 57.1 | 9.9 | 31.4 | 48.4 | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, ADMISSION_WARD | AGE, ADMISSION_WARD |
| C81_C96 | 31,067 | 47.7 | 7.1 | 49.8 | 58.6 | ADMISSION_TYPE, AGE | ADMISSION_TYPE, ADMISSION_WARD | ADMISSION_TYPE, AGE |
| C97 | 93 | 38.7 | 4.3 | 25.8 | 36.6 | -- | -- | -- |

#### Comparison with the discharges without cancer

Section 1.5 of the script reads the six complete files again, applies the same validity rules as the cohort and compares the discharges with a main diagnosis C00-C97 with the rest (`15_cancer_vs_sin_cancer.csv`). The main comparison uses only adults (18 years or older) without an obstetric main diagnosis (O00-O99), because deliveries and paediatric care are not comparable with oncological hospitalisation; the counts of that restriction are in `15_cancer_vs_sin_cancer_flujo.csv`. High resource use uses the same DRG weight cut-off of the oncological training cohort. The odds ratios of a cancer discharge, computed on those adults, are adjusted for five-year age group, sex and insurance through a logistic regression on counts aggregated by cell (`15_cancer_vs_sin_cancer_or.csv`). Sections 1.5 to 1.7 can be run alone with the `comparacion` stage.

| Indicator | Cancer (non-obstetric adults) | No cancer (non-obstetric adults) | Cancer (all ages) | No cancer (all ages) |
|---|---|---|---|---|
| Discharges | 258,373 | 3,660,580 | 272,086 | 5,536,175 |
| Mean age | 62.0 | 57.5 | 59.3 | 43.9 |
| Women (%) | 56.9 | 52.8 | 56.3 | 58.9 |
| Emergency (%) | 33.9 | 60.3 | 33.9 | 52.1 |
| Death (%) | 5.7 | 4.1 | 5.5 | 2.8 |
| Severity 3 (%) | 21.4 | 21.6 | 22.2 | 19.0 |
| Mean DRG weight | 1.35 | 1.09 | 1.39 | 0.95 |
| High use (%) | 32.8 | 21.0 | 33.6 | 16.2 |
| Median stay (days) | 4 | 3 | 4 | 3 |

| Adjustment | Outcome | Discharges | Cancer (%) | Without cancer (%) | Adjusted OR | 95% CI |
|---|---|---:|---:|---:|---:|---|
| Age, sex and insurance | Death | 3,918,953 | 5.7 | 4.1 | 1.31 | 1.29 to 1.34 |
| Age, sex and insurance | Severity 3 | 3,918,953 | 21.4 | 21.6 | 0.94 | 0.93 to 0.95 |
| Age, sex and insurance | High resource use | 3,918,953 | 32.8 | 21.0 | 1.76 | 1.75 to 1.78 |
| The above plus year | Death | 3,918,953 | 5.7 | 4.1 | 1.32 | 1.30 to 1.34 |
| The above plus year | Severity 3 | 3,918,953 | 21.4 | 21.6 | 0.93 | 0.92 to 0.94 |
| The above plus year | High resource use | 3,918,953 | 32.8 | 21.0 | 1.76 | 1.74 to 1.77 |
| The above plus admission type | Death | 3,918,953 | 5.7 | 4.1 | 2.28 | 2.24 to 2.33 |
| The above plus admission type | Severity 3 | 3,918,953 | 21.4 | 21.6 | 1.75 | 1.73 to 1.77 |
| The above plus admission type | High resource use | 3,918,953 | 32.8 | 21.0 | 2.26 | 2.24 to 2.28 |
| Age, sex, insurance and year, elective admissions only | Death | 1,607,814 | 0.9 | 0.2 | 3.72 | 3.50 to 3.96 |
| Age, sex, insurance and year, elective admissions only | Severity 3 | 1,607,814 | 9.2 | 3.6 | 2.58 | 2.53 to 2.63 |
| Age, sex, insurance and year, elective admissions only | High resource use | 1,607,814 | 23.8 | 12.5 | 2.05 | 2.03 to 2.08 |
| Age, sex, insurance and year, emergency admissions only | Death | 2,295,315 | 14.9 | 6.7 | 2.18 | 2.14 to 2.22 |
| Age, sex, insurance and year, emergency admissions only | Severity 3 | 2,295,315 | 45.4 | 33.4 | 1.47 | 1.45 to 1.49 |
| Age, sex, insurance and year, emergency admissions only | High resource use | 2,295,315 | 50.5 | 26.7 | 2.64 | 2.61 to 2.68 |

When the admission type is included, the odds ratio of severity 3 changes from below 1 to above 1: cancer discharges have fewer emergency admissions than the rest, and emergency admissions have higher severity in both groups.

Valid discharges of all ages with cancer only among the secondary diagnoses (`15_cancer_secundario.csv`):

| Group | Discharges | Deaths | Death (%) |
|---|---:|---:|---:|
| Cancer as the main diagnosis (the cohort) | 272,086 | 14,882 | 5.5 |
| Cancer only among the secondary diagnoses | 226,517 | 15,493 | 6.8 |
| ... with a main diagnosis other than a treatment session (Z51) | 149,584 | 15,451 | 10.3 |
| ... with a treatment session (Z51) as the main diagnosis | 76,933 | 42 | 0.1 |

#### Emergency admission and in-hospital death

Section 1.6 fits an unpenalised logistic regression on the cohort, with the eleven attributes, to report the odds ratio of emergency versus elective admission (`16_or_urgencia_muerte.csv`). The table `16_or_urgencia_muerte_variantes.csv` repeats the estimation in subsets of the cohort and in a model without admission source and admission ward, which are strongly associated with admission type, with the Wald interval and the interval with standard errors clustered by hospital (sandwich package), because the discharges of a hospital are not independent. The coefficients of the penalised regression (`06_odds_ratios_LR.csv`) are shrunk and have no interval, so they are not used for this odds ratio.

| Variant | Discharges | Death, emergency (%) | Death, elective (%) | Adjusted OR | 95% CI | 95% CI clustered by hospital |
|---|---:|---:|---:|---:|---|---|
| Whole cohort, eleven attributes | 272,086 | 14.4 | 0.9 | 8.72 | 8.04 to 9.45 | 7.09 to 10.72 |
| Discharges without metastasis (C77-C79) | 229,876 | 11.9 | 0.7 | 7.42 | 6.72 to 8.19 | 5.92 to 9.30 |
| Discharges without metastasis or palliative care code (Z51.5) | 225,539 | 11.4 | 0.7 | 7.42 | 6.70 to 8.22 | 5.94 to 9.27 |
| Whole cohort, without admission source and ward in the model | 272,086 | 14.4 | 0.9 | 14.92 | 14.12 to 15.78 | 12.20 to 18.26 |
| Adults (18 years or older) | 258,373 | 14.9 | 0.9 | 9.03 | 8.32 to 9.80 | 7.33 to 11.12 |

Markers of advanced disease among the secondary diagnoses (`16_marcadores_enfermedad_avanzada.csv`):

| Marker | Discharges with the marker (%) | Deaths with the marker (%) | Death among discharges with the marker (%) |
|---|---:|---:|---:|
| Metastasis (C77-C79) | 15.5 | 38.0 | 13.4 |
| Palliative care code (Z51.5) | 3.0 | 10.7 | 19.7 |

#### Emergency readmission (2022-2024)

Section 1.7 follows each patient between 2022 and 2024, the years that share the identifier (named `CIP_ENCRIPTADO` in 2022 and 2023 and `ID_BENEFICIARIO` in 2024). The index discharge is a cancer discharge of a patient alive at discharge. The emergency readmission is the next hospitalisation of the same patient, in any hospital and for any diagnosis, with an emergency admission between 1 and 30 (or 90) days after discharge. Only index discharges with complete follow-up are used. Comorbidities come from the secondary diagnoses of the index discharge: diabetes (E10-E14), hypertension (I10-I15), heart failure (I50), chronic kidney disease (N18), COPD (J44), obesity (E66) and metastasis (C77-C79).

| Step (as written by the script) | Discharges |
|---|---:|
| egresos 2022-2024 | 3,058,239 |
| egresos con cáncer | 151,722 |
| con identificador y fechas válidas | 151,705 |
| paciente vivo al alta y edad válida (egresos índice) | 143,655 |
| pacientes distintos | 104,132 |
| con 30 días de seguimiento | 139,216 |
| con 90 días de seguimiento | 130,771 |

Readmission by admission type of the index discharge, cancer group, number of chronic conditions and each condition (`17_reingreso_urgencia.csv`):

| Stratum | Level | Index discharges (30 days) | 30-day readmission (%) | 90-day readmission (%) | Days to readmission (median) | Death in the 30-day readmission (%) |
|---|---|---:|---:|---:|---:|---:|
| todos | todos | 139,216 | 8.3 | 14.6 | 25 | 12.6 |
| tipo_ingreso_indice | ELECTIVE | 98,302 | 5.5 | 10.1 | 27 | 7.2 |
| tipo_ingreso_indice | EMERGENCY | 40,691 | 15.3 | 25.3 | 23 | 17.2 |
| grupo_cancer | C00_C14 | 1,902 | 7.3 | 14.0 | 29 | 13.0 |
| grupo_cancer | C15_C26 | 37,748 | 8.8 | 15.5 | 25 | 12.7 |
| grupo_cancer | C30_C39 | 5,915 | 9.5 | 16.6 | 25 | 26.6 |
| grupo_cancer | C40_C41 | 1,252 | 16.4 | 31.1 | 28 | 8.8 |
| grupo_cancer | C43_C44 | 4,727 | 2.6 | 4.9 | 29 | 8.2 |
| grupo_cancer | C45_C49 | 1,603 | 10.9 | 21.1 | 29 | 12.6 |
| grupo_cancer | C50 | 21,454 | 2.0 | 3.8 | 29 | 6.1 |
| grupo_cancer | C51_C58 | 11,973 | 10.2 | 16.4 | 20 | 9.5 |
| grupo_cancer | C60_C63 | 8,082 | 6.2 | 10.4 | 23 | 9.6 |
| grupo_cancer | C64_C68 | 11,060 | 6.9 | 12.5 | 25 | 8.9 |
| grupo_cancer | C69_C72 | 3,068 | 13.2 | 24.8 | 27 | 11.4 |
| grupo_cancer | C73_C75 | 6,202 | 3.1 | 4.9 | 18 | 10.3 |
| grupo_cancer | C76_C80 | 8,976 | 12.3 | 20.1 | 22 | 21.0 |
| grupo_cancer | C81_C96 | 15,191 | 16.1 | 28.7 | 26 | 10.8 |
| grupo_cancer | C97 | 63 | 3.2 | 11.7 | 46 | 0.0 |
| n_condiciones_cronicas | 0 | 67,006 | 8.5 | 15.1 | 25 | 11.2 |
| n_condiciones_cronicas | 1 | 39,546 | 7.8 | 13.6 | 24 | 13.5 |
| n_condiciones_cronicas | 2+ | 32,664 | 8.5 | 14.6 | 24 | 14.5 |
| DIABETES | si | 29,516 | 8.5 | 14.8 | 25 | 14.0 |
| DIABETES | no | 109,700 | 8.3 | 14.5 | 25 | 12.2 |
| HYPERTENSION | si | 58,506 | 7.8 | 13.6 | 24 | 14.2 |
| HYPERTENSION | no | 80,710 | 8.7 | 15.3 | 25 | 11.5 |
| HEART_FAILURE | si | 2,959 | 11.2 | 18.6 | 24 | 17.6 |
| HEART_FAILURE | no | 136,257 | 8.3 | 14.5 | 25 | 12.4 |
| CHRONIC_KIDNEY_DISEASE | si | 5,979 | 11.9 | 19.9 | 23 | 18.4 |
| CHRONIC_KIDNEY_DISEASE | no | 133,237 | 8.2 | 14.3 | 25 | 12.2 |
| COPD | si | 4,147 | 9.3 | 16.2 | 25 | 19.7 |
| COPD | no | 135,069 | 8.3 | 14.5 | 25 | 12.3 |
| OBESITY | si | 12,381 | 8.3 | 13.9 | 22 | 9.6 |
| OBESITY | no | 126,835 | 8.3 | 14.6 | 25 | 12.9 |
| METASTASIS | si | 19,670 | 11.5 | 18.9 | 23 | 22.7 |
| METASTASIS | no | 119,546 | 7.8 | 13.9 | 25 | 10.1 |

The cumulative percentage of index discharges with an emergency readmission, day by day up to 90 days, is in `17_reingreso_curva.csv` (all discharges, by admission type of the index discharge and by number of chronic conditions; only discharges with 90 days of follow-up).

Odds ratios of emergency readmission within 30 days, adjusted for age group, sex, admission type, cancer group and each condition (`17_reingreso_urgencia_or.csv`, which also holds those of age, sex and cancer group). Since a patient contributes several index discharges, the table gives the Wald interval and the interval with standard errors clustered by patient.

| Term | Adjusted OR | 95% CI | 95% CI clustered by patient |
|---|---:|---|---|
| `TIPOEMERGENCY` | 2.42 | 2.32 to 2.52 | 2.31 to 2.53 |
| `DIABETESTRUE` | 1.10 | 1.04 to 1.16 | 1.04 to 1.16 |
| `HYPERTENSIONTRUE` | 1.01 | 0.96 to 1.06 | 0.96 to 1.06 |
| `HEART_FAILURETRUE` | 1.09 | 0.97 to 1.24 | 0.96 to 1.25 |
| `CHRONIC_KIDNEY_DISEASETRUE` | 1.33 | 1.22 to 1.45 | 1.22 to 1.45 |
| `COPDTRUE` | 1.07 | 0.95 to 1.19 | 0.95 to 1.20 |
| `OBESITYTRUE` | 1.01 | 0.94 to 1.08 | 0.94 to 1.09 |
| `METASTASISTRUE` | 1.25 | 1.19 to 1.32 | 1.18 to 1.33 |

The same model fitted separately in adults and in patients younger than 18 years (`17_reingreso_urgencia_or_edad.csv`; the rows `edad` and `edad_y_tipo_ingreso_indice` of `17_reingreso_urgencia.csv` hold the percentages of each group):

| Age | Index discharges | Patients | 30-day readmission (%) | After elective admission (%) | After emergency admission (%) | OR of emergency admission | 95% CI clustered by patient |
|---|---:|---:|---:|---:|---:|---:|---|
| 18 years or older | 132,319 | 98,750 | 7.5 | 4.7 | 14.5 | 2.62 | 2.49 to 2.75 |
| Younger than 18 years | 6,674 | 2,363 | 24.0 | 21.6 | 28.9 | 1.43 | 1.26 to 1.62 |

Emergency admissions for cancer with an admission date in 2023 or 2024 (34,505 admissions of 28,757 patients, with 5,065 deaths) according to whether the patient had a previous discharge in the preceding 365 days (`17_urgencia_hospitalizacion_previa.csv`). A previous discharge is one with a discharge date before the admission day. The second definition includes the ambulatory episodes and treatment sessions registered in the files. The odds ratio of in-hospital death compares patients with a previous discharge against those without one, adjusted for age group, sex, cancer group and metastasis.

| Previous discharge | Without previous discharge (%) | Deaths without previous discharge (%) | Death without previous discharge (%) | Death with previous discharge (%) | OR with previous discharge | 95% CI clustered by patient |
|---|---:|---:|---:|---:|---:|---|
| With cancer as the main diagnosis | 76.0 | 71.0 | 13.7 | 17.7 | 1.49 | 1.39 to 1.60 |
| With a cancer code in any diagnosis field | 70.1 | 62.9 | 13.2 | 18.2 | 1.59 | 1.49 to 1.70 |

#### Sensitivity without the pandemic years

The chosen model, retrained without 2020 and 2021 and evaluated on 2024 (`13_sensibilidad_pandemia_metricas_*.csv`). The SHAP importance of that version is in `13_sensibilidad_pandemia_shap_*.csv`.

| Outcome | Training episodes | F1 | AUC | AUPRC | Brier | F1 of the main model |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mortality | 142,850 | 0.322 | 0.866 | 0.232 | 0.0458 | 0.322 |
| Severity | 142,850 | 0.559 | 0.786 | 0.580 | 0.1417 | 0.554 |
| Resource use | 142,850 | 0.589 | 0.775 | 0.645 | 0.1726 | 0.583 |

#### Figures of the manuscript

Section 1.8 of the script draws the three result figures of the manuscript from the tables only, as EPS and PNG (`Resultados_R/figuras/`): `fig2_shap_importance` (share of the SHAP importance of each attribute for each outcome, tables `07_*`), `fig3_shap_profiles` (mean SHAP contribution to the highest class of each outcome by category of the selected attributes, tables `08_*`; the plotted values are in `08_perfiles_figura.csv`) and `fig4_readmission_curve` (cumulative percentage of index discharges with an emergency readmission, `17_reingreso_curva.csv`). It can be run alone with `Rscript grd_oncologia.R datos_grd Resultados_R figuras`.

#### Verification of the selection

Every verification uses the selected XGBoost configuration and the same selection rule (among the first five and at least 5% of the importance). The first two use the final model; the others refit the model. The share of the SHAP importance of each selected attribute is shown in parentheses (`18_comprobaciones_seleccion_*.csv`); the AUC is that of the 2024 discharges of each verification (`18_comprobaciones_metricas_*.csv`).

| Outcome | Verification | Training episodes | 2024 episodes | AUC | Selected attributes |
|---|---|---:|---:|---:|---|
| Death | Main selection (5,000 discharges of 2024) | -- | -- | -- | ADMISSION_TYPE (54.4), ADMISSION_WARD (13.0), CANCER_GROUP (12.3), AGE (8.3), ADMISSION_SOURCE (7.8) |
| Death | SHAP on all the discharges of 2024 | 216,978 | 55,108 | 0.866 | ADMISSION_TYPE (54.5), ADMISSION_WARD (12.9), CANCER_GROUP (12.3), AGE (8.2), ADMISSION_SOURCE (8.0) |
| Death | Without patients with discharges in 2022 or 2023 | 216,978 | 46,057 | 0.870 | ADMISSION_TYPE (54.5), ADMISSION_WARD (12.9), CANCER_GROUP (12.5), ADMISSION_SOURCE (8.0), AGE (8.0) |
| Death | Adults only (18 years or older) | 205,756 | 52,617 | 0.865 | ADMISSION_TYPE (55.5), ADMISSION_WARD (13.3), CANCER_GROUP (12.9), ADMISSION_SOURCE (7.4), AGE (6.8) |
| Death | Without the cancer group as an attribute | 216,978 | 55,108 | 0.856 | ADMISSION_TYPE (57.8), ADMISSION_WARD (16.5), AGE (10.7), ADMISSION_SOURCE (7.4) |
| Death | With the hospital as an additional attribute | 216,978 | 55,108 | 0.868 | ADMISSION_TYPE (55.7), ADMISSION_WARD (12.3), CANCER_GROUP (10.9), ADMISSION_SOURCE (8.1), AGE (7.8) |
| Severity | Main selection (5,000 discharges of 2024) | -- | -- | -- | ADMISSION_TYPE (29.5), ADMISSION_WARD (23.3), CANCER_GROUP (17.3), ADMISSION_SOURCE (8.5), REGION (8.2) |
| Severity | SHAP on all the discharges of 2024 | 216,978 | 55,108 | 0.785 | ADMISSION_TYPE (29.4), ADMISSION_WARD (23.4), CANCER_GROUP (17.4), ADMISSION_SOURCE (8.5), REGION (7.9) |
| Severity | Without patients with discharges in 2022 or 2023 | 216,978 | 46,057 | 0.789 | ADMISSION_TYPE (29.6), ADMISSION_WARD (23.1), CANCER_GROUP (17.4), ADMISSION_SOURCE (8.6), REGION (7.9) |
| Severity | Adults only (18 years or older) | 205,756 | 52,617 | 0.786 | ADMISSION_TYPE (30.7), ADMISSION_WARD (22.5), CANCER_GROUP (17.5), ADMISSION_SOURCE (8.6), REGION (8.0) |
| Severity | Without the cancer group as an attribute | 216,978 | 55,108 | 0.753 | ADMISSION_TYPE (36.7), ADMISSION_WARD (28.1), REGION (8.6), ADMISSION_SOURCE (8.2), AGE (6.3) |
| Severity | With the hospital as an additional attribute | 216,978 | 55,108 | 0.801 | ADMISSION_TYPE (27.5), ADMISSION_WARD (21.8), CANCER_GROUP (16.1), HOSPITAL (13.6), ADMISSION_SOURCE (9.1) |
| Severity | Without the episodes of severity 0 (three classes) | 189,386 | 46,303 | 0.742 | ADMISSION_TYPE (31.2), CANCER_GROUP (19.5), ADMISSION_WARD (17.6), AGE (8.2), REGION (8.0) |
| Resource use | Main selection (5,000 discharges of 2024) | -- | -- | -- | CANCER_GROUP (49.4), ADMISSION_WARD (13.5), ADMISSION_TYPE (12.1), AGE (7.7), REGION (5.7) |
| Resource use | SHAP on all the discharges of 2024 | 216,978 | 55,108 | 0.774 | CANCER_GROUP (49.7), ADMISSION_WARD (13.5), ADMISSION_TYPE (12.0), AGE (7.6), REGION (5.7) |
| Resource use | Without patients with discharges in 2022 or 2023 | 216,978 | 46,057 | 0.775 | CANCER_GROUP (50.0), ADMISSION_WARD (13.2), ADMISSION_TYPE (11.9), AGE (7.6), REGION (5.7) |
| Resource use | Adults only (18 years or older) | 205,756 | 52,617 | 0.772 | CANCER_GROUP (49.8), ADMISSION_WARD (12.9), ADMISSION_TYPE (12.0), AGE (7.1), REGION (5.8) |
| Resource use | Without the cancer group as an attribute | 216,978 | 55,108 | 0.700 | ADMISSION_WARD (26.8), ADMISSION_TYPE (26.2), AGE (12.9), SEX (10.6), REGION (8.2) |
| Resource use | With the hospital as an additional attribute | 216,978 | 55,108 | 0.792 | CANCER_GROUP (47.2), HOSPITAL (12.8), ADMISSION_WARD (11.8), ADMISSION_TYPE (11.2), AGE (6.4) |

#### Comparison with permutation importance

The permutation importance of each attribute is the mean increase in the logarithmic loss on 10,000 discharges of 2024 when all its columns are permuted together (five permutations), in the three final models. The table shows the rank of each attribute according to SHAP (XGBoost) and to the permutation in each model (`19_comparacion_metodos_*.csv`); the summary with the Spearman correlation is in `19_comparacion_metodos_resumen_*.csv`.

| Outcome | Attribute | SHAP (%) | Selected | SHAP rank | Permutation rank LR | Permutation rank RF | Permutation rank XGBoost |
|---|---|---:|---|---:|---:|---:|---:|
| Death | `ADMISSION_TYPE` | 54.4 | yes | 1 | 1 | 1 | 1 |
| Death | `ADMISSION_WARD` | 13.0 | yes | 2 | 2 | 2 | 2 |
| Death | `CANCER_GROUP` | 12.3 | yes | 3 | 4 | 4 | 4 |
| Death | `AGE` | 8.3 | yes | 4 | 3 | 5 | 3 |
| Death | `ADMISSION_SOURCE` | 7.8 | yes | 5 | 5 | 3 | 5 |
| Death | `REGION` | 1.7 | no | 6 | 6 | 6 | 6 |
| Death | `HEALTH_SERVICE_ZONE` | 1.1 | no | 7 | 8 | 9 | 8 |
| Death | `INSURANCE` | 0.5 | no | 8 | 7 | 8 | 7 |
| Death | `SEX` | 0.5 | no | 9 | 10 | 7 | 11 |
| Death | `FOREIGN` | 0.2 | no | 10 | 9 | 10 | 9 |
| Death | `INDIGENOUS` | 0.1 | no | 11 | 11 | 11 | 10 |
| Severity | `ADMISSION_TYPE` | 29.5 | yes | 1 | 1 | 1 | 2 |
| Severity | `ADMISSION_WARD` | 23.3 | yes | 2 | 2 | 2 | 1 |
| Severity | `CANCER_GROUP` | 17.3 | yes | 3 | 3 | 3 | 3 |
| Severity | `ADMISSION_SOURCE` | 8.5 | yes | 4 | 4 | 4 | 4 |
| Severity | `REGION` | 8.2 | yes | 5 | 5 | 5 | 5 |
| Severity | `AGE` | 5.3 | no | 6 | 7 | 6 | 6 |
| Severity | `HEALTH_SERVICE_ZONE` | 4.7 | no | 7 | 6 | 7 | 7 |
| Severity | `INSURANCE` | 1.7 | no | 8 | 8 | 9 | 8 |
| Severity | `SEX` | 1.2 | no | 9 | 9 | 8 | 9 |
| Severity | `FOREIGN` | 0.2 | no | 10 | 11 | 11 | 11 |
| Severity | `INDIGENOUS` | 0.2 | no | 11 | 10 | 10 | 10 |
| Resource use | `CANCER_GROUP` | 49.4 | yes | 1 | 1 | 1 | 1 |
| Resource use | `ADMISSION_WARD` | 13.5 | yes | 2 | 2 | 2 | 2 |
| Resource use | `ADMISSION_TYPE` | 12.1 | yes | 3 | 3 | 3 | 3 |
| Resource use | `AGE` | 7.7 | yes | 4 | 9 | 4 | 4 |
| Resource use | `REGION` | 5.7 | yes | 5 | 4 | 6 | 5 |
| Resource use | `HEALTH_SERVICE_ZONE` | 3.8 | no | 6 | 6 | 8 | 7 |
| Resource use | `ADMISSION_SOURCE` | 3.3 | no | 7 | 5 | 5 | 6 |
| Resource use | `SEX` | 2.2 | no | 8 | 7 | 7 | 8 |
| Resource use | `INSURANCE` | 1.8 | no | 9 | 8 | 9 | 9 |
| Resource use | `FOREIGN` | 0.4 | no | 10 | 11 | 11 | 11 |
| Resource use | `INDIGENOUS` | 0.1 | no | 11 | 10 | 10 | 10 |

| Outcome | Model | Spearman with SHAP | SHAP-selected attributes among the first five by permutation |
|---|---|---:|---:|
| Death | LR | 0.97 | 5 of 5 |
| Death | RF | 0.94 | 5 of 5 |
| Death | XGB | 0.95 | 5 of 5 |
| Severity | LR | 0.98 | 5 of 5 |
| Severity | RF | 0.98 | 5 of 5 |
| Severity | XGB | 0.98 | 5 of 5 |
| Resource use | LR | 0.85 | 4 of 5 |
| Resource use | RF | 0.95 | 4 of 5 |
| Resource use | XGB | 0.98 | 5 of 5 |

---

### License

MIT, as stated in [`LICENSE`](LICENSE). The DRG files belong to FONASA and keep their own terms.
