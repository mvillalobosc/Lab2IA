# Prueba del mapa del paso 1 con Playwright y Chrome.
# Para no depender de internet, las teselas de Esri se reemplazan por imágenes generadas aquí y los buscadores
# de direcciones (Photon y Nominatim) por respuestas con su mismo formato. Al final se bloquea todo para
# revisar los avisos sin conexión. Necesita Pillow, además de Playwright.
# Revisa: carga del mapa y contorno comunal, búsqueda de direcciones (lista, resultado único, respaldo en
# Nominatim, sin resultados, sin conexión y coordenadas escritas), marcador, dibujo con cierre en el primer
# punto y con doble clic, figura con lados cruzados, borrar y deshacer, paso 4, guardar y abrir la
# evaluación, cambio de región, y que la superficie mostrada sea la de los vértices guardados
# (integración numérica independiente sobre el elipsoide WGS84).
import io, json, math, os, re
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
import os, tempfile
from pathlib import Path
CARPETA = Path(__file__).resolve().parent
URL = (CARPETA.parent / 'index.html').as_uri()  # la app construida, en la carpeta del proyecto
OUT = str(CARPETA / 'capturas')  # capturas de pantalla (el .gitignore las ignora)
os.makedirs(OUT, exist_ok=True)
TMP = tempfile.gettempdir()
CHROME = os.environ.get('CHROME')  # ruta a Google Chrome; sin ella, Playwright usa su propio Chromium



def tesela(z, x, y):
    # imagen de prueba: tono que cambia por tesela, una grilla y "techos" grises, para ver bordes y escala
    im = Image.new('RGB', (256, 256), (96 + (x * 37) % 60, 120 + (y * 53) % 50, 88))
    d = ImageDraw.Draw(im)
    for k in range(0, 256, 32):
        d.line([(k, 0), (k, 255)], fill=(80, 96, 76))
        d.line([(0, k), (255, k)], fill=(80, 96, 76))
    d.rectangle([40, 50, 200, 150], fill=(176, 180, 186), outline=(120, 120, 124), width=3)
    b = io.BytesIO()
    im.save(b, 'PNG')
    return b.getvalue()


def servir(route):
    m = re.search(r'/tile/(\d+)/(\d+)/(\d+)', route.request.url)
    z, y, x = (int(v) for v in m.groups()) if m else (0, 0, 0)
    if 'World_Imagery' in route.request.url or 'World_Street_Map' in route.request.url:
        route.fulfill(status=200, content_type='image/png', body=tesela(z, x, y))
    else:  # capas de referencia (calles y nombres): transparentes
        b = io.BytesIO()
        Image.new('RGBA', (256, 256), (0, 0, 0, 0)).save(b, 'PNG')
        route.fulfill(status=200, content_type='image/png', body=b.getvalue())


# buscadores simulados: el modo de cada uno se cambia durante la prueba ('ok', 'vacio' o 'error')
MODO = {'photon': 'ok', 'nominatim': 'ok'}
PEDIDOS = []
PHOTON = {
    'libertador': [
        ([-70.68246, -33.44917], {'name': 'Universidad de Santiago de Chile', 'street': "Avenida Libertador Bernardo O'Higgins", 'housenumber': '3363',
                                  'district': 'Estación Central', 'city': 'Santiago', 'state': 'Región Metropolitana de Santiago', 'countrycode': 'CL'}),
        ([-70.65560, -33.44360], {'street': "Avenida Libertador Bernardo O'Higgins", 'housenumber': '1302', 'city': 'Santiago',
                                  'state': 'Región Metropolitana de Santiago', 'countrycode': 'CL'}),
        ([-109.43000, -27.14000], {'name': 'Avenida Atamu Tekena', 'city': 'Hanga Roa', 'countrycode': 'CL'}),  # Isla de Pascua: no disponible
        ([-58.38000, -34.60000], {'name': 'Avenida Libertador', 'city': 'Buenos Aires', 'countrycode': 'AR'}),   # otro país
    ],
    'puerto varas': [([-72.98540, -41.31950], {'name': 'Plaza de Armas', 'city': 'Puerto Varas', 'state': 'Región de Los Lagos', 'countrycode': 'CL'})],
}
NOMINATIM = [{'lat': '-33.0472', 'lon': '-71.6127', 'display_name': 'Plaza Sotomayor, Valparaíso, Provincia de Valparaíso, Región de Valparaíso, Chile'},
             {'lat': '-33.0245', 'lon': '-71.5518', 'display_name': 'Plaza Sotomayor, Viña del Mar, Provincia de Valparaíso, Región de Valparaíso, Chile'}]


