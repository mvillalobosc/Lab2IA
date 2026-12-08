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
PREF = 'an|fue|guia|app|tab|modelo|nota|var|varc|uni|dic|nivel|nivelc|grupo|frase|fmt|kpi|mapa|res|aviso|vacio|efi|col|ficha|razon|sfa|prod|cmp|det|reg|gr|dat|csv|gen|ayuda|hosp|fil|vista|graf'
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

class cajon:
    """Abre «Ajustar el cálculo», deja usar sus controles y lo cierra con Escape (el cajón es modal)."""
    def __init__(self, pg): self.pg = pg
    def __enter__(self):
        self.pg.click('#btnModelo'); self.pg.wait_for_timeout(250)
        return self.pg
    def __exit__(self, *a):
        self.pg.keyboard.press('Escape'); self.pg.wait_for_timeout(450)

def texto_limpio(pg, donde):
    txt = pg.evaluate("() => document.body.innerText + ' ' + Array.from(document.querySelectorAll('[aria-label],[placeholder],[title]')).map(e => (e.getAttribute('aria-label')||'') + ' ' + (e.getAttribute('placeholder')||'') + ' ' + (e.getAttribute('title')||'')).join(' ')")
    claves = CLAVE_RX.findall(txt); marcas = MARCA_RX.findall(txt)
    malo = [w for w in ('undefined', 'NaN', 'null', 'Infinity') if re.search(r'\b' + w + r'\b', txt)]
    check(not claves and not marcas and not malo, f'{donde}: sin claves crudas, marcadores ni undefined/NaN ({claves[:3]} {marcas[:3]} {malo})')

