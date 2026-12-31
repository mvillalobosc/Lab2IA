"""Compara las 504 observaciones del 29 y 30 con los informes PDF del laboratorio.

Uso tras ejecutar snifa31.py:
    python cotejar_pdf31.py /tmp/sma31/nuevas.csv /tmp/sma31/originales
Requiere pdftotext (poppler-utils).
"""
import argparse
import csv
import re
import subprocess
from collections import Counter
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from zipfile import ZipFile

LAB = {"mn": "Manganeso total", "mn_dis": "Manganeso disuelto", "cu": "Cobre total",
       "fe": "Hierro total", "mo": "Molibdeno total", "as": "Arsénico total",
       "cd": "Cadmio total", "ph": "pH"}
TERRENO = ["ce", "od", "ph", "id115", "sdt", "temp"]
IDS = [2071200009460, 2071200009462]


def informes(cache):
    archivos = {}
    for id_doc in IDS:
        with ZipFile(cache / f"{id_doc}.bin") as z:
            for nombre in z.namelist():
                if not nombre.lower().endswith(".pdf"):
                    continue
                if "IAT" in nombre:
                    grupo = "terreno"
                elif "Informe de Análisis" in nombre:
                    grupo = "laboratorio"
                else:
                    continue
                texto = subprocess.run(["pdftotext", "-layout", "-", "-"], input=z.read(nombre),
                                       stdout=subprocess.PIPE, check=True).stdout.decode().replace("‐", "-")
                serie = re.search(r"(\d{5}-1/2026)\.\d", texto)[1]
                if (serie, grupo) in archivos:
                    raise ValueError("Informe repetido " + serie)
                archivos[serie, grupo] = texto
    if len(archivos) != 72:
        raise ValueError(f"Se encontraron {len(archivos)} informes. Revisar anexos.")
    return archivos


def revisar(row, texto):
    fecha = datetime.strptime(row["fecha"], "%Y-%m-%d").strftime("%d-%m-%Y")
    inicio = fecha + " " + row["hora"]
    parametro = row["parametro"]
    if row["grupo"] == "laboratorio":
        if row["informe"] not in texto or "Fecha y hora de Muestreo: " + inicio not in texto:
            raise ValueError("Cambió la referencia o la fecha de muestreo")
        m = re.search(r"^\s*" + LAB[parametro] + r"\s*([<>=]?)\s*([\d,]+)\s+(mg/L|UpH)", texto, re.M)
        if not m:
            raise ValueError("No se encontró el resultado en el informe")
        indicador, valor = m[1] or "=", m[2]
    else:
        # La planilla usa la hora de inicio. El instrumental puede marcar unos minutos más.
        if inicio not in texto:
            raise ValueError("Cambió la fecha de muestreo")
        filas = [l[l.index(fecha)+17:].split() for l in texto.splitlines()
                 if re.search(fecha + r" \d\d:\d\d(?:\s+[-\d,]+){2,4}\s*$", l) and l.count(fecha) == 1]
        if [len(l) for l in filas] != [4, 2]:
            raise ValueError("Cambió la estructura del informe de terreno")
        indicador, valor = "=", (filas[0]+filas[1])[TERRENO.index(parametro)]
    if Decimal(valor.replace(",", ".")) != Decimal(row["valor"]) or indicador != row["indicador"]:
        raise ValueError("Resultado distinto para " + str(row))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archivo", type=Path)
    p.add_argument("cache", type=Path)
    args = p.parse_args()
    archivos = informes(args.cache)
    total = Counter()
    with args.archivo.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            # IAT2267 cita 76978-1/2026.1, la planilla y el laboratorio 76978-1/2026.0.
            serie = row["informe"].split(".")[0]
            revisar(row, archivos[serie, row["grupo"]])
            total[row["grupo"]] += 1
    if total != {"terreno": 216, "laboratorio": 288}:
        raise ValueError("Cambió el número de observaciones")
    print(f"Coinciden {sum(total.values())} resultados de {len(archivos)} informes. {dict(total)}")


if __name__ == "__main__":
    main()
