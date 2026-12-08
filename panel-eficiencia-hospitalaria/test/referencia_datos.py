"""Referencia en Python de la limpieza de datos del panel (genera valid_datos.json).

Aplica las mismas reglas que js/datos.js, programadas de nuevo con pandas: un cero o
un negativo es dato faltante, los montos se deflactan a pesos de 2023, un año es
quiebre de serie si la mediana entre hospitales de la razón valor/nivel habitual
supera 2,5 o baja de 0,4 (con al menos 5 hospitales comparables y dos vueltas), y
un valor es atípico si es más de 5 veces o menos de un quinto de su nivel habitual.
El nivel habitual es la mediana del hospital en los años sin quiebre, con al menos
3 años con dato. validar_datos.js compara la app contra este archivo.

Uso: python3 referencia_datos.py <carpeta de la app> <salida valid_datos.json>
"""
import sys, json, pathlib
import pandas as pd

APP = pathlib.Path(sys.argv[1]); SAL = pathlib.Path(sys.argv[2])
def leer_js(nombre):
    txt = (APP / 'data' / nombre).read_text(encoding='utf-8')
    return json.loads(txt[txt.index('=') + 1:].rstrip().rstrip(';'))
D = leer_js('hospitales.js'); IPC = leer_js('ipc.js')
df = pd.DataFrame(D['filas'], columns=D['columnas'])
VARS = D['columnas'][2:]; MON = ['bienesyservicios', 'remuneraciones']
idx = {int(k): v for k, v in IPC['indice'].items()}
cl = df.copy()
for v in VARS: cl[v] = cl[v].where(cl[v] > 0)
for v in MON: cl[v] = cl[v] * 100 / cl['año'].map(idx)
anios = sorted(cl['año'].unique())

quiebres, atipicos, medianas = {}, [], {}
for v in VARS:
    piv = cl.pivot(index='hospital_id', columns='año', values=v)
    def referencia(excluir):
        ok = [a for a in anios if a not in excluir]
        return piv[ok].median(axis=1).where(piv[ok].notna().sum(axis=1) >= 3)
    rotos = set()
    for _ in range(2):
        razon = piv.div(referencia(rotos), axis=0)
        med, n = razon.median(axis=0), razon.notna().sum(axis=0)
        rotos = set(a for a in anios if n[a] >= 5 and (med[a] > 2.5 or med[a] < 0.4))
    razon = piv.div(referencia(rotos), axis=0)
    med = razon.median(axis=0)
    for a in anios:
        if a in rotos: continue
        for h, r in razon[a].items():
            if pd.notna(r) and (r > 5 or r < 0.2): atipicos.append(f'{int(h)}|{int(a)}|{v}')
    quiebres[v] = sorted(int(a) for a in rotos)
    medianas[v] = {int(a): (None if pd.isna(med[a]) else float(med[a])) for a in anios}

fila = cl[(cl.hospital_id == 101100) & (cl['año'] == 2020)]
salida = {'quiebres': quiebres, 'atipicos': sorted(atipicos), 'medianas': medianas,
          'deflactado_101100_2020': {v: float(fila[v].iloc[0]) for v in MON}}
SAL.write_text(json.dumps(salida, ensure_ascii=False), encoding='utf-8')
print(f'quiebres: {sum(len(q) for q in quiebres.values())}; atípicos: {len(atipicos)}')
