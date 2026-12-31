"""Verifica el corte del 30 de diciembre y reproduce las tablas de vigilancia.

El modo normal usa archivos incluidos. --fuentes coteja, sin sustituirlos, con
el libro DGA versionado, los documentos nuevos de SNIFA y el portal de Salud.
"""
import argparse
import collections
import csv
import datetime as dt
import hashlib
import io
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

RAIZ = Path(__file__).resolve().parent
DATOS = RAIZ / "data" if (RAIZ / "data").is_dir() else RAIZ
DGA = ("https://raw.githubusercontent.com/estepaLabs/mineriatransparente/"
       "89c57f02899f5be9fc67166c835788ae850b8a20/data/los-bronces/dga/datos_dga_mapocho.xlsx")
DEIS = "https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html#evento"
SMA_HASH = "b836bae7f29393b2dbdfbdd127ec605ac1d3347ea6399b4d8cca464d39b2325d"
DGA_HASH = "763927587f304da511f7b078517b4eacca4397956fbb8e8cf7c4593e2361f4fb"
DEIS_HASH = "1aa6bf8c180d684de6b5ba7be94a0392dfe353e2f9d62cb4a98b7c0cfe2cb9e1"


def comprobar(ok, mensaje):
    if not ok:
        raise ValueError(mensaje)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def descargar(url):
    with urlopen(url, timeout=60) as r:
        return r.read()


def clasificar(serie, estado, valor, limite):
    """Clasificar solo si la desigualdad garantiza el resultado."""
    _, _, unidad, _, norma, minimo, maximo = serie
    if not unidad or not norma or (minimo is None and maximo is None):
        return "sin_ref"
    if estado == "cuantificado":
        if minimo is not None and valor < minimo:
            return "bajo"
        if maximo is not None and valor > maximo:
            return "sobre"
        return "dentro"
    if estado == "bajo el límite":
        if minimo is not None and limite <= minimo:
            return "bajo"
        if minimo is None and maximo is not None and limite <= maximo:
            return "dentro"
    if estado == "sobre el límite":
        if maximo is not None and limite >= maximo:
            return "sobre"
        if maximo is None and minimo is not None and limite >= minimo:
            return "dentro"
    return "indeterminado"


def recortar_deis(html):
    """Extraer del HTML las filas posteriores al evento y reindexar muestras y series."""
    s = html.decode("utf-8")
    j = json.JSONDecoder().raw_decode(s, s.index('={"M":') + 1)[0]
    comprobar(j["event"] == "2026-11-25", "Cambió la fecha del evento")
    muestras = j["M"]
    filas = [r for r in j["R"] if j["event"] <= muestras[r[0]][6] <= "2026-12-30"]
    ma = {k: i for i, k in enumerate(sorted({r[0] for r in filas}))}
    sa = {k: i for i, k in enumerate(sorted({r[1] for r in filas}))}
    return dict(M=[muestras[k] for k in ma], S=[j["S"][k] for k in sa], E=j["E"],
                R=[[ma[m], sa[z], e, v, l] for m, z, e, v, l in filas])


def resumen(datos, cobertura=(139, 2555)):
    muestras, series, estados, filas = [datos[k] for k in ("M", "S", "E", "R")]
    comprobar((len(muestras), len(filas)) == cobertura, "Cobertura DEIS")
    grupos = collections.defaultdict(list)
    for m, z, e, v, l in filas:
        muestra, estado = muestras[m], estados[e]
        comprobar((estado == "cuantificado" and v is not None and l is None) or
                  (estado in {"bajo el límite", "sobre el límite"} and v is None and l is not None),
                  "Valor o límite DEIS incoherente")
        grupos[muestra[0], z].append((muestra, estado, v, l))
    resultado = []
    for (institucion, index), grupo in sorted(grupos.items()):
        serie = series[index]
        clases = collections.Counter(clasificar(serie, e, v, l) for m, e, v, l in grupo)
        fechas = [m[6] for m, *_ in grupo]
        comprobar(len(grupo) == len({m[1] for m, *_ in grupo}), "Muestra repetida")
        resultado.append(dict(
            institucion=institucion, **dict(zip(datos["columnas"]["S"], serie)),
            desde=min(fechas), hasta=max(fechas), n=len(grupo),
            puntos=len({m[2] for m, *_ in grupo}),
            cuantificados=sum(v is not None for m, e, v, l in grupo), **clases))
    return resultado


