# Junta los datos de la app en un solo archivo JS (window.DATOS) para incrustarlo en index.html.
import json, sys
W = sys.argv[1]; GEN = sys.argv[2]; OUT = sys.argv[3]
com = json.load(open(f'{W}/data/comunas.json'))['comunas']
tar = json.load(open(f'{W}/data/tarifas.json'))
per = json.load(open(f'{W}/data/perfiles.json'))['perfiles']
par = json.load(open(f'{W}/data/parametros.json'))
gen = json.load(open(GEN))
# coordenadas de la localidad (las de NASA POWER) cuando existen; si no, centroide comunal
coord = {c['code'].zfill(5): (c['lat'], c['lon']) for c in gen['communes']}
REG = [('15','Arica y Parinacota'),('01','Tarapacá'),('02','Antofagasta'),('03','Atacama'),('04','Coquimbo'),('05','Valparaíso'),
       ('13','Metropolitana'),('06',"O'Higgins"),('07','Maule'),('16','Ñuble'),('08','Biobío'),('09','La Araucanía'),('14','Los Ríos'),
       ('10','Los Lagos'),('11','Aysén'),('12','Magallanes')]
EXCLUIR = {'05201', '05104'}  # Isla de Pascua y Juan Fernández: sistemas aislados sin datos
PRIOR = ['enel','eepa','electrica-colina','chilquinta','litoral','saesa','edelaysen','edelmag','cge','luz-osorno','luz-linares','luz-parral','frontel','edecsa','cooprel']
MEDIANOS = {'10401','10402','10403','10404'}
salida = []
for c in com:
    if c['cut'] in EXCLUIR: continue
    lat, lon = coord.get(c['cut'], (c['lat'], c['lon']))
    refs = tar['por_comuna'].get(c['cut'], [])
    # en Antofagasta y Taltal la distribuidora principal es CGE (ex Elecda)
    prior = ['cge'] + [d for d in PRIOR if d != 'cge'] if c['region'] == '02' else PRIOR
    refs = sorted(refs, key=lambda i: prior.index(tar['sets'][i]['dist']) if tar['sets'][i]['dist'] in prior else 99)
    item = {'c': c['cut'], 'n': c['nombre'], 'r': c['region'], 'lat': round(lat, 3), 'lon': round(lon, 3),
            'g': c['ghi'], 't': c['tmed'], 'd': refs}
    if 'climaDe' in c: item['cd'] = c['climaDe']
    if c['region'] in ('11', '12') or c['cut'] in MEDIANOS: item['sm'] = 1
    salida.append(item)
salida.sort(key=lambda x: x['n'])
# tarifas: redondeo y calidad compacta
sets = []
for s in tar['sets']:
    s2 = {k: (round(v, 3) if isinstance(v, float) else v) for k, v in s.items() if k != 'q'}
    s2['q'] = {k: ('e' if v == 'estimado' else 'p') for k, v in s['q'].items()}
    sets.append(s2)
perfiles = [{'id': p['id'], 's': p['semana'], 'f': p['finde'], 'sint': p['sintetico'],
             'forma': [[[round(v, 3) for v in dia] for dia in mt] for mt in p['forma']]} for p in per]
datos = {'regiones': [{'c': c, 'n': n} for c, n in REG], 'comunas': salida,
         'tarifas': {'vig': tar['vigencia'], 'dist': tar['distribuidoras'], 'sets': sets, 'fet': tar['fet']},
         'perfiles': perfiles, 'param': par}
CABECERA = '''/* Datos embebidos de la app (generados por scripts/build_datos.py).
   - Comunas, regiones y códigos CUT: TopoJSON de la BCN distribuido en react-chile-map 0.2.1
     (MIT License, Copyright (c) 2026 react-chile-map contributors); se usan códigos, nombres y centroides.
   - Radiación y temperatura mensual: climatología NASA POWER 2001-2025 (ALLSKY_SFC_SW_DWN y T2M),
     compilada por comuna en el proyecto energia-chile (licencia ISC), con sus coordenadas por localidad.
   - Tarifas netas vigentes desde el 1 de noviembre de 2026: lectura estructurada de los pliegos oficiales
     en energia-chile (ISC), cargos de potencia CGE del repositorio tarifa-electrica-chile y valores de Enel
     leídos de su pliego. Cada cargo lleva su calidad en "q": p = del pliego, e = estimado.
   - Perfiles de consumo: formas horarias anonimizadas de la versión anterior de la app (USACH),
     sin nombres de empresas ni potencias absolutas.
   - Parámetros económicos y normativos: ver los campos "fuente_*" de param. */
'''
js = CABECERA + 'window.DATOS=' + json.dumps(datos, ensure_ascii=False, separators=(',', ':')) + ';'
open(OUT, 'w').write(js)
print('comunas', len(salida), 'sets', len(sets), 'perfiles', len(perfiles), 'bytes', len(js.encode()))
