"""Evento.serie_descarga salta las horas fuera del intervalo de cada fuente y guarda las composiciones por bloque:
tiene que dar lo mismo, bit a bit, que evaluar cada fuente en cada hora."""
import numpy as np
import pytest

from riosim.evento import ESPECIES, Evento


def lote(ev, n=6, semilla=3):
    rng = np.random.default_rng(semilla)
    p = {}
    for k, r in ev.cfg["rangos"].items():
        lo, hi = float(r["min"]), float(r["max"])
        p[k] = np.exp(rng.uniform(np.log(lo), np.log(hi), n)) if r.get("log") else rng.uniform(lo, hi, n)
    p["fin_descarga_h"] = rng.uniform(2, 20, n)        # bloque cortado (#86): soporte [a, a + L]
    p["cierre_m"], p["cierre_tau_h"] = rng.uniform(.2, 2, n), rng.uniform(20, 400, n)
    return p


def serie_sin_saltos(ev, p):
    """La versión anterior: cada fuente en cada hora, composición recalculada."""
    fuentes = ev.fuentes_descarga(p)
    out = {}
    for h0 in range(int(ev.cfg["horas"])):
        qt, masa, partes = 0.0, {e: 0.0 for e in ESPECIES}, {}
        for fu in fuentes:
            q = np.asarray(fu["q"](float(h0)), float)
            if not np.any(q > 0):
                continue
            s = fu.get("soporte")
            assert not s or not (h0 + 1 <= s[0] or h0 >= s[1]), (fu["nombre"], h0, s)   # nunca fuera del soporte
            qt = qt + q
            partes[fu["nombre"]] = partes.get(fu["nombre"], 0.0) + q
            if "comp_h" in fu and "inicio_h" not in fu:   # residual después del cese (#166): su propia composición
                comp = fu["comp_h"](float(h0))
            elif "comp_h" in fu:
                a, b = fu["inicio_h"], fu["fin_h"]
                comp = ev.comp_agua(ev.composicion_interpolada(fu["tipo"], (max(h0, a) + min(h0 + 1, b)) / 2))
            else:
                comp = fu["comp"]
            for e in ESPECIES:
                masa[e] = masa[e] + q * comp[e]
        if partes:
            qt = np.asarray(qt, float)
            seguro = np.where(qt > 0, qt, 1.0)
            out[float(h0)] = (qt, {e: np.asarray(masa[e], float) / seguro for e in ESPECIES}, partes)
    return out


@pytest.mark.parametrize("semilla", [3, 4])
def test_igual_bit_a_bit_que_sin_saltar_horas(semilla):
    ev = Evento()
    p = lote(ev, semilla=semilla)
    ref = serie_sin_saltos(ev, p)
    for _ in range(2):                                   # la segunda vez, con las composiciones ya guardadas
        s = ev.serie_descarga(p)
        assert [b["inicio_h"] for b in s] == list(ref)
        for b in s:
            q, comp, partes = ref[b["inicio_h"]]
            assert np.array_equal(b["Q"], q)
            assert all(np.array_equal(b["comp"][e], comp[e]) for e in ESPECIES)
            assert partes.keys() == b["partes"].keys() and all(np.array_equal(partes[k], b["partes"][k]) for k in partes)
