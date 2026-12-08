# StrokeAccessCL

<p align="center">
  <img src="assets/logo.svg" width="86" alt="StrokeAccessCL logo">
</p>

<p align="center">
  <b>Mapa interactivo de accesibilidad hospitalaria para atención de ataque cerebrovascular en Chile</b><br>
  <b>Interactive web map for stroke-care hospital accessibility in Chile</b><br>
  <b>Mapa interativo de acessibilidade hospitalar para atendimento de AVC no Chile</b>
</p>

<p align="center">
  <a href="#español">Español</a> ·
  <a href="#english">English</a> ·
  <a href="#português">Português</a> ·
  <a href="https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/">Aplicación web / Web application / Aplicação web</a>
</p>

<p align="center">
  <img src="assets/screenshot-main.png" alt="StrokeAccessCL main interface" width="920">
</p>

---

## Español

### 1. ¿Qué es StrokeAccessCL?

**StrokeAccessCL** es una aplicación web estática para visualizar la accesibilidad geográfica a los establecimientos que atienden el ataque cerebrovascular (ACV) en Chile. La interfaz permite explorar establecimientos, regiones, comunas, coberturas según el tiempo de traslado e información contextual a través de un mapa interactivo.

La aplicación está implementada como un sitio web del lado del cliente. No requiere un backend propio para visualizar los datos ya incluidos en el repositorio. El navegador carga archivos JavaScript locales con establecimientos, límites administrativos, isócronas precalculadas y la cobertura de población calculada con el Censo 2024, y usa Leaflet para dibujar el mapa.

Despliegue público actual: [https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/](https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/)

El proyecto hermano [StrokeAccessRM](../StrokeAccessRM/) trabaja a escala de zona censal en la Región Metropolitana de Santiago. Los dos visores traen copias idénticas de Leaflet 1.9.4 y Leaflet.markercluster, pero cada uno tiene sus propios datos y su propio código.

### 2. Funcionalidades principales

- Visualiza **93 establecimientos** con atención ACV georreferenciados en Chile.
- Permite filtrar por **región**, por cualquiera de las **345 comunas** del mapa o por **establecimiento específico**.
- Muestra coberturas de viaje en auto para **30, 45 y 60 minutos**: cada lugar toma el color del menor tiempo que lo alcanza y la leyenda sigue a los tiempos encendidos.
- Calcula cuántas personas (**Censo 2024**) y cuánta superficie quedan a cada tiempo en el país, cada región, cada comuna y cada establecimiento (`data/cobertura.js`).
- Usa isócronas precalculadas desde `data/isocronas.js` cuando estén disponibles.
- Permite consultar un punto mediante clic en el mapa, la búsqueda de direcciones o la geolocalización del navegador.
- Informa de hospitales cercanos al punto consultado y entrega enlaces de ruta en Google Maps.
- Incluye una función avanzada para simular un nuevo establecimiento con OpenRouteService.
- Permite descargar los establecimientos y la cobertura por comuna en formato CSV, y las coberturas en formato `isocronas.js`.
- Soporta las interfaces en **español**, **inglés** y **portugués** mediante `js/i18n.js`.

### 3. Estructura del repositorio

Dentro del repositorio Lab2IA, la aplicación vive en la carpeta `StrokeAccessCL/` y todas sus rutas son relativas a esa carpeta.

```text
.
├── index.html
├── README.md
├── CITATION.cff
├── LICENSE
├── package.json
├── generar_isocronas.mjs
├── assets/
│   ├── README.md
│   ├── screenshot-main.png
│   ├── screenshot-region.png
│   ├── screenshot-help.png
│   ├── architecture-code.png
│   ├── pipeline-code.png
│   └── logo.svg
├── css/
│   ├── README.md
│   ├── estilos.css
│   └── fonts/
│       ├── atkinson-next-400.woff2
│       ├── atkinson-next-400-italic.woff2
│       ├── atkinson-next-700.woff2
│       └── atkinson-next-800.woff2
├── img/
│   └── logo-diinf.png
├── js/
│   ├── README.md
│   ├── app.js
│   ├── i18n.js
│   └── clave.js
├── data/
│   ├── README.md
│   ├── establecimientos.js
│   ├── regiones.js
│   ├── comunas.js
│   ├── isocronas.js
│   ├── cobertura.js
│   ├── cobertura_regiones_censo2024.csv
│   ├── cobertura_comunas_censo2024.csv
│   └── cobertura_establecimientos_censo2024.csv
└── vendor/
    ├── README.md
    ├── leaflet.css
    ├── leaflet.js
    ├── MarkerCluster.css
    └── leaflet.markercluster.js
```

| Archivo o carpeta | Rol |
|---|---|
| `index.html` | Define la estructura de la interfaz: encabezado con idiomas, panel lateral de cuatro pasos, mapa, leyenda, bienvenida y ayuda. |
| `css/estilos.css` | Contiene el diseño visual, los colores, las tarjetas, el panel lateral, los modales y la versión para teléfono (mapa arriba y panel debajo). |
| `css/fonts/` | Letra Atkinson Hyperlegible Next, pensada para lectura fácil, guardada en la carpeta para que la app no dependa de internet. |
| `img/logo-diinf.png` | Logo del Departamento de Ingeniería Informática que muestra el encabezado. |
| `js/app.js` | Contiene la lógica principal: estado, mapa Leaflet, filtros, isócronas, tarjetas de cobertura, consulta de puntos, simulación y descargas. |
| `js/i18n.js` | Diccionario multilingüe usado por la interfaz, con 207 claves en cada idioma. |
| `js/clave.js` | Clave de OpenRouteService del proyecto. En el repositorio va vacía (sección 10). |
| `data/establecimientos.js` | Lista de establecimientos con coordenadas, región, comuna, código e identificador interno. |
| `data/regiones.js` | Capa GeoJSON de regiones usada para filtros y encuadre del mapa. |
| `data/comunas.js` | Capa GeoJSON de comunas usada para filtros y consulta territorial. |
| `data/isocronas.js` | Coberturas precalculadas para 30, 45 y 60 minutos por establecimiento. |
| `data/cobertura.js` | Población y superficie a 30, 45 y 60 minutos para el país, las regiones, las comunas y los establecimientos, calculadas con el Censo 2024 (sección 13.4). |
| `data/cobertura_*_censo2024.csv` | Las mismas cifras en tablas, para revisarlas fuera de la app; la tabla regional trae la comparación con la memoria. La app no las carga. |
| `vendor/` | Dependencias locales de Leaflet y MarkerCluster. |
| `generar_isocronas.mjs` | Script de Node 18 o superior que pide las isócronas a OpenRouteService y escribe `data/isocronas.js` (sección 13.3). |
| `package.json` | Define `npm run start` y `npm run start:py`, que levantan un servidor estático con Python; no declara dependencias. |
| `CITATION.cff` | Metadatos de cita del proyecto (sección 16). |
| `LICENSE` | Condiciones de uso del paquete (sección 18). |
| `assets/` | Logo, capturas y diagramas que usa este README; la aplicación no carga ninguno. |

Cada carpeta tiene un README propio con el detalle de sus archivos: [assets/](assets/README.md), [css/](css/README.md), [data/](data/README.md), [js/](js/README.md) y [vendor/](vendor/README.md).

El repositorio Lab2IA tiene un `.gitignore` en su raíz que ignora `StrokeAccessCL/isocronas_progreso.json`, el archivo de avance que deja `generar_isocronas.mjs` mientras trabaja.

### 4. Capturas / Screenshots / Capturas

| Región Metropolitana | Establecimiento destacado |
|---|---|
| ![Región Metropolitana con las tres bandas de tiempo](assets/screenshot-main.png) | ![Hospital Guillermo Grant Benavente destacado](assets/screenshot-region.png) |

| Ayuda de la aplicación | Flujo de ejecución |
|---|---|
| ![Ayuda y metodología](assets/screenshot-help.png) | ![Pipeline de ejecución](assets/pipeline-code.png) |

Las capturas se tomaron en diciembre de 2026 con la aplicación de este repositorio abierta sin conexión: como las teselas de OpenStreetMap no cargan sin internet, el fondo del mapa son los límites comunales de `data/comunas.js` sobre color de mar. Los diagramas se dibujaron a partir del código. No se usaron capturas ni figuras de la memoria escrita.

### 5. Manual de uso

#### 5.1 Elegir territorio

El panel lateral permite trabajar en dos modos:

| Modo | Uso |
|---|---|
| **Por región / comuna** | Filtra el mapa por región y luego por cualquier comuna de esa región; las comunas van agrupadas por provincia y las que tienen establecimiento lo indican. |
| **Por establecimiento** | Permite buscar establecimientos por nombre o comuna y mostrar solo los seleccionados. |

Al elegir una región o una comuna, la aplicación centra el mapa, dibuja el contorno del área con línea punteada y actualiza el panel de cobertura. Los 93 establecimientos y sus isócronas siguen a la vista, porque la cobertura de un área también cuenta los hospitales de las regiones vecinas. Las regiones aparecen de norte a sur.

#### 5.2 Activar tiempos de traslado

Los botones **30 min**, **45 min** y **60 min** activan o desactivan las capas de isócronas; los tres parten encendidos. Cada isócrona representa el área desde la cual se alcanza un establecimiento con atención ACV en ese tiempo de viaje en auto.

| Tiempo | Color usado por la app | Uso principal |
|---|---|---|
| 30 minutos o menos | Verde azulado `#00A499` | Cobertura cercana. |
| Entre 30 y 45 minutos | Amarillo `#EAAA00` | Tiempo de referencia principal usado en el ranking de regiones. |
| Entre 45 y 60 minutos | Naranjo oscuro `#D35400` | Cobertura ampliada. |
| Más de 60 minutos | Sin color | Fuera de las tres coberturas. |

Cada tiempo se dibuja en su propia capa, con 30 minutos arriba y 60 abajo, y la transparencia se aplica a la capa completa y no a cada polígono. Así cada lugar toma el color del menor tiempo que lo alcanza, como dice la leyenda, y la superposición de muchos hospitales no oscurece ni mezcla los colores. Si se apaga un tiempo, la leyenda se ajusta: sin 30 minutos, el amarillo pasa a ser «45 minutos o menos». Los tres colores pasaron la revisión para daltonismo (protanopía, deuteranopía y tritanopía) y el de 60 minutos es más oscuro que en la versión anterior para distinguirlo del de 45. Con un establecimiento destacado, sus isócronas se dibujan encima con borde oscuro y las demás se atenúan.

#### 5.3 Ver cobertura del área

El paso 3 del panel muestra tarjetas de cobertura. El contenido cambia según el contexto:

- Si no hay región seleccionada, muestra el resumen nacional y el ranking de regiones por población a 45 minutos o menos; un clic en una región la elige.
- Si hay región seleccionada, muestra su población y superficie a cada tiempo, los factores de riesgo de la región y las comunas con más personas a más de 60 minutos.
- Si hay comuna seleccionada, muestra su población y superficie a cada tiempo y sus establecimientos. Las 11 comunas sin manzanas censales muestran solo la superficie.
- Si hay un establecimiento destacado, muestra a cuántas personas alcanza con sus propias isócronas y los indicadores de su región.

