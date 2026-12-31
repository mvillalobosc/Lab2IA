"""Verificación del modelo de red. Los escenarios 'Cajón' y 'Lampa' de la
versión 1 quedan aquí como casos de prueba."""
import numpy as np
import pytest

from riosim.red import ESPECIES, ErrorRed, Red, comp_descarga
from riosim.quimica import ph_desde_alk_dic


@pytest.mark.parametrize("nodo", ["MA-1", "LA-1"])   # Cajón del Maipo, Estero Lampa
def test_balance_de_masa_exacto(maipo, nodo):
    red = Red(maipo(nodo))
    _, _, info = red.simular()
    b = info["balance"]
    # masa final = inicial + lo que entró - lo que salió, para cada especie
    err = b["masa"] - (b["masa0"] + b["entra"] - b["sale"])
    escala = np.maximum(np.abs(b["masa0"]) + np.abs(b["entra"]), 1.0)
    assert np.all(np.abs(err) / escala < 1e-10), dict(zip(ESPECIES, err))
    # el Mn (fondo cero) que entró es exactamente el del derrame
    i = ESPECIES.index("mn")
    assert b["descarga"][i] == pytest.approx(0.01 * 600 * 500.0, rel=1e-9)


def test_continuidad_de_caudal(maipo):
    red = Red(maipo("MA-1"))
    for t in red.tramos:
        n = t["de"]
        esperado = sum(red.h[u["id"]]["Q"] for u in red.llegan[n]) \
            + red.m["aportes"].get(n, {}).get("Q", 0) + (0.01 if n == "MA-1" else 0)
        assert red.h[t["id"]]["Q"] == pytest.approx(esperado)


def test_cajon_el_ph_se_recupera_aguas_abajo(maipo):
    """La pluma se diluye: el pH mínimo sube de MA-2 a MA-5."""
    red = Red(maipo("MA-1"))
    _, c, _ = red.simular()
    a, d = ESPECIES.index("alk"), ESPECIES.index("dic")
    def ph_min(tramo, celda):
        return ph_desde_alk_dic(c[tramo][:, a, celda], c[tramo][:, d, celda]).min()
    minimos = [ph_min("maipo-2", 0), ph_min("maipo-3", 0), ph_min("maipo-5", 0), ph_min("maipo-8", 0)]
    assert minimos[0] < 6.5                       # el derrame sí afecta
    assert all(x < y for x, y in zip(minimos, minimos[1:]))


def test_pulso_contra_solucion_analitica():
    """Un pulso corto en un tramo uniforme llega a x con tiempo medio x/U y
    varianza temporal 2Kx/U^3 (advección-dispersión con fuente instantánea)."""
    lon0, lat0 = -70.5, -33.4
    lon1 = lon0 + 0.5                              # ~46 km
    m = dict(nodos={"A": dict(lon=lon0, lat=lat0), "B": dict(lon=lon1, lat=lat0)},
             tramos=[dict(id="t", de="A", a="B", pendiente=0.004, coords=[[lon0, lat0], [lon1, lat0]])],
             sinuosidad=1.0, dx=100.0, horas=14, salida_min=2,
             aportes={"A": dict(Q=20.0, comp={})},
             descarga=dict(nodo="A", Q=0.001, inicio_h=0, duracion_h=0.05, comp=dict(mn=1e5)))
    red = Red(m)
    t, c, _ = red.simular()
    h = red.h["t"]
    i = int(30_000 / h["dx"])                      # punto a ~30 km
    x = (i + 0.5) * h["dx"]
    s = c["t"][:, ESPECIES.index("mn"), i]
    ts = t * 3600 - 0.5 * 0.05 * 3600              # centro del pulso
    media = (ts * s).sum() / s.sum()
    var = ((ts - media) ** 2 * s).sum() / s.sum()
    assert media == pytest.approx(x / h["U"], rel=0.02)
    assert var == pytest.approx(2 * h["K"] * x / h["U"] ** 3, rel=0.25)


