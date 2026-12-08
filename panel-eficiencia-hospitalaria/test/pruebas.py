"""Pruebas del panel de eficiencia abierto con doble clic (file://) y sin red.
Bloquea toda petición http(s); los mosaicos de OpenStreetMap se reemplazan por un PNG liso.
Revisa los tres idiomas, las interacciones principales, la carga de CSV, las descargas,
el teléfono a 390 px y que no haya errores de consola ni claves de texto sin traducir.
Uso: python3 pruebas.py <carpeta_app> <carpeta_capturas>
"""
import sys, re, json, pathlib, zlib, struct, tempfile
from playwright.sync_api import sync_playwright

APP = pathlib.Path(sys.argv[1]).resolve(); CAP = pathlib.Path(sys.argv[2]); CAP.mkdir(parents=True, exist_ok=True)
ok, fallas = [], []
def check(cond, texto):
    (ok if cond else fallas).append(texto)
    print(('  ok    ' if cond else '  FALLA ') + texto)

def png_liso(rgb, lado=256):
    fila = b'\x00' + bytes(rgb) * lado
    trozo = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + trozo(b'IHDR', struct.pack('>IIBBBBB', lado, lado, 8, 2, 0, 0, 0)) + trozo(b'IDAT', zlib.compress(fila * lado)) + trozo(b'IEND', b'')
MOSAICO = png_liso((236, 234, 228))
PREF = 'an|fue|guia|app|tab|modelo|nota|var|varc|uni|dic|nivel|nivelc|grupo|frase|fmt|kpi|mapa|res|aviso|vacio|efi|col|ficha|razon|sfa|prod|cmp|det|reg|gr|dat|csv|gen|ayuda'
CLAVE_RX = re.compile(r'\b(?:' + PREF + r')\.[a-zA-Z][a-zA-Z0-9.]*')
MARCA_RX = re.compile(r'\{[a-z0-9]+\}|\{\w+\?')
TABS = ['resumen', 'eficiencia', 'productividad', 'comparar', 'determinantes', 'grupos', 'datos']

