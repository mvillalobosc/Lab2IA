"""El historial usa las publicaciones finales y se puede compilar sin red ni repositorio Git."""
import json
from pathlib import Path
import re

from panel.analisis.cifras_texto import historial_publicado


def test_historial_ordenado_y_con_intervalos():
    versiones = historial_publicado()
    publicadas = [x for x in versiones if x["commit"]]
    assert {"E4", "E6", "E7"} <= {x["serie"] for x in publicadas}
    assert all(re.fullmatch("[a-f0-9]{40}", r["commit"]) for r in publicadas)
    assert [x["fecha"] for x in publicadas] == sorted(set(x["fecha"] for x in publicadas))
    for i, version in enumerate(versiones):
        for k in ("mn_desc", "mn_mar", "cu_mar"):
            v = version[k]
            assert 0 <= v["lo"] <= v["valor"] <= v["hi"]
            assert v["unidad"] == "t"
            assert v["cambio"] == (v["valor"] - versiones[i - 1][k]["valor"] if i else None)


def test_historial_usa_calibracion_final():
    ultima = historial_publicado()[-1]
    datos = Path(__file__).resolve().parents[1] / "data/calibracion.json"
    mar = json.loads(datos.read_text(encoding="utf-8"))["mar"]
    for k, especie, campo in (("mn_desc", "mn", "kg_descargado"), ("mn_mar", "mn", "kg_mar"), ("cu_mar", "cu", "kg_mar")):
        for etiqueta, p in (("valor", "p50"), ("lo", "p05"), ("hi", "p95")):
            assert ultima[k][etiqueta] == mar[especie][campo][p] / 1000
