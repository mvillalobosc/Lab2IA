# Límites comunales simplificados para el mapa del paso 1: dibujar el contorno de la comuna elegida
# y saber en qué comuna cae el punto que marca el usuario.
# Fuente: capa de comunas de la Biblioteca del Congreso Nacional (BCN), en WGS84, tal como la distribuye
# el paquete npm comunas-chile-mjt-promesa 1.0.1 (MIT License, María José Tolmo). La BCN advierte que
# el material es referencial y no sirve para trabajos de precisión geodésica.
# Cada anillo se simplifica con Douglas-Peucker en metros. La tolerancia crece con el tamaño de la comuna
# (K_TOL x área en km² elevada a 0,75, entre 5 m y TOL_MAX): con los valores por omisión (1,0 y 400 m) una
# comuna urbana de 23 km² queda en 10 m, una de 1.000 km² en 178 m y las comunas de fiordos del sur en 400 m.
# Por eso, cuando un punto cae en dos comunas a la vez (traslape entre bordes simplificados con distinta
# tolerancia), la app elige la de menor tolerancia, que es la más fiel. Se omiten islotes y huecos de menos
# de 0,05 km² o de (ISLA x tolerancia)² (por omisión ISLA = 10). Las coordenadas van codificadas con el algoritmo de
# polilíneas (latitud, longitud), con precisión de 1e-5 grados si la tolerancia es menor que 30 m y de 1e-4 si no.
# Uso: python3 -I scripts/build_limites.py <comunasGeo.json> <comunas.json de la app> <salida.js> [K_TOL TOL_MAX ISLA]
import json, sys, math, random

GEO, COMUNAS, SALIDA = sys.argv[1:4]
K_TOL = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
TOL_MAX = float(sys.argv[5]) if len(sys.argv) > 5 else 400.0
ISLA = float(sys.argv[6]) if len(sys.argv) > 6 else 10.0
R = 6371008.8
AREA_MIN = 0.05e6  # m²
EXCLUIR = {'05201', '05104'}  # Isla de Pascua y Juan Fernández: la app no las ofrece (sistemas aislados sin datos)


def tolerancia(area_km2):
    return round(min(TOL_MAX, max(5.0, K_TOL * area_km2 ** 0.75)), 1)


def a_metros(pts, lat0):
    k = math.cos(math.radians(lat0))
    return [(math.radians(lon) * R * k, math.radians(lat) * R) for lat, lon in pts]


def area_m2(pts):
    lat0 = sum(p[0] for p in pts) / len(pts)
    xy = a_metros(pts, lat0)
    s = 0.0
    for (x1, y1), (x2, y2) in zip(xy, xy[1:] + xy[:1]):
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def dist_segmento(p, a, b):
    (px, py), (ax, ay), (bx, by) = p, a, b
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    if L2 == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def douglas_peucker(xy, tol, forzar):
    n = len(xy)
    keep = [False] * n
    keep[0] = keep[-1] = True
    for i in forzar:
        keep[i] = True
    pila = [(0, n - 1)]
    while pila:
        i, j = pila.pop()
        if j <= i + 1:
            continue
        dmax, k = -1.0, -1
        for m in range(i + 1, j):
            d = dist_segmento(xy[m], xy[i], xy[j])
            if d > dmax:
                dmax, k = d, m
        if dmax > tol:
            keep[k] = True
            pila.append((i, k))
            pila.append((k, j))
        else:
            for m in forzar:
                if i < m < j:
                    pila.append((i, m))
                    pila.append((m, j))
                    break
    return keep


def simplificar_anillo(pts, tol):
    # anillo cerrado: se fuerzan el punto más alejado del inicio y el más alejado de esa cuerda,
    # así el anillo simplificado nunca se reduce a una línea
    if pts[0] != pts[-1]:
        pts = pts + [pts[0]]
    if len(pts) <= 5:
        return pts
    xy = a_metros(pts, sum(p[0] for p in pts) / len(pts))
    d0 = [math.hypot(x - xy[0][0], y - xy[0][1]) for x, y in xy]
    a = max(range(1, len(xy) - 1), key=lambda i: d0[i])
    b = max((i for i in range(1, len(xy) - 1) if i != a), key=lambda i: dist_segmento(xy[i], xy[0], xy[a]))
    keep = douglas_peucker(xy, tol, {a, b})
    return [p for p, k in zip(pts, keep) if k]


def codificar(pts, f=1e5):
    # algoritmo de polilíneas de Google: diferencias enteras en zigzag, 5 bits por carácter
    sal, plat, plon = [], 0, 0
    for lat, lon in pts:
        ilat, ilon = round(lat * f), round(lon * f)
        for v in (ilat - plat, ilon - plon):
            v = ~(v << 1) if v < 0 else (v << 1)
            while v >= 0x20:
                sal.append(chr((0x20 | (v & 0x1f)) + 63))
                v >>= 5
            sal.append(chr(v + 63))
        plat, plon = ilat, ilon
    return ''.join(sal)


def decodificar(s, f=1e5):
    pts, i, lat, lon = [], 0, 0, 0
    while i < len(s):
        vals = []
        for _ in range(2):
            res = sh = 0
            while True:
                b = ord(s[i]) - 63
                i += 1
                res |= (b & 0x1f) << sh
                sh += 5
                if b < 0x20:
                    break
            vals.append(~(res >> 1) if res & 1 else res >> 1)
        lat += vals[0]
        lon += vals[1]
        pts.append((lat / f, lon / f))
    return pts


