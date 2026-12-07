# Capturas de cada paso para revisar alineación y ayudas (1216 px de ancho, como la pantalla del usuario, y celular).
import json, sys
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
    for ancho, alto, pref, movil in [(1216, 860, 'w', False), (390, 844, 'm', True)]:
        pg = b.new_page(viewport={'width': ancho, 'height': alto}, locale='es-CL', device_scale_factor=1 if not movil else 2, is_mobile=movil)
        pg.route('https://server.arcgisonline.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))  # sin internet en las pruebas
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
        pg.goto(URL); pg.wait_for_timeout(700)
        # abre la primera ayuda de la vista para ver cómo se despliega
        pg.click('#vista-0 .ayuda-btn'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{OUT}/{pref}1.png', full_page=True)
        for i in range(1, 4):
            pg.click(f'#paso-{i-1} .acciones .boton.primario'); pg.wait_for_timeout(500)
            if i == 2:
                pg.click('#p3-precios .ayuda-btn'); pg.wait_for_timeout(150)
            pg.screenshot(path=f'{OUT}/{pref}{i+1}.png', full_page=True)
        if not movil:
            pg.click('#paso-3 details.avanzado summary'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}/{pref}4b.png', full_page=True)
        pg.click('#paso-3 .acciones .boton.primario'); pg.wait_for_selector('#res-titulo', timeout=60000); pg.wait_for_timeout(700)
        pg.click('#res-cifras .ayuda-btn'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{OUT}/{pref}5.png', full_page=True)
        pg.click('#btn-metodo'); pg.wait_for_timeout(300)
        pg.screenshot(path=f'{OUT}/{pref}_ayuda.png')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        with pg.expect_download() as d:
            pg.click('#btn-guardar')
        pg.wait_for_timeout(300)
        print(pref, 'guardado:', d.value.suggested_filename, '| aviso:', pg.inner_text('#aviso-flotante'))
        pg.screenshot(path=f'{OUT}/{pref}_guardar.png')
        pg.close()
    b.close()
print('ERRORES:', errores)
