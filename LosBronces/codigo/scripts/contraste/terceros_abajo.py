"""El modelo publicado frente a mediciones de otras instituciones aguas abajo de Los Almendros.

Lee las bandas de data/calibracion.json (la corrida vigente), sin volver a simular. Dos comparaciones:

1. Bocatoma del canal Las Mercedes (km 91), muestras con hora del 19 al 23-12 (ANAM por encargo de la SEREMI de
   Agricultura RM, Minutas Técnicas N°12 a 14 de ACHIPIA). Ninguna entró en la calibración, pero sí en el ajuste del
   Mapocho bajo Los Almendros (scripts/ajuste_abajo.py): aquí se cuenta cuántas quedan dentro del rango que muestra
   la página, que suma la dispersión del conjunto y el error del modelo.
2. Maipo bajo, tres puntos de río entre Cuncumén y Santo Domingo, 20-12 (informe preliminar del Centro de Acción
   Climática de la PUCV, laboratorios de la PUCV y la UPLA). No entraron ni en la calibración ni en el ajuste: son la
   prueba independiente del tramo final. El informe no da la hora ni las coordenadas, así que se comparan con el
   modelo en Cabimbao, el nodo más cercano, entre las 08:00 y las 18:00 de ese día.

Con el caudal que midió la DGA en Cabimbao ese día se estima también cuánto cobre sobre el nivel previo habría pasado.

3. Laboratorio Ambiental de la DGA desde el 18-12, con hora, en los puntos del río que muestra la página (junta con el
   estero Colina, Cabimbao y desembocadura del Maipo; data/dga_laboratorio/). Tampoco entraron en la calibración.
   `resumen` junta 1 a 3 por tramo y especie: cuántas mediciones, la media geométrica de modelo/medido y cuántas
   quedan dentro del rango de la página. La página lo usa para advertir dónde el modelo no calza (#144).

    uv run python scripts/contraste/terceros_abajo.py [--guardar] [--antes otra_calibracion.json]
"""
import csv
import json
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "scripts")); sys.path.insert(0, str(RAIZ))
import build                                          # noqa: E402
from riosim import incertidumbre as I                 # noqa: E402
from riosim.evento import Evento, horas               # noqa: E402
from riosim.observaciones import HORAS_MUESTREO       # noqa: E402

LUGAR, FECHA_MAIPO = "Canal Las Mercedes, bocatoma (BC7)", "2026-12-20"
DGA_PUNTO = (("JUNTA ESTERO COLINA", "COL"), ("CABIMBAO", "CAB"), ("DESEMBOCADURA RIO MAIPO", "MAR"))
TRAMO = {"COL": "mapocho_bajo", "MERC": "mapocho_bajo", "CAB": "maipo", "MAR": "maipo"}


def _num(x):
    """Valor del CSV del laboratorio DGA; None si viene bajo el límite (<) o marcado (*)."""
    x = (x or "").strip()
    if not x or x.startswith("<") or "*" in x:
        return None
    return float(x.replace(".", "").replace(",", ".")) if x.count(",") == 1 else float(x)


def leer(nombre):
    return list(csv.DictReader(open(RAIZ / nombre, encoding="utf-8")))


def banda(cal, punto, esp):
    """Serie horaria del punto: percentiles del conjunto y rango que muestra la página (con la σ del modelo)."""
    b = cal["bandas"][punto][esp]
    s = I.sigma_en(I.sigmas(cal)[esp], punto if punto in I.CAUCE else "COL")   # Las Mercedes está bajo Colina
    lo, hi = I.ensanchar_sigma(b, s)
    return dict(p05=np.array(b["p05"]), p50=np.array(b["p50"]), p95=np.array(b["p95"]), fondo=np.array(b["fondo"]),
                lo=np.array(lo), hi=np.array(hi), sigma=s)


