# Recorre la app en Chrome sin cabeza: pasos, cálculo, idiomas, archivo CSV y errores de consola.
import sys, json, time
from playwright.sync_api import sync_playwright
import os, tempfile
from pathlib import Path
CARPETA = Path(__file__).resolve().parent
URL = (CARPETA.parent / 'index.html').as_uri()  # la app construida, en la carpeta del proyecto
OUT = str(CARPETA / 'capturas')  # capturas de pantalla (el .gitignore las ignora)
os.makedirs(OUT, exist_ok=True)
TMP = tempfile.gettempdir()
CHROME = os.environ.get('CHROME')  # ruta a Google Chrome; sin ella, Playwright usa su propio Chromium
import base64
TESELA_VACIA = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==')  # PNG de 1 x 1
errores = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1366, 'height': 900}, device_scale_factor=1, locale='es-CL')
    pg.route('https://server.arcgisonline.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))  # sin internet en las pruebas
    pg.on('console', lambda m: errores.append('console.' + m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
    pg.goto(URL); pg.wait_for_timeout(1200)
    pg.screenshot(path=f'{OUT}/p1.png', full_page=True)
    pg.click('#paso-0 .boton.primario'); pg.wait_for_timeout(800)
    pg.screenshot(path=f'{OUT}/p2.png', full_page=True)
    pg.click('#paso-1 .boton.primario'); pg.wait_for_timeout(800)
    pg.screenshot(path=f'{OUT}/p3.png', full_page=True)
    pg.click('#paso-2 .boton.primario'); pg.wait_for_timeout(800)
    pg.screenshot(path=f'{OUT}/p4.png', full_page=True)
    t0 = time.time()
    pg.click('#paso-3 .boton.primario')
    pg.wait_for_selector('#res-titulo', timeout=60000); pg.wait_for_timeout(900)
    print('calculo', round(time.time() - t0, 1), 's')
    pg.screenshot(path=f'{OUT}/p5.png', full_page=True)
    print('titulo:', pg.inner_text('#res-titulo'))
    print('sub:', pg.inner_text('#res-sub'))
    print('cifras:', pg.inner_text('#res-cifras').replace('\n', ' | '))
    pg.evaluate("document.getElementById('det-comp').open = true")  # la comparación es una sección que se abre
    print(pg.inner_text('#res-comparacion'))
    # idioma inglés en resultados
    pg.click('button[data-idioma="en"]'); pg.wait_for_timeout(700)
    print('EN titulo:', pg.inner_text('#res-titulo'))
    pg.screenshot(path=f'{OUT}/p5_en.png', full_page=False)
    pg.click('button[data-idioma="es"]'); pg.wait_for_timeout(500)
    # móvil
    m = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, locale='es-CL')
    m.route('https://server.arcgisonline.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))  # sin internet en las pruebas
    m.on('pageerror', lambda e: errores.append('movil pageerror: ' + str(e)))
    m.goto(URL); m.wait_for_timeout(1000)
    m.screenshot(path=f'{OUT}/m1.png', full_page=True)
    b.close()
print('ERRORES:', json.dumps(errores, ensure_ascii=False, indent=1))
