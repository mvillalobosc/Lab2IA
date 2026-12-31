"""Regresión del diagrama km–tiempo con el HTML compilado, también sin conexión."""
import os
import sys
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright

archivo = Path(sys.argv[1] if len(sys.argv) > 1 else 'panel/index.html').resolve()
cierre = datetime.fromisoformat('2026-12-28T23:00')
ultima = datetime.fromisoformat('2026-12-31T16:44')
ventana = timedelta(hours=72)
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
    assert '31 dic · 07:00' in ficha.inner_text() and '0,4 mg/L' in ficha.inner_text()
    assert 'sin fracción' in ficha.inner_text() and 'Sin estimación' in ficha.inner_text()
    assert ficha.locator('a[href^="https://"]').count() == 1
    p.locator('#hov-periodo').select_option('72')
    p.locator('#hov-fuente').select_option('inf')
    zona = p.locator('.hov-zona').bounding_box()
    cola = p.locator('.hov-cola').bounding_box()
    assert abs(cola['width']/zona['width'] - (ultima - cierre)/ventana) < .001
    # Comprobamos el centro de cada región, sin contar los márgenes ni los rótulos.
    fondo_vacio = grafico.locator('canvas').evaluate("""c=>{
        const g=c.getContext('2d'), rect=c.getBoundingClientRect();
        const zona=document.querySelector('.hov-zona').getBoundingClientRect();
        const cola=document.querySelector('.hov-cola').getBoundingClientRect();
        const y=Math.floor((zona.top+zona.height/2-rect.top)*c.height/rect.height);
        return [(zona.left+cola.left)/2, (cola.left+cola.right)/2].map(px=>
            g.getImageData(Math.floor((px-rect.left)*c.width/rect.width),y,1,1).data[3]);
    }""")
    assert fondo_vacio == [255, 0], fondo_vacio
    grafico.focus()
    p.keyboard.press('Home')
    assert p.evaluate("mapaRio.datos()[mapaRio.paso()].t") == '2026-12-28T17:00'
    paso = p.evaluate('mapaRio.paso()')
    p.keyboard.press('End')
    assert '31 dic · 16:44' in grafico.get_attribute('aria-valuetext')
    assert 'Sin estimación' in ficha.inner_text()
    p.locator('[data-hov="fin"]').click()
    p.locator('[data-hov="-1"]').click()
    assert '30 dic · 07:00' in ficha.inner_text() and '0,485 mg/L' in ficha.inner_text()
    assert p.evaluate('mapaRio.paso()') == paso
    p.locator('#hov-par').select_option('ph')
    p.locator('#hov-fuente').select_option('sensor')
    assert p.evaluate('mapaRio.par()') == 'ph'
    assert '31 dic · 16:44' in ficha.inner_text() and 'preliminar' in ficha.inner_text()
    assert 'Medido 7,58' in ficha.inner_text() and 'Sin estimación' in ficha.inner_text()
    sensor = p.locator('.hov-sensor').evaluate_all("a=>a.map(e=>e.dataset.hora)")
    nuevas = [x for x in sensor if x > '2026-12-30T11:44']
    assert nuevas == [(ultima - i*timedelta(minutes=30)).isoformat(timespec='minutes') for i in reversed(range(58))]
    assert grafico.locator('canvas').evaluate("c=>!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)")
    p.locator('#hov-par').select_option('cu')
    p.locator('#hov-fuente').select_option('dga')
    assert p.locator('.hov-med').count() == 0
    assert 'Sin mediciones' in p.locator('#hov-contexto').inner_text()
    p.locator('#hov-periodo').select_option('todo')
    assert p.locator('.hov-med').count() == p.locator('.hov-dga').count() > 0
    assert p.locator('.hov-dga[data-hora="2026-12-24T08:30"]').count() == 0, 'El APR no es una muestra del río'
    assert p.locator('.hov-dga[data-hora^="2026-12-23T"]').evaluate_all("a=>a.map(e=>e.dataset.hora)") == [
        '2026-12-23T09:45', '2026-12-23T12:40', '2026-12-23T13:35'
    ], 'Faltan muestras del informe DGA 441/26'
    p.locator('[data-hov="fin"]').click()
    assert 'El Monte' in ficha.inner_text() and '0,419 mg/L' in ficha.inner_text()
    assert '441-26.pdf' in ficha.locator('a').get_attribute('href')
    p.set_viewport_size({'width': 320, 'height': 850})
    for idioma, rotulo in [('en', 'Simulation through'), ('pt', 'Simulação até'), ('es', 'Simulación hasta')]:
        p.locator('#idioma').select_option(idioma)
        p.wait_for_timeout(300)
        assert rotulo in p.locator('#hov-contexto').inner_text()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errores, errores
    print('km–tiempo OK · hora local, corte, observaciones, filtros, teclado y tres idiomas')
    b.close()
