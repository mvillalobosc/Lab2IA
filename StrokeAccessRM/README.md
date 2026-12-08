# StrokeAccessRM

**Visualización interactiva de factores de riesgo de accidente cerebrovascular y accesibilidad hospitalaria en la Región Metropolitana de Santiago.**  
**Interactive visualisation of stroke risk factors and hospital accessibility in the Santiago Metropolitan Region.**

[Español](#español) · [English](#english) · [Capturas / Screenshots](#capturas--screenshots) · [Datos](#7-datos-y-esquema) · [Data](#7-data-and-schema) · [Arquitectura](#9-arquitectura) · [Architecture](#9-architecture)

StrokeAccessRM es una aplicación web estática desarrollada en el Departamento de Ingeniería Informática de la Universidad de Santiago de Chile. Permite explorar 2.371 zonas censales, 52 comunas, factores de riesgo de accidente cerebrovascular (ACV), accesibilidad hospitalaria, isócronas de viaje, perfiles de clustering y la población del Censo 2024 según el tiempo de viaje al hospital. La aplicación funciona en el navegador con Leaflet, abre con doble clic en `index.html` y no requiere backend, base de datos ni proceso de compilación.

StrokeAccessRM is a static web application developed at the Department of Computer Science of Universidad de Santiago de Chile. It allows users to explore 2,371 census zones, 52 municipalities, stroke risk factors, hospital accessibility, travel-time isochrones, clustering profiles, and the 2024 Census population by travel time to hospital. The application runs in the browser with Leaflet, opens with a double click on `index.html`, and requires no backend, database, or build step.

**Despliegue público / Live deployment:** <https://mvillalobosc.diinf.usach.cl/StrokeAccessRM/>

---

## Capturas / Screenshots

### Inicio y guía / Home and guide

| Vista principal / Main view | Guía inicial / Welcome guide |
|---|---|
| ![Vista principal de StrokeAccessRM](assets/screenshot-home.png) | ![Guía inicial de StrokeAccessRM](assets/screenshot-guide.png) |

### Exploración territorial / Territorial exploration

| Resumen comunal / Municipality summary | Red hospitalaria e isócronas / Hospital network and isochrones |
|---|---|
| ![Resumen de la comuna de Puente Alto](assets/screenshot-comuna.png) | ![Hospitales e isócronas de viaje](assets/screenshot-network.png) |

### Consulta y metodología / Point query and methodology

| Consulta de un punto / Point query | Ayuda y metodología / Help and methodology |
|---|---|
| ![Consulta de una zona censal y hospitales cercanos](assets/screenshot-query.png) | ![Modal de ayuda y metodología](assets/screenshot-help.png) |

---

# Español

## 1. ¿Qué es StrokeAccessRM?

StrokeAccessRM es un visor cartográfico para analizar la distribución espacial de factores de riesgo asociados al ACV isquémico y la accesibilidad a centros hospitalarios en la Región Metropolitana de Santiago.

La aplicación integra resultados de microsimulación espacial, análisis de isócronas y clustering. Cada zona censal puede visualizarse según:

- porcentaje de población perteneciente a FONASA A o B;
- incidencia estimada de diabetes;
- incidencia estimada de hipertensión;
- tasa de población adulta mayor;
- tiempo de viaje al hospital que atiende ACV más cercano;
- grupo de clustering con perfil de riesgo y acceso similar.

El visor también incorpora establecimientos hospitalarios de la Región Metropolitana, filtros por tipo, resúmenes comunales y una herramienta para consultar un punto mediante una dirección, la ubicación del navegador o un clic sobre el mapa.

Desde la versión 1.1.0 suma la población del Censo 2024, que el INE publicó por manzana censal el 16 de diciembre de 2025: el visor muestra cuántas personas, y cuántas de 60 años o más, viven a cada tiempo de viaje en la RM y en cada comuna.

El proyecto hermano [StrokeAccessCL](../StrokeAccessCL/) cubre el país completo con 93 establecimientos y coberturas de 30, 45 y 60 minutos. Los dos visores traen copias idénticas de Leaflet 1.9.4 y Leaflet.markercluster, pero cada uno tiene sus propios datos y su propio código.

## 2. Funcionalidades principales

### Indicadores por zona censal

- Mapa coroplético para las 2.371 zonas censales de la Región Metropolitana.
- Seis indicadores intercambiables desde el panel lateral.
- Leyenda dinámica con intervalos y colores específicos para cada variable.
- Información detallada de cada zona mediante ventanas emergentes.
- Atenuación de zonas fuera de la comuna seleccionada.

### Resumen de la RM y de cada comuna

- Tarjeta de resumen visible desde el inicio con toda la Región Metropolitana.
- Selector para las 52 comunas, con ajuste automático del mapa y contorno de la comuna elegida.
- Personas del Censo 2024 según el tiempo en auto al establecimiento con ACV más cercano: una barra por banda de tiempo y una tabla con valores acumulados (hasta 30, 45 y 60 minutos, y más de 60), para todas las edades y para 60 años o más.
- Aviso de qué parte de los habitantes vive en manzanas censales, con una advertencia cuando esa parte es baja, como en San Pedro.
- FONASA A/B, diabetes e hipertensión recalculados sobre la población de 30 años o más de la comuna, con su diferencia en puntos porcentuales respecto de la RM.

### Red asistencial

- 119 establecimientos de nivel hospitalario:
  - 38 hospitales;
  - 74 clínicas (68 de la planilla del DEIS y 6 que agrega StrokeAccessCL);
  - 7 institutos.
- Filtro interactivo por tipo de establecimiento.
- Agrupamiento visual de marcadores con Leaflet.markercluster.
- Pin rojo para los 40 establecimientos con atención de ACV de StrokeAccessCL; el resto aparece como un punto del color de su tipo. Los 21 que atendieron ACV isquémico en la base GRD 2019-2021 muestran además sus egresos.
- Egresos por ACV de cada uno en 2019, 2020 y 2021, con su promedio anual, y enlace «Cómo llegar» a Google Maps.

### Isócronas y accesibilidad

- Tres bandas de tiempo de viaje, las mismas de StrokeAccessCL: hasta 30, de 30 a 45 y de 45 a 60 minutos.
- Activación independiente de cada intervalo.
- Visualización combinada con zonas censales y establecimientos.
- Indicador de minutos al hospital por zona censal: la banda donde vive la mayoría de sus personas.

### Consulta de un punto

- Búsqueda de direcciones mediante Nominatim de OpenStreetMap.
- Uso opcional de la geolocalización del navegador.
- Consulta directa mediante clic en el mapa.
- Identificación de la zona censal usando un algoritmo punto-en-polígono.
- Cálculo del establecimiento más cercano y del establecimiento con ACV más cercano mediante distancia geodésica en línea recta, con enlace «Cómo llegar».
- Presentación del tiempo de viaje de la zona (banda del estudio), de sus personas en el Censo 2024 y de sus indicadores de riesgo.

### Interfaz

- Mismo diseño que StrokeAccessCL: encabezado con el logo del DIINF, panel fijo de cuatro pasos a la izquierda y mapa a la derecha; en el teléfono, el mapa va arriba y el panel debajo.
- Letra Atkinson Hyperlegible Next, pensada para lectura fácil, guardada en `lib/fonts/`, y paleta corporativa USACH.
- Colores de los grupos de clustering y de los tipos de establecimiento revisados para daltonismo con un validador de paletas (separación entre pares con protanopía, deuteranopía y tritanopía). Los grupos ya no usan los colores de los estilos QGIS, porque sus pares rojo y verde se confundían con deuteranopía; el rojo sigue marcando al grupo de acceso bajo. Las rampas y los cortes de los demás indicadores siguen siendo los del estudio.
- Leyenda abajo a la derecha del mapa, con unidades y rangos escritos en cada clase («34,78% o menos», «10 a 20 min»); en el teléfono se pliega.
- Controles accesibles: interruptores con `role="switch"`, botones de alternancia con `aria-pressed`, foco visible, Escape para cerrar los diálogos y foco que vuelve al botón que los abrió.
- Español, inglés y portugués, con números en el formato de cada idioma y detección automática del idioma del navegador.
- Persistencia local del idioma y de la preferencia de mostrar la guía inicial, en `localStorage` con las claves `msrm_lang` y `msrm_seen`. Para volver a ver la guía basta con el botón «Ver guía».
- Ayuda integrada con metodología, fuentes, limitaciones y citas.

## 3. Ejecución local

No se necesita instalar paquetes ni compilar el proyecto.

### Apertura directa

La aplicación abre con doble clic en `index.html`, sin servidor: los datos, la letra y las bibliotecas van dentro de la carpeta. Solo tres funciones necesitan internet: el mapa base de OpenStreetMap, la búsqueda de direcciones (Nominatim) y **Mi ubicación**, que además exige un sitio `https` o `localhost`. Sin conexión, el resto del visor funciona igual.

### Servidor local (opcional)

Desde la carpeta `StrokeAccessRM/`:

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000/`. En `localhost` el navegador permite usar **Mi ubicación**. También puedes usar Apache, Nginx, VS Code Live Server o cualquier otro servidor estático.

## 4. Publicación en GitHub Pages

La aplicación se publica hoy en el servidor del DIINF (enlace al inicio). Esta carpeta no trae flujos de GitHub Actions, plantillas de GitHub ni archivo `.nojekyll`, así que para publicarla con GitHub Pages se usa la opción de desplegar desde una rama:

1. Crea un repositorio en GitHub.
2. Copia el contenido de la carpeta `StrokeAccessRM/` en la raíz del repositorio.
3. Sube los archivos a la rama `main`.
4. Abre **Settings → Pages**.
5. En **Source**, selecciona **Deploy from a branch**, con la rama `main` y la carpeta `/ (root)`.
6. Guarda la configuración y espera a que GitHub publique el sitio.

La URL tendrá una forma similar a:

```text
https://USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/
```

La aplicación utiliza rutas relativas, por lo que funciona correctamente dentro de un repositorio de proyecto y también dentro de una subcarpeta, como `StrokeAccessRM/` en el repositorio Lab2IA. Ningún archivo ni carpeta de la aplicación empieza con guion bajo, de modo que el procesamiento de Jekyll de GitHub Pages no deja nada afuera; si en el futuro se agregan archivos así, conviene crear un archivo vacío `.nojekyll` en la raíz del sitio.

## 5. Flujo de uso

### 5.1 Elegir un indicador

Selecciona una tarjeta en el paso 1 del panel. El mapa y la leyenda se actualizan inmediatamente. Los indicadores disponibles son FONASA A/B, diabetes, hipertensión, adulto mayor, minutos a hospital y clustering.

### 5.2 Enfocar una comuna

El paso 2 parte con el resumen de toda la Región Metropolitana. Al elegir una comuna, la aplicación ajusta la vista, la delimita y muestra su resumen: personas del Censo 2024 por tiempo de viaje y factores de riesgo comparados con la RM. La opción «Toda la Región Metropolitana» vuelve al inicio.

### 5.3 Explorar la red asistencial

Activa **Establecimientos** para mostrar hospitales, clínicas e institutos. Puedes activar o desactivar cada categoría. Los 40 establecimientos con atención de ACV llevan un pin rojo.

Activa **Isócronas de viaje** para mostrar las áreas de cobertura de 10 a 60 minutos. Cada intervalo puede ocultarse de forma independiente.

### 5.4 Consultar un punto

Puedes escribir una dirección, usar la ubicación del dispositivo o tocar el mapa. El visor identifica la zona censal, muestra su tiempo de viaje, sus personas en el Censo 2024 y sus indicadores, y calcula las distancias al establecimiento más cercano y al establecimiento con ACV más cercano.

## 6. Metodología resumida

### Microsimulación espacial

El estudio combinó información del Censo 2017 a nivel de zona censal con variables de la Encuesta CASEN 2022. La población sintética se obtuvo mediante ajuste proporcional iterativo, usando el paquete `rakeR` en R. Las variables comunes para el ajuste fueron edad, escolaridad y sexo.

Los indicadores mostrados se concentran en población de 30 años o más e incluyen diabetes, hipertensión, pertenencia a FONASA A/B y población adulta mayor.

### Accesibilidad e isócronas

Los hospitales que atendieron ACV isquémico se identificaron a partir de registros GRD 2019-2021 y códigos CIE relacionados con infarto cerebral. Desde la versión 1.1.0 la aplicación usa la red de StrokeAccessCL: sus 40 establecimientos con atención de ACV en la RM y sus isócronas de 30, 45 y 60 minutos, calculadas con OpenRouteService (perfil driving-car) desde los 93 establecimientos del país. Las isócronas se unieron y se recortaron a la RM en bandas excluyentes. Al cruzar ambas fuentes aparecieron coordenadas malas en las dos. En StrokeAccessCL se corrigieron cuatro (Clínica Alemana La Dehesa, Hospital Clínico Fach, Hospital Clínico U. de Chile y Hospital Clínico UC Christus) y se sacaron sus isócronas, que estaban calculadas desde el lugar equivocado, hasta que se vuelvan a calcular con OpenRouteService. En la planilla del DEIS estaban mal la Clínica Indisa, el Hospital Militar y la Clínica Hospital del Profesor, que ahora usan la posición de StrokeAccessCL, que calza con su dirección.

### Clustering

Las zonas censales se agruparon mediante K-Means con cinco grupos, seleccionados mediante el método de la silueta. El modelo usa diabetes, hipertensión, FONASA A/B, tasa de adulto mayor y tiempo al hospital.

### Población 2024 por tiempo de viaje

El INE publicó el 16 de diciembre de 2025 el conteo del Censo de Población y Vivienda 2024 por manzana censal, con su cartografía. Para la versión 1.1.0 se cruzaron las 66.873 manzanas de la RM (ciudades, pueblos y aldeas) con las isócronas de StrokeAccessCL: cuando una isócrona corta una manzana, sus personas se reparten según la fracción de su área que queda dentro (intersección proporcional), y las bandas se acumulan, de modo que la de 60 minutos incluye a las de 30 y 45. Las manzanas reúnen a 7.059.040 de los 7.400.741 habitantes de la RM (95,4%). Quienes viven en zonas rurales dispersas no tienen manzana y quedan fuera, lo que pesa en comunas rurales como San Pedro, donde las manzanas reúnen a 933 de sus 11.108 habitantes (8,4%).

Con este cálculo, el 98,7% de las personas en manzanas vive a 30 minutos o menos en auto de un establecimiento con ACV, el 99,7% a 45 minutos o menos y el 99,8% a 60 minutos o menos; entre las personas de 60 años o más, esas cifras son 99,0%, 99,7% y 99,8%. Son las mismas cifras de la RM en StrokeAccessCL. El indicador «Minutos a hospital» de cada zona censal de 2017 es la banda donde vive al menos la mitad de sus personas: cada manzana se asigna a la zona que contiene su punto interior; en las 386 zonas sin manzanas se usa la banda que cubre al menos la mitad de su superficie. Las personas de cada zona censal de 2017 se obtienen con el mismo reparto por área entre manzanas y zonas. El cálculo se hizo fuera de la aplicación y su resultado queda en `data/censo2024.js`.

### Diferencia entre el estudio y esta aplicación

La tesis desplegó originalmente los resultados mediante ArcGIS Online. StrokeAccessRM implementa un visor web independiente con Leaflet, datos locales y funciones adicionales de consulta, filtros, internacionalización y cálculo en el navegador.

## 7. Datos y esquema

Los datos se distribuyen como objetos GeoJSON asignados a variables globales JavaScript. Esto permite cargar la aplicación sin realizar solicitudes a un backend.

### `data/resultados.js`

Contiene 2.371 zonas censales en `window.DATA_RESULTADOS`.

| Campo | Descripción |
|---|---|
| `geocodigo` | Identificador de la zona censal. |
| `nom_comuna` | Nombre de la comuna. |
| `codigo_com` | Código de la comuna. |
| `P_AB` | Porcentaje estimado de población FONASA A/B sobre población de 30 años o más. |
| `P_DB_Diabe` | Porcentaje estimado de diabetes. |
| `P_HT` | Porcentaje estimado de hipertensión. |
| `FonasaAoB` | Conteo estimado de personas FONASA A/B. |
| `Diabetes` | Conteo estimado de personas con diabetes. |
| `Hipertensi` | Conteo estimado de personas con hipertensión. |
| `POB_30_MAS` | Población de 30 años o más. |
| `POB_60_MAS` | Población de 60 años o más. |
| `TASA_ADULT` | Tasa de población de 60 años o más respecto de la población de 30 años o más. |
| `minutos_vi` | Tiempo de viaje al hospital del estudio original, en tramos de 10 minutos. Desde la versión 1.1.0 la aplicación ya no lo usa: el indicador «Minutos a hospital» sale de `banda_zona` en `data/censo2024.js`. Toma los valores 10, 20, 30, 40, 50, 60 y 70 (70 = más de 60). |
| `cluster` | Grupo K-Means, de 0 a 4. |

Todos los campos de las zonas vienen completos, sin valores nulos. Los nombres truncados a diez caracteres (`P_DB_Diabe`, `Hipertensi`, `TASA_ADULT`, `minutos_vi`) se conservan tal como vienen en los datos.

### `data/comunas.js`

Contiene 52 límites comunales en `window.DATA_COMUNAS`.

| Campo | Descripción |
|---|---|
| `NOM_COMUNA` | Nombre de la comuna. |
| `CUT` | Código Único Territorial. |
| `NOM_PROVIN` | Provincia. |

### `data/isocronas.js`

Contiene tres geometrías multipoligonales en `window.DATA_ISOCRONAS`, con las isócronas de StrokeAccessCL unidas y recortadas a la RM. El campo `contour` identifica las bandas excluyentes de 30, 45 y 60 minutos.

### `data/hospitales.js`

Contiene 119 establecimientos en `window.DATA_HOSPITALES`. Los seis que agrega StrokeAccessCL traen además `fuente: "StrokeAccessCL"`.

| Campo | Descripción |
|---|---|
| `nombre` | Nombre del establecimiento. |
| `tipo` | Hospital, clínica o instituto. |
| `comuna` | Comuna del establecimiento. |
| `acv` | Indica si el establecimiento forma parte de los hospitales que atendieron ACV en la base analizada. |
| `f2019`, `f2020`, `f2021` | Frecuencia de atención de ACV por año. Solo existe en los 21 establecimientos de la base GRD. |
| `fprom` | Promedio anual. Solo existe en los 21 establecimientos de la base GRD. |

### `data/censo2024.js`

Contiene, en `window.DATA_CENSO2024`, las personas del Censo 2024 por tiempo de viaje. No es GeoJSON, sino un objeto con estos campos.

| Campo | Descripción |
|---|---|
| `generado`, `fuente` | Fecha del cálculo y fuente de los datos. |
| `bandas` | Límites de las bandas acumuladas, en minutos: 30, 45 y 60. |
| `rm` | Totales de la RM: `pob` (habitantes), `per` y `p60` (personas y personas de 60 años o más en manzanas censales), y `c` y `a` (lo mismo a 30, 45 y 60 minutos o menos). |
| `comunas` | Los mismos campos para cada una de las 52 comunas, con el `CUT` como clave. |
| `zonas` | Personas y personas de 60 años o más en manzanas para 2.121 zonas censales de 2017, con el `geocodigo` como clave. Las 250 zonas restantes no tienen personas en manzanas censales. |
| `isocronas`, `banda_zona` | Origen de las isócronas (StrokeAccessCL) y, en `banda_zona.z`, la banda de cada una de las 2.371 zonas censales (30, 45, 60 o 70 para más de 60), con su método en `banda_zona.metodo`. |

El detalle de cada archivo, con sus tamaños y conteos, está en [data/README.md](data/README.md).

## 8. Dependencias

### Incluidas localmente

- Leaflet 1.9.4.
- Leaflet.markercluster.
- Letra Atkinson Hyperlegible Next (`lib/fonts/`, licencia SIL Open Font License 1.1).
- Logo del DIINF (`img/logo-diinf.png`).
- Datos geográficos y lógica de la aplicación.

### Servicios remotos

- Teselas de OpenStreetMap (`tile.openstreetmap.org`) para el mapa base.
- Nominatim/OpenStreetMap para búsqueda de direcciones.

Si no existe conexión, los indicadores, límites, isócronas, establecimientos, la población 2024 y los cálculos locales siguen disponibles; solo faltan el mapa base y la búsqueda de direcciones.

## 9. Arquitectura

```text
Navegador
  │
  ├── index.html
  │     ├── interfaz y diseño responsive
  │     ├── internacionalización ES / EN / PT
  │     ├── configuración de indicadores y colores
  │     ├── renderizado Leaflet / GeoJSON
  │     ├── filtros y resúmenes comunales
  │     ├── consulta punto-en-polígono
  │     ├── cálculo de distancia Haversine
  │     └── modales, guía y persistencia local
  │
  ├── data/
  │     ├── resultados.js
  │     ├── comunas.js
  │     ├── isocronas.js
  │     ├── hospitales.js
  │     └── censo2024.js
  │
  ├── img/
  │     └── logo del DIINF
  │
  └── lib/
        ├── Leaflet 1.9.4
        ├── Leaflet.markercluster
        └── fonts/ (Atkinson Hyperlegible Next)
```

### Flujo de carga

```text
Cargar bibliotecas locales
  ↓
Cargar objetos GeoJSON como variables globales
  ↓
Inicializar mapa y capas
  ↓
Construir tarjetas, leyendas, selectores y filtros
  ↓
Aplicar idioma inicial
  ↓
Renderizar zonas censales y activar interacciones
```

### Cálculos en el navegador

- **Punto-en-polígono:** ray casting sobre polígonos y multipolígonos GeoJSON.
- **Distancia:** fórmula de Haversine entre el punto consultado y cada establecimiento.
- **Resumen de la RM y comunal:** suma de conteos y recálculo de porcentajes sobre población agregada; las personas por tiempo de viaje se leen de `data/censo2024.js`.
- **Estilos:** selección de intervalos y colores en función del indicador activo.

## 10. Estructura del repositorio

```text
StrokeAccessRM/
├── index.html
├── README.md
├── LICENSE.md
├── CITATION.cff
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── THIRD_PARTY_NOTICES.md
├── assets/
│   ├── README.md
│   ├── screenshot-home.png
│   ├── screenshot-guide.png
│   ├── screenshot-comuna.png
│   ├── screenshot-network.png
│   ├── screenshot-query.png
│   └── screenshot-help.png
├── data/
│   ├── README.md
│   ├── resultados.js
│   ├── comunas.js
│   ├── isocronas.js
│   ├── hospitales.js
│   └── censo2024.js
├── img/
│   └── logo-diinf.png
├── lib/
│   ├── README.md
│   ├── leaflet.js
│   ├── leaflet.css
│   ├── leaflet.markercluster.js
│   ├── MarkerCluster.css
│   ├── MarkerCluster.Default.css
│   ├── fonts/
│   │   ├── atkinson-next-400.woff2
│   │   ├── atkinson-next-400-italic.woff2
│   │   ├── atkinson-next-700.woff2
│   │   └── atkinson-next-800.woff2
│   └── images/
│       ├── layers.png
│       ├── layers-2x.png
│       ├── marker-icon.png
│       ├── marker-icon-2x.png
│       └── marker-shadow.png
└── scripts/
    ├── README.md
    └── validate-data.mjs
```

Cada carpeta tiene un README propio con el detalle de sus archivos: [assets/](assets/README.md), [data/](data/README.md), [lib/](lib/README.md) y [scripts/](scripts/README.md). Dentro del repositorio Lab2IA, la aplicación vive en la carpeta `StrokeAccessRM/`.

## 11. Desarrollo

La aplicación no utiliza un sistema de compilación. Para modificarla:

1. edita `index.html` o los archivos de `data/`;
2. abre `index.html` con doble clic o desde un servidor estático;
3. abre las herramientas de desarrollo del navegador;
4. prueba indicadores, comunas, establecimientos, isócronas y consulta de puntos;
5. prueba español, inglés y portugués;
6. ejecuta la validación de datos;
7. actualiza las capturas cuando cambie la interfaz.

Los cortes de clase de cada indicador y sus rampas de color están escritos en `index.html` (constantes `RAMPS` e `INDICATORS`) y reproducen los estilos QGIS del estudio. Las excepciones son la diabetes, cuya rampa roja tenía los tonos más oscuros casi iguales y en la versión 1.1.0 se cambió por una de un solo tono con saltos parejos, y los minutos al hospital y las isócronas (`BANDAS`, `ISO_COLORS`), que desde esa versión usan las bandas y los colores de StrokeAccessCL. Los colores de los grupos (`CLUSTER_COLORS`) y de los tipos de establecimiento (`TIPO_STYLE`) se cambiaron en la versión 1.1.0 por paletas validadas para daltonismo. Si cambian los datos, hay que revisar esos cortes a mano.

### Validación local

Con Node.js 20.11 o superior (el script usa `import.meta.dirname`):

```bash
node scripts/validate-data.mjs
```

El script comprueba la existencia de los archivos principales, la estructura GeoJSON, los campos requeridos y las cantidades esperadas de zonas, comunas, isócronas y establecimientos. Las cantidades esperadas (2.371 zonas, 52 comunas, 3 isócronas, 119 establecimientos, 40 con atención de ACV y 21 de ellos con egresos GRD) están escritas en el script: si los datos cambian a propósito, hay que actualizarlas allí. También revisa `data/censo2024.js`: que traiga las 52 comunas de `data/comunas.js`, que los totales de la RM sean la suma de las comunas, que los valores acumulados no bajen de una banda a la siguiente ni superen a las personas en manzanas, y que cada zona exista en `data/resultados.js`.

## 12. Lista de pruebas

### Visualización

- [ ] Cargar las 2.371 zonas censales.
- [ ] Cambiar entre los seis indicadores.
- [ ] Verificar intervalos y leyendas.
- [ ] Abrir la información de una zona censal.
- [ ] Restablecer la vista completa.

### Comunas

- [ ] Seleccionar una comuna.
- [ ] Verificar el ajuste del mapa.
- [ ] Revisar la tabla de personas por tiempo de viaje y los tres factores de riesgo.
- [ ] Volver a toda la Región Metropolitana.

### Red asistencial

- [ ] Activar y desactivar establecimientos.
- [ ] Filtrar hospitales, clínicas e institutos.
- [ ] Abrir un establecimiento y revisar su información.
- [ ] Activar isócronas.
- [ ] Ocultar intervalos individuales.

### Consulta

- [ ] Consultar una dirección válida.
- [ ] Probar una dirección no encontrada.
- [ ] Consultar mediante clic en el mapa.
- [ ] Probar geolocalización en HTTPS.
- [ ] Verificar la zona y los dos establecimientos más cercanos.

### Interfaz

- [ ] Cambiar entre español, inglés y portugués.
- [ ] Probar la guía inicial y la opción de no volver a mostrarla.
- [ ] Abrir la ayuda metodológica.
- [ ] Probar en escritorio y pantalla estrecha.
- [ ] Confirmar que no existan errores en la consola.

## 13. Privacidad

Las capas geográficas y los cálculos principales se procesan localmente en el navegador. La aplicación no incluye un backend propio que reciba consultas o ubicaciones.

La búsqueda de direcciones envía el texto escrito a Nominatim/OpenStreetMap. La función **Mi ubicación** solicita permiso al navegador y usa las coordenadas solo durante la sesión para realizar el cálculo local. La política final de privacidad también depende del servidor donde se publique la aplicación y de cualquier modificación posterior.

## 14. Limitaciones

- Los tiempos de viaje corresponden a condiciones ideales y no incorporan tráfico, hora del día ni respuesta de ambulancia.
- Las isócronas se refieren a los hospitales incluidos en el análisis original y no se recalculan dinámicamente.
- La cercanía calculada al consultar un punto usa distancia en línea recta, no una ruta vial.
- Los indicadores combinan fuentes de distintos años: Censo 2017, GRD 2019-2021, CASEN 2022 y Censo 2024.
- Los factores de riesgo y los grupos vienen de la microsimulación del estudio (Censo 2017 y CASEN 2022) y no se actualizaron, porque el Censo 2024 no trae datos de salud. Los conteos de 30+ y 60+ de la microsimulación son la base de esas tasas y no equivalen a la población censal.
- La población 2024 por tiempo de viaje solo cuenta a quienes viven en manzanas censales (95,4% de la RM); en comunas rurales esa parte puede ser baja.
- Las personas 2024 de cada zona censal son una estimación por superposición de áreas entre las manzanas de 2024 y las zonas de 2017.
- La microsimulación genera estimaciones para zonas pequeñas; no reemplaza registros clínicos individuales.
- La búsqueda de direcciones requiere conexión a Nominatim.
- El mapa base requiere conexión a los servidores de teselas.
- Las geometrías fueron simplificadas para facilitar su uso en la web.

## 15. Citación y créditos

### Tesis

> Garrido Delgado, D. A. (2023). *Análisis espacial y temporal para la caracterización de la cobertura hospitalaria y accesibilidad de los servicios de atención del Accidente Cerebrovascular en la Región Metropolitana de Santiago de Chile* [Tesis de Ingeniería de Ejecución en Computación e Informática, Universidad de Santiago de Chile].

**Profesor guía:** Manuel Villalobos Cid.  
**Profesor co-guía:** Matías Escudero Bell.

### Artículo

> Garrido-Delgado, D., Lillo-Vidal, J., Escudero-Bell, M., Hurtado-Meneses, V., & Villalobos-Cid, M. (2025). Spatiotemporal characterisation of stroke care accessibility and hospital coverage in the Santiago Metropolitan Region. *2025 21st International Symposium on Biomedical Image Processing and Analysis (SIPAIM)*, 1-5. <https://doi.org/10.1109/SIPAIM67325.2025.11283388>

### Créditos

- **Diego Andrés Garrido Delgado:** investigación original, preparación y análisis de datos.
- **Manuel Villalobos Cid:** profesor guía, adaptación y mantenimiento del visor.
- **Matías Escudero Bell:** profesor co-guía.
- **José Lillo Vidal y Victoria Hurtado Meneses:** coautoría del artículo SIPAIM 2025.
- **Departamento de Ingeniería Informática, Universidad de Santiago de Chile:** contexto institucional.

La preparación del repositorio y la organización de la documentación recibieron apoyo asistido por IA. La revisión técnica, la validación y la responsabilidad final corresponden a los autores y mantenedores.

## 16. Licencia

El código del repositorio se distribuye bajo la licencia MIT incluida en `LICENSE.md`. Las bibliotecas de terceros conservan sus licencias originales; revisa `THIRD_PARTY_NOTICES.md`.

---

# English

## 1. What is StrokeAccessRM?

StrokeAccessRM is a web map for analysing the spatial distribution of risk factors associated with ischaemic stroke and accessibility to hospital services in the Santiago Metropolitan Region.

The application combines spatial microsimulation, isochrone analysis, and clustering results. Each census zone can be displayed according to:

- the percentage of the population enrolled in FONASA groups A or B;
- estimated diabetes incidence;
- estimated hypertension incidence;
- older-adult population rate;
- travel time to the nearest hospital treating stroke;
- clustering group with a similar risk and accessibility profile.

The viewer also includes hospital-level facilities, filters by facility type, municipality summaries, and a point-query tool based on an address, browser location, or map click.

Since version 1.1.0 it adds the 2024 Census population, which INE published by census block on 16 December 2025: the viewer shows how many people, and how many aged 60 or older, live at each travel time in the RM and in each municipality.

The sibling project [StrokeAccessCL](../StrokeAccessCL/) covers all of Chile with 93 facilities and 30, 45 and 60 minute coverage. Both viewers bundle identical copies of Leaflet 1.9.4 and Leaflet.markercluster, but each one has its own data and its own code.

## 2. Main capabilities

### Census-zone indicators

- Choropleth map for 2,371 census zones.
- Six indicators selected from the side panel.
- Dynamic legends with indicator-specific breaks and colours.
- Detailed pop-ups for individual census zones.
- Visual dimming outside the selected municipality.

### Metropolitan Region and municipality summary

- Summary card shown from the start for the whole Metropolitan Region.
- Selector covering all 52 municipalities, with automatic map fit and the outline of the selected municipality.
- 2024 Census people by driving time to the nearest stroke facility: a bar by time band and a table with cumulative values (up to 30, 45 and 60 minutes, and more than 60), for all ages and for people aged 60 or older.
- Note on the share of inhabitants living in census blocks, with a warning when that share is low, as in San Pedro.
- FONASA A/B, diabetes and hypertension recomputed over the municipality's population aged 30 or older, with their difference in percentage points from the RM.

### Healthcare network

- 119 hospital-level facilities:
  - 38 hospitals;
  - 74 clinics (68 from the DEIS table and 6 added from StrokeAccessCL);
  - 7 institutes.
- Interactive filtering by facility type.
- Marker clustering with Leaflet.markercluster.
- Red pin for the 40 facilities with stroke care from StrokeAccessCL; the rest appear as a dot in the colour of their type. The 21 that treated ischaemic stroke in the 2019-2021 DRG dataset also show their discharges.
- Stroke discharges of each one for 2019, 2020 and 2021, with the annual mean, and a "Directions" link to Google Maps.

### Isochrones and accessibility

- Three travel-time bands, the same as in StrokeAccessCL: up to 30, 30 to 45 and 45 to 60 minutes.
- Independent control of each interval.
- Combined display with census zones and healthcare facilities.
- Minutes-to-hospital indicator by census zone: the band where most of its people live.

### Point query

- Address search through OpenStreetMap Nominatim.
- Optional browser geolocation.
- Direct query by clicking the map.
- Census-zone identification with a point-in-polygon algorithm.
- Calculation of the nearest facility and nearest stroke facility using straight-line geodesic distance, with a "Directions" link.
- Display of the zone's travel time (study band), its 2024 Census people, and its risk indicators.

### Interface

- Same design as StrokeAccessCL: a header with the DIINF logo, a fixed four-step panel on the left and the map on the right; on phones, the map goes on top and the panel below.
- Atkinson Hyperlegible Next, a typeface designed for easy reading, stored in `lib/fonts/`, and the USACH corporate palette.
- Clustering-group and facility-type colours checked for colour-vision deficiency with a palette validator (pair separation under protanopia, deuteranopia and tritanopia). The groups no longer use the QGIS style colours, because their red and green pairs were confused under deuteranopia; red still marks the low-access group. The ramps and breaks of the other indicators are still those of the study.
- Legend at the bottom right of the map, with units and ranges written in each class ("34.78% or less", "10 to 20 min"); on phones it folds.
- Accessible controls: switches with `role="switch"`, toggle buttons with `aria-pressed`, visible focus, Escape to close dialogs and focus returning to the button that opened them.
- Spanish, English, and Portuguese, with numbers in each language's format and automatic browser-language detection.
- Local persistence of language and welcome-guide preference, in `localStorage` under the keys `msrm_lang` and `msrm_seen`. The "View guide" button shows the guide again.
- Integrated help covering methods, sources, limitations, and citation.

## 3. Local execution

No package installation or build process is required.

### Direct opening

The application opens with a double click on `index.html`, without a server: the data, the typeface and the libraries are inside the folder. Only three features need the internet: the OpenStreetMap base map, address search (Nominatim) and **My location**, which also requires an `https` or `localhost` site. Without a connection, the rest of the viewer works the same.

### Local server (optional)

From the `StrokeAccessRM/` folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`. On `localhost` the browser allows **My location**. Apache, Nginx, VS Code Live Server, and other static servers can also be used.

## 4. Publishing with GitHub Pages

The application is currently published on the DIINF server (link at the top). This folder has no GitHub Actions workflows, GitHub templates or `.nojekyll` file, so publishing it with GitHub Pages uses the deploy-from-a-branch option:

1. Create a GitHub repository.
2. Copy the contents of the `StrokeAccessRM/` folder to the repository root.
3. Push the files to the `main` branch.
4. Open **Settings → Pages**.
5. Under **Source**, select **Deploy from a branch**, with the `main` branch and the `/ (root)` folder.
6. Save the configuration and wait for GitHub to publish the site.

The address will follow this pattern:

```text
https://USERNAME.github.io/REPOSITORY-NAME/
```

The application uses relative paths, so it works from a project repository and also from a subfolder, such as `StrokeAccessRM/` in the Lab2IA repository. No file or folder of the application starts with an underscore, so GitHub Pages' Jekyll processing leaves nothing out; if such files are added later, create an empty `.nojekyll` file at the site root.

## 5. User workflow

### 5.1 Select an indicator

Choose a card in step 1 of the panel. The map and legend update immediately. Available indicators are FONASA A/B, diabetes, hypertension, older adults, minutes to hospital, and clustering.

### 5.2 Focus on a municipality

Step 2 starts with the summary of the whole Metropolitan Region. When you choose a municipality, the application fits the map, outlines it and presents its summary: 2024 Census people by travel time and risk factors compared with the RM. The "Entire Metropolitan Region" option goes back to the start.

### 5.3 Explore the healthcare network

Enable **Facilities** to show hospitals, clinics, and institutes. Each category can be controlled separately. The 40 facilities with stroke care carry a red pin.

Enable **Travel-time isochrones** to display 10-60 minute coverage areas. Each interval can be hidden independently.

### 5.4 Query a point

Enter an address, use the device location, or click the map. The viewer identifies the census zone, displays its travel time, its 2024 Census people and its indicators, and calculates distances to the nearest facility and nearest stroke facility.

## 6. Method summary

### Spatial microsimulation

The study combined 2017 Census information at census-zone level with variables from the 2022 CASEN survey. A synthetic population was generated through iterative proportional fitting with the `rakeR` package in R. Age, education, and sex were used as shared constraint variables.

The displayed indicators focus on the population aged 30 or older and include diabetes, hypertension, FONASA A/B, and older-adult population.

### Accessibility and isochrones

Hospitals treating ischaemic stroke were identified from 2019-2021 DRG records and ICD codes related to cerebral infarction. Since version 1.1.0 the application uses the StrokeAccessCL network: its 40 facilities with stroke care in the RM and its 30, 45 and 60 minute isochrones, computed with OpenRouteService (driving-car profile) from the 93 facilities of the country. The isochrones were merged and clipped to the RM in exclusive bands. Crossing both sources showed wrong coordinates in each. In StrokeAccessCL four were corrected (Clínica Alemana La Dehesa, Hospital Clínico Fach, Hospital Clínico U. de Chile and Hospital Clínico UC Christus) and their isochrones, computed from the wrong place, were removed until they are recomputed with OpenRouteService. In the DEIS table the Clínica Indisa, the Hospital Militar and the Clínica Hospital del Profesor were wrong, and they now use the StrokeAccessCL position, which matches their address.

### Clustering

Census zones were grouped with K-Means into five groups selected using the silhouette method. The model uses diabetes, hypertension, FONASA A/B, older-adult rate, and hospital travel time.

### 2024 population by travel time

On 16 December 2025 INE published the 2024 Population and Housing Census counts by census block, with their cartography. For version 1.1.0 the 66,873 census blocks of the RM (cities, towns and villages) were overlaid on the StrokeAccessCL isochrones: when an isochrone cuts a block, its people are split by the share of its area inside (proportional intersection), and the bands are cumulative, so the 60 minute band includes the 30 and 45 minute ones. Census blocks hold 7,059,040 of the 7,400,741 inhabitants of the RM (95.4%). People living in scattered rural areas have no block and are left out, which matters in rural municipalities such as San Pedro, where blocks hold 933 of its 11,108 inhabitants (8.4%).

With this calculation, 98.7% of the people in census blocks live within 30 minutes by car of a stroke facility, 99.7% within 45 minutes and 99.8% within 60 minutes; among people aged 60 or older, those figures are 99.0%, 99.7% and 99.8%. These are the same RM figures as in StrokeAccessCL. The «Minutes to hospital» indicator of each 2017 census zone is the band where at least half of its people live: each block is assigned to the zone that contains its interior point; in the 386 zones without blocks the band covering at least half of its area is used. The people of each 2017 census zone follow the same area split between blocks and zones. The calculation was done outside the application and its result is stored in `data/censo2024.js`.

### Difference between the study and this application

The thesis originally deployed results through ArcGIS Online. StrokeAccessRM implements an independent Leaflet viewer with local data and additional point-query, filtering, internationalisation, and browser-side calculation features.

## 7. Data and schema

Data are distributed as GeoJSON objects assigned to global JavaScript variables. The browser can load all analytical layers without a backend.

### `data/resultados.js`

Contains 2,371 census zones in `window.DATA_RESULTADOS`.

| Field | Description |
|---|---|
| `geocodigo` | Census-zone identifier. |
| `nom_comuna` | Municipality name. |
| `codigo_com` | Municipality code. |
| `P_AB` | Estimated FONASA A/B percentage among people aged 30 or older. |
| `P_DB_Diabe` | Estimated diabetes percentage. |
| `P_HT` | Estimated hypertension percentage. |
| `FonasaAoB` | Estimated FONASA A/B count. |
| `Diabetes` | Estimated diabetes count. |
| `Hipertensi` | Estimated hypertension count. |
| `POB_30_MAS` | Population aged 30 or older. |
| `POB_60_MAS` | Population aged 60 or older. |
| `TASA_ADULT` | Population aged 60 or older relative to the population aged 30 or older. |
| `minutos_vi` | Hospital travel time from the original study, in 10 minute bands. Since version 1.1.0 the application no longer uses it: the «Minutes to hospital» indicator comes from `banda_zona` in `data/censo2024.js`. It takes the values 10, 20, 30, 40, 50, 60 and 70 (70 = more than 60). |
| `cluster` | K-Means group from 0 to 4. |

Every census-zone field is filled, with no null values. The names truncated to ten characters (`P_DB_Diabe`, `Hipertensi`, `TASA_ADULT`, `minutos_vi`) are kept as they come in the data.

### `data/comunas.js`

Contains 52 municipality boundaries in `window.DATA_COMUNAS`.

| Field | Description |
|---|---|
| `NOM_COMUNA` | Municipality name. |
| `CUT` | Unique territorial code. |
| `NOM_PROVIN` | Province. |

### `data/isocronas.js`

Contains three multipolygon geometries in `window.DATA_ISOCRONAS`, with the StrokeAccessCL isochrones merged and clipped to the RM. The `contour` field identifies the exclusive 30, 45 and 60 minute bands.

### `data/hospitales.js`

Contains 119 facilities in `window.DATA_HOSPITALES`. The six added from StrokeAccessCL also carry `fuente: "StrokeAccessCL"`.

| Field | Description |
|---|---|
| `nombre` | Facility name. |
| `tipo` | Hospital, clinic, or institute. |
| `comuna` | Municipality. |
| `acv` | Whether the facility belongs to the stroke-treating hospitals in the analysed dataset. |
| `f2019`, `f2020`, `f2021` | Stroke-care frequency by year. Present only in the 21 facilities of the DRG dataset. |
| `fprom` | Annual mean. Present only in the 21 facilities of the DRG dataset. |

### `data/censo2024.js`

Holds, in `window.DATA_CENSO2024`, the 2024 Census people by travel time. It is not GeoJSON but an object with these fields.

| Field | Description |
|---|---|
| `generado`, `fuente` | Date of the calculation and data source. |
| `bandas` | Limits of the cumulative bands, in minutes: 30, 45 and 60. |
| `rm` | RM totals: `pob` (inhabitants), `per` and `p60` (people and people aged 60 or older in census blocks), and `c` and `a` (the same within 30, 45 and 60 minutes). |
| `comunas` | The same fields for each of the 52 municipalities, keyed by `CUT`. |
| `zonas` | People and people aged 60 or older in census blocks for 2,121 census zones from 2017, keyed by `geocodigo`. The other 250 zones have no people in census blocks. |
| `isocronas`, `banda_zona` | Origin of the isochrones (StrokeAccessCL) and, in `banda_zona.z`, the band of each of the 2,371 census zones (30, 45, 60, or 70 for more than 60), with its method in `banda_zona.metodo`. |

Details on each file, with sizes and counts, are in [data/README.md](data/README.md).

## 8. Dependencies

### Bundled locally

- Leaflet 1.9.4.
- Leaflet.markercluster.
- Atkinson Hyperlegible Next typeface (`lib/fonts/`, SIL Open Font License 1.1).
- DIINF logo (`img/logo-diinf.png`).
- Geographic data and application logic.

### Remote services

- OpenStreetMap tiles (`tile.openstreetmap.org`) for the base map.
- Nominatim/OpenStreetMap for address search.

Without a connection, indicators, boundaries, isochrones, facilities, the 2024 population and local calculations remain available; only the base map and address search are missing.

## 9. Architecture

```text
Browser
  │
  ├── index.html
  │     ├── responsive interface
  │     ├── ES / EN / PT internationalisation
  │     ├── indicator and colour configuration
  │     ├── Leaflet / GeoJSON rendering
  │     ├── filters and municipality summaries
  │     ├── point-in-polygon query
  │     ├── Haversine distance calculation
  │     └── modals, guide, and local persistence
  │
  ├── data/
  │     ├── resultados.js
  │     ├── comunas.js
  │     ├── isocronas.js
  │     ├── hospitales.js
  │     └── censo2024.js
  │
  ├── img/
  │     └── DIINF logo
  │
  └── lib/
        ├── Leaflet 1.9.4
        ├── Leaflet.markercluster
        └── fonts/ (Atkinson Hyperlegible Next)
```

### Loading pipeline

```text
Load local libraries
  ↓
Load GeoJSON objects as global variables
  ↓
Initialise the map and layers
  ↓
Build cards, legends, selectors, and filters
  ↓
Apply the initial language
  ↓
Render census zones and attach interactions
```

### Browser-side calculations

- **Point in polygon:** ray casting for GeoJSON polygons and multipolygons.
- **Distance:** Haversine formula between the query point and each facility.
- **RM and municipality summary:** aggregation of counts and recalculation of percentages over the combined population; people by travel time are read from `data/censo2024.js`.
- **Styling:** interval and colour selection based on the active indicator.

## 10. Repository structure

```text
StrokeAccessRM/
├── index.html
├── README.md
├── LICENSE.md
├── CITATION.cff
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── THIRD_PARTY_NOTICES.md
├── assets/
│   ├── README.md
│   ├── screenshot-home.png
│   ├── screenshot-guide.png
│   ├── screenshot-comuna.png
│   ├── screenshot-network.png
│   ├── screenshot-query.png
│   └── screenshot-help.png
├── data/
│   ├── README.md
│   ├── resultados.js
│   ├── comunas.js
│   ├── isocronas.js
│   ├── hospitales.js
│   └── censo2024.js
├── img/
│   └── logo-diinf.png
├── lib/
│   ├── README.md
│   ├── leaflet.js
│   ├── leaflet.css
│   ├── leaflet.markercluster.js
│   ├── MarkerCluster.css
│   ├── MarkerCluster.Default.css
│   ├── fonts/
│   │   ├── atkinson-next-400.woff2
│   │   ├── atkinson-next-400-italic.woff2
│   │   ├── atkinson-next-700.woff2
│   │   └── atkinson-next-800.woff2
│   └── images/
│       ├── layers.png
│       ├── layers-2x.png
│       ├── marker-icon.png
│       ├── marker-icon-2x.png
│       └── marker-shadow.png
└── scripts/
    ├── README.md
    └── validate-data.mjs
```

Each folder has its own README with details on its files: [assets/](assets/README.md), [data/](data/README.md), [lib/](lib/README.md) and [scripts/](scripts/README.md). Inside the Lab2IA repository, the application lives in the `StrokeAccessRM/` folder.

## 11. Development

The application has no build system. To modify it:

1. edit `index.html` or the files under `data/`;
2. open `index.html` with a double click or from a static server;
3. open the browser developer tools;
4. test indicators, municipalities, facilities, isochrones, and point queries;
5. test Spanish, English, and Portuguese;
6. run the data validation script;
7. update screenshots after interface changes.

The class breaks of each indicator and their colour ramps are written in `index.html` (the `RAMPS` and `INDICATORS` constants) and reproduce the study's QGIS styles. The exceptions are diabetes, whose red ramp had nearly identical darkest steps and in version 1.1.0 was replaced by a single-hue ramp with even steps, and minutes to hospital and the isochrones (`BANDAS`, `ISO_COLORS`), which since that version use the StrokeAccessCL bands and colours. The cluster colours (`CLUSTER_COLORS`) and facility-type colours (`TIPO_STYLE`) were replaced in version 1.1.0 by palettes validated for colour-vision deficiency. If the data change, those breaks must be reviewed by hand.

### Local validation

With Node.js 20.11 or newer (the script uses `import.meta.dirname`):

```bash
node scripts/validate-data.mjs
```

The script checks the main files, GeoJSON structures, required fields, and expected counts of zones, municipalities, isochrones, and facilities. The expected counts (2,371 zones, 52 municipalities, 3 isochrones, 119 facilities, 40 with stroke care and 21 of them with DRG discharges) are written in the script: if the data change on purpose, update them there. It also checks `data/censo2024.js`: that it holds the 52 municipalities of `data/comunas.js`, that the RM totals are the sum of the municipalities, that cumulative values never decrease from one band to the next nor exceed the people in census blocks, and that every zone exists in `data/resultados.js`.

## 12. Testing checklist

### Visualisation

- [ ] Load all 2,371 census zones.
- [ ] Switch between the six indicators.
- [ ] Verify breaks and legends.
- [ ] Open a census-zone pop-up.
- [ ] Reset the complete view.

### Municipalities

- [ ] Select a municipality.
- [ ] Verify map fitting.
- [ ] Review the table of people by travel time and the three risk factors.
- [ ] Return to the complete Metropolitan Region.

### Healthcare network

- [ ] Enable and disable facilities.
- [ ] Filter hospitals, clinics, and institutes.
- [ ] Open a facility and review its information.
- [ ] Enable isochrones.
- [ ] Hide individual intervals.

### Query

- [ ] Search for a valid address.
- [ ] Test an address that cannot be found.
- [ ] Query by clicking the map.
- [ ] Test geolocation over HTTPS.
- [ ] Verify the zone and the two nearest-facility results.

### Interface

- [ ] Switch between Spanish, English, and Portuguese.
- [ ] Test the welcome guide and its persistence option.
- [ ] Open the methodology help.
- [ ] Test desktop and narrow-screen layouts.
- [ ] Confirm that the browser console contains no errors.

## 13. Privacy

Geographic layers and core calculations are processed locally in the browser. The application has no dedicated backend receiving queries or locations.

Address searches send the entered text to OpenStreetMap Nominatim. **My location** requests browser permission and uses the coordinates during the current session for local calculations. Final privacy also depends on the hosting environment and later code changes.

## 14. Limitations

- Travel times assume ideal conditions and do not include traffic, time of day, or ambulance response.
- Isochrones refer to the hospitals in the original analysis and are not recalculated dynamically.
- Point-query proximity uses straight-line distance rather than road routing.
- Indicators combine sources from different years: 2017 Census, 2019-2021 DRG records, 2022 CASEN, and 2024 Census.
- Risk factors and groups come from the study microsimulation (2017 Census and 2022 CASEN) and were not updated, because the 2024 Census has no health data. The 30+ and 60+ counts of the microsimulation are the base of those rates and are not the census population.
- The 2024 population by travel time only counts people living in census blocks (95.4% of the RM); in rural municipalities that share can be low.
- The 2024 people of each census zone are an area-overlay estimate between 2024 blocks and 2017 zones.
- Spatial microsimulation produces small-area estimates and does not replace individual clinical records.
- Address search requires access to Nominatim.
- Base-map tiles require an internet connection.
- Geometries were simplified for web use.

## 15. Citation and credits

### Thesis

> Garrido Delgado, D. A. (2023). *Análisis espacial y temporal para la caracterización de la cobertura hospitalaria y accesibilidad de los servicios de atención del Accidente Cerebrovascular en la Región Metropolitana de Santiago de Chile* [Undergraduate thesis, Universidad de Santiago de Chile].

**Supervisor:** Manuel Villalobos Cid.  
**Co-supervisor:** Matías Escudero Bell.

### Paper

> Garrido-Delgado, D., Lillo-Vidal, J., Escudero-Bell, M., Hurtado-Meneses, V., & Villalobos-Cid, M. (2025). Spatiotemporal characterisation of stroke care accessibility and hospital coverage in the Santiago Metropolitan Region. *2025 21st International Symposium on Biomedical Image Processing and Analysis (SIPAIM)*, 1-5. <https://doi.org/10.1109/SIPAIM67325.2025.11283388>

### Credits

- **Diego Andrés Garrido Delgado:** original research, data preparation, and analysis.
- **Manuel Villalobos Cid:** supervisor, viewer adaptation, and maintenance.
- **Matías Escudero Bell:** co-supervisor.
- **José Lillo Vidal and Victoria Hurtado Meneses:** co-authorship of the SIPAIM 2025 paper.
- **Department of Computer Science, Universidad de Santiago de Chile:** institutional setting.

AI-assisted support was used to organise the repository and documentation. Technical review, validation, and final responsibility remain with the project authors and maintainers.

## 16. Licence

Repository code is distributed under the MIT Licence in `LICENSE.md`. Third-party libraries retain their original licences; see `THIRD_PARTY_NOTICES.md`.
