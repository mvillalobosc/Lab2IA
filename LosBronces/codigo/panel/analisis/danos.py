"""Cifras de la sección «¿Qué daños no evalúa esta página?» (#1): cada uso del agua contra su límite.

Compara las muestras de laboratorio que la empresa entregó a la SMA (data/sma/mediciones.csv, desde enero de 2026)
antes y desde el 25-11 con los límites de riego (NCh 1333), agua potable y bebida animal (NCh 409/1, a la que remite
la NCh 1333 para animales), vida acuática (CCME) y la CL50 de cobre en larvas de Rhinella arenarum (Aronzon et al.
2011). La serie histórica de la DGA (data/dga_mapocho_alto.csv) muestra cuánto superaba el cobre el límite de riego
antes de 2026, y el Informe Técnico de Fiscalización N° 61 de la DGA (data/dga_fiscalizacion/) da el manganeso del
02-06-2025. Nada se escribe a mano: el texto lee estas filas con marcas {{id}}.

Uso: filas(raiz) desde cifras_texto.py; cada fila es (id, valor, origen, unidad).
"""
from __future__ import annotations

import csv
import json
import statistics as st
from pathlib import Path

INICIO = "2026-11-25"                       # primer derrame; antes de esta fecha, «antes»
PUNTOS = {"jm": "RM-LA", "ayl": "SF-AYL", "pms": "SF-PMS", "vto": "SF-VTO", "yl": "YL-ASF"}
# (clave, parámetro, límite, sentido): «>» supera el máximo; «<» queda bajo el mínimo (pH)
LIMITES = {
    "riego": [("mn", .20, ">"), ("cu", .20, ">"), ("so4", 250., ">"), ("ph", 5.5, "<"),     # NCh 1333, Tabla 1
              ("zn", 2.0, ">"), ("ni", .20, ">"), ("mo", .010, ">"), ("cd", .010, ">"), ("as", .10, ">")],
    "potable": [("as", .01, ">"), ("cu", 2.0, ">"), ("so4", 500., ">"),                      # NCh 409/1, Tablas 1, 2 y 7
                ("cd", .01, ">"), ("pb", .05, ">")],
    "ccme": [("mn", 7.98, ">"), ("cu", .0028, ">")],        # CCME: Mn exposición corta (dureza 123), Cu largo plazo
    "cl50": [("cu", .104, ">")],                            # Aronzon et al. 2011: 168 h, larvas desde S.28
}
DGA = {"sf": "RIO SAN FRANCISCO ANTES ESTERO YERBA LOCA", "yl": "ESTERO YERBA LOCA ANTES JUNTA SAN FRANCISCO",
       "la": "RIO MAPOCHO EN LOS ALMENDROS", "mol": "RIO MOLINA ANTES JUNTA SAN FRANCISCO"}
PERIODOS = {"7489": (1974, 1989), "2025": (2020, 2025)}


def _sma(raiz: Path) -> list[dict]:
    """Resultados de laboratorio. `bajo_ld`: el laboratorio informó «< v», bajo su límite de detección v."""
    with open(raiz / "data/sma/mediciones.csv", encoding="utf-8") as f:
        return [dict(punto=r["punto"], fecha=r["fecha"], par=r["parametro"], v=float(r["valor"]), bajo_ld=r["indicador"] == "<")
                for r in csv.DictReader(f) if r["grupo"] == "laboratorio" and r["indicador"] in ("=", "", "<") and r["valor"]]


def _supera(v: float, lim: float, sentido: str) -> bool:
    return v > lim if sentido == ">" else v < lim


def _evaluables(serie: list[dict], lim: float, sentido: str) -> list[float]:
    """Valores que se pueden comparar con el límite. Un «< LD» cumple un máximo si LD ≤ límite (se cuenta como LD,
    que no lo supera); si LD > límite no se sabe y queda fuera. Para un mínimo (pH) no hay «<»."""
    return [x["v"] for x in serie if not x["bajo_ld"] or (sentido == ">" and x["v"] <= lim)]


