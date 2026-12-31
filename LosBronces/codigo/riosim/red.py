"""Transporte 1D de varias especies en una red de tramos de río (árbol).

Ecuación por tramo (A, Q, K constantes en el tramo):

    dc/dt + U dc/dx = K d2c/dx2 - k c ,   U = Q/A

Volúmenes finitos explícitos: advección MUSCL con limitador de van Leer y
dispersión centrada. El término -k c (opcional, por especie, `decaimiento`)
representa la pérdida de metales por precipitación o sorción; se aplica por
separación de operadores después del transporte y la masa perdida se lleva
en el balance. Sin `decaimiento` todas las especies son conservativas.

Caudal: no se especifica por tramo. Cada nodo puede tener un `aporte`
(cabecera o afluente, con caudal y composición) y como máximo una `descarga`.
El caudal de un tramo es la suma de los tramos que llegan a su nodo de origen
más el aporte y la descarga de ese nodo, así que la continuidad se cumple por
construcción. La hidráulica es permanente: la descarga aporta siempre su
caudal hidráulico `Q_hid` (por defecto el máximo de su serie). En cada
instante entra Q(t)·comp(t) y el resto, (Q_hid − Q(t)), entra con la mezcla
del nodo, de modo que no agrega masa. Consecuencia: cuando la descarga real es
menor que Q_hid la dilución queda sobreestimada en un factor
(Q_río + Q_hid)/(Q_río + Q(t)).

Descarga: un pulso {Q, inicio_h, duracion_h, comp} o una serie
{serie: [{inicio_h, fin_h, Q, comp}, ...]}; opcionalmente `factor` (multiplica
todos los caudales de la descarga).

Decaimiento: primer orden sobre el exceso respecto del fondo inicial de cada celda
(c − c_fondo)·e^(−k·dt): representa la remoción del metal aportado por la descarga
(precipitación, sorción) sin agotar el fondo natural, que ya está en equilibrio.

Almacenamiento temporal (#162, Bencala & Walters 1983): un tramo puede traer `almacenamiento`
{alfa (1/h), As_A}: cada celda tiene una zona de agua lenta de área As = As_A·A que intercambia con el cauce,
dc/dt = … + α(c_s − c),  dc_s/dt = α(A/As)(c − c_s). Se aplica por separación de operadores después del
transporte y del decaimiento, con la solución exacta del intercambio (la masa A·c + As·c_s se conserva).
As_A puede ser un número (todas las especies) o {especie: valor}: con valores solo para los metales la zona
representa la sorción reversible en el lecho, y el SO₄ (que no reacciona) pasa sin retención.
La zona parte con el fondo inicial y no decae. Las mediciones son del cauce; la masa de la zona entra en el balance.

Química aguas abajo (#162, opcional, por tramo: `reaccion` {k_co2, k_cu, ph50_cu, n_cu}): en cada salida (cada
`salida_min`) y en esos tramos, (1) el CO₂ en exceso escapa a la atmósfera: el CO₂ disuelto que agregó la descarga
(DIC·α₀(pH) sobre el del fondo) se pierde con constante k_co2 (1/h); la alcalinidad no cambia; (2) el Cu en exceso
sobre el fondo se remueve con k_cu·g(pH), g = 1/(1 + 10^(n_cu·(ph50_cu − pH))): sorción sobre los óxidos de Fe(III) que
precipitan cuando sube el pH (Runkel & Kimball 2002). El pH es el de Evento.ph: con `modelo["quimica"]` (razones
Al y Fe a SO₄ de la descarga, #31) el de la acidez mineral (quimica.ph_mineral, los mismos números); sin ella, solo
carbonatos. Lo perdido entra al balance. Sin `reaccion`, el río no cambia; sin descarga, tampoco (todo actúa sobre
el exceso).

Lote: con `lote = B` los caudales de los aportes, el `factor` de la descarga,
el decaimiento y `fK` (multiplicador de la dispersión) pueden ser vectores de
largo B; se simulan B variantes a la vez (para Montecarlo). El estado tiene
forma (B, especies, celdas).

Conservación exacta: el flujo de masa que entra a un tramo es exactamente la
suma de lo que sale de los tramos que llegan (Q*c de su última celda) más
aporte y descarga. Todos los flujos de un paso se calculan con el estado
anterior, así que el orden de los tramos no importa.

Este archivo y web/riosim.js implementan el mismo algoritmo; el test
tests/test_js.py verifica que den lo mismo.

Una sola copia en Python (#34): la preparación de la red está en `Red` y el bucle de tiempo en
`_nucleo`, una función simple que numba compila. Para leerlo o depurarlo paso a paso, el mismo código
corre sin compilar con NUMBA_DISABLE_JIT=1 y da el mismo resultado bit a bit (más lento).
tests/test_red_referencia.py exige los resultados guardados de varios escenarios y comprueba la
física: balance de masa, sulfato conservativo y río sin cambios cuando no hay descarga.
"""
import bisect

import numpy as np
from numba import njit
from pyproj import Geod

from .quimica import METALES, constants

ESPECIES = ("alk", "dic", "mn", "cu", "so4", "so4d")   # meq/L, mmol/L, mg/L, mg/L, mg/L, mg/L
# so4d: el SO₄ que trajo la descarga (fondo cero). Con él se siguen el Al y el Fe de la descarga, que no se
# transportan, para el pH (riosim/quimica.py, alk_mineral).
GEOD = Geod(ellps="WGS84")
GEOM = dict(aW=4.5, bW=0.5, ah=0.3, bh=0.35)   # Leopold & Maddock, ilustrativo


class ErrorRed(ValueError):
    pass


def _van_leer(r):
    return (r + np.abs(r)) / (1.0 + np.abs(r))


def largo_m(coords, sinuosidad):
    lons, lats = zip(*coords)
    return GEOD.line_length(lons, lats) * sinuosidad


