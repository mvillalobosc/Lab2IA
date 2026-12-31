"""Integra las observaciones de SNIFA en las tablas públicas, sin recalibrar E9."""
from __future__ import annotations

import csv
import datetime as dt
import json
from collections import defaultdict
from io import TextIOWrapper
from pathlib import Path
from statistics import median
from zipfile import ZipFile

from . import danos
from .cifras_texto import INICIO, RIO
from .mediciones_nuevas import _texto


def _r4(x):
    """Misma precisión que codigo/analisis.py."""
    return float(f"{x:.4g}")


def _lecturas(datos, nuevas, urls):
    serie = datos["mediciones"]
    lugares = {r["punto"]: r["lugar"] for r in serie}
    claves = {(r["punto"], r["t"], r["param"]) for r in serie}
    for r in serie:
        r["url"] = urls[str(r["documento"])]
    for r in nuevas:
        punto, par = r["punto"], r["parametro"]
        if punto not in lugares or r["conflicto"] != "0" or r["indicador"] != "=" or not r["valor"]:
            continue
        if r["grupo"] != ("terreno" if par in ("ce", "ph") else "laboratorio"):
            continue
        t = r["fecha"] + "T" + r["hora"]
        clave = (punto, t, par)
        if clave in claves:
            continue
        serie.append(dict(punto=punto, lugar=lugares[punto], t=t, param=par, valor=float(r["valor"]),
                          documento=r["documento"], url=r["url"]))
        claves.add(clave)
    orden = {p: i for i, p in enumerate(lugares)}
    serie.sort(key=lambda r: (orden[r["punto"]], r["param"], r["t"]))


def _indicadores(datos, laboratorio):
    # La tabla descriptiva del laboratorio mantiene el criterio de codigo/analisis.py
    # para los resultados < LD. Las excedencias solo usan la serie cuantificada.
    for r in datos["parametros_sma"]:
        grupo = laboratorio[r["punto"], r["param"]]
        previas = [x["v"] for x in grupo if x["fecha"] < INICIO]
        evento = [x["v"] for x in grupo if x["fecha"] >= INICIO]
        base = median(previas)
        r.update(n_evento=len(evento), mediana_evento=_r4(median(evento)), maximo_evento=_r4(max(evento)),
                 veces_mediana=_r4(median(evento) / base), veces_max=_r4(max(evento) / base))
    valores = defaultdict(list)
    for r in datos["mediciones"]:
        if r["t"] >= INICIO:
            valores[r["punto"], r["param"]].append(r["valor"])
    for r in datos["excedencias"]:
        v = valores[r["punto"], r["param"]]
        if isinstance(r["limite"], str):
            inferior, superior = map(float, r["limite"].split("–"))
            fuera = sum(not inferior <= x <= superior for x in v)
        else:
            fuera = sum(x > r["limite"] for x in v)
            r["veces_sobre"] = _r4(max(v) / r["limite"])
        r.update(n=len(v), n_fuera=fuera, pct_fuera=_r4(100 * fuera / len(v)), maximo=_r4(max(v)), minimo=_r4(min(v)))


def _enrique(datos, filas, urls):
    nombre = "Aguas arriba planta San Enrique"
    detalle, resumen = [], {}
    for r in filas:
        if r["punto"] != nombre:
            continue
        doc, par = r["documento"], r["parametro"]
        marca = r["indicador"] if r["indicador"] in ("<", ">") else ""
        valor = (marca + " " if marca else "") + _texto(float(r["valor"]))
        detalle.append(dict(fecha=r["fecha"], hora=r["hora"], lugar=nombre, grupo=r["grupo"],
                            parametro=r["nombre"], resultado=valor, unidad=r["unidad"],
                            informe=r["informe"], documento=doc, url=urls[doc]))
        # El detalle conserva ambos pH. La ficha usa el de terreno.
        if par not in ("cu", "mn", "mn_dis", "ph") or (par == "ph" and r["grupo"] != "terreno"):
            continue
        t = r["fecha"] + "T" + r["hora"]
        resumen.setdefault((t, doc), dict(ambito="enrique", lugar=nombre, t=t, informe="SNIFA " + doc,
                                          url=urls[doc]))[par] = valor
    datos["san_enrique"] = detalle
    datos["muestras_enrique"] = [resumen[k] for k in sorted(resumen)]


