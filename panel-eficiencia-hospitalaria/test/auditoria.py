"""Auditoría independiente de las cifras del panel de eficiencia hospitalaria.

Recalcula en Python, desde los mismos archivos de datos de la app, las cifras que el
panel muestra con el modelo inicial (DEA con retornos variables orientado a recursos,
frontera por nivel de complejidad, año 2020) y las compara con las que extrae
extraer_cifras.py desde el navegador. No reutiliza código de la app: la limpieza,
los modelos DEA, el índice de Malmquist, la SFA, la regresión y los grupos se
programan de nuevo con numpy, scipy, statsmodels y scikit-learn.

Uso: python3 auditoria.py <carpeta de la app> <app_cifras.json>
Termina con código 1 si alguna comparación falla.
"""
import sys, json, pathlib
import numpy as np, pandas as pd
from scipy.optimize import linprog, minimize
from scipy.stats import norm, t as tdist
import statsmodels.api as sm
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

APP = pathlib.Path(sys.argv[1]); CIF = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
fallas = []
def check(cond, texto):
    print(('  ok    ' if cond else '  FALLA ') + texto)
    if not cond: fallas.append(texto)

def leer_js(nombre):
    txt = (APP / 'data' / nombre).read_text(encoding='utf-8')
    return json.loads(txt[txt.index('=') + 1:].rstrip().rstrip(';'))
D = leer_js('hospitales.js'); IPC = leer_js('ipc.js')
df = pd.DataFrame(D['filas'], columns=D['columnas'])
VARS = D['columnas'][2:]; MON = ['bienesyservicios', 'remuneraciones']
hosp = D['hospitales']

# ---------------------------------------------------------------- limpieza (mismas reglas que js/datos.js)
idx = {int(k): v for k, v in IPC['indice'].items()}
cl = df.copy()
for v in VARS: cl[v] = cl[v].where(cl[v] > 0)
for v in MON: cl[v] = cl[v] * 100 / cl['año'].map(idx)
anios = sorted(cl['año'].unique())
Q, ANOM = {}, set()
for v in VARS:
    piv = cl.pivot(index='hospital_id', columns='año', values=v)
    rotos = set()
    for _ in range(2):
        ok = [a for a in anios if a not in rotos]
        ref = piv[ok].median(axis=1).where(piv[ok].notna().sum(axis=1) >= 3)
        razon = piv.div(ref, axis=0); med = razon.median(axis=0); n = razon.notna().sum(axis=0)
        rotos = set(a for a in anios if n[a] >= 5 and (med[a] > 2.5 or med[a] < 0.4))
    ok = [a for a in anios if a not in rotos]
    ref = piv[ok].median(axis=1).where(piv[ok].notna().sum(axis=1) >= 3)
    razon = piv.div(ref, axis=0)
    for a in ok:
        for h, r in razon[a].items():
            if pd.notna(r) and (r > 5 or r < 0.2): ANOM.add((int(h), int(a), v))
    Q[v] = rotos
check(sum(len(q) for q in Q.values()) == 10 and len(ANOM) == 159, f'limpieza: {sum(len(q) for q in Q.values())} quiebres y {len(ANOM)} atípicos (esperado 10 y 159)')
PIV = {v: cl.pivot(index='hospital_id', columns='año', values=v) for v in VARS}
def val(h, a, v):
    if a in Q[v] or (h, a, v) in ANOM: return np.nan
    try: return float(PIV[v].loc[h, a])
    except KeyError: return np.nan

ENT, SAL = CIF['modelo']['ent'], CIF['modelo']['sal']
a1, a0 = CIF['anio'], CIF['a0']
def completos(a, vars_=None):
    vars_ = vars_ or ENT + SAL
    return [h for h in sorted(cl[cl['año'] == a].hospital_id.unique())
            if hosp[str(h)]['complejidad'] in (1, 2, 3) and all(np.isfinite(val(h, a, v)) for v in vars_)]