def serie_descarga(d):
    """Normaliza la descarga a (serie, Q_hid). La serie va ordenada y sin traslapes."""
    if "serie" in d:
        s = sorted(d["serie"], key=lambda x: x["inicio_h"])
    else:
        s = [dict(inicio_h=d["inicio_h"], fin_h=d["inicio_h"] + d["duracion_h"], Q=d["Q"], comp=d["comp"])]
    for a, b in zip(s, s[1:]):
        if b["inicio_h"] < a["fin_h"] - 1e-9:
            raise ErrorRed(f"la serie de descarga se traslapa en t = {b['inicio_h']} h")
    # Q de cada intervalo puede ser un vector (una variante por elemento del lote)
    q_max = np.max(np.broadcast_arrays(*[np.asarray(x["Q"], dtype=float) for x in s], np.asarray(d.get("Q", 0.0), dtype=float)), axis=0)
    q_hid = np.asarray(d["Q_hid"], dtype=float) if "Q_hid" in d else q_max
    if np.any(q_max > q_hid + 1e-12):
        raise ErrorRed("Q_hid debe ser mayor o igual que todos los caudales de la serie")
    return s, q_hid


class Red:
    """`modelo` es el mismo diccionario que usa web/riosim.js:

    nodos:   {id: {lon, lat, z?}}
    tramos:  [{id, de, a, coords: [[lon, lat], ...], pendiente?, largo_m?, f_vel?, f_vel_desde?}]
             (f_vel: multiplica la velocidad del tramo; el agua va más rápida y menos profunda. Con f_vel_desde (h),
             solo desde esa hora: antes el tramo lleva su velocidad)
    aportes: {nodo: {Q, comp: {especie: valor}, Q_t?: [[desde_h, Q], ...]}}  (Q_t: caudal escalonado en el tiempo)
    descarga:{nodo, Q, inicio_h, duracion_h, comp} o {nodo, serie, Q_hid?, factor?}
    decaimiento: {especie: k (1/h)}   (un tramo puede traer su propio `decaimiento`, que reemplaza al general)
             un tramo puede traer también `decaimiento_fondo` {especie: k (1/h)}: el fondo mismo se pierde a lo
             largo del tramo (#84). El régimen permanente inicial decae en el tramo y un sumidero −k·c_fondo lo
             mantiene: sin descarga, la red no se mueve de ese fondo.
    reaccion (por tramo): {k_co2: 1/h, k_cu: 1/h, ph50_cu, n_cu (por omisión 2)}; escalares o vectores del lote
    almacenamiento (por tramo): {alfa: 1/h, As_A: área de la zona lenta / área del cauce, o {especie: As_A}};
             escalares o vectores del lote
    sinuosidad, dx, geom (aW, bW, ah, bh, fK), horas, salida_min, cfl, lote
    observar: [[tramo, celda], ...]  -> guarda solo esas celdas (Montecarlo)
    """

    def __init__(self, modelo):
        self.m = modelo
        self.B = int(modelo.get("lote", 1))
        nodos, tramos = modelo["nodos"], modelo["tramos"]
        for t in tramos:
            for k in ("de", "a"):
                if t[k] not in nodos:
                    raise ErrorRed(f"tramo {t['id']}: nodo '{t[k]}' no existe")
        sale = {}
        for t in tramos:
            if t["de"] in sale:
                raise ErrorRed(f"el nodo {t['de']} tiene dos tramos de salida (la red debe ser un árbol)")
            sale[t["de"]] = t
        self.tramos = tramos
        self.llegan = {n: [t for t in tramos if t["a"] == n] for n in nodos}
        self.orden = self._orden()
        d = modelo.get("descarga")
        if d:
            self.serie, q_hid = serie_descarga(d)
            self.f_desc = self._v(d.get("factor", 1.0))
            self.q_hid = self._v(q_hid) * self.f_desc
            # Q_hid escalonado (opcional): [[desde_h, Q_hid], ...]; cada régimen usa el vigente a su inicio
            self.q_hid_t = [(float(h), self._v(q) * self.f_desc) for h, q in d.get("Q_hid_t", [])]
            self.q_serie = [self._v(x["Q"]) * self.f_desc for x in self.serie]
            self.comp_serie = [self._comp(x["comp"]) for x in self.serie]
        else:
            self.serie, self.q_hid_t = [], []
        self.ap = {n: dict(Q=self._v(a["Q"]), c=self._comp(a["comp"]), carga=bool(a.get("carga"))) for n, a in modelo.get("aportes", {}).items()}
        dec = modelo.get("decaimiento", {})
        self.k = np.stack([self._v(dec.get(s, 0.0)) for s in ESPECIES], axis=1) / 3600.0   # (B, ns), 1/s
        # por tramo: el general, salvo las especies que el tramo redefine
        self.k_tramo = {t["id"]: np.stack([self._v(t.get("decaimiento", {}).get(s, dec.get(s, 0.0))) for s in ESPECIES], axis=1) / 3600.0
                        for t in tramos}
        self.kf_tramo = {t["id"]: np.stack([self._v(t.get("decaimiento_fondo", {}).get(s, 0.0)) for s in ESPECIES], axis=1) / 3600.0
                         for t in tramos}
        # almacenamiento temporal por tramo: α (1/s) y As/A, vectores del lote (cero: sin zona)
        self.alm_alfa = {t["id"]: self._v(t.get("almacenamiento", {}).get("alfa", 0.0)) / 3600.0 for t in tramos}
        def _r(t):   # (B, especies): As/A por especie
            r = t.get("almacenamiento", {}).get("As_A", 0.0)
            return np.stack([self._v(r.get(e, 0.0) if isinstance(r, dict) else r) for e in ESPECIES], axis=1)
        self.alm_r = {t["id"]: _r(t) for t in tramos}
        # química aguas abajo por tramo (1/s; pH; pendiente): ceros = sin química
        def _q(t, k, defecto=0.0):
            return self._v(t.get("reaccion", {}).get(k, defecto))
        self.q_kco2 = {t["id"]: _q(t, "k_co2") / 3600.0 for t in tramos}
        self.q_kcu = {t["id"]: _q(t, "k_cu") / 3600.0 for t in tramos}
        self.q_ph50 = {t["id"]: _q(t, "ph50_cu", 7.0) for t in tramos}
        self.q_n = {t["id"]: _q(t, "n_cu", 2.0) for t in tramos}
        # regímenes de caudal: la hidráulica se recalcula en cada cambio de un aporte con Q_t;
        # las concentraciones se conservan al cambiar (cuasi permanente)
        cortes = sorted({float(x[0]) for a in modelo.get("aportes", {}).values() for x in a.get("Q_t", []) if float(x[0]) > 0}
                        | {h for h, _ in self.q_hid_t if h > 0} | {float(t["f_vel_desde"]) for t in tramos if t.get("f_vel_desde", 0) > 0})
        q_hid0 = self.q_hid if d else None
        self.reg_qhid = []
        self.reg_ini = [0.0] + cortes
        self.reg_h, self.reg_Q = [], []
        for t0 in self.reg_ini:
            for n, a in modelo.get("aportes", {}).items():
                q = a["Q"]
                for d_h, qq in a.get("Q_t", []):
                    if float(d_h) <= t0:
                        q = qq
                self.ap[n]["Q"] = self._v(q)
            if d:
                self.q_hid = next((q for h, q in reversed(self.q_hid_t) if h <= t0), q_hid0)
            self.reg_qhid.append(self.q_hid if d else None)
            self._hidraulica(t0)
            self.reg_h.append(self.h)
            self.reg_Q.append({n: a["Q"] for n, a in self.ap.items()})
        if d and self.q_hid_t:   # la descarga de cada tramo de la serie cabe en el Q_hid de los regímenes que toca
            fin = self.reg_ini[1:] + [np.inf]
            for x, q in zip(self.serie, self.q_serie):
                for r, (a, b) in enumerate(zip(self.reg_ini, fin)):
                    if x["inicio_h"] < b and x["fin_h"] > a and np.any(q > self.reg_qhid[r] + 1e-12):
                        raise ErrorRed(f"Q_hid del régimen que empieza en la hora {a:g} es menor que la descarga")
        self._regimen(0)

    def _regimen(self, i):
        self.h = self.reg_h[i]
        if self.reg_qhid and self.reg_qhid[i] is not None:
            self.q_hid = self.reg_qhid[i]
        for n, q in self.reg_Q[i].items():
            self.ap[n]["Q"] = q

    def _v(self, x):
        a = np.asarray(x, dtype=float).reshape(-1)
        if a.size not in (1, self.B):
            raise ErrorRed(f"un parámetro tiene largo {a.size} y el lote es {self.B}")
        return np.broadcast_to(a, (self.B,)).copy()

    def _comp(self, comp):
        """Composición (B, especies); cada valor puede ser escalar o vector del lote."""
        return np.stack([self._v(comp.get(s, 0.0)) for s in ESPECIES], axis=1)

    def _orden(self):
        hecho, orden, pend = set(), [], list(self.tramos)
        while pend:
            listos = [t for t in pend if all(u["id"] in hecho for u in self.llegan[t["de"]])]
            if not listos:
                raise ErrorRed("la red tiene un ciclo: " + ", ".join(t["id"] for t in pend))
            for t in listos:
                orden.append(t)
                hecho.add(t["id"])
                pend.remove(t)
        return orden

    def _hidraulica(self, t0=0.0):
        m, g = self.m, {**GEOM, **self.m.get("geom", {})}
        fK = self._v(g.get("fK", 1.0))
        desc = m.get("descarga")
        self.h = {}
        for t in self.orden:
            n = t["de"]
            Q = sum((self.h[u["id"]]["Q"] for u in self.llegan[n]), np.zeros(self.B))
            if n in self.ap:
                Q = Q + self.ap[n]["Q"]
            if desc and desc["nodo"] == n:
                Q = Q + self.q_hid
            if np.any(Q <= 0):
                raise ErrorRed(f"tramo {t['id']}: caudal nulo (falta un aporte en la cabecera {n})")
            L = t["largo_m"] if "largo_m" in t else largo_m(t["coords"], m.get("sinuosidad", 1.25))
            nx = max(4, int(round(L / m.get("dx", 200.0))))
            dx = L / nx
            if "pendiente" in t:
                S = t["pendiente"]
            else:
                z0, z1 = m["nodos"][t["de"]].get("z"), m["nodos"][t["a"]].get("z")
                S = max((z0 - z1) / L, 1e-4) if z0 is not None and z1 is not None else 1e-3
            W, h = g["aW"] * Q ** g["bW"], g["ah"] * Q ** g["bh"]
            A = W * h
            U = Q / A
            K = fK * 0.011 * U**2 * W**2 / (h * np.sqrt(9.81 * h * S))      # Fischer (1979)
            # después de K: la dispersión la ajusta fK, no la velocidad
            fv = self._v(t.get("f_vel", 1.0) if t0 >= t.get("f_vel_desde", 0.0) else 1.0)
            h, A, U = h / fv, A / fv, U * fv
            self.h[t["id"]] = dict(Q=Q, L=L, nx=nx, dx=dx, S=S, W=W, h=h, A=A, U=U, K=K)

    def _segmento(self, tnow_h):
        if not hasattr(self, "_ini"):
            self._ini = [s["inicio_h"] for s in self.serie]
        i = bisect.bisect_right(self._ini, tnow_h) - 1
        return i if i >= 0 and tnow_h < self.serie[i]["fin_h"] else -1

    def _entrada(self, t, c, seg, fondo=False):
        """Flujo de masa que entra al tramo t, forma (B, especies), y la parte de la descarga.
        fondo=True: un aporte marcado `carga` entra con la composición de la mezcla (diluye, no agrega masa),
        para que el fondo no incluya su carga y la pérdida actúe sobre ella."""
        n = t["de"]
        F = np.zeros((self.B, len(ESPECIES)))
        Qm = np.zeros(self.B)
        for u in self.llegan[n]:
            F += self.h[u["id"]]["Q"][:, None] * c[u["id"]][:, :, -1]
            Qm += self.h[u["id"]]["Q"]
        if n in self.ap:
            a = self.ap[n]
            if fondo and a["carga"]:
                F += a["Q"][:, None] * np.where(Qm[:, None] > 0, F / np.where(Qm > 0, Qm, 1.0)[:, None], 0.0)
            else:
                F += a["Q"][:, None] * a["c"]
            Qm += a["Q"]
        d = self.m.get("descarga")
        Fd = np.zeros_like(F)
        if d and d["nodo"] == n:
            mezcla = np.where(Qm[:, None] > 0, F / np.where(Qm > 0, Qm, 1.0)[:, None], 0.0)
            if seg >= 0:
                q = self.q_serie[seg]
                Fd = q[:, None] * self.comp_serie[seg] + (self.q_hid - q)[:, None] * mezcla
            else:
                Fd = self.q_hid[:, None] * mezcla
        return F + Fd, Fd

    def paso_maximo(self, cfl=0.8):
        """Paso de tiempo más largo que cumple la condición de estabilidad en todo el lote."""
        return float(np.min(self.paso_maximo_miembro(cfl)))

    def paso_maximo_miembro(self, cfl=0.8):
        """Por miembro (B,): el paso más largo que cumple la condición de estabilidad en todos sus tramos y regímenes."""
        return np.min([np.min([cfl / (h["U"] / h["dx"] + 2 * h["K"] / h["dx"] ** 2) for h in hr.values()], axis=0)
                       for hr in self.reg_h], axis=0) * np.ones(self.B)

    def simular(self):
        m = self.m
        cfl = m.get("cfl", 0.8)
        T = m["horas"] * 3600.0
        dt_out = m.get("salida_min", 10) * 60.0
        # El paso de tiempo. Por omisión lo fija el miembro más restrictivo del lote, y si se pasa n_sub se usa ese.
        # Con paso="miembro" (#27), cada miembro usa el suyo: su resultado depende solo de sus parámetros, no de con
        # quiénes comparta lote, y no da subpasos de más (en la posterior de E6, ×2,2 menos trabajo en el núcleo).
        if m.get("paso") == "miembro":
            n_sub_b = np.maximum(1, np.ceil(dt_out / self.paso_maximo_miembro(cfl))).astype(np.int64)
        else:
            n_sub_b = np.full(self.B, m.get("n_sub") or max(1, int(np.ceil(dt_out / self.paso_maximo(cfl)))), np.int64)
        dt_b = dt_out / n_sub_b
        n_sub = int(n_sub_b.max())
        dt = float(dt_b[0]) if np.all(n_sub_b == n_sub_b[0]) else dt_b
        n_out = int(round(T / dt_out))
        ns, B = len(ESPECIES), self.B
        decae = np.stack([np.exp(-self.k_tramo[t["id"]] * dt_b[:, None]) for t in self.orden])   # (tramos, B, ns)
        hay_decaimiento = bool(any(np.any(k > 0) for k in self.k_tramo.values()))
        # intercambio con la zona lenta: la desviación del equilibrio decae con α(1 + A/As) en cada subpaso
        alm_r = np.stack([self.alm_r[t["id"]] for t in self.orden])                       # (tramos, B, especies)
        alm_a = np.stack([self.alm_alfa[t["id"]] for t in self.orden])[:, :, None]
        con_zona = (alm_r > 0) & (alm_a > 0)
        alm_e = np.where(con_zona, np.exp(-alm_a * (1.0 + 1.0 / np.where(con_zona, alm_r, 1.0)) * dt_b[None, :, None]), 1.0)
        alm_r = np.where(con_zona, alm_r, 0.0)
        hay_alm = bool(np.any(con_zona))
        q_kco2 = np.stack([self.q_kco2[t["id"]] for t in self.orden])                    # (tramos, B)
        q_kcu = np.stack([self.q_kcu[t["id"]] for t in self.orden])
        q_ph50 = np.stack([self.q_ph50[t["id"]] for t in self.orden])
        q_n = np.stack([self.q_n[t["id"]] for t in self.orden])
        hay_quim = bool(np.any(q_kco2 > 0) or np.any(q_kcu > 0))
        K1, K2, Kw = constants(float(m.get("temperatura_c", 15.0)))
        qm = m.get("quimica") or {}
        r_al, r_fe = float(qm.get("al", 0.0)), float(qm.get("fe", 0.0))
        mineral = bool(m.get("quimica"))

        # estado inicial: régimen permanente sin descarga (fondo mezclado), uno por régimen de caudal.
        # Se calcula una vez, en Python.
        fondos = []
        for i in range(len(self.reg_ini)):
            self._regimen(i)
            f = {}
            for t in self.orden:
                F, _ = self._entrada(t, f, -1, fondo=True)
                h = self.h[t["id"]]
                f[t["id"]] = np.repeat((F / h["Q"][:, None])[:, :, None], h["nx"], axis=2)
                kf = self.kf_tramo[t["id"]]
                if np.any(kf > 0):     # el fondo se pierde a lo largo del tramo: c(x) = c_entrada·exp(−k·x/U)
                    x = (np.arange(h["nx"]) + 0.5) * h["dx"]
                    f[t["id"]] = f[t["id"]] * np.exp(-kf[:, :, None] * x[None, None, :] / h["U"][:, None, None])
            fondos.append(f)
        self._regimen(0)

        # La red, aplanada en arreglos para el núcleo compilado: los tramos en `orden`, las celdas de
        # todos seguidas (tramo i ocupa [off[i], off[i] + nx[i])).
        orden = self.orden
        nt, R = len(orden), len(self.reg_ini)
        pos = {t["id"]: i for i, t in enumerate(orden)}
        nx = np.array([self.reg_h[0][t["id"]]["nx"] for t in orden], np.int64)
        dx = np.array([self.reg_h[0][t["id"]]["dx"] for t in orden], float)
        off = np.zeros(nt + 1, np.int64)
        off[1:] = np.cumsum(nx)
        hid = {v: np.array([[self.reg_h[r][t["id"]][v] for t in orden] for r in range(R)], float) for v in ("Q", "U", "K", "A")}
        up_ptr, up_idx = [0], []
        for t in orden:
            up_idx += [pos[u["id"]] for u in self.llegan[t["de"]]]
            up_ptr.append(len(up_idx))
        up_ptr, up_idx = np.array(up_ptr, np.int64), np.array(up_idx + [0], np.int64)
        tiene_ap = np.array([t["de"] in self.ap for t in orden])
        ap_Q = np.zeros((R, nt, B))
        ap_c = np.zeros((nt, B, ns))
        for i, t in enumerate(orden):
            if tiene_ap[i]:
                ap_c[i] = self.ap[t["de"]]["c"]
                for r in range(R):
                    ap_Q[r, i] = self.reg_Q[r][t["de"]]
        d = m.get("descarga")
        i_desc = next((i for i, t in enumerate(orden) if d and d["nodo"] == t["de"]), -1)
        nseg = len(self.serie)
        seg_ini = np.array([s["inicio_h"] for s in self.serie] + [0.0], float)
        seg_fin = np.array([s["fin_h"] for s in self.serie] + [0.0], float)
        q_serie = np.array(self.q_serie, float).reshape(nseg, B) if nseg else np.zeros((1, B))
        comp_serie = np.array(self.comp_serie, float).reshape(nseg, B, ns) if nseg else np.zeros((1, B, ns))
        q_hid = np.stack(self.reg_qhid) if d else np.zeros((R, B))   # (R, B): Q_hid por régimen
        terminal = np.array([t["a"] not in {u["de"] for u in self.tramos} for t in orden])
        fondo_flat = np.stack([np.concatenate([fondos[r][t["id"]] for t in orden], axis=2) for r in range(R)])
        c0 = fondo_flat[0].copy()
        kf_flat = np.concatenate([np.repeat(self.kf_tramo[t["id"]][:, :, None], nx[i], axis=2) for i, t in enumerate(orden)], axis=2)
        sumidero = kf_flat[None] * fondo_flat                     # (R, B, ns, celdas): −k_f·c_fondo, por segundo
        hay_sumidero = bool(np.any(kf_flat > 0))

        observar = m.get("observar")
        if observar:
            celdas = np.array([off[pos[o[0]]] + (int(o[1]) if o[1] >= 0 else int(nx[pos[o[0]]]) + int(o[1])) for o in observar], np.int64)
        else:
            celdas = np.arange(off[-1], dtype=np.int64)
        c0d = {t["id"]: c0[:, :, off[i]:off[i + 1]] for i, t in enumerate(orden)}
        masa0 = self.masa(c0d) + (self.masa(c0d, zona=True) if hay_alm else 0.0)
        # especies a transportar (m["especies"], nombres); las demás salen como NaN para que nadie las use por error
        activas = np.array([ESPECIES.index(e) for e in m["especies"]] if m.get("especies") else range(ns), np.int64)
        co2f = (_co2_fondo(fondo_flat, len(orden), nx, off, q_kco2, r_al, r_fe, K1, K2, Kw, mineral, _METALES_NB)
                if hay_quim else np.zeros((1, 1, 1)))
        salida, c, cs, entra, sale, descarga, perdido = _nucleo(
            c0, fondo_flat, nx, dx, off, hid["Q"], hid["U"], hid["K"], hid["A"], up_ptr, up_idx,
            tiene_ap, ap_Q, ap_c, i_desc, nseg, seg_ini, seg_fin, q_serie, comp_serie, q_hid, terminal,
            np.array(self.reg_ini, float), decae, hay_decaimiento or hay_sumidero, sumidero, hay_sumidero, dt_b, n_out, n_sub_b, celdas,
            activas, alm_e, alm_r, hay_alm, q_kco2, q_kcu, q_ph50, q_n, hay_quim, K1, K2, Kw, dt_out,
            mineral, r_al, r_fe, _METALES_NB, co2f)
        if len(activas) < ns:
            fuera = np.setdiff1d(np.arange(ns), activas)
            salida[:, :, fuera] = np.nan
            c[:, fuera] = np.nan
            cs[:, fuera] = np.nan
            for v in (entra, sale, descarga, perdido, masa0):
                v[:, fuera] = np.nan
        # la red queda en el régimen del último paso
        self._regimen(max([r for r in range(R) if (n_out * n_sub - 1) * (dt_out / n_sub) / 3600.0 >= self.reg_ini[r]], default=0))
        cd = {t["id"]: c[:, :, off[i]:off[i + 1]] for i, t in enumerate(orden)}
        masa = self.masa(cd)
        if hay_alm:
            masa = masa + self.masa({t["id"]: cs[:, :, off[i]:off[i + 1]] for i, t in enumerate(orden)}, zona=True)
        balance = dict(entra=entra, sale=sale, descarga=descarga, perdido=perdido, masa0=masa0, masa=masa)
        tiempos = np.arange(n_out + 1) * dt_out / 3600.0
        if observar:
            return tiempos, salida.transpose(0, 3, 1, 2).copy(), dict(dt=dt, balance=balance)   # (nt, npuntos, B, ns)
        campos = {t["id"]: salida[:, :, :, off[i]:off[i + 1]].copy() for i, t in enumerate(orden)}   # (nt, B, ns, nx)
        if "lote" not in m:                                                    # interfaz simple: (nt, ns, nx)
            campos = {k: v[:, 0] for k, v in campos.items()}
            balance = {k: v[0] for k, v in balance.items()}
        return tiempos, campos, dict(dt=dt, balance=balance)

    def masa(self, c, zona=False):
        """Masa en la red por especie (unidad*m3), forma (B, especies). Con zona=True, `c` es la de la zona lenta
        (área As = As_A·A)."""
        f = (lambda t: self.alm_r[t["id"]]) if zona else (lambda t: 1.0)
        return sum(c[t["id"]].sum(axis=2) * f(t) * (self.h[t["id"]]["A"] * self.h[t["id"]]["dx"])[:, None] for t in self.tramos)


