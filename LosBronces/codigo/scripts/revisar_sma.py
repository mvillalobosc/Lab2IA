"""Revisión diaria del expediente de la SMA (#114): documentos nuevos, último balance y muestras nuevas.

    python scripts/revisar_sma.py            # baja y extrae lo nuevo, y lo compara con lo que tiene la rama (git HEAD)
    python scripts/revisar_sma.py --sin-red  # solo compara lo que ya está en data/sma/

Baja con scripts/bajar_sma.py y extrae con scripts/extraer_sma.py, así que **escribe en data/sma/**. No correrlo en la
carpeta de una calibración en curso: sus datos tienen que quedar como estaban para poder retomarla. Usar una copia
aparte (git worktree) y llevar los datos a una rama solo cuando se decida recalibrar o publicar.

Informa:
- los documentos nuevos de las fichas 536 y 538 del SNIFA (#163; los de la 538 se citan «538-N»);
- la descarga al estero San Francisco del último balance, intervalo por intervalo desde donde llegaba el anterior,
  y si sigue, cambió o paró frente a `evento.json → continuar_descarga`;
- los días con muestras de laboratorio nuevas en los puntos de control;
- los informes del Laboratorio Ambiental de la DGA que no están en data/dga_laboratorio (#142). Solo los lista: se
  importan con scripts/importar_dga_laboratorio.py.
Sale con 0 si no hay nada nuevo, 2 si hay documentos o muestras nuevas y 3 si la descarga paró o cambió de tasa
(hay que revisar el supuesto de #114).
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))
from riosim.fichas import FICHAS, clave_doc, ficha_de, orden_doc, rutas  # noqa: E402

CONTROL = ("SF-VTO", "SF-AYL", "SF-PMS", "SF-FPN", "RM-LA", "YL-ASF", "Aguas arriba planta San Enrique",
           "Estero San Francisco En Vertedero 2950", "PLS Afluente Planta Neutralización")


def en_head(ruta: str) -> str:
    """El archivo tal como está en el último commit de la rama (lo que usa la calibración)."""
    r = subprocess.run(["git", "show", f"HEAD:{ruta}"], cwd=RAIZ, capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else ""


def filas(texto: str) -> list[dict]:
    return list(csv.DictReader(io.StringIO(texto))) if texto else []


def ultimo_balance(descargas: list[dict]) -> tuple[str, list[dict]]:
    """El último balance entre fichas (primero la ficha, después el número) y sus intervalos."""
    if not descargas:
        return "0", []
    orden = lambda r: orden_doc(ficha_de(r), r["documento"])
    ult = orden(max(descargas, key=orden))
    filas = sorted((r for r in descargas if orden(r) == ult and r["resumen"] == "0"), key=lambda r: r["inicio"])
    return clave_doc(FICHAS[ult[0]], ult[1]), filas


def _orden_clave(k) -> tuple[int, int]:
    """Orden de una clave de documento: 64 o «64» (ficha 536), «538-16» (ficha 538)."""
    f, _, n = str(k).rpartition("-")
    return orden_doc(f or FICHAS[0], n)


def resumen(antes_desc, ahora_desc, antes_med, ahora_med, docs_antes, docs_ahora, cfg) -> int:
    codigo = 0
    # un documento se reconoce por su URL (id del SNIFA), no por su número: el SNIFA renumera la ficha (#122)
    clave = lambda n, d: d.get("url", n)
    antes = {clave(n, d): n for n, d in docs_antes.items()}
    nuevos = sorted((n for n, d in docs_ahora.items() if clave(n, d) not in antes), key=_orden_clave)
    if nuevos:
        codigo = 2
        print(f"Documentos nuevos en el expediente: {len(nuevos)}")
        for n in nuevos:
            print(f"  {str(n):>6} {docs_ahora[n]['fecha']}  {docs_ahora[n]['nombre']}")
    else:
        print("Sin documentos nuevos en el expediente.")
    renumerados = sorted(((antes[clave(n, d)], n) for n, d in docs_ahora.items() if antes.get(clave(n, d), n) != n),
                         key=lambda an: _orden_clave(an[1]))
    if renumerados:
        codigo = max(codigo, 2)
        print(f"El SNIFA renumeró {len(renumerados)} documentos: revisar las citas por número (#122).")
        for a, n in renumerados:
            print(f"  {str(a):>3} → {str(n):>3}  {docs_ahora[n]['nombre']}")

    d0, b0 = ultimo_balance(antes_desc)
    d1, b1 = ultimo_balance(ahora_desc)
    fin0 = max((r["fin"] for r in b0), default="")
    print(f"\nBalance: documento {d0} (hasta {fin0 or '—'}) → documento {d1} (hasta {max((r['fin'] for r in b1), default='—')})")
    tasa0 = next((float(r["descarga_sf"] or 0) for r in reversed(b0) if float(r["descarga_sf"] or 0) > 0), 0.0)
    ultimas = [r for r in b1 if r["fin"] > fin0] if d1 != d0 else []
    for r in ultimas:
        print(f"  {r['inicio']} → {r['fin']}: {float(r['descarga_sf'] or 0):g} L/s al estero"
              + (f" (PLS {float(r['descarga_pls']):g})" if r.get("descarga_pls") else "") + (f"  · {r['comentario'][:160]}" if r.get("comentario") else ""))
    if ultimas:
        tasa1 = float(ultimas[-1]["descarga_sf"] or 0)
        if cfg.get("continuar_descarga"):
            if tasa1 <= 0:
                codigo = 3
                print(f"  → la descarga PARÓ en el último intervalo: cortar continuar_descarga a las {ultimas[-1]['inicio']} (#114)")
            elif abs(tasa1 - tasa0) > 1e-9:
                codigo = 3
                print(f"  → la tasa cambió de {tasa0:g} a {tasa1:g} L/s: el supuesto sigue la nueva; revisar #114")
            else:
                print(f"  → sigue a {tasa1:g} L/s, como supone continuar_descarga")

    def dias(med):
        out = defaultdict(set)
        for m in med:
            if m["grupo"] == "laboratorio" and m["parametro"] == "mn" and m["punto"] in CONTROL:
                out[m["fecha"]].add(m["punto"])
        return out
    a, b = dias(antes_med), dias(ahora_med)
    ult_antes = max(a, default="")
    nuevos_dias = sorted(f for f in b if f > ult_antes)
    if nuevos_dias:
        codigo = max(codigo, 2)
        print(f"\nMuestras de laboratorio nuevas (la rama llega al {ult_antes}):")
        val = {(m["punto"], m["fecha"]): m["valor"] for m in ahora_med
               if m["grupo"] == "laboratorio" and m["parametro"] == "mn" and m["fecha"] in nuevos_dias}
        for f in nuevos_dias:
            print(f"  {f}: " + ", ".join(f"{p} {val.get((p, f), '?')}" for p in CONTROL if p in b[f]))
        print("  Después de la última muestra de la calibración en curso: sirven para validar lo que proyecta el"
              " modelo; la próxima recalibración las suma (calibration-pipeline.md §2d).")
    else:
        print(f"\nSin muestras de laboratorio nuevas (la rama llega al {ult_antes}).")
    return codigo


CATALOGO_DGA = "https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/datos/informes.json"


def informes_dga_nuevos(catalogo: dict, guardado: dict) -> int:
    """Lista los informes del catálogo DGA que no están en el guardado. Devuelve 2 si hay alguno."""
    ya = {i["numero"] for i in guardado["informes"]}
    nuevos = sorted((i for i in catalogo["informes"] if i["numero"] not in ya), key=lambda i: i["numero"])
    if not nuevos:
        print(f"\nSin informes nuevos del Laboratorio DGA ({len(ya)} guardados).")
        return 0
    print(f"\nInformes nuevos del Laboratorio DGA: {len(nuevos)} (importar con scripts/importar_dga_laboratorio.py)")
    for i in nuevos:
        fechas = sorted({e["fecha"] for e in i["estaciones"]}, key=lambda f: f[6:] + f[3:5] + f[:2])
        print(f"  {i['numero']:9} emitido {i['fechaEmision']}  {i['tipoMuestra']}  muestras del {', '.join(fechas)}"
              f"  ({len(i['estaciones'])} estaciones)")
    return 2


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sin-red", action="store_true", help="no baja ni extrae: compara lo que ya está en data/sma/")
    a = ap.parse_args(argv)
    if not a.sin_red:
        for script in ("bajar_sma.py", "extraer_sma.py"):
            r = subprocess.run([sys.executable, str(RAIZ / "scripts" / script)], cwd=RAIZ, capture_output=True, text=True)
            if r.returncode:
                print(r.stdout[-2000:], r.stderr[-2000:])
                raise SystemExit(f"{script} falló")
    leer = lambda ruta: (RAIZ / ruta).read_text(encoding="utf-8")
    def docs(leer_indice) -> dict:
        """Los documentos de todas las fichas, con su clave de cita (#163)."""
        out = {}
        for f in FICHAS:
            texto = leer_indice(str(rutas(Path("."), f)[0]))
            out.update({clave_doc(f, d["n"]): d for d in json.loads(texto)["documentos"]} if texto else {})
        return out
    leer_si = lambda ruta: leer(ruta) if (RAIZ / ruta).exists() else ""
    cfg = json.loads(leer("data/evento.json"))
    dga = 0
    if not a.sin_red:
        import urllib.request
        req = urllib.request.Request(CATALOGO_DGA, headers={"User-Agent": "riosim (investigacion)"})
        with urllib.request.urlopen(req, timeout=120) as r:
            dga = informes_dga_nuevos(json.loads(r.read()), json.loads(leer("data/dga_laboratorio/catalogo.json")))
    codigo = resumen(filas(en_head("data/sma/descargas.csv")), filas(leer("data/sma/descargas.csv")),
                   filas(en_head("data/sma/mediciones.csv")), filas(leer("data/sma/mediciones.csv")),
                   docs(en_head), docs(leer_si), cfg)
    return codigo if codigo == 3 or not dga else max(codigo, dga)


if __name__ == "__main__":
    sys.exit(main())
