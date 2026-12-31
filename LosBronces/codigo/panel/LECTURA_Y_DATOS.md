# Lectura de la cuenca y datos medidos

Esta versión mantiene el cálculo de la rama `mejora-mapa-vida` con cierre el 28 de diciembre de 2026 a las 23:00, hora de Chile. El aviso del mapa indica hasta qué día se usaron muestras para el cálculo. La grilla puede contener mediciones más recientes. Una observación adicional por sí sola no modifica la simulación.

## Ubicación y privacidad

La lupa permite consultar coordenadas en orden latitud, longitud. El selector de localidades y puntos usa referencias de la cuenca y centros de localidad de OpenStreetMap. Las distancias al río y a los canales son aproximadas, en línea recta. Las series corresponden a puntos del modelo. Para canales, la banda P05–P95 traslada la incertidumbre de la toma según el tiempo de viaje supuesto. No cuantifica la incertidumbre hidráulica del canal. La ficha también identifica la muestra georreferenciada más cercana disponible para el parámetro.

«Mi ubicación» solicita permiso al navegador. La app procesa las coordenadas del dispositivo localmente. Al enviar una dirección escrita, si no se reconoce como referencia local, se consulta a Photon. Para usar Nominatim, la instalación puede definir `window.CERCANIA_NOMINATIM` con la URL HTTPS de un proxy propio antes de cargar `cercania.js`. El operador debe configurar atribución, identificación, cuota y caché según las condiciones del proveedor. La rama no instala un servidor.

## Reporte por fecha

Elige una fecha en **Reporte**. La vista **Global** prepara una página con el promedio de manganeso total de todo el recorrido, desde Los Bronces hasta Llolleo. El botón **PDF completo** reúne la síntesis y las fichas de seguimiento disponibles al corte. **PDF de esta vista** permite imprimir solo la sección elegida, incluidos los dos anexos técnicos. La versión del 31 de diciembre abarca ocho páginas de seguimiento. En teléfonos, el selector de sección reemplaza la fila de pestañas.

El calendario abarca del 24 de noviembre al 31 de diciembre de 2026, hora de Santiago. El cálculo usa la última hora simulada disponible hasta el día elegido, visible junto al promedio. Si la fecha del informe supera el cierre del 28 de diciembre a las 23:00, se conserva la fecha real de la estimación. El informe se reconstruye con los datos de esta versión y no cambia el reloj del mapa.

### Qué contiene cada vista