def comp_descarga(ph, mn=0.0, cu=0.0, so4=0.0, acidez_extra=0.0, alk=None):
    """Composición de la descarga desde lo que el usuario conoce. Sin `alk`, la acidez es solo la del H+
    libre (10^-pH) más una acidez adicional opcional (meq/L); con `alk`, la alcalinidad que se transporta
    (la de quimica.alk_mineral_meq, que cuenta los metales y el HSO₄⁻). Sin carbonato (DIC = 0).
    Igual que compDescarga en web/riosim.js."""
    a = -(10.0 ** -ph) * 1e3 if alk is None else alk
    return dict(alk=a - acidez_extra, dic=0.0, mn=mn, cu=cu, so4=so4, so4d=so4)


# Constantes de la acidez mineral (quimica.METALES) en un arreglo para numba: masa molar, carga, log β₁..₄, log Ks;
# filas al, fe, cu.
_METALES_NB = np.array([[m_[0], m_[1], *m_[2], m_[3]] for m_ in (METALES["al"], METALES["fe"], METALES["cu"])])


@njit(cache=True)
def _gamma(z, I):
    rI = np.sqrt(I)
    return 10.0 ** (-0.51 * z * z * (rI / (1.0 + rI) - 0.3 * I))


@njit(cache=True)
def _coefs(so4, MET):
    """Lo que depende solo de la fuerza iónica (del SO₄, mg/L), fuera de la búsqueda del pH: γ₁, γ₂, y por metal
    los coeficientes de [M(OH)_j]/[M] = C[k, j]/h^(j+1) y el tope del ion libre [M] ≤ KS[k]·h^z."""
    I = min(0.002 + 4.0 * so4 / 96.06 * 1e-3, 0.5)
    C = np.empty((3, 4))
    KS = np.empty(3)
    for k in range(3):
        z = MET[k, 1]
        gz = _gamma(z, I)
        for jj in range(4):
            C[k, jj] = 10.0 ** MET[k, 2 + jj] * gz / _gamma(z - jj - 1, I)
        KS[k] = 10.0 ** MET[k, 6] / gz
    return _gamma(1.0, I), _gamma(2.0, I), C, KS


