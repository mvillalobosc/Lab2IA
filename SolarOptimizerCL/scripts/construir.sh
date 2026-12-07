#!/bin/sh
# Reconstruye index.html, la app completa en un solo archivo, desde src/, build/ y tres bibliotecas de npm.
# Uso, desde cualquier carpeta:  sh scripts/construir.sh
# La primera vez descarga con npm, en vendor/, Chart.js 4.6.3, Leaflet 1.9.4 y la fuente Lexend 5.3.1.
# Para usar copias propias de esas bibliotecas, se dan sus rutas en CHART (chart.umd.min.js),
# LEXEND (carpeta files/ de @fontsource/lexend) y LEAFLET (carpeta dist/ de Leaflet).
# Si se da COMUNAS_GEO (comunasGeo.json del paquete npm comunas-chile-mjt-promesa 1.0.1), rehace también
# build/limites.js; si no, usa el que ya está en build/.
set -e
W=$(cd "$(dirname "$0")/.." && pwd)
V="$W/vendor/node_modules"
CHART=${CHART:-$V/chart.js/dist/chart.umd.min.js}
LEXEND=${LEXEND:-$V/@fontsource/lexend/files}
LEAFLET=${LEAFLET:-$V/leaflet/dist}
if [ ! -f "$CHART" ] || [ ! -d "$LEXEND" ] || [ ! -d "$LEAFLET" ]; then
  mkdir -p "$W/vendor"
  (cd "$W/vendor" && npm install --no-save --no-package-lock --ignore-scripts chart.js@4.6.3 leaflet@1.9.4 @fontsource/lexend@5.3.1)
fi
if [ -n "$COMUNAS_GEO" ]; then
  python3 -I "$W/scripts/build_limites.py" "$COMUNAS_GEO" "$W/data/comunas.json" "$W/build/limites.js"
fi
python3 -I "$W/scripts/build_app.py" "$W" "$CHART" "$LEXEND/lexend-latin-400-normal.woff2" "$LEXEND/lexend-latin-700-normal.woff2" "$LEAFLET"
