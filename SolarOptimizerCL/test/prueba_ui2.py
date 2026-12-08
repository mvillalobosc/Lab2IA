# Escenarios de uso: baterías, solo baterías, comuna sin pliego, Magallanes, archivos CSV,
# guardar y abrir escenario, validación de errores e impresión. Corre con Chrome sin cabeza.
import json, time, os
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
import datetime, math


def archivos_de_prueba():
    # Dos consumos sintéticos (no son de ninguna empresa) en los formatos que lee la app:
    # ORIG, el de la versión anterior (MES, DIA, HORA, POTENCIA_KW, DIA_SEM; cada 15 minutos, año 2018);
    # GENERICO, uno general (Fecha;Hora;Demanda kW, horario, de julio de 2024 a junio de 2025, coma decimal).
    meses, dias = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'], ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM']
    def kw(t):
        habil = t.weekday() < 5
        dia = math.exp(-((t.hour + t.minute / 60 - 13) / 4) ** 2)
        return 18 + (22 if habil else 6) * dia + 3 * math.cos(2 * math.pi * (t.timetuple().tm_yday - 15) / 365)
    orig, gen = os.path.join(TMP, 'consumo_formato_anterior.csv'), os.path.join(TMP, 'consumo_generico.csv')
    with open(orig, 'w', encoding='utf-8') as f:
        f.write('"MES","DIA","HORA","POTENCIA_KW","DIA_SEM"\n')
        t = datetime.datetime(2018, 1, 1)
        while t.year == 2018:
            f.write(f'"{meses[t.month - 1]}",{t.day},"{t.hour}:{t.minute:02d}",{kw(t):.2f},"{dias[t.weekday()]}"\n')
            t += datetime.timedelta(minutes=15)
    with open(gen, 'w', encoding='utf-8') as f:
        f.write('Fecha;Hora;Demanda kW\n')
        t = datetime.datetime(2024, 7, 1)
        while t < datetime.datetime(2025, 7, 1):
            f.write(f'{t:%d/%m/%Y};{t:%H:%M};{kw(t):.2f}'.replace('.', ',') + '\n')
            t += datetime.timedelta(hours=1)
    return orig, gen


ORIG, GENERICO = archivos_de_prueba()
errores = []