def test_errores_de_topologia(maipo):
    m = maipo("MA-1")
    m["tramos"][0]["a"] = "NO-EXISTE"
    with pytest.raises(ErrorRed, match="no existe"):
        Red(m)
    m = maipo("MA-1")
    m["tramos"].append(dict(id="vuelta", de="MAR", a="MA-1", pendiente=0.001,
                            coords=[[-71.6, -33.6], [-70.3, -33.6]]))
    with pytest.raises(ErrorRed, match="ciclo"):
        Red(m)


def test_cabecera_sin_aporte(maipo):
    m = maipo("MA-1")
    del m["aportes"]["AN-1"]
    with pytest.raises(ErrorRed, match="caudal nulo"):
        Red(m)


def _modelo_serie(maipo, lote=None):
    m = dict(maipo("MA-1"), horas=12)
    m["descarga"] = dict(nodo=m["descarga"]["nodo"], serie=[
        dict(inicio_h=0.5, fin_h=1.5, Q=0.05, comp=comp_descarga(3.0, mn=900, cu=500, so4=4000)),
        dict(inicio_h=1.5, fin_h=3.0, Q=0.2, comp=comp_descarga(5.0, mn=1400, cu=600, so4=8000))])
    m["decaimiento"] = dict(mn=0.05, cu=0.3)
    if lote:
        m["lote"] = lote
    return m


def test_balance_con_serie_y_decaimiento(maipo):
    """entra − sale − perdido = Δmasa, por especie, con descarga variable y pérdida."""
    red = Red(_modelo_serie(maipo))
    _, _, info = red.simular()
    b = info["balance"]
    lhs = b["entra"] - b["sale"] - b["perdido"]
    assert np.allclose(lhs, b["masa"] - b["masa0"], rtol=1e-9, atol=1e-6)
    i = ESPECIES.index("cu")
    assert b["perdido"][i] > 0 and b["perdido"][ESPECIES.index("so4")] == 0


def test_sin_descarga_el_fondo_no_decae(maipo):
    """La pérdida actúa sobre el exceso: sin descarga el fondo mezclado queda igual y no se pierde masa."""
    m = _modelo_serie(maipo)
    m["descarga"] = None
    t, h, info = Red(m).simular()
    for x in h.values():
        assert np.allclose(x, x[:1], rtol=1e-12, atol=1e-12)
    assert np.all(info["balance"]["perdido"] == 0)


def test_lote_igual_a_corridas_individuales(maipo):
    """Montecarlo vectorizado: cada variante del lote da lo mismo que corrida sola con el mismo dt."""
    qs, fs, ks = [30.0, 40.0, 55.0], [0.7, 1.0, 1.6], [0.0, 0.05, 0.2]
    base = _modelo_serie(maipo)
    cab = next(n for n, a in base["aportes"].items() if a["Q"] == 40)

    def variante(q, f, k, lote):
        m = _modelo_serie(maipo, lote=lote)
        m["aportes"] = {n: dict(a) for n, a in m["aportes"].items()}
        m["aportes"][cab]["Q"] = q
        m["descarga"]["factor"] = f
        m["decaimiento"] = dict(mn=k)
        return m

    def dt_estable(m):
        return min(float(np.min(0.8 / (h["U"] / h["dx"] + 2 * h["K"] / h["dx"] ** 2))) for h in Red(m).h.values())

    m = variante(qs, fs, ks, 3)
    _, c, _ = Red(m).simular()
    dt_lote = dt_estable(m)
    for j in range(3):
        mj = variante([qs[j]], [fs[j]], [ks[j]], 1)
        mj["cfl"] = 0.8 * dt_lote / dt_estable(mj)        # mismo paso de tiempo que el lote
        _, cj, _ = Red(mj).simular()
        for k in c:
            assert np.allclose(cj[k][:, 0], c[k][:, j], rtol=1e-9, atol=1e-12), (j, k)


