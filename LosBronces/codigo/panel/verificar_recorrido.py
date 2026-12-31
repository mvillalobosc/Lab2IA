"""Pruebas de integración de #147–#152 sobre el HTML compilado, sin consultar direcciones reales."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1] if len(sys.argv) > 1 else 'panel/index.html').resolve().as_uri()
errores = []
with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    p = navegador.new_page(viewport={'width': 1340, 'height': 900})
    p.on('pageerror', lambda e: errores.append(str(e)[:220]))
    p.set_default_timeout(10000)
    p.goto(html, timeout=90000)
    p.context.set_offline(True)
    p.wait_for_timeout(550)

    def clic(css):
        p.locator(css).first.click()

    def vista():
        return p.evaluate('VistaCompartida.enlace()')

    def abrir(enlace):
        clic('#compartir-vista')
        p.locator('#vista-importar').fill(enlace)
        clic('.ac-importar button')
        p.wait_for_timeout(400)
        assert vista() == enlace, (vista(), enlace)

    # Consulta local, canal, serie, muestra y ubicación del pin compartido.
    clic('#buscar-cerca')
    p.locator('#ce-query').fill('-33.616872, -70.881528')
    clic('#ce-dialog button[type=submit]')
    clic('[data-ce-par=cu]')
    assert 'P05' in p.locator('#ce-range').inner_text()
    assert p.locator('#ce-sample').inner_text().strip()
    clic('#ce-map')
    assert p.locator('.ce-pin').count()
    canal = vista()
    assert 'trazo=' in canal and '33.616872' not in canal and '70.881528' not in canal
    p.evaluate('mapaRio.elegirKm(74.321)')
    abrir(canal)
    assert p.locator('.ce-pin').count()
    print('147 · Serie, banda, muestra y canal', flush=True)

    # Fecha sin resultado y fecha con informe original.
    clic('[aria-controls=mc-datos]')
    clic('#nav-grilla')
    p.evaluate("Grilla.restaurar({sector:'rio',parametro:'mn',uso:'nch1333',punto:'RM-LA',dia:'2026-12-28'})")
    assert '1,16' in p.locator('.gm-detalle').inner_text()
    assert p.locator('.gm-detalle a[href^="https://"]').count()
    p.locator('.gm-celda[aria-pressed=true]').focus()
    p.keyboard.press('ArrowRight')
    for valor in ('1,78', '2,27'):
        assert valor in p.locator('.gm-detalle').inner_text()
        assert p.locator('.gm-detalle a[href^="https://snifa.sma.gob.cl/"]').count()
        p.keyboard.press('ArrowRight')
    assert 'Sin muestra' in p.locator('.gm-detalle').inner_text()
    grilla = vista()
    assert 'g.dia=2026-12-31' in grilla
    p.evaluate("panelNavigate('mapa-rio')")
    abrir(grilla)
    print('148 · Muestra, fuente y celda vacía', flush=True)

    # Recuperar una ficha y la hora del modelo tras una recarga completa.
    p.evaluate("panelNavigate('mapa-rio');mapaRio.elegirKm(72.213);mapaRio.ir(588)")
    clic('.at-guia')
    p.locator('.fa-tools input').fill('trucha arcoiris')
    clic('#compartir-vista')
    guia = p.locator('#vista-url').input_value()
    assert 'Oncorhynchus+mykiss' in guia and '2026-12-19' in guia and '72.213' in guia
    assert p.locator('#ac-wa').get_attribute('href').startswith('https://wa.me/?text=')
    assert p.locator('#ac-mail').get_attribute('href').startswith('mailto:')
    clic('#copiar-vista')
    p.keyboard.press('Escape')
    p.goto(html + '#' + guia.split('#', 1)[1], timeout=90000)
    p.reload(timeout=90000)
    p.wait_for_timeout(800)
    assert vista() == guia and 'Trucha arcoíris' in p.locator('.fa-detail').inner_text()
    print('149 · Enlace a la especie, el punto y la hora', flush=True)

    clic('#ajustes-lectura')
    clic('#letra-grande')
    clic('[data-eleccion=oscuro]')
    p.keyboard.press('Escape')
    p.reload(timeout=90000)
    p.wait_for_timeout(800)
    assert p.evaluate("document.documentElement.matches('html[data-grande][data-tema=oscuro]')")
    p.evaluate("panelNavigate('medido')")
    clic('.lectura-datos:visible summary')
    assert p.locator('.lectura-datos[open] tbody tr').count()
    print('150 · Preferencias persistentes y tabla accesible', flush=True)

    clic('[aria-controls=mc-metodo]')
    clic('#nav-historial')
    assert p.locator('#historial-cifras select option').count() >= 14
    p.locator('#historial-cifras select').select_option(index=2)
    registro = vista()
    assert 'corte=' in registro
    p.evaluate("panelNavigate('mapa-rio')")
    abrir(registro)
    print('151 · Comparación fechada y enlace al corte', flush=True)
    p.set_viewport_size({'width': 390, 'height': 845})
    p.evaluate("panelNavigate('mapa-rio')")
    clic('#historia-breve')
    for i in range(1, 7):
        assert p.evaluate('Relato.paso()') == i
        assert p.locator('#rl-titulo').inner_text()
        if i < 6:
            clic('#relato .rl-sigue')
    clic('.rl-compartir')
    assert 'paso=6' in p.locator('#vista-url').input_value()
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    assert not p.locator('#relato').is_visible()
    print('152 · Seis pasos con teclado y compartir', flush=True)
    assert not errores, errores
    navegador.close()
