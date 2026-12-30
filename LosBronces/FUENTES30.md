# Corte del 30 de diciembre de 2026

Hasta las 12:20 hora de Santiago. Se actualizaron observaciones e índices documentales. Los parámetros y las simulaciones conservan su calibración previa.

## Datos incluidos

- **SMA.** [Ficha 536](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536) con 71 documentos. Las tres altas son la [Resolución 3563](https://snifa.sma.gob.cl/General/Descargar/2070900009454) y dos notificaciones. Se conservan las 34.616 filas con fechas hasta el 28 de diciembre de la [extracción de referencia](https://github.com/miguelcarcamov/mapocho_sim/tree/34a2d40a49cc555272791a1b7ed83f97eda2df91/data/sma). Incluyen distintos puntos y tipos de agua. El número de filas no equivale al número de muestras del río. El archivo `medidas30.zip` incluye el CSV y el índice con enlaces e identificadores.
- **Continuación de las medidas.** [Ficha 538](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/538) con 14 documentos en `documentos538.json`. La [Resolución 3562 del 28 de diciembre](https://snifa.sma.gob.cl/General/Descargar/2070600009450) renueva la detención de la faena hasta el 15 de enero inclusive, con excepciones de seguridad, control y seguimiento. La [carta del 29](https://snifa.sma.gob.cl/General/Descargar/2071300009456) menciona anexos que no aparecen en la descarga del PDF. No se imputaron mediciones.
- **DGA.** [Estación Los Almendros, BNA 05722002-3](https://snia.mop.gob.cl/dgasat/pages/dgasat_main/dgasat_main.htm). Datos preliminares de la DGA recopilados por [Minería Transparente](https://github.com/estepaLabs/mineriatransparente/blob/89c57f02899f5be9fc67166c835788ae850b8a20/data/los-bronces/dga/datos_dga_mapocho.xlsx), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Se verificó la coincidencia de los seis valores del 29 a las 07:44 con el [histórico](https://github.com/miguelcarcamov/mapocho_sim/tree/34a2d40a49cc555272791a1b7ed83f97eda2df91/data/dga_linea) y se añadieron 56 lecturas cada media hora hasta el 30 a las 11:44. En total, 2.839 registros de temperatura, caudal, precipitación, conductividad, pH y turbiedad en `medidas30.zip`. Ninguna de estas variables mide manganeso.
- **Minsal y DEIS.** [Vigilancia de la calidad del agua](https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html#evento), edición preliminar del 29 de diciembre. `minsal30.json` conserva 2.555 resultados desde el 25 de noviembre. SEREMI aporta 941 resultados de 93 muestras hasta el 27 de diciembre. DGA aporta 1.614 de 46 muestras hasta el 22. Cada resultado vincula una muestra, una serie y un estado mediante los índices de las tablas M, S y E. El campo `columnas` describe los índices y valores. Los datos pueden coincidir con otros informes, por lo que se muestran aparte.
- **Reporte de Gobierno.** [Bocatoma San Enrique](https://www.gob.cl/reportemapocho/), Aguas Andinas, 30 de diciembre a las 07:00. El parte informó 0,485 mg/L de manganeso en el río, frente a 0,582 el día anterior. La referencia de 0,6 mg/L se refiere a captación sostenida. Es un parte diario, separado de las series anteriores.

## Reproducción

Desde la carpeta de análisis, con Python 3.10 o posterior y los cuatro archivos bajo `data/`, ejecutar

```sh
python actualizar30.py
python actualizar30.py --escribir
```

El primer comando verifica la integridad de las series, el corte de fechas y los cálculos. El segundo vuelve a crear `data/resumen_minsal30.json` sin conexión. Cada grupo distingue institución, tipo de agua, parámetro, unidad, fracción y referencia. Se compara con el intervalo que publica el DEIS solo cuando los datos lo permiten. Un resultado bajo el límite de cuantificación conserva su desigualdad. Si el límite no basta para clasificarlo, cuenta como indeterminado. Las referencias de riego y agua potable se aplican por separado. Las muestras disponibles no permiten determinar por sí solas la calidad de toda la red, la inocuidad de una cosecha ni la recuperación del suelo.

Con internet y `openpyxl` instalado, `python actualizar30.py --fuentes` coteja también las 56 lecturas y su enlace con la planilla versionada, comprueba las huellas SHA-256 de cinco documentos y repite la extracción DEIS si el portal mantiene esa edición. El portal es dinámico. Si cambia, se conserva la instantánea local.