def _tramo_uniforme(**tramo):
    lon0, lat0 = -70.5, -33.4
    lon1 = lon0 + 0.2                              # ~18 km
    return dict(nodos={"A": dict(lon=lon0, lat=lat0), "B": dict(lon=lon1, lat=lat0)},
                tramos=[dict(id="t", de="A", a="B", pendiente=0.004, coords=[[lon0, lat0], [lon1, lat0]], **tramo)],
                sinuosidad=1.0, dx=100.0, horas=8, salida_min=10,
                aportes={"A": dict(Q=10.0, comp=dict(cu=1.0, mn=0.3))})


def test_fondo_que_se_pierde_queda_quieto_sin_descarga():
    """Con decaimiento_fondo (#84) el fondo decae como exp(−k·x/U) y, sin descarga, el sumidero lo mantiene."""
    red = Red(_tramo_uniforme(decaimiento_fondo=dict(cu=0.5)))
    t, c, _ = red.simular()
    h = red.h["t"]
    cu, mn = c["t"][:, ESPECIES.index("cu")], c["t"][:, ESPECIES.index("mn")]
    x = (np.arange(h["nx"]) + 0.5) * h["dx"]
    assert cu[0] == pytest.approx(np.exp(-0.5 / 3600 * x / h["U"]), rel=1e-9)
    # la red casi no se mueve de ese fondo: el perfil inicial es el exponencial exacto y el esquema lo transporta
    # discretizado (con k = 0,5 /h, el fondo baja ×12 en el tramo y la deriva queda bajo 1 %)
    assert cu[-1] == pytest.approx(cu[0], rel=1e-2)
    assert mn[-1] == pytest.approx(0.3, rel=1e-9)            # las demás especies, sin cambio
    assert cu[0, -1] < 0.9                                    # y el fondo sí bajó


def test_sin_decaimiento_fondo_nada_cambia():
    """Sin la clave, el resultado es exactamente el de antes."""
    _, a, _ = Red(_tramo_uniforme()).simular()
    _, b, _ = Red(_tramo_uniforme(decaimiento_fondo={})).simular()
    assert np.array_equal(a["t"], b["t"])


def test_transportar_solo_algunas_especies_da_lo_mismo_bit_a_bit(maipo):
    """#28: las especies no interactúan en el transporte; con m["especies"] las pedidas salen idénticas a las de
    una corrida con todas (con decaimiento por tramo incluido) y las demás salen como NaN, no con un valor viejo."""
    from riosim.red import ESPECIES
    m = maipo("MA-1", horas=12)
    m["descarga"]["comp"].update(cu=40.0, so4=900.0)
    m["decaimiento"] = dict(mn=0.05, cu=0.02)
    t1, c1, i1 = Red(m).simular()
    t2, c2, i2 = Red(dict(m, especies=("mn", "so4"))).simular()
    sel = [ESPECIES.index(e) for e in ("mn", "so4")]
    fuera = [k for k in range(len(ESPECIES)) if k not in sel]
    assert np.array_equal(t1, t2)
    for k in c1:
        assert np.array_equal(c1[k][:, sel], c2[k][:, sel]), k
        assert np.isnan(c2[k][:, fuera]).all(), k
    for v in ("entra", "sale", "descarga", "perdido", "masa0", "masa"):
        assert np.array_equal(i1["balance"][v][sel], i2["balance"][v][sel]), v
        assert np.isnan(i2["balance"][v][fuera]).all(), v


def test_almacenamiento_conserva_masa_y_alarga_el_pulso(maipo):
    """Con zona lenta (#162): entra − sale − perdido = Δmasa (cauce + zona), y en el último tramo el pulso llega más
    bajo y su masa se reparte en más tiempo; sin descarga, el río no se mueve del fondo."""
    m = _modelo_serie(maipo)
    con = dict(m, tramos=[dict(t, almacenamiento=dict(alfa=0.5, As_A=0.5)) for t in m["tramos"]])
    t, c0, _ = Red(m).simular()
    _, c1, info = Red(con).simular()
    b = info["balance"]
    assert np.allclose(b["entra"] - b["sale"] - b["perdido"], b["masa"] - b["masa0"], rtol=1e-9, atol=1e-6)
    i = ESPECIES.index("so4")
    ult = next(t["id"] for t in m["tramos"] if t["de"] == m["descarga"]["nodo"])   # el tramo que recibe la descarga
    s0, s1 = c0[ult][:, i, -1] - c0[ult][0, i, -1], c1[ult][:, i, -1] - c1[ult][0, i, -1]
    assert s1.max() < s0.max()
    ancho = lambda s: np.ptp(t[s >= 0.1 * s.max()])   # noqa: E731
    assert ancho(s1) > ancho(s0)
    sin = dict(con, descarga=None)
    _, cs, _ = Red(sin).simular()
    for k, v in cs.items():
        assert np.allclose(v, v[:1], rtol=1e-12, atol=1e-12), k