def ir(pg, tab):
    pg.click(f'.tab[data-tab="{tab}"]')
    pg.wait_for_timeout(350)
    # el detalle técnico parte cerrado, como filas desplegables: las pruebas las abren para revisar su contenido
    for _ in range(4):
        if not pg.evaluate("(() => { const d = document.querySelector('.vista.activa details.plegable:not([open])'); if (d) d.open = true; return !!d; })()"): break
        pg.wait_for_timeout(350)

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
        ir(pg, 'resumen')
        pg.click('#btnAyuda'); pg.wait_for_timeout(200)
        check(pg.is_visible('#ayuda .tarjeta'), f'{lang}: la ayuda abre')
        texto_limpio(pg, f'{lang}/ayuda')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        check(not pg.is_visible('#ayuda .tarjeta') and pg.evaluate("document.activeElement.id") == 'btnAyuda', f'{lang}: Escape cierra la ayuda y el foco vuelve a su botón')
        with cajon(pg):
            check(pg.is_visible('#modelo #chkEnt') and len(pg.inner_text('#modeloFrase')) > 60, f'{lang}: «Ajustar el cálculo» abre con la frase del cálculo y sus opciones')
            texto_limpio(pg, f'{lang}/cajón del cálculo')
        check(not pg.is_visible('#modelo #chkEnt') and pg.evaluate("document.activeElement.id") == 'btnModelo', f'{lang}: Escape cierra el cajón y el foco vuelve a su botón')
        check(not pg.errores, f'{lang}: sin errores de consola {pg.errores[:2]}')
        ctx.close()

    # 2. interacciones en castellano
    print('== interacciones')
    ctx, pg = pagina(b)
    abrir(pg, 'es')
    kpi0 = pg.inner_text('#kpis')
    sin = pg.evaluate("PE.E.sel === null && !!document.querySelector('#hosp .hosp-vacio') && !document.querySelector('#hosp .hosp-cab')")
    check(sin, 'al abrir no hay hospital elegido: la columna dice qué hacer')
    check(pg.evaluate("document.querySelectorAll('#hosp .hosp-ej [data-par]').length") == 5, 'la columna vacía ofrece cinco hospitales de ejemplo para partir')
    check(not pg.is_visible('#btnRestablecer'), 'con el cálculo inicial no se muestra «Volver al cálculo inicial»')
    # estructura: una sola zona por tipo de control
    est = pg.evaluate("""(() => { const y = q => document.querySelector(q).getBoundingClientRect(); const h = y('#hosp'), m = y('#contenido'), f = y('#filtros'), t = y('#pestanas');
      return { derecha: h.left >= m.right, filtrosBajoTabs: f.top >= t.bottom - 1, sinBarra: !document.querySelector('aside.modelo'), selEnPaneles: document.querySelectorAll('.vista.activa .panel select, .vista.activa .panel .seg').length }; })()""")
    check(est['derecha'] and est['filtrosBajoTabs'] and est['sinBarra'] and est['selEnPaneles'] == 0, f'estructura: filtros en una fila bajo las pestañas, hospital a la derecha y ningún control dentro de un panel ({est})')
    # buscador de la cabecera: elige el hospital para todas las pestañas y se queda en la actual
    pg.fill('#buscarHosp', 'sotero'); pg.wait_for_timeout(250)
    opc = pg.inner_text('#listaHosp')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(800)
    check('Sótero' in opc and pg.evaluate('PE.E.tab') == 'resumen' and 'Sótero' in pg.evaluate('PE.nombre(PE.E.sel)'), f'el buscador de la cabecera elige el hospital sin cambiar de pestaña ({opc[:60]!r})')
    check('Hospitalario' in pg.evaluate('PE.nombre(PE.E.sel)'), 'el nombre corregido dice «Hospitalario», no «Hosp.ario»')
    check('Servicio de Salud Metropolitano Sur Oriente' in pg.inner_text('#hosp .hosp-sub'), 'el hospital elegido muestra su servicio de salud (Sótero del Río: Metropolitano Sur Oriente)')
    for tb in ['resumen', 'eficiencia', 'productividad', 'comparar', 'determinantes', 'grupos']:
        pg.click(f'.tab[data-tab="{tb}"]'); pg.wait_for_timeout(500)
        an = pg.evaluate("(() => { const p = document.querySelector('#hosp'); return p.querySelector('h2') ? [p.querySelector('h2').innerText, p.querySelectorAll('.texto-an p').length, p.querySelector('.texto-an').innerText] : null; })()")
        check(an is not None and 'Sótero' in an[0] and an[1] >= 1 and len(an[2]) > 60 and 'undefined' not in an[2] and 'NaN' not in an[2] and '{' not in an[2], f'{tb}: análisis en palabras del hospital elegido ({(an[2][:90] if an else None)!r})')
        check(pg.evaluate("document.querySelectorAll('.vista.activa .panel select, .vista.activa .panel .seg').length") == 0, f'{tb}: ningún control dentro de un panel de gráfico')
    ok_id = pg.evaluate("(() => { const a = PE.E.anio, d = PE.dea(a), m = PE.malmquist(PE.anioAnterior(a), a), g = PE.agrupar(a); return d.ids.find(id => !d.porId[id].frontera && d.porId[id].pares.length >= 2 && m.porId[id] && g.ids.includes(id)); })()")
    pg.evaluate(f"PE.seleccionar('{ok_id}')")
    for tb in ['eficiencia', 'productividad', 'grupos']:
        pg.click(f'.tab[data-tab="{tb}"]'); pg.wait_for_timeout(400)
    pg.click('.tab[data-tab="eficiencia"]'); pg.wait_for_timeout(400)
    ef = pg.evaluate("(() => { const p = document.querySelector('#hosp'); return [p.querySelector('.veredicto').innerText.length, p.querySelectorAll('.tabla-an tbody tr').length, [...p.querySelectorAll('h3')].map(h => h.innerText).join('|'), !!p.querySelector('#gTira svg'), !!p.querySelector('#gSerieH svg'), p.querySelectorAll('[data-par]').length]; })()")
    check(ef[0] > 80 and ef[1] >= 6 and 'Qué tan seguro es' in ef[2] and 'Qué mirar' in ef[2], f'Eficiencia: veredicto, tabla frente al típico, «Qué tan seguro es» y «Qué mirar» ({ef[:3]})')
    check(ef[3] and ef[4] and ef[5] >= 2, f'la columna trae la tira de posición, la eficiencia por año y los hospitales de referencia ({ef[3:]})')
    check(pg.evaluate("!document.getElementById('ficha')"), 'el hospital elegido aparece una sola vez: ya no hay ficha aparte')
    pg.click('#hosp details[data-k="hospMetas"] summary'); pg.wait_for_timeout(200)
    check(pg.evaluate("document.querySelectorAll('#hosp details[data-k=\"hospMetas\"] table tbody tr').length") >= 4 and pg.is_visible('#hosp details[data-k="hospMetas"] table'), 'las metas por variable se abren a pedido')
    pg.click('.tab[data-tab="productividad"]'); pg.wait_for_timeout(400)
    pr = pg.inner_text('#hosp')
    check('En lo que produce' in pr and 'ya descontada la inflación' in pr, 'Productividad explica qué pasó con su gasto y con lo que produce')
    pg.click('.tab[data-tab="grupos"]'); pg.wait_for_timeout(400)
    check('silueta' in pg.inner_text('#hosp'), 'Grupos dice qué tan separados están los grupos')
    check(pg.evaluate("!document.getElementById('buscarEf') && !document.getElementById('cmpBuscar') && document.querySelectorAll('input[type=search]').length === 1"), 'un solo buscador: el de la cabecera')
    pg.click('#hosp [data-sel="quitar"]'); pg.wait_for_timeout(400)
    check(pg.evaluate("PE.E.sel") is None and pg.is_visible('#hosp .hosp-vacio') and pg.evaluate("document.activeElement.dataset.sel") == 'buscar', '«Quitar selección» limpia el hospital, deja la invitación y el foco queda en ella')
    pg.click('#hosp [data-sel="buscar"]'); pg.wait_for_timeout(150)
    check(pg.evaluate("document.activeElement.id") == 'buscarHosp', '«Buscar un hospital» lleva el foco al buscador de la cabecera')
    pg.click('.tab[data-tab="resumen"]'); pg.wait_for_timeout(500)
    # ayuda discreta por panel y detalle a pedido (frontend-design, Nielsen)
    nay = pg.evaluate("document.querySelectorAll('#v-resumen .btn-ay').length")
    check(nay >= 4, f'cada panel del Resumen tiene su «i» de ayuda ({nay})')
    check(pg.evaluate("[...document.querySelectorAll('#v-resumen .btn-ay')].every(b => b.getAttribute('aria-label') && b.innerText.trim() === '')"), 'la «i» es un icono con nombre accesible, sin texto que ensucie el panel')
    pg.locator('#v-resumen .btn-ay').first.click(); pg.wait_for_timeout(150)
    caja = pg.evaluate("(() => { const b = document.querySelector('#v-resumen .btn-ay'); const c = document.getElementById(b.getAttribute('aria-controls')); return [b.getAttribute('aria-expanded'), c.hidden, c.innerText.length]; })()")
    check(caja[0] == 'true' and not caja[1] and caja[2] > 80, f'la «i» abre una ayuda con texto ({caja})')
    pg.locator('#v-resumen .btn-ay').first.click(); pg.wait_for_timeout(150)
    check(pg.evaluate("document.getElementById(document.querySelector('#v-resumen .btn-ay').getAttribute('aria-controls')).hidden"), 'el mismo botón cierra la ayuda')
    check(pg.evaluate("document.querySelectorAll('#v-resumen details.plegable').length") == 0, 'el Resumen no tiene paneles cerrados: todo su contenido está a la vista')
    check('88 %' in kpi0 and '52' in kpi0 and '992' in kpi0 and '19,8' in kpi0 and pg.evaluate("document.querySelectorAll('#kpis .kpi').length") == 4, 'cifras del Resumen: 88 %, 52, $992 mil millones, −19,8 %')
    check('169 hospitales evaluados de 188' in pg.inner_text('#v-resumen .alcance'), 'el alcance del Resumen dice cuántos hospitales se evaluaron (169 de 188)')
    check(pg.evaluate("document.querySelectorAll('#kpis .kpi.hero').length") == 1 and pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#kpis .kpi.hero .v')).fontSize)") >= 48, 'una sola cifra principal, de 48 px o más (skill dataviz)')
    check(pg.evaluate("getComputedStyle(document.querySelector('#kpis .kpi .v')).fontVariantNumeric") != 'tabular-nums', 'las cifras grandes usan cifras proporcionales (skill dataviz)')
    jerga = [w for w in ('DEA', 'SFA', 'Malmquist', 'frontera') if w in kpi0 or w in pg.inner_text('header.top')]
    check(not jerga, f'ni la cabecera ni las cifras clave usan jerga ({jerga})')
    check(pg.evaluate("document.querySelectorAll('#mapa .leaflet-interactive').length") > 150, 'mapa con los hospitales dibujados')
    check(pg.evaluate("document.querySelectorAll('#mapa path.leaflet-interactive, #mapa .leaflet-overlay-pane path').length") > 0, 'contornos regionales sin conexión')
    # un clic en un punto elige el hospital sin cambiar de pestaña, igual en todos los gráficos
    pg.click('#gDist circle.pt >> nth=5'); pg.wait_for_timeout(500)
    check(pg.evaluate("PE.E.tab") == 'resumen' and pg.evaluate("PE.E.sel") is not None and pg.inner_text('#hosp h2') == pg.evaluate("PE.nombre(PE.E.sel)"), 'clic en un punto del Resumen elige el hospital y no cambia de pestaña')
    check(pg.evaluate("document.querySelectorAll('#gDist circle.pt.sel').length") == 1 and pg.input_value('#buscarHosp') == pg.inner_text('#hosp h2'), 'el hospital elegido queda marcado en el gráfico y escrito en el buscador')
    ir(pg, 'eficiencia')
    nombre1 = pg.inner_text('#hosp h2')
    check(pg.evaluate("(() => { const e = document.querySelector('#tablaEf .tabla-env'), f = e.querySelector('tr[aria-selected=\"true\"]'); if (!f) return false; const a = e.getBoundingClientRect(), b = f.getBoundingClientRect(); return b.top >= a.top && b.bottom <= a.bottom; })()"), 'al llegar a Eficiencia, la fila del hospital elegido queda a la vista en la tabla')
    pos0 = pg.evaluate("document.querySelector('#tablaEf .tabla-env').scrollTop")
    # se elige la fila que sigue a la marcada, que está a la vista (un clic en una fila oculta haría que la prueba moviera la tabla)
    k = pg.evaluate("[...document.querySelectorAll('#tablaEf tbody tr')].findIndex(f => f.getAttribute('aria-selected') === 'true') + 1")
    pg.click(f'#tablaEf tbody tr >> nth={k}'); pg.wait_for_timeout(300)
    nombre2 = pg.inner_text('#hosp h2')
    check(nombre1 != nombre2 and pg.get_attribute(f'#tablaEf tbody tr >> nth={k}', 'aria-selected') == 'true', 'clic en una fila cambia el hospital de la columna y marca la fila')
    check(pg.evaluate("document.querySelector('#tablaEf .tabla-env').scrollTop") == pos0, 'la tabla no pierde su posición al elegir una fila')
    # ordenar por lugar
    pg.click('#tablaEf th button[data-col="lugar"]'); pg.wait_for_timeout(200)
    check(pg.get_attribute('#tablaEf th:has(button[data-col="lugar"])', 'aria-sort') in ('ascending', 'descending'), 'ordenar la tabla por lugar')
    # elegir un hospital con referentes y compararlos
    ident = pg.evaluate("(() => { const d = PE.dea(PE.E.anio); return d.ids.find(id => d.porId[id].pares.length >= 2); })()")
    pg.evaluate(f"PE.seleccionar('{ident}')"); pg.evaluate("PE.irA('eficiencia')"); pg.wait_for_timeout(300)
    check(pg.evaluate("document.querySelectorAll('#hosp [data-par]').length") >= 2, 'la columna lista los hospitales de referencia')
    par = pg.get_attribute('#hosp [data-par] >> nth=0', 'data-par')
    pg.click('#hosp [data-par] >> nth=0'); pg.wait_for_timeout(400)
    check(pg.evaluate("PE.E.sel") == par and pg.evaluate("PE.E.tab") == 'eficiencia', 'clic en un hospital de referencia lo elige')
    pg.evaluate(f"PE.seleccionar('{ident}')"); pg.wait_for_timeout(300)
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
    check('Valdivia' in pg.inner_text('#hosp h2') and 'comparando' in pg.inner_text('#hosp'), 'Comparar explica dónde queda el hospital elegido frente a los demás')
    texto_limpio(pg, 'comparar tras cambios')
    # cambiar el cálculo: las opciones están en el cajón y se aplican al instante
    ir(pg, 'resumen')
    with cajon(pg):
        pg.click('#segRts button[data-v="CRS"]'); pg.wait_for_timeout(500)
        pg.click('#segOrient button[data-v="out"]'); pg.wait_for_timeout(500)
        check('constantes' in pg.inner_text('#modeloFrase') and 'producción' in pg.inner_text('#modeloFrase'), 'la frase del cajón dice cómo se está calculando tras cada cambio')
    kpi1 = pg.inner_text('#kpis')
    check(kpi1 != kpi0 and 'Más de' in kpi1 and 'Producción que se podría sumar' in kpi1, 'retornos constantes y «producir más» cambian las cifras (producción que se podría sumar)')
    check(pg.is_visible('#btnRestablecer'), 'con el cálculo cambiado aparece «Volver al cálculo inicial» en la fila de filtros')
    with cajon(pg):
        pg.click('#segFrontera button[data-v="unica"]'); pg.wait_for_timeout(500)
    pg.click('#chipsNivel .chip[data-n="0"]'); pg.wait_for_timeout(500)
    check(pg.evaluate("PE.dea(PE.E.anio).grupos.length") == 1, 'una sola frontera con los sin clasificar')
    texto_limpio(pg, 'resumen con frontera única')
    for tab in TABS:
        ir(pg, tab)
    texto_limpio(pg, 'pestañas con frontera única')
    ir(pg, 'resumen')
    pg.click('#btnRestablecer'); pg.wait_for_timeout(500)
    check(pg.inner_text('#kpis') == kpi0 and not pg.is_visible('#btnRestablecer') and pg.evaluate("document.activeElement.id") == 'btnModelo', 'volver al cálculo inicial recupera las cifras, oculta el enlace y deja el foco en el botón vecino')
    # no deja el cálculo sin recursos: el aviso se ve aunque el cajón esté abierto
    with cajon(pg):
        for v in ['remuneraciones', 'bienesyservicios', 'diascamadisponibles']:
            pg.click(f'#chkEnt input[value="{v}"]'); pg.wait_for_timeout(350)
        check(pg.evaluate("PE.E.ent.length") == 1 and pg.is_visible('#toast.on') and 'al menos un recurso' in pg.inner_text('#toast'), 'el cálculo no queda sin recursos y el aviso se ve con el cajón abierto')
    pg.click('#btnRestablecer'); pg.wait_for_timeout(500)
    # año sin datos (2021: quiebre en urgencias)
    pg.select_option('#selAnio', '2021'); pg.wait_for_timeout(500)
    vac = pg.inner_text('#v-resumen')
    check('No hay hospitales' in vac and 'urgencia' in vac.lower() and 'quiebre' in vac and 'Ajustar el cálculo' in vac, 'año 2021: explica que urgencias tiene quiebre y dónde cambiarlo')
    check('sin datos' in pg.inner_text('#selAnio'), 'la lista de años avisa cuáles no tienen datos')
    with cajon(pg):
        pg.uncheck('#chkQuiebres'); pg.wait_for_timeout(600)
    check(pg.is_visible('#kpis'), 'al incluir los años con quiebre, 2021 se puede analizar')
    with cajon(pg):
        pg.check('#chkQuiebres'); pg.wait_for_timeout(400)
    pg.select_option('#selAnio', '2020'); pg.wait_for_timeout(500)
    # región
    pg.select_option('#selRegion', '13'); pg.wait_for_timeout(500)
    check(pg.inner_text('#kpis') != kpi0 and 'Metropolitana' in pg.inner_text('#v-resumen .alcance'), 'filtrar por Región Metropolitana cambia las cifras y el alcance lo dice')
    pg.select_option('#selRegion', '15'); pg.wait_for_timeout(500)
    for tab in TABS:
        ir(pg, tab)
        txt = pg.inner_text('body')
        check(not re.search(r'\b1 (hospitales|hospitals|hospitais)\b', txt), f'región de Arica/{tab}: sin «1 hospitales»')
    ir(pg, 'resumen')
    alc = pg.inner_text('#v-resumen .alcance')
    check('hospital evaluado' in alc or 'hospitales evaluados' in alc, 'cifra de evaluados con singular o plural según el número')
    pg.select_option('#selRegion', 'todas'); pg.wait_for_timeout(400)
    check(not pg.is_visible('#btnRestablecer'), 'de vuelta al cálculo inicial, el enlace para restablecer desaparece')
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
    # los gráficos de puntos son una sola parada de tabulación: flechas para recorrer, Enter para elegir
    paradas = pg.evaluate("document.querySelectorAll('#gDist circle[tabindex]').length")
    check(paradas == 0 and pg.get_attribute('#gDist svg', 'tabindex') == '0', f'el enjambre es una sola parada de tabulación, no una por punto ({paradas})')
    pg.focus('#gDist svg'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(200)
    check(pg.evaluate("document.querySelectorAll('#gDist circle.pt.foco').length") == 1 and pg.is_visible('#gDist .tt.on'), 'las flechas recorren los puntos y muestran su globo')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
    check(pg.evaluate("PE.E.sel") is not None and pg.evaluate("!!document.activeElement.closest('#gDist')") and pg.evaluate("PE.E.tab") == 'resumen', 'Enter elige el hospital y el foco sigue en el gráfico')
    pg.focus('#gEvol svg'); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(200)
    check(pg.is_visible('#gEvol .tt.on') and pg.evaluate("document.querySelectorAll('#gEvol .sr table tbody tr').length") >= 8, 'los gráficos de líneas se leen con las flechas y tienen su tabla para lectores de pantalla')
    pg.focus('.tab[data-tab="resumen"]'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(300)
    check(pg.evaluate("PE.E.tab") == 'eficiencia' and pg.evaluate("document.activeElement.dataset.tab") == 'eficiencia', 'flechas mueven entre pestañas')
    pg.focus('#tablaEf tbody tr >> nth=2'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    check(pg.get_attribute('#tablaEf tbody tr >> nth=2', 'aria-selected') == 'true' and pg.inner_text('#hosp h2') == pg.inner_text('#tablaEf tbody tr >> nth=2 >> .nom').split('\n')[0], 'Enter en una fila elige ese hospital')
    # una fila de detalle se abre con el teclado y el foco no se pierde
    pg.focus('details[data-k="efi.comp"] > summary'); pg.keyboard.press('Enter'); pg.wait_for_timeout(700)
    check(pg.evaluate("document.querySelector('details[data-k=\"efi.comp\"]').open && !!document.querySelector('#gDeaSfa svg') && document.activeElement.tagName") == 'SUMMARY', 'una fila de detalle se abre con Enter, dibuja su gráfico y conserva el foco')
    # foco visible con buen contraste
    pg.focus('#btnModelo')
    check(pg.evaluate("getComputedStyle(document.getElementById('btnModelo')).outlineColor") == 'rgb(0, 117, 111)', 'el anillo de foco es sólido, del verde azulado de la paleta')
    ctx.close()

    # 4. pantalla mediana: el hospital elegido va arriba del contenido, plegado
    print('== pantalla mediana 1024 px')
    ctx, pg = pagina(b, 1024, 768)
    abrir(pg, 'es')
    pos = pg.evaluate("(() => { const h = document.getElementById('hosp').getBoundingClientRect(), m = document.getElementById('contenido').getBoundingClientRect(); return [h.bottom <= m.top + 1, Math.round(h.height)]; })()")
    check(pos[0] and pos[1] < 200, f'a 1024 px la invitación a elegir hospital va arriba del contenido y ocupa poco ({pos})')
    pg.click('#gDist circle.pt >> nth=3'); pg.wait_for_timeout(700)
    check(pg.is_visible('#hosp .veredicto') and not pg.is_visible('#hosp .hosp-extra') and pg.is_visible('#hospMas'), 'con hospital elegido muestra lo esencial y ofrece el análisis completo')
    pg.click('#hospMas'); pg.wait_for_timeout(300)
    check(pg.is_visible('#hosp .hosp-extra') and pg.get_attribute('#hospMas', 'aria-expanded') == 'true' and pg.evaluate("!!document.querySelector('#gSerieH svg')"), '«Ver el análisis completo» lo despliega y dibuja su gráfico')
    desb = pg.evaluate('() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth, window.innerWidth) - 1024')
    check(desb <= 0 and not pg.errores, f'pantalla mediana sin desborde ni errores ({desb}px {pg.errores[:2]})')
    ctx.close()

    # 5. teléfono
    print('== teléfono 390 px')
    ctx, pg = pagina(b, 390, 844, True)
    abrir(pg, 'es')
    check(not pg.is_visible('#selAnio') and pg.is_visible('#filtrosTog'), 'en el teléfono los filtros parten plegados tras un botón')
    caja = pg.evaluate("(() => { const r = document.getElementById('buscarHosp').getBoundingClientRect(); return [r.width, r.bottom, document.querySelector('nav.pestanas').getBoundingClientRect().top]; })()")
    check(pg.is_visible('#buscarHosp') and caja[0] > 300 and caja[1] <= caja[2], f'en el teléfono el buscador de hospitales se ve sobre las pestañas ({caja})')
    check('2020' in pg.inner_text('#filtrosTog'), 'el botón de filtros resume lo elegido')
    pg.click('#filtrosTog'); pg.wait_for_timeout(200)
    check(pg.is_visible('#selAnio') and pg.get_attribute('#filtrosTog', 'aria-expanded') == 'true', 'el botón Filtros los despliega')
    pg.screenshot(path=str(CAP / 'movil_filtros.png'))
    with cajon(pg):
        check(pg.is_visible('#chkEnt'), 'en el teléfono «Ajustar el cálculo» abre sus opciones')
        pg.screenshot(path=str(CAP / 'movil_modelo.png'))
    pg.click('#filtrosTog'); pg.wait_for_timeout(200)
    for tab in TABS:
        ir(pg, tab)
        desb = pg.evaluate('() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth, window.innerWidth) - 390')
        check(desb <= 0, f'teléfono/{tab}: sin desborde horizontal ({desb}px)')
        pg.screenshot(path=str(CAP / f'movil_{tab}.png'), full_page=True)
    ir(pg, 'eficiencia')
    pg.click('#tablaEf tbody tr >> nth=4'); pg.wait_for_timeout(900)
    arriba = pg.evaluate("document.getElementById('hosp').getBoundingClientRect().top")
    check(-5 < arriba < 200 and pg.is_visible('#hosp .veredicto'), f'en el teléfono, elegir una fila lleva al análisis del hospital (top={arriba:.0f})')
    check(not pg.errores, f'teléfono sin errores {pg.errores[:2]}')
    ctx.close()

    # 6. capturas de escritorio en inglés y portugués para revisar a ojo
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
