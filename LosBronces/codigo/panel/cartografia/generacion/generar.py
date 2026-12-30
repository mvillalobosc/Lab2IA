"""Recorta 40 teselas vectoriales y transforma su geometría a píxeles de la vista."""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
from time import sleep
from urllib.request import Request, urlopen

import mapbox_vector_tile
from shapely.geometry import box, shape, mapping
from shapely import make_valid

BASE = Path(__file__).resolve().parent
VERSION = "20261227_080001_pt"
SOURCE = "https://tiles.openfreemap.org/planet"
TILE_SIZE = 512
COLS, ROWS = range(306, 314), range(611, 616)


def download(url):
    for trial in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "Cartografia-Mapocho/1.0"}), timeout=60) as r:
                data = r.read()
                return gzip.decompress(data) if data[:2] == b"\x1f\x8b" else data
        except OSError:
            if trial == 2:
                raise
            sleep(2 ** trial)


def layer_name(key, cls):
    if key == "water":
        return "ocean" if cls == "ocean" else "water"
    if key == "waterway" and cls == "river":
        return "river"
    if key == "landuse" and cls in ("residential", "commercial", "retail", "industrial"):
        return "urban"
    if key == "landcover":
        return {"ice": "glacier", "wetland": "wetland", "wood": "forest",
                "farmland": "land", "grass": "land", "rock": "land", "sand": "land"}.get(cls)
    if key == "transportation":
        if cls == "rail":
            return "rail"
        if cls in ("motorway", "trunk", "primary", "secondary"):
            return "road"


def decompose(geom, kind):
    if geom.is_empty:
        return
    if geom.geom_type == kind:
        yield geom
    elif hasattr(geom, "geoms"):
        for part in geom.geoms:
            yield from decompose(part, kind)


def convert(points, dx, dy, ratio):
    if isinstance(points[0], (float, int)):
        return [round(dx + points[0]*ratio, 3), round(dy + points[1]*ratio, 3)]
    return [convert(p, dx, dy, ratio) for p in points]


def extract(raw, x, y):
    layers = mapbox_vector_tile.decode(raw, default_options={"y_coord_down": True})
    dx, dy = (x - COLS.start) * TILE_SIZE, (y - ROWS.start) * TILE_SIZE
    for key, layer in layers.items():
        extent = layer["extent"]
        clip = box(0, 0, extent, extent)
        for f in layer["features"]:
            cls = f["properties"].get("class")
            name = layer_name(key, cls)
            if not name:
                continue
            kind = "LineString" if name in ("road", "rail", "river") else "Polygon"
            g = shape(f["geometry"])
            if not g.is_valid:
                g = make_valid(g)
            for piece in decompose(g.intersection(clip), kind):
                coords = convert(mapping(piece)["coordinates"], dx, dy, TILE_SIZE / extent)
                yield {"type": "Feature", "properties": {"layer": name, "class": cls},
                       "geometry": {"type": kind, "coordinates": coords}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=BASE / "teselas")
    parser.add_argument("--salida", type=Path, default=BASE.parent / "cuenca_px.json")
    parser.add_argument("--version", default=VERSION)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    hashes = json.loads((BASE / "sha256.json").read_text())
    features = []
    for x in COLS:
        for y in ROWS:
            filename = f"{x}-{y}.pbf"
            path = args.cache / filename
            if not path.is_file():
                data = download(f"{SOURCE}/{args.version}/10/{x}/{y}.pbf")
                path.write_bytes(data)
            raw = path.read_bytes()
            if args.version == VERSION and hashlib.sha256(raw).hexdigest() != hashes[filename]:
                raise ValueError(f"El contenido de {filename} difiere de la edición original.")
            features.extend(extract(raw, x, y))
    result = {"type": "FeatureCollection", "features": features}
    args.salida.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(len(features), "geometrías", Counter(f["properties"]["layer"] for f in features))


if __name__ == "__main__":
    main()