def pagina(b, ancho=1440, alto=900, movil=False):
    ctx = b.new_context(viewport={'width': ancho, 'height': alto}, is_mobile=movil, has_touch=movil, accept_downloads=True)
    pedidos = []
    def ruta(r):
        url = r.request.url; pedidos.append(url)
        if re.match(r'^https://[abcd]\.basemaps\.cartocdn\.com/', url): r.fulfill(status=200, content_type='image/png', body=MOSAICO)
        else: r.abort()
    ctx.route(re.compile(r'^https?://'), ruta)
    pg = ctx.new_page(); pg.errores = []; pg.pedidos = pedidos
    pg.on('pageerror', lambda e: pg.errores.append('PAGEERROR ' + str(e)[:300]))
    pg.on('console', lambda m: pg.errores.append(m.text[:300]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    return ctx, pg

def abrir(pg, lang='es'):
    pg.goto((APP / 'index.html').as_uri())
    pg.evaluate(f"localStorage.setItem('pe-idioma','{lang}')")
    pg.reload()
    pg.wait_for_selector('#kpis', timeout=60000)
    pg.wait_for_timeout(300)
    # las opciones avanzadas del modelo parten plegadas; las pruebas las abren para usar sus controles
    pg.avanzado_cerrado = pg.evaluate("!document.getElementById('modeloAvanzado').open")
    pg.evaluate("document.getElementById('modeloAvanzado').open = true")

def texto_limpio(pg, donde):
    txt = pg.evaluate("() => document.body.innerText + ' ' + Array.from(document.querySelectorAll('[aria-label],[placeholder],[title]')).map(e => (e.getAttribute('aria-label')||'') + ' ' + (e.getAttribute('placeholder')||'') + ' ' + (e.getAttribute('title')||'')).join(' ')")
    claves = CLAVE_RX.findall(txt); marcas = MARCA_RX.findall(txt)
    malo = [w for w in ('undefined', 'NaN', 'null', 'Infinity') if re.search(r'\b' + w + r'\b', txt)]
    check(not claves and not marcas and not malo, f'{donde}: sin claves crudas, marcadores ni undefined/NaN ({claves[:3]} {marcas[:3]} {malo})')

def ir(pg, tab):
    pg.click(f'.tab[data-tab="{tab}"]')
    pg.wait_for_timeout(350)
    # los paneles secundarios parten plegados: las pruebas los abren para revisar su contenido
    if pg.evaluate("document.querySelectorAll('.vista:not([hidden]) details.plegable:not([open])').length"):
        pg.evaluate("document.querySelectorAll('.vista:not([hidden]) details.plegable').forEach(d => d.open = true)")
        pg.wait_for_timeout(500)

with sync_playwright() as p:
    b = p.chromium.launch()

    # 1. tres idiomas, todas las pestañas
    for lang in ['es', 'en', 'pt']:
        print(f'== idioma {lang}')
        ctx, pg = pagina(b)
        abrir(pg, lang)
        check(pg.evaluate('document.documentElement.lang') == lang, f'{lang}: atributo lang del documento')
        for tab in TABS:
            ir(pg, tab)
            texto_limpio(pg, f'{lang}/{tab}')
        pg.click('#btnAyuda'); pg.wait_for_timeout(200)
        check(pg.is_visible('#ayuda .tarjeta'), f'{lang}: la ayuda abre')
        texto_limpio(pg, f'{lang}/ayuda')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        check(not pg.is_visible('#ayuda .tarjeta'), f'{lang}: Escape cierra la ayuda')
        check(not pg.errores, f'{lang}: sin errores de consola {pg.errores[:2]}')
        ctx.close()

    # 2. interacciones en castellano
    print('== interacciones')
    ctx, pg = pagina(b)
    abrir(pg, 'es')
    kpi0 = pg.inner_text('#kpis')
    sin = pg.evaluate("PE.E.sel === null && !document.querySelector('#v-resumen .panel.analisis') && !!document.querySelector('#v-resumen .guia-pasos')")
    check(sin, 'al abrir no hay hospital elegido: solo la pista para buscar')
    # buscador de la cabecera: elige el hospital para todas las pestañas y se queda en la actual
    pg.fill('#buscarHosp', 'sotero'); pg.wait_for_timeout(250)
    opc = pg.inner_text('#listaHosp')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(800)
    check('Sótero' in opc and pg.evaluate('PE.E.tab') == 'resumen' and 'Sótero' in pg.evaluate('PE.nombre(PE.E.sel)'), f'el buscador de la cabecera elige el hospital sin cambiar de pestaña ({opc[:60]!r})')
    check('Hospitalario' in pg.evaluate('PE.nombre(PE.E.sel)'), 'el nombre corregido dice «Hospitalario», no «Hosp.ario»')
    check('Servicio de Salud Metropolitano Sur Oriente' in pg.inner_text('#v-resumen .panel.analisis h3 small'), 'el hospital elegido muestra su servicio de salud (Sótero del Río: Metropolitano Sur Oriente)')
    for tb in ['resumen', 'eficiencia', 'productividad', 'comparar', 'determinantes', 'grupos']:
        pg.click(f'.tab[data-tab="{tb}"]'); pg.wait_for_timeout(500)
        an = pg.evaluate(f"(() => {{ const p = document.querySelector('#v-{tb} .panel.analisis'); return p ? [p.querySelector('h3').innerText, p.querySelectorAll('.texto-an p').length, p.querySelector('.texto-an').innerText] : null; }})()")
        check(an is not None and 'Sótero' in an[0] and an[1] >= 1 and len(an[2]) > 60 and 'undefined' not in an[2] and 'NaN' not in an[2] and '{' not in an[2], f'{tb}: análisis en palabras del hospital elegido ({(an[2][:90] if an else None)!r})')
    ok_id = pg.evaluate("(() => { const a = PE.E.anio, d = PE.dea(a), m = PE.malmquist(PE.anioAnterior(a), a), g = PE.agrupar(a); return d.ids.find(id => !d.porId[id].frontera && m.porId[id] && g.ids.includes(id)); })()")
    pg.evaluate(f"PE.seleccionar('{ok_id}')")
    for tb in ['eficiencia', 'productividad', 'grupos']:
        pg.click(f'.tab[data-tab="{tb}"]'); pg.wait_for_timeout(400)
    ef = pg.evaluate("(() => { const p = document.querySelector('#v-eficiencia .panel.analisis'); return [p.querySelector('.veredicto').innerText.length, p.querySelectorAll('.tabla-an tbody tr').length, [...p.querySelectorAll('h4')].map(h => h.innerText).join('|')]; })()")
    check(ef[0] > 80 and ef[1] >= 6 and 'Qué tan seguro es' in ef[2], f'Eficiencia: veredicto, tabla frente al típico del grupo y «Qué tan seguro es» ({ef})')
    pr = pg.inner_text('#v-productividad .panel.analisis')
    check('En lo que produce' in pr and 'ya descontada la inflación' in pr, 'Productividad explica qué pasó con su gasto y con lo que produce')
    check('silueta' in pg.inner_text('#v-grupos .panel.analisis'), 'Grupos dice qué tan separados están los grupos')
    check(pg.evaluate("!document.getElementById('buscarEf') && !document.getElementById('cmpBuscar')"), 'no quedan buscadores secundarios: solo el de la cabecera')
    pg.click('#v-grupos [data-sel="quitar"]'); pg.wait_for_timeout(400)
    check(pg.evaluate("PE.E.sel") is None and pg.is_visible('#v-grupos .guia-pasos'), '«Quitar selección» limpia el hospital y deja la pista para buscar')
    pg.click('.tab[data-tab="resumen"]'); pg.wait_for_timeout(500)
    # ayudas y detalle a pedido (frontend-design, Nielsen)
    check(pg.avanzado_cerrado, 'las opciones avanzadas del modelo parten plegadas')
    nay = pg.evaluate("document.querySelectorAll('#v-resumen .btn-ay').length")
    check(nay >= 4, f'cada panel del Resumen tiene su botón de ayuda ({nay})')
    pg.locator('#v-resumen .btn-ay').first.click(); pg.wait_for_timeout(150)
    caja = pg.evaluate("(() => { const b = document.querySelector('#v-resumen .btn-ay'); const c = document.getElementById(b.getAttribute('aria-controls')); return [b.getAttribute('aria-expanded'), c.hidden, c.innerText.length]; })()")
    check(caja[0] == 'true' and not caja[1] and caja[2] > 80, f'el botón «?» abre una ayuda con texto ({caja})')
    pg.locator('#v-resumen .btn-ay').first.click(); pg.wait_for_timeout(150)
    check(pg.evaluate("document.getElementById(document.querySelector('#v-resumen .btn-ay').getAttribute('aria-controls')).hidden"), 'el mismo botón cierra la ayuda')
    check('169' in kpi0 and '88 %' in kpi0 and '52' in kpi0 and '992' in kpi0 and '19,8' in kpi0, 'cifras del Resumen: 169, 88 %, 52, $992 mil millones, −19,8 %')
    check(pg.evaluate("document.querySelectorAll('#mapa .leaflet-interactive').length") > 150, 'mapa con los hospitales dibujados')
    check(pg.evaluate("document.querySelectorAll('#mapa path.leaflet-interactive, #mapa .leaflet-overlay-pane path').length") > 0, 'contornos regionales sin conexión')
    # clic en un punto del enjambre abre la ficha
    pg.click('#gDist circle.pt >> nth=5'); pg.wait_for_timeout(400)
    check(pg.evaluate("PE.E.tab") == 'eficiencia' and pg.is_visible('#ficha .ficha-h h3'), 'clic en el enjambre abre la ficha en Eficiencia')
    nombre1 = pg.inner_text('#ficha .ficha-h h3')
    pg.click('#tablaEf tbody tr >> nth=3'); pg.wait_for_timeout(300)
    nombre2 = pg.inner_text('#ficha .ficha-h h3')
    check(nombre1 != nombre2 and pg.get_attribute('#tablaEf tbody tr >> nth=3', 'aria-selected') == 'true', 'clic en una fila cambia la ficha y marca la fila')
    # ordenar por lugar
    pg.click('#tablaEf th button[data-col="lugar"]'); pg.wait_for_timeout(200)
    check(pg.get_attribute('#tablaEf th:has(button[data-col="lugar"])', 'aria-sort') in ('ascending', 'descending'), 'ordenar la tabla por lugar')
    # clic en una fila también actualiza el análisis
    check(nombre2 in pg.inner_text('.vista.activa .panel.analisis h3'), 'clic en una fila actualiza el análisis en palabras')
    # elegir un hospital con referentes y compararlos
    ident = pg.evaluate("(() => { const d = PE.dea(PE.E.anio); return d.ids.find(id => d.porId[id].pares.length >= 2); })()")
    pg.evaluate(f"PE.seleccionar('{ident}')"); pg.evaluate("PE.irA('eficiencia')"); pg.wait_for_timeout(300)
    check(pg.evaluate("document.querySelectorAll('#ficha [data-par]').length") >= 2, 'la ficha lista hospitales de referencia')
    pg.click('#btnCmpPares'); pg.wait_for_timeout(500)
    n_cmp = pg.evaluate("PE.E.comparar.length")
    check(pg.evaluate("PE.E.tab") == 'comparar' and n_cmp >= 3, f'«Comparar con sus referentes» abre Comparar con {n_cmp} hospitales')
    check(pg.evaluate("document.querySelectorAll('.multiple svg').length") >= 6, 'gráficos pequeños por variable')
    pg.click('[data-quitar] >> nth=1'); pg.wait_for_timeout(300)
    check(pg.evaluate("PE.E.comparar.length") == n_cmp - 1, 'quitar un hospital de la comparación')
    pg.fill('#buscarHosp', 'valdivia'); pg.wait_for_timeout(250)
    check(pg.is_visible('#listaHosp button'), 'sugerencias al buscar un hospital en la cabecera')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(450)
    check(pg.evaluate("PE.E.comparar.length") == n_cmp and pg.evaluate("PE.E.tab") == 'comparar', 'en Comparar, el buscador de la cabecera agrega el hospital')
    check('Valdivia' in pg.inner_text('.vista.activa .panel.analisis h3') and 'comparando' in pg.inner_text('.vista.activa .panel.analisis'), 'Comparar explica dónde queda el hospital elegido frente a los demás')
    texto_limpio(pg, 'comparar tras cambios')
    # cambiar el modelo
    ir(pg, 'resumen')
    pg.click('#segRts button[data-v="CRS"]'); pg.wait_for_timeout(500)
    pg.click('#segOrient button[data-v="out"]'); pg.wait_for_timeout(500)
    kpi1 = pg.inner_text('#kpis')
    check(kpi1 != kpi0 and 'más de' in kpi1, 'CRS orientado a producción cambia las cifras (producción que falta)')
    pg.click('#segFrontera button[data-v="unica"]'); pg.wait_for_timeout(500)
    pg.click('#chipsNivel .chip[data-n="0"]'); pg.wait_for_timeout(500)
    check(pg.evaluate("PE.dea(PE.E.anio).grupos.length") == 1, 'frontera única con los sin clasificar')
    texto_limpio(pg, 'resumen con frontera única')
    for tab in TABS:
        ir(pg, tab)
    texto_limpio(pg, 'pestañas con frontera única')
    ir(pg, 'resumen')
    pg.click('#btnRestablecer'); pg.wait_for_timeout(500)
    check(pg.inner_text('#kpis') == kpi0, 'volver al modelo inicial recupera las cifras')
    # año sin datos (2021: quiebre en urgencias)
    ir(pg, 'resumen')
    pg.select_option('#selAnio', '2021'); pg.wait_for_timeout(500)
    vac = pg.inner_text('#v-resumen')
    check('No hay hospitales' in vac and 'urgencia' in vac.lower() and 'quiebre' in vac, 'año 2021: explica que urgencias tiene quiebre')
    pg.uncheck('#chkQuiebres'); pg.wait_for_timeout(600)
    check(pg.is_visible('#kpis'), 'al incluir los años con quiebre, 2021 se puede analizar')
    pg.check('#chkQuiebres'); pg.select_option('#selAnio', '2020'); pg.wait_for_timeout(500)
    # región
    pg.select_option('#selRegion', '13'); pg.wait_for_timeout(500)
    check(pg.inner_text('#kpis') != kpi0, 'filtrar por Región Metropolitana cambia las cifras mostradas')
    pg.select_option('#selRegion', '15'); pg.wait_for_timeout(500)
    for tab in TABS:
        ir(pg, tab)
        txt = pg.inner_text('body')
        check(not re.search(r'\b1 (hospitales|hospitals|hospitais)\b', txt), f'región de Arica/{tab}: sin «1 hospitales»')
    ir(pg, 'resumen')
    check('hospital evaluado' in pg.inner_text('#kpis') or 'hospitales evaluados' in pg.inner_text('#kpis'), 'cifra de evaluados con singular o plural según el número')
    pg.select_option('#selRegion', 'todas'); pg.wait_for_timeout(400)
    # productividad: cambiar año base
    ir(pg, 'productividad')
    pg.select_option('#selBase', '2014'); pg.wait_for_timeout(500)
    check('2014 a 2020' in pg.inner_text('#v-productividad'), 'Malmquist entre 2014 y 2020')
    # determinantes: cambiar variables y dependiente
    ir(pg, 'determinantes')
    pg.click('#chipsReg .chip[data-reg="indicerotacion"]'); pg.wait_for_timeout(300)
    pg.click('#segDep button[data-v="sfa"]'); pg.wait_for_timeout(400)
    check(pg.evaluate("document.querySelectorAll('#gForest circle').length") >= 4, 'regresión con SFA y rotación')
    pg.click('#gForest circle >> nth=0'); pg.wait_for_timeout(300)
    texto_limpio(pg, 'determinantes tras cambios')
    # grupos: elegir k
    ir(pg, 'grupos')
    pg.select_option('#selK', '4'); pg.wait_for_timeout(500)
    check(pg.evaluate("document.querySelectorAll('#perfil tbody tr').length") == 4, 'cuatro grupos al elegir k = 4')
    # descargas
    ir(pg, 'eficiencia')
    with pg.expect_download() as dl: pg.click('#descEf')
    f = dl.value
    contenido = pathlib.Path(f.path()).read_text(encoding='utf-8-sig')
    check(f.suggested_filename == 'panel-eficiencia-dea-2020.csv' and contenido.count('\n') == 170, f'descarga de resultados DEA ({f.suggested_filename}, {contenido.count(chr(10)) - 1} hospitales)')
    ir(pg, 'datos')
    with pg.expect_download() as dl: pg.click('#btnExportar')
    check(dl.value.suggested_filename == 'panel-eficiencia-base-organizada.csv', 'descarga de la base organizada')
    org = pathlib.Path(dl.value.path()).read_text(encoding='utf-8-sig').splitlines()
    check(org[0].startswith('hospital_id,nombre,servicio_salud,region,complejidad,lat,lon,año') and 'Servicio de Salud' in org[1], f'la base organizada trae servicio de salud y coordenadas ({org[0][:70]})')
    with pg.expect_download() as dl: pg.click('#btnOriginal')
    ori = pathlib.Path(dl.value.path()).read_text(encoding='utf-8-sig').splitlines()
    check(dl.value.suggested_filename == 'panel-eficiencia-base-original.csv' and ori[0].startswith('hospital_id,año') and len(ori) > 1800, f'descarga de la base original ({len(ori) - 1} filas)')
    enl = pg.evaluate("[...document.querySelectorAll('#fuentes .lista-fuentes a')].map(a => a.href)")
    check(len(enl) == 6 and all(u.startswith('https://') for u in enl), f'Datos lista las seis fuentes con su enlace ({len(enl)})')
    # cargar CSV con un año nuevo
    tmp = pathlib.Path(tempfile.mkdtemp()) / 'nuevos.csv'
    tmp.write_text('hospital_id;año;remuneraciones;bienesyservicios;diascamadisponibles;grdxegresos;consultasurgencias;hospital_name\n'
                   '101100;2024;31.500.000;52.000.000;113311;13900,5;170000;\n'
                   '102100;2024;20.000.000;30.000.000;90000;9000;80000;\n'
                   '999999;2024;1000;2000;3000;10;500;Hospital de prueba\n', encoding='utf-8')
    pg.set_input_files('#archivoCSV', str(tmp)); pg.wait_for_timeout(900)
    res = pg.inner_text('#resCSV')
    check('Filas nuevas: 3' in res and '2024' in res and 'hospitales nuevos: 1' in res, f'carga de CSV con 2024 ({res[:80]})')
    check(pg.evaluate("PE.modelo.anios.includes(2024) && Math.abs(PE.modelo.ipc[2024] - 104.297639) < 1e-6"), '2024 queda con su IPC del Banco Mundial')
    check(pg.evaluate("Math.abs(PE.modelo.val['101100'][2024].remuneraciones - 31500000 * 100 / 104.297639) < 1"), 'montos de 2024 deflactados a pesos de 2023')
    for tab in TABS:
        ir(pg, tab)
    texto_limpio(pg, 'tras cargar 2024')
    check(not pg.errores, f'interacciones sin errores de consola {pg.errores[:3]}')
    externos = [u for u in pg.pedidos if not re.match(r'^https://[abcd]\.basemaps\.cartocdn\.com/', u)]
    check(not externos, f'sin pedidos a servicios externos fuera de los mosaicos {externos[:2]}')
    osm = [u for u in pg.pedidos if 'tile.openstreetmap.org' in u]
    carto = [u for u in pg.pedidos if 'basemaps.cartocdn.com' in u]
    check(not osm and len(carto) > 0, f'el mapa base pide mosaicos a CARTO ({len(carto)}) y ninguno a OpenStreetMap ({len(osm)})')
    ctx.close()

    # 3. teclado
    print('== teclado')
    ctx, pg = pagina(b)
    abrir(pg, 'es')
    pg.focus('.tab[data-tab="resumen"]'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(300)
    check(pg.evaluate("PE.E.tab") == 'eficiencia' and pg.evaluate("document.activeElement.dataset.tab") == 'eficiencia', 'flechas mueven entre pestañas')
    pg.focus('#tablaEf tbody tr >> nth=2'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    check(pg.get_attribute('#tablaEf tbody tr >> nth=2', 'aria-selected') == 'true', 'Enter en una fila abre su ficha')
    ctx.close()

    # 4. teléfono
    print('== teléfono 390 px')
    ctx, pg = pagina(b, 390, 844, True)
    abrir(pg, 'es')
    check(not pg.is_visible('#chkEnt'), 'en el teléfono el modelo parte plegado')
    caja = pg.evaluate("(() => { const r = document.getElementById('buscarHosp').getBoundingClientRect(); return [r.width, r.bottom, document.querySelector('nav.pestanas').getBoundingClientRect().top]; })()")
    check(pg.is_visible('#buscarHosp') and caja[0] > 300 and caja[1] <= caja[2], f'en el teléfono el buscador de hospitales se ve sobre las pestañas ({caja})')
    pg.click('#modeloTog'); pg.wait_for_timeout(200)
    check(pg.is_visible('#chkEnt') and pg.get_attribute('#modeloTog', 'aria-expanded') == 'true', 'el botón Modelo abre la barra')
    pg.screenshot(path=str(CAP / 'movil_modelo.png'))
    pg.click('#modeloTog'); pg.wait_for_timeout(200)
    for tab in TABS:
        ir(pg, tab)
        desb = pg.evaluate('() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth, window.innerWidth) - 390')
        check(desb <= 0, f'teléfono/{tab}: sin desborde horizontal ({desb}px)')
        pg.screenshot(path=str(CAP / f'movil_{tab}.png'), full_page=True)
    ir(pg, 'eficiencia')
    pg.click('#tablaEf tbody tr >> nth=4'); pg.wait_for_timeout(700)
    arriba = pg.evaluate("document.getElementById('ficha').getBoundingClientRect().top")
    check(-5 < arriba < 200, f'en el teléfono, elegir una fila lleva a la ficha (top={arriba:.0f})')
    check(not pg.errores, f'teléfono sin errores {pg.errores[:2]}')
    ctx.close()

    # 5. capturas de escritorio en inglés y portugués para revisar a ojo
    for lang in ['en', 'pt']:
        ctx, pg = pagina(b)
        abrir(pg, lang)
        for tab in ['resumen', 'eficiencia']:
            ir(pg, tab)
            pg.screenshot(path=str(CAP / f'{lang}_{tab}.png'), full_page=True)
        ctx.close()
    b.close()

print(f'\n{len(ok)} ok, {len(fallas)} fallas')
for f in fallas: print('  FALLA', f)
sys.exit(1 if fallas else 0)
