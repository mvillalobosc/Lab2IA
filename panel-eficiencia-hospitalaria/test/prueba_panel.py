"""Pruebas del panel con Playwright, sin red: abre index.html con doble clic (file://)."""
import sys, pathlib, csv
from playwright.sync_api import sync_playwright
RAIZ = pathlib.Path(__file__).resolve().parent.parent
APP = (RAIZ / 'index.html').as_uri()
CAPS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
fallas = []
def ok(c, m):
    print(('PASA  ' if c else 'FALLA ') + m)
    if not c: fallas.append(m)
filas = list(csv.DictReader(open(RAIZ / 'data' / 'eficiencia_hospital_anio.csv', encoding='utf-8')))
def fila(cod, anio): return next(f for f in filas if f['cod_estab'] == str(cod) and f['anio'] == str(anio))
with sync_playwright() as p:
    b = p.chromium.launch()
    for nombre, vp in (('escritorio', {'width': 1366, 'height': 850}), ('celular', {'width': 390, 'height': 800})):
        ctx = b.new_context(viewport=vp, locale='es-CL'); pg = ctx.new_page()
        errs, reqs = [], []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('request', lambda r: reqs.append(r.url) if not r.url.startswith('file:') else None)
        pg.goto(APP); pg.wait_for_selector('#tabla-hosp tbody tr')
        n = sum(1 for f in filas if f['anio'] == '2024' and f['incluido'] == 'TRUE')
        ok(pg.locator('#tabla-hosp tbody tr').count() == n, f'[{nombre}] la tabla de 2024 lista los {n} hospitales comparados')
        ok(pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'[{nombre}] sin desplazamiento horizontal en el inicio')
        if CAPS: pg.screenshot(path=str(CAPS / f'{nombre}_inicio.png'))
        # ordenar por egresos
        pg.click('#tabla-hosp th button:has-text("Egresos")')
        mayor = max((f for f in filas if f['anio'] == '2024' and f['incluido'] == 'TRUE'), key=lambda f: float(f['egresos']))
        ok(mayor['estab'] in pg.locator('#tabla-hosp tbody tr').first.inner_text(), f'[{nombre}] ordenar por egresos deja primero a {mayor["estab"][:40]}')
        # buscador
        pg.fill('#buscar', 'barros luco'); pg.wait_for_selector('#sugerencias [role=option]')
        pg.keyboard.press('ArrowDown'); pg.keyboard.press('Enter'); pg.wait_for_selector('#veredicto')
        ok('Barros Luco' in pg.inner_text('h1'), f'[{nombre}] el buscador abre el hospital con teclado')
        f24 = fila(113100, 2024)
        ok(pg.inner_text('#veredicto .cifra').startswith(str(round(float(f24['eficiencia']) * 100)) + '%'), f'[{nombre}] la cifra grande coincide con la base ({round(float(f24["eficiencia"])*100)}%)')
        ok(f'lugar {f24["puesto"]} de {f24["n_anio"]}' in pg.inner_text('#veredicto'), f'[{nombre}] el lugar coincide con la base')
        egr = f'{int(float(f24["egresos"])):,}'.replace(',', '.')
        ok(egr in pg.inner_text('.cifras'), f'[{nombre}] los egresos de 2024 coinciden con la base ({egr})')
        ok(pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'[{nombre}] sin desplazamiento horizontal en el hospital')
        if CAPS: pg.screenshot(path=str(CAPS / f'{nombre}_hospital.png'), full_page=True)
        # pestañas con teclado
        pg.focus('#pes-ef'); pg.keyboard.press('ArrowRight')
        ok(pg.get_attribute('#pes-egr', 'aria-selected') == 'true' and pg.locator('svg.graf').count() == 1, f'[{nombre}] las flechas cambian de gráfico y hay uno solo a la vez')
        pg.click('#pes-gasto'); 
        if CAPS: pg.locator('#panel-graf').screenshot(path=str(CAPS / f'{nombre}_gasto.png'))
        pg.click('#pes-ef')
        # lectura del gráfico: foco de teclado en un año
        pg.locator('svg.graf .punto').nth(3).focus()
        ok(pg.locator('#tip').is_visible() and '2019' in pg.inner_text('#tip') and '100%' in pg.inner_text('#tip'), f'[{nombre}] el foco en 2019 muestra 100% y la mediana')
        if CAPS: pg.locator('#panel-graf').screenshot(path=str(CAPS / f'{nombre}_ef.png'))
        # tabla gemela
        pg.click('#det-tabla summary'); ok(pg.locator('#det-tabla tbody tr').count() == 9, f'[{nombre}] la tabla gemela trae los 9 años')
        # cambio de año
        pg.select_option('#sel-anio', '2019'); ok('marcan la referencia' in pg.inner_text('#veredicto'), f'[{nombre}] en 2019 el hospital aparece como referencia')
        # referentes
        pg.select_option('#sel-anio', '2024'); pg.click('#det-pares summary')
        ok(pg.locator('#det-pares li').count() == len(f24['referentes'].split(';')), f'[{nombre}] lista los hospitales de referencia de la base')
        # inglés
        pg.click('.idioma button[data-idioma=en]'); ok('It ranked' in pg.inner_text('#veredicto') and pg.inner_text('#pes-egr') == 'Discharges', f'[{nombre}] cambia a inglés')
        pg.click('.idioma button[data-idioma=es]')
        # hospital sin comparación
        pg.goto(APP + '#h=113190&a=2024'); pg.reload(); pg.wait_for_selector('#veredicto')
        ok('no entra en la comparación' in pg.inner_text('#veredicto'), f'[{nombre}] un hospital sin gasto explica por qué no entra')
        # volver
        pg.click('.volver'); pg.wait_for_selector('#tabla-hosp'); ok(pg.locator('h1').inner_text().startswith('¿Cuánto'), f'[{nombre}] volver lleva al inicio')
        ok(not errs, f'[{nombre}] sin errores en la consola {errs[:3]}'); ok(not reqs, f'[{nombre}] sin peticiones a internet {reqs[:3]}')
        ctx.close()
    b.close()
print('\nFallas:', len(fallas)); sys.exit(1 if fallas else 0)