@njit(cache=True)
def _alk_h(h, dic, tot, s, K1, K2, Kw, mineral, g1, g2, C, KS, MET):
    """(CO₂ disuelto, Alk*) en mol/L con actividad de H⁺ = h; dic, s (SO₄) y tot (Al, Fe, Cu) en mol/L.
    Con mineral, quimica.alk_mineral; sin, solo carbonatos (quimica.alkalinity). Los mismos números."""
    if not mineral:
        den = h * h + h * K1 + K1 * K2
        return dic * h * h / den, dic * (h * K1 + 2.0 * K1 * K2) / den + Kw / h - h
    co2 = dic / (1.0 + K1 / (h * g1) + K1 * K2 / (h * h * g2))
    a = co2 * (K1 / (h * g1) + 2.0 * K1 * K2 / (h * h * g2)) + Kw / (h * g1) - h / g1
    r = 10.0 ** 1.988 * g2 * h / g1
    a -= s * r / (1.0 + r)
    for k in range(3):
        if tot[k] > 0:
            z = MET[k, 1]
            suma, oh, hp = 1.0, 0.0, h
            for jj in range(4):
                bj = C[k, jj] / hp
                suma += bj
                oh += (jj + 1) * bj
                hp *= h
            libre = min(tot[k] / suma, KS[k] * h ** z)
            a += libre * oh + z * max(tot[k] - libre * suma, 0.0)
    return co2, a


