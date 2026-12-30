# Regeneración opcional

La base preparada se encuentra en `../cuenca_px.json.gz`. El uso del mapa no requiere descargas de datos cartográficos. Las siguientes instrucciones permiten reconstruir la base a partir de sus fuentes.

Con Python 3.12, desde esta carpeta ejecuta estos comandos.

```sh
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python generar.py --salida cuenca_regenerada.json
```

El programa descarga las 40 teselas de `https://tiles.openfreemap.org/planet/20261227_080001_pt/10/{x}/{y}.pbf` y guarda los originales descomprimidos en `teselas/`. Antes de procesar cada archivo compara su huella SHA-256 con `sha256.json`. Si ya dispones de los archivos originales, indica su carpeta con `--cache RUTA`, usando el nombre `{x}-{y}.pbf` para cada tesela.

La edición original podría dejar de estar disponible. En tal caso puedes obtener una edición más reciente en el campo `tiles` de [TileJSON](https://tiles.openfreemap.org/planet). Para generar una **actualización** usa el identificador situado entre `planet/` y `/{z}/` en esa dirección.

```sh
.venv/bin/python generar.py --version IDENTIFICADOR --cache teselas_nuevas --salida cuenca_actualizada.json
```

Las huellas de control se aplican únicamente a la edición original. Utiliza una carpeta nueva de caché para cada versión. El recorte y la selección de capas permanecen iguales, aunque pueden variar la cobertura, el número de geometrías y las coordenadas.

La huella SHA-256 del archivo entregado es `90e596d711209cb59bfd93608c80ebb4b177c857cae9a729e71054b162708539`.