def contrastar_fuentes(meta, documentos, dga, datos):
    import openpyxl
    libro = descargar(DGA)
    comprobar(sha(libro) == meta["agregado"]["sha256_archivo"], "SHA de la planilla DGA")
    hoja = openpyxl.load_workbook(io.BytesIO(libro), read_only=True, data_only=True)["Mediciones"]
    esperado = list(hoja.values)[-57:]
    actual = [(dt.datetime.fromisoformat(t), *[float(v) if v else None for v in valores])
              for t, *valores in dga[-57:]]
    comprobar(actual == esperado, "No coinciden las 56 filas nuevas y la de enlace")
    for d in documentos:
        comprobar(sha(descargar(d["url"])) == d["sha256"], "Cambió el documento " + d["url"])
    html = descargar(DEIS)
    if sha(html) == datos["sha256_html"]:
        verificar = recortar_deis(html)
        comprobar(all(datos[k] == v for k, v in verificar.items()), "Cambió la extracción DEIS")
        print("Extracción DEIS verificada.")
    else:
        print("El portal DEIS cambió. Se conserva la edición archivada del 29/12.")
    print("Se verificaron la planilla DGA y los cinco documentos de SNIFA.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fuentes", action="store_true", help="Cotejar también con los portales")
    parser.add_argument("--escribir", action="store_true", help="Regenerar el resumen en data/")
    opciones = parser.parse_args()
    with ZipFile(DATOS / "medidas30.zip") as z:
        sma = z.read("mediciones.csv")
        mediciones = list(csv.DictReader(io.StringIO(sma.decode("utf-8"))))
        comprobar(sha(sma) == SMA_HASH and len(mediciones) == 34616, "Serie SMA")
        comprobar(max(r["fecha"] for r in mediciones) == "2026-12-28", "Última fecha SMA")
        indice = json.loads(z.read("documentos.json"))
        datos_csv = z.read("los_almendros.csv")
        meta = json.loads(z.read("los_almendros.meta.json"))
    fichas = json.loads((DATOS / "documentos538.json").read_text(encoding="utf-8"))
    docs = indice["documentos"]
    comprobar(len({d["id"] for d in docs}) == 71 and len(fichas["documentos"]) == 14, "Fichas SMA")
    comparar = docs[-3:] + [d for d in fichas["documentos"] if "sha256" in d]
    comprobar(sha(datos_csv) == DGA_HASH == meta["sha256_csv"], "Serie DGA")
    dga = list(csv.reader(io.StringIO(datos_csv.decode("utf-8"))))[1:]
    comprobar(len(dga) == meta["filas"] == 2839 and dga[-1][0] == "2026-12-30T11:44", "Corte DGA")
    tiempos = [dt.datetime.fromisoformat(r[0]) for r in dga[-57:]]
    comprobar(all(b - a == dt.timedelta(minutes=30) for a, b in zip(tiempos, tiempos[1:])),
              "Frecuencia de las 56 lecturas DGA")
    raw = (DATOS / "minsal30.json").read_bytes()
    comprobar(sha(raw.replace(b"\r\n", b"\n")) == DEIS_HASH, "Instantánea DEIS")
    datos = json.loads(raw)
    calculado = resumen(datos)
    ruta = DATOS / "resumen_minsal30.json"
    if opciones.escribir:
        ruta.write_text(json.dumps(calculado, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    comprobar(json.loads(ruta.read_text(encoding="utf-8")) == calculado, "El resumen DEIS difiere")
    print(f"Verificados los datos SMA y DGA y {len(calculado)} grupos de resultados DEIS.")
    if opciones.fuentes:
        contrastar_fuentes(meta, comparar, dga, datos)


if __name__ == "__main__":
    main()