@njit(cache=True)
def _ph_co2(alk_meq, dic_mmol, cu, so4, al, fe, K1, K2, Kw, mineral, MET):
    """(pH, CO₂ disuelto en mmol/L) de una celda, como quimica.ph_mineral (o ph_desde_alk_dic sin acidez mineral):
    Alk*(pH) crece con el pH; se busca la raíz en [0, 14] con regula falsi (Illinois), que converge en ~10 pasos
    donde la bisección usa 60, hasta |ΔpH| < 1e-10."""
    alk, dic = alk_meq * 1e-3, dic_mmol * 1e-3
    tot = (al / MET[0, 0] * 1e-3, fe / MET[1, 0] * 1e-3, cu / MET[2, 0] * 1e-3)
    s = so4 / 96.06 * 1e-3
    g1, g2, C, KS = _coefs(so4, MET)
    a, b = 0.0, 14.0
    fa = _alk_h(1.0, dic, tot, s, K1, K2, Kw, mineral, g1, g2, C, KS, MET)[1] - alk
    fb = _alk_h(1e-14, dic, tot, s, K1, K2, Kw, mineral, g1, g2, C, KS, MET)[1] - alk
    if fa >= 0:
        x = 0.0
    elif fb <= 0:
        x = 14.0
    else:
        lado = 0
        x = 0.5 * (a + b)
        for _ in range(100):
            x = (a * fb - b * fa) / (fb - fa)
            fx = _alk_h(10.0 ** -x, dic, tot, s, K1, K2, Kw, mineral, g1, g2, C, KS, MET)[1] - alk
            if fx < 0:
                a, fa = x, fx
                if lado == -1:
                    fb *= 0.5
                lado = -1
            else:
                b, fb = x, fx
                if lado == 1:
                    fa *= 0.5
                lado = 1
            if b - a < 1e-10 or fx == 0:
                break
    return x, _alk_h(10.0 ** -x, dic, tot, s, K1, K2, Kw, mineral, g1, g2, C, KS, MET)[0] * 1e3


