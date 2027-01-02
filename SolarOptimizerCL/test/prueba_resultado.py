# Pantalla de resultado: un gráfico a la vez con pestañas, secciones que se abren, teclado e impresión.
# Abre index.html en Chrome sin cabeza, en escritorio (1.216 px) y en celular (390 px), sin internet.
# Uso, desde la carpeta del proyecto:  python3 test/prueba_resultado.py
import base64, os
from pathlib import Path
from playwright.sync_api import sync_playwright
CARPETA = Path(__file__).resolve().parent
URL = (CARPETA.parent / 'index.html').as_uri()
OUT = str(CARPETA / 'capturas'); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get('CHROME')
TESELA_VACIA = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==')
GRAFS = ['fuentes', 'iny', 'dia', 'boleta', 'flujo', 'mapa']
errores, fallas = [], []

def revisar(cond, texto):
    print(('  ok    ' if cond else '  FALLA ') + texto)
    if not cond: fallas.append(texto)

def visibles(pg):
    return pg.evaluate("Array.from(document.querySelectorAll('.panel-graf')).filter(x => !x.hidden).map(x => x.id)")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    for ancho, alto, nombre, movil in [(1216, 860, 'escritorio', False), (390, 844, 'celular', True)]:
        print(nombre)
        pg = b.new_page(viewport={'width': ancho, 'height': alto}, locale='es-CL', is_mobile=movil)
        pg.route('https://**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
        pg.goto(URL); pg.wait_for_timeout(500)
        for i in range(4):
            pg.click(f'#paso-{i} .acciones .boton.primario'); pg.wait_for_timeout(350)
        pg.wait_for_selector('#res-titulo', timeout=90000); pg.wait_for_timeout(600)
        revisar(visibles(pg) == ['pg-fuentes'], 'al llegar se ve un solo gráfico, el de energía usada')
        revisar(pg.evaluate('Object.keys(Chart.instances).length') == 1, 'solo se dibuja el gráfico visible')
        revisar(pg.evaluate("[...document.querySelectorAll('details.plegable, #det-explorar')].every(d => !d.open)"), 'la comparación, los supuestos y «Prueba otro tamaño» parten cerrados')
        revisar(pg.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0, 'sin desborde horizontal')
        alto_pag = pg.evaluate('document.documentElement.scrollHeight')
        revisar(alto_pag < (1700 if not movil else 2000), f'la página mide {alto_pag} px de alto')
        for g in GRAFS[1:]:
            pg.click(f'#pes-{g}'); pg.wait_for_timeout(350)
            ok = visibles(pg) == [f'pg-{g}'] and pg.get_attribute(f'#pes-{g}', 'aria-selected') == 'true'
            con_dato = pg.evaluate(f"!!document.querySelector('#pg-{g} canvas, #pg-{g} .matriz-van button, #pg-{g} .aviso')")
            revisar(ok and con_dato, f'la pestaña «{pg.inner_text("#pes-" + g)}» muestra su gráfico y oculta los demás')
        revisar(pg.evaluate("document.querySelectorAll('.pestanas [tabindex=\"0\"]').length") == 1, 'las pestañas son una sola parada de tabulación')
        if not movil:
            pg.focus('#pes-mapa'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(200)
            revisar(pg.evaluate('document.activeElement.id') == 'pes-fuentes' and visibles(pg) == ['pg-fuentes'], 'flecha derecha en la última pestaña vuelve a la primera')
            pg.keyboard.press('End'); pg.wait_for_timeout(200)
            revisar(visibles(pg) == ['pg-mapa'], 'la tecla Fin lleva a la última pestaña')
            titulo = pg.inner_text('#res-titulo')
            celdas = pg.query_selector_all('#res-mapa button')
            if celdas:
                celdas[len(celdas) // 2].click(); pg.wait_for_timeout(600)
                revisar(pg.evaluate("document.getElementById('det-explorar').open") and pg.is_visible('#ex-volver'), 'al elegir otro tamaño se abren los controles y aparece el botón para volver al óptimo')
                pg.click('#ex-volver'); pg.wait_for_timeout(500)
                revisar(pg.inner_text('#res-titulo') == titulo, 'el botón vuelve al tamaño óptimo')
            pg.click('#det-comp summary'); pg.wait_for_timeout(200)
            revisar(pg.is_visible('#res-comparacion table'), 'la comparación de alternativas se abre con un clic')
            pg.click('#det-comp summary')
            # impresión: el reporte lleva los seis gráficos y las secciones abiertas, y después todo vuelve a como estaba
            pg.emulate_media(media='print'); pg.evaluate("window.dispatchEvent(new Event('beforeprint'))"); pg.wait_for_timeout(500)
            revisar(len(visibles(pg)) == 6 and pg.evaluate("[...document.querySelectorAll('details.plegable')].every(d => d.open)"), 'el reporte impreso lleva los seis gráficos, la comparación y los supuestos')
            pg.pdf(path=f'{OUT}/reporte.pdf', format='A4', print_background=True)
            pg.evaluate("window.dispatchEvent(new Event('afterprint'))"); pg.emulate_media(media='screen'); pg.wait_for_timeout(400)
            revisar(visibles(pg) == ['pg-mapa'] and pg.evaluate("[...document.querySelectorAll('details.plegable')].every(d => !d.open)"), 'después de imprimir la pantalla vuelve a como estaba')
            for idioma in ['en', 'pt']:
                pg.click(f'[data-idioma="{idioma}"]'); pg.wait_for_timeout(500)
                revisar(visibles(pg) == ['pg-mapa'] and all(pg.inner_text(f'#pes-{g}').strip() for g in GRAFS), f'en {idioma} se conserva la pestaña elegida y todas tienen texto')
        pg.screenshot(path=f'{OUT}/resultado_{nombre}.png', full_page=True)
        pg.close()
    b.close()
print('ERRORES:', errores)
print(f'{len(fallas)} fallas')
raise SystemExit(1 if fallas or errores else 0)