La población de cada tarjeta es la del **Censo de Población y Vivienda 2024** que vive en manzanas censales, el 87,6 % del país (16.185.953 de 18.480.432 personas). La barra divide a esas personas en bandas excluyentes (hasta 30, de 30 a 45, de 45 a 60 y más de 60 minutos) y la leyenda da los valores acumulados. A nivel nacional, el 89,5 % de esas personas vive a 30 minutos o menos de un establecimiento, el 93,8 % a 45 minutos o menos y el 96,4 % a 60 minutos o menos; en superficie, esas coberturas abarcan el 2,7 %, el 5,0 % y el 7,8 % del país. La hipertensión y la diabetes en tratamiento por región siguen siendo las de CASEN 2022 (tabla A.6 de la memoria); la proporción de personas de 60 años o más viene del Censo 2024. La sección 13.4 explica el cálculo y su comparación con la memoria.

#### 5.4 Consultar un punto

La aplicación permite consultar un punto de tres formas:

1. Escribir una dirección en el buscador.
2. Usar el botón **Mi ubicación**.
3. Usar **Marcar en el mapa** y hacer clic sobre el punto de interés.

Luego, la aplicación revisa si el punto cae dentro de alguna isócrona cargada, dice el menor tiempo que lo alcanza (30, 45, 60 o más de 60 minutos) y lista los hospitales más cercanos usando distancia en línea recta. Para navegación práctica, entrega enlaces a Google Maps. Un clic sobre las manchas de color no elige un hospital: con decenas de hospitales superpuestos, elegía uno cualquiera; los establecimientos se eligen con su pin o desde las listas del panel.

#### 5.5 Simular un establecimiento nuevo

En **Funciones avanzadas**, el usuario puede marcar un punto como si ahí existiera un nuevo establecimiento con atención ACV. La aplicación consulta OpenRouteService y dibuja coberturas temporales para 30, 45 y 60 minutos.

Esta simulación:

- No se guarda en `data/establecimientos.js`.
- No modifica las isócronas reales.
- Usa línea punteada y colores por tiempo.
- Usa la clave de OpenRouteService que el usuario ingresó en la ayuda o, si no hay, la del proyecto en `js/clave.js` (sección 10). Sin ninguna clave, el botón queda desactivado y un aviso lleva a la ayuda.

### 6. Arquitectura técnica / Technical architecture / Arquitetura técnica

<p align="center">
  <img src="assets/architecture-code.png" alt="Technical architecture" width="900">
</p>

StrokeAccessCL es una aplicación web estática. Su ejecución ocurre en el navegador:

```text
Browser
  │
  ├── index.html
  │     ├── header
  │     ├── sidebar controls
  │     ├── Leaflet map container
  │     ├── welcome overlay
  │     └── help/methodology overlay
  │
  ├── css/estilos.css
  │     ├── layout
  │     ├── responsive rules
  │     ├── buttons/cards/modals
  │     └── colour system
  │
  ├── js/i18n.js
  │     └── ES / EN / PT interface strings
  │
  ├── js/clave.js
  │     └── project OpenRouteService key (empty in the repository)
  │
  ├── data/*.js
  │     ├── establishments
  │     ├── regions
  │     ├── comunas
  │     ├── precomputed isochrones
  │     └── 2024 Census coverage (cobertura.js)
  │
  └── js/app.js
        ├── application state
        ├── Leaflet map setup
        ├── marker clustering
        ├── isochrone layer groups (30 / 45 / 60)
        ├── coverage cards
        ├── region/comuna/facility filters
        ├── point evaluation
        ├── simulated facility mode
        └── CSV / isochrone downloads
```

### 7. Estado central de ejecución

La aplicación usa un objeto de estado en `js/app.js`. La estructura conceptual es:

```javascript
const S = {
  region: '',
  comuna: '',
  filtroHosp: new Set(),
  activos: {30: true, 45: true, 60: true},
  iso: {},
  capas: {},
  sel: null,
  cargando: null,
  puntoModo: false,
  simModo: false,
  sim: null,
  nacionalSalud: null,
  ultimoPunto: null,
  contorno: null,
  capasSel: null
};
```

Este estado separa filtros territoriales, tiempos activos, geometrías de isócronas, capas dibujadas, establecimiento destacado, modo de consulta por punto, modo de simulación, el último punto consultado (`ultimoPunto`), que la aplicación vuelve a evaluar cuando cambian las coberturas o el idioma, el contorno del área elegida (`contorno`) y las copias de las isócronas del establecimiento destacado (`capasSel`). Las cifras de cobertura no van en el estado: se leen de `data/cobertura.js` (`window.COBERTURA`).

### 8. Flujo de datos

<p align="center">
  <img src="assets/pipeline-code.png" alt="Data and runtime pipeline" width="900">
</p>

El flujo principal es:

```text
Abrir index.html
  ↓
Cargar Leaflet, MarkerCluster, i18n y data/*.js
  ↓
Inicializar mapa y marcadores
  ↓
Leer isócronas precalculadas desde data/isocronas.js
  ↓
Leer la cobertura del Censo 2024 desde data/cobertura.js
  ↓
Aplicar filtros por región, comuna o establecimiento
  ↓
Activar capas de 30, 45 o 60 minutos
  ↓
Consultar punto, geolocalización o simulación
```

Si `data/isocronas.js` no existe o le faltan establecimientos, la aplicación calcula las coberturas que faltan con OpenRouteService, en lotes de tres establecimientos. Cada cobertura calculada queda guardada en `localStorage` con la clave `iso_<id>` y, cuando están todas, se puede descargar como un nuevo `isocronas.js` desde la ventana de ayuda.

La aplicación guarda en `localStorage` estas claves: `acv_key` (clave propia de OpenRouteService), `acv_bienv` (no volver a mostrar la bienvenida), `acv_lang` (idioma elegido) e `iso_<id>` (coberturas calculadas en vivo). Para empezar de cero basta con borrar el almacenamiento del sitio en el navegador. Si el navegador bloquea este almacenamiento, la aplicación igual abre y funciona, pero no recuerda nada entre visitas, y la clave que se escribe en la ayuda se usa solo mientras la página siga abierta, así que hay que volver a escribirla en cada visita.

### 9. APIs y dependencias externas

| Servicio | Uso en la app | Archivo donde aparece |
|---|---|---|
| Leaflet | Renderizado del mapa y capas GeoJSON. | `vendor/leaflet.js`, `js/app.js` |
| Leaflet MarkerCluster | Agrupación visual de marcadores. | `vendor/leaflet.markercluster.js` |
| OpenStreetMap | Teselas del mapa base, pedidas a `tile.openstreetmap.org`. | `js/app.js` |
| OpenRouteService | Cálculo de isócronas para coberturas y simulaciones. | `js/app.js`, `generar_isocronas.mjs` |
| Nominatim / OpenStreetMap | Búsqueda de direcciones en Chile. | `js/app.js` |
| Google Maps | Enlaces externos de ruta. | `js/app.js` |
| Sitio del DIINF (`informatica.usach.cl`) | Destino del enlace del logo del encabezado; el logo va en `img/` y la letra en `css/fonts/`, así que la página no pide tipografías ni imágenes a internet. | `index.html` |

### 10. Clave de OpenRouteService

El código de este repositorio no trae ninguna clave de OpenRouteService: `js/clave.js` define `window.ORS_KEY_PROYECTO = ''`. La aplicación usa, en este orden, la clave que la persona ingresa en la ayuda, guardada en su navegador (`acv_key` en `localStorage`), o la del proyecto en `js/clave.js`. La clave del proyecto va cifrada en [`claves.zip`](../claves.zip), en la raíz del repositorio, y se escribe en `js/clave.js` solo en la copia que se publica en el servidor; quien abra ese sitio puede leerla, así que conviene que tenga su propia cuota. Sin ninguna clave, la simulación queda desactivada con un aviso que lleva a la ayuda; si una clave agota su límite diario, OpenRouteService rechaza la petición y la aplicación lo avisa. `generar_isocronas.mjs` usa la variable de entorno `ORS_KEY` o, si no está definida, la clave de `js/clave.js`, y se detiene con un mensaje si no encuentra ninguna.

La visualización normal funciona con `data/isocronas.js` y `data/cobertura.js` y no consulta OpenRouteService. Para recalcular coberturas o usar la simulación de establecimientos sin la clave del proyecto hay que ingresar una clave propia (se obtiene gratis en openrouteservice.org) en:

```text
Ayuda y metodología → OpenRouteService key
```

La clave se guarda solo en el navegador mediante `localStorage`, con el nombre `acv_key`.

### 11. Ejecución local

No se necesita instalar dependencias para ver la app. Basta con servir la carpeta como sitio estático. La página también abre con doble clic en `index.html`, porque los datos son archivos `.js` que se cargan con etiquetas `<script>`; para probar el GPS conviene usar `http://localhost`.

Con Python 3:

```bash
python3 -m http.server 8000
```

Luego abre:

```text
http://localhost:8000/
```

También puedes usar el script definido en `package.json`:

```bash
npm run start
```

### 12. Despliegue manual en GitHub Pages

1. Crea un repositorio vacío en GitHub.
2. Copia el contenido de la carpeta `StrokeAccessCL/`, no la carpeta misma.
3. Sube ese contenido a la raíz del repositorio nuevo.
4. Verifica que `index.html` y `README.md` queden en la raíz.
5. En GitHub, entra a:

```text
Settings → Pages → Build and deployment
```

6. Configura:

```text
Source: Deploy from a branch
Branch: main
Folder: /root
```

7. Guarda la configuración.

GitHub Pages publicará la app usando `index.html`. El README se verá automáticamente en la página principal del repositorio.

### 13. Mantención de datos

#### 13.1 Actualizar establecimientos

Edita `data/establecimientos.js`. Cada registro debe mantener esta estructura:

```javascript
{
  code: 101100,
  name: "Hospital Dr Juan Noé Crevanni (Arica)",
  lat: -18.482478,
  lon: -70.312948,
  comuna: "Arica",
  provincia: "Arica",
  region: "Región de Arica y Parinacota",
  cod_comuna: 15101,
  codregion: 15,
  id: 1
}
```

Reglas prácticas:

- `id` debe ser único.
- `lat` y `lon` deben estar en WGS84.
- `codregion` debe coincidir con `data/regiones.js`.
- `cod_comuna` debe coincidir con `data/comunas.js`.
- Si agregas un establecimiento, también debes generar sus isócronas.

La cifra de establecimientos ya no está escrita en los textos: la aplicación la toma de `data/establecimientos.js`. Si cambia la cantidad de establecimientos o se mueve alguno, además de generar sus isócronas hay que recalcular `data/cobertura.js` (sección 13.4), porque guarda la población alcanzada con las isócronas vigentes.

#### 13.2 Actualizar límites territoriales

Los archivos `data/regiones.js` y `data/comunas.js` deben exponer objetos GeoJSON en variables globales:

```javascript
window.REGIONES = {...};
window.COMUNAS = {...};
```

La app usa estos polígonos para encuadrar el mapa, filtrar comunas y determinar en qué comuna cae un punto consultado. Cada región lleva las propiedades `codregion` y `Region`; cada comuna lleva `cod_comuna`, `codregion`, `Comuna`, `Provincia` y `Region`.

