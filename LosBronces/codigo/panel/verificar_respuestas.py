"""Pruebas locales del reloj, las respuestas y el contraste de los parámetros."""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

archivo = Path(sys.argv[1] if len(sys.argv) > 1 else "panel/index.html").resolve()
errores = []
# Cálculo para los fondos sólidos de las respuestas y las fichas seleccionadas.
contraste = r"""() => {
  const rgb = s => s.match(/[\d.]+/g).map(Number);
  const lum = c => c.slice(0,3).map(v=>v/255).reduce((a,v,i)=>
    a+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  let min=Infinity,peor;
  for(const nodo of document.querySelectorAll('.resp *,#resp-ambiente *,#duracion .chemrow button *')){
    if(!nodo.offsetWidth||![...nodo.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
    let p=nodo,bg;
    while(p){
      bg=rgb(getComputedStyle(p).backgroundColor);
      if(bg.length===3||bg[3]===1)break;
      p=p.parentElement;
    }
    const a=lum(bg),b=lum(rgb(getComputedStyle(nodo).color));
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    if(ratio<min){min=ratio;peor=nodo.textContent.slice(0,60)}
  }
  return [min,peor]
}"""


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
    p = b.new_page(viewport={"width": 1380, "height": 900}, reduced_motion="reduce")
    p.on("pageerror", lambda e: errores.append(str(e)[:200]))
    p.set_default_timeout(7000)
    # Abrir la copia en el mismo perfil que usó un fondo fijo en la versión anterior.
    p.add_init_script("try{localStorage.setItem('mapocho.fondo','relieve')}catch{}")
    p.goto(archivo.as_uri(), timeout=90000)
    p.context.set_offline(True)
    p.wait_for_timeout(500)

    def abrir(id_pagina):
        p.evaluate("id=>window.panelNavigate(id,true,true)", id_pagina)
        p.wait_for_timeout(180)

    def verificar():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), p.viewport_size
        ratio, peor = p.evaluate(contraste)
        assert ratio >= 4.5, (ratio, peor, p.url, p.viewport_size)
        assert not errores, errores
        return ratio

    assert p.evaluate("document.documentElement.dataset.atlas") == "auto"
    for hora, valor in [(23, 1), (12, 0), (2, 1), (7, 0), (12, 0), (21, 1), (23, 1)]:
        nivel = p.evaluate("""hora=>{
          const i=mapaRio.datos().findIndex(r=>Number(r.t.slice(11,13))===hora);
          if(i<0)throw Error('Falta hora');
          mapaRio.ir(i);
          return Number(document.querySelector('#cuenca .at-nocturna').style.opacity)
        }""", hora)
        assert (nivel >= .5) == bool(valor), (hora, nivel)
        if hora in (7, 21):
            assert 0 < nivel < 1
    print("Mapa · amanecer, anochecer y retroceso", flush=True)

    for ancho, idioma, tema in [(1380, "es", "claro"), (390, "es", "oscuro"),
                                (320, "en", "claro"), (768, "pt", "oscuro")]:
        p.set_viewport_size({"width": ancho, "height": 920})
        p.locator("#idioma").select_option(idioma)
        p.locator("#ajustes-lectura").click()
        p.locator("[data-eleccion="+tema+"]").click()
        p.keyboard.press("Escape")
        abrir("mapa-rio")
        for sitio in ("#cuenca", "#sim-cuenca"):
            if sitio == "#sim-cuenca":
                abrir("simulador")
            zona = p.locator(sitio).locator("..")
            luz = zona.locator(".at-salto")
            luz.wait_for(state="visible", timeout=30000)
            for _ in range(2):
                previo = p.locator(sitio).get_attribute("data-atlas")
                luz.click()
                actual = p.locator(sitio).get_attribute("data-atlas")
                assert {previo, actual} == {"claro", "noche"}
                assert zona.locator(".at-nocturna").evaluate("n=>Number(n.style.opacity)") == int(actual=="noche")
            zona.locator(".at-fondo").click()
            zona.locator("[data-fondo=relieve]").click()
            assert p.locator(sitio).get_attribute("data-atlas") == "relieve"
            luz.click()
            assert p.evaluate("document.documentElement.dataset.atlas") == "auto"
        abrir("du-meses")
        for tipo in ("suelo", "sedimento"):
            tarjeta = p.locator("[data-ambito="+tipo+"]")
            tarjeta.click()
            assert p.locator("#amb-"+tipo).is_visible()
            assert tarjeta.get_attribute("aria-expanded") == "true"
            verificar()
            tarjeta.click()
        minimo = 100
        for param in ("mn", "cu", "ph", "so4", "mn"):
            p.locator("#duracion button[data-chem="+param+"]").click()
            p.wait_for_timeout(150)
            minimo = min(minimo, verificar())
            assert p.locator("#resp-plazo button").count() == 4
            assert p.locator("#duracion button[aria-pressed=true][data-chem="+param+"]").count() == 1
            assert p.locator("#plazos [data-mode=proj]").count() == int(param == "mn")
            assert p.evaluate("""k=>{
              const obs=Respuestas.muestras(k,'RM-LA').at(-1);
              return document.querySelector('#rd-date').value===obs.t.slice(0,10)
            }""", param)
        for punto in ("SF-VTO", "SF-PMS", "SF-AYL", "RM-LA"):
            p.locator("#resp-plazo button[data-punto="+punto+"]").click()
            assert p.locator("#ec-point").input_value() == punto
            assert p.locator("#resp-plazo [aria-pressed=true]").get_attribute("data-punto") == punto
        if idioma == "es":
            print(p.locator("#resp-plazo h3+p").inner_text(), flush=True)
        p.locator("#plazos [data-mode=proj]").click()
        p.locator("#plazos [data-mode=obs]").click()
        for pagina, selector in [("af-cultivos", "#resp-riego"), ("af-personas", "#resp-salud")]:
            abrir(pagina)
            assert p.locator(selector).is_visible()
            assert p.locator(selector+" a[href^=https]").count() >= 2
            assert p.evaluate("""() => {
              const a=document.querySelector('#afecta [data-sub][aria-selected=true]');
              const r=a.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth+1
            }""")
            minimo = min(minimo, verificar())
        abrir("af-cultivos")
        p.locator("#ir-suelo").click()
        assert p.locator("#amb-suelo").is_visible()
        assert "mg/kg" in p.locator("#amb-suelo").inner_text()
        p.locator("[data-ambito=suelo]").click()
        abrir("af-personas")
        assert p.locator("#resp-salud a[href^=tel]").is_visible()
        assert p.locator("#personas-vias .ex-c[translate=no]").count() >= 2
        print(ancho, idioma, tema, "contraste mínimo", round(minimo, 2), flush=True)
    assert not errores, errores
    b.close()