def test_almacenamiento_solo_metales_no_toca_el_sulfato(maipo):
    """Zona solo para Mn y Cu (sorción reversible): el SO₄ sale igual que sin zona, el Mn no, y la masa se conserva."""
    m = _modelo_serie(maipo)
    con = dict(m, tramos=[dict(t, almacenamiento=dict(alfa=0.5, As_A=dict(mn=1.0, cu=1.0))) for t in m["tramos"]])
    _, c0, _ = Red(m).simular()
    _, c1, info = Red(con).simular()
    b = info["balance"]
    assert np.allclose(b["entra"] - b["sale"] - b["perdido"], b["masa"] - b["masa0"], rtol=1e-9, atol=1e-6)
    i, j = ESPECIES.index("so4"), ESPECIES.index("mn")
    for k in c0:
        assert np.array_equal(c0[k][:, i], c1[k][:, i]), k
    assert any(not np.allclose(c0[k][:, j], c1[k][:, j]) for k in c0)


def test_quimica_aguas_abajo(maipo):
    """Química aguas abajo (#162): balance con lo perdido (DIC y Cu), sin descarga el río no cambia, el CO₂ que escapa
    sube el pH respecto de sin química, y el Cu se remueve (más con un ph50 más bajo); el SO₄ no cambia."""
    from riosim.quimica import ph_desde_alk_dic
    m = _modelo_serie(maipo)
    m["decaimiento"] = {}
    q = lambda **k: dict(m, tramos=[dict(t, reaccion=k) for t in m["tramos"]])   # noqa: E731
    t, c0, _ = Red(m).simular()
    _, c1, info = Red(q(k_co2=1.0, k_cu=1.0, ph50_cu=7.5)).simular()
    _, c2, _ = Red(q(k_co2=1.0, k_cu=1.0, ph50_cu=5.0)).simular()
    b = info["balance"]
    assert np.allclose(b["entra"] - b["sale"] - b["perdido"], b["masa"] - b["masa0"], rtol=1e-9, atol=1e-6)
    iA, iD, iC, iS = (ESPECIES.index(e) for e in ("alk", "dic", "cu", "so4"))
    assert b["perdido"][iD] > 0 and b["perdido"][iC] > 0 and b["perdido"][iS] == 0
    ult = next(t_["id"] for t_ in m["tramos"] if t_["de"] == m["descarga"]["nodo"])
    for k in c0:
        assert np.array_equal(c0[k][:, iS], c1[k][:, iS]) and np.array_equal(c0[k][:, iA], c1[k][:, iA]), k
    ph0 = ph_desde_alk_dic(c0[ult][:, iA, -1], c0[ult][:, iD, -1])
    ph1 = ph_desde_alk_dic(c1[ult][:, iA, -1], c1[ult][:, iD, -1])
    assert np.all(ph1 >= ph0 - 1e-6) and np.max(ph1 - ph0) > 1e-3   # 1e-6: el limitador de van Leer no es lineal
    cu0, cu1, cu2 = (x[ult][:, iC, -1].sum() for x in (c0, c1, c2))
    assert cu2 < cu1 < cu0
    _, cs, _ = Red(dict(q(k_co2=1.0, k_cu=1.0, ph50_cu=5.0), descarga=None)).simular()
    for k, v in cs.items():
        assert np.allclose(v, v[:1], rtol=1e-12, atol=1e-12), k