def nueva(b, ancho=1366, alto=900):
    pg = b.new_page(viewport={'width': ancho, 'height': alto}, locale='es-CL', accept_downloads=True)
    pg.route('https://server.arcgisonline.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))  # sin internet en las pruebas
    pg.on('console', lambda m: errores.append('console.' + m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
    pg.goto(URL); pg.wait_for_timeout(700)
    return pg

def siguiente(pg, paso):
    pg.click(f'#paso-{paso} .acciones .boton.primario'); pg.wait_for_timeout(500)

def calcular(pg):
    pg.click('#paso-3 .acciones .boton.primario')
    pg.wait_for_selector('#res-titulo', timeout=90000); pg.wait_for_timeout(700)

def resumen(pg, nombre):
    print(f'--- {nombre}')
    print('  titulo:', pg.inner_text('#res-titulo'))
    print('  sub:', pg.inner_text('#res-sub'))
    print('  cifras:', pg.inner_text('#res-cifras').replace('\n', ' | '))
    pg.evaluate("document.getElementById('det-comp').open = true")  # la comparación es una sección que se abre
    filas = pg.eval_on_selector_all('#res-comparacion tr', 'rs => rs.map(r => Array.from(r.children).map(c => c.innerText.replace(/\\n/g, " ")).join(" ; "))')
    for f in filas: print('   ', f)
    nota = pg.inner_text('#res-alt-nota')
    if nota: print('  nota:', nota)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    # A) Validación: consumo vacío
    pg = nueva(b)
    siguiente(pg, 0)
    pg.fill('#f-kwh', ''); pg.wait_for_timeout(300)
    siguiente(pg, 1)
    print('A) error visible:', pg.inner_text('.error-campo') if pg.query_selector('.error-campo') else 'NO', '| paso actual sigue siendo 2:', pg.is_visible('#paso-1.activo'))
    pg.fill('#f-kwh', '30.000'); pg.wait_for_timeout(300)
    # B) perfil parejo con punta, BT4.3: esperamos paneles y baterías
    pg.check('input[name="semana"][value="Plano"]', force=True); pg.wait_for_timeout(300)
    pg.check('input[name="finde"][value="Plano"]', force=True); pg.wait_for_timeout(300)
    pg.screenshot(path=f'{OUT}/b2.png', full_page=True)
    siguiente(pg, 1); siguiente(pg, 2)
    t0 = time.time(); calcular(pg); print('B) cálculo', round(time.time() - t0, 1), 's')
    resumen(pg, 'B parejo 30.000 kWh/mes BT4.3')
    pg.screenshot(path=f'{OUT}/b5.png', full_page=True)
    # explorar: mover baterías con el control deslizante
    pg.eval_on_selector('#ex-bat', 'e => { e.value = e.max; e.dispatchEvent(new Event("input", {bubbles: true})); }')
    pg.wait_for_timeout(900)
    print('  explorar ->', pg.inner_text('#res-titulo'))
    print('  columnas:', pg.eval_on_selector_all('#res-comparacion thead th', 'hs => hs.map(h => h.innerText.replace(/\\n/g, " "))'))
    pg.click('#ex-volver'); pg.wait_for_timeout(700)
    print('  volver ->', pg.inner_text('#res-titulo'))
    # clic en una celda del mapa (pestaña «Otros tamaños»)
    pg.click('#pes-mapa'); pg.wait_for_timeout(300)
    celdas = pg.query_selector_all('#res-mapa button')
    celdas[len(celdas) // 2].click(); pg.wait_for_timeout(700)
    print('  celda ->', pg.inner_text('#res-titulo'))
    # guardar escenario
    with pg.expect_download() as d:
        pg.click('#btn-guardar')
    ruta = os.path.join(TMP, d.value.suggested_filename); d.value.save_as(ruta)
    print('  escenario guardado:', d.value.suggested_filename, os.path.getsize(ruta), 'bytes')
    # impresión
    pg.emulate_media(media='print'); pg.wait_for_timeout(400)
    pg.pdf(path=os.path.join(TMP, 'reporte_prueba.pdf'), format='A4', print_background=True)
    pg.screenshot(path=f'{OUT}/b5_print.png', full_page=True)
    pg.emulate_media(media='screen')
    pg.close()

    # C) abrir el escenario guardado en una página nueva
    pg = nueva(b)
    pg.set_input_files('#archivo-escenario', ruta)
    pg.wait_for_selector('#res-titulo', timeout=90000); pg.wait_for_timeout(600)
    print('C) escenario abierto ->', pg.inner_text('#res-titulo'))
    pg.close()

    # D) solo baterías
    pg = nueva(b)
    siguiente(pg, 0)
    pg.check('input[name="semana"][value="Plano"]', force=True); pg.wait_for_timeout(200)
    pg.check('input[name="finde"][value="Plano"]', force=True); pg.wait_for_timeout(200)
    pg.fill('#f-kwh', '30000'); pg.wait_for_timeout(300)
    siguiente(pg, 1); siguiente(pg, 2)
    pg.check('input[name="comp"][value="bat"]', force=True); pg.wait_for_timeout(400)
    pg.screenshot(path=f'{OUT}/d4.png', full_page=True)
    calcular(pg); resumen(pg, 'D solo baterías')
    pg.screenshot(path=f'{OUT}/d5.png', full_page=True)
    pg.close()

    # E) comuna sin pliego propio (Putre) y alta tensión
    pg = nueva(b)
    pg.select_option('#f-region', '15'); pg.wait_for_timeout(400)
    pg.select_option('#f-comuna', '15201'); pg.wait_for_timeout(600)
    print('E) avisos Putre:', [x.inner_text() for x in pg.query_selector_all('#p1-dist .aviso')])
    pg.screenshot(path=f'{OUT}/e1.png', full_page=True)
    siguiente(pg, 0); siguiente(pg, 1)
    pg.check('input[name="opcion"][value="AT4.3"]', force=True); pg.wait_for_timeout(400)
    print('  sellos AT4.3:', [x.inner_text() for x in pg.query_selector_all('#p3-precios .sello')])
    siguiente(pg, 2); calcular(pg); resumen(pg, 'E Putre AT4.3')
    pg.close()

    # F) Punta Arenas: horas de punta de sistemas medianos
    pg = nueva(b)
    pg.select_option('#f-region', '12'); pg.wait_for_timeout(600)
    print('F) Punta Arenas:', pg.inner_text('#vista-0 .nota:nth-of-type(3)') if pg.query_selector('#vista-0 .nota:nth-of-type(3)') else pg.inner_text('#vista-0'))
    pg.screenshot(path=f'{OUT}/f1.png', full_page=True)
    pg.close()

    # G) archivos CSV: formato de la versión anterior y formato general
    pg = nueva(b)
    siguiente(pg, 0)
    pg.check('input[name="modo"][value="archivo"]', force=True); pg.wait_for_timeout(300)
    pg.set_input_files('#f-csv', ORIG); pg.wait_for_timeout(1500)
    print('G1) original:', pg.inner_text('.estado-archivo'))
    pg.screenshot(path=f'{OUT}/g1.png', full_page=True)
    siguiente(pg, 1); siguiente(pg, 2); calcular(pg); resumen(pg, 'G1 archivo 15 minutos')
    pg.close()
    pg = nueva(b)
    siguiente(pg, 0)
    pg.check('input[name="modo"][value="archivo"]', force=True); pg.wait_for_timeout(300)
    pg.set_input_files('#f-csv', GENERICO); pg.wait_for_timeout(1200)
    print('G2) genérico:', pg.inner_text('.estado-archivo'))
    with pg.expect_download() as d:
        pg.click('#f-plantilla')
    d.value.save_as(os.path.join(TMP, 'plantilla.csv')); print('  plantilla:', d.value.suggested_filename, open(os.path.join(TMP, 'plantilla.csv'), encoding='utf-8-sig').read()[:80].replace('\n', ' / '))
    pg.close()

    # H) móvil en resultados
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, locale='es-CL')
    pg.route('https://server.arcgisonline.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TESELA_VACIA))  # sin internet en las pruebas
    pg.on('pageerror', lambda e: errores.append('movil: ' + str(e)))
    pg.goto(URL); pg.wait_for_timeout(600)
    pg.screenshot(path=f'{OUT}/h1.png', full_page=False)
    for i in range(3): siguiente(pg, i)
    calcular(pg)
    pg.screenshot(path=f'{OUT}/h5.png', full_page=True)
    b.close()
print('ERRORES:', json.dumps(errores, ensure_ascii=False, indent=1))