#### 13.3 Regenerar isócronas

Las coberturas se guardan en:

```text
data/isocronas.js
```

Formato esperado:

```javascript
window.ISOCRONAS = {
  "1": {
    "30": { "type": "Polygon", "coordinates": [...] },
    "45": { "type": "Polygon", "coordinates": [...] },
    "60": { "type": "Polygon", "coordinates": [...] }
  }
};
```

Para regenerarlas puedes usar la app o el script `generar_isocronas.mjs`. Si usas la app, al terminar la preparación descarga `isocronas.js` desde la ventana de ayuda y súbelo a `data/`. El archivo que trae hoy el repositorio se descargó así: su encabezado dice «Generado desde la app».

El script necesita Node 18 o superior y una clave de OpenRouteService en la variable `ORS_KEY` o en `js/clave.js` (la del proyecto va cifrada en [`claves.zip`](../claves.zip), en la raíz del repositorio), y se corre desde la carpeta `StrokeAccessCL/`:

```bash
ORS_KEY=tu_clave node generar_isocronas.mjs
```

El script lee `data/establecimientos.js` y, si ya existe `data/isocronas.js`, parte de sus coberturas y consulta solo los establecimientos que faltan; los `id` que se le pasen como argumentos (`node generar_isocronas.mjs 20 21`) se vuelven a calcular aunque ya estén. Pide a OpenRouteService (perfil `driving-car`, rangos de 1800, 2700 y 3600 segundos) las coberturas de tres establecimientos por petición y espera entre lotes para no pasar el límite por minuto; si la API responde 429, espera 25 segundos y reintenta. La variable `ORS_URL` permite apuntar a otro servidor de OpenRouteService. Después de cada lote guarda el avance en `isocronas_progreso.json`, de modo que si se corta basta con volver a correrlo para que retome. Al terminar escribe `data/isocronas.js` con la fecha en el encabezado, avisa qué establecimientos quedaron sin los tres tiempos y borra el archivo de avance. Si cambian las isócronas, también hay que recalcular `data/cobertura.js`.

#### 13.4 Cobertura de población con el Censo 2024

`data/cobertura.js` define `window.COBERTURA` con cuatro niveles: `nacional`, `regiones` (por `codregion`), `comunas` (por `cod_comuna`) y `establecimientos` (por `id`). Cada área trae `pob_total` (población total del Censo 2024), `per` (personas que viven en manzanas censales), `p60` (de ellas, las de 60 años o más), `area_km2`, `n_est`, `c30`, `c45` y `c60` (personas a ese tiempo o menos) y `ter30`, `ter45` y `ter60` (porcentaje de la superficie a ese tiempo o menos); las regiones agregan `hta` y `dm` (CASEN 2022) y los establecimientos traen `c30` a `c60` y `km2_30` a `km2_60`, calculados solo con sus propias isócronas.

El cálculo (diciembre de 2026) siguió el método de la memoria, que usaba el Censo 2017:

1. Las manzanas censales con su población y su geometría vienen de la base a nivel de manzana y la cartografía del Censo 2024 que el INE publicó el 16 de diciembre de 2025, leídas desde el volcado PostgreSQL que preparó Mauricio Vargas Sepúlveda (pacha.dev, 21 de diciembre de 2025).
2. Para cada tiempo se unen las isócronas de los 93 establecimientos de `data/isocronas.js`, de forma acumulada: la cobertura de 45 minutos incluye la de 30 y la de 60 incluye la de 45.
3. Cada manzana aporta sus personas en proporción a la parte de su superficie que cae dentro de cada cobertura (intersección proporcional). La población de 60 años o más se reparte igual.
4. La superficie a cada tiempo se mide en una proyección de áreas iguales (Lambert azimutal centrada en Chile) y se divide por la superficie de cada región o comuna de `data/comunas.js`.
5. La población total de cada comuna viene de `../StrokeGRDCL/data/external/municipal_population.csv` (Censo 2024); los totales de Magallanes y del país suman la comuna de Antártica (60 personas), que no tiene polígono en el mapa, para cuadrar con el total oficial de 18.480.432 personas.

Las tablas `data/cobertura_regiones_censo2024.csv`, `data/cobertura_comunas_censo2024.csv` y `data/cobertura_establecimientos_censo2024.csv` traen las mismas cifras; la regional agrega `tesis_pob45` y `tesis_ter45`, los valores de la tabla 5.2 de la memoria. En 14 de las 16 regiones, la población a 45 minutos difiere en 1,6 puntos o menos de la memoria. Aysén baja de 60,9 % a 57,5 % y Magallanes sube de 81,8 % a 94,8 %: con solo el establecimiento de Punta Arenas, Magallanes daría 81,2 %, así que la diferencia corresponde a la cobertura del Hospital de Puerto Natales, que la tabla de la memoria probablemente no contó. El código del cálculo no está en esta carpeta: se corrió en Python (pgdumplib, shapely y pyproj) en un cuaderno de análisis aparte.

### 14. Checklist antes de publicar

- [ ] `index.html` abre correctamente.
- [ ] `README.md` se ve en GitHub con las imágenes de `assets/`.
- [ ] `js/clave.js` va vacío y el código no trae claves de OpenRouteService ni de otros servicios.
- [ ] `data/establecimientos.js` carga 93 establecimientos o el número actualizado esperado.
- [ ] `data/isocronas.js` contiene coberturas para los establecimientos vigentes.
- [ ] `data/cobertura.js` se calculó con esas mismas isócronas.
- [ ] Los filtros de región y comuna funcionan.
- [ ] Los botones 30/45/60 dibujan coberturas.
- [ ] El buscador de dirección responde con conexión a internet.
- [ ] La geolocalización se prueba desde `https` o `localhost`.
- [ ] GitHub Pages está configurado en `main / root`.

### 15. Limitaciones conocidas

- Las isócronas dependen de la red vial y del servicio OpenRouteService cuando se recalculan.
- El GPS del navegador requiere `https` o `localhost`.
- La búsqueda de direcciones depende de Nominatim y de conexión a internet.
- La población cubierta considera solo a quienes viven en manzanas censales (87,6 % del país): la población rural dispersa queda fuera, y las 11 comunas sin manzanas muestran solo la superficie.
- La intersección proporcional supone que las personas de una manzana se reparten de forma pareja en su superficie.
- Las isócronas de `data/isocronas.js` no se recalcularon en esta actualización; la red vial puede haber cambiado desde que se generaron.
- El 7 de diciembre de 2026 se corrigieron las coordenadas de cuatro establecimientos de la RM que estaban en otro lugar: Clínica Alemana La Dehesa (1,5 km), Hospital Clínico Fach (3,4 km), Hospital Clínico U. de Chile (0,6 km, quedaba sobre el Roberto del Río) y Hospital Clínico UC Christus (2,4 km, quedaba en Recoleta). Sus coberturas en `data/isocronas.js` y `data/cobertura.js` siguen calculadas desde la ubicación antigua, porque desde el entorno donde se corrigió no se pudo consultar OpenRouteService. Para recalcularlas desde la ubicación correcta hay que correr `node generar_isocronas.mjs 20 21 28 31` y después recalcular `data/cobertura.js`. El efecto en los totales es mínimo: las cuatro coberturas antiguas sumaban unos 3 km² que ningún otro establecimiento cubría.
- La hipertensión y la diabetes en tratamiento siguen siendo de CASEN 2022.
- Si se agregan nuevos establecimientos, deben actualizarse también las coberturas.
- En árboles de datos muy pesados o muchas geometrías activas, el navegador puede tardar más en renderizar.

### 16. Cita sugerida

Guajardo Arias, I. A., Villalobos Cid, M. J., & Giglio Gutiérrez, J. (2025). *Implementación de un sistema de visualización para el análisis espacio-temporal de la cobertura hospitalaria y la accesibilidad de los servicios de atención para el ataque cerebrovascular a nivel nacional en Chile*. Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática.

La metadata para GitHub también está disponible en `CITATION.cff`.

### 17. Créditos

Trabajo asociado a la Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática.

Autores reconocidos en la cita del proyecto:

| Autor | Rol |
|---|---|
| Iván Alejandro Guajardo Arias | Desarrollo original de la herramienta y memoria asociada. |
| Manuel José Villalobos Cid | Profesor guía / colaboración académica. |
| Juan Giglio Gutiérrez | Profesor co-guía / colaboración académica. |

Nota de preparación del repositorio: este paquete fue organizado con apoyo de ChatGPT para dejar una estructura publicable en GitHub. La actualización de diciembre de 2026 (diseño, cobertura con el Censo 2024 y esta documentación) se preparó con apoyo de Claude. Además de este README, cada carpeta (`assets/`, `css/`, `data/`, `js/` y `vendor/`) tiene un `README.md` que describe sus archivos.

### 18. Licencia

El archivo `LICENSE` no es una licencia de código abierto estándar. Dice que, mientras el dueño del repositorio no agregue una licencia abierta, todos los derechos quedan en manos de los autores. Permite usar el repositorio para revisión académica, demostraciones docentes y reproducibilidad de la aplicación, siempre con atribución, y pide contactar a los autores antes de reutilizar, redistribuir o crear obras derivadas. Leaflet y Leaflet.markercluster, en `vendor/`, mantienen sus propias licencias ([vendor/README.md](vendor/README.md)).

---

## English

### 1. What is StrokeAccessCL?

**StrokeAccessCL** is a static web application for visualising geographic accessibility to facilities that provide stroke care in Chile. Its interface allows users to explore facilities, regions, communes, travel-time coverage and contextual information through an interactive map.

The application is implemented as a client-side website. It does not require a dedicated backend to display the data already included in the repository. The browser loads local JavaScript files containing facilities, administrative boundaries, precomputed isochrones and the population coverage computed with the 2024 Census, and uses Leaflet to render the map.

Current public deployment: [https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/](https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/)

The sibling project [StrokeAccessRM](../StrokeAccessRM/) works at census-zone level in the Santiago Metropolitan Region. Both viewers bundle identical copies of Leaflet 1.9.4 and Leaflet.markercluster, but each one has its own data and its own code.

### 2. Main features

- Displays **93 georeferenced stroke-care facilities** in Chile.
- Allows filtering by **region**, by any of the **345 communes** on the map, or by **specific facility**.
- Shows car travel-time coverage for **30, 45 and 60 minutes**: each place takes the colour of the shortest time that reaches it, and the legend follows the times that are switched on.
- Computes how many people (**2024 Census**) and how much land lie within each time for the country, each region, each commune and each facility (`data/cobertura.js`).
- Uses precomputed isochrones from `data/isocronas.js` when available.
- Allows users to query a point by clicking on the map, searching for an address or using browser geolocation.
- Reports hospitals near the queried point and provides route links in Google Maps.
- Includes an advanced function for simulating a new facility with OpenRouteService.
- Allows facilities and coverage by commune to be downloaded in CSV format, and coverage areas in `isocronas.js` format.
- Supports **Spanish**, **English** and **Portuguese** interfaces through `js/i18n.js`.

### 3. Repository structure