def caja(anillos):
    la = [p[0] for r in anillos for p in r]
    lo = [p[1] for r in anillos for p in r]
    return min(la), min(lo), max(la), max(lo)


def dentro(lat, lon, anillos):
    c = False
    for r in anillos:
        j = len(r) - 1
        for i in range(len(r)):
            yi, xi = r[i]
            yj, xj = r[j]
            if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                c = not c
            j = i
    return c


def dist_borde(lat, lon, anillos):
    k = math.cos(math.radians(lat))
    p = (0.0, 0.0)
    best = float('inf')
    for r in anillos:
        xy = [(math.radians(b - lon) * R * k, math.radians(a - lat) * R) for a, b in r]
        for u, v in zip(xy, xy[1:]):
            best = min(best, dist_segmento(p, u, v))
    return best


app = {c['cut']: c for c in json.load(open(COMUNAS, encoding='utf-8'))['comunas']}
orig, simp, tol = {}, {}, {}
for f in json.load(open(GEO, encoding='utf-8')):
    cod = str(f['properties']['cod_comuna']).zfill(5)
    if cod not in app or cod in EXCLUIR:
        continue
    g = f['geometry']
    pols = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    anillos = [[(la, lo) for lo, la in r] for pol in pols for r in pol]
    orig[cod] = anillos
    tol[cod] = tolerancia(f['properties']['st_area_sh'] / 1e6)
    areas = [area_m2(r) for r in anillos]
    amax = max(areas)
    amin = max(AREA_MIN, (ISLA * tol[cod]) ** 2)
    simp[cod] = [simplificar_anillo(r, tol[cod]) for r, a in zip(anillos, areas) if a >= amin or a == amax]

def precision(t):
    return 5 if t < 30 else 4


datos = {'c': {cod: {'t': tol[cod], 'e': precision(tol[cod]), 'p': [codificar(r, 10 ** precision(tol[cod])) for r in rs]} for cod, rs in sorted(simp.items())}}
js = ('/* Límites comunales simplificados, generados por scripts/build_limites.py desde la capa de comunas de la BCN '
      '(paquete comunas-chile-mjt-promesa 1.0.1, MIT). Material referencial: no sirve para trabajos de precisión geodésica. */\n')
js += 'window.LIMITES=' + json.dumps(datos, separators=(',', ':')) + ';'
open(SALIDA, 'w', encoding='utf-8').write(js)

# ---------------------------------------------------------------------------------------------------
# Controles: (1) la codificación ida y vuelta es exacta a 1e-5; (2) el centroide de cada comuna cae en
# su propia comuna con la regla de la app; (3) puntos al azar se asignan igual con los límites originales
# y con los simplificados (dentro de un anillo: gana la menor tolerancia; fuera de todos: borde más cercano
# a menos de 5 km).
# ---------------------------------------------------------------------------------------------------
dec = {cod: [decodificar(s, 10 ** d['e']) for s in d['p']] for cod, d in datos['c'].items()}
for cod in dec:
    q = 0.6 / 10 ** datos['c'][cod]['e']
    for r, s in zip(dec[cod], simp[cod]):
        assert len(r) == len(s) and all(abs(a[0] - b[0]) < q and abs(a[1] - b[1]) < q for a, b in zip(r, s)), cod
cajas_o = {c: caja(a) for c, a in orig.items()}
cajas_s = {c: caja(a) for c, a in dec.items()}


def asignar(lat, lon, anillos, cajas, tols):
    cands = [c for c, (a, b, cc, d) in cajas.items() if a <= lat <= cc and b <= lon <= d and dentro(lat, lon, anillos[c])]
    if cands:
        return min(cands, key=lambda c: (tols[c], c)), 'dentro'
    m = 0.05
    cerca = [c for c, (a, b, cc, d) in cajas.items() if a - m <= lat <= cc + m and b - m <= lon <= d + m]
    if not cerca:
        return None, 'fuera'
    c = min(cerca, key=lambda c: dist_borde(lat, lon, anillos[c]))
    return (c, 'cerca') if dist_borde(lat, lon, anillos[c]) <= 5000 else (None, 'fuera')


fuera_centro = [c for c in dec if asignar(app[c]['lat'], app[c]['lon'], dec, cajas_s, tol)[0] != c]
random.seed(7)
n = dif = n13 = dif13 = 0
ejemplos = []
for cod in sorted(orig):
    a, b, cc, d = cajas_o[cod]
    for _ in range(30):
        lat, lon = random.uniform(a, cc), random.uniform(b, d)
        if not dentro(lat, lon, orig[cod]):
            continue
        real = min([c for c, (a2, b2, c2, d2) in cajas_o.items() if a2 <= lat <= c2 and b2 <= lon <= d2 and dentro(lat, lon, orig[c])], key=lambda c: tol[c])
        got = asignar(lat, lon, dec, cajas_s, tol)[0]
        n += 1
        dif += got != real
        if cod.startswith('13'):
            n13 += 1
            dif13 += got != real
        if got != real and len(ejemplos) < 5:
            ejemplos.append((round(lat, 5), round(lon, 5), real, got, round(min(dist_borde(lat, lon, orig[real]), 1e9))))
pts_o = sum(len(r) for a in orig.values() for r in a)
pts_s = sum(len(r) for a in simp.values() for r in a)
print('comunas', len(datos['c']), 'puntos', pts_o, '->', pts_s, 'KB', round(len(js.encode()) / 1024))
print('centroides que no caen en su comuna:', fuera_centro)
print('puntos al azar', n, 'distintos', dif, 'RM', n13, 'distintos RM', dif13, 'ejemplos (lat, lon, real, app, m al borde)', ejemplos)