# ---------------------------------------------------------------- DEA en dos etapas
def dea_grupo(X, Y):
    n, m = X.shape; s = Y.shape[1]
    Xs, Ys = X / X.mean(0), Y / Y.mean(0)
    out = []
    for o in range(n):
        A = [np.r_[-Xs[o, i], Xs[:, i]] for i in range(m)] + [np.r_[0, -Ys[:, r]] for r in range(s)]
        b = [0] * m + [-Ys[o, r] for r in range(s)]
        th = linprog(np.r_[1, np.zeros(n)], A_ub=A, b_ub=b, A_eq=[np.r_[0, np.ones(n)]], b_eq=[1],
                     bounds=[(None, None)] + [(0, None)] * n, method='highs').x[0]
        Aeq = [np.r_[Xs[:, i], np.eye(m)[i], np.zeros(s)] for i in range(m)] + [np.r_[Ys[:, r], np.zeros(m), -np.eye(s)[r]] for r in range(s)] + [np.r_[np.ones(n), np.zeros(m + s)]]
        beq = [th * Xs[o, i] for i in range(m)] + [Ys[o, r] for r in range(s)] + [1]
        z = linprog(np.r_[np.zeros(n), -np.ones(m + s)], A_eq=Aeq, b_eq=beq, bounds=[(0, None)] * (n + m + s), method='highs').x
        out.append({'theta': th, 'metaX': th * X[o] - z[n:n + m] * X.mean(0)})
    return out
dea = {}
ids = completos(a1)
for g in (3, 2, 1):
    gi = [h for h in ids if hosp[str(h)]['complejidad'] == g]
    X = np.array([[val(h, a1, v) for v in ENT] for h in gi]); Y = np.array([[val(h, a1, v) for v in SAL] for h in gi])
    for k, (h, r) in enumerate(zip(gi, dea_grupo(X, Y))): dea[str(h)] = dict(r, x=X[k])
check(set(dea) == set(CIF['dea']), f'DEA: mismos {len(dea)} hospitales evaluados')
check(max(abs(min(1, dea[h]['theta']) - CIF['dea'][h]['puntaje']) for h in dea) < 1e-8, 'DEA: mismos puntajes')
med = float(np.median([min(1, dea[h]['theta']) for h in dea])); fr = sum(dea[h]['theta'] > 1 - 1e-6 for h in dea)
check(abs(med - CIF['kpi']['mediana']) < 1e-9 and fr == CIF['kpi']['frontera'], f'DEA: mediana {med:.4f} y {fr} en la frontera')
im = [ENT.index(v) for v in MON if v in ENT]
sobra = sum(max(0, dea[h]['x'][i] - dea[h]['metaX'][i]) for h in dea for i in im); total = sum(dea[h]['x'][i] for h in dea for i in im)
check(abs(sobra - CIF['kpi']['sobra']) < 1 and abs(total - CIF['kpi']['total']) < 1, f'gasto que sobra: {sobra / 1e6:.1f} mil millones de pesos de 2023 ({100 * sobra / total:.1f} % de {total / 1e6:.1f})')

# ---------------------------------------------------------------- Malmquist con retornos constantes
def farrell(Xr, Yr, x0, y0):
    n = Xr.shape[0]
    A = [np.r_[-x0[i], Xr[:, i]] for i in range(Xr.shape[1])] + [np.r_[0, -Yr[:, r]] for r in range(Yr.shape[1])]
    b = [0] * Xr.shape[1] + [-y0[r] for r in range(Yr.shape[1])]
    return linprog(np.r_[1, np.zeros(n)], A_ub=A, b_ub=b, bounds=[(None, None)] + [(0, None)] * n, method='highs').x[0]
def malmquist(b0_, b1_, g, minimo=0):
    base = set(completos(b0_)); gi = [h for h in completos(b1_) if h in base and hosp[str(h)]['complejidad'] == g]
    if len(gi) < max(minimo, len(ENT) + len(SAL) + 1): return {}
    M = lambda a, vs: np.array([[val(h, a, v) for v in vs] for h in gi])
    X1, Y1, X2, Y2 = M(b0_, ENT), M(b0_, SAL), M(b1_, ENT), M(b1_, SAL)
    ex, ey = np.r_[X1, X2].mean(0), np.r_[Y1, Y2].mean(0)
    X1, X2, Y1, Y2 = X1 / ex, X2 / ex, Y1 / ey, Y2 / ey
    out = {}
    for k, h in enumerate(gi):
        e11, e22 = farrell(X1, Y1, X1[k], Y1[k]), farrell(X2, Y2, X2[k], Y2[k])
        e12, e21 = farrell(X1, Y1, X2[k], Y2[k]), farrell(X2, Y2, X1[k], Y1[k])
        out[str(h)] = np.sqrt((e12 / e11) * (e22 / e21))
    return out