1. **Global.** Reutiliza el promedio espacial de manganeso total del mapa para todo el recorrido. Cada kilómetro del cauce pesa lo mismo. La variación compara el valor de la última hora simulada con el de la misma hora del día anterior. El gráfico reúne hasta siete fechas a la misma hora. Se incluyen los promedios de los tres tramos y recomendaciones de seguimiento. No se extrapolan valores ni se equiparan muestras puntuales con todo el recorrido.
2. **Abastecimiento.** Distingue la mezcla de fuentes de la red urbana y las lecturas puntuales de la captación San Enrique en agua cruda. El gráfico solo usa lecturas de las 07:00. Una fecha sin valor a esa hora conserva el guion. El mapa de tomas usa coordenadas de referencia y no representa su apertura.
3. **Salud y pozos.** Reconstrucción retrospectiva por fecha de muestra del archivo DEIS. El denominador de cada fila es el de esa serie. Se distinguen las fracciones del manganeso y se excluyen los valores bajo límite de cuantificación al buscar máximos. Se conserva aparte la muestra de pozo del informe universitario. Los universos del parte urbano y de DEIS pueden diferir.
4. **Canales.** Las minutas 12, 13 y 14 de ACHIPIA se agrupan por lugar, fecha y hora. Se exigen tres resultados, manganeso y cobre totales y sulfato. Los máximos de cada sustancia pueden corresponder a horas distintas. Desde el 27 se presentan los resultados de siete campañas de la minuta 15 y el detalle porcentual de las cuatro campañas tras la reapertura. El CSV conserva los datos anteriores con su fuente. El escenario de tomas abiertas cuenta ramales con tres estimaciones disponibles al mismo paso del mapa. No describe turnos de riego observados.
5. **Agricultura.** Superficies de referencia en ocho comunas, cobre en suelo y alcance de la medida sobre lechugas a la fecha de su anuncio. La superficie sembrada no mide daño. El valor regional de cobre no constituye un límite.
6. **Fauna y mar.** Se distinguen las muestras del río y del mar. La masa adicional acumulada en la desembocadura y la masa disuelta simulada por OpenDrift tienen distintos cortes y significados. El mapa representa la mediana del último campo publicado hasta la fecha. Los registros de fauna se filtran por fecha de observación y publicación.
7. **DGA.** Cada análisis de canal se incorpora por fecha de emisión del informe y fecha de toma. Los enlaces apuntan a los originales. Estas muestras también aparecen en la serie general DEIS, por lo que no deben sumarse.
8. **Locales.** El CSV reúne 32 lecturas de diez visitas del Observatorio y las determinaciones del INTA. En la tabla se muestran las visitas del 25 y 27. Seis registros de la Fundación Frente de RIO, más resultados del INTA en agua, suelo y lechugas desde la publicación del 31. El CSV de esta ficha entrega solo el monitoreo local. Los datos de campo se filtran por la fecha de la visita.
9. **Estaciones.** Se filtra el archivo de mediciones de las fichas 536 y 538 de SNIFA por laboratorio, unidad (mg/L), parámetro y estación. Se comparan la mediana del 1 de enero al 24 de noviembre de 2026 y las medianas de dos períodos consecutivos de siete días. La semana actual termina el día elegido, inclusive. Al comienzo del calendario esas semanas pueden coincidir con parte del período base. Los recuentos distinguen resultados y días con medición. La tabla enlaza el documento de la última muestra disponible aunque sea anterior a ambas semanas.
10. **Modelo.** Para cada toma con fecha y hora se interpola linealmente la estimación y los percentiles 5 y 95 entre las horas del mismo punto y parámetro. La diferencia es el valor observado menos la estimación central. Los recuentos incluyen todos los pares de la semana actual. La tabla muestra el último par de cada estación y parámetro. Los gráficos de Junta Molina representan cada toma de manganeso total y cobre total. La evaluación es retrospectiva y parte de estas mediciones intervino en el ajuste.

11. **Comunidad.** Reportes por fecha de observación y redes y prensa por publicación. En el PDF completo es la página nueve. Las pestañas Estaciones y Modelo se pueden imprimir individualmente.

### Cómo reproducir el informe

Desde las fichas 2 a 7, el botón CSV entrega las lecturas de captación de las 07:00, los resultados de vigilancia del agua potable, las mediciones de canales, pozo, desembocadura y mar, y tres estadísticos de la campaña de suelo. El campo de estado distingue mínimos, máximos y medianas de resultados individuales. La hoja Global y los anexos Estaciones y Modelo descargan la serie histórica de estaciones.

El CSV de estaciones usa UTF-8, separador de punto y coma y coma decimal. Cada fila es un resultado para un analito. Incluye el identificador del informe y su enlace original. Para reproducir las medianas, filtra por estación, parámetro e «incluido» igual a 1. «referencia_previa» identifica las filas del período base y «ventana» distingue las dos semanas del resto del historial. Las filas en conflicto o con un límite en lugar de un valor exacto quedan visibles con «incluido» igual a 0. Los campos calculados por período se repiten para cada combinación de estación y parámetro.

La referencia se recalcula desde la planilla de esta edición, excluyendo dos resultados de manganeso en conflicto del 11 de septiembre en Junta Molina. Por eso la base en esa estación usa 72 registros y tiene una mediana de 0,641 mg/L. Los textos que describen el ajuste original conservan los 74 registros de esa versión y la mediana redondeada de 0,64 mg/L. No se modifica la calibración.

