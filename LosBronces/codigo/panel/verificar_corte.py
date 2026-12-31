"""Verificar el HTML distribuido y sus descargas en Chromium sin conexión."""
import csv
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

archivo = Path(sys.argv[1] if len(sys.argv) > 1 else 'panel/index.html').resolve()
destino = Path(os.environ['COMPROBANTES']) if os.getenv('COMPROBANTES') else None
errores = []

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
    p = b.new_page(viewport={'width': 1320, 'height': 1550}, timezone_id='America/Santiago')
    p.context.set_offline(True)
    p.on("pageerror", lambda e: errores.append(str(e)[:200]))
    p.set_default_timeout(12000)
    p.goto(archivo.as_uri(), timeout=90000)
    q = p.locator
    assert q('meta[name=version]').get_attribute('content') == '2026.12.31.3'
    p.evaluate("panelNavigate('grilla-mediciones',true,true)")
    root = q('#grilla-mediciones')
    root.wait_for(state='visible')
    def vista():
        return p.evaluate("Grilla.vista()")
    def sel(k, v):
        q('[data-gm="'+k+'"]').select_option(v)
    def csv_boton(s):
        with p.expect_download() as ev:
            q(s).evaluate('b=>b.click()')
        with ev.value.path().open(encoding='utf-8-sig') as f:
            return list(csv.DictReader(f,delimiter=';'))
    def foto(zona, nombre):
        if not destino: return
        p.evaluate("document.fonts.ready")
        zona.evaluate('e=>window.scrollBy({top:e.getBoundingClientRect().top-105,behavior:"instant"})')
        p.wait_for_timeout(220)
        zona.screenshot(path=str(destino/(nombre+'.png')))
    assert vista()['dia']=='2026-12-30' and vista()['punto']=='RM-LA',vista()
    print('Ingreso',vista(),flush=True)
    algebra=p.evaluate("""()=>{
        const d=window.__DATOS, g=Grilla.muestras;
        const ss=d.sanitarias.map(s=>[s.prestador,s.filas.length,g.filter(r=>r.url===s.url_xlsx).length]);
        const rr=d.anexos_recientes.filter(a=>!a.punto.startsWith('PLS')&&a.punto!=='Agua Neutralizada');
        const errores=rr.filter(a=>!g.some(r=>r.original===a.punto&&r.param===a.parametro&&r.t===a.fecha+'T'+a.hora&&r.v===+a.valor&&r.marca===(a.indicador==='='?'':a.indicador)&&r.tipo===(a.grupo==='terreno'?'campo':'lab')&&r.url===a.url));
        const z=d.mediciones.filter(r=>r.t>='2026-12-29');
        const sm=z.filter(a=>!g.some(r=>r.punto===a.punto&&r.t===a.t&&r.param===a.param&&r.v===a.valor&&r.url===a.url));
        return [ss,rr.length,errores.length,z.length,sm.length,g.filter(r=>r.sector.startsWith('deis-')).length,g.filter(r=>r.sector==='ciudadano').length,d.cortes[0].fin_mapa,d.dga_publica.at(-1).t,d.san_enrique.length,d.muestras_enrique.at(-1).t];
    }""")
    print('Conciliación',algebra,flush=True)
    assert all(a==u for _,a,u in algebra[0]) and sum(a for _,a,_ in algebra[0])==3746
    assert algebra[1:10]==[476,0,89,0,6089,32,'2026-12-28T23:00','2026-12-31T16:44',196] and algebra[-1].startswith('2026-12-30')
    for boton,n in [('mediciones',3009),('anexos_recientes',504),('dga_publica',1997)]:
        datos=csv_boton('[data-csv="'+boton+'"]')
        assert len(datos)==n,(boton,len(datos))
        if boton=='mediciones':assert any(r['punto']=='RM-LA' and r['t']=='2026-12-30T11:15' and r['valor']=='2,27' for r in datos)
    for dia, cantidad, valor in [('29',10,'1,78'),('30',10,'2,27'),('31',0,'Sin muestra')]:
        d='2026-12-'+dia
        sel('filtro',d)
        assert vista()['filtro']==d and q('.gm-panel tbody tr').count()==cantidad
        if cantidad:
            assert valor in q('.gm-detalle').inner_text(),q('.gm-detalle').inner_text()
            rows=csv_boton('.gm-csv')
            assert len(rows)==cantidad and all(x['fecha']==d for x in rows)
            assert any(x['punto']=='RM-LA' and x['valor']==valor for x in rows)
            if dia=='30':foto(root,'Muestras_30-12-2026')
        else:
            assert q('.gm-csv').is_disabled() and valor in q('.gm-recientes').inner_text()
            assert q('.gm-alternas button[data-alterna=mn_inf]').count()
            q('.gm-alternas button[data-alterna=mn_inf]').click()
            assert '0,4 mg/L' in q('.gm-detalle').inner_text()
        print(d,cantidad,valor,flush=True)
    sel('parametro','mn')
    q('[data-accion=reciente]').click()
    assert vista()['filtro']=='2026-12-30'
    q('[data-gm=solo]').uncheck()
    assert q('.gm-panel tbody tr').count()>10
    q('[data-accion=todas]').click()
    assert q('.gm-fechas th').count()==38
    sel('sector','afluentes')
    sel('filtro','2026-12-30')
    assert q('.gm-panel tbody tr').count()==7
    sel('sector','siss-siss-agua-cruda')
    sel('parametro','mn')
    sel('filtro','2026-12-29')
    assert q('.gm-panel tbody tr').count()==3 and '0,798' in q('.gm-panel').inner_text()
    sel('sector','siss-aguas-cordillera-agua-potable')
    sel('filtro','2026-12-30')
    rows=csv_boton('.gm-csv')
    assert len(rows)==7 and all(x['indicador']=='<' and x['valor']=='0,016' for x in rows),rows[:1]
    sel('sector','ciudadano')
    sel('parametro','ph')
    q('[data-accion=reciente]').click()
    assert vista()['filtro']=='2026-12-27'
    p.evaluate("verObservacionesRecientes('2026-12-30')")
    q('#obs24-dialog [data-fila][aria-label*="Junta Molina"]').first.click()
    assert vista()['punto']=='RM-LA' and vista()['dia']=='2026-12-30'
    q('.gm-busca [data-comunidad]').click()
    c=q('#comunidad')
    c.wait_for(state='visible')
    q('[data-cm=origen]').select_option('ocd')
    q('[data-cm=dia]').select_option('2026-12-30')
    assert q('#comunidad article').count()==2
    assert 'R-VCRYD' in c.inner_text() and 'R-FH88C' in c.inner_text()
    assert len(csv_boton('#comunidad [data-cm-csv]'))==2
    foto(c,'Comunidad_30-12-2026')
    q('#comunidad input').fill('coipos')
    assert q('#comunidad article').count()==1
    q('#comunidad [data-limpiar]').click()
    q('[data-cm=origen]').select_option('red')
    assert len(csv_boton('#comunidad [data-cm-csv]'))>=17
    q('[data-cm=origen]').select_option('medio')
    q('[data-cm=dia]').select_option('2026-12-31')
    assert q('#comunidad article').count()>=2
    for size in (390,320):
        p.set_viewport_size({'width':size,'height':848})
        assert c.evaluate("e=>e.scrollWidth<=e.clientWidth+2")
        p.evaluate("abrirMediciones({filtro:'2026-12-30',solo:'1'})")
        assert root.evaluate("e=>e.scrollWidth<=e.clientWidth+2")
        sel('filtro','2026-12-31')
        assert q('.gm-csv').is_disabled()
        q('.gm-busca [data-comunidad]').click()
        c.wait_for(state='visible')
    assert not errores,errores
    print('Fechas, anexos, CSV, mapa, comunidad y pantallas de 320 y 390 píxeles verificados.')
    b.close()