def filas(raiz: Path) -> list[tuple]:
    out = []

    def fila(id_, valor, origen, unidad=""):
        out.append((id_, valor, origen, unidad))

    M = _sma(raiz)
    for uso, lims in LIMITES.items():
        for par, lim, sentido in lims:
            for k, pt in PUNTOS.items():
                serie = [x for x in M if x["punto"] == pt and x["par"] == par]
                if not serie:
                    continue
                antes = [x for x in serie if x["fecha"] < INICIO]
                desde_ = [x for x in serie if x["fecha"] >= INICIO]
                for per, sel in (("a", _evaluables(antes, lim, sentido)), ("d", _evaluables(desde_, lim, sentido))):
                    cuando = "antes del 25-11" if per == "a" else "desde el 25-11"
                    fila(f"dn_{uso}_{par}_{k}_{per}", sum(_supera(v, lim, sentido) for v in sel),
                         f"muestras de {par} en {pt} {cuando} que no cumplen el límite {uso} ({sentido} {lim})", "muestras")
                    fila(f"dn_{uso}_{par}_{k}_{per}n", len(sel), f"muestras de {par} en {pt} {cuando}", "muestras")
                desde = [x["v"] for x in desde_ if not x["bajo_ld"]]
                if sentido == ">" and desde:
                    fila(f"dn_{uso}_{par}_{k}_veces", max(desde) / lim, f"máximo de {par} en {pt} desde el 25-11 sobre el límite {uso}", "veces")
    ph = [x["v"] for x in M if x["punto"] == "SF-AYL" and x["par"] == "ph" and x["fecha"] >= INICIO and not x["bajo_ld"]]
    fila("dn_ph_ayl_min", min(ph), "pH mínimo en San Francisco antes de Yerba Loca desde el 25-11", "")
    # Cobre contra la referencia canadiense en todos los puntos con muestras
    cu = _evaluables([x for x in M if x["par"] == "cu" and x["punto"] in PUNTOS.values()], .0028, ">")
    fila("dn_ccme_cu_todas", sum(v > .0028 for v in cu), "muestras de Cu de los cinco puntos sobre 0,0028 mg/L (CCME)", "muestras")
    fila("dn_ccme_cu_todasn", len(cu), "muestras de Cu de los cinco puntos", "muestras")

    # Serie histórica de la DGA: cobre total contra el límite de riego, por período
    with open(raiz / "data/dga_mapocho_alto.csv", encoding="utf-8") as f:
        dga = [r for r in csv.DictReader(f) if r["PARAMETRO"] == "Cobre total"]
    for k, est in DGA.items():
        for p, (a, b) in PERIODOS.items():
            v = [float(r["VALOR"]) for r in dga if r["ESTACIÓN"] == est and a <= int(r["FECHA MEDICION"].strip()[-4:]) <= b
                 and r["VALOR"] and float(r["VALOR"]) > 0]
            if not v:
                continue
            fila(f"dga_cu_{k}_{p}_n", len(v), f"muestras de cobre total DGA en {est}, {a}–{b}", "muestras")
            fila(f"dga_cu_{k}_{p}_pct", 100 * sum(x > .20 for x in v) / len(v), f"de ellas, % sobre 0,20 mg/L (NCh 1333), {a}–{b}", "%")
            fila(f"dga_cu_{k}_{p}_med", st.median(v), f"mediana del cobre total DGA en {est}, {a}–{b}", "mg/L")

    inf = json.loads((raiz / "data/dga_fiscalizacion/IF61_2025.json").read_text(encoding="utf-8"))
    mn = inf["tabla5_mn_mg_L"]["San Francisco"]
    fila("if61_mn_sf", mn, "Mn total en el San Francisco el 02-06-2025 (DGA, Informe de Fiscalización N° 61, Tabla 5)", "mg/L")
    fila("if61_mn_sf_veces", mn / .20, "lo mismo, sobre el límite de riego", "veces")
    so4 = next(d for d in inf["diferencias_con_base_nacional"] if d["punto"].startswith("San Francisco") and d["parametro"].startswith("sulfato"))
    fila("if61_so4_inf", so4["informe"], "sulfato del 02-06-2025 en el San Francisco según el informe", "mg/L")
    fila("if61_so4_base", so4["base_nacional"], "lo mismo según la base nacional de la DGA", "mg/L")
    return out
