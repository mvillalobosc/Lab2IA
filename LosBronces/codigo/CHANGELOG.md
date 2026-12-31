# Cambios

## 2026.12.31.3 · 31-12-2026, 18:27 de Santiago

Corrección de series observadas, indicadores, San Enrique y descargas. Nueva selección de fecha con recuento por lugar, últimas fechas por serie, planillas separadas de la SISS, DEIS y Observatorio Ciudadano. Consulta de avisos y redes por fecha, comuna y folio. Nueva página de comunidad en el informe. El modelo E9 conserva el cierre original. [Fuentes, alcance y reproducción](panel/analisis/FUENTES31.md).

## 2026.12.31.2 · 31-12-2026, 17:45 de Santiago

Base E9 de `a785c04`. Se mantienen los ajustes, las series horarias y los tiempos de cierre del río y del mar. [Fuentes y validación](panel/analisis/FUENTES31.md).

- Reporte por fecha con una octava página y CSV de monitoreo local. Mediciones de la Fundación Frente de RIO en Talagante y resultados del INTA en Curacaví y María Pinto. Siete campañas de riego de ACHIPIA con desglose por sector.
- Dos anexos SMA del 29 y 30, informes DGA 441 y 445, 58 lecturas nuevas en Los Almendros, parte del 31 y vigilancia DEIS con SISS.
- Se amplían el diagrama km–tiempo, la grilla y el calendario de mediciones de recuperación. El APR se presenta aparte. Se corrige la fecha que acompaña al mapa del mar en las fuentes de biodiversidad.

## 2026.12.31.1 · 31-12-2026, 15:30 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `ec29b2e`. Calibración nueva (E9, #170, PR #178). Incluye las versiones 2026.12.30.1 a 2026.12.30.6 del panel (PR #164, Manuel Villalobos Cid), que no tenían entrada aquí.

