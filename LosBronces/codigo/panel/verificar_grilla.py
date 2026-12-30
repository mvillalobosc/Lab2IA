"""Regresión de la grilla sobre el HTML compilado. Solo cambia datos en memoria."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

archivo = Path(sys.argv[1] if len(sys.argv) > 1 else 'panel/index.html').resolve()
errores = []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    p = b.new_page(viewport={'width': 1440, 'height': 990})
    p.on('pageerror', lambda e: errores.append(str(e)[:220]))
    p.set_default_timeout(8000)
    p.goto(archivo.as_uri(), timeout=90000)
    p.context.set_offline(True)
    p.wait_for_timeout(520)
    p.evaluate("panelNavigate('grilla-mediciones')")

    def comprobar(parametro, dias, esperado, uso='nch1333'):
        # El primer día sigue a la cronología, incluso si cambia la fecha de corte.
        p.evaluate("""({parametro,dias,uso})=>{
            const punto='RM-LA', sector='rio', filas=Grilla.muestras;
            const dia=window.__DATOS.cronologia.map(r=>r.fecha).sort()[0];
            const base=filas.find(r=>r.param===parametro&&r.sector===sector);
            const otras=filas.filter(r=>r.punto!==punto);
            filas.splice(0,filas.length,...otras);
            dias.forEach((valores,i)=>{
                const fecha=new Date(Date.parse(dia+'T00:00Z')+86400000*i).toISOString().slice(0,10);
                for(const dato of valores){
                    const valor=String(dato), marca=/^[<>]/.test(valor)?valor[0]:'';
                    filas.push({...base,punto,sector,param:parametro,dia:fecha,t:fecha,valor,
                        marca,v:Number(valor.slice(marca.length)),lab:'Prueba'});
                }
            });
            Grilla.restaurar({punto,sector,parametro,uso,dia});
        }""", dict(parametro=parametro, dias=dias, uso=uso))
        fila = p.locator('tr[data-punto="RM-LA"] .gm-celda')
        simbolos = fila.all_text_contents()[:len(dias)]
        assert simbolos == esperado, (parametro, simbolos, esperado)

    # Mn para riego (0,2 mg/L). Los límites de detección solo permiten pintar
    # el día si todas las combinaciones posibles dan el mismo nivel máximo.
    comprobar('mn', [[0.1], ['<0.11'], [], [0.101], [0.2], [0.201], [0.4], [0.401],
                     [1], [1.1], ['<0.1'], ['>1'], ['>0.2'], [0.4, '<0.4'],
                     [0.8, '<1.1'], [1.1, '<40'], [1, '>1']],
              ['1', '?', '', '2', '2', '3', '3', '4', '4', '5', '1', '5', '?', '3', '?', '5', '5'])
    colores = p.locator('.gm-escala i').evaluate_all('els=>els.map(e=>getComputedStyle(e).backgroundColor)')
    assert len(colores) == len(set(colores)) == 5, colores
    activa = p.locator('.gm-celda[aria-pressed=true]')
    activa.focus()
    for tecla, texto in [('ArrowRight', 'Nivel incierto'), ('ArrowRight', 'Sin muestra'), ('Home', 'Nivel 1')]:
        p.keyboard.press(tecla)
        assert activa.evaluate('e=>e===document.activeElement')
        assert texto in activa.get_attribute('aria-label'), texto
        if texto == 'Sin muestra':
            assert texto in p.locator('.gm-detalle').inner_text()

    # pH de riego (5,5–9). Misma distancia a ambos extremos, mismo nivel.
    comprobar('ph', [[5.5], [9], [9.25], [5.25], [9.5], [5], [9.51], [4.99],
                     [10], [4.5], [10.01], [4.49], ['>10'], ['<4.5'], ['<9'], ['>5']],
              list('11223344445555??'))
    comprobar('mn', [[3], []], ['◆', ''], uso='sin')
    assert not p.locator('.gm-escala').count()
    assert not errores, errores
    print('Grilla OK · 35 casos, cinco colores, teclado y etiquetas accesibles')
    b.close()