def buscador(route):
    url = route.request.url
    PEDIDOS.append(url)
    clave = 'photon' if 'photon.komoot.io' in url else 'nominatim'
    if MODO[clave] == 'error':
        route.fulfill(status=503, body='')
        return
    if clave == 'photon':
        q = url.lower().replace('+', ' ').replace('%20', ' ')
        feats = [] if MODO['photon'] == 'vacio' else next((v for k, v in PHOTON.items() if k in q), [])
        body = {'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': c}, 'properties': p} for c, p in feats]}
    else:
        body = [] if MODO['nominatim'] == 'vacio' else NOMINATIM
    route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(body))


A, F = 6378137.0, 1 / 298.257223563
E2 = F * (2 - F)


def area_referencia(pts, franjas=20000):
    # área elipsoidal por franjas (método independiente del de la app)
    la = [p[0] for p in pts]
    p0, p1 = min(la), max(la)
    d = (p1 - p0) / franjas
    tot = 0.0
    for s in range(franjas):
        phi = p0 + (s + 0.5) * d
        cortes = []
        for i in range(len(pts)):
            u, v = pts[i], pts[(i + 1) % len(pts)]
            if (u[0] > phi) != (v[0] > phi):
                cortes.append(u[1] + (v[1] - u[1]) * (phi - u[0]) / (v[0] - u[0]))
        cortes.sort()
        ancho = sum(cortes[k + 1] - cortes[k] for k in range(0, len(cortes) - 1, 2))
        sn = math.sin(math.radians(phi))
        w = math.sqrt(1 - E2 * sn * sn)
        M, N = A * (1 - E2) / w ** 3, A / w
        tot += math.radians(ancho) * M * N * math.cos(math.radians(phi)) * math.radians(d)
    return tot


def numero(txt):
    # "33.280 m²" (es-CL) -> 33280
    m = re.search(r'([\d.]+)\s*m²', txt)
    return int(m.group(1).replace('.', '')) if m else None