def comparar(ev, cal):
    th = np.array(cal["t_h"], float)
    merc = []
    for r in leer("data/achipia/canales_21_23dic.csv"):
        if r["lugar"] == LUGAR and r["parametro"] in ("mn", "cu", "so4") and r["fraccion"] != "disuelto" and r["hora"] \
                and r["valor"] and r["confiabilidad"] == "alta":
            b, h, v = banda(cal, "MERC", r["parametro"]), horas(ev.t0, r["fecha"], r["hora"]), float(r["valor"])
            x = {k: float(np.interp(h, th, b[k])) for k in ("p05", "p50", "p95", "lo", "hi")}
            merc.append(dict(especie=r["parametro"], fecha=r["fecha"], hora=r["hora"], medido=v, **x,
                             dentro_conjunto=bool(x["p05"] <= v <= x["p95"]), dentro_pagina=bool(x["lo"] <= v <= x["hi"])))
    merc.sort(key=lambda r: (r["especie"], r["fecha"], r["hora"]))
    sel = (th >= horas(ev.t0, FECHA_MAIPO, HORAS_MUESTREO[0])) & (th <= horas(ev.t0, FECHA_MAIPO, HORAS_MUESTREO[1]))
    q = [float(r["q_m3s"]) for r in leer("data/dga_linea/maipo_cabimbao.csv") if r["fecha_hora"].startswith(FECHA_MAIPO) and r["q_m3s"]]
    maipo = {}
    for esp in ("mn", "cu"):
        m = [float(r["valor"]) for r in leer("data/mediciones_terceros.csv")
             if r["fecha"] == FECHA_MAIPO and r["matriz"] == "rio" and "Maipo" in r["lugar"] and r["parametro"] == esp and r["valor"]
             and r["institucion"] in ("LSA-PUCV", "CEAM-UPLA")]
        b = banda(cal, "CAB", esp)
        fondo = float(np.median(b["fondo"][sel]))
        geo = float(np.exp(np.mean(np.log(m))))
        t_dia = lambda c: float((c - fondo) * np.median(q) * 86.4 / 1000)
        maipo[esp] = dict(medidos=sorted(m), n=len(m), media_geometrica=geo, modelo=[float(b["p50"][sel].min()), float(b["p50"][sel].max())],
                          p05=float(b["p05"][sel].min()), p95=float(b["p95"][sel].max()), lo=float(b["lo"][sel].min()), hi=float(b["hi"][sel].max()),
                          dentro_pagina=int(sum(b["lo"][sel].min() <= x <= b["hi"][sel].max() for x in m)), fondo=fondo,
                          exceso_medido_t_dia=[t_dia(min(m)), t_dia(geo), t_dia(max(m))],
                          al_mar_t=cal["mar"][esp]["kg_mar"]["p50"] / 1000)
    dga = []
    for r in leer("data/dga_laboratorio/muestras.csv"):
        u = r["lugar"].upper().replace("Á", "A").replace("Í", "I").replace("Ó", "O")
        pid = next((q for k, q in DGA_PUNTO if k in u), None)
        if r["ambito"] != "rio" or pid is None or r["fecha"] < "2026-12-18" or not r["hora"]:
            continue
        for esp in ("mn", "cu"):
            v = _num(r[esp])
            if v is None:
                continue
            b, h = banda(cal, pid, esp), horas(ev.t0, r["fecha"], r["hora"])
            x = {k: float(np.interp(h, th, b[k])) for k in ("p05", "p50", "p95", "lo", "hi")}
            dga.append(dict(especie=esp, punto=pid, fecha=r["fecha"], hora=r["hora"], medido=v, informe=r["informe"], **x,
                            dentro_pagina=bool(x["lo"] <= v <= x["hi"])))
    dga.sort(key=lambda r: (r["especie"], r["fecha"], r["hora"]))
    # Por tramo y especie: Las Mercedes y DGA con su hora; las del Maipo del 20-12 (PUCV y UPLA) contra la mediana
    # del modelo en Cabimbao de 08:00 a 18:00, con el rango de la página en ese período.
    filas = [dict(tramo=TRAMO["MERC"], especie=r["especie"], medido=r["medido"], p50=r["p50"], dentro=r["dentro_pagina"])
             for r in merc if r["especie"] in ("mn", "cu")]
    filas += [dict(tramo=TRAMO[r["punto"]], especie=r["especie"], medido=r["medido"], p50=r["p50"], dentro=r["dentro_pagina"]) for r in dga]
    for esp, m in maipo.items():
        b = banda(cal, "CAB", esp)
        filas += [dict(tramo="maipo", especie=esp, medido=v, p50=float(np.median(b["p50"][sel])), dentro=bool(m["lo"] <= v <= m["hi"]))
                  for v in m["medidos"]]
    resumen = {}
    for f in filas:
        resumen.setdefault(f["tramo"], {}).setdefault(f["especie"], []).append(f)
    resumen = {tr: {e: dict(n=len(v), dentro=sum(f["dentro"] for f in v),
                            modelo_sobre_medido=float(np.exp(np.mean([np.log(f["p50"] / f["medido"]) for f in v]))))
                    for e, v in d.items()} for tr, d in resumen.items()}
    return dict(merc=merc, maipo=maipo, dga=dga, resumen=resumen, caudal_cabimbao=dict(mediana_m3s=float(np.median(q)), n=len(q)),
                dentro={e: dict(n=sum(r["especie"] == e for r in merc), conjunto=sum(r["dentro_conjunto"] for r in merc if r["especie"] == e),
                                pagina=sum(r["dentro_pagina"] for r in merc if r["especie"] == e)) for e in ("mn", "cu", "so4")})