def _resumen(datos, laboratorio):
    # Los umbrales del modelo, la fecha de sus últimas muestras (ult_muestra_*)
    # y las métricas de calibración permanecen en su versión publicada.
    cifras = {r["id"]: r for r in datos["resumen"]}
    ultima = max(x["t"] for x in datos["mediciones"] if x["punto"] in RIO)[:10]
    fecha = dt.date.fromisoformat(ultima)
    jm = [x for x in datos["mediciones"] if x["punto"] == "RM-LA" and x["param"] == "mn" and x["t"] >= INICIO]
    valores = dict(sma_ult_dia=str(fecha.day), jm_ev_n=len(jm), jm_ev_sobre_riego=sum(x["valor"] > .20 for x in jm))
    valores["dias_evento"] = (fecha - dt.date.fromisoformat(INICIO)).days
    cifras["dias_evento"]["origen"] = f"del 25-11 a la última muestra ({fecha:%d-%m-%Y})"
    for i, dia in enumerate(sorted({x["t"][:10] for x in jm})[-3:], 1):
        valores[f"jm_ult{i}_dia"] = dia[8:] + "/" + dia[5:7]
        valores[f"jm_ult{i}_mn"] = max(x["valor"] for x in jm if x["t"][:10] == dia)
    valores["jm_ult_veces"] = valores["jm_ult3_mn"] / cifras["jm_prev_med"]["valor"]

    # Las referencias sanitarias y de riego aplican la regla de danos.py a cada
    # informe de laboratorio, conservando los límites de cuantificación.
    for uso, limites in danos.LIMITES.items():
        for par, limite, sentido in limites:
            for clave, sitio in danos.PUNTOS.items():
                grupo = [x for x in laboratorio[sitio, par] if x["fecha"] >= INICIO]
                evaluables = danos._evaluables(grupo, limite, sentido)
                prefijo = f"dn_{uso}_{par}_{clave}_"
                valores[prefijo + "d"] = sum(danos._supera(v, limite, sentido) for v in evaluables)
                valores[prefijo + "dn"] = len(evaluables)
                medidos = [x["v"] for x in grupo if not x["bajo_ld"]]
                if sentido == ">" and medidos:
                    valores[prefijo + "veces"] = max(medidos) / limite
    cu = danos._evaluables([r for punto in danos.PUNTOS.values() for r in laboratorio[punto, "cu"]], .0028, ">")
    valores["dn_ccme_cu_todas"] = sum(v > .0028 for v in cu)
    valores["dn_ccme_cu_todasn"] = len(cu)
    valores["dn_ph_ayl_min"] = min(r["v"] for r in laboratorio["SF-AYL", "ph"]
                                  if r["fecha"] >= INICIO and not r["bajo_ld"])
    for clave, valor in valores.items():
        if clave in cifras:
            cifras[clave]["valor"] = valor


def sincronizar(datos: dict, carpeta: Path) -> None:
    """Actualiza en memoria únicamente las tablas de presentación de la SMA."""
    with ZipFile(carpeta / "medidas31.zip") as z:
        docs = json.loads(z.read("documentos.json"))["documentos"]
        with z.open("mediciones.csv") as f:
            filas = list(csv.DictReader(TextIOWrapper(f, encoding="utf-8-sig")))
    segunda = json.loads((carpeta / "documentos538_31.json").read_text(encoding="utf-8"))
    urls = {str(r["n"]): r["url"] for r in docs}
    urls.update({"538/" + str(r["n"]): r["url"] for r in segunda["documentos"]})
    nuevas = [dict(r, url=urls[r["documento"]]) for r in filas if r["documento"].startswith("538/")]
    if len(nuevas) != 504 or {r["fecha"] for r in nuevas} != {"2026-12-29", "2026-12-30"}:
        raise ValueError("Revisar los anexos de la ficha 538 del 29 y 30 de diciembre")
    datos["anexos_recientes"] = nuevas
    laboratorio = defaultdict(list)
    for r in filas:
        if r["grupo"] == "laboratorio" and r["valor"] and r["indicador"] in ("=", "<", ""):
            laboratorio[r["punto"], r["parametro"]].append(
                dict(fecha=r["fecha"], v=float(r["valor"]), bajo_ld=r["indicador"] == "<"))
    _lecturas(datos, nuevas, urls)
    _indicadores(datos, laboratorio)
    _enrique(datos, filas, urls)
    _resumen(datos, laboratorio)
