"""¿Cambió la verosimilitud de P2 con los datos y el código actuales? (calibration-pipeline.md §2d, paso 1)

Recalcula log L para K puntos de la muestra de nautilus de la calibración publicada y los compara con el log L
guardado. Mide la verosimilitud completa: series, caudales y descarga hasta la última observación, y el código. Si
nada cambió, la diferencia es exactamente cero y basta P6 (+ P7, P8). Si cambió, estima cuánto queda de la muestra
al repesarla (tamaño efectivo relativo), que es lo que decide entre la actualización incremental (#110, planeada) y
un P2 completo.

    python scripts/comprobar_p2.py                          # contra la calibración publicada, K = 64
    python scripts/comprobar_p2.py --muestra data/experimentos/E6_corte_canales.npz --k 128

Sale con 0 si la verosimilitud no cambió, 2 si cambió y 1 ante un error (opciones del objetivo distintas, etc.).
Usa pocos núcleos (RIOSIM_NUCLEOS) y tarda segundos: unas K simulaciones de ~1,2 s de CPU cada una.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
sys.path.insert(0, str(RAIZ / "scripts"))

import calibrar_nautilus as N  # noqa: E402
from riosim.evento import Evento  # noqa: E402

# las opciones del objetivo que cambian la verosimilitud (calibrar_nautilus.py → meta["objetivo"])
OPCIONES = {"abajo": "ABAJO", "residual_dias": "RESIDUAL_DIAS", "residual_m": "RESIDUAL_M", "k_abajo": "K_ABAJO",
            "pendiente": "PENDIENTE", "dga_lab": "DGA_LAB", "sin_prensa": "SIN_PRENSA", "corte": "CORTE",
            "canales": "CANALES", "cierre": "CIERRE"}


def _canon(x):
    """Una forma estable de x para la huella: arreglos por sus bytes en float64, tuplas y listas recorridas."""
    if isinstance(x, np.ndarray):
        a = np.ascontiguousarray(x, dtype=float) if x.dtype.kind in "fiub" else x.astype(str)
        return ["nd", list(a.shape), hashlib.sha256(a.tobytes()).hexdigest()]
    if isinstance(x, (list, tuple)):
        return [_canon(v) for v in x]
    if isinstance(x, (np.floating, float)):
        return float(x).hex()
    if isinstance(x, (np.integer, int, bool, np.bool_)):
        return int(x)
    return str(x)


def huella_serie(s) -> str:
    campos = (s.nombre, s.tipo, s.j, s.especie, s.t, s.v, s.dias, s.entra, s.grupo, s.filas, s.sigma, s.cov)
    return hashlib.sha256(json.dumps(_canon(list(campos))).encode()).hexdigest()[:16]


def huellas(prob) -> dict:
    """Huella de cada serie de P2 y del conjunto (series, puntos simulados y nodo de corte)."""
    por_serie = {s.nombre: huella_serie(s) for s in prob.obs.series}
    total = hashlib.sha256(json.dumps([sorted(por_serie.items()), _canon(prob.puntos), str(prob.hasta)],
                                      default=str).encode()).hexdigest()[:16]
    return dict(total=total, series=por_serie)


def a_cubo(prob, nombres, X):
    """De los parámetros guardados al cubo unitario que espera Problema.__call__."""
    if list(prob.libres) != list(nombres):
        raise SystemExit(f"los parámetros libres cambiaron:\n  muestra {list(nombres)}\n  ahora   {prob.libres}")
    u = np.empty((len(X), len(nombres)))
    for c, k in enumerate(nombres):
        r, v = prob.rangos[k], X[:, c]
        u[:, c] = (np.log10(v) - np.log10(r["min"])) / (np.log10(r["max"]) - np.log10(r["min"])) if r.get("log") \
            else (v - r["min"]) / (r["max"] - r["min"])
    if (u < -1e-9).any() or (u > 1 + 1e-9).any():
        raise SystemExit("hay puntos de la muestra fuera de los rangos actuales: cambió el prior, corresponde P2 completo")
    return u


def ess_relativo(d):
    """Tamaño efectivo relativo al repesar con exp(Δ log L), para puntos sorteados según el peso del posterior."""
    w = np.exp(d - d.max())
    return float(w.sum() ** 2 / (len(w) * (w ** 2).sum()))


def muestra_publicada(raiz: Path = RAIZ) -> Path:
    """La muestra .npz del experimento que se promovió a data/calibracion.json (mismo log Z de nautilus)."""
    pub = json.loads((raiz / "data/calibracion.json").read_text(encoding="utf-8"))
    log_z = pub.get("nautilus", {}).get("log_z")
    for j in sorted((raiz / "data/experimentos").glob("*.json")):
        try:
            e = json.loads(j.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError):
            continue
        if log_z is not None and e.get("nautilus", {}).get("log_z") == log_z and j.with_suffix(".npz").exists():
            return j.with_suffix(".npz")
    raise SystemExit("no encontré la muestra de la calibración publicada: pásala con --muestra")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--muestra", type=Path, help="el .npz de nautilus (por omisión, el de la calibración publicada)")
    ap.add_argument("--k", type=int, default=64, help="puntos a recalcular (por omisión 64)")
    ap.add_argument("--semilla", type=int, default=1)
    a = ap.parse_args(argv)

    npz = a.muestra or muestra_publicada()
    meta = json.loads(npz.with_suffix(".json").read_text(encoding="utf-8"))
    distintas = {k: (v, getattr(N, OPCIONES[k])) for k, v in meta.get("objetivo", {}).items() if k in OPCIONES
                 and (sorted(getattr(N, OPCIONES[k])) if k == "sin_prensa" else
                      list(getattr(N, OPCIONES[k])) if k == "residual_m" else getattr(N, OPCIONES[k])) != v}
    if distintas:
        print("las opciones del objetivo no son las de la muestra (guardada → ahora):")
        for k, (v, w) in distintas.items():
            print(f"  {k}: {v} → {w}")
        return 1

    z = np.load(npz, allow_pickle=False)
    nombres, X, ll0, peso = list(z["nombres"]), z["valores"], z["log_l"], z["peso"]
    p = peso / peso.sum()
    # el .npz del repositorio puede ser un remuestreo con igual peso (E6: 30.000 de 470.400 puntos): su tamaño
    # efectivo real es el de nautilus, no el número de puntos
    n_ef_base = min(1 / np.sum(p ** 2), meta.get("nautilus", {}).get("n_efectivo", np.inf))
    rng = np.random.default_rng(a.semilla)
    idx = np.unique(np.r_[int(np.argmax(ll0)), rng.choice(len(X), size=a.k - 1, replace=True, p=p)])

    ev = Evento()
    prob = N.Problema(ev)
    h = huellas(prob)
    guardada = meta.get("huella_p2")
    print(f"muestra {npz.relative_to(RAIZ) if npz.is_relative_to(RAIZ) else npz}: {len(X)} puntos, N_eff {n_ef_base:.0f}")
    print(f"huella de las series de P2: {h['total']}" + ("" if not guardada else
          " (igual a la guardada)" if guardada["total"] == h["total"] else f" (la guardada es {guardada['total']})"))
    if guardada and guardada["total"] != h["total"]:
        g = guardada["series"]
        for k in sorted(set(g) | set(h["series"])):
            if g.get(k) != h["series"].get(k):
                print(f"  {k}: {'nueva' if k not in g else 'ya no está' if k not in h['series'] else 'cambió'}")

    ll = prob(a_cubo(prob, nombres, X[idx]))
    d = ll - ll0[idx]
    print(f"log L recalculado en {len(idx)} puntos: Δ máx |{np.abs(d).max():.3g}|, media {d.mean():+.3g}, "
          f"rango {d.min():+.3g} a {d.max():+.3g}")
    if np.all(np.isfinite(d)) and np.abs(d).max() <= 1e-6 * max(1.0, np.abs(ll0[idx]).max()):
        print("La verosimilitud de P2 no cambió: no hace falta P2. Siguen P6 (calibrar.py --rehacer-bandas), P7 y P8.")
        return 0
    if not np.all(np.isfinite(d)):
        print(f"{int((~np.isfinite(d)).sum())} puntos quedaron con log L no finito: corresponde P2 completo.")
        return 2
    # sorteados ∝ peso: el ESS relativo del repesado se estima con exp(Δ) solo; intervalo por remuestreo
    r = ess_relativo(d)
    boot = [ess_relativo(d[rng.integers(0, len(d), len(d))]) for _ in range(2000)]
    lo, hi = np.percentile(boot, [5, 95])
    print(f"La verosimilitud cambió. Al repesar la muestra, el tamaño efectivo relativo sería {r:.2f} ({lo:.2f}–{hi:.2f}), "
          f"unos {r * n_ef_base:.0f} de {n_ef_base:.0f}.")
    print("Siguiente: revisar los residuos del día nuevo (§2d, paso 2) antes de decidir entre la actualización "
          "incremental y P2 completo.")
    return 2


if __name__ == "__main__":
    sys.exit(main())
