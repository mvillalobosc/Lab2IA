"""Corte del 27 de diciembre: lectura de la SISS posterior a la ventana, visor de la DGA y reportes del Observatorio."""
import csv
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
lee = lambda f: (RAIZ / f).read_text(encoding="utf-8")
filas = lambda f: list(csv.DictReader(open(RAIZ / f, encoding="utf-8")))


def test_la_lectura_del_27_se_dice_igual_en_todas_partes():
    e = json.loads(lee("data/estado_oficial.json"))
    v = e["vigente"]
    assert (v["fecha"], v["hora"], v["mn_mg_L"]) == ("2026-12-27", "07:00", 0.47) and v["mn_mg_L"] < v["linea_captacion_mg_L"]
    assert e["dato_26"]["fecha"] == "2026-12-26" and v["url_medio"].startswith("https://")
    valor = f"{v['mn_mg_L']:.3f}".replace(".", ",") + " mg/L"
    linea = next(x for x in lee("panel/fuentes/cronologia.js").splitlines() if x.strip().startswith("['12-27'"))
    assert valor in linea and f"{v['perez_caldera_pct']} %" in linea and "39 %" in linea and "95,5 %" in linea
    t = [r for r in filas("data/mediciones_terceros.csv") if r["fecha"] == v["fecha"]]
    assert [(r["hora"], float(r["valor"])) for r in t] == [(v["hora"], v["mn_mg_L"])]
    o = [r for r in json.loads(lee("panel/analisis/data/observaciones24.json")) if r["fecha"] == v["fecha"] and r["tipo"] == "puntual"]
    assert [(r["hora"], r["MnP"]) for r in o] == [(v["hora"], v["mn_mg_L"])]


def test_la_ventana_llega_al_28_y_el_panel_compara_la_lectura_con_el_modelo():
    import datetime as dt
    ev = json.loads(lee("data/evento.json"))
    assert dt.datetime.fromisoformat(ev["t0"]) + dt.timedelta(hours=ev["horas"]) == dt.datetime(2026, 12, 28, 23)
    assert "el modelo estima ${mod} mg/L" in lee("panel/fuentes/pozos.js") and "[O.vigente,O.ultima,O]" in lee("panel/fuentes/mapa.js")
    assert "posterior al fin de la simulación" not in lee("panel/fuentes/pozos.js") + lee("panel/fuentes/mapa.js")
    # Caudales medidos hasta el 30-12 a las 11:44 (recopilación de Minería Transparente); desde ahí el modelo proyecta.
    serie = list(csv.DictReader(open(RAIZ / "data/dga_linea/los_almendros.csv", encoding="utf-8")))
    meta = json.loads(lee("data/dga_linea/los_almendros.meta.json"))
    assert serie[-1]["fecha_hora"] == "2026-12-30T11:44" and meta["agregado"]["lecturas"] == 56
    assert meta["agregado_29"]["lecturas"] == 44
    assert meta["agregado_27"]["lecturas"] == 44 and meta["agregado_26"]["lecturas"] == 124
    empalme = next(r for r in serie if r["fecha_hora"] == "2026-12-26T10:44")
    nuevo = next(r for r in csv.DictReader(open(RAIZ / "data/dga_linea/los_almendros_mt_26a27dic.csv", encoding="utf-8")) if r["fecha_hora"] == "2026-12-26T10:44")
    assert float(empalme["q_m3s"]) == float(nuevo["q_m3s"]) and float(empalme["ph"]) == float(nuevo["ph"])
    # el empalme del 27 al 28: la lectura de las 08:44 del 27 es la misma en las dos recopilaciones
    empalme = next(r for r in serie if r["fecha_hora"] == "2026-12-27T08:44")
    nuevo = next(r for r in csv.DictReader(open(RAIZ / "data/dga_linea/los_almendros_mt_27a28dic.csv", encoding="utf-8")) if r["fecha_hora"] == "2026-12-27T08:44")
    assert float(empalme["q_m3s"]) == float(nuevo["q_m3s"]) and float(empalme["ph"]) == float(nuevo["ph"])
    # el empalme del 29 al 30: la lectura de las 07:44 del 29 es la misma en las dos recopilaciones
    empalme = next(r for r in serie if r["fecha_hora"] == "2026-12-29T07:44")
    nuevo = next(r for r in csv.DictReader(open(RAIZ / "data/dga_linea/los_almendros_mt_29a30dic.csv", encoding="utf-8")) if r["fecha_hora"] == "2026-12-29T07:44")
    assert float(empalme["q_m3s"]) == float(nuevo["q_m3s"]) and float(empalme["ph"]) == float(nuevo["ph"])


def test_los_reportes_anteriores_al_derrame_no_entran_a_impacto():
    """El Observatorio publicó cuatro folios con fecha anterior al 25-11 (R-M4BEV, R-J4F3P, R-4ZWG6 y R-32VTY): quedan fuera."""
    fuera = ("R-M4BEV", "R-J4F3P", "R-4ZWG6", "R-32VTY")
    assert not any(f in r["quien_informa"] for r in filas("data/evidencia_ambiental.csv") for f in fuera)
    assert not any(r.get("id") in fuera for r in json.loads(lee("panel/analisis/data/observaciones24.json")))