### Modelo
- E9 reemplaza a E7. Quita los 13 factores diarios del aporte residual (`residual_m05`–`m17`, #159), así que deja 17 parámetros libres en vez de 30. Después del cese, el residual es una mezcla de agua neutralizada y solución ácida (#166). Cada muestra se compara con el modelo dentro de ±2 h de su hora (#167). Bajo Los Almendros, el CO₂ en exceso escapa al aire (`k_co2_abajo` 10/h, #162).
- Datos: muestras de la SMA hasta el 28-12 a las 11:10, caudales de la DGA en Los Almendros hasta el 30-12 a las 11:44 y simulación hasta el 28-12 a las 23:00. Mar con HYCOM hasta el 27-12 (el 28 no estaba publicado) y con SMOC y viento hasta el 28-12.
- Comparación con E7 en días no usados para ajustar (bootstrap pareado por días, 50 simulaciones, #177):
  - pH aguas arriba del 21 al 28-12: el error baja de 0,73 a 0,45;
  - pH aguas abajo: de 1,09 a 0,93;
  - Mn aguas abajo: de ×2,05 a ×2,23, apenas significativo;
  - Cu: sin diferencia.
- Dentro de la ventana, el error típico de Mn sube de ×1,56 a ×1,72, porque ya no hay un factor por día. Con el error del modelo, el rango probable sigue conteniendo el 94 % de las muestras de Mn.
- Cifras principales, mediana y rango:
  - Mn descargado: 349 t;
  - Mn al mar: 64 t (29–104), antes 75 t;
  - Cu al mar: 110 t (46–182), antes 206 t.
- E10 se probó y no se adoptó. Hacía que el caudal del San Francisco siguiera la serie DGA diaria. Ajusta mejor dentro de la ventana, pero predice peor el pH aguas arriba (#173).

### Datos
- Datos al 30-12 (#171): informes 439/26 y 440/26 del laboratorio de la DGA, y caudales de Los Almendros. Las celdas `*` (no informado) del laboratorio se omiten (#175).

### Página
- Panel 2026.12.30.1–30.6 (PR #164):
  - recorrido «Paso a paso» y búsqueda del curso de agua más cercano;
  - tabla «Muestras por día» y franja posterior al cierre en el diagrama km–tiempo;
  - «Seres vivos y efectos», con una guía de 672 imágenes con autor y licencia;
  - corte del 30-12 con la ficha 538 de la SNIFA y la vigilancia del Minsal;
  - reporte por fecha.
- Textos de Metodología y del simulador según E9: sin factores diarios, con la tolerancia de hora y con el escape de CO₂ (es/en/pt).
- La frase de nautilus cuenta la muestra ponderada que guardó, no las combinaciones evaluadas.
- La dureza del Mapocho en la comparación con el CCME se lee de `data/vida_acuatica.json`.
- «Qué ha cambiado» incluye E9 (`historial_publicado.json`).
- `data/contraste_terceros_abajo.json` vuelve a la versión calculada con E9. La unión del #164 le había sumado bloques calculados con E7.

## 2026.12.29.2 · 29-12-2026, 14:00 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `574dfec` (E7). El modelo, la calibración y los datos no cambian.

### Página
- Interfaz del PR #127 (Manuel Villalobos Cid), llevada a `panel/fuentes/` (#130, #135): menú de cinco entradas con submenús, banda de título oscura, controles del mapa en una barra con menú de capas, fecha y hora en la barra de tiempo, flechas de estación en la ficha del punto, aviso de que el mapa no determina si el agua es apta, pliegues en los bloques largos y buscadores en la cronología, las fuentes y los documentos de la SMA. La cronología y los documentos muestran primero lo más reciente.
- Textos en `idiomas.js` (es/en/pt). La franja de cifras queda sobre el mapa.

## 2026.12.29.1 · 29-12-2026, 13:30 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `e012e45`. Calibración nueva (E7). Incluye el trabajo del PR #108 (Manuel Villalobos Cid), cuyos datos ya habían entrado en la 2026.12.28.1.

### Modelo
- E7: nautilus con la ventana al 28-12 (hora 825), muestras de la SMA hasta el 27-12 y caudales de la DGA en Los Almendros hasta el 28-12 a las 09:44. Ninguna cifra principal sale del rango publicado con E6: Mn descargado 351 t (314–419), Mn al mar 75 t (42–116), Cu al mar 206 t (135–257).
- El cierre se reajusta con un aporte que no decae después del cese (`cierre_s`, 0,135; 0,019–0,58), por la filtración de 1 L/s que informó la empresa (#114). Es provisorio: se ajustó después de P2 y queda pendiente volver a correr P2 con `cierre_s` libre (#132).
- Descarga: el balance del documento 64 de la SMA (1 L/s desde Trampa de Piedra del 22-12 a las 14:00 al 27-12 a las 14:00) da 340.687 m³. Los textos leen el cierre del balance desde los datos.
- Mar: deriva con HYCOM hasta el 27-12 a las 12 UTC y con SMOC hasta el 28-12.

### Datos
- Índice de SNIFA identificado por el id de cada documento y su sha256 (#122, #123, #124). Las citas a los documentos 32 a 49 se corrieron en uno.

### Página
- La etiqueta «Proyección · muestras hasta el …» del mapa lee la fecha de la última muestra de cada parámetro; antes decía 24 dic en todos los idiomas.
- Novedades, README y LEEME con las fechas de corte de E7.

### Pruebas
- `test_exceso_y_caudal` pide que el fondo suba más de 1,5 veces en algún momento de la ventana, no al final (con E7 el final queda en 1,43 y el máximo en 2,03). Se revisa junto con `cierre_s` (#134).

## 2026.12.28.1 · 28-12-2026, 11:30 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `3db94e5`. El modelo, la ventana simulada y la calibración E6 no cambian. Toma del PR #108 (Manuel Villalobos Cid) lo que no depende de recalibrar.

### Datos
- `scripts/importar_dga_visor.py` (nuevo) baja el Visor ciudadano de calidad de aguas de la DGA y guarda sus archivos sin cambios en `data/dga_visor/crudo/`, con su SHA-256. Desde esas copias escribe `data/dga_visor/mn_cu_visor.csv` y las filas del visor en `data/mediciones_terceros.csv`. Son 497 lecturas de manganeso y cobre, total y disuelto, de todas las estaciones de la SISS (109) y de Aguas Andinas (388), del 18-11 al 17-12, y 16 resultados de cuatro muestras de la DGA del 2-12 (canal El Bollo, Mapocho en Los Almendros, Yerba Loca y Molina) que no estaban entre los informes de laboratorio. Ninguna entra al modelo.
  - Frente a la transcripción del PR #108, las 425 filas coinciden una a una. Se suman 68 lecturas de Aguas Andinas en el agua cruda que llega a planta, del 18 al 25-11: las anteriores al 24-11, y el Mn y el Cu total del 24 y 25-11, que faltaban. Antes del inicio del derrame (24-11 a las 14:00), el Mn total varió entre 0,235 y 0,602 mg/L. También se suman las estaciones 138 y 196 del 19-11 (cuatro lecturas) y los dos resultados «menor que», que quedan en `limite_deteccion`.
  - Los datos son públicos y el sitio no declara licencia.
- Lectura de la SISS del 27-12 a las 07:00 en San Enrique, 0,470 mg/L (BioBioChile y Reporte Mapocho), en la tabla de otras instituciones. Es posterior al fin de la simulación (26-12 a las 23:00) y no se compara con el modelo.

### Página
- Cronología del 27-12, en es/en/pt. La lectura, las 24 horas sin descargas, las bocatomas y el tranque al 87 % vienen de BioBioChile. Las piscinas al 39 % y al 95,5 % y la clausura de Sernageomin vienen del Reporte Mapocho. El bombeo a 36 L/s viene de La Tercera. Las tres fuentes se leyeron el 28-12.
- Dos fuentes nuevas en la lista de fuentes: la vocería del 27 y el visor de la DGA.
- En inglés, las cifras entre 0 y 1 con tres decimales ya no salen con coma («0,012 mg of nickel», «median was 0,526 mg/L»): `localize()` las tomaba por números con punto de miles (#109).

### Pendiente
- La ventana al 27-12 (y al 28-12, con los caudales de la DGA hasta el 28 a las 09:44 y la lectura de la SISS del 28, 0,391 mg/L) espera la recalibración E7 del PR #108.

## 2026.12.26.2 · 26-12-2026, 22:45 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `a3dd32a`. El modelo y los datos de Los Bronces no cambian respecto de la 2026.12.26.1.

### Portada
- Botón «Otros derrames de 2026» junto al título, con doce casos de enero a diciembre fuera de Los Bronces. Punitaqui va como «sin confirmar» y El Teniente como «la empresa lo niega».
- En nueve casos se simulan el río, los canales de la CNR, los pozos de la DGA y los sistemas de agua potable rural. Se pueden cambiar la sustancia, el volumen y el caudal, y descargar el resultado en CSV.
- En los tres volcamientos de camiones se calcula el ácido, la caliza para neutralizarlo y el suelo que moja.
- Cada dato de entrada dice si está publicado o es un supuesto, con el motivo y el rango.

### Datos y código
- `data/otros_2026/`: casos con su fuente, composición de los relaves, caudales mensuales, recorridos, canales, pozos y el derrame de Andina de 2019 que sirve de prueba.
- `panel/analisis/otros_derrames.py` prepara las entradas y `panel/fuentes/otros.js` hace el cálculo, con las mismas ecuaciones de `chile.js` para el río y de `acuifero.js` y `recarga.js` para los pozos.
- `tests/test_otros_derrames.py`: fuentes, supuestos, conservación de la masa en los 27 escenarios y comparación con lo medido en 2019.

## 2026.12.26.1 · 26-12-2026, 21:15 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `a3dd32a`.

### Modelo
- La simulación llega al 26 de diciembre a las 23:00. Se agregan 124 lecturas de la DGA en Los Almendros, hasta el 26 a las 10:44 (`scripts/importar_dga_linea.py --agregar`).
- Los parámetros no cambian. Se rehacen las bandas, la masa al mar y el mapa marino. Manganeso al mar: 84,2 (50,3 a 150,6) t. Cobre al mar: 171,1 (104,6 a 249,6) t.
- `scripts/ajuste_cierre.py --evaluar` compara el modelo con todas las lecturas de la SISS en San Enrique. Metodología explica por qué el modelo queda sobre ellas: el laboratorio también lo está.
- El balance de agua acepta una diferencia de 0,01 m³/s en el mínimo del río Molina, menor que el paso con que informa la DGA.
- El control numérico prueba un cambio de 5 % en el caudal de Los Almendros, antes de 10 %. Con los caudales nuevos, una baja de 10 % deja sin agua al río Molina.

### Datos
- Estado oficial, bocatomas, lechugas y paralización al 26 de diciembre, con entrada nueva en Cronología.
- Impacto: cuatro reportes ciudadanos del 26, fauna muerta informada en San Antonio, muestreo de la Universidad de Chile en El Trapiche, 152 especies revisadas por el SAG y respuesta de la DGA sobre el Maipo. Fotos de iNaturalist para cuatro reportes que ya estaban.

### Página
- Las fechas de cierre de los textos salen de los datos.

## 2026.12.25.9 · 25-12-2026, 23:38 de Santiago

- Se agregan nueve horas al recorrido hasta las 23:00 del 25. La serie del río contiene 754 instantes por punto desde las 14:00 del 24 de noviembre, incluidos los dos extremos.
- Se repiten las simulaciones con las mismas 100 combinaciones de parámetros. Las lecturas de San Enrique del día 25 se comparan con el modelo a su hora y quedan fuera del ajuste.
- La recarga de pozos a través de canales incorpora como supuesto la reapertura a las 21:18. Se respeta el tiempo de viaje por cada canal. Los colores en los pozos indican cambios simulados.
- El último mapa en el mar es del 23 a las 08:00. El balance de deriva termina a las 09:00 de ese día. El aporte del río en la desembocadura sigue hasta las 23:00 del 25.

## 2026.12.25.8 · 25-12-2026, 23:02 de Santiago

Revisión de interfaz sobre la versión 2026.12.25.7. Se conserva la base de Miguel Cárcamo en el commit `096c836`. Se mantienen los cálculos, fechas de corte, fuentes y datos.

- Resumen. Se ajustan las proporciones para ver el reloj con el mapa. El color de fondo y la casilla identifican las capas seleccionadas. En teléfonos se mantienen la condición de proyección y la leyenda encima del mapa de la cuenca. Los indicadores de la cuenca aparecen tras la reproducción.
- Navegación. Simulador y Mediciones quedan junto al Resumen. Se conservan las nueve secciones y sus direcciones.
- Simulador. En móvil, los episodios se eligen con una lista. El detalle está en Caudales y descarga. En el simulador nacional, el botón Simular queda junto al mapa.
- Impacto. La vista inicial presenta seis fichas y el botón Ver más muestra las siguientes. Se puede abrir la cronología por tramo. El CSV conserva todo el registro.
- Pruebas. Se incorporan comprobaciones de la lista de episodios y de la ampliación de fichas en `scripts/verificar_interfaz.py`.

## 2026.12.25.7 · 25-12-2026, 22:45 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `096c836`.

### Modelo
- Se quita el multiplicador de caudal de los afluentes urbanos (`fQ_bajo`). En la 2026.12.25.6 subía un 53 % el caudal de Colina y del Zanjón de la Aguada, y el del modelo en el puente Rinconada de Maipú quedaba un 21 % sobre el que mide la DGA. Sin él es × 1,01. La comprobación queda en `scripts/contraste/caudal_rinconada.py`, con su prueba automática.
- Se repite el ajuste con los dos parámetros que quedan (`fU_bajo` y `k_cu_bajo`), los rangos y todas las comprobaciones.
- Manganeso al mar: de 82,7 (47,7 a 150,4) t a 84,0 (50,1 a 150,3) t. Cobre al mar: de 176,7 (82,5 a 246,1) t a 170,9 (104,5 a 249,4) t.

### Fusión con la rama principal
- Se integran los dos cambios de Miguel Cárcamo de las 22:02 (`096c836`): el rango probable de cobre y sulfato en el Resumen (#88) y el análisis del manganeso en los canales (#89).

### Cronología
- El 24 de diciembre se agrega la medida del Segundo Tribunal Ambiental: un catastro de las zonas fuera del cauce que pudieron recibir contaminantes y muestras de agua, sedimentos, suelos y cultivos.

### Textos corregidos
- La Metodología decía que el modelo no incluye pérdida de cobre en el Maipo. Sí la incluye: usa la de la calibración.
- Las lecturas del ajuste en la Metodología salen ahora de los resultados y no están escritas a mano.
- El README citaba el sesgo y el error de una calibración anterior en las cinco mediciones publicadas.

### Pruebas
- Las 163 pruebas automáticas pasan (`pytest`), incluidas las que comparan Python con el código del navegador.


## 2026.12.25.6 · 25-12-2026, 22:00 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `d873c3c`.

### Modelo
- Velocidad: el multiplicador del Mapocho bajo Los Almendros vale desde el 19 de diciembre, día en que se cerraron las bocatomas de riego (`f_vel_desde` en `riosim/red.py` y `web/riosim.js`, con prueba de paridad). En la 2026.12.25.5 valía en todo el evento y el agua del 7 de diciembre pasaba por los canales unas seis horas antes de lo medido.
- Cobre: la pérdida en el Mapocho bajo Los Almendros actúa sobre todo el cobre del agua. En la 2026.12.25.5 dejaba intacto el natural. El mecanismo (`decaimiento_fondo`) es el que Miguel Cárcamo incorporó a la rama principal (#84).
- Cobre al mar: de 27,3 (2,3 a 160,6) t a 176,7 (82,5 a 246,1) t. Manganeso al mar: de 105,7 (69,8 a 175,4) t a 82,7 (47,7 a 150,4) t.
- Regla `cobre_decantado` (`riosim/observaciones.py`): reconoce las muestras en que el cobre ya decantó. Deja fuera del ajuste la de Las Mercedes del 21-12 a las 05:45, que se sigue mostrando.
- Comprobación nueva con datos que no se usan: `scripts/contraste/canales_dga.py`, con resultados en Metodología.
- Cuatro pruebas descartadas más en `data/ajuste_abajo_pruebas.json`.

### Fusión con la rama principal
- Se integra el cambio de Miguel Cárcamo de las 21:37 (`d873c3c`): el cobre natural también se pierde en el Mapocho (#84) y el mapa del mar dice entre qué valores puede estar el cobre que llega (#70). Su constante para el cobre natural queda en `data/evento.json`. El ajuste de esta versión la reemplaza (`k_cu_bajo`), porque con ella el cobre de los días del derrame queda muy bajo (prueba F en Metodología). Si se borra ese parámetro de `data/calibracion.json`, vuelve la suya.
- No incluye los dos cambios que la rama principal sumó a las 22:02 (`096c836`): el rango probable de cobre y sulfato en el Resumen (#88) y un análisis del manganeso en los canales (#89).

### Impacto
- Los filtros se conservan. Tocar un círculo del mapa o un punto de la cronología muestra esos casos sin cambiar los selectores, y un botón devuelve a los filtros elegidos. Antes ese toque cambiaba el selector de sector.
- Cada opción muestra cuántos casos quedan con los demás filtros.
- Una noticia que nombra varios grupos de animales da un caso por grupo y tramo. Antes solo aparecía en el filtro del primero: al elegir «Peces» no salían los del Club de Golf Los Leones.
- «Ver el río ese día en el mapa» trae un botón para volver al caso, que recupera la zona, el punto y la hora que estaban elegidos.
- 107 casos y 126 publicaciones. Entran los 32 reportes del Observatorio Ciudadano Río Mapocho posteriores al 25 de noviembre, tres observaciones de iNaturalist, la advertencia de la Universidad de Chile, el monitoreo del SAG, el cierre del Parque de los Reyes y la fecha que dio el subsecretario de Agricultura a las muertes del club de golf. El Observatorio queda en los créditos de la sección.

### Datos
- Lectura oficial del 25-12 a las 19:00 en San Enrique: 0,601 mg/L. Se muestra y no entra al modelo.
- Bocatomas de riego: la noche del 25-12 el Gobierno ordenó abrirlas todas. Cambia el mapa, la ficha de cada canal, el texto de pozos y la cronología, que decían 18 de 19 cerradas.
- Cronología hasta la noche del 25 de diciembre, con fuentes.
- Estado de conservación de zorzal y lechuza, y origen exótico de paloma y carpa, con su fuente.
- 161 fuentes en `FUENTES_ACTUALIZADAS.csv`.

### Pruebas
- `scripts/verificar_colores_pozos.py` comparaba con colores escritos a mano y fallaba. Ahora los compara con el recuento que muestra la app, en el mapa y en el simulador.
- `scripts/verificar_interfaz.py` comprueba que los filtros de Impacto se conserven.
- Las 162 pruebas automáticas pasan (`pytest`), incluidas las que comparan Python con el código del navegador.

## 2026.12.25.5 · 25-12-2026, 19:40 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `d949fb8`. El modelo del río y las cifras al mar no cambian frente a la 2026.12.25.4.

### Fusión con la rama principal
- Se integra el cambio de Miguel Cárcamo de las 18:22 (`d949fb8`): varias cifras que estaban escritas a mano ahora salen de los datos. También corrige un texto de la Metodología que seguía describiendo el estudio marino anterior. El mapa del mar usa la deriva propia del proyecto desde la 2026.12.25.4.

### Agua subterránea
- El mapa de pozos abre con el caso de precaución (4 m por día, sin retención de manganeso). Antes abría con el central y ningún pozo cambiaba de color.
- Los 180 pozos parten en verde y pasan a amarillo, naranjo y rojo con el reloj. Al 25-12 a las 14:00 cambian 8, y 6 pasarían la norma de agua potable.
- La leyenda se redujo a dos líneas: colores, velocidad del agua subterránea y una frase con el resultado a la hora elegida y al cumplirse un año.
- Pozo medido de Cuncumén (`data/pozos/pozos_medidos.json`): símbolo propio y ficha con las dos mediciones, las normas y sus antecedentes. No se usa para ajustar el modelo.
- Ficha de cada pozo: fecha en que cambia de color, última medición antes del derrame, profundidad del agua y gráfico con fechas. Botón para ver solo los que cambian.
- Los pozos ya no tapan los rótulos del mapa. Las comunas llevan tilde y ñ.
- Explicación del método reescrita, con el motivo del supuesto con que abre el mapa.

### Resumen
- La nota bajo el mapa parte cerrada, en una línea. «Ver detalle» muestra el resto.
- Se quitó el cuadro emergente que repetía la nota completa.

### Datos
- Registros del Maipo (`MP-01`, `MP-02`): ahora citan la fuente original y los antecedentes del pozo. Antes venían de un medio agregador y contaban cuatro puntos del río, cuando son tres y un pozo.
- Cinco fuentes nuevas en `FUENTES_ACTUALIZADAS.csv`.

### Pruebas
- `tests/test_pozos_medidos.py` y una revisión de los pozos y de la nota en `scripts/verificar_interfaz.py`.
- Las 150 pruebas automáticas pasan (`pytest`), incluidas las que comparan Python con el código del navegador.

## 2026.12.25.4 · 25-12-2026, 18:03 de Santiago

Base: `master` de `miguelcarcamov/mapocho_sim` en `bcbe243`.

### Modelo
- Fusión con `master` hasta `bcbe243`: calibración E4, caudales de la DGA, deriva propia en el mar y descarga estimada desde el río.
- Simulación hasta el 25-12 a las 14:00 (744 horas), con datos hasta el 24.
- Final del evento: `cierre_m` y `cierre_tau_h` describen la caída del aporte después del cese del 20-12 (`riosim/evento.py`, `scripts/ajuste_cierre.py`, `data/ajuste_cierre.json`).
- Mapocho bajo Los Almendros: `fU_bajo`, `fQ_bajo` y `k_cu_bajo` (`scripts/ajuste_abajo.py`, `data/ajuste_abajo.json`).
- El flujo al mar usa el caudal de cada hora y el exceso sobre el río sin descarga.
- El volumen del aporte residual incluye los factores por día y la caída tras el cese.
- La llegada del pulso se mide contra el río sin descarga (`panel/analisis/interpolar.py`).
- Verificación numérica del transporte: balance, convergencia, casos extremos, sensibilidad y error por punto (`scripts/contraste/verificacion_numerica.py`).
- Manganeso al mar: 76,0 (45,3 a 143,6) t en `master`, 105,7 (69,8 a 175,4) t en esta versión. Cobre al mar: 208,0 (111,2 a 266,2) t y 27,3 (2,3 a 160,6) t.

### Datos
- `data/mediciones_terceros.csv`, `data/achipia/canales_21_23dic.csv`, `data/bocatomas_estado.csv` y `data/estado_oficial.json`.
- `data/evidencia_ambiental.csv` y su traducción, y `data/especies_estado.csv`.
- `data/acuifero/parametros_hidrogeologicos.csv` y `data/caudales_rios_atlas2016.csv`.

### App
- Resumen: abre en Santiago, cuenta primero los puntos sobre el límite de riego y compara la proyección de hoy con la lectura oficial. Aviso de carga y atajo a la última medición de pH.
- Impacto: registros documentados con mapa por tramo, cronología unida a la hora del mapa, niveles de evidencia, estado de conservación, filtros y descarga.
- Mediciones: resultados de otras instituciones.
- Metodología: comprobación del final del evento y del Mapocho bajo, con cada muestra.
- Canales: veces sobre el límite de riego, fecha en que el río queda bajo él y línea del límite en el gráfico. Mallarauco figura abierta desde el 24-12.
- Agua subterránea: tres escenarios con referencia, elegibles desde el mapa.
- Simulador de Chile: elegir un río tocándolo, búsqueda por nombre, caudales medios de la DGA, países vecinos y avisos de la ruta.
- Descargas: menú por grupos, cómo citar y un solo formato CSV (punto y coma, coma decimal).
- Cronología: las cifras principales van al inicio.
- Tablas anchas con indicio de desplazamiento, controles de reproducción a la vista en notebooks de pantalla baja, lista de canales más alta y áreas táctiles más grandes en teléfono.
- Textos corregidos: las cinco mediciones publicadas bajo la junta con el Molina sí entran en la calibración.
- Mapa ampliado: ahora agranda el mapa, también en teléfono, y conserva los interruptores de capas.
- Inglés y portugués: se tradujeron los textos nuevos y unas 80 frases con cifras que quedaban en castellano. Los lugares, cargos e instituciones de los registros también se traducen (`panel/fuentes/nombres.js`).
- Textos corregidos: la muestra del 3 de diciembre en Los Almendros se compara en manganeso total (18,73 mg/L), que es lo que simula el modelo. La nota del canal Las Mercedes ya no dice que sea la medición más aguas abajo.

### Pruebas
- `tests/test_ajuste_abajo.py`, `tests/test_ajuste_cierre.py` y dos pruebas del flujo al mar.
- Las 145 pruebas automáticas pasan (`pytest`), incluidas las que comparan Python con el código del navegador.

### Orden del repositorio
- Las notas de las versiones locales 24.3 a 25.2 pasan de la raíz a `docs/versiones/`. No se eliminó ningún archivo del repositorio de Miguel.

## 2026.12.25.3 · 25 de diciembre de 2026, 01:43 de Santiago

Base: `miguelcarcamov/mapocho_sim`, rama `master`, commit `05c274644ca0087c8b64c92ab67a1aca3a91ab73`. El parche incluye también lo que venía en las versiones locales 2026.12.24.3 a 2026.12.25.2.

Los parámetros calibrados y las curvas de concentración no cambian. Los datos observados tampoco.

### Cálculos corregidos

- **Masa que llega al mar** (`scripts/calibrar.py`). El cálculo usaba el caudal del primer día para todo el mes y restaba la concentración inicial. Ahora usa el caudal de cada día y resta lo que el río traería sin el derrame, que se obtiene de una segunda simulación sin la descarga. Si la masa sin pérdidas supera la descargada, el programa se detiene.

| Mediana (percentiles 5 y 95), en toneladas | 2026.12.25.2 | 2026.12.25.3 |
|---|---|---|
| Manganeso que llegó al mar | 33,8 (8,5 a 231,9) | 30,5 (6,5 a 214,5) |
| Cobre que llegó al mar | 5,3 (1,9 a 169,9) | 1,7 (0,0 a 144,2) |
| Manganeso si el río no retuviera nada | 576,7 | 538,2 |
| Cobre si el río no retuviera nada | 476,5 | 421,5 |
| Manganeso descargado | 560,7 | 560,7 |
| Manganeso retenido sobre Junta Molina | 173,0 (46,9 a 356,5) | 175,4 (49,1 a 359,5) |

- **Pozos, canal de Las Mercedes, mezcla en el mar y metales estimados.** También medían el exceso contra el valor inicial. Ahora usan el río sin derrame a la misma hora. El mapa oceánico se reescala solo, porque depende de la masa anterior.
- **Caudal de referencia en Llolleo.** El texto decía 67,9 m³/s y un fondo de 0,194 mg/L, cifras de una calibración anterior. Ahora ambos valores salen de los datos: 59,2 m³/s de promedio y un fondo de 0,170 a 0,191 mg/L.

- **Caudal del Maipo.** Las limitaciones advierten ahora que los 30 m³/s supuestos son muy inferiores a lo que midió la DGA. El valor del modelo no se cambió.

### Simulador

- Cambiar el caudal del río Molina ahora modifica el resultado. Antes la serie diaria reemplazaba el valor escrito por el usuario.
- La masa que llega al mar usa el caudal de cada hora. En la simulación representativa son unas 17 t.
- El indicador «Frente sobre» compara con el río sin derrame. Antes podía atribuir al derrame una superación que se debía solo a la baja del caudal.
- Los episodios usan la composición que midió el laboratorio. El PLS sin neutralizar venía con manganeso, cobre y sulfato en cero. Ahora parte de 1.620, 3.230 y 62.200 mg/L, con 413 L/s durante 48 horas según el balance entregado a la SMA.
- Los episodios hipotéticos usan el caudal que tenía el río en esa fecha y simulan el tiempo necesario para que el agua llegue al mar.
- Cada afluente aparece con su nombre. Antes «Junta Molina» designaba el caudal del río Molina.
- Los sellos distinguen lo medido, lo estimado, lo calibrado y lo supuesto. La acidez extra se expresa en meq/L.
- Se agrega un botón para restablecer los valores del episodio.

### Usabilidad y accesibilidad

- Las etiquetas del mapa del simulador ya no se pisan ni se salen del mapa.
- El selector «Comparar con» ya no se corta en el teléfono, y los indicadores caben en una fila.
- Los enlaces de fuentes tienen al menos 24 px de alto y los gráficos que se desplazan se pueden recorrer con el teclado.
- El límite de la norma en el gráfico se lee sobre fondo blanco y con su valor.
- Los textos nuevos están en español, inglés y portugués.

### Pruebas e integración

- `tests/test_exceso_y_caudal.py` (nuevo) cubre los cálculos corregidos.
- `scripts/verificar_interfaz.py` (nuevo) recorre la aplicación en un navegador sin conexión.
- Dos pruebas fallaban en una copia limpia porque dependían de `conjuntos.js`, que no se versiona. El flujo `tests.yml` ahora genera esas tablas antes de probar.
- Se corrigen en el README las cifras del contraste aguas abajo (sesgo ×1,45 y error típico ×1,74) y el número de documentos de la SMA (56).