@njit(cache=True)
def _co2_fondo(fondo, nt, nx, off, q_kco2, r_al, r_fe, K1, K2, Kw, mineral, MET):
    """CO₂ disuelto (mmol/L) del fondo de cada celda con reacción, por régimen y miembro: no cambia en la corrida."""
    R, B = fondo.shape[0], fondo.shape[1]
    out = np.zeros((R, B, fondo.shape[3]))
    for r in range(R):
        for b in range(B):
            for i in range(nt):
                if q_kco2[i, b] <= 0:
                    continue
                for o in range(off[i], off[i] + nx[i]):
                    f = fondo[r, b]
                    out[r, b, o] = _ph_co2(f[0, o], f[1, o], f[3, o], f[4, o], r_al * f[5, o], r_fe * f[5, o],
                                           K1, K2, Kw, mineral, MET)[1]
    return out


@njit(cache=True)
def _quimica(st, cu, b, reg, fondo, co2f, nt, nx, off, dx, Ah, q_kco2, q_kcu, q_ph50, q_n, K1, K2, Kw, dt_q, activas,
             perdido, mineral, r_al, r_fe, MET):
    """Escape del CO₂ en exceso y remoción del Cu en exceso según el pH, en los tramos con reacción (ver el módulo).
    Una celda igual a su fondo no tiene exceso: se salta sin calcular su pH."""
    i_alk, i_dic, i_cu, i_so4, i_so4d = 0, 1, 3, 4, 5
    hay_dic = hay_cu = False
    for si in range(activas.shape[0]):
        if activas[si] == i_dic:
            hay_dic = True
        if activas[si] == i_cu:
            hay_cu = True
    for i in range(nt):
        kc, kq = q_kco2[i, b], q_kcu[i, b]
        if kc <= 0 and kq <= 0:
            continue
        V = Ah[reg, i, b] * dx[i]
        ec = 1.0 - np.exp(-kc * dt_q)
        for j in range(nx[i]):
            o = off[i] + j
            alk, dic, cuv, so4, so4d = st[cu, b, i_alk, o], st[cu, b, i_dic, o], st[cu, b, i_cu, o], st[cu, b, i_so4, o], st[cu, b, i_so4d, o]
            if (alk == fondo[reg, b, i_alk, o] and dic == fondo[reg, b, i_dic, o] and cuv == fondo[reg, b, i_cu, o]
                    and so4 == fondo[reg, b, i_so4, o] and so4d == fondo[reg, b, i_so4d, o]):
                continue
            ph, co2 = _ph_co2(alk, dic, cuv, so4, r_al * so4d, r_fe * so4d, K1, K2, Kw, mineral, MET)
            if hay_dic and kc > 0:
                exceso = co2 - co2f[reg, b, o]      # mmol/L
                if exceso > 0:
                    d = exceso * ec
                    st[cu, b, i_dic, o] = dic - d
                    perdido[b, i_dic] += d * V
            if hay_cu and kq > 0:
                f0 = fondo[reg, b, i_cu, o]
                if cuv > f0:
                    g = 1.0 / (1.0 + 10.0 ** (q_n[i, b] * (q_ph50[i, b] - ph)))
                    nuevo = f0 + (cuv - f0) * np.exp(-kq * g * dt_q)
                    st[cu, b, i_cu, o] = nuevo
                    perdido[b, i_cu] += (cuv - nuevo) * V


