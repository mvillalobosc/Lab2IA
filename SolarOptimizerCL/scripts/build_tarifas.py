# Arma la tabla tarifaria por comuna para la app (valores NETOS, sin IVA, vigentes desde 2026-11-01).
# Fuentes:
#  - BT1 por comuna y distribuidora: pliegos oficiales nov-2026 (extraccion estructurada publicada en el repo energia-chile, ISC),
#    validada contra una segunda lectura independiente del pliego CGE y contra el pliego Enel.
#  - Cargos de potencia BT2/BT3/BT4 de CGE: lectura del pliego oficial CGE nov-2026 (repo tarifa-electrica-chile).
#  - Enel: lectura directa del pliego oficial Enel nov-2026 (primer grupo de comunas, red aerea).
#  - Precio de inyeccion AT por comuna: extraccion publica de pliegos (coincide con Enel 104,5714).
# Cada valor lleva su calidad: 'pliego' (leido del pliego), 'inferido' (por identidad del pliego) o 'estimado'.
import json, sys, os, glob, unicodedata, statistics as st
MAP = sys.argv[1]; JP = sys.argv[2]; COM = sys.argv[3]; OUT = sys.argv[4]
def norm(s): return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace("'", '').strip()
jp = {norm(k): v for k, v in json.load(open(JP)).items() if not k.startswith('_')}
mcom = {norm(c['nombre']): c for c in json.load(open(os.path.join(MAP, 'comunas.json')))['comunas']}
comunas = json.load(open(COM))['comunas']
nombre_cut = {c['cut']: c['nombre'] for c in comunas}
region_cut = {c['cut']: c['region'] for c in comunas}

IVA = 1.19
K_PARCIAL = 0.619          # mediana CGE de (parcial - general)/punta, 122 sectores
R_AT_ENERGIA = 128.911 / 136.169   # Enel: energia AT / energia BT
R_AT_PUNTA = 10026.387 / 14529.286 # Enel: punta AT / punta BT
R_AT_GENERAL = 1949.513 / 10026.387 # Enel: suministrada AT / punta AT
R_INY_BT_AT = 110.4588 / 104.5714   # Enel: inyeccion BT / inyeccion MT
ENEL = dict(punta=14529.286, general=3644.630, presente=18173.924,
            at_punta=10026.387, at_general=1949.513, at_presente=11975.908,
            iny_bt=110.4588, iny_at=104.5714, at_fijo=434.773)

registros = {}   # (dist, cut) -> registro
nombres_dist = {}
for f in sorted(glob.glob(os.path.join(MAP, '*.json'))):
    dist = os.path.basename(f)[:-5]
    if dist in ('comunas', 'regiones'): continue
    d = json.load(open(f))
    nombres_dist[dist] = d['nombre']
    for cut, v in d['por_comuna'].items():
        cut = cut.zfill(5)
        g = {x['cargo']: x['neto'] for x in v['desglose']}
        at = v.get('empresa_at43') or {}
        registros[(dist, cut)] = dict(dist=dist, cut=cut, url=(v.get('pliego') or d['pliego']).get('url') if isinstance(v.get('pliego') or d['pliego'], dict) else d['pliego']['url'],
            vig=v.get('vigente_desde') or d.get('vigente_desde'), g=g,
            at_en=(at.get('energia') or {}).get('neto'), at_pu=(at.get('demanda_punta') or {}).get('neto'))

# valores BT de potencia CGE por region (para estimar distribuidoras sin dato)
cge_reg = {}
for (dist, cut), r in registros.items():
    if dist != 'cge': continue
    j = jp.get(norm(nombre_cut.get(cut, '')))
    if j and j.get('empresa') == 'CGE':
        cge_reg.setdefault(region_cut[cut], []).append(j)
VECINA = {'10': '09', '14': '09', '11': '09', '12': '09', '13': '06', '05': '06'}

def regional(cut, campo):
    reg = region_cut.get(cut)
    lst = cge_reg.get(reg) or cge_reg.get(VECINA.get(reg, ''), [])
    if not lst: lst = [x for l in cge_reg.values() for x in l]
    return round(st.median(x[campo] for x in lst) / IVA, 3)

