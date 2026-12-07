# Verifica que la app, en el modo simple (el de partida), no pide nada a internet: recorre los cinco pasos y registra
# cada solicitud que no sea file:, data: o blob:, separando las teselas del mapa de cualquier otra.
from playwright.sync_api import sync_playwright
import os, tempfile
from pathlib import Path
CARPETA = Path(__file__).resolve().parent
URL = (CARPETA.parent / 'index.html').as_uri()  # la app construida, en la carpeta del proyecto
OUT = str(CARPETA / 'capturas')  # capturas de pantalla (el .gitignore las ignora)
os.makedirs(OUT, exist_ok=True)
TMP = tempfile.gettempdir()
CHROME = os.environ.get('CHROME')  # ruta a Google Chrome; sin ella, Playwright usa su propio Chromium
externas = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    pg = b.new_page(locale='es-CL')
    pg.on('request', lambda r: externas.append(r.url) if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
    pg.goto(URL); pg.wait_for_timeout(800)
    for i in range(3):
        pg.click(f'#paso-{i} .acciones .boton.primario'); pg.wait_for_timeout(400)
    pg.click('#paso-3 .acciones .boton.primario'); pg.wait_for_selector('#res-titulo', timeout=60000); pg.wait_for_timeout(500)
    pg.click('#btn-metodo'); pg.wait_for_timeout(300)
    fuentes = pg.evaluate('document.fonts.check("16px Lexend") && Array.from(document.fonts).filter(f => f.status === "loaded").map(f => f.family + " " + f.weight)')
    b.close()
teselas = [u for u in externas if u.startswith('https://server.arcgisonline.com/ArcGIS/rest/services/') and '/MapServer/tile/' in u]
otras = [u for u in externas if u not in teselas]
print('teselas del mapa pedidas:', len(teselas)); print('otras solicitudes externas:', otras or 'ninguna'); print('fuentes cargadas:', fuentes)