@njit(cache=True)
def _nucleo(c, fondo, nx, dx, off, Qh, Uh, Kh, Ah, up_ptr, up_idx, tiene_ap, ap_Q, ap_c, i_desc, nseg,
            seg_ini, seg_fin, q_serie, comp_serie, q_hid, terminal, reg_ini, decae, hay_decaimiento,
            sumidero, hay_sumidero, dt, n_out, n_sub, celdas, activas, alm_e, alm_r, hay_alm,
            q_kco2, q_kcu, q_ph50, q_n, hay_quim, K1, K2, Kw, dt_q, mineral, r_al, r_fe, MET, co2f):
    """El bucle de tiempo de Red.simular (numba; sin compilar con NUMBA_DISABLE_JIT=1). Estado c
    (B, especies, celdas de todos los tramos seguidas). Devuelve las
    celdas pedidas en cada salida, el estado final y el balance (entra, sale, descarga, perdido).
    Solo se transportan las especies `activas` (índices): las especies no interactúan en el transporte, así que
    las activas dan lo mismo, bit a bit, que con todas. Las demás quedan en su estado inicial."""
    B, ns, ncel = c.shape
    nt, R, nobs = nx.shape[0], reg_ini.shape[0], celdas.shape[0]
    na = activas.shape[0]
    salida = np.empty((n_out + 1, B, ns, nobs))
    for b in range(B):
        for s in range(ns):
            for j in range(nobs):
                salida[0, b, s, j] = c[b, s, celdas[j]]
    entra = np.zeros((B, ns))
    sale = np.zeros((B, ns))
    descarga = np.zeros((B, ns))
    perdido = np.zeros((B, ns))
    st = np.empty((2, B, ns, ncel))               # dos búferes por miembro: actual y nuevo, alternados
    st[0] = c
    cs = c.copy()                                  # zona lenta del almacenamiento: parte con el fondo inicial
    mx = 0
    for i in range(nt):
        mx = max(mx, nx[i])
    g = np.empty(mx + 4)
    dd = np.empty(mx + 3)
    flujo = np.empty(mx + 1)
    F = np.empty(ns)
    Fd = np.empty(ns)
    # Cada miembro avanza solo, con su paso dt[b] y sus n_sub[b] subpasos por salida (#27). Los miembros no se
    # tocan entre sí, así que con un paso común el resultado es el mismo, bit a bit, que recorrerlos juntos.
    for b in range(B):
        dtb, nsb = dt[b], n_sub[b]
        cu = 0
        reg = 0
        for k in range(n_out * nsb):
            tnow = k * dtb / 3600.0
            seg = -1
            if nseg > 0:
                i0 = np.searchsorted(seg_ini[:nseg], tnow, side="right") - 1
                if i0 >= 0 and tnow < seg_fin[i0]:
                    seg = i0
            while reg + 1 < R and tnow >= reg_ini[reg + 1]:
                reg += 1
            for i in range(nt):
                n, o, dxi = nx[i], off[i], dx[i]
                # flujo de masa que entra al tramo (Red._entrada)
                Qm = 0.0
                for s in range(ns):
                    F[s] = 0.0
                for p in range(up_ptr[i], up_ptr[i + 1]):
                    u = up_idx[p]
                    qu = Qh[reg, u, b]
                    ult = off[u + 1] - 1
                    for s in range(ns):
                        F[s] += qu * st[cu, b, s, ult]
                    Qm += qu
                if tiene_ap[i]:
                    qa = ap_Q[reg, i, b]
                    for s in range(ns):
                        F[s] += qa * ap_c[i, b, s]
                    Qm += qa
                for s in range(ns):
                    Fd[s] = 0.0
                if i == i_desc:
                    for s in range(ns):
                        mezcla = F[s] / Qm if Qm > 0 else 0.0
                        if seg >= 0:
                            q = q_serie[seg, b]
                            Fd[s] = q * comp_serie[seg, b, s] + (q_hid[reg, b] - q) * mezcla
                        else:
                            Fd[s] = q_hid[reg, b] * mezcla
                U, K, A, Q = Uh[reg, i, b], Kh[reg, i, b], Ah[reg, i, b], Qh[reg, i, b]
                for si in range(na):
                    s = activas[si]
                    F_in = F[s] + Fd[s]
                    cg = F_in / Q
                    g[0] = cg
                    g[1] = cg
                    for j in range(n):
                        g[2 + j] = st[cu, b, s, o + j]
                    g[n + 2] = st[cu, b, s, o + n - 1]
                    g[n + 3] = st[cu, b, s, o + n - 1]
                    for j in range(n + 3):
                        dd[j] = g[j + 1] - g[j]
                    for j in range(n + 1):
                        dj, djm = dd[j + 1], dd[j]
                        r = 0.0 if abs(dj) <= 1e-15 else djm / dj
                        vl = (r + abs(r)) / (1.0 + abs(r))
                        cara = g[1 + j] + 0.5 * (1 - U * dtb / dxi) * vl * dj
                        flujo[j] = U * cara - K * dj / dxi
                    flujo[0] = F_in / A                      # entrada exacta (unión conservativa)
                    suma = 0.0
                    for j in range(n):
                        v = st[cu, b, s, o + j] - dtb / dxi * (flujo[j + 1] - flujo[j])
                        if hay_decaimiento:
                            f0 = fondo[reg, b, s, o + j]
                            tras = f0 + (v - f0) * decae[i, b, s]
                            if hay_sumidero:
                                tras -= dtb * sumidero[reg, b, s, o + j]
                            suma += v - tras
                            v = tras
                        if hay_alm and alm_r[i, b, s] > 0:
                            w, e = alm_r[i, b, s], alm_e[i, b, s]
                            z = cs[b, s, o + j]
                            ce = (v + w * z) / (1.0 + w)
                            v = ce + (v - ce) * e
                            cs[b, s, o + j] = ce + (z - ce) * e
                        st[1 - cu, b, s, o + j] = v
                    if hay_decaimiento:
                        perdido[b, s] += suma * (A * dxi)
                    if tiene_ap[i]:
                        entra[b, s] += dtb * ap_Q[reg, i, b] * ap_c[i, b, s]
                    entra[b, s] += dtb * Fd[s]
                    descarga[b, s] += dtb * Fd[s]
            for i in range(nt):
                if terminal[i]:
                    ult = off[i + 1] - 1
                    for si in range(na):
                        s = activas[si]
                        sale[b, s] += dtb * Qh[reg, i, b] * st[cu, b, s, ult]
            cu = 1 - cu                              # el estado nuevo de este miembro pasa a ser el actual
            if hay_quim and (k + 1) % nsb == 0:      # química aguas abajo, una vez por salida (#162)
                _quimica(st, cu, b, reg, fondo, co2f, nt, nx, off, dx, Ah, q_kco2, q_kcu, q_ph50, q_n, K1, K2, Kw, dt_q,
                         activas, perdido, mineral, r_al, r_fe, MET)
            if (k + 1) % nsb == 0:
                t_out = (k + 1) // nsb
                for si in range(na):
                    s = activas[si]
                    for j in range(nobs):
                        salida[t_out, b, s, j] = st[cu, b, s, celdas[j]]
        if cu == 1:
            for si in range(na):
                s = activas[si]
                for j in range(ncel):
                    st[0, b, s, j] = st[1, b, s, j]
    return salida, st[0], cs, entra, sale, descarga, perdido