Para probar el calendario después de generar el HTML, ejecuta `python panel/verificar_reporte.py` desde la raíz con Playwright y Chromium instalados.

## Mediciones

El [corte del 31 de diciembre](analisis/FUENTES31.md) detalla el origen de las observaciones y su comprobación. La grilla lee `analisis/data/medidas31.zip` con las muestras entregadas a la SMA hasta el día 30 y la telemetría DGA de Los Almendros hasta el día 31 a las 16:44. El archivo `medidas29.zip` queda como referencia histórica. Las mediciones sin fracción identificada de manganeso en San Enrique se consultan por separado.

Cada celda muestra el nivel más alto de las mediciones del día en el lugar. La escala compara el resultado con la referencia elegida. Los niveles usan cortes en 0,5, 1, 2 y 5 veces la referencia. Para el pH se mide la distancia al intervalo permitido. Los cortes de color son una ayuda de lectura. Las celdas vacías indican ausencia de muestra. Las desigualdades se conservan incluso si no permiten determinar un nivel.

El diagrama km–tiempo conserva la hora local y el fondo de la simulación hasta su cierre. A continuación hay una zona rayada donde solo se muestran registros. Las marcas con posición aproximada utilizan la proyección de la coordenada al tramo más cercano del trazado. El pH procede de observaciones. Se puede navegar con el teclado, filtrar las fuentes y ampliar las últimas 72 horas.

## Análisis de impacto

- El panel calcula los recuentos desde los resultados de la vigilancia DEIS, agrupados por institución, uso del agua, sustancia y fracción. Cada cifra tiene su propio denominador. No se suman las muestras de este conjunto a las publicaciones de laboratorio de la grilla.
- Para canales y ramales se cuentan las rutas que excederían la referencia en el escenario de tomas abiertas. Una ruta no equivale a un predio ni al volumen regado. Las tarjetas de plantas y fauna distinguen los registros de las posibles exposiciones a partir de la concentración del agua.
- El análisis de sedimentos divide el aporte estimado al agua a 365 días por el aporte inicial de cada escenario. El análisis agrícola compara la mediana de cobre en suelo con la mediana regional. Ninguno de esos cálculos asigna un plazo de recuperación al suelo.

