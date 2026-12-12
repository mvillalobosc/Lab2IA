# Descarga de NASA POWER las series horarias reales de 2025 de cada comuna y las deja en build/horario.js
# (window.HORARIO) para incrustarlas en index.html. La app no genera datos de radiación: usa estas series.
# Uso: python3 -I scripts/build_horario.py CARPETA_APP CARPETA_CACHE
#   CARPETA_CACHE guarda un JSON por comuna; si ya está, no se vuelve a descargar.
# Variables (API horaria de NASA POWER, comunidad RE, hora UTC):
#   ALLSKY_SFC_SW_DWN  radiación global horizontal, W/m2 (media de la hora)
#   ALLSKY_SFC_SW_DIFF radiación difusa horizontal, W/m2
#   T2M                temperatura del aire a 2 m, °C
# Codificación: un byte por hora y variable, en base64; g y d en pasos de 5 W/m2, t = (T + 30) * 3.
# Las comunas que caen en la misma celda de NASA POWER comparten serie (se deduplican por contenido).
import base64, concurrent.futures as cf, hashlib, json, os, sys, time, urllib.request

W, CACHE = sys.argv[1], sys.argv[2]
ANIO = 2025
os.makedirs(CACHE, exist_ok=True)
s = open(f'{W}/build/datos.js', encoding='utf-8').read()
comunas = json.loads(s[s.index('window.DATOS=') + 13:].rstrip(';\n '))['comunas']

def descargar(c):
    fn = f"{CACHE}/{c['c']}.json"
    if os.path.exists(fn) and os.path.getsize(fn) > 100000:
        return
    url = ('https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=ALLSKY_SFC_SW_DWN,ALLSKY_SFC_SW_DIFF,T2M'
           f"&community=RE&longitude={c['lon']}&latitude={c['lat']}&start={ANIO}0101&end={ANIO}1231&format=JSON&time-standard=UTC")
    for intento in range(4):
        try:
            b = urllib.request.urlopen(url, timeout=120).read()
            if 'properties' in json.loads(b):
                open(fn, 'wb').write(b)
                return
        except Exception:
            time.sleep(5 * (intento + 1))
    raise SystemExit(f"No se pudo descargar la comuna {c['c']}")

with cf.ThreadPoolExecutor(6) as ex:
    list(ex.map(descargar, comunas))

def a_bytes(valores, f):
    return bytes(max(0, min(255, round(f(v)))) for v in valores)

celdas, indice, mapa = [], {}, {}
for c in comunas:
    P = json.load(open(f"{CACHE}/{c['c']}.json"))['properties']['parameter']
    horas = sorted(P['ALLSKY_SFC_SW_DWN'])
    if len(horas) != 8760:
        raise SystemExit(f"La comuna {c['c']} no tiene 8760 horas")
    g = [P['ALLSKY_SFC_SW_DWN'][h] for h in horas]
    d = [P['ALLSKY_SFC_SW_DIFF'][h] for h in horas]
    t = [P['T2M'][h] for h in horas]
    if min(g + d + t) < -900:
        raise SystemExit(f"La comuna {c['c']} tiene horas sin dato")
    G = a_bytes(g, lambda v: v / 5)
    D = a_bytes([min(a, b) for a, b in zip(d, g)], lambda v: v / 5)
    T = a_bytes(t, lambda v: (v + 30) * 3)
    clave = hashlib.md5(G + D + T).hexdigest()
    if clave not in indice:
        indice[clave] = len(celdas)
        celdas.append({k: base64.b64encode(v).decode() for k, v in (('g', G), ('d', D), ('t', T))})
    mapa[c['c']] = indice[clave]

H = {'anio': ANIO, 'n': 8760, 'escala': {'g': 5, 'd': 5, 't': 3, 't0': -30}, 'celdas': celdas, 'comuna': mapa}
cab = ('/* Radiación y temperatura horarias reales, una serie por comuna (las comunas que caen en la misma celda\n'
       '   de NASA POWER comparten serie). Fuente: NASA POWER, API horaria (comunidad RE), año 2025 completo,\n'
       '   hora UTC, en las coordenadas de cada comuna: ALLSKY_SFC_SW_DWN (global horizontal, W/m2),\n'
       '   ALLSKY_SFC_SW_DIFF (difusa horizontal, W/m2) y T2M (temperatura a 2 m, °C).\n'
       '   Generado por scripts/build_horario.py. Codificación: bytes en base64; g y d en pasos de 5 W/m2;\n'
       '   t = (T + 30) * 3. */\n')
open(f'{W}/build/horario.js', 'w', encoding='utf-8').write(cab + 'window.HORARIO=' + json.dumps(H, separators=(',', ':')) + ';')
print('comunas', len(mapa), 'series', len(celdas))
