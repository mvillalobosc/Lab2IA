"""Verifica la edición preliminar de vigilancia DEIS del 30-12-2026 consultada el 31-12."""
import argparse
from pathlib import Path
import json, re, hashlib, collections, datetime
from zipfile import ZipFile
import csv, io
from actualizar30 import resumen, comprobar

def recortar_deis(html):
    texto=html.decode("utf-8")
    ini=texto.index('id="datos-json">')+len('id="datos-json">')
    j=json.JSONDecoder().raw_decode(texto,ini)[0]
    fecha_pub=next(x[2] for x in j["readme"] if x[0].startswith("Última actualización"))
    assert j["event"]=="2026-11-25" and fecha_pub=="30-12-2026"
    muestras=[]
    for p,mid,fecha in j["M"]:
        src,pid,reg,com,pto,org=j["P"][p]
        muestras.append([src,mid,pid,reg,com,pto,fecha,org])
    filas=[]
    i=-1
    total=0
    for g in j["R"][1:].split("|"):
        if ":" in g:
            num,g=g.split(":",1)
            i=int(num)
        else:
            i+=1
        elementos=g.split(",")
        total+=len(elementos)
        if not j["event"]<=muestras[i][6]<="2026-12-31":
            continue
        for item in elementos:
            sig=re.search("[=~!@]",item)
            cod=int(item[:sig.start()],36)
            valor,_,limite=item[sig.end():].partition("/")
            estado="=~!@".index(sig[0])
            filas.append([i,cod,estado,float(valor) if valor else None,float(limite) if limite else None])
    assert len(muestras)==16487 and total==259135
    ma={k:i for i,k in enumerate(sorted({r[0] for r in filas}))}
    sa={k:i for i,k in enumerate(sorted({r[1] for r in filas}))}
    return dict(M=[muestras[m] for m in ma],S=[j["S"][s] for s in sa],E=j["E"],
                R=[[ma[m],sa[s],e,v,l] for m,s,e,v,l in filas])

DATOS = Path(__file__).resolve().parent / "data"


def leer(nombre):
    return json.loads((DATOS / nombre).read_bytes())


def verificar(html=None):
    deis = leer("minsal31.json")
    grupos = resumen(deis, cobertura=(1297, 6089))
    comprobar(grupos == leer("resumen_minsal31.json"), "Diferencia en los grupos DEIS")
    if html:
        raw = html.read_bytes()
        comprobar(hashlib.sha256(raw).hexdigest() == deis["sha256_html"], "Otra edición DEIS")
        for k, v in recortar_deis(raw).items():
            comprobar(deis[k] == v, "Diferencia en la tabla " + k)
    with ZipFile(DATOS / "medidas31.zip") as z, ZipFile(DATOS / "medidas30.zip") as anterior:
        sma = z.read("mediciones.csv")
        dga = z.read("los_almendros.csv")
        meta = json.loads(z.read("los_almendros.meta.json"))
        comprobar(hashlib.sha256(dga).hexdigest() == meta["sha256_csv"], "Serie DGA")
        comprobar(hashlib.sha256(sma).hexdigest() == leer("resumen_sma31.json")["sha256_mediciones"], "Serie SMA")
        comprobar(len(json.loads(z.read("documentos.json"))["documentos"]) == 71, "Ficha 536")
        prev = list(csv.DictReader(io.StringIO(anterior.read("los_almendros.csv").decode("utf-8-sig"))))
    actual = list(csv.DictReader(io.StringIO(dga.decode("utf-8-sig"))))
    comprobar(len(actual) == 2897 and prev == actual[:len(prev)], "Histórico del sensor")
    horas = [datetime.datetime.fromisoformat(r["fecha_hora"]) for r in actual[-59:]]
    comprobar(all(b-a == datetime.timedelta(minutes=30) for a,b in zip(horas, horas[1:])), "Intervalos DGA")
    comprobar(actual[-1]["fecha_hora"] == "2026-12-31T16:44", "Última hora DGA")
    docs = leer("documentos538_31.json")["documentos"]
    comprobar(len(docs) == 18 and docs[17]["id"] == 2071200009462, "Ficha 538")
    originales = list(csv.DictReader(io.StringIO(sma.decode("utf-8-sig"))))
    nuevas = [r for r in originales if r["documento"].startswith("538/")]
    comprobar(len(originales) == 35120 and len(nuevas) == 504, "Resultados SMA")
    comprobar(all(r["conflicto"] == "0" for r in nuevas), "Conflicto nuevo")
    local = leer("ocd31.json")
    comprobar(len({x["folio"] for x in local}) == len(local) == 6, "Folios del observatorio")
    comprobar(sum(isinstance(x[k], (int, float)) for x in local for k in ("ph","ce","sdt","temp")) == 24, "Lecturas")
    extra = leer("laboratorio31.json")
    comprobar(collections.Counter(x["ambito"] for x in extra["muestras_dga"]) == {"rio":3, "apr":1}, "Matrices DGA")
    comprobar(len(extra["dga_parametros"]) == 128, "Parámetros DGA")
    print("Corte 31/12 verificado. SMA, DGA, DEIS y Observatorio Ciudadano.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--deis", type=Path, help="Copia del HTML de vigilancia publicado el 30/12")
    verificar(p.parse_args().deis)
