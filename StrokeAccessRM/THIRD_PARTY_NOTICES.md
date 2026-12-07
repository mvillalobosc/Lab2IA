# Third-party notices

[Español](#español) · [English](#english)

## Español

StrokeAccessRM incluye bibliotecas y una letra de terceros, y usa servicios externos de mapas. Sus nombres y licencias siguen siendo de sus respectivos autores.

### Leaflet 1.9.4

- Proyecto: Leaflet
- Sitio web: https://leafletjs.com/
- Copyright: Vladimir Agafonkin, CloudMade y colaboradores de Leaflet
- Licencia: BSD 2-Clause
- Archivos incluidos: `lib/leaflet.js`, `lib/leaflet.css` y las imágenes de `lib/images/`

### Leaflet.markercluster

- Proyecto: Leaflet.markercluster
- Repositorio: https://github.com/Leaflet/Leaflet.markercluster
- Copyright: Dave Leaver y colaboradores
- Licencia: MIT
- Archivos incluidos: `lib/leaflet.markercluster.js`, `lib/MarkerCluster.css` y `lib/MarkerCluster.Default.css`

### OpenStreetMap

La aplicación pide las teselas del mapa base al servidor de OpenStreetMap (`tile.openstreetmap.org`). Los datos y las teselas están sujetos a sus propios términos y a sus requisitos de atribución. El texto de atribución que muestra el mapa nombra a OpenStreetMap y enlaza a su página de derechos de autor.

### Nominatim

La búsqueda de direcciones usa el servicio Nominatim de OpenStreetMap. Un despliegue con mucho tráfico debe revisar la política de uso vigente de Nominatim y considerar un servicio de geocodificación adecuado.

### Atkinson Hyperlegible Next

- Proyecto: Atkinson Hyperlegible Next, diseñada por el Braille Institute
- Repositorio: https://github.com/googlefonts/atkinson-hyperlegible-next
- Copyright: 2020-2024 The Atkinson Hyperlegible Next Project Authors
- Licencia: SIL Open Font License 1.1
- Archivos incluidos: los cuatro WOFF2 de `lib/fonts/`, que traen el aviso de copyright y el enlace a la licencia en sus metadatos

Desde la versión 1.1.0 la interfaz ya no pide tipografías a Google Fonts.

### Censo de Población y Vivienda 2024

`data/censo2024.js` se calculó con el conteo por manzana censal y la cartografía del Censo 2024 que publicó el Instituto Nacional de Estadísticas (INE) de Chile. Los datos son del INE; la app solo guarda los totales derivados por tiempo de viaje, comuna y zona censal.

## English

StrokeAccessRM includes third-party libraries and a third-party typeface, and uses external map services. Their names and licences remain the property of their respective authors.

### Leaflet 1.9.4

- Project: Leaflet
- Website: https://leafletjs.com/
- Copyright: Vladimir Agafonkin, CloudMade, and Leaflet contributors
- Licence: BSD 2-Clause
- Bundled files: `lib/leaflet.js`, `lib/leaflet.css`, and image assets under `lib/images/`

### Leaflet.markercluster

- Project: Leaflet.markercluster
- Repository: https://github.com/Leaflet/Leaflet.markercluster
- Copyright: Dave Leaver and contributors
- Licence: MIT
- Bundled files: `lib/leaflet.markercluster.js`, `lib/MarkerCluster.css`, and `lib/MarkerCluster.Default.css`

### OpenStreetMap

The application requests base-map tiles from the OpenStreetMap tile server (`tile.openstreetmap.org`). Map data and tiles are subject to their own terms and attribution requirements. The attribution text shown on the map names OpenStreetMap and links to its copyright page.

### Nominatim

Address search uses the OpenStreetMap Nominatim service. Deployments with substantial traffic should review the current Nominatim usage policy and consider operating an appropriate geocoding service.

### Atkinson Hyperlegible Next

- Project: Atkinson Hyperlegible Next, designed by the Braille Institute
- Repository: https://github.com/googlefonts/atkinson-hyperlegible-next
- Copyright: 2020-2024 The Atkinson Hyperlegible Next Project Authors
- Licence: SIL Open Font License 1.1
- Bundled files: the four WOFF2 files in `lib/fonts/`, which carry the copyright notice and the licence link in their metadata

Since version 1.1.0 the interface no longer requests fonts from Google Fonts.

### 2024 Population and Housing Census

`data/censo2024.js` was computed from the census-block counts and cartography of the 2024 Census published by Chile's National Statistics Institute (INE). The data belong to INE; the app only stores the derived totals by travel time, municipality and census zone.
