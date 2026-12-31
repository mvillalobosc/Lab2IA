"""Descarga los documentos de una medida provisional del SNIFA (SMA).

    uv run python scripts/bajar_sma.py            # fichas 536 y 538 (MP-016-2026 y MP-018-2026, Los Bronces)
    uv run python scripts/bajar_sma.py 538 --solo-adjuntos

Guarda cada documento de la ficha 536 en data/sma/descargas/NN_<nombre original> y escribe
data/sma/documentos.json con número, id, nombre, tipo, fecha, URL y SHA-256. Las otras fichas van en
data/sma/descargas_<ficha>/ y data/sma/documentos_<ficha>.json (riosim.sma.rutas). El 28-12-2026 la SMA dio por
terminadas las medidas urgentes de la 536 (Res. Ex. N°3563) y el monitoreo diario siguió en la 538 (Res. Ex.
N°3562; #163).
Respeta el límite del sitio (10 descargas por minuto): espera entre archivos y,
si el sitio responde con la página de límite, espera 65 s y reintenta.

El número NN es la posición en la ficha del SNIFA, y el SNIFA la cambia: el 28-12-2026 movió un documento del 50
al 32 y corrió los demás (#122). Por eso un documento se reconoce por su id (el número de /General/Descargar/<id>),
no por NN. Un archivo local se reutiliza solo si el índice anterior lo asocia a la misma URL y su SHA-256 coincide;
si el documento cambió de número, el archivo se renombra. Lo que no calza se vuelve a bajar, y los archivos locales
que ya no corresponden a ningún documento pasan a descargas/fuera_de_indice/. El SHA-256 sale siempre del archivo.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))
from riosim.fichas import FICHAS, rutas  # noqa: E402

BASE = "https://snifa.sma.gob.cl"
AGENTE = "riosim (descarga de documentos publicos SNIFA)"
PAUSA = 7.0


def pedir(url: str, intentos: int = 5):
    """GET con el agente del proyecto. Si el sitio responde 429 (límite por minuto), espera 65 s y reintenta."""
    import urllib.error
    for k in range(intentos):
        req = urllib.request.Request(url, headers={"User-Agent": AGENTE})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.read(), r.headers
        except urllib.error.HTTPError as e:
            if e.code != 429 or k == intentos - 1:
                raise
            print("  el sitio pide esperar (429); espero 65 s", flush=True)
            time.sleep(65)


def documentos(ficha: int) -> list[dict]:
    s = pedir(f"{BASE}/MedidaProvisional/Ficha/{ficha}")[0].decode("utf-8", "replace")
    out = []
    for fila in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S):
        link = re.search(r'href="(/General/Descargar/\d+)"', fila)
        celdas = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c))).strip()
                  for c in re.findall(r"<td[^>]*>(.*?)</td>", fila, re.S)]
        if link and len(celdas) >= 4:
            out.append(dict(n=int(celdas[0]), nombre=celdas[1], tipo=celdas[2], fecha=celdas[3], url=BASE + link.group(1)))
    return out


def id_doc(url: str) -> int:
    """El id estable de un documento del SNIFA: el número final de su URL de descarga."""
    m = re.search(r"/General/Descargar/(\d+)$", url)
    if not m:
        raise ValueError(f"URL de documento sin id: {url}")
    return int(m.group(1))


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def asignar(docs: list[dict], previos: list[dict], dest: Path) -> tuple[dict, list[dict], list[Path], list[str]]:
    """Qué hacer con cada documento de la ficha, sin red.

    Devuelve (reusar, bajar, sobrantes, avisos): reusar = {n: archivo local actual} de los documentos que ya están
    (con su número nuevo; el archivo puede tener otro prefijo), bajar = documentos sin archivo confiable, sobrantes =
    archivos NN_* que no corresponden a ningún documento de la ficha. Un archivo es confiable si el índice anterior
    lo asocia a la misma URL con el SHA-256 de ese archivo (se busca por SHA-256, no por nombre)."""
    # por SHA-256: el nombre del archivo en disco puede diferir del índice (p. ej., acentos mal decodificados)
    por_sha = {}
    for f in sorted(dest.glob("[0-9][0-9]_*")):
        por_sha.setdefault(sha(f), f)
    # un SHA-256 que el índice anterior da a dos URL distintas es ambiguo (el bug de #122 copiaba el SHA de otro
    # documento): para esos se exige además el mismo nombre de archivo
    urls_por_sha = {}
    for p in previos:
        if p.get("sha256"):
            urls_por_sha.setdefault(p["sha256"], set()).add(p["url"])
    confiable = {}
    for p in previos:
        h = p.get("sha256")
        if not h or h not in por_sha:
            continue
        if len(urls_por_sha[h]) > 1:
            f = dest / p.get("archivo", "")
            if not (p.get("archivo") and f.is_file() and sha(f) == h):
                continue
        else:
            f = por_sha[h]
        confiable.setdefault(id_doc(p["url"]), f)
    reusar, bajar, avisos = {}, [], []
    previo_n = {id_doc(p["url"]): p["n"] for p in previos}
    for d in docs:
        f = confiable.get(d["id"])
        if f is None:
            bajar.append(d)
            continue
        reusar[d["n"]] = f
        if previo_n.get(d["id"]) != d["n"]:
            avisos.append(f"documento {d['id']} «{d['nombre'][:50]}»: era el {previo_n.get(d['id'])}, ahora es el {d['n']}")
    # dos documentos de la ficha no pueden quedarse con el mismo archivo: si pasa, ninguno se reutiliza
    repetidos = {f for f in reusar.values() if list(reusar.values()).count(f) > 1}
    for k in [k for k, f in reusar.items() if f in repetidos]:
        del reusar[k]
        bajar.append(next(d for d in docs if d["n"] == k))
    usados = set(reusar.values())
    sobrantes = [f for f in sorted(dest.glob("[0-9][0-9]_*")) if f not in usados]
    return reusar, bajar, sobrantes, avisos


def nombre_archivo(headers) -> str | None:
    m = re.findall(r"filename\*?=(?:UTF-8'')?\"?([^\";\r\n]+)", headers.get("Content-Disposition", ""), re.I)
    return urllib.parse.unquote(m[-1].strip()).replace("/", "_") if m else None


def bajar_ficha(ficha: int, solo_adjuntos: bool) -> None:
    indice, dest = rutas(RAIZ, ficha)
    dest.mkdir(parents=True, exist_ok=True)
    previos = json.loads(indice.read_text())["documentos"] if indice.exists() else []
    docs = documentos(ficha)
    for d in docs:
        d["id"] = id_doc(d["url"])
    reusar, bajar, sobrantes, avisos = asignar(docs, previos, dest)
    for x in avisos:
        print("  renumerado:", x)
    # fuera primero lo que sobra, después los renombres en dos pasos (un número puede pasar al de otro)
    if sobrantes:
        aparte = dest / "fuera_de_indice"
        aparte.mkdir(exist_ok=True)
        for f in sobrantes:
            f.rename(aparte / f.name)
            print(f"  {f.name}: no corresponde a ningún documento de la ficha; queda en {aparte.relative_to(RAIZ)}")
    tmp = {n: f.rename(f.with_name(".mover_" + f.name)) for n, f in reusar.items()}
    for d in docs:
        if d["n"] in tmp:
            final = dest / f"{d['n']:02d}_{tmp[d['n']].name[len('.mover_') + 3:]}"
            tmp[d["n"]].rename(final)
            d.update(archivo=final.name, sha256=sha(final))
    for d in bajar:
        if solo_adjuntos and not d["nombre"].lower().startswith("adjunto"):
            continue
        for _ in range(4):
            datos, h = pedir(d["url"])
            nombre = nombre_archivo(h)
            if nombre:
                break
            print(f"  límite del sitio en {d['n']}; espero 65 s", flush=True)
            time.sleep(65)
        else:
            raise SystemExit(f"no se pudo bajar el documento {d['n']} de la ficha {ficha}")
        p = dest / f"{d['n']:02d}_{nombre}"
        p.write_bytes(datos)
        d.update(archivo=p.name, sha256=hashlib.sha256(datos).hexdigest())
        print(f"{ficha} {d['n']:2d} {d['fecha']} {p.name} ({len(datos) / 1e6:.1f} MB)", flush=True)
        time.sleep(PAUSA)
    indice.write_text(json.dumps(dict(ficha=ficha, url=f"{BASE}/MedidaProvisional/Ficha/{ficha}",
                                      consultado=time.strftime("%Y-%m-%d"), documentos=docs),
                                 ensure_ascii=False, indent=1) + "\n")
    print(f"ficha {ficha}: {len(docs)} documentos; índice en {indice.relative_to(RAIZ)}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("fichas", nargs="*", type=int, default=list(FICHAS), help=f"por omisión {' y '.join(map(str, FICHAS))}")
    ap.add_argument("--solo-adjuntos", action="store_true", help="solo 'Adjunto informe' (las planillas de monitoreo)")
    a = ap.parse_args()
    for k, ficha in enumerate(a.fichas):
        if k:
            time.sleep(PAUSA)
        bajar_ficha(ficha, a.solo_adjuntos)

if __name__ == "__main__":
    main()