malm = {}
for g in (3, 2, 1): malm.update(malmquist(a0, a1, g))
check(max(abs(malm[h] - CIF['malm'][h][4]) for h in malm) < 1e-8, f'Malmquist {a0} a {a1}: mismos índices en {len(malm)} hospitales')
geo = float(np.exp(np.mean([np.log(malm[h]) for h in dea if h in malm])))
check(abs(geo - CIF['kpi']['malmGeo']) < 1e-9, f'productividad {a0} a {a1}: {100 * (geo - 1):.1f} %')
nv = len(ENT) + len(SAL)
con_datos = [a for a in anios if completos(a)]
for g in (3, 2, 1):
    acc, serie = 1.0, [1.0]
    for i in range(1, len(con_datos)):
        m_ = malmquist(con_datos[i - 1], con_datos[i], g, minimo=3 * nv)
        acc = acc * float(np.exp(np.mean(np.log(list(m_.values()))))) if (acc is not None and m_) else None
        serie.append(acc)
    app = [p['y'] for p in CIF['cadena'][str(g)]]
    check(all((s1 is None) == (s2 is None) and (s1 is None or abs(s1 - s2) < 1e-9) for s1, s2 in zip(serie, app)),
          f'productividad acumulada, nivel {g}: {[None if s is None else round(s, 3) for s in serie]}')

# ---------------------------------------------------------------- gasto por egreso ponderado
dif = 0.0
for g in (3, 2, 1):
    for k, a in enumerate(anios):
        regs = [h for h in cl[cl['año'] == a].hospital_id.unique() if hosp[str(h)]['complejidad'] == g]
        xs = [(val(h, a, 'remuneraciones') + val(h, a, 'bienesyservicios')) / val(h, a, 'grdxegresos') for h in regs]
        xs = [x for x in xs if np.isfinite(x)]
        y = float(np.median(xs)) if len(xs) >= max(5, 0.5 * len(regs)) else None
        ya = CIF['gasto'][str(g)][k]['y']
        if (y is None) != (ya is None): dif = np.inf
        elif y is not None: dif = max(dif, abs(y - ya) / y)
check(dif < 1e-12, 'gasto por egreso ponderado: mismas medianas por nivel y año')

# ---------------------------------------------------------------- SFA (Cobb-Douglas semi-normal)
def sfa(y, X):
    n = len(y); Xc = np.c_[np.ones(n), X]
    b0 = np.linalg.lstsq(Xc, y, rcond=None)[0]; e = y - Xc @ b0
    m2, m3 = np.mean(e ** 2), np.mean(e ** 3)
    if m3 >= 0: return None
    su = np.cbrt(m3 / (np.sqrt(2 / np.pi) * (1 - 4 / np.pi))); sv2 = max(m2 - (1 - 2 / np.pi) * su ** 2, 0.05 * m2)
    b0 = b0.copy(); b0[0] += np.sqrt(2 / np.pi) * su
    def nll(th):
        b, sig, lam = th[:-2], np.exp(th[-2]), np.exp(th[-1]); eps = y - Xc @ b
        return -(n * np.log(np.sqrt(2 / np.pi)) - n * np.log(sig) - np.sum(eps ** 2) / (2 * sig ** 2) + np.sum(norm.logcdf(-eps * lam / sig)))
    r = minimize(nll, np.r_[b0, np.log(np.sqrt(su ** 2 + sv2)), np.log(su / np.sqrt(sv2))], method='BFGS', options={'gtol': 1e-8, 'maxiter': 5000})
    r = minimize(nll, r.x, method='Nelder-Mead', options={'xatol': 1e-10, 'fatol': 1e-12, 'maxiter': 40000, 'maxfev': 40000})
    b, sig, lam = r.x[:-2], np.exp(r.x[-2]), np.exp(r.x[-1])
    su2, sv2 = sig ** 2 * lam ** 2 / (1 + lam ** 2), sig ** 2 / (1 + lam ** 2); eps = y - Xc @ b
    mu, s_ = -eps * su2 / sig ** 2, np.sqrt(su2 * sv2) / sig
    te = np.exp(norm.logcdf(mu / s_ - s_) - norm.logcdf(mu / s_) - mu + s_ ** 2 / 2)
    return {'ll': -r.fun, 'gamma': su2 / sig ** 2, 'te': te}
