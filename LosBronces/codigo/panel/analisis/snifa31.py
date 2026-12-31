"""Importa a la capa de observaciones la ficha 538 de SNIFA al 31-12-2026.

Desde la raíz del repositorio:
    uv run python panel/analisis/snifa31.py --salida /tmp/sma31

Lee medidas30.zip y documentos538.json del corte previo. Para reproducir sin
red, --cache admite f536.html, f538.html y los originales <id>.bin. Se conservan
solo las referencias a los documentos en el panel, sin copiar los adjuntos.
La simulación y la carpeta data/sma no se modifican.
"""
import argparse
import csv
import hashlib
import html
import io
import json
import re
import sys
import tempfile
import time
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

CORTE = "2026-12-31"
BASE = "https://snifa.sma.gob.cl"
# En esta edición los números se desplazaron porque se insertó otra carta.
# El id final de la URL es el que identifica cada original.
ORIGINALES = {
    2071300009463: "50995ff92d38c6d06c26d69630151ffdff51ec1c482cd61747fbfaeaa5e16020",
    2070600009450: "0031bd85a857563e87e38ad1b99d1a0510c13f181b4e86dfcbd40b3397df9064",
    2070100009453: "cc63c4d25216b0e3856978d586ff95f1aa6ede2ecc1e7135def40c56aaf160cf",
    2071300009456: "5e9eba668707fd6197840675d07f8d723e2cc79fcaaea83854d3845a3143cefa",
    2071200009460: "6812ac3c60f2e4cb90c280f6af898e5ece969fde46bc6b9a068c47db88c8934f",
    2071300009461: "c97e29be6cb94cba5ae57bac877de19b5e348032da55e4724dcc9ece184f047d",
    2071200009462: "f92ef7a953628cdf19880942e9adb583fa484dfd92df373187c9be0be8b869c9",
}
ADJUNTOS = {2071200009460: "2026-12-29", 2071200009462: "2026-12-30"}
HASH = lambda b: hashlib.sha256(b).hexdigest()
CLAVE = ("punto", "fecha", "hora", "parametro", "grupo")


def descargar(destino, url):
    if not destino.exists():
        from scripts.bajar_sma import PAUSA, pedir
        contenido, _ = pedir(url)
        destino.write_bytes(contenido)
        time.sleep(PAUSA)
    return destino.read_bytes()


def leer_ficha(numero, cache, previos):
    url = f"{BASE}/MedidaProvisional/Ficha/{numero}"
    contenido = descargar(cache / f"f{numero}.html", url).decode("utf-8")
    anterior = {x["id"]: x for x in previos}
    docs = []
    for fila in re.findall(r"<tr[^>]*>(.*?)</tr>", contenido, re.S):
        url_arch = re.search(r'href="(/General/Descargar/(\d+))"', fila)
        if not url_arch:
            continue
        c = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t))).strip()
             for t in re.findall(r"<td[^>]*>(.*?)</td>", fila, re.S)]
        ident = int(url_arch[2])
        item = dict(n=int(c[0]), nombre=c[1], tipo=c[2], fecha=c[3], url=BASE+url_arch[1], id=ident)
        viejo = anterior.get(ident)
        if viejo and viejo["url"] != item["url"]:
            raise ValueError("URL distinta para " + str(ident))
        if numero == 536 and viejo:
            for k in ("archivo", "sha256"):
                if k in viejo:
                    item[k] = viejo[k]
        if numero == 538 and ident in ORIGINALES:
            datos = descargar(cache / f"{ident}.bin", item["url"])
            if HASH(datos) != ORIGINALES[ident]:
                raise ValueError("El documento ha cambiado: " + str(ident))
            item["archivo"] = f"{item['n']:02d}_{item['nombre']}." + ("zip" if ident in ADJUNTOS else "pdf")
            item["sha256"] = HASH(datos)
        docs.append(item)
    ids = {x["id"] for x in docs}
    if len(docs) != {536: 71, 538: 18}[numero] or len(ids) != len(docs) or set(anterior) - ids:
        raise ValueError(f"La ficha {numero} ha cambiado. Utilice los originales del corte.")
    if numero == 538 and set(ORIGINALES) - ids:
        raise ValueError("Faltan documentos de la ficha 538")
    return dict(ficha=numero, url=url, consultado=CORTE, documentos=docs)


