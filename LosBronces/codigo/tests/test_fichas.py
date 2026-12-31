"""riosim/fichas.py: dos fichas del SNIFA, cada una con su numeración (#163)."""
from pathlib import Path

from riosim.fichas import FICHAS, clave_doc, ficha_de, orden_doc, rutas


def test_la_536_conserva_sus_rutas_y_la_538_tiene_las_suyas():
    assert rutas(Path("r"), 536) == (Path("r/data/sma/documentos.json"), Path("r/data/sma/descargas"))
    assert rutas(Path("r"), 538) == (Path("r/data/sma/documentos_538.json"), Path("r/data/sma/descargas_538"))


def test_un_numero_solo_es_unico_dentro_de_su_ficha():
    assert clave_doc(536, 16) == "16" and clave_doc(538, "16") == "538-16"
    assert orden_doc(538, 1) > orden_doc(536, 71)
    assert ficha_de({"documento": "64"}) == 536 and ficha_de({"ficha": "538"}) == 538
    assert FICHAS[0] == 536