La SMA renumeró anexos. El generador asocia la lista de documentos y las referencias de los registros territoriales por su URL permanente. Los insumos y el índice de la calibración se conservan por separado. La comparación independiente del cobre en el Maipo procede de [la revisión del aviso de validación](https://github.com/miguelcarcamov/mapocho_sim/commit/9102835) correspondiente a la misma calibración de esta rama.

## Navegación y lectura

- En la web, «Compartir vista» forma una URL del sitio que aloja el panel. El enlace incluye la hora, el parámetro y el punto del modelo, la pestaña, el organismo seleccionado o la celda de la grilla y el paso del recorrido cuando corresponde. Excluye la ruta privada del archivo, el texto del buscador y las coordenadas del dispositivo. Compartir un punto del modelo revela el punto elegido.
- Al abrir el archivo local, quien recibe el enlace debe tener el panel. Puede pegarlo en «Compartir vista» y elegir «Abrir». Los botones de mensajería preparan el texto para que la persona decida si lo envía.
- El control Aa guarda las preferencias de tamaño y tema en el navegador si admite almacenamiento. La grilla admite flechas, Inicio y Fin. El recorrido de seis pasos acepta teclado. Las tablas desplegables de los gráficos interactivos clásicos muestran los valores que entrega cada gráfico al mover el puntero.
- En «Método y fuentes», «Qué ha cambiado» compara sucesivamente 17 cortes publicados con cambios de masa hasta el corte E9 de esta versión. Las fechas son de integración en la rama principal. La magnitud acumulada también depende de la ventana de simulación y de los datos incorporados. Véanse `analisis/cifras_texto.py` y `analisis/archivar_historial.py`.
- Las imágenes, fuentes y criterios de identificación se explican en [la guía de campo](biodiversidad/GUIA.md).

## Luz del mapa y respuestas

El fondo Automático sigue la hora de Santiago que indica la línea de tiempo. Combina los dos mapas locales con transiciones aproximadas entre las 05:30 y las 07:30 y entre las 19:45 y las 21:45. El efecto es visual y está pensado para el período de noviembre y diciembre de 2026. Los escenarios que solo tienen tiempo transcurrido mantienen el fondo claro. Al abrir el panel siempre se activa Automático. Los fondos fijos se mantienen solo en la sesión actual y pueden desactivarse pulsando «Activar auto». El atajo «Ir a» elige la hora de los datos, mantiene el día y cambia con la disponibilidad de la simulación. Los mapas de canales y de desembocadura siguen el reloj del río y la vista de deriva detallada tiene su propio reloj. El tema de lectura es independiente.

Las tarjetas de Recuperación y la tabla técnica complementan las observaciones del cálculo con las muestras posteriores de la grilla hasta el fin del mapa. El manganeso, el cobre y el sulfato se consultan en laboratorio y el pH en terreno. Se conservan las fechas de las muestras y la hora de cada estimación. Los resultados con signos de desigualdad se consultan en la grilla y quedan fuera de esta comparación puntual.

La fecha central es el primer día en que la curva de manganeso ya disponible queda en o bajo el máximo medido localmente del 21 al 24 de noviembre. En el San Francisco se leen los primeros 90 días. Junta Molina usa el escenario intermedio de la proyección estacional. Cuando la proyección comienza dentro del rango se indica expresamente. El cruce depende del escenario y puede ser transitorio. No demuestra una recuperación ecológica, una tendencia sostenida ni el cumplimiento de un límite de uso del agua.

Las fuentes de Cultivos y Salud son el [reporte del Gobierno](https://www.gob.cl/reportemapocho/), la [Minuta 15 de ACHIPIA](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-N%C2%B015-actualizada-27-12.pdf), el [Minsal](https://www.minsal.cl/ministerio-de-salud-restringe-venta-de-lechugas-solo-del-predio-donde-se-detecto-muestra-contaminada/) y la [SISS](https://www.siss.gob.cl/589/w3-article-24075.html). El dato de Las Mercedes procede de la muestra ANAM del 26 de diciembre a las 17:00. La clasificación general de ACHIPIA y la comparación puntual con la NCh 1333 tienen alcances diferentes. Las URL y valores adicionales se guardan en `analisis/data/respuestas29.json`.

## Suelo agrícola y sedimentos

Las fechas de cruce solo describen concentraciones en el agua. Para el suelo se muestra la [campaña que reportó ACHIPIA](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-N%C2%B015-actualizada-27-12.pdf#page=21), sección «El estado medido del suelo». Son nueve mediciones de cobre del 10 al 15 de diciembre, anteriores al episodio del 19 y 20. La mediana de la cuenca del Mapocho Bajo es una referencia regional. La diferencia no es atribuible al derrame según ACHIPIA. Ni esa comparación ni las concentraciones en el agua permiten fechar la recuperación de un predio.

La [Sociedad Chilena de la Ciencia del Suelo](https://schcs.cl/declaracion-publica-ante-las-descargas-de-la-mina-los-bronces-al-rio-mapocho/) advierte que los metales podrían permanecer durante años y recomienda seguimiento de largo plazo. La tarjeta de sedimentos toma los tres valores de `anual_escenarios.vida_media_anios` del modelo de Junta Molina. Cuantifican el tiempo supuesto para que el aporte del lecho disminuya a la mitad y no fijan un plazo de recuperación.

## Verificación

Después de la compilación habitual se pueden ejecutar desde la raíz del repositorio las pruebas opcionales de Chromium con Playwright. Para un ejecutable local, definir la variable de entorno `CHROMIUM`.

```bash
python panel/verificar_interfaz.py panel/index.html
python panel/verificar_recorrido.py panel/index.html
python panel/verificar_respuestas.py panel/index.html
```
