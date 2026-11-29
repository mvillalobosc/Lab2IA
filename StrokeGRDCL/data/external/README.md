# data/external

[Español](#español) · [English](#english)

## Español

Insumos que no son los archivos de egresos. Los tres vienen en el repositorio:

| Archivo | Lo necesita | Obligatorio |
|---|---|---|
| `municipal_indicators.csv` | el paso 4, la Tabla 2, los perfiles comunales y la correlación de la codificación no especificada | no |
| `municipal_population.csv` | el paso 9, denominador de las tasas de la Figura 3 | no |
| `feature_labels.csv` | el paso 9, para las figuras SHAP | no, es cosmético |

`municipal_indicators.csv` tiene 23 indicadores comunales en formato ordenado
(`comuna`, `indicator`, `value_pct`, `source`): 11 de la encuesta CASEN 2022 y 12
del Censo de Población y Vivienda 2024. Lo arma
`build_municipal_indicators.R` a partir de las dos tabulaciones comunales del
estudio (`metricas_con_porcentajes.csv` de CASEN y
`CENSO_2024_METRICAS_COMUNALES.parquet` del Censo), sin recalcular nada: copia
los valores, pasa las proporciones del Censo a porcentaje y pone las etiquetas
del manuscrito. Los indicadores de CASEN son porcentajes de las personas
encuestadas de cada comuna, sin factores de expansión.

`municipal_population.csv` tiene la población de cada comuna en el Censo 2024 (`comuna`, `population`, `source`); lo escribe el mismo `build_municipal_indicators.R` y solo se usa como denominador de las tasas de la Figura 3.

`feature_labels.csv` tiene dos columnas, `feature` y `label`, con la edad, los
días de estada, el sexo y los códigos CIE-9-CM y CIE-10 que aparecen en los
conjuntos de consenso, con su nombre en inglés. `feature_labels.example.csv` es
la plantilla anterior y se conserva como punto de partida para otros análisis.

El formato de ambos archivos está en [`../README.md`](../README.md). El README
del proyecto es [`../../README.md`](../../README.md).

## English

Inputs that are not the discharge files. All three are shipped with the repository:

| File | Needed by | Required |
|---|---|---|
| `municipal_indicators.csv` | step 4, Table 2, the municipal profiles and the correlation of unspecified coding | no |
| `municipal_population.csv` | step 9, denominator of the rates of Figure 3 | no |
| `feature_labels.csv` | step 9, the SHAP figures | no, cosmetic |

`municipal_indicators.csv` holds 23 municipal indicators in tidy format
(`comuna`, `indicator`, `value_pct`, `source`): 11 from the CASEN 2022 survey and
12 from the 2024 Population and Housing Census. It is built by
`build_municipal_indicators.R` from the two municipal tabulations of the study
(`metricas_con_porcentajes.csv` for CASEN and
`CENSO_2024_METRICAS_COMUNALES.parquet` for the Census) without recalculating
anything: it copies the values, turns the Census proportions into percentages
and applies the labels used in the manuscript. The CASEN indicators are
percentages of the survey respondents of each municipality, without expansion
factors.

`municipal_population.csv` holds the 2024 Census population of each comuna (`comuna`, `population`, `source`); it is written by the same `build_municipal_indicators.R` and is used only as the denominator of the rates of Figure 3.

`feature_labels.csv` has two columns, `feature` and `label`, with age, length of
stay, sex and the ICD-9-CM and ICD-10 codes that appear in the consensus sets,
with their English names. `feature_labels.example.csv` is the earlier template
and is kept as a starting point for other analyses.

The format of both files is documented in [`../README.md`](../README.md). The
project README is [`../../README.md`](../../README.md).
