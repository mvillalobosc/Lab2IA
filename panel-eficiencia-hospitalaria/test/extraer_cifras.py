"""Abre el panel (file://, sin red) y guarda en JSON las cifras que muestra con el
modelo inicial, para compararlas con un cálculo independiente en Python.
Uso: python3 extraer_cifras.py <carpeta_app> <salida.json>
"""
import sys, re, json, pathlib
from playwright.sync_api import sync_playwright

APP = pathlib.Path(sys.argv[1]).resolve(); SAL = pathlib.Path(sys.argv[2])
JS = r"""
() => {
  const PE = window.PE, E = PE.E;
  const a = E.anio, d = PE.dea(a);
  const porId = {};
  d.ids.forEach(id => { const o = d.porId[id]; porId[id] = { grupo: o.grupo, puntaje: o.puntaje, x: o.x, y: o.y, metaX: o.metaX, metaY: o.metaY, rango: o.rango, pares: o.pares.map(p => [p.id, p.lambda]) }; });
  let sobra = 0, total = 0;
  d.ids.forEach(id => { const b = PE.brecha(d.porId[id]); ['remuneraciones', 'bienesyservicios'].forEach(x => { sobra += b.porEntrada[x].dif; total += b.porEntrada[x].actual; }); });
  const a0 = PE.anioAnterior(a), mm = PE.malmquist(a0, a);
  const malm = {}; Object.keys(mm.porId).forEach(id => { const o = mm.porId[id]; malm[id] = [o.e11, o.e22, o.e12, o.e21, o.malmquist]; });
  const s = PE.sfa(a);
  const sfa = s.grupos.filter(g => g.r).map(g => ({ clave: g.clave, n: g.n, beta: g.r.beta, se: g.r.coef ? g.r.coef.map(c => c.se) : null, gamma: g.r.gamma, sinIneficiencia: g.r.sinIneficiencia, logVero: g.r.logVero, asimetria: g.r.asimetria }));
  const sfaTe = {}; Object.keys(s.porId).forEach(id => { sfaTe[id] = s.porId[id].te; });
  const r = PE.regresion(a);
  const g = PE.agrupar(a);
  const kpis = Array.from(document.querySelectorAll('#kpis .kpi')).map(k => k.innerText.replace(/\s+/g, ' ').trim());
  return { anio: a, a0, modelo: { ent: E.ent, sal: E.sal, rts: E.rts, orient: E.orient, frontera: E.frontera, grupos: E.grupos },
    dea: porId, grupos: d.grupos, kpi: { n: d.ids.length, mediana: PE.mediana(d.ids.map(id => d.porId[id].puntaje)), frontera: d.ids.filter(id => d.porId[id].frontera).length, sobra, total,
      malmGeo: PE.geo(d.ids.map(id => mm.porId[id]).filter(Boolean).map(o => o.malmquist)), malmN: d.ids.filter(id => mm.porId[id]).length },
    kpisTexto: kpis, malm, sfa, sfaTe, reg: { cols: r.cols.map(c => c.id), coef: r.coef, r2: r.r2, r2aj: r.r2aj, n: r.n, ids: r.ids },
    grupos2: { vars: g.vars, k: g.k, kAuto: g.kAuto, siluetas: g.siluetas.map(x => [x.k, x.s]), proporcion: g.pca.proporcion, n: g.ids.length, tam: [0, 1, 2, 3, 4].map(c => g.etiq.filter(e => e === c).length) },
    cadena: PE.cadena().series, gasto: PE.gastoPorEgreso() };
}
"""
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    pg = ctx.new_page()
    errores = []
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.goto((APP / 'index.html').as_uri())
    pg.wait_for_selector('#kpis', timeout=60000)
    datos = pg.evaluate(JS)
    datos['errores'] = errores
    SAL.write_text(json.dumps(datos, ensure_ascii=False))
    print('KPI en pantalla:', datos['kpisTexto'])
    print('errores:', errores or 'ninguno')
    b.close()
