# data

[Español](#español) · [English](#english)

## Español

Los datos van como scripts que dejan un objeto en `window`, para que el panel abra con doble clic sin servidor.

| Archivo | Variable global | Contenido |
|---|---|---|
| `hospitales.js` | `window.DATA_HOSPITALES` | La base de `db/hospitals.csv` del repositorio [rez-dev/panel-eficiencia-hospitalaria](https://github.com/rez-dev/panel-eficiencia-hospitalaria) (commit `c9d5785`): `columnas`, `filas` (1.872 filas de 191 hospitales, 2014 a 2023), `hospitales` (nombre, alias, región, latitud, longitud, nivel de complejidad y servicio de salud de cada uno) y `regiones`. El servicio de salud usa los nombres oficiales de MINSAL ([Minsal-CL/eis](https://github.com/Minsal-CL/eis), `servicios_salud_v1.0.0.csv`): en el código DEIS antiguo del hospital, los dígitos 2 y 3 son el código del servicio, y los 191 códigos están en el listado DEIS de ese repositorio. Los dos hospitales con código nuevo (Alto Hospicio y Padre Las Casas) se asignaron a Tarapacá y Araucanía Sur según la Superintendencia de Salud y el Servicio Civil. Los valores numéricos no se modificaron; solo se corrigieron siete nombres: dos con caracteres dañados, dos con «Hospitalario» cortado como «Hosp.ario» y tres con un espacio sobrante después del paréntesis. |
| `ipc.js` | `window.DATA_IPC` | Inflación anual de Chile del Banco Mundial (serie FP.CPI.TOTL.ZG, publicada en FRED como FPCPITOTLZGCHL) de 2015 a 2024 y el índice que se arma con ella, con 2023 = 100. |
| `regiones.js` | `window.REGIONES` | GeoJSON simplificado de las 16 regiones, el mismo de StrokeAccessCL, para que el mapa muestre los contornos sin conexión. |

Columnas de la base:

| Columna | Unidad | Uso en el panel |
|---|---|---|
| `hospital_id`, `año` | | Identificación |
| `remuneraciones`, `bienesyservicios` | miles de pesos de cada año (el panel los pasa a pesos de 2023) | Recursos |
| `diascamadisponibles` | días cama al año | Recurso |
| `grdxegresos` | egresos ponderados por GRD | Producto |
| `consultasurgencias`, `consultas`, `examenes`, `quirofanos` | conteos al año | Productos |
| `indiceocupacional`, `letalidad` | porcentaje | Indicadores |
| `indicerotacion`, `promediodiasestadia`, `egresosfallecidos` | egresos por cama, días y egresos | Indicadores |

## English

The data come as scripts that leave an object on `window`, so the dashboard opens with a double click without a server.

| File | Global variable | Contents |
|---|---|---|
| `hospitales.js` | `window.DATA_HOSPITALES` | The base from `db/hospitals.csv` in the repository [rez-dev/panel-eficiencia-hospitalaria](https://github.com/rez-dev/panel-eficiencia-hospitalaria) (commit `c9d5785`): `columnas`, `filas` (1,872 rows for 191 hospitals, 2014 to 2023), `hospitales` (name, aliases, region, latitude, longitude, complexity level and health service of each one) and `regiones`. The health service uses MINSAL's official names ([Minsal-CL/eis](https://github.com/Minsal-CL/eis), `servicios_salud_v1.0.0.csv`): in the hospital's old DEIS code, digits 2 and 3 are the service code, and all 191 codes are in that repository's DEIS list. The two hospitals with new codes (Alto Hospicio and Padre Las Casas) were assigned to Tarapacá and Araucanía Sur according to the Superintendencia de Salud and the Servicio Civil. Numeric values were not changed; only seven names were fixed: two with damaged characters, two with «Hospitalario» cut to «Hosp.ario» and three with a stray space after the parenthesis. |
| `ipc.js` | `window.DATA_IPC` | World Bank annual inflation for Chile (series FP.CPI.TOTL.ZG, published in FRED as FPCPITOTLZGCHL) from 2015 to 2024 and the index built from it, with 2023 = 100. |
| `regiones.js` | `window.REGIONES` | Simplified GeoJSON of the 16 regions, the same as in StrokeAccessCL, so the map shows the outlines offline. |

Columns of the base:

| Column | Unit | Use in the dashboard |
|---|---|---|
| `hospital_id`, `año` | | Identification |
| `remuneraciones`, `bienesyservicios` | thousands of pesos of each year (the dashboard converts them to 2023 pesos) | Resources |
| `diascamadisponibles` | bed-days per year | Resource |
| `grdxegresos` | DRG-weighted discharges | Output |
| `consultasurgencias`, `consultas`, `examenes`, `quirofanos` | yearly counts | Outputs |
| `indiceocupacional`, `letalidad` | percentage | Indicators |
| `indicerotacion`, `promediodiasestadia`, `egresosfallecidos` | discharges per bed, days and discharges | Indicators |
