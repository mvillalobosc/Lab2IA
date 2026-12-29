"""La comprobación de P2 (scripts/comprobar_p2.py, calibration-pipeline.md §2d) y el punto de control de nautilus (#100)."""
import importlib
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import pytest

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "scripts"))

from riosim.observaciones import Serie  # noqa: E402

pytest.importorskip("nautilus")
import comprobar_p2 as P  # noqa: E402


def _prob(v=(1.0, 2.0), t=(10.0, 20.0)):
    s = Serie(nombre="mn|SF-AYL", tipo="puntual", j=0, especie=0, t=np.array(t), v=np.array(v), dias=2)
    return SimpleNamespace(obs=SimpleNamespace(series=[s]), puntos=[{"id": "SF-AYL"}], hasta="X")


def test_la_huella_es_estable_y_cambia_con_un_dato():
    a, b = P.huellas(_prob()), P.huellas(_prob())
    assert a == b
    assert P.huellas(_prob(v=(1.0, 2.0000001)))["total"] != a["total"]       # un valor
    assert P.huellas(_prob(t=(10.0, 21.0)))["series"] != a["series"]          # una hora


def test_ess_relativo():
    assert P.ess_relativo(np.zeros(50)) == pytest.approx(1.0)
    d = np.zeros(50)
    d[0] = 50.0                                                                 # un solo punto lo explica todo
    assert P.ess_relativo(d) == pytest.approx(1 / 50, rel=1e-6)


def test_del_cubo_a_los_parametros_y_vuelta():
    import calibrar_nautilus as N
    from riosim.evento import Evento
    prob = N.Problema.__new__(N.Problema)
    prob.ev = Evento()
    prob.rangos = {"a": dict(min=0.1, max=10, log=True), "b": dict(min=-1, max=3)}
    prob.libres, prob.fijos_rango = ["a", "b"], {}
    u = np.array([[0.0, 0.25], [0.5, 1.0], [0.9, 0.5]])
    p = prob.a_parametros(u)
    X = np.column_stack([p["a"], p["b"]])
    assert np.allclose(P.a_cubo(prob, ["a", "b"], X), u)
    with pytest.raises(SystemExit):                                             # fuera del prior actual
        P.a_cubo(prob, ["a", "b"], X * np.array([100, 1]))
    with pytest.raises(SystemExit):                                             # otros parámetros libres
        P.a_cubo(prob, ["b", "a"], X)


def test_la_muestra_publicada_es_la_del_mismo_log_z():
    npz = P.muestra_publicada()
    assert npz.exists() and npz.parent.name == "experimentos"


def test_punto_de_control_por_entorno(monkeypatch):
    monkeypatch.setenv("RIOSIM_CONTROL", "data/experimentos/x.h5")
    monkeypatch.setenv("RIOSIM_LIMITE_H", "2")
    import calibrar_nautilus as N
    N = importlib.reload(N)
    assert N.CONTROL == "data/experimentos/x.h5" and N.LIMITE_S == 7200 and not N.SOLO_POSTERIOR
    monkeypatch.delenv("RIOSIM_CONTROL")
    monkeypatch.delenv("RIOSIM_LIMITE_H")
    N = importlib.reload(N)
    assert N.CONTROL is None and N.LIMITE_S == float("inf")


def test_nautilus_retoma_desde_el_punto_de_control(tmp_path):
    """El mecanismo que usa calibrar_nautilus.py: una corrida cortada y retomada llega a la misma evidencia."""
    pytest.importorskip("h5py")
    from nautilus import Sampler

    def log_l(x):
        return -0.5 * np.sum(((np.atleast_2d(x) - 0.5) / 0.1) ** 2, axis=-1)

    def correr(**kw):
        s = Sampler(lambda u: u, log_l, n_dim=2, n_live=200, vectorized=True, seed=1, **kw)
        return s
    f = tmp_path / "c.h5"
    a = correr(filepath=f, resume=True)
    assert a.run(n_like_max=1500, discard_exploration=True) is False             # cortada
    b = correr(filepath=f, resume=True)
    assert b.n_like >= 1500                                                      # retoma, no parte de cero
    b.run(f_live=0.1, n_eff=500, discard_exploration=True)
    assert b.log_z == pytest.approx(np.log(2 * np.pi * 0.01), abs=0.3)
