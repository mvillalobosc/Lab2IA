"""Regresión del diagrama km–tiempo con el HTML compilado, también sin conexión."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

archivo = Path(sys.argv[1] if len(sys.argv) > 1 else 'panel/index.html').resolve()
errores = []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    p = b.new_page(viewport={'width': 1360, 'height': 940}, timezone_id='Asia/Tokyo')
    p.on('pageerror', lambda e: errores.append(str(e)[:220]))
    p.set_default_timeout(10000)
    p.goto(archivo.as_uri(), timeout=90000)
    p.context.set_offline(True)
    p.wait_for_timeout(500)
    p.evaluate("""()=>{
        const valor=mapaRio.valor,ultimo=mapaRio.datos().at(-1).h;
        mapaRio.valor=(h,km)=>{if(h>ultimo)throw Error('Estimación posterior al cierre');return valor(h,km)};
        panelNavigate('km-tiempo');
    }""")
    grafico = p.locator('#hovmoller')
    ficha = p.locator('#hov-dato')
    p.locator('.hov-cola').wait_for(state='visible')
    assert '28 dic · 23:00' in p.locator('#hov-contexto').inner_text()
    assert '30 dic · 07:00' in ficha.inner_text() and '0,485 mg/L' in ficha.inner_text()
    assert 'sin fracción' in ficha.inner_text() and 'Sin estimación' in ficha.inner_text()
    assert ficha.locator('a[href^="https://"]').count() == 1
    p.locator('#hov-periodo').select_option('72')
    p.locator('#hov-fuente').select_option('inf')
    zona = p.locator('.hov-zona').bounding_box()
    cola = p.locator('.hov-cola').bounding_box()
    assert abs(cola['width']/zona['width'] - (36 + 44/60)/72) < .001
    fondo_vacio = grafico.locator('canvas').evaluate("""c=>{
        const g=c.getContext('2d'), d=g.getImageData(0,Math.floor(c.height/2),c.width,1).data;
        return [.35,.85].map(f=>d[4*Math.floor(f*c.width)+3]);
    }""")
    assert fondo_vacio == [255, 0], fondo_vacio
    grafico.focus()
    p.keyboard.press('Home')
    assert p.evaluate("mapaRio.datos()[mapaRio.paso()].t") == '2026-12-27T12:00'
    paso = p.evaluate('mapaRio.paso()')
    p.keyboard.press('End')
    assert '30 dic · 11:44' in grafico.get_attribute('aria-valuetext')
    assert 'Sin estimación' in ficha.inner_text()
    p.locator('[data-hov="fin"]').click()
    p.locator('[data-hov="-1"]').click()
    assert '29 dic · 07:00' in ficha.inner_text() and '0,582 mg/L' in ficha.inner_text()
    assert p.evaluate('mapaRio.paso()') == paso
    p.locator('#hov-par').select_option('ph')
    p.locator('#hov-fuente').select_option('sensor')
    assert p.evaluate('mapaRio.par()') == 'ph'
    assert '30 dic · 11:44' in ficha.inner_text() and 'preliminar' in ficha.inner_text()
    assert grafico.locator('canvas').evaluate("c=>!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)")
    p.locator('#hov-par').select_option('cu')
    p.locator('#hov-fuente').select_option('dga')
    assert p.locator('.hov-med').count() == 0
    assert 'Sin mediciones' in p.locator('#hov-contexto').inner_text()
    p.locator('#hov-periodo').select_option('todo')
    assert p.locator('.hov-med').count() == p.locator('.hov-dga').count() > 0
    p.set_viewport_size({'width': 320, 'height': 850})
    for idioma, rotulo in [('en', 'Simulation through'), ('pt', 'Simulação até'), ('es', 'Simulación hasta')]:
        p.locator('#idioma').select_option(idioma)
        p.wait_for_timeout(300)
        assert rotulo in p.locator('#hov-contexto').inner_text()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errores, errores
    print('km–tiempo OK · hora local, corte, observaciones, filtros, teclado y tres idiomas')
    b.close()
