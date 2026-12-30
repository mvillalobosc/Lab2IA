"""Extrae los cambios de masas de las versiones integradas al repositorio de la página.

Con un clon con historia completa, ejecutar desde la raíz:
python panel/analisis/archivar_historial.py --hasta 574dfec5039d608035884810ce6a6992adfce8d4

Para extenderlo, indicar en --hasta la revisión publicada que se quiere incluir.
El archivo resultante se versiona para compilaciones sin Git. Excluye los ensayos
nunca publicados y las revisiones sin cambio visible en las tres series.
"""
import argparse
import datetime as dt
import json
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

from cifras_texto import _masas_publicadas

BASE = Path(__file__).resolve().parent
RAIZ = BASE.parents[1]


def archivar(repo: Path, hasta: str):
    def git(*args):
        return subprocess.check_output(["git", "-C", str(repo), *args])

    experimentos = {}
    for p in (RAIZ / "data/experimentos").glob("E[0-9]*_*.json"):
        experimento = json.loads(p.read_text(encoding="utf-8"))
        if "nautilus" in experimento:
            # La firma identifica la corrida. No se leen las masas del experimento.
            experimentos[tuple(sorted(experimento["nautilus"].items()))] = p.stem.split("_")[0]
    archivo = "data/calibracion.json"
    log = git("log", "--reverse", "--first-parent", "--format=%H %ct", hasta, "--", archivo)
    historial = []
    anterior = None
    for linea in log.decode().splitlines():
        sha, segundos = linea.split()
        datos = json.loads(git("show", f"{sha}:{archivo}"))
        if not datos.get("mar"):
            continue
        kg = _masas_publicadas(datos)
        visibles = [round(x / 1000, 2) for q in kg.values() for x in q]
        if anterior == visibles:
            continue
        anterior = visibles
        fecha = dt.datetime.fromtimestamp(int(segundos), ZoneInfo("America/Santiago"))
        serie = "GLUE" if "GLUE" in datos["metodo"] else "nautilus"
        if "nautilus" in datos:
            serie = experimentos.get(tuple(sorted(datos["nautilus"].items())), serie)
        historial.append(dict(fecha=fecha.isoformat(), commit=sha, serie=serie, kg=kg))
    destino = BASE / "data/historial_publicado.json"
    if destino.exists():
        previo = json.loads(destino.read_text(encoding="utf-8"))
        if historial[:len(previo)] != previo:
            raise ValueError("Faltan revisiones o cambió la historia de publicaciones. Revisar el clon de origen.")
    if len(historial) < 2:
        raise ValueError("Historial incompleto")
    destino.write_text(json.dumps(historial, ensure_ascii=False, allow_nan=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", type=Path, default=RAIZ)
    p.add_argument("--hasta", required=True, help="SHA de publicación en la rama principal")
    args = p.parse_args()
    archivar(args.repo, args.hasta)