salida = {}
for (dist, cut), r in sorted(registros.items()):
    g = r['g']; q = {}
    e_bt = round(g.get('energia', 0) + g.get('transmision', 0) + g.get('servicio_publico', 0), 3)
    t = dict(dist=dist, url=r['url'], vig=r['vig'], fijo=round(g.get('cargo_fijo', 0), 3), e_bt=e_bt,
             bt1_extra=round(g.get('compras_potencia_energia', 0) + g.get('potencia_base_dx', 0), 3))
    j = jp.get(norm(nombre_cut.get(cut, ''))) if dist == 'cge' else None
    if j and j.get('empresa') == 'CGE':
        # el repo CGE trae los cargos CON IVA (cargo fijo 1075,36 = 903,664 x 1,19); la inyeccion viene sin IVA
        t.update(punta=round(j['potencia_punta_bt4'] / IVA, 3), general=round(j['potencia_demanda_bt4'] / IVA, 3),
                 presente=round(j['potencia_punta_bt2_bt3'] / IVA, 3), parcial=round(j['potencia_fuera_punta_bt2_bt3'] / IVA, 3), iny_bt=j['inyeccion_bt'])
        q.update(punta='pliego', general='pliego', presente='pliego', parcial='pliego', iny_bt='pliego')
    elif dist in ('enel', 'electrica-colina', 'eepa') and dist == 'enel':
        t.update(punta=ENEL['punta'], general=ENEL['general'], presente=ENEL['presente'], parcial=round(ENEL['general'] + K_PARCIAL * ENEL['punta'], 3), iny_bt=ENEL['iny_bt'])
        base = abs(g.get('energia', 0) - 136.169) < 1e-6
        q.update(punta='pliego' if base else 'inferido', general='pliego' if base else 'inferido', presente='pliego' if base else 'inferido', parcial='estimado', iny_bt='pliego')
    else:
        t.update(punta=regional(cut, 'potencia_punta_bt4'), general=regional(cut, 'potencia_demanda_bt4'))
        t['presente'] = round(t['punta'] + t['general'], 3); t['parcial'] = round(t['general'] + K_PARCIAL * t['punta'], 3)
        q.update(punta='estimado', general='estimado', presente='estimado', parcial='estimado')
        mi = mcom.get(norm(nombre_cut.get(cut, '')), {}).get('precio_inyeccion_at')
        if mi and 60 <= mi <= 130:
            t['iny_bt'] = round(mi * R_INY_BT_AT, 3); q['iny_bt'] = 'estimado'
        else:
            t['iny_bt'] = round(0.75 * e_bt, 3); q['iny_bt'] = 'estimado'
    # ---- alta tension ----
    en_tr = round(g.get('transmision', 0) + g.get('servicio_publico', 0), 3)
    if dist == 'enel':
        t['e_at'] = round((r['at_en'] or 128.911) + en_tr, 3); q['e_at'] = 'pliego'
        t.update(at_punta=r['at_pu'] or ENEL['at_punta'], at_general=ENEL['at_general'], at_fijo=ENEL['at_fijo']); q.update(at_punta='pliego', at_general='pliego')
        t['at_presente'] = round(t['at_punta'] + t['at_general'], 3); q['at_presente'] = 'pliego'
        t['iny_at'] = ENEL['iny_at']; q['iny_at'] = 'pliego'
    else:
        ok_en = r['at_en'] and 0.88 * g.get('energia', 0) <= r['at_en'] <= 1.0 * g.get('energia', 0)
        t['e_at'] = round((r['at_en'] if ok_en else R_AT_ENERGIA * g.get('energia', 0)) + en_tr, 3); q['e_at'] = 'pliego' if ok_en else 'estimado'
        ok_pu = r['at_pu'] and 0.40 * t['punta'] <= r['at_pu'] <= 0.95 * t['punta']
        t['at_punta'] = round(r['at_pu'] if ok_pu else R_AT_PUNTA * t['punta'], 3); q['at_punta'] = 'pliego' if (ok_pu and q['punta'] != 'estimado') else ('pliego*' if ok_pu else 'estimado')
        t['at_general'] = round(R_AT_GENERAL * t['at_punta'], 3); q['at_general'] = 'estimado'
        t['at_presente'] = round(t['at_punta'] + t['at_general'], 3); q['at_presente'] = 'estimado'
        t['at_fijo'] = t['fijo']
        mi = mcom.get(norm(nombre_cut.get(cut, '')), {}).get('precio_inyeccion_at')
        t['iny_at'] = round(mi, 4) if (mi and 60 <= mi <= 130) else round(t['iny_bt'] / R_INY_BT_AT, 3)
        q['iny_at'] = 'pliego*' if (mi and 60 <= mi <= 130) else 'estimado'
    t['at_parcial'] = round(t['at_general'] + K_PARCIAL * t['at_punta'], 3); q['at_parcial'] = 'estimado'
    t['q'] = q
    salida.setdefault(cut, []).append(t)

# deduplicar conjuntos tarifarios
sets = []; idx = {}
por_comuna = {}
for cut, lst in salida.items():
    refs = []
    for t in lst:
        key = json.dumps(t, sort_keys=True)
        if key not in idx: idx[key] = len(sets); sets.append(t)
        refs.append(idx[key])
    por_comuna[cut] = refs
json.dump({'vigencia': '2026-11-01', 'distribuidoras': nombres_dist, 'k_parcial': K_PARCIAL,
           'fet': [[350, 0.0], [500, 0.923], [1000, 2.076], [5000, 2.883], [1e12, 3.229]],
           'sets': sets, 'por_comuna': por_comuna}, open(OUT, 'w'), ensure_ascii=False)
from collections import Counter
print('comunas con tarifa', len(por_comuna), 'conjuntos unicos', len(sets))
cal = Counter()
for t in sets:
    for k, v in t['q'].items(): cal[(k, v)] += 1
for k in sorted(cal): print(k, cal[k])
