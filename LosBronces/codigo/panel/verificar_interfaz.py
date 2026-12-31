"""Verificación opcional con Playwright y Chromium del HTML ya compilado."""
from pathlib import Path
import sys,csv,io,os
from playwright.sync_api import sync_playwright
archivo=Path(sys.argv[1] if len(sys.argv)>1 else 'panel/index.html').resolve()
errores=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    p=b.new_page(viewport={'width':1440,'height':990})
    p.on('pageerror',lambda e:errores.append(str(e)[:220]))
    p.set_default_timeout(8000)
    p.goto(archivo.as_uri(),wait_until='load',timeout=90000)
    p.context.set_offline(True)
    p.wait_for_timeout(520)
    def snap(n):
        if os.environ.get('CAPTURAS'):
            p.screenshot(path=n+'.png')
    def prueba_ancho():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(p.url,p.viewport_size,p.evaluate('document.documentElement.scrollWidth'))
    def click(s):
        p.locator(s).first.click()
    def elegir(s,v):
        p.locator(s).select_option(v)
    def resumen():
        return p.evaluate('window.mapaRio.estado()')
    def cambio(k):
        click('#explore .at-fondo')
        click('#explore [data-fondo="'+k+'"]')
        assert p.evaluate('document.documentElement.dataset.atlas')==k
    for w,h in [(1440,990),(1280,868),(1024,780),(768,870),(690,820),(430,932),(390,901),(360,800),(320,740)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(230)
        prueba_ancho()
        # Al llegar al pie, la navegación sigue visible y puede recibir clics.
        p.evaluate('window.scrollTo(0,document.body.scrollHeight)')
        assert p.evaluate("scrollY > 0 && document.querySelector('#cabecera').getBoundingClientRect().top === 0 && !!document.elementFromPoint(24,20).closest('#cabecera')"),w
        p.evaluate('window.scrollTo(0,0)')
        for q in ('#ux-area','#par-vista'):
            p.locator(q).focus()
            ok=p.eval_on_selector(q,"""q=>{const r=q.getBoundingClientRect(),l=q.parentElement.getBoundingClientRect();
            return ['left','top','height','width'].every(x=>Math.abs(r[x]-l[x])<1)&&r.height>31&&getComputedStyle(q).outlineWidth==='0px'
             &&getComputedStyle(q.parentElement).boxShadow!=='none'}""")
            assert ok,(q,w,p.locator(q).bounding_box(),p.locator(q).locator('..').bounding_box())
        if w in (1440,1024,768,390,320):snap('panel'+str(w))
        print(w,'ancho y foco OK',flush=True)
    for w,idioma in [(390,'es'),(1440,'en'),(390,'pt'),(1440,'es')]:
        print('Probando',w,idioma,flush=True)
        p.set_viewport_size(dict(width=w,height=960))
        elegir('#idioma',idioma)
        p.wait_for_timeout(280)
        prueba_ancho()
        p.evaluate('window.mapaRio.ir(588)')
        estado=resumen()
        for k in ('claro','noche','original','relieve'):
            cambio(k)
            assert estado==resumen()
        click('#explore .at-fondo')
        p.keyboard.press("Escape")
        assert p.locator('#explore .at-opciones').is_hidden()
        click('#expand')
        assert p.locator('#cabecera').is_hidden()
        p.keyboard.press('Escape')
        assert p.locator('#cabecera').is_visible()
        assert p.evaluate("document.activeElement.id==='expand'")
        click('.at-parte')
        assert float(p.locator('.at-medida').get_attribute('data-promedio')) == p.evaluate(
            'window.perfilMnCuenca.todo.at(-1).promedio_espacial_mg_L')
        click('.at-crono')
        assert p.locator('#datos-crono').is_visible()
        p.wait_for_timeout(170)
        assert p.locator('#datos-crono').bounding_box()['y'] >= p.locator('#cabecera').bounding_box()['height']
        txt=p.locator('#datos-crono').inner_text()
        print('crono',txt[-240:].replace('\n',' '),flush=True)
        assert all(x in txt.replace('.',',') for x in ('0,582','0,485'))
        p.evaluate("window.panelNavigate('mapa-rio')")
        click('.at-guia')
        p.wait_for_timeout(140)
        prueba_ancho()
        if idioma=='es':snap('fichas'+str(w))
        assert p.locator('.fa-total').is_visible()
        assert p.locator('.fa-grid button').count()==9
        assert p.locator('.fa-list button').count() == 8
        assert p.locator('.fa-detail h3').inner_text()=='Trucha café'
        assert p.locator('.fa-list .fc-mini').count()==8
        click('.fa-detail .fc-abrir')
        p.locator('.fc-visor img').evaluate('(img)=>img.decode()')
        assert p.locator('.fc-visor img').evaluate('img=>img.naturalWidth>0')
        p.keyboard.press('Escape')
        assert not p.locator('.fc-visor').is_visible()
        assert p.evaluate("document.activeElement.matches('.fa-detail .fc-abrir')")
        click('[data-fgroup=fish]')
        p.locator('.fa-tools input').fill('arcoiris')
        assert 'Oncorhynchus mykiss' in p.locator('.fa-detail').inner_text()
        elegir('.fa-tools select','R')
        assert p.locator('.fa-list button').count()==0
        p.locator('.fa-tools input').fill('bagrecito')
        assert 'El Monte' in p.locator('.fa-detail').inner_text()
        elegir('.fa-tools select','M')
        p.locator('.fa-tools input').fill('Molina')
        assert 'Trucha café' not in p.locator('.fa-list').inner_text()
        click('.fa-reset')
        click('.fa-next')
        assert p.locator('.fa-prev').is_enabled()
        click('.fa-prev')
        if idioma=='es' and w==1440:
            with p.expect_download() as d:
                click('.fa-csv')
            contenido=d.value.path().read_text(encoding='utf-8-sig')
            filas=list(csv.DictReader(io.StringIO(contenido),delimiter=';'))
            assert all(row['url'].startswith(('https://','http://')) and row['sector'] for row in filas)
            print('CSV',len(filas),'referencias y',len({row['taxon'] for row in filas}),'taxones',flush=True)
            assert len({row['taxon'] for row in filas})==int(p.locator('.fa-total').inner_text().split()[-1])
            with p.expect_download() as licencias:
                click('[data-fc-lic]')
            registro=list(csv.DictReader(io.StringIO(licencias.value.path().read_text(encoding='utf-8-sig')),delimiter=';'))
            assert len(registro)==len({r['taxon'] for r in filas})==len({r['sha256_webp'] for r in registro})
            assert all(r['autor'] and r['fuente'].startswith('https://') and 'creativecommons.org/' in r['condiciones'] for r in registro)
            assert all('zenodo.org' not in r['fuente'] for r in registro)
            cantidad=p.evaluate("""async () => {
                const f=document.querySelector('#mapocho-fauna'),urls=new Set();
                if(window.BIO.taxa.some(t=>!window.FotosCuenca.mini(t.n)))throw Error('Falta una miniatura en las pestañas de biodiversidad');
                do {
                    const ids=[...f.querySelectorAll('[data-find]')].map(b=>b.dataset.find);
                    for(const id of ids){
                        f.querySelector('[data-find="'+id+'"]').click();
                        const img=f.querySelector('.fa-detail .fc-imagen');
                        if(!img||f.querySelectorAll('.fa-detail .fc-autor a').length!==2||urls.has(img.src))throw Error('Revisar imagen '+id);
                        const c=f.querySelector('.fa-detail .fc-figura figcaption');
                        if(!c.querySelector('.fc-info a[href^="https://"]')||!c.querySelector('a[href^="https://creativecommons.org/"]')||!c.textContent.includes('WebP'))throw Error('Revisar atribución '+id);
                        urls.add(img.src);
                    }
                    if(f.querySelector('.fa-next').disabled)break;
                    f.querySelector('.fa-next').click();
                }while(urls.size<10000);
                const srcs=Array.from(urls);
                for(let i=0;i<srcs.length;i+=12)await Promise.all(srcs.slice(i,i+12).map(async url=>{
                    const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth)throw Error(url)
                }));
                f.querySelector('.fa-reset').click();
                return urls.size;
            }""")
            assert cantidad==len({row['taxon'] for row in filas})
            print(cantidad,'imágenes verificadas sin conexión',flush=True)
            for tab in ['af-vida','af-mar','af-plantas']:
                click('[data-sub='+tab+']')
                p.locator('#'+tab+' .fc-figura img').first.evaluate('(img)=>img.decode()')
            click('[data-sub=af-guia]')
        click('[data-go-cases]')
        assert p.locator('#registros-blq').is_visible()
        p.evaluate("window.panelNavigate('simulador')")
        p.wait_for_timeout(190)
        assert p.locator('#sim-cuenca').is_visible()
        click('[aria-controls=atlas-sim-cuenca]')
        click('#atlas-sim-cuenca [data-fondo=claro]')
        assert p.evaluate("document.querySelector('#sim-cuenca img').src===document.querySelector('#cuenca img').src")
        p.evaluate("window.panelNavigate('mapa-rio')")
        p.wait_for_timeout(220)
        assert not errores,errores
    b.close()
print('Panel verificado',flush=True)
