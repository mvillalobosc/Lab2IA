#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
WEB_USER="${WEB_USER:-www-data}"
WEB_GROUP="${WEB_GROUP:-www-data}"

mkdir -p "$DIR/data/archivos"
chmod 775 "$DIR/data" "$DIR/data/archivos"
chmod 664 "$DIR/data/actas-consejo-diinf.json"

if command -v sudo >/dev/null 2>&1; then
  sudo chown -R "$WEB_USER:$WEB_GROUP" "$DIR/data"
else
  echo "Sin sudo: ejecuta como administrador:"
  echo "chown -R $WEB_USER:$WEB_GROUP '$DIR/data'"
fi

echo "Listo. La aplicación debe abrirse en la URL habitual de Apache."
echo "Prueba la API en: ./api.php?action=status"
