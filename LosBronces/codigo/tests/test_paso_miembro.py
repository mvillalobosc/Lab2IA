"""Paso de tiempo propio de cada miembro (#27, Red con paso="miembro")."""
import sys
from pathlib import Path

import numpy as np
import pytest

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI / "referencias"))

from casos_red import CASOS, serie  # noqa: E402
from conftest import modelo_maipo  # noqa: E402
from riosim.red import Red  # noqa: E402

LOTES = [k for k, v in CASOS.items() if v.get("lote")]


def _uno(m, b):
    """El modelo con solo el miembro b del lote."""
    import copy
    B = m["lote"]
    r = copy.deepcopy(m)
    r["lote"] = 1

    def corta(x):
        if isinstance(x, np.ndarray) and x.shape[:1] == (B,):
            return x[b:b + 1]
        if isinstance(x, dict):
            return {k: corta(v) for k, v in x.items()}
        if isinstance(x, list):
            return [corta(v) for v in x]
        return x
    return corta(r)


@pytest.mark.parametrize("caso", LOTES)
def test_cada_miembro_da_lo_mismo_solo_que_en_lote(caso):
    m = dict(serie(modelo_maipo, **CASOS[caso]), paso="miembro")
    t, c, info = Red(m).simular()
    pasos = Red(m).paso_maximo_miembro()
    assert len(set(np.ceil(600.0 / pasos))) > 1, "el caso debe tener miembros con pasos distintos"
    for b in range(m["lote"]):
        t1, c1, info1 = Red(_uno(m, b)).simular()
        assert np.array_equal(t, t1)
        if isinstance(c, dict):
            for k in c:
                assert np.array_equal(c[k][:, b], c1[k][:, 0]), (caso, b, k)
        else:
            assert np.array_equal(c[:, :, b], c1[:, :, 0]), (caso, b)
        for k in ("entra", "sale", "perdido"):
            assert np.array_equal(info["balance"][k][b], info1["balance"][k][0])


@pytest.mark.parametrize("caso", [k for k in LOTES if not CASOS[k].get("q_t")])
def test_con_paso_propio_el_balance_cierra(caso):
    # con cambios de régimen de caudal (q_t) el balance no cierra tampoco con paso común: la masa final se mide con
    # el área del último régimen. No es de este cambio.
    m = dict(serie(modelo_maipo, **CASOS[caso]), paso="miembro")
    _, _, info = Red(m).simular()
    b = info["balance"]
    assert np.allclose(b["entra"] - b["sale"] - b["perdido"], b["masa"] - b["masa0"], rtol=1e-9, atol=1e-6)


@pytest.mark.parametrize("caso", LOTES)
def test_paso_propio_frente_a_paso_comun(caso):
    """El paso propio, más largo pero estable, da casi lo mismo que el común: el cambio es error numérico del
    esquema, mucho menor que el error del modelo (σ de las series ~×1,3–×2)."""
    base = serie(modelo_maipo, **CASOS[caso])
    _, cm, _ = Red(dict(base, paso="miembro")).simular()
    _, cl, _ = Red(base).simular()
    a = np.concatenate([v.ravel() for v in cm.values()]) if isinstance(cm, dict) else cm.ravel()
    z = np.concatenate([v.ravel() for v in cl.values()]) if isinstance(cl, dict) else cl.ravel()
    escala = np.abs(z).max()
    assert np.max(np.abs(a - z)) <= 0.05 * escala
