# Extrae formas de curva de consumo (anonimizadas) desde los perfiles de 15 minutos de la app original.
# Para cada archivo: promedio horario por mes y tipo de dia (habil / fin de semana), en kW relativos.
# No se guarda el nombre de la empresa ni la potencia absoluta: cada perfil se normaliza a 1 kW medio anual.
import csv, os, sys, json, hashlib
from collections import defaultdict
BASE = sys.argv[1]; OUT = sys.argv[2]
MESES = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC']
seen = {}; perfiles = []
for carpeta in sorted(os.listdir(BASE)):
    ruta = os.path.join(BASE, carpeta)
    if not os.path.isdir(ruta) or carpeta in ('archivos', 'Base'): continue
    lv, fs = carpeta.split(' ')
    for f in sorted(os.listdir(ruta)):
        raw = open(os.path.join(ruta, f), 'rb').read()
        h = hashlib.sha1(raw).hexdigest()
        if h in seen: continue
        seen[h] = True
        rows = list(csv.DictReader(raw.decode('utf-8', 'replace').splitlines()))
        acc = defaultdict(lambda: [0.0, 0])
        for r in rows:
            try:
                p = float(r['POTENCIA_KW']); m = MESES.index(r['MES'].strip()); hh = int(r['HORA'].split(':')[0])
            except Exception:
                continue
            tipo = 1 if r['DIA_SEM'].strip() in ('SAB', 'DOM') else 0
            a = acc[(m, tipo, hh)]; a[0] += p; a[1] += 1
        forma = [[[round(acc[(m, t, hh)][0] / acc[(m, t, hh)][1], 6) if acc[(m, t, hh)][1] else 0.0 for hh in range(24)] for t in (0, 1)] for m in range(12)]
        media = sum(sum(sum(x) for x in mt) for mt in forma) / (12 * 2 * 24)
        if media <= 0: continue
        forma = [[[round(v / media, 4) for v in dia] for dia in mt] for mt in forma]
        sintetico = ('defecto' in f) or ('simulacion' in f)
        perfiles.append({'semana': lv, 'finde': fs, 'sintetico': sintetico, 'forma': forma})
# numerar dentro de cada categoria, sin nombres de empresa
cont = defaultdict(int)
for p in perfiles:
    k = (p['semana'], p['finde']); cont[k] += 1; p['id'] = f"{p['semana'][0]}{p['finde'][0]}{cont[k]}"
json.dump({'nota': 'Formas horarias anonimizadas (12 meses x habil/fin de semana x 24 h), normalizadas a 1 kW medio. Origen: perfiles de 15 minutos de la version anterior de la app.',
           'perfiles': perfiles}, open(OUT, 'w'))
from collections import Counter
print(len(perfiles), Counter((p['semana'], p['finde'], p['sintetico']) for p in perfiles))
