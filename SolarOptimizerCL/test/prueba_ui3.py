# Revisiones puntuales: IVA, portugués, diálogo de metodología, alerta BT1, formato de precios y teclado.
import json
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
    pg = b.new_page(viewport={'width': 1366, 'height': 900}, locale='es-CL')
    pg.route('https://server.arcgisonline.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))  # sin internet en las pruebas
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
    pg.goto(URL); pg.wait_for_timeout(600)
    # diálogo de metodología
    pg.click('#btn-metodo'); pg.wait_for_timeout(300)
    pg.screenshot(path=f'{OUT}/metodo.png')
    print('dialogo abierto:', pg.eval_on_selector('#dialogo-metodo', 'd => d.open'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    print('dialogo cerrado con Esc:', not pg.eval_on_selector('#dialogo-metodo', 'd => d.open'))
    # teclado: Tab hasta Continuar y Enter
    pg.click('#paso-0 .acciones .boton.primario'); pg.wait_for_timeout(400)
    pg.click('#paso-1 .acciones .boton.primario'); pg.wait_for_timeout(500)
    v = lambda: pg.input_value('#f-p-e_bt')
    total = lambda: pg.inner_text('#vista-2 .dato b')
    print('precio energía sin IVA:', v(), '| boleta:', total(), '| cargo fijo:', pg.input_value('#f-p-fijo'), '| inyección:', pg.input_value('#f-p-iny_bt'))
    pg.check('#f-iva'); pg.wait_for_timeout(500)
    print('precio energía con IVA:', v(), '| boleta:', total(), '| inyección (sin IVA):', pg.input_value('#f-p-iny_bt'))
    pg.uncheck('#f-iva'); pg.wait_for_timeout(400)
    # editar un precio: sello cambia a "Tu valor" y aparece "Volver a los precios del pliego tarifario"
    pg.click('#ed-precios > summary'); pg.wait_for_timeout(300)
    pg.fill('#f-p-e_bt', '160,5'); pg.wait_for_timeout(500)
    print('sello tras editar:', pg.inner_text('#s-e_bt'), '| restaurar visible:', pg.is_visible('#f-restaurar'), '| boleta:', total())
    pg.click('#f-restaurar'); pg.wait_for_timeout(400)
    print('tras restaurar:', v(), pg.inner_text('#s-e_bt'))
    # BT1 con consumo de empresa: alerta
    pg.check('input[name="opcion"][value="BT1"]', force=True); pg.wait_for_timeout(500)
    print('alerta BT1:', pg.inner_text('#p3-alerta'))
    pg.screenshot(path=f'{OUT}/p3_bt1.png', full_page=True)
    # portugués
    pg.click('button[data-idioma="pt"]'); pg.wait_for_timeout(500)
    print('PT titulo paso:', pg.inner_text('#paso-2 h2'), '| precio energía:', v())
    pg.screenshot(path=f'{OUT}/p3_pt.png', full_page=False)
    pg.click('button[data-idioma="en"]'); pg.wait_for_timeout(500)
    print('EN precio energía:', v(), '| fijo:', pg.input_value('#f-p-fijo'))
    b.close()
print('ERRORES:', errores)
