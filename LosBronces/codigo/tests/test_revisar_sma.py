"""scripts/revisar_sma.py: avisa cuando la descarga informada sigue, cambia de tasa o para (#114)."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import revisar_sma as R  # noqa: E402


def balance(doc, tasas, desde=22):
    return [dict(inicio=f"2026-12-{d:02d}T14:00", fin=f"2026-12-{d + 1:02d}T14:00", resumen="0", documento=str(doc),
                 descarga_sf=str(q), descarga_pls="", comentario="") for d, q in zip(range(desde, desde + len(tasas)), tasas)]


def muestra(fecha, punto="RM-LA", v="1.2"):
    return dict(punto=punto, fecha=fecha, parametro="mn", grupo="laboratorio", valor=v)


CFG = {"continuar_descarga": {"nota": "supuesto"}}
DOCS = {64: dict(fecha="27-12-2026", nombre="balance")}


@pytest.mark.parametrize("nuevas, codigo, texto", [
    ([1, 1], 2, "sigue a 1 L/s"),
    ([1, 0], 3, "PARÓ"),
    ([1, 2], 3, "cambió de 1 a 2"),
])
def test_avisa_si_la_descarga_sigue_cambia_o_para(capsys, nuevas, codigo, texto):
    antes = balance(64, [1] * 5)
    ahora = balance(65, [1] * 5 + nuevas)
    docs = {**DOCS, 65: dict(fecha="29-12-2026", nombre="balance")}
    assert R.resumen(antes, ahora, [], [], DOCS, docs, CFG) == codigo
    salida = capsys.readouterr().out
    assert texto in salida and "65" in salida
    assert "2026-12-27T14:00 → 2026-12-28T14:00" in salida      # solo los intervalos después del balance anterior
    assert "2026-12-26T14:00 → 2026-12-27T14:00" not in salida


def test_sin_nada_nuevo_sale_con_cero(capsys):
    b, m = balance(64, [1] * 5), [muestra("2026-12-27")]
    assert R.resumen(b, b, m, m, DOCS, DOCS, CFG) == 0
    assert "Sin documentos nuevos" in capsys.readouterr().out


def test_informa_los_dias_nuevos_de_muestras(capsys):
    b = balance(64, [1] * 5)
    assert R.resumen(b, b, [muestra("2026-12-27")], [muestra("2026-12-27"), muestra("2026-12-28", v="1.31"),
                                                    muestra("2026-12-28", "SF-VTO", "2.2")], DOCS, DOCS, CFG) == 2
    salida = capsys.readouterr().out
    assert "2026-12-28: SF-VTO 2.2, RM-LA 1.31" in salida and "llega al 2026-12-27" in salida


def test_un_documento_renumerado_no_es_nuevo_pero_se_avisa(capsys):
    """#122: el SNIFA movió un documento y corrió los demás. Por URL no hay nada nuevo, pero los números cambiaron."""
    u = "https://snifa.sma.gob.cl/General/Descargar/{}".format
    antes = {32: dict(fecha="16-12-2026", nombre="carta", url=u(1)), 50: dict(fecha="16-12-2026", nombre="solicitud", url=u(2))}
    ahora = {32: dict(fecha="16-12-2026", nombre="solicitud", url=u(2)), 33: dict(fecha="16-12-2026", nombre="carta", url=u(1))}
    b = balance(64, [1] * 5)
    assert R.resumen(b, b, [], [], antes, ahora, CFG) == 2
    out = capsys.readouterr().out
    assert "Sin documentos nuevos" in out and "renumeró 2 documentos" in out and "32 →  33" in out


def test_lista_los_informes_dga_que_faltan(capsys):
    est = lambda f: {"fecha": f, "hora": "10:00", "nombre": "x", "corto": "x"}
    guardado = {"informes": [{"numero": "424/26", "estaciones": [est("17-12-2026")]}]}
    catalogo = {"informes": guardado["informes"] + [
        {"numero": "431/26", "fechaEmision": "28-12-2026", "tipoMuestra": "INCIDENCIA AMBIENTAL",
         "estaciones": [est("21-12-2026"), est("21-12-2026")]}]}
    assert R.informes_dga_nuevos(catalogo, guardado) == 2
    texto = capsys.readouterr().out
    assert "431/26" in texto and "21-12-2026" in texto and "424/26" not in texto
    assert R.informes_dga_nuevos(guardado, guardado) == 0


def test_los_documentos_de_la_ficha_538_se_citan_con_su_ficha(capsys):
    """#163: el monitoreo diario siguió en la ficha 538; su documento 16 no es el 16 de la 536."""
    b = balance(64, [1] * 5)
    antes = {"64": dict(fecha="27-12-2026", nombre="balance", url="u64")}
    ahora = {**antes, "538-16": dict(fecha="29-12-2026", nombre="Adjunto informe carta 29 de diciembre", url="u538")}
    assert R.resumen(b, b, [], [], antes, ahora, CFG) == 2
    assert "538-16 29-12-2026  Adjunto informe" in capsys.readouterr().out


def test_el_ultimo_balance_es_el_de_la_ficha_mas_reciente():
    viejo = balance(68, [1] * 3)
    nuevo = [dict(r, ficha="538") for r in balance(5, [1] * 4)]
    clave, filas = R.ultimo_balance(viejo + nuevo)
    assert clave == "538-5" and len(filas) == 4
    assert R.ultimo_balance(viejo)[0] == "68"
