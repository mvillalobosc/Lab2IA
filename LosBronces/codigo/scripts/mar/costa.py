"""Línea de costa del mapa del mar (#63, #145): el continente dentro del recuadro de la imagen de fondo del panel.

Fuente: la línea de costa de OpenStreetMap (`natural=coastline`, © colaboradores de OpenStreetMap, ODbL), bajada de
la API de Overpass. Es la misma costa de los dos mapas de fondo del panel (OpenFreeMap), así que el recorte de la pluma
y la costa dibujada caen sobre la costa de la imagen. Antes se usaba GSHHG (Wessel y Smith), que en esta costa se
aparta 0,5–1,5 km de la de OSM y dejaba la pluma corrida respecto del mapa (#145). OpenDrift sigue usando GSHHG para
la deriva; la diferencia es menor que la celda de 2 km.

Se guarda simplificada (~150 m) en data/mar/costa.json; el panel la usa para recortar la pluma y dibujar la costa.

    micromamba run -n mapocho_mar python scripts/mar/costa.py           # baja la costa de Overpass
    micromamba run -n mapocho_mar python scripts/mar/costa.py --local   # usa data/mar/cache/costa_osm.json
"""
import datetime as dt
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from shapely.geometry import LineString, Point, box
from shapely.ops import linemerge, polygonize, unary_union

RAIZ = Path(__file__).resolve().parents[2]
RECUADRO = (-74.53125, -36.59789, -68.90625, -28.30438)   # lon0, lat0, lon1, lat1 de assets/litoral.webp
TOLERANCIA = 0.0015                                         # grados
OVERPASS = "https://overpass-api.de/api/interpreter"
AGENTE = "riosim (investigacion)"
CACHE = RAIZ / "data/mar/cache/costa_osm.json"             # fuera de git (data/mar/cache/)
TIERRA = (-70.65, -33.45)                                   # Santiago: un punto del continente


def bajar():
    lon0, lat0, lon1, lat1 = RECUADRO
    q = f'[out:json][timeout:180];way["natural"="coastline"]({lat0},{lon0},{lat1},{lon1});out geom;'
    req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": AGENTE})
    with urllib.request.urlopen(req, timeout=300) as r:
        texto = r.read()
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_bytes(texto)
    return json.loads(texto)


def main():
    d = json.loads(CACHE.read_text()) if "--local" in sys.argv else bajar()
    lineas = [LineString([(g["lon"], g["lat"]) for g in w["geometry"]]) for w in d["elements"] if len(w.get("geometry", [])) > 1]
    caja = box(*RECUADRO)
    costa = linemerge(unary_union(lineas)).intersection(caja)
    # la costa y el borde del recuadro parten el recuadro en trozos; el continente es el que contiene a Santiago
    trozos = list(polygonize(unary_union([costa, caja.exterior])))
    tierra = next(p for p in trozos if p.contains(Point(TIERRA)))
    anillo = tierra.simplify(TOLERANCIA, preserve_topology=True).exterior
    pts = [[round(x, 5), round(y, 5)] for x, y in anillo.coords]
    sal = RAIZ / "data/mar/costa.json"
    sal.write_text(json.dumps(dict(fuente="OpenStreetMap natural=coastline (© colaboradores de OpenStreetMap, ODbL), "
                                          "vía Overpass, simplificada a ~150 m",
                                   consultado=dt.date.today().isoformat(), vias=len(lineas),
                                   recuadro=RECUADRO, puntos=pts), separators=(",", ":")) + "\n")
    print(f"costa: {len(lineas)} vías OSM, {len(pts)} puntos → {sal.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