def mostrar(nombre, c):
    print(f"\n== {nombre} ==")
    for r in c["merc"]:
        print(f"  {r['especie']:4}{r['fecha'][5:]} {r['hora']}  medido {r['medido']:8.3f}  modelo {r['p50']:8.3f}  conjunto {r['p05']:.3f}–{r['p95']:.3f} "
              f"{'sí' if r['dentro_conjunto'] else 'no'}  página {r['lo']:.3g}–{r['hi']:.3g} {'sí' if r['dentro_pagina'] else 'no'}")
    print("  Las Mercedes, dentro del rango:", {e: f"{d['conjunto']} (conjunto), {d['pagina']} (página) de {d['n']}" for e, d in c["dentro"].items()})
    for e, m in c["maipo"].items():
        print(f"  Maipo bajo {e}: medido {m['medidos'][0]}–{m['medidos'][-1]} (media geométrica {m['media_geometrica']:.2f}); modelo en Cabimbao "
              f"{m['modelo'][0]:.3f}–{m['modelo'][1]:.3f}, conjunto {m['p05']:.3f}–{m['p95']:.3f}, página {m['lo']:.3g}–{m['hi']:.3g}: {m['dentro_pagina']} de {m['n']} dentro; "
              f"exceso medido ese día {m['exceso_medido_t_dia'][1]:.1f} t ({m['exceso_medido_t_dia'][0]:.1f} a {m['exceso_medido_t_dia'][2]:.1f}); al mar en todo el evento {m['al_mar_t']:.1f} t")
    for r in c.get("dga", []):
        print(f"  DGA {r['punto']:4}{r['especie']:3} {r['fecha'][5:]} {r['hora']}  medido {r['medido']:8.3f}  modelo {r['p50']:8.3f}  "
              f"página {r['lo']:.3g}–{r['hi']:.3g} {'sí' if r['dentro_pagina'] else 'no'}")
    for tr, d in c.get("resumen", {}).items():
        for e, x in d.items():
            print(f"  {tr:13}{e:3} n={x['n']:2}  modelo/medido ×{x['modelo_sobre_medido']:.2f}  dentro {x['dentro']}/{x['n']}")


if __name__ == "__main__":
    ev = Evento(RAIZ)
    out = dict(huella=build.huella_calibracion(), vigente=comparar(ev, json.loads((RAIZ / "data/calibracion.json").read_text())),
               fuentes=dict(merc="ACHIPIA, Minutas Técnicas N°12, 13 y 14 (22 y 23-12-2026)",
                            dga="DGA, Laboratorio Ambiental, informes de resultados (data/dga_laboratorio/)",
                            maipo="Centro de Acción Climática PUCV, informe preliminar del 24-12-2026 (laboratorios PUCV y UPLA)",
                            maipo_url="https://www.biobiochile.cl/static/documentos/2026/12/rio-maipo.pdf"))
    mostrar("corrida vigente", out["vigente"])
    destino = RAIZ / "data/contraste_terceros_abajo.json"
    if "--antes" in sys.argv:
        out["sin_ajuste"] = comparar(ev, json.loads(Path(sys.argv[sys.argv.index("--antes") + 1]).read_text()))
        mostrar("sin el ajuste del Mapocho bajo Los Almendros", out["sin_ajuste"])
    elif destino.exists():
        out["sin_ajuste"] = json.loads(destino.read_text()).get("sin_ajuste")
    if "--guardar" in sys.argv:
        destino.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"\nGuardado en {destino.relative_to(RAIZ)}")