sal_sfa = SAL[0]
sfa_app = {s['clave']: s for s in CIF['sfa']}
for g in (3, 2, 1):
    gi = completos(a1, ENT + [sal_sfa]); gi = [h for h in gi if hosp[str(h)]['complejidad'] == g]
    r = sfa(np.log([val(h, a1, sal_sfa) for h in gi]), np.log([[val(h, a1, v) for v in ENT] for h in gi]))
    s = sfa_app.get(g)
    if r is None or s is None:
        check(r is None and s is None, f'SFA nivel {g}: ambos sin ineficiencia'); continue
    if s['gamma'] > 0.99:
        # en el borde la verosimilitud es casi plana: basta que la app no quede peor que scipy
        check(s['logVero'] >= r['ll'] - 1e-6, f'SFA nivel {g} (n = {len(gi)}, en el borde): log-verosimilitud app {s["logVero"]:.4f} y scipy {r["ll"]:.4f}')
    else:
        dte = max(abs(r['te'][k] - CIF['sfaTe'][str(h)]) for k, h in enumerate(gi))
        check(abs(s['logVero'] - r['ll']) < 1e-4 and dte < 1e-5, f'SFA nivel {g} (n = {len(gi)}): log-verosimilitud {r["ll"]:.4f}, gamma {r["gamma"]:.4f}, máx dif ET {dte:.1e}')

# ---------------------------------------------------------------- regresión con errores HC1
cols = CIF['reg']['cols']
filas, yv = [], []
for h in dea:
    f = [np.log(val(int(h), a1, 'diascamadisponibles')) if c == 'tamano' else val(int(h), a1, c) for c in cols]
    if all(np.isfinite(f)): filas.append(f); yv.append(min(1, dea[h]['theta']))
Xr = np.array(filas); Z = (Xr - Xr.mean(0)) / Xr.std(0, ddof=1)
mod = sm.OLS(np.array(yv), sm.add_constant(Z)).fit(cov_type='HC1')
coef = np.array([c['coef'] for c in CIF['reg']['coef']]); se = np.array([c['se'] for c in CIF['reg']['coef']]); p = np.array([c['p'] for c in CIF['reg']['coef']])
p_t = 2 * tdist.sf(np.abs(mod.params / mod.bse), df=len(yv) - Xr.shape[1] - 1)
check(np.max(np.abs(coef - mod.params)) < 1e-10 and np.max(np.abs(se - mod.bse)) < 1e-10 and np.max(np.abs(p - p_t)) < 1e-10,
      f'regresión: n = {len(yv)}, R² = {mod.rsquared:.4f}, coeficientes {dict(zip(["const"] + cols, np.round(mod.params, 4)))}')

# ---------------------------------------------------------------- PCA y k-medias
VOL = {'consultas', 'grdxegresos', 'bienesyservicios', 'remuneraciones', 'diascamadisponibles', 'consultasurgencias', 'examenes', 'quirofanos', 'egresosfallecidos'}
gv = CIF['grupos2']['vars']
hs = completos(a1, gv)
M = np.array([[np.log(val(h, a1, v)) if v in VOL else val(h, a1, v) for v in gv] for h in hs])
Zg = (M - M.mean(0)) / M.std(0, ddof=1)
ev = np.sort(np.linalg.eigvalsh(np.corrcoef(Zg.T)))[::-1]
check(np.allclose(ev[:2] / ev.sum(), CIF['grupos2']['proporcion'][:2], atol=1e-10), f'PCA: componentes 1 y 2 con {100 * ev[0] / ev.sum():.1f} % y {100 * ev[1] / ev.sum():.1f} %')
k = CIF['grupos2']['k']
km = KMeans(n_clusters=k, n_init=50, random_state=1).fit(Zg)
s_app = dict(CIF['grupos2']['siluetas'])[k]
check(abs(silhouette_score(Zg, km.labels_) - s_app) < 1e-3, f'k-medias con k = {k}: silueta {s_app:.3f} (scikit-learn {silhouette_score(Zg, km.labels_):.3f})')

print(f'\n{len(fallas)} fallas' if fallas else '\nTodas las cifras coinciden')
sys.exit(1 if fallas else 0)
