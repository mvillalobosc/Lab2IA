"""#1: las cifras de «¿Qué daños no evalúa esta página?» salen de los datos y de los límites que el texto declara."""
import json
import math
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "panel/analisis"))
import danos  # noqa: E402

F = {i: v for i, v, *_ in danos.filas(RAIZ)}


def test_cada_conteo_tiene_su_total_y_no_lo_supera():
    for i, v in F.items():
        assert math.isfinite(v), i
        if re.fullmatch(r"dn_\w+_[ad]", i):
            assert 0 <= v <= F[i + "n"], i


def test_el_ph_cuenta_las_muestras_bajo_el_minimo():
    """El pH no cumple cuando queda bajo 5,5; los metales, cuando superan el límite."""
    assert danos._supera(5.4, 5.5, "<") and not danos._supera(5.6, 5.5, "<")
    assert danos._supera(.21, .20, ">") and not danos._supera(.20, .20, ">")
    assert F["dn_ph_ayl_min"] < 5.5 <= 14


def test_los_limites_del_texto_son_los_del_calculo():
    texto = (RAIZ / "panel/fuentes/plantilla.html").read_text(encoding="utf-8")
    i = texto.index('<article id="met-danos"')
    art = texto[i:texto.index("</article>", i)]
    es = lambda x: f"{x:g}".replace(".", ",")
    for uso, lims in danos.LIMITES.items():
        for _, lim, _ in lims:
            assert es(lim) in art, (uso, lim)


def test_el_informe_61_se_lee_de_su_archivo():
    inf = json.loads((RAIZ / "data/dga_fiscalizacion/IF61_2025.json").read_text(encoding="utf-8"))
    assert F["if61_mn_sf"] == inf["tabla5_mn_mg_L"]["San Francisco"]
    assert abs(F["if61_mn_sf_veces"] - F["if61_mn_sf"] / .20) < 1e-12


def test_bajo_el_limite_de_deteccion_cumple_solo_si_ese_limite_no_supera_la_norma():
    """#120: «< 0,01» cumple un máximo de 0,01 (no lo supera) y cuenta en el total; «< 0,05» frente a 0,01 no se
    sabe y queda fuera. Los valores cuantificados entran siempre."""
    serie = [dict(v=.01, bajo_ld=True), dict(v=.05, bajo_ld=True), dict(v=.03, bajo_ld=False)]
    assert danos._evaluables(serie, .01, ">") == [.01, .03]
    assert sum(danos._supera(v, .01, ">") for v in danos._evaluables(serie, .01, ">")) == 1


def test_cadmio_plomo_zinc_y_niquel_no_superan_el_limite_en_yerba_loca():
    """Yerba Loca no recibe la descarga: el texto lo usa de contraste para estos cuatro metales."""
    for k in ("potable_cd", "potable_pb", "riego_zn", "riego_ni"):
        assert F[f"dn_{k}_yl_d"] == 0, k
