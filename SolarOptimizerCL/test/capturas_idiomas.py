# Paso Sistema y cifras del resultado en inglés y portugués, para revisar que nada se descuadre con textos más largos.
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
    for l in ['en', 'pt']:
        pg = b.new_page(viewport={'width': 1216, 'height': 860}, locale='es-CL')
        pg.route('https://server.arcgisonline.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))  # sin internet en las pruebas
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(500)
        pg.click(f'button[data-idioma="{l}"]'); pg.wait_for_timeout(300)
        for i in range(3):
            pg.click(f'#paso-{i} .acciones .boton.primario'); pg.wait_for_timeout(400)
        pg.screenshot(path=f'{OUT}/{l}4.png', clip={'x': 0, 'y': 0, 'width': 1216, 'height': 980})
        pg.click('#paso-3 .acciones .boton.primario'); pg.wait_for_selector('#res-titulo', timeout=60000); pg.wait_for_timeout(500)
        pg.screenshot(path=f'{OUT}/{l}5.png', clip={'x': 0, 'y': 190, 'width': 1216, 'height': 470})
        pg.close()
    b.close()
print('ERRORES:', errores)