def extraer(cache, ficha):
    from riosim import sma
    for d in ficha["documentos"]:
        if d["id"] not in ADJUNTOS:
            continue
        with ZipFile(cache / f"{d['id']}.bin") as z, tempfile.TemporaryDirectory() as tmp:
            if z.testzip():
                raise ValueError("Adjunto corrupto")
            for archivo in sorted(z.namelist()):
                if not archivo.lower().endswith(".xlsx"):
                    continue
                p = Path(tmp) / Path(archivo).name
                p.write_bytes(z.read(archivo))
                if not sma.es_planilla_sma(p):
                    continue
                resultado, _ = sma.lee(p)
                for m in resultado:
                    if m.fecha != ADJUNTOS[d["id"]]:
                        raise ValueError("Revisar fecha de muestra")
                    yield dict(punto=m.punto, fecha=m.fecha, hora=m.hora, parametro=m.parametro,
                               nombre=m.nombre, grupo=m.grupo, valor=str(m.valor), indicador=m.indicador,
                               unidad=m.unidad, informe=m.informe, documento=f"538/{d['n']}",
                               archivo=p.name, conflicto="0")


def consolidar(base, nuevos):
    # Mismo criterio de duplicación y conflicto que scripts/extraer_sma.py.
    # La serie anterior ya está consolidada y termina antes de ambos anexos.
    if max(x["fecha"] for x in base) >= min(x["fecha"] for x in nuevos):
        raise ValueError("La nueva campaña se superpone con la base. Revisar el corte.")
    filas = defaultdict(dict)
    for r in nuevos:
        clave = tuple(r[k] for k in CLAVE)
        filas[clave].setdefault((float(r["valor"]), r["indicador"]), r)
    salida = []
    for clave in sorted(filas):
        for r in filas[clave].values():
            r["conflicto"] = str(int(len(filas[clave]) > 1))
            salida.append(r)
    return salida


def grabar_csv(path, rows):
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def grabar_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--raiz", type=Path, default=Path.cwd())
    p.add_argument("--salida", type=Path, required=True)
    p.add_argument("--cache", type=Path)
    args = p.parse_args()
    out = args.salida
    cache = args.cache or out / "originales"
    cache.mkdir(exist_ok=True, parents=True)
    out.mkdir(exist_ok=True, parents=True)
    sys.path.insert(0, str(args.raiz.resolve()))
    src = args.raiz / "panel/analisis/data"
    with ZipFile(src / "medidas30.zip") as z:
        anterior = json.loads(z.read("documentos.json"))["documentos"]
        registros = list(csv.DictReader(io.TextIOWrapper(z.open("mediciones.csv"), encoding="utf-8-sig")))
    otro = json.loads((src / "documentos538.json").read_text(encoding="utf-8"))["documentos"]
    ficha = leer_ficha(536, cache, anterior)
    actual = leer_ficha(538, cache, otro)
    renum = {str(a["n"]): str(b["n"]) for a in anterior for b in ficha["documentos"] if a["url"] == b["url"]}
    for r in registros:
        r["documento"] = renum[r["documento"]]
    bruto = list(extraer(cache, actual))
    nuevos = consolidar(registros, bruto)
    filas = sorted(registros+nuevos, key=lambda r: tuple(r[k] for k in CLAVE))
    if len(nuevos) != 504 or len(filas) != 35120:
        raise ValueError("Cambió la lectura de las planillas originales")
    grabar_csv(out/"mediciones.csv", filas)
    grabar_csv(out/"nuevas.csv", nuevos)
    grabar_json(out/"documentos.json", ficha)
    grabar_json(out/"documentos538.json", actual)
    resumen = dict(corte=CORTE, cambios_ficha538=[d for d in actual["documentos"]
                   if d["id"] not in {x["id"] for x in otro}], base=len(registros), nuevas=len(nuevos),
                   total=len(filas), duplicadas=len(bruto)-len(nuevos),
                   conflictos_nuevos=sum(r["conflicto"]=="1" for r in nuevos),
                   nuevas_por_dia=Counter(r["fecha"] for r in nuevos),
                   grupos=Counter(r["grupo"] for r in nuevos),
                   nuevas_por_punto=Counter(r["punto"] for r in nuevos),
                   sha256_mediciones=HASH((out/"mediciones.csv").read_bytes()))
    grabar_json(out/"resumen_sma31.json", resumen)
    print({k:v for k,v in resumen.items() if k not in ("cambios_ficha538","nuevas_por_punto")})


if __name__ == "__main__":
    main()