Inside the Lab2IA repository, the application lives in the `StrokeAccessCL/` folder and all its paths are relative to that folder.

```text
.
├── index.html
├── README.md
├── CITATION.cff
├── LICENSE
├── package.json
├── generar_isocronas.mjs
├── assets/
│   ├── README.md
│   ├── screenshot-main.png
│   ├── screenshot-region.png
│   ├── screenshot-help.png
│   ├── architecture-code.png
│   ├── pipeline-code.png
│   └── logo.svg
├── css/
│   ├── README.md
│   ├── estilos.css
│   └── fonts/
│       ├── atkinson-next-400.woff2
│       ├── atkinson-next-400-italic.woff2
│       ├── atkinson-next-700.woff2
│       └── atkinson-next-800.woff2
├── img/
│   └── logo-diinf.png
├── js/
│   ├── README.md
│   ├── app.js
│   ├── i18n.js
│   └── clave.js
├── data/
│   ├── README.md
│   ├── establecimientos.js
│   ├── regiones.js
│   ├── comunas.js
│   ├── isocronas.js
│   ├── cobertura.js
│   ├── cobertura_regiones_censo2024.csv
│   ├── cobertura_comunas_censo2024.csv
│   └── cobertura_establecimientos_censo2024.csv
└── vendor/
    ├── README.md
    ├── leaflet.css
    ├── leaflet.js
    ├── MarkerCluster.css
    └── leaflet.markercluster.js
```

| File or directory | Role |
|---|---|
| `index.html` | Defines the interface structure: header with languages, four-step sidebar, map, legend, welcome screen and help panel. |
| `css/estilos.css` | Contains the visual design, colours, cards, sidebar, modals and the phone layout (map on top, sidebar below). |
| `css/fonts/` | Atkinson Hyperlegible Next typeface, designed for easy reading, stored in the folder so the application does not depend on the internet. |
| `img/logo-diinf.png` | Logo of the Department of Computer Science shown in the header. |
| `js/app.js` | Contains the main logic: state, Leaflet map, filters, isochrones, coverage cards, point queries, simulation and downloads. |
| `js/i18n.js` | Multilingual dictionary used by the interface, with 207 keys per language. |
| `js/clave.js` | Project OpenRouteService key. It is empty in the repository (section 10). |
| `data/establecimientos.js` | List of facilities with coordinates, region, commune, code and internal identifier. |
| `data/regiones.js` | GeoJSON region layer used for filtering and map framing. |
| `data/comunas.js` | GeoJSON commune layer used for filtering and territorial queries. |
| `data/isocronas.js` | Precomputed 30, 45 and 60 minute coverage for each facility. |
| `data/cobertura.js` | Population and land within 30, 45 and 60 minutes for the country, regions, communes and facilities, computed with the 2024 Census (section 13.4). |
| `data/cobertura_*_censo2024.csv` | The same figures as tables, to check them outside the application; the regional table includes the comparison with the thesis. The application does not load them. |
| `vendor/` | Local Leaflet and MarkerCluster dependencies. |
| `generar_isocronas.mjs` | Node 18 (or newer) script that requests the isochrones from OpenRouteService and writes `data/isocronas.js` (section 13.3). |
| `package.json` | Defines `npm run start` and `npm run start:py`, which start a static server with Python; it declares no dependencies. |
| `CITATION.cff` | Citation metadata for the project (section 16). |
| `LICENSE` | Terms of use of the package (section 18). |
| `assets/` | Logo, screenshots and diagrams used by this README; the application loads none of them. |

Each folder has its own README with details on its files: [assets/](assets/README.md), [css/](css/README.md), [data/](data/README.md), [js/](js/README.md) and [vendor/](vendor/README.md).

The Lab2IA repository has a `.gitignore` at its root that ignores `StrokeAccessCL/isocronas_progreso.json`, the progress file that `generar_isocronas.mjs` keeps while it runs.

### 4. Screenshots

| Santiago Metropolitan Region | Highlighted facility |
|---|---|
| ![Santiago Metropolitan Region with the three time bands](assets/screenshot-main.png) | ![Guillermo Grant Benavente hospital highlighted](assets/screenshot-region.png) |

| Application help | Runtime flow |
|---|---|
| ![Help and methodology](assets/screenshot-help.png) | ![Runtime pipeline](assets/pipeline-code.png) |

The screenshots were taken in December 2026 with the application in this repository opened offline: since OpenStreetMap tiles do not load without internet, the map background shows the commune boundaries from `data/comunas.js` over a sea colour. The diagrams were drawn from the code. No screenshots or figures from the written thesis were used.

### 5. User guide

#### 5.1 Select a territory

The sidebar supports two working modes:

| Mode | Use |
|---|---|
| **By region / commune** | Filters the map first by region and then by any commune of that region; communes are grouped by province and those with a facility say so. |
| **By facility** | Allows facilities to be searched by name or commune and displays only the selected facilities. |

When a region or commune is selected, the application centres the map, draws the outline of the area with a dashed line and updates the coverage panel. The 93 facilities and their isochrones stay visible, because the coverage of an area also counts hospitals in neighbouring regions. Regions are listed from north to south.

#### 5.2 Activate travel times

The **30 min**, **45 min** and **60 min** buttons enable or disable the isochrone layers; all three start switched on. Each isochrone represents the area from which a stroke-care facility can be reached within that car travel time.

| Time | Colour used by the app | Main use |
|---|---|---|
| 30 minutes or less | Teal `#00A499` | Nearby coverage. |
| Between 30 and 45 minutes | Yellow `#EAAA00` | Main reference time used in the region ranking. |
| Between 45 and 60 minutes | Dark orange `#D35400` | Extended coverage. |
| More than 60 minutes | No colour | Outside the three coverages. |

Each time is drawn in its own layer, with 30 minutes on top and 60 at the bottom, and the transparency applies to the whole layer rather than to each polygon. Each place therefore takes the colour of the shortest time that reaches it, as the legend says, and the overlap of many hospitals neither darkens nor mixes the colours. When a time is switched off, the legend adapts: without 30 minutes, yellow becomes "45 minutes or less". The three colours passed the colour-blindness check (protanopia, deuteranopia and tritanopia), and the 60 minute colour is darker than in the previous version to tell it apart from the 45 minute one. When a facility is highlighted, its isochrones are drawn on top with a dark outline and the rest are dimmed.

#### 5.3 View area coverage

Step 3 of the sidebar displays coverage cards. Their content changes according to the current context:

- If no region is selected, it displays the national summary and the ranking of regions by population within 45 minutes; clicking a region selects it.
- If a region is selected, it displays its population and land within each time, the region's risk factors and the communes with the most people beyond 60 minutes.
- If a commune is selected, it displays its population and land within each time and its facilities. The 11 communes without census blocks show land only.
- If a facility is highlighted, it displays how many people it reaches with its own isochrones and the indicators of its region.

The population on each card is that of the **2024 Population and Housing Census** living in census blocks, 87.6% of the country (16,185,953 of 18,480,432 people). The bar splits those people into exclusive bands (up to 30, 30 to 45, 45 to 60 and more than 60 minutes) and the legend gives the cumulative values. Nationally, 89.5% of those people live within 30 minutes of a facility, 93.8% within 45 minutes and 96.4% within 60 minutes; in land, those coverages span 2.7%, 5.0% and 7.8% of the country. Hypertension and diabetes under treatment by region are still those of CASEN 2022 (table A.6 of the thesis); the share of people aged 60 or older comes from the 2024 Census. Section 13.4 explains the calculation and its comparison with the thesis.

#### 5.4 Query a point

The application allows a point to be queried in three ways:

1. Enter an address in the search box.
2. Use the **My location** button.
3. Use **Mark on map** and click the point of interest.

The application then checks whether the point falls inside any loaded isochrone, states the shortest time that reaches it (30, 45, 60 or more than 60 minutes) and lists the nearest hospitals using straight-line distance. For practical navigation, it provides links to Google Maps. A click on the coloured areas does not select a hospital: with dozens of overlapping hospitals it used to pick an arbitrary one; facilities are selected with their pin or from the lists in the sidebar.

#### 5.5 Simulate a new facility

Under **Advanced functions**, the user can mark a point as though a new stroke-care facility existed at that location. The application queries OpenRouteService and draws temporary 30, 45 and 60 minute coverage areas.

This simulation:

- Is not saved in `data/establecimientos.js`.
- Does not modify the real isochrones.
- Uses dashed lines and time-specific colours.
- Uses the OpenRouteService key that the user entered in the help window or, if there is none, the project key in `js/clave.js` (section 10). Without any key, the button is disabled and a notice leads to the help window.

### 6. Technical architecture

<p align="center">
  <img src="assets/architecture-code.png" alt="Technical architecture" width="900">
</p>

StrokeAccessCL is a static web application. It runs entirely in the browser:

```text
Browser
  │
  ├── index.html
  │     ├── header
  │     ├── sidebar controls
  │     ├── Leaflet map container
  │     ├── welcome overlay
  │     └── help/methodology overlay
  │
  ├── css/estilos.css
  │     ├── layout
  │     ├── responsive rules
  │     ├── buttons/cards/modals
  │     └── colour system
  │
  ├── js/i18n.js
  │     └── ES / EN / PT interface strings
  │
  ├── js/clave.js
  │     └── project OpenRouteService key (empty in the repository)
  │
  ├── data/*.js
  │     ├── establishments
  │     ├── regions
  │     ├── communes
  │     ├── precomputed isochrones
  │     └── 2024 Census coverage (cobertura.js)
  │
  └── js/app.js
        ├── application state
        ├── Leaflet map setup
        ├── marker clustering
        ├── isochrone layer groups (30 / 45 / 60)
        ├── coverage cards
        ├── region/commune/facility filters
        ├── point evaluation
        ├── simulated facility mode
        └── CSV / isochrone downloads
```

### 7. Central runtime state

The application uses a state object in `js/app.js`. Its conceptual structure is:

```javascript
const S = {
  region: '',
  comuna: '',
  filtroHosp: new Set(),
  activos: {30: true, 45: true, 60: true},
  iso: {},
  capas: {},
  sel: null,
  cargando: null,
  puntoModo: false,
  simModo: false,
  sim: null,
  nacionalSalud: null,
  ultimoPunto: null,
  contorno: null,
  capasSel: null
};
```

This state separates territorial filters, active travel times, isochrone geometries, rendered layers, the highlighted facility, point-query mode, simulation mode, the last queried point (`ultimoPunto`), which the application evaluates again when the coverage or the language changes, the outline of the selected area (`contorno`) and the copies of the highlighted facility's isochrones (`capasSel`). Coverage figures are not part of the state: they are read from `data/cobertura.js` (`window.COBERTURA`).

### 8. Data flow

<p align="center">
  <img src="assets/pipeline-code.png" alt="Data and runtime pipeline" width="900">
</p>

The main flow is:

```text
Open index.html
  ↓
Load Leaflet, MarkerCluster, i18n and data/*.js
  ↓
Initialise the map and markers
  ↓
Read precomputed isochrones from data/isocronas.js
  ↓
Read the 2024 Census coverage from data/cobertura.js
  ↓
Apply filters by region, commune or facility
  ↓
Activate 30, 45 or 60 minute layers
  ↓
Query a point, use geolocation or run a simulation
```

