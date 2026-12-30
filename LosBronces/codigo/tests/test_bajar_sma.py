"""#122: los documentos del SNIFA se reconocen por su id, no por su posición en la ficha (que el SNIFA cambia)."""
import hashlib
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "scripts"))
import bajar_sma as B  # noqa: E402

URL = "https://snifa.sma.gob.cl/General/Descargar/{}"


def _archivo(dest, nombre, contenido):
    p = dest / nombre
    p.write_bytes(contenido)
    return dict(archivo=nombre, sha256=hashlib.sha256(contenido).hexdigest())


def test_renumerar_reusa_por_id_y_no_hereda_el_sha_del_numero(tmp_path):
    """El 28-12 el SNIFA movió un documento del 50 al 32: el que era el 32 pasa a ser el 33, y así. Cada archivo
    sigue a su documento; el que se movió no tiene archivo y se baja."""
    previos = [dict(n=32, url=URL.format(100), nombre="carta 16", **_archivo(tmp_path, "32_carta 16.pdf", b"carta")),
               dict(n=33, url=URL.format(101), nombre="adjunto 16", **_archivo(tmp_path, "33_adjunto 16.zip", b"adjunto")),
               dict(n=50, url=URL.format(200), nombre="solicitud", sha256="", archivo="")]
    docs = [dict(n=32, id=200, url=URL.format(200), nombre="solicitud"),
            dict(n=33, id=100, url=URL.format(100), nombre="carta 16"),
            dict(n=34, id=101, url=URL.format(101), nombre="adjunto 16")]
    reusar, bajar, sobrantes, avisos = B.asignar(docs, previos, tmp_path)
    assert reusar == {33: tmp_path / "32_carta 16.pdf", 34: tmp_path / "33_adjunto 16.zip"}
    assert [d["id"] for d in bajar] == [200] and sobrantes == []
    assert len(avisos) == 2 and "era el 32, ahora es el 33" in avisos[0]


def test_un_archivo_cuyo_sha_no_calza_con_el_indice_se_vuelve_a_bajar(tmp_path):
    """En master, los documentos 8, 10, 12 y 14 tenían la URL y el SHA-256 del 20: sus archivos (distintos) no calzan
    con el índice, así que no se confía en ellos, y el archivo viejo sale de las descargas."""
    a20 = _archivo(tmp_path, "20_adjunto.zip", b"veinte")
    previos = [dict(n=8, url=URL.format(20), archivo="08_adjunto.zip", sha256=a20["sha256"]),
               dict(n=20, url=URL.format(20), **a20)]
    (tmp_path / "08_adjunto.zip").write_bytes(b"ocho")
    docs = [dict(n=8, id=8, url=URL.format(8), nombre="adjunto"), dict(n=20, id=20, url=URL.format(20), nombre="adjunto")]
    reusar, bajar, sobrantes, _ = B.asignar(docs, previos, tmp_path)
    assert reusar == {20: tmp_path / "20_adjunto.zip"}
    assert [d["id"] for d in bajar] == [8]
    assert sobrantes == [tmp_path / "08_adjunto.zip"]


def test_el_indice_no_repite_urls_y_cada_sha_es_el_de_su_archivo():
    """Ninguna URL se repite (antes, cuatro documentos apuntaban al 20). Si el archivo está, su SHA-256 es el del índice."""
    docs = json.loads((RAIZ / "data/sma/documentos.json").read_text())["documentos"]
    urls = [d["url"] for d in docs]
    assert len(urls) == len(set(urls))
    for d in docs:
        assert d.get("id") == B.id_doc(d["url"]), d["n"]
        f = RAIZ / "data/sma/descargas" / d.get("archivo", "")
        if d.get("archivo") and f.is_file():
            assert hashlib.sha256(f.read_bytes()).hexdigest() == d["sha256"], d["n"]


# Citas de documentos escritas a mano: número citado → texto que debe tener el nombre de ese documento en el índice.
# Si el SNIFA renumera, este test falla y obliga a corregir la cita (#122).
CITAS = {
    "data/evento.json": {50: "Anexos carta del titular de fecha 22"},
    "panel/analisis/data/observaciones24.json": {46: "Anexos carta 21 de diciembre", 50: "Anexos carta del titular de fecha 22"},
    "panel/analisis/recalcular.py": {50: "Anexos carta del titular de fecha 22", 53: "ANEXOS CARTA ANGLO AMERICAN SUR S.A 23"},
    "panel/analisis/actualizar22.py": {29: "Reporte del titular"},
}


def test_las_citas_escritas_a_mano_apuntan_al_documento_que_dicen():
    docs = {d["n"]: d for d in json.loads((RAIZ / "data/sma/documentos.json").read_text())["documentos"]}
    for archivo, esperado in CITAS.items():
        texto = (RAIZ / archivo).read_text(encoding="utf-8")
        citados = {int(x) for x in re.findall(r"(?:SNIFA|[Dd]ocumento|SNIFA · documento) (\d+)", texto)} - {536}
        assert citados == set(esperado), (archivo, citados)
        for n, nombre in esperado.items():
            assert docs[n]["nombre"].startswith(nombre), (archivo, n, docs[n]["nombre"])


def test_las_mediciones_de_otras_fuentes_citan_el_numero_de_su_url():
    """observaciones24.json guarda la cita («SNIFA 49») y la URL del documento: las dos deben ser el mismo documento."""
    docs = {d["n"]: d["url"] for d in json.loads((RAIZ / "data/sma/documentos.json").read_text())["documentos"]}
    obs = json.loads((RAIZ / "panel/analisis/data/observaciones24.json").read_text(encoding="utf-8"))
    filas = obs if isinstance(obs, list) else next(v for v in obs.values() if isinstance(v, list))
    pares = {(int(m.group(1)), o["url"]) for o in filas if (m := re.fullmatch(r"SNIFA (\d+)", str(o.get("fuente", ""))))}
    assert pares
    for n, url in pares:
        assert docs[n] == url, (n, url, docs[n])


def test_un_sha_que_el_indice_da_a_dos_documentos_no_basta(tmp_path):
    """En master, los documentos 55 y 56 tenían el mismo SHA-256 en el índice (el del 55) aunque sus archivos son
    distintos: el 56 no se puede reconocer por SHA-256 y se baja; el 55 se reutiliza porque su nombre calza."""
    a55 = _archivo(tmp_path, "55_carta complementa.pdf", b"cincuenta y cinco")
    (tmp_path / "56_carta 24.pdf").write_bytes(b"cincuenta y seis")
    previos = [dict(n=55, url=URL.format(55), **a55), dict(n=56, url=URL.format(56), archivo="56_carta 24.pdf", sha256=a55["sha256"])]
    docs = [dict(n=55, id=55, url=URL.format(55), nombre="carta complementa"), dict(n=56, id=56, url=URL.format(56), nombre="carta 24")]
    reusar, bajar, sobrantes, _ = B.asignar(docs, previos, tmp_path)
    assert reusar == {55: tmp_path / "55_carta complementa.pdf"}
    assert [d["id"] for d in bajar] == [56] and sobrantes == [tmp_path / "56_carta 24.pdf"]
