# Construye la lista oficial de 346 comunas (codigo CUT, region, provincia, centroide)
# desde el TopoJSON de la BCN que trae el paquete npm react-chile-map (MIT),
# y le une la climatologia NASA POWER 2001-2025 por comuna (cache del proyecto energia-chile, ISC).
import json, math, sys, os
RCM = sys.argv[1]      # carpeta data/ de react-chile-map
GEN = sys.argv[2]      # src/data/generated.json de energia-chile
OUT = sys.argv[3]

def decode_arcs(topo):
    sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
    arcs = []
    for arc in topo['arcs']:
        x = y = 0; pts = []
        for dx, dy in arc:
            x += dx; y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)
    return arcs

def ring_coords(ring, arcs):
    pts = []
    for idx in ring:
        a = arcs[idx] if idx >= 0 else list(reversed(arcs[~idx]))
        if pts: a = a[1:]
        pts.extend(a)
    return pts

def ring_area_centroid(pts):
    # area y centroide planar (lon, lat) con correccion por cos(lat) en x
    A = cx = cy = 0.0
    lat0 = sum(p[1] for p in pts) / len(pts)
    k = math.cos(math.radians(lat0))
    for i in range(len(pts) - 1):
        x0, y0 = pts[i][0] * k, pts[i][1]
        x1, y1 = pts[i + 1][0] * k, pts[i + 1][1]
        cr = x0 * y1 - x1 * y0
        A += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr
    if abs(A) < 1e-12:
        return 0.0, pts[0][0], pts[0][1]
    A *= 0.5
    return abs(A), cx / (6 * A) / k, cy / (6 * A)

regiones = {}
comunas = []
for f in sorted(os.listdir(RCM)):
    if not f.startswith('comunas-'): continue
    topo = json.load(open(os.path.join(RCM, f)))
    arcs = decode_arcs(topo)
    for g in topo['objects']['comunas']['geometries']:
        p = g['properties']
        polys = g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]
        best = (0, None, None)
        for poly in polys:
            outer = ring_coords(poly[0], arcs)
            a, x, y = ring_area_centroid(outer)
            if a > best[0]: best = (a, x, y)
        comunas.append({'cut': p['code'].zfill(5), 'nombre': p['name'], 'region': p['region'].zfill(2),
                        'provincia': p.get('provinceName'), 'lat': round(best[2], 4), 'lon': round(best[1], 4)})

gen = json.load(open(GEN))
clima = {c['code'].zfill(5): c for c in gen['communes']}
MESES = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
def dist(a, b):
    return math.hypot((a['lat'] - b['lat']), (a['lon'] - b['lon']) * math.cos(math.radians(a['lat'])))

con = [c for c in comunas if c['cut'] in clima]
sin = []
# Vecinos elegidos a mano cuando el más cercano tiene otro clima: la costa con
# neblina no representa al altiplano ni al desierto interior.
VECINO_MANUAL = {'15201': '15102', '15202': '15102',   # Putre y General Lagos -> Camarones
                 '02302': '02103',                     # María Elena -> Sierra Gorda
                 '02203': '02201',                     # San Pedro de Atacama -> Calama
                 '12303': '12301'}                     # Timaukel -> Porvenir (Tierra del Fuego)
por_cut = {c['cut']: c for c in comunas}
for c in comunas:
    src = clima.get(c['cut'])
    if src is None:
        vecino = por_cut[VECINO_MANUAL[c['cut']]] if c['cut'] in VECINO_MANUAL else min(con, key=lambda d: dist(c, d))
        src = clima[vecino['cut']]; c['climaDe'] = vecino['cut']; sin.append((c['cut'], c['nombre'], vecino['nombre']))
        c['regionNombre'] = None
    m = src['climate']['monthly']
    c['ghi'] = [m[k]['radiationKwhM2Day'] for k in MESES]
    c['tmed'] = [m[k]['tempC'] for k in MESES]
    if c['cut'] in clima:
        c['regionNombre'] = clima[c['cut']]['region']
comunas.sort(key=lambda c: c['cut'])
json.dump({'fuente_limites': 'BCN via react-chile-map 0.2.1 (MIT)',
           'fuente_clima': 'NASA POWER climatology 2001-2025, ALLSKY_SFC_SW_DWN y T2M (cache energia-chile, ISC)',
           'comunas': comunas}, open(OUT, 'w'), ensure_ascii=False)
print('comunas', len(comunas), 'con clima propio', len(con), 'sin clima propio', len(sin))
for s in sin: print('  ', s)