If `data/isocronas.js` does not exist or lacks some facilities, the application computes the missing coverage with OpenRouteService, in batches of three facilities. Each computed coverage is stored in `localStorage` under the key `iso_<id>` and, once all of them are available, it can be downloaded as a new `isocronas.js` file from the help window.

The application stores these keys in `localStorage`: `acv_key` (the user's own OpenRouteService key), `acv_bienv` (do not show the welcome screen again), `acv_lang` (selected language) and `iso_<id>` (coverage computed live). Clearing the site storage in the browser resets all of them. If the browser blocks this storage, the application still opens and works, but it remembers nothing between visits, and the key typed in the help window is used only while the page stays open, so it has to be typed again on each visit.

### 9. APIs and external dependencies

| Service | Use in the app | File where it appears |
|---|---|---|
| Leaflet | Rendering the map and GeoJSON layers. | `vendor/leaflet.js`, `js/app.js` |
| Leaflet MarkerCluster | Visual grouping of markers. | `vendor/leaflet.markercluster.js` |
| OpenStreetMap | Base-map tiles, requested from `tile.openstreetmap.org`. | `js/app.js` |
| OpenRouteService | Isochrone calculation for coverage and simulations. | `js/app.js`, `generar_isocronas.mjs` |
| Nominatim / OpenStreetMap | Address search in Chile. | `js/app.js` |
| Google Maps | External route links. | `js/app.js` |
| DIINF website (`informatica.usach.cl`) | Target of the header logo link; the logo is in `img/` and the typeface in `css/fonts/`, so the page requests no fonts or images from the internet. | `index.html` |

### 10. OpenRouteService key

The code in this repository ships no OpenRouteService key: `js/clave.js` defines `window.ORS_KEY_PROYECTO = ''`. The application uses, in this order, the key the user enters in the help window, stored in their browser (`acv_key` in `localStorage`), or the project key in `js/clave.js`. The project key is stored encrypted in [`claves.zip`](../claves.zip), at the root of the repository, and is written into `js/clave.js` only in the copy published on the server; anyone who opens that site can read it, so it should have its own quota. Without any key, simulation is disabled with a notice that leads to the help window; when a key reaches its daily limit, OpenRouteService rejects the request and the application says so. `generar_isocronas.mjs` uses the `ORS_KEY` environment variable or, if it is not set, the key in `js/clave.js`, and stops with a message when it finds none.

Normal visualisation works with `data/isocronas.js` and `data/cobertura.js` and does not query OpenRouteService. To recalculate coverage or use facility simulation without the project key, you need to enter your own key (free at openrouteservice.org) under:

```text
Help and methodology → OpenRouteService key
```

The key is stored only in the browser through `localStorage`, under the name `acv_key`.

### 11. Local execution

No dependencies need to be installed to view the application. The directory only needs to be served as a static website. The page also opens by double-clicking `index.html`, because the data are `.js` files loaded through `<script>` tags; to test GPS, use `http://localhost`.

With Python 3:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/
```

You can also use the script defined in `package.json`:

```bash
npm run start
```

### 12. Manual deployment to GitHub Pages

1. Create an empty repository on GitHub.
2. Copy the contents of the `StrokeAccessCL/` folder, not the folder itself.
3. Upload those contents to the root of the new repository.
4. Check that `index.html` and `README.md` are in the root directory.
5. In GitHub, open:

```text
Settings → Pages → Build and deployment
```

6. Configure:

```text
Source: Deploy from a branch
Branch: main
Folder: /root
```

7. Save the configuration.

GitHub Pages will publish the application using `index.html`. The README will appear automatically on the repository landing page.

### 13. Data maintenance

#### 13.1 Update facilities

Edit `data/establecimientos.js`. Each record must keep the following structure:

```javascript
{
  code: 101100,
  name: "Hospital Dr Juan Noé Crevanni (Arica)",
  lat: -18.482478,
  lon: -70.312948,
  comuna: "Arica",
  provincia: "Arica",
  region: "Región de Arica y Parinacota",
  cod_comuna: 15101,
  codregion: 15,
  id: 1
}
```

Practical rules:

- `id` must be unique.
- `lat` and `lon` must use WGS84 coordinates.
- `codregion` must match `data/regiones.js`.
- `cod_comuna` must match `data/comunas.js`.
- When a facility is added, its isochrones must also be generated.

The number of facilities is no longer written in the texts: the application takes it from `data/establecimientos.js`. If the number of facilities changes or one of them moves, besides generating its isochrones, `data/cobertura.js` must be recomputed (section 13.4), because it stores the population reached with the current isochrones.

#### 13.2 Update territorial boundaries

The `data/regiones.js` and `data/comunas.js` files must expose GeoJSON objects as global variables:

```javascript
window.REGIONES = {...};
window.COMUNAS = {...};
```

The application uses these polygons to frame the map, filter communes and determine which commune contains a queried point. Each region carries the properties `codregion` and `Region`; each commune carries `cod_comuna`, `codregion`, `Comuna`, `Provincia` and `Region`.

#### 13.3 Regenerate isochrones

Coverage data are stored in:

```text
data/isocronas.js
```

Expected format:

```javascript
window.ISOCRONAS = {
  "1": {
    "30": { "type": "Polygon", "coordinates": [...] },
    "45": { "type": "Polygon", "coordinates": [...] },
    "60": { "type": "Polygon", "coordinates": [...] }
  }
};
```

Isochrones can be regenerated using the application or the `generar_isocronas.mjs` script. When using the application, download `isocronas.js` from the help window after preparation is complete and upload it to `data/`. The file currently in the repository was produced that way: its header says "Generado desde la app".

The script needs Node 18 or newer and an OpenRouteService key in the `ORS_KEY` variable or in `js/clave.js` (the project key is stored encrypted in [`claves.zip`](../claves.zip), at the root of the repository), and it runs from the `StrokeAccessCL/` folder:

```bash
ORS_KEY=your_key node generar_isocronas.mjs
```

The script reads `data/establecimientos.js` and, if `data/isocronas.js` already exists, starts from its coverages and requests only the missing facilities; the `id` values passed as arguments (`node generar_isocronas.mjs 20 21`) are recomputed even if present. It asks OpenRouteService (`driving-car` profile, ranges of 1800, 2700 and 3600 seconds) for the coverage of three facilities per request and waits between batches to stay under the per-minute limit; if the API answers 429, it waits 25 seconds and retries. The `ORS_URL` variable points the script to another OpenRouteService server. After each batch it saves its progress in `isocronas_progreso.json`, so if it stops, running it again resumes the work. At the end it writes `data/isocronas.js` with the date in its header, warns about facilities left without all three times and deletes the progress file. If the isochrones change, `data/cobertura.js` must also be recomputed.

#### 13.4 Population coverage with the 2024 Census

`data/cobertura.js` defines `window.COBERTURA` with four levels: `nacional`, `regiones` (by `codregion`), `comunas` (by `cod_comuna`) and `establecimientos` (by `id`). Each area carries `pob_total` (total 2024 Census population), `per` (people living in census blocks), `p60` (those aged 60 or older among them), `area_km2`, `n_est`, `c30`, `c45` and `c60` (people within that time) and `ter30`, `ter45` and `ter60` (percentage of the land within that time); regions add `hta` and `dm` (CASEN 2022), and facilities carry `c30` to `c60` and `km2_30` to `km2_60`, computed with their own isochrones only.

The calculation (December 2026) followed the method of the thesis, which used the 2017 Census:

1. Census blocks with their population and geometry come from the block-level database and the 2024 Census cartography published by INE on 16 December 2025, read from the PostgreSQL dump prepared by Mauricio Vargas Sepúlveda (pacha.dev, 21 December 2025).
2. For each time, the isochrones of the 93 facilities in `data/isocronas.js` are merged cumulatively: the 45 minute coverage includes the 30 minute one and the 60 minute coverage includes the 45 minute one.
3. Each block contributes its people in proportion to the share of its surface that falls inside each coverage (proportional intersection). The population aged 60 or older is split the same way.
4. The land within each time is measured in an equal-area projection (Lambert azimuthal centred on Chile) and divided by the area of each region or commune in `data/comunas.js`.
5. The total population of each commune comes from `../StrokeGRDCL/data/external/municipal_population.csv` (2024 Census); the totals for Magallanes and the country add the Antártica commune (60 people), which has no polygon on the map, to match the official total of 18,480,432 people.

The tables `data/cobertura_regiones_censo2024.csv`, `data/cobertura_comunas_censo2024.csv` and `data/cobertura_establecimientos_censo2024.csv` hold the same figures; the regional one adds `tesis_pob45` and `tesis_ter45`, the values of table 5.2 of the thesis. In 14 of the 16 regions, the population within 45 minutes differs from the thesis by 1.6 points or less. Aysén drops from 60.9% to 57.5% and Magallanes rises from 81.8% to 94.8%: with the Punta Arenas facility alone, Magallanes would reach 81.2%, so the difference corresponds to the coverage of the Puerto Natales hospital, which the thesis table probably did not count. The calculation code is not in this folder: it ran in Python (pgdumplib, shapely and pyproj) in a separate analysis notebook.

### 14. Checklist before publication

- [ ] `index.html` opens correctly.
- [ ] `README.md` is displayed on GitHub with the images from `assets/`.
- [ ] `js/clave.js` is empty and the code carries no OpenRouteService key or any other service key.
- [ ] `data/establecimientos.js` loads 93 facilities or the expected updated number.
- [ ] `data/isocronas.js` contains coverage for all current facilities.
- [ ] `data/cobertura.js` was computed with those same isochrones.
- [ ] Region and commune filters work correctly.
- [ ] The 30/45/60 buttons draw the coverage layers.
- [ ] The address search works when an internet connection is available.
- [ ] Geolocation is tested through `https` or `localhost`.
- [ ] GitHub Pages is configured to use `main / root`.

### 15. Known limitations

- Isochrones depend on the road network and on OpenRouteService when recalculated.
- Browser GPS requires `https` or `localhost`.
- Address search depends on Nominatim and an internet connection.
- Covered population counts only those living in census blocks (87.6% of the country): the scattered rural population is left out, and the 11 communes without blocks show land only.
- Proportional intersection assumes that the people of a block are spread evenly over its surface.
- The isochrones in `data/isocronas.js` were not recomputed in this update; the road network may have changed since they were generated.
- On 7 December 2026 the coordinates of four RM facilities that were placed elsewhere were corrected: Clínica Alemana La Dehesa (1.5 km), Hospital Clínico Fach (3.4 km), Hospital Clínico U. de Chile (0.6 km, it sat on the Roberto del Río) and Hospital Clínico UC Christus (2.4 km, it sat in Recoleta). Their coverages in `data/isocronas.js` and `data/cobertura.js` are still computed from the old location, because OpenRouteService could not be reached from the environment where they were corrected. To recompute them from the correct location, run `node generar_isocronas.mjs 20 21 28 31` and then recompute `data/cobertura.js`. The effect on the totals is minimal: the four old coverages added about 3 km² that no other facility covered.
- Hypertension and diabetes under treatment are still from CASEN 2022.
- When new facilities are added, their coverage data must also be updated.
- With very large data trees or many active geometries, the browser may take longer to render the map.

### 16. Suggested citation

Guajardo Arias, I. A., Villalobos Cid, M. J., & Giglio Gutiérrez, J. (2025). *Implementación de un sistema de visualización para el análisis espacio-temporal de la cobertura hospitalaria y la accesibilidad de los servicios de atención para el ataque cerebrovascular a nivel nacional en Chile*. Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática.

GitHub citation metadata are also available in `CITATION.cff`.

### 17. Credits

Work associated with the Universidad de Santiago de Chile, Faculty of Engineering, Department of Computer Science.

Authors acknowledged in the project citation:

| Author | Role |
|---|---|
| Iván Alejandro Guajardo Arias | Original development of the tool and associated thesis. |
| Manuel José Villalobos Cid | Supervisor / academic collaboration. |
| Juan Giglio Gutiérrez | Co-supervisor / academic collaboration. |

Repository preparation note: this package was organised with support from ChatGPT to provide a GitHub-ready structure. The December 2026 update (design, 2024 Census coverage and this documentation) was prepared with support from Claude. Besides this README, each folder (`assets/`, `css/`, `data/`, `js/` and `vendor/`) has a `README.md` that describes its files.

### 18. Licence

The `LICENSE` file is not a standard open-source licence. It states that, until the repository owner adds an open licence, all rights remain with the authors. It allows the repository to be used for academic review, teaching demonstrations and reproducibility of the application, always with attribution, and asks users to contact the authors before reusing, redistributing or creating derivative works. Leaflet and Leaflet.markercluster, in `vendor/`, keep their own licences ([vendor/README.md](vendor/README.md)).

---

## Português

### 1. O que é o StrokeAccessCL?

**StrokeAccessCL** é uma aplicação web estática para visualizar a acessibilidade geográfica aos estabelecimentos que oferecem atendimento ao acidente vascular cerebral (AVC) no Chile. A interface permite explorar estabelecimentos, regiões, comunas, coberturas conforme o tempo de deslocamento e informações contextuais por meio de um mapa interativo.

A aplicação foi implementada como um site do lado do cliente. Ela não requer um backend próprio para visualizar os dados já incluídos no repositório. O navegador carrega arquivos JavaScript locais com estabelecimentos, limites administrativos, isócronas pré-calculadas e a cobertura de população calculada com o Censo 2024, e utiliza o Leaflet para desenhar o mapa.

Implantação pública atual: [https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/](https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/)

O projeto irmão [StrokeAccessRM](../StrokeAccessRM/) trabalha no nível de zona censitária na Região Metropolitana de Santiago. Os dois visualizadores trazem cópias idênticas do Leaflet 1.9.4 e do Leaflet.markercluster, mas cada um tem seus próprios dados e seu próprio código.

### 2. Funcionalidades principais

- Exibe **93 estabelecimentos georreferenciados** com atendimento ao AVC no Chile.
- Permite filtrar por **região**, por qualquer uma das **345 comunas** do mapa ou por **estabelecimento específico**.
- Mostra coberturas de viagem de carro para **30, 45 e 60 minutos**: cada lugar recebe a cor do menor tempo que o alcança e a legenda acompanha os tempos ligados.
- Calcula quantas pessoas (**Censo 2024**) e quanta superfície ficam a cada tempo no país, em cada região, em cada comuna e em cada estabelecimento (`data/cobertura.js`).
- Utiliza isócronas pré-calculadas de `data/isocronas.js` quando disponíveis.
- Permite consultar um ponto por clique no mapa, busca de endereço ou geolocalização do navegador.
- Informa os hospitais próximos ao ponto consultado e fornece links de rota no Google Maps.
- Inclui uma função avançada para simular um novo estabelecimento com o OpenRouteService.
- Permite baixar os estabelecimentos e a cobertura por comuna em formato CSV, e as coberturas no formato `isocronas.js`.
- Oferece interfaces em **espanhol**, **inglês** e **português** por meio de `js/i18n.js`.

### 3. Estrutura do repositório

Dentro do repositório Lab2IA, a aplicação fica na pasta `StrokeAccessCL/` e todos os seus caminhos são relativos a essa pasta.

```text
.
├── index.html
├── README.md
├── CITATION.cff
├── LICENSE
├── package.json
├── generar_isocronas.mjs
├── assets/
│   ├── README.md
│   ├── screenshot-main.png
│   ├── screenshot-region.png
│   ├── screenshot-help.png
│   ├── architecture-code.png
│   ├── pipeline-code.png
│   └── logo.svg
├── css/
│   ├── README.md
│   ├── estilos.css
│   └── fonts/
│       ├── atkinson-next-400.woff2
│       ├── atkinson-next-400-italic.woff2
│       ├── atkinson-next-700.woff2
│       └── atkinson-next-800.woff2
├── img/
│   └── logo-diinf.png
├── js/
│   ├── README.md
│   ├── app.js
│   ├── i18n.js
│   └── clave.js
├── data/
│   ├── README.md
│   ├── establecimientos.js
│   ├── regiones.js
│   ├── comunas.js
│   ├── isocronas.js
│   ├── cobertura.js
│   ├── cobertura_regiones_censo2024.csv
│   ├── cobertura_comunas_censo2024.csv
│   └── cobertura_establecimientos_censo2024.csv
└── vendor/
    ├── README.md
    ├── leaflet.css
    ├── leaflet.js
    ├── MarkerCluster.css
    └── leaflet.markercluster.js
```

| Arquivo ou pasta | Função |
|---|---|
| `index.html` | Define a estrutura da interface: cabeçalho com idiomas, painel lateral de quatro etapas, mapa, legenda, boas-vindas e ajuda. |
| `css/estilos.css` | Contém o design visual, as cores, os cartões, o painel lateral, os modais e a versão para celular (mapa em cima e painel embaixo). |
| `css/fonts/` | Fonte Atkinson Hyperlegible Next, pensada para leitura fácil, guardada na pasta para que a aplicação não dependa da internet. |
| `img/logo-diinf.png` | Logo do Departamento de Engenharia Informática exibido no cabeçalho. |
| `js/app.js` | Contém a lógica principal: estado, mapa Leaflet, filtros, isócronas, cartões de cobertura, consulta de pontos, simulação e downloads. |
| `js/i18n.js` | Dicionário multilíngue utilizado pela interface, com 207 chaves em cada idioma. |
| `js/clave.js` | Chave do OpenRouteService do projeto. No repositório fica vazia (seção 10). |
| `data/establecimientos.js` | Lista de estabelecimentos com coordenadas, região, comuna, código e identificador interno. |
| `data/regiones.js` | Camada GeoJSON de regiões utilizada para filtros e enquadramento do mapa. |
| `data/comunas.js` | Camada GeoJSON de comunas utilizada para filtros e consultas territoriais. |
| `data/isocronas.js` | Coberturas pré-calculadas de 30, 45 e 60 minutos para cada estabelecimento. |
| `data/cobertura.js` | População e superfície a 30, 45 e 60 minutos para o país, as regiões, as comunas e os estabelecimentos, calculadas com o Censo 2024 (seção 13.4). |
| `data/cobertura_*_censo2024.csv` | Os mesmos números em tabelas, para conferi-los fora da aplicação; a tabela regional traz a comparação com a dissertação. A aplicação não os carrega. |
| `vendor/` | Dependências locais do Leaflet e do MarkerCluster. |
| `generar_isocronas.mjs` | Script para Node 18 ou superior que pede as isócronas ao OpenRouteService e grava `data/isocronas.js` (seção 13.3). |
| `package.json` | Define `npm run start` e `npm run start:py`, que iniciam um servidor estático com Python; não declara dependências. |
| `CITATION.cff` | Metadados de citação do projeto (seção 16). |
| `LICENSE` | Condições de uso do pacote (seção 18). |
| `assets/` | Logo, capturas e diagramas usados neste README; a aplicação não carrega nenhum deles. |

Cada pasta tem um README próprio com o detalhe de seus arquivos: [assets/](assets/README.md), [css/](css/README.md), [data/](data/README.md), [js/](js/README.md) e [vendor/](vendor/README.md).

O repositório Lab2IA tem um `.gitignore` na raiz que ignora `StrokeAccessCL/isocronas_progreso.json`, o arquivo de progresso que `generar_isocronas.mjs` mantém enquanto trabalha.

### 4. Capturas de tela

| Região Metropolitana | Estabelecimento destacado |
|---|---|
| ![Região Metropolitana com as três faixas de tempo](assets/screenshot-main.png) | ![Hospital Guillermo Grant Benavente destacado](assets/screenshot-region.png) |

| Ajuda da aplicação | Fluxo de execução |
|---|---|
| ![Ajuda e metodologia](assets/screenshot-help.png) | ![Pipeline de execução](assets/pipeline-code.png) |

As capturas foram feitas em dezembro de 2026 com a aplicação deste repositório aberta sem conexão: como os blocos do OpenStreetMap não carregam sem internet, o fundo do mapa mostra os limites comunais de `data/comunas.js` sobre cor de mar. Os diagramas foram desenhados a partir do código. Não foram utilizadas capturas nem figuras da dissertação escrita.

### 5. Manual de uso

#### 5.1 Selecionar um território

O painel lateral permite trabalhar em dois modos:

| Modo | Uso |
|---|---|
| **Por região / comuna** | Filtra o mapa por região e depois por qualquer comuna dessa região; as comunas vêm agrupadas por província e as que têm estabelecimento o indicam. |
| **Por estabelecimento** | Permite buscar estabelecimentos por nome ou comuna e mostrar apenas os selecionados. |

Ao selecionar uma região ou uma comuna, a aplicação centraliza o mapa, desenha o contorno da área com linha tracejada e atualiza o painel de cobertura. Os 93 estabelecimentos e suas isócronas continuam visíveis, porque a cobertura de uma área também conta os hospitais das regiões vizinhas. As regiões aparecem de norte a sul.

#### 5.2 Ativar tempos de deslocamento

Os botões **30 min**, **45 min** e **60 min** ativam ou desativam as camadas de isócronas; os três começam ligados. Cada isócrona representa a área a partir da qual é possível chegar a um estabelecimento com atendimento ao AVC dentro daquele tempo de viagem de carro.

| Tempo | Cor utilizada pela aplicação | Uso principal |
|---|---|---|
| 30 minutos ou menos | Verde-azulado `#00A499` | Cobertura próxima. |
| Entre 30 e 45 minutos | Amarelo `#EAAA00` | Principal tempo de referência utilizado no ranking de regiões. |
| Entre 45 e 60 minutos | Laranja-escuro `#D35400` | Cobertura ampliada. |
| Mais de 60 minutos | Sem cor | Fora das três coberturas. |

Cada tempo é desenhado em sua própria camada, com 30 minutos em cima e 60 embaixo, e a transparência se aplica à camada inteira, não a cada polígono. Assim cada lugar recebe a cor do menor tempo que o alcança, como diz a legenda, e a sobreposição de muitos hospitais não escurece nem mistura as cores. Se um tempo for desligado, a legenda se ajusta: sem 30 minutos, o amarelo passa a ser “45 minutos ou menos”. As três cores passaram na verificação para daltonismo (protanopia, deuteranopia e tritanopia), e a de 60 minutos é mais escura que na versão anterior para distingui-la da de 45. Com um estabelecimento destacado, suas isócronas são desenhadas por cima com borda escura e as demais ficam atenuadas.

#### 5.3 Visualizar a cobertura da área

A etapa 3 do painel mostra cartões de cobertura. O conteúdo muda conforme o contexto:

- Se nenhuma região estiver selecionada, mostra o resumo nacional e o ranking de regiões por população a 45 minutos ou menos; um clique numa região a seleciona.
- Se uma região estiver selecionada, mostra sua população e superfície a cada tempo, os fatores de risco da região e as comunas com mais pessoas a mais de 60 minutos.
- Se uma comuna estiver selecionada, mostra sua população e superfície a cada tempo e seus estabelecimentos. As 11 comunas sem quarteirões censitários mostram apenas a superfície.
- Se um estabelecimento estiver destacado, mostra quantas pessoas ele alcança com suas próprias isócronas e os indicadores de sua região.

A população de cada cartão é a do **Censo de População e Moradia 2024** que vive em quarteirões censitários, 87,6% do país (16.185.953 de 18.480.432 pessoas). A barra divide essas pessoas em faixas excludentes (até 30, de 30 a 45, de 45 a 60 e mais de 60 minutos) e a legenda mostra os valores acumulados. No país, 89,5% dessas pessoas vivem a 30 minutos ou menos de um estabelecimento, 93,8% a 45 minutos ou menos e 96,4% a 60 minutos ou menos; em superfície, essas coberturas abrangem 2,7%, 5,0% e 7,8% do país. A hipertensão e o diabetes em tratamento por região continuam sendo os da CASEN 2022 (tabela A.6 da dissertação); a proporção de pessoas de 60 anos ou mais vem do Censo 2024. A seção 13.4 explica o cálculo e sua comparação com a dissertação.

#### 5.4 Consultar um ponto

A aplicação permite consultar um ponto de três formas:

1. Digitar um endereço no campo de busca.
2. Utilizar o botão **Minha localização**.
3. Utilizar **Marcar no mapa** e clicar no ponto de interesse.

Em seguida, a aplicação verifica se o ponto está dentro de alguma isócrona carregada, informa o menor tempo que o alcança (30, 45, 60 ou mais de 60 minutos) e lista os hospitais mais próximos utilizando distância em linha reta. Para navegação prática, fornece links para o Google Maps. Um clique sobre as manchas coloridas não seleciona um hospital: com dezenas de hospitais sobrepostos, escolhia um qualquer; os estabelecimentos são selecionados pelo pino ou pelas listas do painel.

#### 5.5 Simular um novo estabelecimento

Em **Funções avançadas**, o usuário pode marcar um ponto como se houvesse ali um novo estabelecimento com atendimento ao AVC. A aplicação consulta o OpenRouteService e desenha coberturas temporárias de 30, 45 e 60 minutos.

Essa simulação:

- Não é salva em `data/establecimientos.js`.
- Não modifica as isócronas reais.
- Utiliza linha tracejada e cores específicas para cada tempo.
- Usa a chave do OpenRouteService que o usuário informou na ajuda ou, se não houver, a do projeto em `js/clave.js` (seção 10). Sem nenhuma chave, o botão fica desativado e um aviso leva à ajuda.

### 6. Arquitetura técnica

<p align="center">
  <img src="assets/architecture-code.png" alt="Arquitetura técnica" width="900">
</p>

O StrokeAccessCL é uma aplicação web estática. Sua execução ocorre inteiramente no navegador:

```text
Navegador
  │
  ├── index.html
  │     ├── cabeçalho
  │     ├── controles do painel lateral
  │     ├── contêiner do mapa Leaflet
  │     ├── camada de boas-vindas
  │     └── camada de ajuda/metodologia
  │
  ├── css/estilos.css
  │     ├── layout
  │     ├── regras responsivas
  │     ├── botões/cartões/modais
  │     └── sistema de cores
  │
  ├── js/i18n.js
  │     └── textos da interface em ES / EN / PT
  │
  ├── js/clave.js
  │     └── chave do OpenRouteService do projeto (vazia no repositório)
  │
  ├── data/*.js
  │     ├── estabelecimentos
  │     ├── regiões
  │     ├── comunas
  │     ├── isócronas pré-calculadas
  │     └── cobertura com o Censo 2024 (cobertura.js)
  │
  └── js/app.js
        ├── estado da aplicação
        ├── configuração do mapa Leaflet
        ├── agrupamento de marcadores
        ├── grupos de camadas de isócronas (30 / 45 / 60)
        ├── cartões de cobertura
        ├── filtros de região/comuna/estabelecimento
        ├── avaliação de pontos
        ├── modo de estabelecimento simulado
        └── downloads de CSV / isócronas
```

### 7. Estado central de execução

A aplicação utiliza um objeto de estado em `js/app.js`. A estrutura conceitual é:

```javascript
const S = {
  region: '',
  comuna: '',
  filtroHosp: new Set(),
  activos: {30: true, 45: true, 60: true},
  iso: {},
  capas: {},
  sel: null,
  cargando: null,
  puntoModo: false,
  simModo: false,
  sim: null,
  nacionalSalud: null,
  ultimoPunto: null,
  contorno: null,
  capasSel: null
};
```

Esse estado separa os filtros territoriais, os tempos ativos, as geometrias das isócronas, as camadas desenhadas, o estabelecimento destacado, o modo de consulta por ponto, o modo de simulação, o último ponto consultado (`ultimoPunto`), que a aplicação avalia de novo quando mudam as coberturas ou o idioma, o contorno da área escolhida (`contorno`) e as cópias das isócronas do estabelecimento destacado (`capasSel`). Os números de cobertura não ficam no estado: são lidos de `data/cobertura.js` (`window.COBERTURA`).

### 8. Fluxo de dados

<p align="center">
  <img src="assets/pipeline-code.png" alt="Pipeline de dados e execução" width="900">
</p>

O fluxo principal é:

```text
Abrir index.html
  ↓
Carregar Leaflet, MarkerCluster, i18n e data/*.js
  ↓
Inicializar o mapa e os marcadores
  ↓
Ler as isócronas pré-calculadas de data/isocronas.js
  ↓
Ler a cobertura do Censo 2024 de data/cobertura.js
  ↓
Aplicar filtros por região, comuna ou estabelecimento
  ↓
Ativar camadas de 30, 45 ou 60 minutos
  ↓
Consultar um ponto, usar geolocalização ou executar uma simulação
```

Se `data/isocronas.js` não existir ou não tiver todos os estabelecimentos, a aplicação calcula as coberturas que faltam com o OpenRouteService, em lotes de três estabelecimentos. Cada cobertura calculada fica guardada em `localStorage` com a chave `iso_<id>` e, quando todas estiverem prontas, pode ser baixada como um novo arquivo `isocronas.js` na janela de ajuda.

A aplicação guarda estas chaves em `localStorage`: `acv_key` (chave própria do OpenRouteService), `acv_bienv` (não mostrar de novo as boas-vindas), `acv_lang` (idioma escolhido) e `iso_<id>` (coberturas calculadas ao vivo). Para começar do zero, basta apagar o armazenamento do site no navegador. Se o navegador bloquear esse armazenamento, a aplicação abre e funciona do mesmo modo, mas não lembra nada entre visitas, e a chave digitada na ajuda só é usada enquanto a página continuar aberta, por isso é preciso digitá-la de novo a cada visita.

### 9. APIs e dependências externas

| Serviço | Uso na aplicação | Arquivo em que aparece |
|---|---|---|
| Leaflet | Renderização do mapa e das camadas GeoJSON. | `vendor/leaflet.js`, `js/app.js` |
| Leaflet MarkerCluster | Agrupamento visual dos marcadores. | `vendor/leaflet.markercluster.js` |
| OpenStreetMap | Blocos do mapa-base, pedidos a `tile.openstreetmap.org`. | `js/app.js` |
| OpenRouteService | Cálculo de isócronas para coberturas e simulações. | `js/app.js`, `generar_isocronas.mjs` |
| Nominatim / OpenStreetMap | Busca de endereços no Chile. | `js/app.js` |
| Google Maps | Links externos de rota. | `js/app.js` |
| Site do DIINF (`informatica.usach.cl`) | Destino do link do logo do cabeçalho; o logo fica em `img/` e a fonte em `css/fonts/`, por isso a página não pede fontes nem imagens à internet. | `index.html` |

### 10. Chave do OpenRouteService

O código deste repositório não traz nenhuma chave do OpenRouteService: `js/clave.js` define `window.ORS_KEY_PROYECTO = ''`. A aplicação usa, nesta ordem, a chave que a pessoa informa na ajuda, guardada no navegador (`acv_key` em `localStorage`), ou a do projeto em `js/clave.js`. A chave do projeto vai cifrada em [`claves.zip`](../claves.zip), na raiz do repositório, e só é escrita em `js/clave.js` na cópia publicada no servidor; quem abrir esse site pode lê-la, por isso convém que ela tenha cota própria. Sem nenhuma chave, a simulação fica desativada com um aviso que leva à ajuda; se uma chave esgotar o limite diário, o OpenRouteService recusa a requisição e a aplicação avisa. `generar_isocronas.mjs` usa a variável de ambiente `ORS_KEY` ou, se ela não estiver definida, a chave de `js/clave.js`, e para com uma mensagem se não encontrar nenhuma.

A visualização normal funciona com `data/isocronas.js` e `data/cobertura.js` e não consulta o OpenRouteService. Para recalcular coberturas ou utilizar a simulação de estabelecimentos sem a chave do projeto, é preciso informar sua própria chave (gratuita em openrouteservice.org) em:

```text
Ajuda e metodologia → OpenRouteService key
```

A chave é armazenada somente no navegador por meio de `localStorage`, com o nome `acv_key`.

### 11. Execução local

Não é necessário instalar dependências para visualizar a aplicação. Basta servir a pasta como um site estático. A página também abre com duplo clique em `index.html`, porque os dados são arquivos `.js` carregados com tags `<script>`; para testar o GPS, use `http://localhost`.

Com Python 3:

```bash
python3 -m http.server 8000
```

Depois, abra:

```text
http://localhost:8000/
```

Também é possível utilizar o script definido em `package.json`:

```bash
npm run start
```

### 12. Implantação manual no GitHub Pages

1. Crie um repositório vazio no GitHub.
2. Copie o conteúdo da pasta `StrokeAccessCL/`, e não a pasta em si.
3. Envie esse conteúdo para a raiz do repositório novo.
4. Verifique se `index.html` e `README.md` estão na raiz.
5. No GitHub, acesse:

```text
Settings → Pages → Build and deployment
```

6. Configure:

```text
Source: Deploy from a branch
Branch: main
Folder: /root
```

7. Salve a configuração.

O GitHub Pages publicará a aplicação utilizando `index.html`. O README será exibido automaticamente na página inicial do repositório.

### 13. Manutenção dos dados

#### 13.1 Atualizar estabelecimentos

Edite `data/establecimientos.js`. Cada registro deve manter a seguinte estrutura:

```javascript
{
  code: 101100,
  name: "Hospital Dr Juan Noé Crevanni (Arica)",
  lat: -18.482478,
  lon: -70.312948,
  comuna: "Arica",
  provincia: "Arica",
  region: "Región de Arica y Parinacota",
  cod_comuna: 15101,
  codregion: 15,
  id: 1
}
```

Regras práticas:

- `id` deve ser único.
- `lat` e `lon` devem estar em WGS84.
- `codregion` deve coincidir com `data/regiones.js`.
- `cod_comuna` deve coincidir com `data/comunas.js`.
- Ao adicionar um estabelecimento, também é necessário gerar suas isócronas.

O número de estabelecimentos não está mais escrito nos textos: a aplicação o obtém de `data/establecimientos.js`. Se a quantidade de estabelecimentos mudar ou algum deles mudar de lugar, além de gerar suas isócronas é preciso recalcular `data/cobertura.js` (seção 13.4), porque ele guarda a população alcançada com as isócronas vigentes.

#### 13.2 Atualizar limites territoriais

Os arquivos `data/regiones.js` e `data/comunas.js` devem expor objetos GeoJSON em variáveis globais:

```javascript
window.REGIONES = {...};
window.COMUNAS = {...};
```

A aplicação utiliza esses polígonos para enquadrar o mapa, filtrar comunas e determinar em qual comuna está localizado um ponto consultado. Cada região traz as propriedades `codregion` e `Region`; cada comuna traz `cod_comuna`, `codregion`, `Comuna`, `Provincia` e `Region`.

#### 13.3 Regenerar isócronas

As coberturas são armazenadas em:

```text
data/isocronas.js
```

Formato esperado:

```javascript
window.ISOCRONAS = {
  "1": {
    "30": { "type": "Polygon", "coordinates": [...] },
    "45": { "type": "Polygon", "coordinates": [...] },
    "60": { "type": "Polygon", "coordinates": [...] }
  }
};
```

Para regenerá-las, é possível utilizar a aplicação ou o script `generar_isocronas.mjs`. Ao utilizar a aplicação, depois que a preparação for concluída, baixe `isocronas.js` na janela de ajuda e envie o arquivo para `data/`. O arquivo que o repositório traz hoje foi obtido assim: seu cabeçalho diz «Generado desde la app».

O script precisa do Node 18 ou superior e de uma chave do OpenRouteService na variável `ORS_KEY` ou em `js/clave.js` (a do projeto vai cifrada em [`claves.zip`](../claves.zip), na raiz do repositório), e é executado a partir da pasta `StrokeAccessCL/`:

```bash
ORS_KEY=sua_chave node generar_isocronas.mjs
```

O script lê `data/establecimientos.js` e, se `data/isocronas.js` já existe, parte de suas coberturas e consulta só os estabelecimentos que faltam; os `id` passados como argumentos (`node generar_isocronas.mjs 20 21`) são recalculados mesmo que já existam. Pede ao OpenRouteService (perfil `driving-car`, faixas de 1800, 2700 e 3600 segundos) as coberturas de três estabelecimentos por requisição e espera entre os lotes para não passar do limite por minuto; se a API responder 429, espera 25 segundos e tenta de novo. A variável `ORS_URL` permite apontar para outro servidor do OpenRouteService. Depois de cada lote, o script guarda o progresso em `isocronas_progreso.json`, de modo que, se for interrompido, basta executá-lo de novo para que continue. No final, grava `data/isocronas.js` com a data no cabeçalho, avisa quais estabelecimentos ficaram sem os três tempos e apaga o arquivo de progresso. Se as isócronas mudarem, também é preciso recalcular `data/cobertura.js`.

#### 13.4 Cobertura de população com o Censo 2024

`data/cobertura.js` define `window.COBERTURA` com quatro níveis: `nacional`, `regiones` (por `codregion`), `comunas` (por `cod_comuna`) e `establecimientos` (por `id`). Cada área traz `pob_total` (população total do Censo 2024), `per` (pessoas que vivem em quarteirões censitários), `p60` (entre elas, as de 60 anos ou mais), `area_km2`, `n_est`, `c30`, `c45` e `c60` (pessoas a esse tempo ou menos) e `ter30`, `ter45` e `ter60` (porcentagem da superfície a esse tempo ou menos); as regiões acrescentam `hta` e `dm` (CASEN 2022) e os estabelecimentos trazem `c30` a `c60` e `km2_30` a `km2_60`, calculados só com suas próprias isócronas.

O cálculo (dezembro de 2026) seguiu o método da dissertação, que usava o Censo 2017:

1. Os quarteirões censitários com sua população e sua geometria vêm da base por quarteirão e da cartografia do Censo 2024 que o INE publicou em 16 de dezembro de 2025, lidas a partir do dump PostgreSQL preparado por Mauricio Vargas Sepúlveda (pacha.dev, 21 de dezembro de 2025).
2. Para cada tempo, as isócronas dos 93 estabelecimentos de `data/isocronas.js` são unidas de forma acumulada: a cobertura de 45 minutos inclui a de 30 e a de 60 inclui a de 45.
3. Cada quarteirão contribui com suas pessoas na proporção da parte de sua superfície que cai dentro de cada cobertura (interseção proporcional). A população de 60 anos ou mais é repartida do mesmo modo.
4. A superfície a cada tempo é medida numa projeção de áreas iguais (Lambert azimutal centrada no Chile) e dividida pela superfície de cada região ou comuna de `data/comunas.js`.
5. A população total de cada comuna vem de `../StrokeGRDCL/data/external/municipal_population.csv` (Censo 2024); os totais de Magallanes e do país somam a comuna de Antártica (60 pessoas), que não tem polígono no mapa, para coincidir com o total oficial de 18.480.432 pessoas.

As tabelas `data/cobertura_regiones_censo2024.csv`, `data/cobertura_comunas_censo2024.csv` e `data/cobertura_establecimientos_censo2024.csv` trazem os mesmos números; a regional acrescenta `tesis_pob45` e `tesis_ter45`, os valores da tabela 5.2 da dissertação. Em 14 das 16 regiões, a população a 45 minutos difere da dissertação em 1,6 ponto ou menos. Aysén cai de 60,9% para 57,5% e Magallanes sobe de 81,8% para 94,8%: só com o estabelecimento de Punta Arenas, Magallanes daria 81,2%, então a diferença corresponde à cobertura do Hospital de Puerto Natales, que a tabela da dissertação provavelmente não contou. O código do cálculo não está nesta pasta: foi executado em Python (pgdumplib, shapely e pyproj) num caderno de análise à parte.

### 14. Checklist antes da publicação

- [ ] `index.html` abre corretamente.
- [ ] `README.md` é exibido no GitHub com as imagens de `assets/`.
- [ ] `js/clave.js` está vazio e o código não traz chaves do OpenRouteService nem de outros serviços.
- [ ] `data/establecimientos.js` carrega 93 estabelecimentos ou o número atualizado esperado.
- [ ] `data/isocronas.js` contém coberturas para todos os estabelecimentos vigentes.
- [ ] `data/cobertura.js` foi calculado com essas mesmas isócronas.
- [ ] Os filtros de região e comuna funcionam corretamente.
- [ ] Os botões 30/45/60 desenham as camadas de cobertura.
- [ ] A busca de endereço funciona com conexão à internet.
- [ ] A geolocalização é testada por meio de `https` ou `localhost`.
- [ ] O GitHub Pages está configurado para utilizar `main / root`.

### 15. Limitações conhecidas

- As isócronas dependem da rede viária e do serviço OpenRouteService quando são recalculadas.
- O GPS do navegador requer `https` ou `localhost`.
- A busca de endereços depende do Nominatim e de conexão à internet.
- A população coberta considera apenas quem vive em quarteirões censitários (87,6% do país): a população rural dispersa fica de fora, e as 11 comunas sem quarteirões mostram apenas a superfície.
- A interseção proporcional supõe que as pessoas de um quarteirão se distribuem de forma homogênea em sua superfície.
- As isócronas de `data/isocronas.js` não foram recalculadas nesta atualização; a rede viária pode ter mudado desde que foram geradas.
- Em 7 de dezembro de 2026 foram corrigidas as coordenadas de quatro estabelecimentos da RM que estavam em outro lugar: Clínica Alemana La Dehesa (1,5 km), Hospital Clínico Fach (3,4 km), Hospital Clínico U. de Chile (0,6 km, ficava sobre o Roberto del Río) e Hospital Clínico UC Christus (2,4 km, ficava em Recoleta). Suas coberturas em `data/isocronas.js` e `data/cobertura.js` continuam calculadas a partir da localização antiga, porque não foi possível consultar o OpenRouteService no ambiente onde foram corrigidas. Para recalculá-las a partir da localização correta, rode `node generar_isocronas.mjs 20 21 28 31` e depois recalcule `data/cobertura.js`. O efeito nos totais é mínimo: as quatro coberturas antigas somavam cerca de 3 km² que nenhum outro estabelecimento cobria.
- A hipertensão e o diabetes em tratamento continuam sendo da CASEN 2022.
- Ao adicionar novos estabelecimentos, também é necessário atualizar suas coberturas.
- Com árvores de dados muito grandes ou muitas geometrias ativas, o navegador pode levar mais tempo para renderizar o mapa.

### 16. Citação sugerida

Guajardo Arias, I. A., Villalobos Cid, M. J., & Giglio Gutiérrez, J. (2025). *Implementación de un sistema de visualización para el análisis espacio-temporal de la cobertura hospitalaria y la accesibilidad de los servicios de atención para el ataque cerebrovascular a nivel nacional en Chile*. Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática.

Os metadados de citação para o GitHub também estão disponíveis em `CITATION.cff`.

### 17. Créditos

Trabalho associado à Universidad de Santiago de Chile, Faculdade de Engenharia, Departamento de Engenharia Informática.

Autores reconhecidos na citação do projeto:

| Autor | Função |
|---|---|
| Iván Alejandro Guajardo Arias | Desenvolvimento original da ferramenta e dissertação associada. |
| Manuel José Villalobos Cid | Professor orientador / colaboração acadêmica. |
| Juan Giglio Gutiérrez | Professor coorientador / colaboração acadêmica. |

Nota de preparação do repositório: este pacote foi organizado com apoio do ChatGPT para oferecer uma estrutura pronta para publicação no GitHub. A atualização de dezembro de 2026 (design, cobertura com o Censo 2024 e esta documentação) foi preparada com apoio do Claude. Além deste README, cada pasta (`assets/`, `css/`, `data/`, `js/` e `vendor/`) tem um `README.md` que descreve seus arquivos.

### 18. Licença

O arquivo `LICENSE` não é uma licença de código aberto padrão. Ele diz que, enquanto o dono do repositório não adicionar uma licença aberta, todos os direitos ficam com os autores. Permite usar o repositório para revisão acadêmica, demonstrações de ensino e reprodutibilidade da aplicação, sempre com atribuição, e pede contato com os autores antes de reutilizar, redistribuir ou criar obras derivadas. O Leaflet e o Leaflet.markercluster, em `vendor/`, mantêm suas próprias licenças ([vendor/README.md](vendor/README.md)).