res, errores = {}, []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1366, 'height': 900}, locale='es-CL', accept_downloads=True)
    pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
    otras = []
    pg.on('request', lambda r: otras.append(r.url) if not r.url.startswith(('file:', 'data:', 'blob:', 'https://server.arcgisonline.com/', 'https://photon.komoot.io/', 'https://nominatim.openstreetmap.org/')) else None)
    pg.route('https://server.arcgisonline.com/**', servir)
    pg.route('https://photon.komoot.io/**', buscador)
    pg.route('https://nominatim.openstreetmap.org/**', buscador)
    pg.goto(URL)
    pg.wait_for_timeout(1000)
    # 0. por omisión el paso 1 está en modo simple, como antes: sin mapa
    res['modo_inicial'] = pg.eval_on_selector('input[name="modoUbic"]:checked', 'e => e.value')
    res['mapa_en_simple'] = pg.locator('#mapa').count()
    pg.click('input[name="modoUbic"][value="mapa"] + span')
    pg.wait_for_timeout(1200)
    res['teselas_cargadas'] = pg.locator('#mapa img.leaflet-tile-loaded').count()
    res['contorno_comuna'] = pg.locator('#mapa .leaflet-overlay-pane path').count()
    res['texto_inicial'] = pg.inner_text('#mapa-texto')
    res['borrar_deshabilitado'] = pg.is_disabled('#mapa-borrar')
    pg.screenshot(path=f'{OUT}/mapa_1_inicio.png', full_page=True)

    # 1. búsqueda de dirección: lista con dos resultados (se descartan Isla de Pascua y Argentina)
    pg.click('#btn-buscar')
    pg.wait_for_timeout(200)
    res['busqueda_vacia'] = pg.inner_text('#err-f-direccion') if pg.locator('#err-f-direccion').count() else None
    pg.fill('#f-direccion', "Libertador Bernardo O'Higgins 3363")
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_selector('.resultado-dir')
    res['resultados'] = pg.locator('.resultado-dir').all_inner_texts()
    res['fuente_resultados'] = pg.inner_text('.fuente-dir')
    res['pedido_photon'] = PEDIDOS[-1]
    pg.screenshot(path=f'{OUT}/mapa_0_busqueda.png', full_page=False)
    pg.click('.resultado-dir >> nth=0')
    pg.wait_for_timeout(800)
    res['region'] = pg.eval_on_selector('#f-region', 'e => e.value')
    res['comuna'] = pg.eval_on_selector('#f-comuna', 'e => e.options[e.selectedIndex].text')
    res['msj_comuna'] = pg.inner_text('#mapa-msj')
    res['campo_tras_elegir'] = pg.input_value('#f-direccion')
    res['pin'] = pg.locator('#mapa .pin-empresa').count()
    res['nota_sitio'] = 'La posición del sol se calcula en el punto que marcaste' in pg.inner_text('#vista-0')

    # 2. dibujo de un rectángulo de 240 x 140 px alrededor del centro; se cierra con clic en el primer punto
    def centro():
        # el centro del mapa en la pantalla (se recalcula porque los clics en botones pueden desplazar la página)
        pg.locator('#mapa').scroll_into_view_if_needed()
        c = pg.locator('#mapa').bounding_box()
        return c['x'] + c['width'] / 2, c['y'] + c['height'] / 2

    cx, cy = centro()
    pg.click('#mapa-dibujar')
    res['dibujar_presionado'] = pg.get_attribute('#mapa-dibujar', 'aria-pressed')
    for dx, dy in [(-120, -70), (120, -70), (120, 70), (-120, 70)]:
        pg.mouse.click(cx + dx, cy + dy)
        pg.wait_for_timeout(120)
    res['texto_cerrar'] = pg.inner_text('#mapa-texto')
    pg.mouse.click(cx - 120, cy - 70)
    pg.wait_for_timeout(500)
    res['texto_1'] = pg.inner_text('#mapa-texto')
    res['etiqueta_1'] = pg.locator('#mapa .etiqueta-area').all_inner_texts()

    # 3. segunda figura (triángulo) cerrada con doble clic en su último punto
    cx, cy = centro()
    pg.click('#mapa-dibujar')
    for dx, dy in [(-150, 90), (-60, 90)]:
        pg.mouse.click(cx + dx, cy + dy)
        pg.wait_for_timeout(120)
    pg.mouse.dblclick(cx - 100, cy + 140)
    pg.wait_for_timeout(500)
    res['texto_2'] = pg.inner_text('#mapa-texto')

    # 4. Esc cancela un dibujo a medias; "Deshacer punto" quita el último
    cx, cy = centro()
    pg.click('#mapa-dibujar')
    for dx, dy in [(140, 100), (180, 100), (180, 140)]:
        pg.mouse.click(cx + dx, cy + dy)
        pg.wait_for_timeout(100)
    pg.click('[data-mapa="deshacer"]')
    res['tras_deshacer'] = pg.inner_text('#mapa-texto')
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(300)
    res['tras_esc'] = pg.inner_text('#mapa-texto')

    # 5. figura con lados cruzados (corbata): queda en rojo y no se suma
    cx, cy = centro()
    pg.click('#mapa-dibujar')
    for dx, dy in [(150, -140), (210, -90), (210, -140), (150, -90)]:
        pg.mouse.click(cx + dx, cy + dy)
        pg.wait_for_timeout(100)
    pg.click('[data-mapa="terminar"]')
    pg.wait_for_timeout(400)
    res['texto_cruce'] = pg.inner_text('#mapa-texto')
    pg.screenshot(path=f'{OUT}/mapa_2_dibujo.png', full_page=True)

    # 6. borrar la corbata con su menú y deshacer el borrado; después borrarla de nuevo
    def clic_corbata():
        c = pg.locator('#mapa path[stroke="#C8102E"]').first.bounding_box()
        pg.mouse.click(c['x'] + c['width'] * 0.17, c['y'] + c['height'] * 0.5)

    centro()
    clic_corbata()
    pg.wait_for_timeout(300)
    res['menu'] = pg.locator('.menu-techo').count()
    pg.click('.menu-techo button')
    pg.wait_for_timeout(300)
    res['msj_borrada'] = pg.inner_text('#mapa-msj')
    pg.click('[data-mapa="recuperar"]')
    pg.wait_for_timeout(300)
    res['tras_recuperar'] = pg.inner_text('#mapa-texto')
    centro()
    clic_corbata()
    pg.wait_for_timeout(300)
    pg.click('.menu-techo button')
    pg.wait_for_timeout(300)
    res['texto_final_p1'] = pg.inner_text('#mapa-texto')

    # 7. guardar y revisar los vértices y la superficie con el método independiente
    with pg.expect_download() as d:
        pg.click('#btn-guardar')
    ruta = os.path.join(TMP, 'evaluacion_mapa.json')
    d.value.save_as(ruta)
    est = json.load(open(ruta))['estado']
    res['guardado_ubicacion'] = est['ubicacion']
    res['guardado_figuras'] = [len(r) for r in est['techos']]
    ref = sum(area_referencia(r) for r in est['techos'])
    res['area_mostrada'] = numero(res['texto_final_p1'])
    res['area_independiente'] = round(ref, 1)
    res['area_estado'] = (est['area'], est['areaDibujo'])

    # 8. paso 4: la superficie llega del dibujo
    for i in range(3):
        pg.click(f'#paso-{i} .acciones .boton.primario')
        pg.wait_for_timeout(500)
    res['p4_area'] = pg.input_value('#f-area')
    res['p4_ayuda'] = pg.inner_text('#f-area >> xpath=ancestor::div[contains(@class,"campo")]')

    # 9. volver al paso 1, cambiar de región: el marcador se quita y el dibujo se conserva
    pg.click('.nodo[data-paso="0"]')
    pg.wait_for_timeout(900)
    res['vuelta_pin'] = pg.locator('#mapa .pin-empresa').count()
    res['vuelta_figuras'] = pg.locator('#mapa .etiqueta-area').count()
    # tras volver al paso, cada botón actúa una sola vez (antes, los oyentes se acumulaban)
    pg.click('#mapa-dibujar')
    res['vuelta_modo_dibujo'] = pg.get_attribute('#mapa-dibujar', 'aria-pressed')
    pg.keyboard.press('Escape')
    n0 = len(PEDIDOS)
    pg.fill('#f-direccion', 'Plaza de Armas, Puerto Varas')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(800)
    res['vuelta_pedidos_por_busqueda'] = len(PEDIDOS) - n0
    pg.click('.nodo[data-paso="0"]')  # se rehace el paso (vuelve a la comuna elegida por la búsqueda)
    pg.wait_for_timeout(600)
    pg.select_option('#f-region', '05')
    pg.wait_for_timeout(800)
    res['region_nueva'] = pg.eval_on_selector('#f-comuna', 'e => e.options[e.selectedIndex].text')
    res['msj_region'] = pg.inner_text('#mapa-msj')
    res['pin_tras_region'] = pg.locator('#mapa .pin-empresa').count()

    # 9b. modo simple: sin mapa, sin nota del punto marcado y con la ayuda de siempre en el paso 4
    pg.click('input[name="modoUbic"][value="simple"] + span')
    pg.wait_for_timeout(500)
    res['simple_mapa'] = pg.locator('#mapa').count()
    res['simple_nota_sitio'] = 'La posición del sol se calcula en el punto que marcaste' in pg.inner_text('#vista-0')
    for i in range(3):
        pg.click(f'#paso-{i} .acciones .boton.primario')
        pg.wait_for_timeout(400)
    res['simple_p4_ayuda'] = pg.inner_text('#f-area >> xpath=ancestor::div[contains(@class,"campo")]').split('\n')[-1]
    pg.click('.nodo[data-paso="0"]')
    pg.wait_for_timeout(500)

    # 10. abrir la evaluación guardada: vuelve la comuna, el marcador y el dibujo
    pg.set_input_files('#archivo-escenario', ruta)
    pg.wait_for_selector('#res-titulo', timeout=60000)
    pg.wait_for_timeout(600)
    pg.click('.nodo[data-paso="0"]')
    pg.wait_for_timeout(900)
    res['abierta_modo'] = pg.eval_on_selector('input[name="modoUbic"]:checked', 'e => e.value')
    res['abierta_comuna'] = pg.eval_on_selector('#f-comuna', 'e => e.options[e.selectedIndex].text')
    res['abierta_pin'] = pg.locator('#mapa .pin-empresa').count()
    res['abierta_texto'] = pg.inner_text('#mapa-texto')

    # 11. resultado único: se elige solo (Puerto Varas, región de Los Lagos)
    pg.fill('#f-direccion', 'Plaza de Armas, Puerto Varas')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(900)
    res['unico_comuna'] = pg.eval_on_selector('#f-comuna', 'e => e.options[e.selectedIndex].text')
    res['unico_lista'] = pg.locator('.resultado-dir').count()
    # 12. Photon no responde: respaldo en Nominatim, sesgado a la comuna y limitado a Chile
    MODO['photon'] = 'error'
    pg.fill('#f-direccion', 'Plaza Sotomayor')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_selector('.resultado-dir')
    res['respaldo_resultados'] = pg.locator('.resultado-dir').all_inner_texts()
    res['respaldo_fuente'] = pg.inner_text('.fuente-dir')
    res['pedido_nominatim'] = PEDIDOS[-1]
    # 13. ambos responden sin resultados / ninguno responde
    MODO['photon'] = MODO['nominatim'] = 'vacio'
    pg.fill('#f-direccion', 'calle que no existe 999')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(500)
    res['sin_resultados'] = pg.inner_text('#dir-resultados')
    MODO['photon'] = MODO['nominatim'] = 'error'
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(500)
    res['sin_buscador'] = pg.inner_text('#dir-resultados')
    MODO['photon'] = MODO['nominatim'] = 'ok'
    # 14. coordenadas escritas en el buscador; fuera de Chile; en el mar frente a Valparaíso
    pg.fill('#f-direccion', '-33.44917, -70.68246')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(600)
    res['coord_comuna'] = pg.eval_on_selector('#f-comuna', 'e => e.options[e.selectedIndex].text')
    pg.fill('#f-direccion', '48.8584, 2.2945')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(400)
    res['coord_fuera'] = pg.inner_text('#mapa-msj')
    pg.fill('#f-direccion', '-33.0300, -71.6600')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(600)
    res['mar_comuna'] = pg.eval_on_selector('#f-comuna', 'e => e.options[e.selectedIndex].text')
    res['mar_msj'] = pg.inner_text('#mapa-msj')
    pg.close()

    # capturas: 1216 px con dibujo, celular, y en inglés
    for ancho, alto, nombre, movil in [(1216, 860, 'mapa_3_1216', False), (390, 844, 'mapa_4_celular', True)]:
        pg = b.new_page(viewport={'width': ancho, 'height': alto}, locale='es-CL', is_mobile=movil, device_scale_factor=2 if movil else 1)
        pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
        pg.route('https://server.arcgisonline.com/**', servir)
        pg.route('https://photon.komoot.io/**', buscador)
        pg.goto(URL)
        pg.wait_for_timeout(1000)
        pg.set_input_files('#archivo-escenario', ruta)
        pg.wait_for_selector('#res-titulo', timeout=60000)
        pg.click('.nodo[data-paso="0"]')
        pg.wait_for_timeout(1200)
        pg.screenshot(path=f'{OUT}/{nombre}.png', full_page=True)
        pg.close()
    pg = b.new_page(viewport={'width': 1216, 'height': 860}, locale='en-US')
    pg.route('https://server.arcgisonline.com/**', servir)
    pg.goto(URL)
    pg.wait_for_timeout(600)
    pg.click('[data-idioma="en"]')
    pg.wait_for_timeout(500)
    pg.click('input[name="modoUbic"][value="mapa"] + span')
    pg.wait_for_timeout(800)
    res['ingles'] = pg.inner_text('.mapa-campo .etiqueta') + ' | ' + pg.inner_text('#mapa-texto')
    pg.screenshot(path=f'{OUT}/mapa_5_ingles.png', full_page=False)
    pg.close()

    # 15. sin conexión: se bloquean las teselas y los buscadores; aparecen los avisos y el contorno de la comuna sigue
    pg = b.new_page(viewport={'width': 1216, 'height': 860}, locale='es-CL')
    pg.route('https://server.arcgisonline.com/**', lambda r: r.abort())
    pg.route('https://photon.komoot.io/**', lambda r: r.abort())
    pg.route('https://nominatim.openstreetmap.org/**', lambda r: r.abort())
    pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
    pg.goto(URL)
    pg.wait_for_timeout(600)
    pg.click('input[name="modoUbic"][value="mapa"] + span')
    pg.wait_for_timeout(1500)
    res['sin_red_aviso'] = pg.inner_text('#mapa-sin-red') if pg.locator('#mapa-sin-red').count() else None
    res['sin_red_contorno'] = pg.locator('#mapa .leaflet-overlay-pane path').count()
    pg.fill('#f-direccion', 'Moneda 1000, Santiago')
    pg.press('#f-direccion', 'Enter')
    pg.wait_for_timeout(800)
    res['sin_red_busqueda'] = pg.inner_text('#dir-resultados')
    pg.screenshot(path=f'{OUT}/mapa_6_sin_red.png', full_page=False)
    pg.close()
    b.close()

for k, v in res.items():
    print(f'{k}: {v}')
print('solicitudes a otros servidores:', otras or 'ninguna')
reales = [e for e in errores if 'status of 503' not in e]  # los 503 son los fallos simulados del buscador
print('ERRORES:', reales)
