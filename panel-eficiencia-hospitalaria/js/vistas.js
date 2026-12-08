/* =====================================================================
   Panel de eficiencia hospitalaria: vistas de cada pestaña
   Cada función arma el HTML de su pestaña con los resultados que calcula
   app.js y dibuja los gráficos con graficos.js. Solo se dibuja la pestaña
   activa; al cambiar el modelo o el idioma se vuelve a dibujar.
   ===================================================================== */
(function () {
'use strict';
const PE = window.PE, G = window.Graficos, D = window.Datos;
const E = PE.E, t = PE.t, nf = PE.nf, pct = PE.pct, esc = PE.esc, $ = PE.$, $$ = PE.$$;
const vistas = PE.vistas = {};

/* ------------------------------------------------------------------ piezas comunes */
const ICONO_AVISO = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v5M12 18v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* Ayuda «?» de cada panel y paneles técnicos plegados (frontend-design y heurísticas de Nielsen:
   ayuda y documentación a mano, una idea principal por pestaña y el detalle técnico a pedido).
   El panel se reconoce por su título; la ayuda sale de i18n («ay.<clave>»). El subtítulo muestra
   solo su primera oración y el resto pasa al comienzo de la ayuda. */
const AYUDA_DE = {
  'res.mapa': 'ay.res.mapa', 'res.dist': 'ay.res.dist', 'res.exceso': 'ay.res.recursos', 'res.falta': 'ay.res.recursos',
  'res.evol': 'ay.res.evol', 'efi.tabla': 'ay.efi.tabla', 'efi.comp': 'ay.efi.comp', 'efi.sfa': 'ay.efi.sfa',
  'prod.disp': 'ay.prod.disp', 'prod.resumen': 'ay.prod.resumen', 'prod.cadena': 'ay.prod.cadena', 'prod.gasto': 'ay.prod.gasto',
  'prod.tabla': 'ay.prod.tabla', 'cmp.titulo': 'ay.cmp.titulo', 'cmp.ef': 'ay.cmp.ef', 'cmp.vars': 'ay.cmp.vars',
  'cmp.tabla': 'ay.cmp.tabla', 'det.titulo': 'ay.det.titulo', 'det.forest': 'ay.det.forest', 'det.res': 'ay.det.res',
  'det.disp': 'ay.det.disp', 'det.lectura': 'ay.det.lectura', 'gr.titulo': 'ay.gr.titulo', 'gr.mapa': 'ay.gr.mapa',
  'gr.silueta': 'ay.gr.silueta', 'gr.perfil': 'ay.gr.perfil', 'dat.calidad': 'ay.dat.calidad', 'dat.problemas': 'ay.dat.problemas',
  'dat.cargar': 'ay.dat.cargar', 'dat.dic': 'ay.dat.dic'
};
// paneles técnicos que parten plegados; su estado se guarda en E.abiertos mientras dura la sesión
// cada pestaña deja a la vista solo lo que responde su pregunta principal; el resto se abre a pedido
const PLEGABLES = ['res.exceso', 'res.falta', 'res.evol', 'efi.comp', 'efi.sfa', 'prod.cadena', 'prod.gasto', 'prod.tabla', 'cmp.vars', 'cmp.tabla', 'det.res', 'det.disp', 'gr.silueta', 'gr.perfil', 'dat.cargar', 'dat.dic'];
function claveDeTitulo(titulo) {
  for (const k of Object.keys(AYUDA_DE)) {
    const base = t(k), pre = base.split('{')[0];
    if (titulo === base || (pre.length > 6 && base.includes('{') && titulo.startsWith(pre))) return k;
  }
  return null;
}
function panel(clase, titulo, sub, cuerpo, acciones, idPanel) {
  const k = claveDeTitulo(titulo);
  let corto = sub || '', resto = '';
  const corte = corto.search(/\.[\s\u00a0][A-ZÁÉÍÓÚÑ¿]/);
  if (corte > 0) { resto = corto.slice(corte + 2); corto = corto.slice(0, corte + 1); }
  const idAy = k ? 'ay-' + k.replace('.', '-') : '';
  const boton = k ? `<button type="button" class="btn-ay" aria-expanded="false" aria-controls="${idAy}" title="${esc(t('ay.boton'))}" aria-label="${esc(t('ay.boton'))}: ${esc(titulo)}"><span aria-hidden="true">?</span> ${t('ay.boton')}</button>` : '';
  const caja = k ? `<div class="caja-ay" id="${idAy}" hidden><p>${t(AYUDA_DE[k])}${resto ? ' ' + esc(resto) : ''}</p></div>` : '';
  const pleg = k && PLEGABLES.includes(k);
  const E = PE.E; E.abiertos = E.abiertos || new Set();
  const cuerpoFinal = pleg ? `<details class="plegable" data-k="${k}"${E.abiertos.has(k) ? ' open' : ''}><summary><span class="v">${t('pleg.ver')}</span><span class="o">${t('pleg.ocultar')}</span></summary>${cuerpo}</details>` : cuerpo;
  return `<section class="panel ${clase}${pleg ? ' es-pleg' : ''}"${idPanel ? ` id="${idPanel}"` : ''}><div class="panel-h"><h3>${titulo}${corto ? `<small>${corto}</small>` : ''}</h3><div class="panel-acc">${acciones || ''}${boton}</div></div>${caja}${cuerpoFinal}</section>`;
}
// un solo manejador para todas las vistas: abre y cierra la ayuda y recuerda los paneles desplegados
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.btn-ay');
  if (!b) return;
  const caja = document.getElementById(b.getAttribute('aria-controls'));
  const abrir = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', abrir); caja.hidden = !abrir;
});
document.addEventListener('toggle', e => {
  const d = e.target;
  if (!d.classList || !d.classList.contains('plegable')) return;
  const E = PE.E; E.abiertos = E.abiertos || new Set();
  const antes = E.abiertos.has(d.dataset.k);
  if (d.open) E.abiertos.add(d.dataset.k); else E.abiertos.delete(d.dataset.k);
  // los gráficos se dibujan al ancho de su contenedor: al abrir se redibuja la vista
  if (d.open && !antes && d.querySelector('.graf')) { const v = PE.vistas && PE.vistas[E.tab]; if (v) v(); }
}, true);
function vacio(titulo, texto) { return `<div class="vacio"><b>${titulo}</b>${texto || ''}</div>`; }
function nivelDe(id) { return PE.nivel(id); }
function tagNivel(n) { return `<span class="tag"><i style="background:${PE.COLOR_NIVEL[n]}"></i>${t('nivelc.' + PE.CLAVE_NIVEL[n])}</span>`; }
function nombreGrupo(clave) { return clave === 'todos' ? t('grupo.todos') : t('nivel.' + PE.CLAVE_NIVEL[clave]); }
function colorGrupo(clave) { return clave === 'todos' ? '#394049' : PE.COLOR_NIVEL[clave]; }
// dónde está: Servicio de Salud y región («Servicio de Salud Aconcagua, V Valparaíso»)
function ubicacion(id) { const sv = PE.modelo.hosp[id].servicio, r = regionDe(id); return [sv, r].filter(Boolean).join(', '); }
function regionDe(id) { const r = PE.modelo.hosp[id].region; return r == null ? '' : (PE.modelo.regiones[r] || ''); }
// contraste WCAG 2 entre dos colores: decide si el texto sobre un fondo va en blanco o en tinta
function luminancia(h) { return hexARgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0); }
function contraste(a, b) { const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
function hexARgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mezclar(c1, c2, f) {
  const a = hexARgb(c1), b = hexARgb(c2);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * f).toString(16).padStart(2, '0')).join('');
}
// color del mapa: 100 % de eficiencia es el tono más claro; 50 % o menos, el más oscuro
function colorEf(v) {
  const r = PE.RAMPA;
  const f = Math.max(0, Math.min(1, (1 - v) / 0.5)) * (r.length - 1);
  const i = Math.min(r.length - 2, Math.floor(f));
  return mezclar(r[i], r[i + 1], f - i);
}
function leyendaNiveles(claves) {
  return `<div class="leyenda">${claves.map(c => `<span><i style="background:${colorGrupo(c)}"></i>${nombreGrupo(c)}</span>`).join('')}</div>`;
}
function fmtEf(v) { return pct(v, 0); }
function sinDatos(a) {
  const mot = PE.motivosSinDatos(a);
  const items = mot.map(m => `<li><b>${t('var.' + m.x)}</b>: ${m.quiebre && E.quiebres ? t('vacio.quiebre', { a }) : t('vacio.sinValor', { n: m.conValor, total: m.total })}</li>`).join('');
  return `<div class="panel">${vacio(t('vacio.titulo', { a }), `<p>${t('vacio.texto')}</p>${items ? `<ul style="text-align:left;display:inline-block;margin:6px 0 10px">${items}</ul>` : ''}<p>${t('vacio.sugerencia')}</p>`)}</div>`;
}
function avisosGrupos(d) {
  const out = [];
  d.grupos.forEach(g => {
    if (g.excluido) out.push(t('aviso.sinClasificar', { n: g.n }));
    else if (g.pocos) out.push(t('aviso.pocos', { g: nombreGrupo(g.clave), n: g.n }));
    else if (g.aviso) out.push(t('aviso.pocosDea', { g: nombreGrupo(g.clave), n: g.n }));
  });
  return out.length ? `<div class="aviso-caja">${ICONO_AVISO}<div>${out.join('<br>')}</div></div>` : '';
}
function claveSeries() { return E.frontera === 'unica' ? ['todos'] : [3, 2, 1].filter(n => E.grupos.includes(n)); }
// correlación de Spearman (rangos con empates promediados)
function rangos(xs) {
  const o = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(xs.length);
  for (let i = 0; i < o.length;) {
    let j = i;
    while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++;
    for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}
function spearman(a, b) {
  if (a.length < 3) return null;
  const ra = rangos(a), rb = rangos(b), n = a.length;
  const ma = ra.reduce((s, v) => s + v, 0) / n, mb = rb.reduce((s, v) => s + v, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { num += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2; }
  return num / Math.sqrt(da * db);
}
PE.spearman = spearman;

/* Tabla ordenable. def: {clave, cols:[{id, etq, num, valor(f), html(f)}], filas, ordenPred, sel, alClic} */
function tabla(cont, def) {
  const st = E.orden[def.clave] || def.ordenPred;
  const col = def.cols.find(c => c.id === st.col) || def.cols[0];
  const filas = def.filas.slice().sort((p, q) => {
    const a = col.valor(p), b = col.valor(q);
    const na = a == null || (typeof a === 'number' && !isFinite(a)), nb = b == null || (typeof b === 'number' && !isFinite(b));
    if (na || nb) return na === nb ? 0 : na ? 1 : -1;
    const c = typeof a === 'string' ? a.localeCompare(b, PE.E.lang) : a - b;
    return st.dir === 'asc' ? c : -c;
  });
  const head = def.cols.map(c => `<th class="${c.num ? 'n' : ''}" aria-sort="${c.id === col.id ? (st.dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button" data-col="${c.id}">${c.etq}</button></th>`).join('');
  const body = filas.map(f => `<tr data-id="${esc(f.id)}"${def.alClic ? ' tabindex="0"' : ''} aria-selected="${f.id === def.sel}">${def.cols.map(c => `<td class="${c.num ? 'n' : ''}">${c.html(f)}</td>`).join('')}</tr>`).join('');
  cont.innerHTML = `<div class="tabla-env"${def.alto ? ` style="max-height:${def.alto}px"` : ''}><table class="tabla"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  $$('th button', cont).forEach(b => b.addEventListener('click', () => {
    const c = b.dataset.col;
    const prev = E.orden[def.clave] || def.ordenPred;
    const colDef = def.cols.find(x => x.id === c);
    E.orden[def.clave] = { col: c, dir: prev.col === c ? (prev.dir === 'asc' ? 'desc' : 'asc') : (colDef.num ? 'desc' : 'asc') };
    tabla(cont, def);
    const nb = $(`th button[data-col="${c}"]`, cont);
    if (nb) nb.focus();
  }));
  if (def.alClic) {
    $$('tbody tr', cont).forEach(tr => {
      tr.addEventListener('click', () => def.alClic(tr.dataset.id));
      tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); def.alClic(tr.dataset.id); } });
    });
  }
}
function marcarFila(cont, id) { $$('tbody tr', cont).forEach(tr => tr.setAttribute('aria-selected', String(tr.dataset.id === id))); }

/* ------------------------------------------------------------------ mapa */
let mapa = null, capaHosp = null, mapaDiv = null, ultimoEncuadre = null;
function asegurarMapa(lugar) {
  if (!mapaDiv) { mapaDiv = document.createElement('div'); mapaDiv.className = 'mapa'; mapaDiv.id = 'mapa'; }
  lugar.appendChild(mapaDiv);
  if (!mapa && window.L) {
    mapa = L.map(mapaDiv, { zoomSnap: 0.25, scrollWheelZoom: false });
    // Mapa base de CARTO (datos de OpenStreetMap). Los servidores de OpenStreetMap
    // bloquean con un 403 los mosaicos pedidos desde una página abierta con doble
    // clic, porque el navegador no envía la cabecera Referer desde file://. Si los
    // mosaicos no cargan (sin internet), quedan los contornos regionales incluidos.
    const base = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19, subdomains: 'abcd',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(mapa);
    let cargados = 0, fallidos = 0;
    base.on('tileload', () => { cargados++; });
    base.on('tileerror', () => { fallidos++; if (fallidos >= 8 && cargados === 0 && mapa.hasLayer(base)) mapa.removeLayer(base); });
    L.geoJSON(window.REGIONES, { style: { color: '#77838C', weight: 1, fill: false, opacity: 0.75 }, interactive: false }).addTo(mapa);
    capaHosp = L.layerGroup().addTo(mapa);
    mapa.setView([-33.4, -70.6], 4);
    mapa.on('popupopen', e => {
      const b = e.popup.getElement().querySelector('[data-ficha]');
      if (b) b.addEventListener('click', () => PE.verFicha(b.dataset.ficha));
    });
  }
  if (mapa) mapa.invalidateSize();
  return mapa;
}
function pintarMapa(d, a) {
  if (!mapa) return;
  capaHosp.clearLayers();
  const ids = PE.conRegistro(a).filter(PE.visible).filter(id => PE.modelo.hosp[id].lat != null);
  const dcs = ids.map(id => PE.val(id, a, 'diascamadisponibles') || 0);
  const dcMax = Math.max(1, ...dcs);
  const orden = ids.slice().sort((p, q) => (p === E.sel) - (q === E.sel));
  orden.forEach(id => {
    const h = PE.modelo.hosp[id], o = d.porId[id];
    const dc = PE.val(id, a, 'diascamadisponibles') || dcMax * 0.05;
    const r = 3.5 + 7 * Math.sqrt(dc / dcMax);
    const sel = id === E.sel;
    const m = L.circleMarker([h.lat, h.lon], o
      ? { radius: r + (sel ? 2 : 0), color: sel ? '#1F2A33' : 'rgba(31,42,51,.75)', weight: sel ? 3 : 1, fillColor: colorEf(o.puntaje), fillOpacity: 0.95 }
      : { radius: r, color: '#8A949B', weight: 1.5, fill: false, dashArray: '2 2' });
    const lugar = o ? t('ficha.lugar', { r: o.rango, n: o.nEval }) : '';
    m.bindPopup(`<b>${esc(h.nombre)}</b><br>${esc(t('nivel.' + PE.CLAVE_NIVEL[h.complejidad || 0]))}, ${esc(regionDe(id))}<br>` +
      (o ? `${esc(t('mapa.popEf', { v: fmtEf(o.puntaje) }))} (${esc(lugar)})` : esc(t('mapa.popSin'))) +
      `<br><button type="button" class="lnk" data-ficha="${esc(id)}" style="margin-top:6px">${esc(t('mapa.verFicha'))}</button>`);
    m.addTo(capaHosp);
  });
  // el encuadre deja fuera Rapa Nui (sigue en el mapa, pero alejaría todo el país)
  const continentales = ids.filter(id => PE.modelo.hosp[id].lon > -76);
  const encuadre = E.region + '|' + continentales.length + '|' + mapaDiv.clientHeight;
  if (encuadre !== ultimoEncuadre && continentales.length) {
    ultimoEncuadre = encuadre;
    const b = L.latLngBounds(continentales.map(id => [PE.modelo.hosp[id].lat, PE.modelo.hosp[id].lon]));
    mapa.fitBounds(b.pad(0.04), { animate: false, maxZoom: 11 });
  }
}

/* ================================================================== RESUMEN */
vistas.resumen = function () {
  const v = $('#v-resumen');
  const a = E.anio;
  const d = PE.dea(a);
  let html = intro('resumen', PE.resumenModelo());
  if (!d.ids.length) { v.innerHTML = html + sinDatos(a); return; }
  const ids = d.ids.filter(PE.visible);
  const registro = PE.conRegistro(a).filter(PE.visible);
  const punt = ids.map(id => d.porId[id].puntaje);
  const enF = ids.filter(id => d.porId[id].frontera).length;
  // brecha total del año
  let kpiB = { v: '–', l: t('kpi.brechaSin') };
  if (ids.length) {
    if (E.orient === 'in') {
      const mon = E.ent.filter(x => D.MONETARIAS.includes(x));
      if (mon.length) {
        let sobra = 0, total = 0;
        ids.forEach(id => { const b = PE.brecha(d.porId[id]); mon.forEach(x => { sobra += b.porEntrada[x].dif; total += b.porEntrada[x].actual; }); });
        const kp = kpiDinero(sobra);
        kpiB = { v: kp, l: t('kpi.brechaIn', { p: pct(sobra / total, 0) }) };
      } else {
        const x = E.ent[0];
        let sobra = 0, total = 0;
        ids.forEach(id => { const b = PE.brecha(d.porId[id]); sobra += b.porEntrada[x].dif; total += b.porEntrada[x].actual; });
        kpiB = { v: pct(sobra / total, 0), l: t('kpi.brechaInVar', { x: t('varc.' + x) }) };
      }
    } else {
      const x = E.sal[0];
      let falta = 0, total = 0;
      ids.forEach(id => { const b = PE.brecha(d.porId[id]); falta += b.porProducto[x].dif; total += b.porProducto[x].actual; });
      kpiB = { v: '+' + pct(falta / total, 0), l: t('kpi.brechaOut', { x: t('varc.' + x) }) };
    }
  }
  const a0 = PE.anioAnterior(a);
  let kpiM = { v: '–', l: t('kpi.malmSin') };
  if (a0 != null) {
    const mm = PE.malmquist(a0, a);
    const xs = ids.map(id => mm.porId[id]).filter(Boolean).map(o => o.malmquist);
    const g = PE.geo(xs);
    if (g != null) kpiM = { v: PE.pctCambio(g, 1), l: t('kpi.malm', { a0, a1: a, n: xs.length }) };
  }
  html += `<div class="kpis" id="kpis">
    <div class="kpi"><span class="v">${nf(ids.length)}</span><span class="l">${t('kpi.evaluados', { k: ids.length, n: registro.length, a })}</span></div>
    <div class="kpi"><span class="v">${ids.length ? fmtEf(PE.mediana(punt)) : '–'}</span><span class="l">${t('kpi.mediana')}</span></div>
    <div class="kpi"><span class="v">${nf(enF)}</span><span class="l">${t('kpi.frontera', { p: ids.length ? pct(enF / ids.length, 0) : '–' })}</span></div>
    <div class="kpi"><span class="v">${kpiB.v}</span><span class="l">${kpiB.l}</span></div>
    <div class="kpi"><span class="v">${kpiM.v}</span><span class="l">${kpiM.l}</span></div>
  </div>`;
  html += avisosGrupos(d);
  const leyMapa = `<div class="leyenda" style="padding:10px 18px 14px;margin:0;align-items:center"><span class="escala">${t('mapa.ley100')}<span class="barra" style="background:linear-gradient(90deg,${PE.RAMPA.join(',')})"></span>${t('mapa.ley50')}</span><span><i style="background:#fff;border:1.5px dashed #8A949B"></i>${t('mapa.leySin')}</span><span>${t('mapa.leyTam')}</span></div>`;
  html += `<div class="rejilla">${htmlAnalisis('resumen')}
    ${panel('c5 r2 con-mapa', t('res.mapa'), t('res.mapaSub'), `<div id="lugarMapa" class="lugar-mapa"></div>${leyMapa}`)}
    ${panel('c7', t('res.dist'), t('res.distSub'), `<div class="panel-b"><div class="graf" id="gDist"></div>${leyendaNiveles(claveSeries())}</div>`)}
    ${panel('c7', E.orient === 'in' ? t('res.exceso') : t('res.falta'), E.orient === 'in' ? t('res.excesoSub') : t('res.faltaSub'), `<div class="panel-b"><div class="graf" id="gExceso"></div>${leyendaNiveles(claveSeries())}</div>`)}
    ${panel('c12', t('res.evol'), t('res.evolSub'), `<div class="panel-b"><div class="graf" id="gEvol"></div>${leyendaNiveles(claveSeries())}<p class="nota">${t('res.evolNota')}</p></div>`)}
  </div>`;
  v.innerHTML = html;
  // distribución
  const grupos = claveSeries().map(c => {
    const lista = ids.filter(id => (c === 'todos' ? true : d.porId[id].grupo === c));
    return {
      id: c, nombre: nombreGrupo(c), color: colorGrupo(c),
      sub: lista.length ? t('res.distN', { n: lista.length, m: fmtEf(PE.mediana(lista.map(id => d.porId[id].puntaje))) }) : t('res.distVacio'),
      puntos: lista.map(id => ({ id, v: d.porId[id].puntaje, html: `<b>${esc(PE.nombre(id))}</b><div class="fila"><span>${t('col.dea')}</span><span>${fmtEf(d.porId[id].puntaje)}</span></div><div style="margin-top:4px;color:#BFE6E1">${t('res.clicFicha')}</div>` }))
    };
  });
  const minV = Math.min(0.4, ...ids.map(id => d.porId[id].puntaje));
  G.franjas($('#gDist'), {
    grupos, xMin: Math.floor(minV * 10) / 10, xMax: 1, tope: 1, fmt: v => fmtEf(v), sel: E.sel, alClic: id => PE.verFicha(id), titulo: t('res.dist'),
    textoTope: n => t('res.enFrontera', { n }),
    htmlTope: lista => {
      const nombres = lista.map(p => esc(PE.nombre(p.id))).sort((p, q) => p.localeCompare(q, E.lang));
      const max = 14;
      return `<b>${t('res.enFrontera', { n: lista.length })}</b><div style="margin-top:4px">${nombres.slice(0, max).join('<br>')}${nombres.length > max ? '<br>' + t('res.yMas', { n: nombres.length - max }) : ''}</div>`;
    }
  });
  // evolución de la mediana: solo años en que el grupo tiene frontera confiable y
  // al menos la mitad de sus hospitales con registro entra al modelo
  const series = claveSeries().map(c => ({
    id: c, nombre: nombreGrupo(c), color: colorGrupo(c),
    puntos: PE.modelo.anios.map(an => ({ x: an, y: medianaGrupoAnio(an, c, true) }))
  }));
  G.lineas($('#gEvol'), { series, xs: PE.modelo.anios, fmtY: v => fmtEf(v), yMax: 1, etiquetasFinales: true, sombras: [{ x: a, etq: t('res.anioElegido') }], textoSinDato: t('gen.sinDato'), titulo: t('res.evol') });
  // exceso por variable
  const vars = E.orient === 'in' ? E.ent : E.sal;
  const filas = vars.map(x => ({
    etq: t('varc.' + x),
    barras: claveSeries().map(c => {
      let dif = 0, tot = 0;
      ids.filter(id => c === 'todos' || d.porId[id].grupo === c).forEach(id => {
        const b = PE.brecha(d.porId[id]);
        const q = E.orient === 'in' ? b.porEntrada[x] : b.porProducto[x];
        dif += q.dif; tot += q.actual;
      });
      const val = tot > 0 ? dif / tot : NaN;
      return { v: val, color: colorGrupo(c), html: `<b>${t('varc.' + x)}</b><div class="fila"><span>${nombreGrupo(c)}</span><span>${pct(val, 1)}</span></div>` };
    })
  }));
  G.barras($('#gExceso'), { filas, fmt: v => pct(v, 1), anchoEtiqueta: 170, titulo: t('res.exceso') });
  // el mapa va al final: su alto depende de los gráficos de la columna derecha
  asegurarMapa($('#lugarMapa'));
  pintarMapa(d, a);
};
// mediana de eficiencia de un grupo en un año, o null si ese año el grupo no da
// para una frontera confiable (pocos hospitales o menos de la mitad con datos)
function medianaGrupoAnio(an, c, conFiltro) {
  const dd = PE.dea(an);
  const g = dd.grupos.find(q => q.clave === c);
  if (!g || g.excluido || g.pocos || g.aviso) return null;
  const registros = PE.conRegistro(an).filter(id => c === 'todos' || nivelDe(id) === c).length;
  if (!g.nEval || g.nEval < 0.5 * registros) return null;
  const xs = dd.ids.filter(id => (!conFiltro || PE.visible(id)) && (c === 'todos' || dd.porId[id].grupo === c)).map(id => dd.porId[id].puntaje);
  return xs.length >= 3 ? PE.mediana(xs) : null;
}
function kpiDinero(milesPesos) {
  const a = Math.abs(milesPesos);
  if (a >= 1e6) return `${t('kpi.signo')}${nf(milesPesos / 1e6, a >= 1e8 ? 0 : 1)}<small>${t('kpi.mm')}</small>`;
  return `${t('kpi.signo')}${nf(milesPesos / 1e3, 0)}<small>${t('kpi.m')}</small>`;
}

/* ================================================================== EFICIENCIA */
function filasEficiencia(a, d, s) {
  return PE.conRegistro(a).filter(PE.visible).map(id => {
    const o = d.porId[id];
    const b = o ? PE.brecha(o) : null;
    let brechaV = null;
    if (b) brechaV = E.orient === 'in' ? (b.hayDinero ? b.dinero : null) : (b.porProducto[E.sal[0]].actual > 0 ? b.porProducto[E.sal[0]].dif / b.porProducto[E.sal[0]].actual : null);
    return { id, nombre: PE.nombre(id), nivel: nivelDe(id), o, sfa: s.porId[id] ? s.porId[id].te : null, brecha: brechaV };
  });
}
vistas.eficiencia = function () {
  const v = $('#v-eficiencia');
  const a = E.anio, d = PE.dea(a);
  let html = intro('eficiencia', PE.resumenModelo());
  if (!d.ids.length) { v.innerHTML = html + sinDatos(a); return; }
  const s = PE.sfa(a);
  html += avisosGrupos(d);
  const salidas = E.sal.length > 1 ? `<label class="sr" for="selSfa">${t('efi.sfaSalida')}</label><select id="selSfa" style="width:auto;max-width:220px;height:36px">${E.sal.map(x => `<option value="${x}"${x === s.salida ? ' selected' : ''}>${esc(t('varc.' + x))}</option>`).join('')}</select>` : '';
  html += `<div class="rejilla">${htmlAnalisis('eficiencia')}
    ${panel('c7', t('efi.tabla'), t('efi.tablaSub'), `<div class="herr"><button type="button" class="btn" id="descEf"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>${t('gen.descargar')}</button></div><div id="tablaEf"></div>`)}
    <section class="panel c5" id="ficha" aria-live="polite"></section>
    ${panel('c6', t('efi.comp'), '', `<div class="panel-b"><div class="graf" id="gDeaSfa"></div>${leyendaNiveles(claveSeries())}</div>`, salidas, 'pDeaSfa')}
    ${panel('c6', t('efi.sfa'), t('efi.sfaSub', { x: t('varc.' + s.salida) }), `<div class="panel-b" id="sfaTabla"></div>`)}
  </div>`;
  v.innerHTML = html;
  const filas = filasEficiencia(a, d, s);
  const lugarTabla = $('#tablaEf');
  const def = {
    clave: 'eficiencia', ordenPred: { col: 'dea', dir: 'asc' }, sel: E.sel, alClic: id => { E.sel = id; marcarFila(lugarTabla, id); fichaHospital(); refrescarAnalisis('eficiencia'); mostrarFicha(); },
    filas,
    cols: [
      { id: 'nombre', etq: t('col.hospital'), valor: f => f.nombre, html: f => `<span class="nom">${esc(f.nombre)}<small>${esc(regionDe(f.id))}</small></span>` },
      { id: 'nivel', etq: t('col.nivel'), valor: f => -f.nivel, html: f => tagNivel(f.nivel) },
      { id: 'dea', etq: t('col.deaC'), num: true, valor: f => (f.o ? f.o.puntaje : null), html: f => (f.o ? `<span class="barra-ef" aria-hidden="true"><i style="width:${(f.o.puntaje * 100).toFixed(1)}%"></i></span>${pct(f.o.puntaje, 1)}` : `<span style="color:var(--muted)">${t('efi.sinEval')}</span>`) },
      { id: 'lugar', etq: t('col.lugar'), num: true, valor: f => (f.o ? f.o.rango : null), html: f => (f.o ? `${f.o.rango}/${f.o.nEval}` : '') },
      { id: 'sfa', etq: t('col.sfa'), num: true, valor: f => f.sfa, html: f => (f.sfa != null ? pct(f.sfa, 1) : '') },
      { id: 'brecha', etq: E.orient === 'in' ? t('col.brechaIn') : t('col.brechaOut', { x: t('varc.' + E.sal[0]) }), num: true, valor: f => f.brecha,
        html: f => (f.brecha == null ? '' : E.orient === 'in' ? PE.dinero(f.brecha, true) : '+' + pct(f.brecha, 1)) }
    ]
  };
  tabla(lugarTabla, def);
  $('#descEf').addEventListener('click', () => exportarEficiencia(a, d, s));
  fichaHospital();
  const selSfa = $('#selSfa');
  if (selSfa) selSfa.addEventListener('change', e => { E.sfaSalida = e.target.value; vistas.eficiencia(); });
  dibujarSfa(a, d, s);
};
// con las columnas apiladas (pantallas angostas) la ficha queda bajo la tabla: se lleva a la vista
function mostrarFicha() {
  const f = $('#ficha');
  if (!f || window.innerWidth >= 1240) return;
  const quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  f.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
}
function normal(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

function fichaHospital() {
  const cont = $('#ficha');
  if (!cont) return;
  const a = E.anio, d = PE.dea(a), id = E.sel;
  if (!id || !PE.modelo.hosp[id]) { cont.innerHTML = vacio(t('ficha.elige'), ''); return; }
  const h = PE.modelo.hosp[id], o = d.porId[id];
  const s = PE.sfa(a);
  const cab = `<div class="ficha-h"><h3>${esc(h.nombre)}</h3><p>${esc(t('nivel.' + PE.CLAVE_NIVEL[h.complejidad || 0]))}${ubicacion(id) ? ', ' + esc(ubicacion(id)) : ''}</p>`;
  if (!o) {
    cont.innerHTML = cab + '</div>' + `<div class="ficha-sec">${razonesSinEvaluar(id, a, d)}</div>` + seccionSerie() ;
    serieHospital(id);
    return;
  }
  const sf = s.porId[id];
  const b = PE.brecha(o);
  const filasMeta = E.ent.map(x => {
    const q = b.porEntrada[x];
    const cambio = q.actual > 0 ? q.meta / q.actual - 1 : 0;
    return `<tr><td>${t('varc.' + x)}</td><td class="n">${PE.valorVar(x, q.actual, true)}</td><td class="n">${PE.valorVar(x, q.meta, true)}</td><td class="n ${cambio < -0.0005 ? 'baja' : ''}">${Math.abs(cambio) < 0.0005 ? t('ficha.igual') : PE.pctCambio(1 + cambio, 1)}</td></tr>`;
  }).concat(E.sal.map(x => {
    const q = b.porProducto[x];
    const cambio = q.actual > 0 ? q.meta / q.actual - 1 : 0;
    return `<tr><td>${t('varc.' + x)}</td><td class="n">${PE.valorVar(x, q.actual, true)}</td><td class="n">${PE.valorVar(x, q.meta, true)}</td><td class="n ${cambio > 0.0005 ? 'sube' : ''}">${Math.abs(cambio) < 0.0005 ? t('ficha.igual') : PE.pctCambio(1 + cambio, 1)}</td></tr>`;
  })).join('');
  const pares = o.pares.slice(0, 6).map(p => `<div class="par"><button type="button" data-par="${esc(p.id)}">${esc(PE.nombre(p.id))}</button><span class="bar" aria-hidden="true"><i style="width:${(p.peso * 100).toFixed(1)}%"></i></span><span class="n">${pct(p.peso, 0)}</span></div>`).join('');
  cont.innerHTML = cab + `<div class="ficha-cifras">
      <div><b>${pct(o.puntaje, 1)}</b><span>${t('ficha.dea')}</span></div>
      <div><b>${sf ? pct(sf.te, 1) : '–'}</b><span>${t('ficha.sfa', { x: t('varc.' + s.salida) })}</span></div>
      <div><b>${o.rango}/${o.nEval}</b><span>${t('ficha.lugarG', { g: nombreGrupo(o.grupo) })}</span></div>
    </div></div>
    <div class="ficha-sec"><h4>${o.frontera ? t('ficha.metasF') : t('ficha.metas')}<small>${E.orient === 'in' ? t('ficha.metasSubIn') : t('ficha.metasSubOut')}</small></h4>
      <div class="tabla-scroll"><table class="metas"><thead><tr><th>${t('ficha.var')}</th><th class="n">${t('ficha.actual')}</th><th class="n">${t('ficha.meta')}</th><th class="n">${t('ficha.cambio')}</th></tr></thead><tbody>${filasMeta}</tbody></table></div>
      <p class="nota">${t('ficha.unidades')}</p></div>
    <div class="ficha-sec"><h4>${t('ficha.pares')}<small>${o.pares.length ? t('ficha.paresSub') : t('ficha.sinPares')}</small></h4>${pares}
      ${o.pares.length ? `<p style="margin:10px 0 0"><button type="button" class="btn" id="btnCmpPares">${t('ficha.compararPares')}</button></p>` : ''}</div>
    ${seccionSerie()}`;
  $$('[data-par]', cont).forEach(bt => bt.addEventListener('click', () => {
    E.sel = bt.dataset.par;
    const lt = $('#tablaEf');
    if (lt) marcarFila(lt, E.sel);
    fichaHospital();
    refrescarAnalisis('eficiencia');
    const fila = lt && $(`tr[data-id="${E.sel}"]`, lt);
    if (fila) fila.scrollIntoView({ block: 'nearest' });
  }));
  const bc = $('#btnCmpPares');
  if (bc) bc.addEventListener('click', () => { PE.compararCon([id].concat(o.pares.slice(0, 3).map(p => p.id))); PE.irA('comparar'); });
  serieHospital(id);
  dibujarSfa(a, d, s, true);
}
function seccionSerie() { return `<div class="ficha-sec"><h4>${t('ficha.serie')}<small>${t('ficha.serieSub')}</small></h4><div class="graf" id="gSerieH"></div></div>`; }
function serieHospital(id) {
  const lugar = $('#gSerieH');
  if (!lugar) return;
  const n = nivelDe(id);
  const propio = [], med = [];
  PE.modelo.anios.forEach(an => {
    const dd = PE.dea(an);
    const o = dd.porId[id];
    propio.push({ x: an, y: o ? o.puntaje : null });
    const g = o ? o.grupo : (E.frontera === 'unica' ? 'todos' : n);
    med.push({ x: an, y: medianaGrupoAnio(an, g, false) });
  });
  G.lineas(lugar, {
    series: [
      { id: 'med', nombre: t('ficha.medianaGrupo'), color: '#8A949B', puntos: med, punteada: true, sinPuntos: true, fija: true },
      { id, nombre: t('ficha.esteHospital'), color: '#00756F', puntos: propio, grueso: 2.5 }
    ],
    xs: PE.modelo.anios, fmtY: v => fmtEf(v), yMax: 1, alto: 200, textoSinDato: t('gen.sinDato'), titulo: t('ficha.serie')
  });
}
function razonesSinEvaluar(id, a, d) {
  const n = nivelDe(id);
  const g = d.grupos.find(q => q.clave === (E.frontera === 'unica' ? 'todos' : n));
  if (!PE.enAnalisis(id)) return `<p>${t('ficha.fueraNivel')}</p>`;
  if (g && g.excluido) return `<p>${t('ficha.sinNivel')}</p>`;
  const faltan = E.ent.concat(E.sal).map(x => {
    const bruto = PE.modelo.bruto[id][a] ? PE.modelo.bruto[id][a][x] : null;
    if (bruto == null || !(bruto > 0)) return { x, r: t('razon.sinDato') };
    if (E.quiebres && PE.modelo.quiebre[x].has(a)) return { x, r: t('razon.quiebre') };
    if (E.atipicos && PE.modelo.atipico.has(id + '|' + a + '|' + x)) return { x, r: t('razon.atipico') };
    return null;
  }).filter(Boolean);
  if (!faltan.length && g && g.pocos) return `<p>${t('ficha.grupoPocos', { n: g.n })}</p>`;
  return `<p>${t('ficha.noEntra', { a })}</p><ul>${faltan.map(f => `<li><b>${t('varc.' + f.x)}</b>: ${f.r}</li>`).join('')}</ul>`;
}
function dibujarSfa(a, d, s, soloPuntos) {
  const lugar = $('#gDeaSfa');
  if (!lugar) return;
  const ids = d.ids.filter(PE.visible).filter(id => s.porId[id]);
  const rho = spearman(ids.map(id => d.porId[id].puntaje), ids.map(id => s.porId[id].te));
  const sub = $('#pDeaSfa h3 small') || (() => { const sm = document.createElement('small'); $('#pDeaSfa h3').appendChild(sm); return sm; })();
  sub.textContent = ids.length ? t('efi.compSub', { r: rho == null ? '–' : nf(rho, 2), n: ids.length }) : t('efi.compVacio');
  G.dispersion(lugar, {
    puntos: ids.map(id => ({ id, x: d.porId[id].puntaje, y: s.porId[id].te, color: colorGrupo(E.frontera === 'unica' ? 'todos' : d.porId[id].grupo), r: 5,
      nombre: PE.nombre(id), html: `<b>${esc(PE.nombre(id))}</b><div class="fila"><span>DEA</span><span>${pct(d.porId[id].puntaje, 1)}</span></div><div class="fila"><span>SFA</span><span>${pct(s.porId[id].te, 1)}</span></div>` })),
    xMin: 0, xMax: 1, yMin: 0, yMax: 1, diagonal: true, fmtX: v => fmtEf(v), fmtY: v => fmtEf(v), xEtq: t('efi.ejeDea'), yEtq: t('efi.ejeSfa'),
    sel: E.sel, alClic: id => { E.sel = id; const lt = $('#tablaEf'); if (lt) marcarFila(lt, id); fichaHospital(); refrescarAnalisis('eficiencia'); }, alto: 330, titulo: t('efi.comp')
  });
  if (soloPuntos) return;
  // tabla de estimaciones por grupo
  const gr = s.grupos.filter(g => !g.excluido);
  const cont = $('#sfaTabla');
  if (!gr.length) { cont.innerHTML = vacio(t('efi.sfaVacio'), ''); return; }
  const filas = [];
  const celda = (g, f) => (g.r && !g.r.sinIneficiencia ? f(g.r) : '–');
  // un error estándar nulo o no finito sale de una hessiana singular (estimación en el borde)
  const coefTxt = c => {
    const seOk = isFinite(c.se) && c.se > 1e-9;
    const sig = seOk && c.p < 0.05;
    return `${sig ? '<b>' : ''}${nf(c.coef, 3)}${sig ? '</b>' : ''}<br><small style="color:var(--muted)">(${seOk ? nf(c.se, 3) : '–'})</small>`;
  };
  filas.push([t('sfa.constante')].concat(gr.map(g => celda(g, r => coefTxt(r.coef[0])))));
  E.ent.forEach((x, j) => filas.push([t('sfa.elast', { x: t('varc.' + x) })].concat(gr.map(g => celda(g, r => coefTxt(r.coef[j + 1]))))));
  filas.push([t('sfa.escala')].concat(gr.map(g => celda(g, r => nf(r.beta.slice(1).reduce((p, q) => p + q, 0), 2)))));
  filas.push([t('sfa.gamma')].concat(gr.map(g => celda(g, r => pct(r.gamma, 0)))));
  filas.push([t('sfa.teMedia')].concat(gr.map(g => (g.r ? pct(PE.mediana(g.r.te), 1) : '–'))));
  filas.push([t('sfa.asim')].concat(gr.map(g => (g.r ? nf(g.r.asimetria, 2) : '–'))));
  filas.push(['n'].concat(gr.map(g => nf(g.n))));
  const notas = gr.map(g => {
    if (g.pocos) return t('sfa.pocos', { g: nombreGrupo(g.clave), n: g.n });
    if (g.fallo) return t('sfa.fallo', { g: nombreGrupo(g.clave) });
    if (g.r && g.r.sinIneficiencia) return t('sfa.sinIneficiencia', { g: nombreGrupo(g.clave) });
    if (g.r && (g.r.gamma > 0.99 || g.r.coef.some(c => !(isFinite(c.se) && c.se > 1e-9)))) return t('sfa.borde', { g: nombreGrupo(g.clave) });
    return null;
  }).filter(Boolean);
  cont.innerHTML = `<div class="tabla-scroll"><table class="metas"><thead><tr><th></th>${gr.map(g => `<th class="n">${nombreGrupo(g.clave)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr><td>${f[0]}</td>${f.slice(1).map(c => `<td class="n">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="nota">${t('sfa.nota')}</p>${notas.length ? `<p class="nota">${notas.join('<br>')}</p>` : ''}`;
}
function exportarEficiencia(a, d, s) {
  const cab = ['hospital_id', 'nombre', 'region', 'complejidad', 'año', 'eficiencia_dea', 'lugar_en_grupo', 'hospitales_en_grupo', 'eficiencia_sfa', 'pares_referencia']
    .concat(E.ent.flatMap(x => [x + '_actual', x + '_meta'])).concat(E.sal.flatMap(x => [x + '_actual', x + '_meta']));
  const filas = d.ids.map(id => {
    const o = d.porId[id], h = PE.modelo.hosp[id];
    return [id, h.nombre, regionDe(id), h.complejidad || '', a, +o.puntaje.toFixed(6), o.rango, o.nEval, s.porId[id] ? +s.porId[id].te.toFixed(6) : '',
      o.pares.map(p => p.id + ':' + p.peso.toFixed(3)).join(' ')]
      .concat(E.ent.flatMap((x, i) => [+o.x[i].toFixed(2), +o.metaX[i].toFixed(2)]))
      .concat(E.sal.flatMap((x, r) => [+o.y[r].toFixed(2), +o.metaY[r].toFixed(2)]));
  });
  PE.descargar(`panel-eficiencia-dea-${a}.csv`, D.aCSV(cab, filas));
}

/* ================================================================== PRODUCTIVIDAD */
vistas.productividad = function () {
  const v = $('#v-productividad');
  const a1 = E.anio;
  const disp = PE.aniosConDatos().filter(x => x < a1);
  let html = intro('productividad', PE.resumenModelo());
  if (!PE.dea(a1).ids.length) { v.innerHTML = html + sinDatos(a1); return; }
  if (!disp.length) { v.innerHTML = html + `<div class="panel">${vacio(t('prod.sinBase'), t('prod.sinBaseTexto'))}</div>`; return; }
  const a0 = E.base != null && disp.includes(E.base) ? E.base : disp[disp.length - 1];
  const m = PE.malmquist(a0, a1);
  const selBase = `<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700"><label for="selBase">${t('prod.desde')}</label><select id="selBase" style="width:auto;height:36px">${disp.slice().reverse().map(x => `<option value="${x}"${x === a0 ? ' selected' : ''}>${x}</option>`).join('')}</select><span>${t('prod.hasta', { a: a1 })}</span></span>`;
  const grupos = m.grupos.filter(g => !g.excluido);
  const resumen = `<table class="metas"><thead><tr><th>${t('prod.grupo')}</th><th class="n">n</th><th class="n">${t('prod.m')}</th><th class="n">${t('prod.effch')}</th><th class="n">${t('prod.techch')}</th></tr></thead><tbody>${grupos.map(g => `<tr><td>${tagNivelClave(g.clave)}</td><td class="n">${g.nOk || 0}</td><td class="n">${g.m ? PE.pctCambio(g.m) : '–'}</td><td class="n">${g.effch ? PE.pctCambio(g.effch) : '–'}</td><td class="n">${g.techch ? PE.pctCambio(g.techch) : '–'}</td></tr>`).join('')}</tbody></table>
    <p class="nota">${t('prod.notaResumen')}</p>${grupos.filter(g => g.pocos).map(g => `<p class="nota">${t('aviso.pocos', { g: nombreGrupo(g.clave), n: g.n })}</p>`).join('')}`;
  html += `<div class="rejilla">${htmlAnalisis('productividad')}
    ${panel('c7 r2', t('prod.disp'), t('prod.dispSub'), `<div class="panel-b"><div class="graf" id="gMalm"></div>${leyendaNiveles(claveSeries())}</div>`, selBase)}
    ${panel('c5', t('prod.resumen', { a0, a1 }), t('prod.resumenSub'), `<div class="panel-b">${resumen}</div>`)}
    ${panel('c5', t('prod.cadena'), t('prod.cadenaSub'), `<div class="panel-b"><div class="graf" id="gCadena"></div>${leyendaNiveles(claveSeries())}<p class="nota">${t('prod.cadenaNota')}</p></div>`)}
    ${panel('c12', t('prod.gasto'), t('prod.gastoSub'), `<div class="panel-b"><div class="graf" id="gGasto"></div>${leyendaNiveles([3, 2, 1].filter(n => E.grupos.includes(n)))}<p class="nota">${t('prod.gastoNota')}</p></div>`)}
    ${panel('c12', t('prod.tabla', { a0, a1 }), t('prod.tablaSub'), `<div class="herr"><button type="button" class="btn" id="descMalm"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>${t('gen.descargar')}</button></div><div id="tablaMalm"></div>`)}
  </div>`;
  v.innerHTML = html;
  $('#selBase').addEventListener('change', e => { E.base = +e.target.value; vistas.productividad(); });
  const ids = Object.keys(m.porId).filter(PE.visible);
  const finitos = ids.map(id => m.porId[id]);
  const xs = finitos.map(o => o.effch), ys = finitos.map(o => o.techch);
  // dominio en escala logarítmica a partir de los datos, siempre con el 1 (sin cambio) adentro
  const dominio = vals => {
    const v = vals.filter(x => x > 0 && isFinite(x));
    let lo = Math.min(1, ...v) / 1.05, hi = Math.max(1, ...v) * 1.05;
    lo = Math.max(lo, 0.2); hi = Math.min(hi, 5);
    if (hi / lo < 1.3) { lo = Math.min(lo, 1 / 1.15); hi = Math.max(hi, 1.15); }
    return [lo, hi];
  };
  const [x0, x1] = dominio(xs), [y0, y1] = dominio(ys);
  const acotar = (v, a, b) => Math.min(b, Math.max(a, v));
  G.dispersion($('#gMalm'), {
    puntos: ids.map(id => {
      const o = m.porId[id];
      return { id, x: acotar(o.effch, x0, x1), y: acotar(o.techch, y0, y1), color: colorGrupo(E.frontera === 'unica' ? 'todos' : o.grupo), nombre: PE.nombre(id),
        html: `<b>${esc(PE.nombre(id))}</b><div class="fila"><span>${t('prod.m')}</span><span>${PE.pctCambio(o.malmquist)}</span></div><div class="fila"><span>${t('prod.effch')}</span><span>${PE.pctCambio(o.effch)}</span></div><div class="fila"><span>${t('prod.techch')}</span><span>${PE.pctCambio(o.techch)}</span></div>` };
    }),
    xLog: true, yLog: true, xMin: x0, xMax: x1, yMin: y0, yMax: y1, refX: 1, refY: 1, isoProducto: true,
    fmtX: v => PE.pctCambio(v, 0), fmtY: v => PE.pctCambio(v, 0), xEtq: t('prod.ejeX'), yEtq: t('prod.ejeY'),
    textosEsquina: [{ lado: 'ad', texto: t('prod.cuadAmbos') }, { lado: 'bi', texto: t('prod.cuadNinguno') }],
    sel: E.sel, alClic: id => { E.sel = id; vistas.productividad(); }, alto: 470, titulo: t('prod.disp')
  });
  // cadena
  const c = PE.cadena();
  G.lineas($('#gCadena'), {
    series: claveSeries().map(k => ({ id: k, nombre: nombreGrupo(k), color: colorGrupo(k), puntos: (c.series[k] || []).map(p => ({ x: p.x, y: p.y })) })),
    xs: PE.modelo.anios, fmtY: v => nf(v, 2), refY: 1, etiquetasFinales: true, textoSinDato: t('gen.sinDato'), titulo: t('prod.cadena')
  });
  const gs = PE.gastoPorEgreso();
  G.lineas($('#gGasto'), {
    series: [3, 2, 1].filter(n => E.grupos.includes(n)).map(k => ({ id: k, nombre: nombreGrupo(k), color: colorGrupo(k), puntos: gs[k] })),
    xs: PE.modelo.anios, fmtY: (v, largo) => (largo ? PE.dinero(v, false) : nf(v / 1e3, 1)), etiquetasFinales: true, textoSinDato: t('gen.sinDato'), margenIzq: 46, titulo: t('prod.gasto')
  });
  // tabla
  const dea0 = PE.dea(a0), dea1 = PE.dea(a1);
  tabla($('#tablaMalm'), {
    clave: 'malm', ordenPred: { col: 'm', dir: 'asc' }, sel: E.sel, alClic: id => { E.sel = id; vistas.productividad(); },
    filas: ids.map(id => ({ id, nombre: PE.nombre(id), nivel: nivelDe(id), o: m.porId[id], e0: dea0.porId[id] ? dea0.porId[id].puntaje : null, e1: dea1.porId[id] ? dea1.porId[id].puntaje : null })),
    cols: [
      { id: 'nombre', etq: t('col.hospital'), valor: f => f.nombre, html: f => `<span class="nom">${esc(f.nombre)}<small>${esc(regionDe(f.id))}</small></span>` },
      { id: 'nivel', etq: t('col.nivel'), valor: f => -f.nivel, html: f => tagNivel(f.nivel) },
      { id: 'm', etq: t('prod.m'), num: true, valor: f => f.o.malmquist, html: f => PE.pctCambio(f.o.malmquist) },
      { id: 'effch', etq: t('prod.effch'), num: true, valor: f => f.o.effch, html: f => PE.pctCambio(f.o.effch) },
      { id: 'techch', etq: t('prod.techch'), num: true, valor: f => f.o.techch, html: f => PE.pctCambio(f.o.techch) },
      { id: 'e0', etq: t('prod.ef', { a: a0 }), num: true, valor: f => f.e0, html: f => (f.e0 != null ? pct(f.e0, 1) : '') },
      { id: 'e1', etq: t('prod.ef', { a: a1 }), num: true, valor: f => f.e1, html: f => (f.e1 != null ? pct(f.e1, 1) : '') }
    ]
  });
  $('#descMalm').addEventListener('click', () => {
    const cab = ['hospital_id', 'nombre', 'complejidad', 'año_base', 'año_final', 'malmquist', 'cambio_eficiencia', 'cambio_tecnico', 'e11', 'e22', 'e12', 'e21'];
    const filas = Object.keys(m.porId).map(id => { const o = m.porId[id]; return [id, PE.nombre(id), PE.modelo.hosp[id].complejidad || '', a0, a1, o.malmquist, o.effch, o.techch, o.e11, o.e22, o.e12, o.e21].map(x => (typeof x === 'number' && !Number.isInteger(x) ? +x.toFixed(6) : x)); });
    PE.descargar(`panel-eficiencia-malmquist-${a0}-${a1}.csv`, D.aCSV(cab, filas));
  });
};
function tagNivelClave(c) { return c === 'todos' ? `<span class="tag"><i style="background:#394049"></i>${t('grupo.todos')}</span>` : tagNivel(c); }

/* ================================================================== ANÁLISIS DEL HOSPITAL ELEGIDO
   El buscador de la cabecera fija E.sel para todas las pestañas. Cada pestaña abre con un
   panel que explica en palabras simples qué dicen sus cifras sobre ese hospital. */
const nomB = id => `<b>${esc(PE.nombre(id))}</b>`;
const puntos = (a, b) => nf(Math.abs(a - b) * 100, 1);
// minúscula al inicio salvo siglas (GRD, DEA): «días cama», pero «GRD × egresos»
const minus = x => (x.length > 1 && x[1] === x[1].toLowerCase() ? x[0].toLowerCase() + x.slice(1) : x);
const varMin = x => minus(t('varc.' + x));
// ---------- piezas comunes del análisis
const lista = xs => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + t('an.y') + xs[xs.length - 1]);
// en «Cómo se lee», las variables técnicas llevan su significado (GRD × egresos)
const explicarVar = x => (t('an.v.' + x) !== 'an.v.' + x ? t('an.v.' + x) : varMin(x));
const gastoTotal = (id, a) => { const r = PE.val(id, a, 'remuneraciones'), b = PE.val(id, a, 'bienesyservicios'); return r != null && b != null ? r + b : null; };
const costoEgreso = (id, a) => { const g = PE.val(id, a, 'grdxegresos'), x = gastoTotal(id, a); return x != null && g > 0 ? x / g : null; };
const camasDe = (id, a) => { const x = PE.val(id, a, 'diascamadisponibles'); return x > 0 ? x / 365 : null; };
const medianaDe = (ids, f, min) => { const xs = ids.map(f).filter(v => v != null && isFinite(v)); return xs.length >= (min || 3) ? PE.mediana(xs) : null; };
const ANIOS_PANDEMIA = [2020, 2021];
// indicadores de la tabla «este hospital frente al típico de su grupo»
const INDICADORES = [
  { k: 'costo', f: costoEgreso, fmt: x => PE.dinero(x, true) },
  { k: 'gasto', f: gastoTotal, fmt: x => PE.dinero(x, true) },
  { k: 'egresos', f: (id, a) => PE.val(id, a, 'grdxegresos'), fmt: x => nf(x, 0) },
  { k: 'urgencias', f: (id, a) => PE.val(id, a, 'consultasurgencias'), fmt: x => nf(x, 0) },
  { k: 'camas', f: camasDe, fmt: x => nf(x, 0) },
  { k: 'ocupacion', f: (id, a) => PE.val(id, a, 'indiceocupacional'), fmt: x => t('fmt.pct', { v: nf(x, 0) }), puntos: true },
  { k: 'estada', f: (id, a) => PE.val(id, a, 'promediodiasestadia'), fmt: x => nf(x, 1) },
  { k: 'letalidad', f: (id, a) => PE.val(id, a, 'letalidad'), fmt: x => t('fmt.pct', { v: nf(x, 1) }), puntos: true }
];
// diferencia legible: en puntos para porcentajes, en % para el resto
function diferencia(v, m, enPuntos) {
  if (v == null || m == null || !isFinite(v) || !isFinite(m)) return '–';
  if (enPuntos) { const d = v - m; return Math.abs(d) < 0.05 ? t('an.tab.igual') : t('an.tab.pts', { v: (d > 0 ? '+' : '−') + nf(Math.abs(d), 1) }); }
  if (!(m > 0)) return '–';
  return Math.abs(v / m - 1) < 0.005 ? t('an.tab.igual') : PE.pctCambio(v / m, 0);
}
function tablaFrente(id, a, miembros, filas, min) {
  const cuerpo = filas.map(ind => {
    const v = ind.f(id, a); if (v == null || !isFinite(v)) return '';
    const m = medianaDe(miembros, x => ind.f(x, a), min);
    return `<tr><td>${t('an.f.' + ind.k)}</td><td class="n">${ind.fmt(v)}</td><td class="n">${m == null ? '–' : ind.fmt(m)}</td><td class="n">${diferencia(v, m, ind.puntos)}</td></tr>`;
  }).join('');
  if (!cuerpo) return '';
  return `<div class="tabla-scroll"><table class="metas tabla-an"><thead><tr><th>${t('an.tab.indicador')}</th><th class="n">${t('an.tab.este')}</th><th class="n">${t('an.tab.tipico')}</th><th class="n">${t('an.tab.dif')}</th></tr></thead><tbody>${cuerpo}</tbody></table></div>`;
}
// cuántos hospitales usan a este como referencia (su peso en las metas de otros)
function usosComoReferencia(d, id) {
  const quien = [];
  d.ids.forEach(x => { const p = d.porId[x].pares.find(q => q.id === id); if (p) quien.push({ id: x, peso: p.peso }); });
  return quien.sort((p, q) => q.peso - p.peso);
}
// trayectoria del hospital en todos los años con datos (para «qué tan seguro es»)
function trayectoria(id) {
  const ys = PE.aniosConDatos().map(an => ({ an, o: PE.dea(an).porId[id] })).filter(z => z.o);
  return { n: ys.length, fr: ys.filter(z => z.o.frontera).length, min: ys.length ? Math.min(...ys.map(z => z.o.puntaje)) : null, max: ys.length ? Math.max(...ys.map(z => z.o.puntaje)) : null };
}
const cambioTxt = (v, uno) => (v == null || !isFinite(v) ? null : Math.abs(v - 1) < 0.005 ? t('an.c.igual') : t(v > 1 ? 'an.c.subio' : 'an.c.bajo', { v: pct(Math.abs(v - 1), uno ? 1 : 0) }));

// ---------- análisis por pestaña: veredicto, tabla, por qué, qué tan seguro es, qué mirar y cómo se lee
function analisis(tab, id) {
  const a = E.anio, d = PE.dea(a), o = d.porId[id];
  const R = { ver: '', tabla: '', por: [], seg: [], mirar: [], lee: '' };
  const ent = lista(E.ent.map(explicarVar)), sal = lista(E.sal.map(explicarVar));
  const clave = o ? o.grupo : (E.frontera === 'unica' ? 'todos' : nivelDe(id));
  const g = t('an.g.' + clave);
  const miembros = d.ids.filter(x => d.porId[x].grupo === clave);
  const pandemia = an => (ANIOS_PANDEMIA.includes(an) ? t('an.s.pandemia', { a: an }) : null);

  if (tab === 'resumen' || tab === 'eficiencia') {
    R.lee = t('an.lee.eficiencia', { ent, sal, g });
    if (!o) {
      const r = razonesSinEvaluar(id, a, d), enc = `<p>${t('ficha.noEntra', { a })}</p>`;
      R.ver = r.startsWith(enc) ? t('an.faltan', { h: nomB(id), a }) : t('an.noEval', { h: nomB(id), a });
      R.por.push(r.startsWith(enc) ? r.slice(enc.length) : r);
      return R;
    }
    const info = d.grupos.find(q => q.clave === o.grupo) || {};
    const f = E.orient === 'in' ? 1 - o.puntaje : 1 / o.puntaje - 1;
    const usos = usosComoReferencia(d, id);
    const br = PE.brecha(o);
    // 1. veredicto
    if (o.frontera) {
      R.ver = usos.length >= 3 ? t('an.v.referente', { h: nomB(id), a, g, u: usos.length })
        : usos.length === 0 ? t('an.v.soloCero', { h: nomB(id), a }) : t('an.v.soloPocos', { h: nomB(id), a, u: usos.length });
    } else if (f < 0.005) R.ver = t('an.v.casi', { h: nomB(id), a, g, v: pct(o.puntaje, 1) });
    else {
      const arriba = info.mediana != null && o.puntaje >= info.mediana;
      R.ver = t((arriba ? 'an.v.sobre' : 'an.v.bajo') + (E.orient === 'in' ? 'In' : 'Out'), { h: nomB(id), a, g, v: pct(o.puntaje, 1), f: pct(f, 0) });
      if (E.orient === 'in' && br.hayDinero && br.dinero > 0) R.ver += ' ' + t('an.v.dinero', { d: PE.dinero(br.dinero, false).replace(/\.$/, '') });
    }
    // 2. tabla frente al típico del grupo
    R.tabla = tablaFrente(id, a, miembros, INDICADORES) + `<p class="nota">${t('an.tab.nota', { n: miembros.length, g, a })}</p>`;
    // 3. por qué
    const c = costoEgreso(id, a), cm = medianaDe(miembros, x => costoEgreso(x, a));
    if (c != null && cm != null) R.por.push(Math.abs(c / cm - 1) < 0.03 ? t('an.e.costoIgual', { c: PE.dinero(c, true) }) : t(c > cm ? 'an.e.costoMas' : 'an.e.costoMenos', { c: PE.dinero(c, true), p: pct(Math.abs(c / cm - 1), 0), m: PE.dinero(cm, true) }));
    if (!o.frontera && f >= 0.005) {
      const cand = E.orient === 'in'
        ? E.ent.map(x => { const q = br.porEntrada[x]; return { x, v: q.actual > 0 ? 1 - q.meta / q.actual : 0 }; })
        : E.sal.map(x => { const q = br.porProducto[x]; return { x, v: q.actual > 0 ? q.meta / q.actual - 1 : 0 }; });
      const mayor = cand.sort((p, q) => q.v - p.v)[0];
      if (mayor && mayor.v > 0.005) R.por.push(t(E.orient === 'in' ? 'an.e.brechaIn' : 'an.e.brechaOut', { x: varMin(mayor.x), v: pct(mayor.v, 0) }));
    }
    const est = PE.val(id, a, 'promediodiasestadia'), estM = medianaDe(miembros, x => PE.val(x, a, 'promediodiasestadia'));
    if (est != null && estM > 0 && Math.abs(est / estM - 1) >= 0.2) R.por.push(t(est > estM ? 'an.e.estadaLarga' : 'an.e.estadaCorta', { v: nf(est, 1), m: nf(estM, 1) }));
    const oc = PE.val(id, a, 'indiceocupacional'), ocM = medianaDe(miembros, x => PE.val(x, a, 'indiceocupacional'));
    if (oc != null && ocM != null && Math.abs(oc - ocM) >= 8) R.por.push(t(oc < ocM ? 'an.e.ocupBaja' : 'an.e.ocupAlta', { v: t('fmt.pct', { v: nf(oc, 0) }), m: t('fmt.pct', { v: nf(ocM, 0) }) }));
    // 4. qué tan seguro es
    const sf = PE.sfa(a).porId[id];
    if (sf) R.seg.push(t(Math.abs(o.puntaje - sf.te) <= 0.15 ? 'an.s.sfaIgual' : 'an.s.sfaDistinto', { s: pct(sf.te, 0) }));
    const tr = trayectoria(id);
    if (tr.n >= 3) R.seg.push(tr.fr === tr.n ? t('an.s.siempre', { n: tr.n }) : tr.fr === 0 ? t('an.s.nunca', { n: tr.n, min: pct(tr.min, 0), max: pct(tr.max, 0) }) : t('an.s.historia', { n: tr.n, k: tr.fr, min: pct(tr.min, 0), max: pct(tr.max, 0) }));
    if (info.aviso) R.seg.push(t('an.s.pocos', { g }));
    if (pandemia(a)) R.seg.push(pandemia(a));
    // 5. qué mirar
    if (o.frontera && usos.length) R.mirar.push(t('an.m.modelo', { p: lista(usos.slice(0, 3).map(q => nomB(q.id))) }));
    else if (o.pares.length) {
      const p1 = o.pares[0].id, c1 = costoEgreso(p1, a);
      R.mirar.push(t(c1 != null ? 'an.m.pares' : 'an.m.paresSin', { p: lista(o.pares.slice(0, 2).map(q => nomB(q.id))), p1: nomB(p1), c1: c1 != null ? PE.dinero(c1, true) : '' }));
    }
    return R;
  }

  if (tab === 'productividad') {
    R.lee = t('an.lee.productividad', { ent, sal });
    const disp = PE.aniosConDatos().filter(x => x < a);
    if (!disp.length) { R.ver = t('prod.sinBaseTexto'); return R; }
    const a0 = E.base != null && disp.includes(E.base) ? E.base : disp[disp.length - 1];
    const m = PE.malmquist(a0, a), q = m.porId[id];
    if (!q) { R.ver = t('an.p.no', { h: nomB(id), a0, a1: a }); return R; }
    R.ver = Math.abs(q.malmquist - 1) < 0.005 ? t('an.p.verIgual', { h: nomB(id), a0, a1: a })
      : t(q.malmquist > 1 ? 'an.p.verMas' : 'an.p.verMenos', { h: nomB(id), a0, a1: a, x: pct(Math.abs(q.malmquist - 1), 1) });
    // tabla: cómo cambiaron sus recursos y su producción, frente al cambio típico de su grupo
    const ids = Object.keys(m.porId).filter(x => m.porId[x].grupo === q.grupo);
    const cambios = [
      { k: 'gasto', f: x => gastoTotal(x, a0) > 0 && gastoTotal(x, a) != null ? gastoTotal(x, a) / gastoTotal(x, a0) : null },
      { k: 'egresos', f: x => PE.val(x, a0, 'grdxegresos') > 0 && PE.val(x, a, 'grdxegresos') != null ? PE.val(x, a, 'grdxegresos') / PE.val(x, a0, 'grdxegresos') : null },
      { k: 'urgencias', f: x => PE.val(x, a0, 'consultasurgencias') > 0 && PE.val(x, a, 'consultasurgencias') != null ? PE.val(x, a, 'consultasurgencias') / PE.val(x, a0, 'consultasurgencias') : null },
      { k: 'camas', f: x => camasDe(x, a0) > 0 && camasDe(x, a) != null ? camasDe(x, a) / camasDe(x, a0) : null }
    ];
    const filas = cambios.map(cb => { const v = cb.f(id); if (v == null) return ''; const mm = medianaDe(ids, cb.f); if (Math.abs(v - 1) < 1e-9 && mm != null && Math.abs(mm - 1) < 1e-9) return ''; return `<tr><td>${t('an.f.' + cb.k)}</td><td class="n">${PE.pctCambio(v, 0)}</td><td class="n">${mm == null ? '–' : PE.pctCambio(mm, 0)}</td></tr>`; }).join('');
    if (filas) R.tabla = `<div class="tabla-scroll"><table class="metas tabla-an"><thead><tr><th>${t('an.tab.cambio', { a0, a1: a })}</th><th class="n">${t('an.tab.este')}</th><th class="n">${t('an.tab.tipico')}</th></tr></thead><tbody>${filas}</tbody></table></div><p class="nota">${t('an.tab.notaProd', { n: ids.length, g: t('an.g.' + q.grupo) })}</p>`;
    // por qué: cómo se movieron sus recursos y cada cosa que produce (en el modelo elegido)
    const cg = cambios[0].f(id);
    const movs = E.sal.map(x => { const v0 = PE.val(id, a0, x), v1 = PE.val(id, a, x); return v0 > 0 && v1 != null ? { x, r: v1 / v0 } : null; }).filter(Boolean);
    const nombreP = x => (t('an.pv.' + x) !== 'an.pv.' + x ? t('an.pv.' + x) : varMin(x));
    const grupoMov = (lst, k) => (lst.length ? t(k, { l: lista(lst.map(z => `${nombreP(z.x)} (${PE.pctCambio(z.r, 0)})`)) }) : null);
    const clausulas = [grupoMov(movs.filter(z => z.r > 1.005), 'an.p.suben'), grupoMov(movs.filter(z => z.r < 0.995), 'an.p.bajan'), grupoMov(movs.filter(z => z.r >= 0.995 && z.r <= 1.005), 'an.p.igualan')].filter(Boolean);
    if (cg != null && clausulas.length) R.por.push(t('an.p.porque', { cg: cambioTxt(cg), movs: lista(clausulas) }));
    R.por.push(t('an.p.partes', { e: t(q.effch >= 1 ? 'an.p.acerco' : 'an.p.alejo', { v: pct(Math.abs(q.effch - 1), 1) }), tc: t(q.techch >= 1 ? 'an.p.avanzo' : 'an.p.retrocedio', { v: pct(Math.abs(q.techch - 1), 1) }) }));
    R.por.push(t(Math.abs(Math.log(q.effch)) >= Math.abs(Math.log(q.techch)) ? 'an.p.pesaE' : 'an.p.pesaT'));
    const gr = m.grupos.find(x => x.clave === q.grupo);
    if (gr && gr.m) R.por.push(t('an.p.grupo', { g: t('an.g.' + q.grupo), c: cambioTxt(gr.m, true), pos: t(q.malmquist > gr.m * 1.0005 ? 'an.p.mejor' : q.malmquist < gr.m / 1.0005 ? 'an.p.peor' : 'an.p.igual') }));
    [a0, a].map(pandemia).filter(Boolean).slice(0, 1).forEach(x => R.seg.push(x));
    const mejor = ids.filter(x => x !== id).sort((x, y) => m.porId[y].malmquist - m.porId[x].malmquist)[0];
    if (mejor) R.mirar.push(t('an.p.mejorGrupo', { h: nomB(mejor), c: cambioTxt(m.porId[mejor].malmquist, true) }));
    return R;
  }

  if (tab === 'determinantes') {
    R.lee = t('an.lee.determinantes');
    const r = PE.regresion(a);
    const i = r.ids ? r.ids.indexOf(id) : -1;
    if (!r.coef || i < 0) { R.ver = t('an.d.no', { h: nomB(id), a }); return R; }
    const esperado = r.X[i].reduce((sum, x, j) => sum + x * r.coef[j].coef, 0), real = r.y[i];
    R.ver = Math.abs(real - esperado) < 0.01 ? t('an.d.verIgual', { h: nomB(id), e: pct(esperado, 0), o: pct(real, 0) })
      : t(real > esperado ? 'an.d.verMas' : 'an.d.verMenos', { h: nomB(id), e: pct(esperado, 0), o: pct(real, 0), v: puntos(real, esperado) });
    const aportes = r.cols.map((c, j) => ({ c, j, k: r.coef[j + 1], v: r.X[i][j + 1] * r.coef[j + 1].coef })).filter(z => z.k.p < 0.05 && Math.abs(z.v) >= 0.005).sort((p, q) => Math.abs(q.v) - Math.abs(p.v)).slice(0, 2);
    aportes.forEach(z => {
      const dir = t(z.v > 0 ? 'an.d.sube' : 'an.d.baja'), p = nf(Math.abs(z.v) * 100, 1);
      if (z.c.tipo === 'cont') R.por.push(t('an.d.factor', { x: minus(etqCol(z.c.id)).replace(/\s*\(.*\)/, ''), v: fmtCol(z.c.id, r.crudos[i][z.j]), m: fmtCol(z.c.id, r.medias[z.j]), dir, p }));
      else if (z.c.id === 'rm') R.por.push(t('an.d.factorRm', { dir, p }));
      else R.por.push(t('an.d.factorNivel', { x: minus(etqCol(z.c.id)), dir, p }));
    });
    if (!aportes.length) R.por.push(t('an.d.sinFactor'));
    R.seg.push(t(r.r2 < 0.2 ? 'an.d.r2Bajo' : 'an.d.r2', { r: pct(r.r2, 0) }));
    R.seg.push(t('an.d.cautela'));
    return R;
  }

  if (tab === 'grupos') {
    const gg = PE.agrupar(a);
    R.lee = t('an.lee.grupos', { vars: lista((gg.vars || []).map(varMin)) });
    const i = gg.ids && gg.etiq ? gg.ids.indexOf(id) : -1;
    if (i < 0) { R.ver = t('an.gr.no', { h: nomB(id), a }); return R; }
    const c = gg.etiq[i], mi = gg.ids.filter((x, j) => gg.etiq[j] === c);
    const niveles = [3, 2, 1, 0].map(n => ({ n, c: mi.filter(x => nivelDe(x) === n).length })).sort((p, q) => q.c - p.c);
    R.ver = t('an.gr.ver', { h: nomB(id), c: c + 1, n: mi.length, nv: t('an.g.' + niveles[0].n) });
    const propio = nivelDe(id);
    if (propio && niveles[0].n !== propio && niveles[0].c > mi.length / 2) R.por.push(t('an.gr.distinto', { nivel: t('an.g.' + propio), nv: t('an.g.' + niveles[0].n) }));
    const Z = gg.pca && gg.pca.Z;
    if (Z) {
      const dist = gg.ids.map((x, j) => ({ x, d: j === i ? Infinity : Math.hypot(...Z[i].map((v, k) => v - Z[j][k])) })).sort((p, q) => p.d - q.d).slice(0, 3);
      R.por.push(t('an.gr.vecinos', { p: lista(dist.map(z => nomB(z.x))) }));
    }
    const difs = gg.vars.map(x => { const med = PE.mediana(mi.map(y => PE.val(y, a, x)).filter(v => v != null)), v = PE.val(id, a, x); return { x, med, v, r: med > 0 && v > 0 ? v / med : null }; })
      .filter(z => z.r != null && Math.abs(Math.log(z.r)) > 0.05).sort((p, q) => Math.abs(Math.log(q.r)) - Math.abs(Math.log(p.r))).slice(0, 2);
    R.por.push(difs.length ? t('an.gr.difs', { l: lista(difs.map(z => t('an.gr.dif', { x: varMin(z.x), v: PE.valorVar(z.x, z.v, true), m: PE.valorVar(z.x, z.med, true) }))) }) : t('an.gr.tipico'));
    const efs = mi.map(x => (d.porId[x] ? d.porId[x].puntaje : null)).filter(v => v != null);
    if (o && efs.length > 2) { const mm = PE.mediana(efs); R.por.push(t('an.gr.ef', { v: pct(o.puntaje, 1), m: pct(mm, 1), pos: t(o.puntaje > mm + 0.0005 ? 'an.pos.arriba' : o.puntaje < mm - 0.0005 ? 'an.pos.abajo' : 'an.pos.nivel') })); }
    if (gg.silueta != null) R.seg.push(t(gg.silueta < 0.25 ? 'an.gr.silDebil' : gg.silueta < 0.5 ? 'an.gr.silMedia' : 'an.gr.silClara', { s: nf(gg.silueta, 2) }));
    return R;
  }

  if (tab === 'comparar') {
    R.lee = t('an.lee.comparar');
    if (!E.comparar.includes(id)) { R.ver = t('an.cmp.fuera', { h: nomB(id) }); return R; }
    const otros = E.comparar.filter(x => x !== id);
    if (!otros.length) { R.ver = t('an.cmp.solo', { h: nomB(id) }); return R; }
    const conEf = E.comparar.map(x => ({ x, v: d.porId[x] ? d.porId[x].puntaje : null })).filter(z => z.v != null).sort((p, q) => q.v - p.v);
    const r = conEf.findIndex(z => z.x === id);
    if (r === 0) R.ver = t('an.cmp.primero', { h: nomB(id), n: conEf.length, a, v: pct(conEf[0].v, 1) });
    else if (r > 0) R.ver = t('an.cmp.lugar', { h: nomB(id), n: conEf.length, r: r + 1, a, v: pct(conEf[r].v, 1) }) + ' ' + t('an.cmp.mejor', { h: nomB(conEf[0].x), v: pct(conEf[0].v, 1) });
    else R.ver = t('an.noEval', { h: nomB(id), a });
    R.tabla = tablaFrente(id, a, otros, INDICADORES, 1).replace(t('an.tab.tipico'), t('an.tab.tipicoOtros')) + `<p class="nota">${t('an.tab.notaCmp', { n: otros.length })}</p>`;
    const costos = E.comparar.map(x => ({ x, c: costoEgreso(x, a) })).filter(z => z.c != null).sort((p, q) => p.c - q.c);
    if (costos.length >= 2 && costos.find(z => z.x === id)) R.por.push(t('an.cmp.costo', { c: PE.dinero(costos.find(z => z.x === id).c, true), h1: nomB(costos[0].x), c1: PE.dinero(costos[0].c, true), h2: nomB(costos[costos.length - 1].x), c2: PE.dinero(costos[costos.length - 1].c, true).replace(/\.$/, '') }));
    if (pandemia(a)) R.seg.push(pandemia(a));
    return R;
  }
  return R;
}
// cada pestaña abre diciendo qué pregunta responde y cómo se usa; el detalle técnico del modelo queda plegado
function intro(tab, frase) {
  return `<div class="guia-tab"><p class="pregunta"><b>${t('guia.preg.' + tab)}</b> ${t('guia.como.' + tab)}</p><details class="como-calc"><summary>${t('guia.calc')}</summary><p class="frase-modelo">${frase}</p></details></div>`;
}
function htmlAnalisis(tab) {
  const id = E.sel;
  if (!id || !PE.modelo.hosp[id]) return `<section class="guia-pasos"><h3>${t('guia.titulo')}</h3><ol><li>${t('guia.p1')}</li><li>${t('guia.p2')}</li><li>${t('guia.p3')}</li></ol><button type="button" class="btn btn-pri" data-sel="buscar">${t('guia.boton')}</button></section>`;
  const h = PE.modelo.hosp[id];
  const R = analisis(tab, id);
  const parrafos = xs => xs.map(x => (x.startsWith('<p>') || x.startsWith('<ul>') ? x : `<p>${x}</p>`)).join('');
  const cuerpo = `<p class="veredicto">${R.ver}</p>${R.tabla || ''}${parrafos(R.por)}`
    + (R.seg.length ? `<h4>${t('an.sec.seguro')}</h4>${parrafos(R.seg)}` : '')
    + (R.mirar.length ? `<h4>${t('an.sec.mirar')}</h4>${parrafos(R.mirar)}` : '')
    + (R.lee ? `<details class="como-lee"><summary>${t('an.sec.lee')}</summary><p>${R.lee}</p></details>` : '');
  const sub = `${esc(t('nivel.' + PE.CLAVE_NIVEL[h.complejidad || 0]))}${ubicacion(id) ? ', ' + esc(ubicacion(id)) : ''}`;
  const acciones = (tab === 'comparar' && !E.comparar.includes(id) ? `<button type="button" class="btn" data-sel="agregar">${t('an.cmp.agregar')}</button>` : '')
    + `<button type="button" class="lnk" data-sel="quitar">${t('an.quitar')}</button>`;
  return panel('c12 analisis', t('an.titulo', { h: esc(h.nombre) }), sub, `<div class="panel-b texto-an">${cuerpo}</div>`, acciones);
}
// en Eficiencia la selección cambia sin redibujar la vista entera: se reemplaza solo este panel
function refrescarAnalisis(tab) {
  const viejo = $(`#v-${tab} .panel.analisis, #v-${tab} .guia-pasos`);
  if (!viejo) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = htmlAnalisis(tab);
  const nuevo = tmp.firstElementChild;
  viejo.replaceWith(nuevo);
  if (PE.marcarTerminos) PE.marcarTerminos(nuevo);
}
document.addEventListener('click', e => {
  const q = e.target.closest && e.target.closest('[data-sel]');
  if (!q) return;
  if (q.dataset.sel === 'buscar') { const b = $('#buscarHosp'); b.focus(); b.scrollIntoView({ block: 'nearest' }); return; }
  if (q.dataset.sel === 'quitar') E.sel = null;
  else if (!agregarComparar(E.sel)) return;
  PE.dibujar();
});

/* ================================================================== COMPARAR */
E.cmpColor = E.cmpColor || {};
function compararCon(lista) {
  E.comparar = [];
  E.cmpColor = {};
  lista.forEach(agregarComparar);
}
function agregarComparar(id) {
  if (E.comparar.includes(id)) return true;
  if (E.comparar.length >= 5) { PE.aviso(t('cmp.max')); return false; }
  const usados = new Set(Object.values(E.cmpColor));
  let c = 0; while (usados.has(c)) c++;
  E.cmpColor[id] = c;
  E.comparar.push(id);
  return true;
}
function quitarComparar(id) { E.comparar = E.comparar.filter(x => x !== id); delete E.cmpColor[id]; }
PE.compararCon = compararCon;
vistas.comparar = function () {
  const v = $('#v-comparar');
  const a = E.anio;
  if (!E.comparar.length && E.sel) {
    const o = PE.dea(a).porId[E.sel];
    compararCon([E.sel].concat(o ? o.pares.slice(0, 2).map(p => p.id) : []));
  }
  const chips = E.comparar.map(id => `<span class="chip" style="--c:${PE.COLOR_GRUPO[E.cmpColor[id]]}"><span class="dot" style="opacity:1"></span>${esc(PE.nombre(id))}<button type="button" class="x" data-quitar="${esc(id)}" aria-label="${esc(t('cmp.quitar', { h: PE.nombre(id) }))}">×</button></span>`).join('');
  const vars = E.ent.concat(E.sal).concat(['indiceocupacional', 'promediodiasestadia', 'letalidad']).filter((x, i, arr) => arr.indexOf(x) === i);
  v.innerHTML = `${intro('comparar', PE.resumenModelo())}<div class="rejilla">${htmlAnalisis('comparar')}
    ${panel('c12', t('cmp.titulo'), t('cmp.sub'), `<div class="panel-b"><div class="selec">${chips || `<p class="nota" style="margin:0">${t('cmp.vacioTexto')}</p>`}${E.comparar.length ? `<button type="button" class="lnk" id="cmpLimpiar">${t('cmp.limpiar')}</button>` : ''}</div></div>`)}
    ${E.comparar.length ? panel('c12', t('cmp.ef'), t('cmp.efSub'), `<div class="panel-b"><div class="graf" id="gCmpEf"></div><div class="leyenda">${E.comparar.map(id => `<span><i style="background:${PE.COLOR_GRUPO[E.cmpColor[id]]}"></i>${esc(PE.nombre(id))}</span>`).join('')}</div></div>`) : ''}
    ${E.comparar.length ? panel('c12', t('cmp.vars'), t('cmp.varsSub'), `<div class="panel-b"><div class="multiples">${vars.map(x => `<div class="multiple"><h4>${t('varc.' + x)} <small>${t(D.MONETARIAS.includes(x) ? 'uni.mm' : 'uni.' + x)}</small></h4><div class="graf" data-var="${x}"></div></div>`).join('')}</div></div>`) : ''}
    ${E.comparar.length ? panel('c12', t('cmp.tabla', { a }), '', `<div class="tabla-env" style="margin-top:12px"><table class="tabla simple"><thead><tr><th>${t('ficha.var')}</th>${E.comparar.map(id => `<th class="n">${esc(PE.nombre(id))}</th>`).join('')}</tr></thead><tbody>
        <tr><td>${t('col.nivel')}</td>${E.comparar.map(id => `<td class="n">${tagNivel(nivelDe(id))}</td>`).join('')}</tr>
        <tr><td>${t('col.dea')}</td>${E.comparar.map(id => { const o = PE.dea(a).porId[id]; return `<td class="n">${o ? pct(o.puntaje, 1) : '–'}</td>`; }).join('')}</tr>
        ${vars.map(x => `<tr><td>${t('varc.' + x)}</td>${E.comparar.map(id => `<td class="n">${PE.valorVar(x, PE.val(id, a, x), true)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`) : ''}
  </div>`;
  $$('[data-quitar]', v).forEach(b => b.addEventListener('click', () => { quitarComparar(b.dataset.quitar); vistas.comparar(); }));
  const limpiar = $('#cmpLimpiar');
  if (limpiar) limpiar.addEventListener('click', () => { E.comparar = []; E.cmpColor = {}; vistas.comparar(); });
  if (!E.comparar.length) return;
  const ser = id => ({ id, nombre: PE.nombre(id), color: PE.COLOR_GRUPO[E.cmpColor[id]] });
  G.lineas($('#gCmpEf'), {
    series: E.comparar.map(id => Object.assign(ser(id), { puntos: PE.modelo.anios.map(an => { const o = PE.dea(an).porId[id]; return { x: an, y: o ? o.puntaje : null }; }) })),
    xs: PE.modelo.anios, fmtY: v => fmtEf(v), yMax: 1, textoSinDato: t('gen.sinDato'), titulo: t('cmp.ef')
  });
  $$('.multiple .graf', v).forEach(g => {
    const x = g.dataset.var;
    const sombras = PE.modelo.anios.filter(an => PE.modelo.quiebre[x].has(an)).map(an => ({ x: an, etq: t('cmp.quiebre') }));
    G.lineas(g, {
      series: E.comparar.map(id => Object.assign(ser(id), { puntos: PE.modelo.anios.map(an => ({ x: an, y: PE.val(id, an, x), hueco: PE.modelo.atipico.has(id + '|' + an + '|' + x) })) })),
      xs: PE.modelo.anios, fmtY: (val, largo) => (largo ? PE.valorVar(x, val, true) : D.MONETARIAS.includes(x) ? nf(val / 1e6, val >= 1e7 ? 0 : 1) : compacto(val)), alto: 170, sombras, margenIzq: 44, textoSinDato: t('gen.sinDato'), titulo: t('varc.' + x)
    });
  });
};
function compacto(v) {
  const a = Math.abs(v);
  if (a >= 1e9) return nf(v / 1e9, 1) + t('fmt.sufG');
  if (a >= 1e6) return nf(v / 1e6, 1) + t('fmt.sufM');
  if (a >= 1e4) return nf(v / 1e3, 0) + t('fmt.sufK');
  if (a >= 100) return nf(v, 0);
  return nf(v, a < 10 ? 1 : 0);
}
function buscador(inp, lista, alElegir, op) {
  if (!inp) return;
  let activo = -1, opciones = [];
  const cerrar = () => { lista.hidden = true; inp.setAttribute('aria-expanded', 'false'); activo = -1; };
  const pintar = () => {
    lista.innerHTML = opciones.map((id, i) => `<button type="button" role="option" id="opc-${esc(id)}" data-id="${esc(id)}" class="${i === activo ? 'activo' : ''}" aria-selected="${i === activo}">${esc(PE.nombre(id))}<small>${esc(t('nivel.' + PE.CLAVE_NIVEL[nivelDe(id)]))}, ${esc(ubicacion(id))}</small></button>`).join('') || `<div style="padding:10px 12px;color:var(--muted);font-size:14px">${t('cmp.nada')}</div>`;
    lista.hidden = false;
    inp.setAttribute('aria-expanded', 'true');
    if (activo >= 0) inp.setAttribute('aria-activedescendant', 'opc-' + opciones[activo]); else inp.removeAttribute('aria-activedescendant');
    $$('button', lista).forEach(b => b.addEventListener('mousedown', e => { e.preventDefault(); cerrar(); inp.value = ''; alElegir(b.dataset.id); }));
  };
  inp.addEventListener('input', () => {
    const q = normal(inp.value.trim());
    if (!q) { cerrar(); return; }
    opciones = PE.modelo.ids.filter(id => (op && op.todos ? true : !E.comparar.includes(id)) && normal(PE.nombre(id) + ' ' + (PE.modelo.hosp[id].alias || []).join(' ') + ' ' + ubicacion(id)).includes(q)).slice(0, 8);
    activo = opciones.length ? 0 : -1;
    pintar();
  });
  inp.addEventListener('keydown', e => {
    if (lista.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); activo = Math.min(opciones.length - 1, activo + 1); pintar(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); activo = Math.max(0, activo - 1); pintar(); }
    else if (e.key === 'Enter' && activo >= 0) { e.preventDefault(); const id = opciones[activo]; cerrar(); inp.value = ''; alElegir(id); }
    else if (e.key === 'Escape') cerrar();
  });
  inp.addEventListener('blur', () => setTimeout(cerrar, 120));
}

/* ================================================================== DETERMINANTES */
vistas.determinantes = function () {
  const v = $('#v-determinantes');
  const a = E.anio;
  let html = intro('determinantes', PE.resumenModelo());
  if (!PE.dea(a).ids.length) { v.innerHTML = html + sinDatos(a); return; }
  const r = PE.regresion(a);
  const opciones = PE.REGRESORES.map(x => `<button type="button" class="chip" data-reg="${x}" aria-pressed="${E.detVars.includes(x)}" style="--c:#00756F"><span class="dot"></span>${t('reg.' + x)}</button>`).join('');
  const controles = `<div class="panel-b" style="display:grid;gap:12px">
      <div><span class="lbl" style="display:block;font-size:13px;font-weight:700;color:var(--ink-2);margin-bottom:6px">${t('det.dep')}</span><div class="seg" id="segDep" style="max-width:420px"><button type="button" data-v="dea" aria-pressed="${E.detDep === 'dea'}">${t('det.depDea')}</button><button type="button" data-v="sfa" aria-pressed="${E.detDep === 'sfa'}">${t('det.depSfa', { x: t('varc.' + PE.salidaSFA()) })}</button></div></div>
      <div><span class="lbl" style="display:block;font-size:13px;font-weight:700;color:var(--ink-2);margin-bottom:6px">${t('det.vars')}</span><div class="chips" id="chipsReg">${opciones}</div>${E.frontera !== 'unica' && E.detVars.includes('nivel') ? `<p class="nota">${t('det.nivelNota')}</p>` : ''}</div>
    </div>`;
  html += `<div class="rejilla">${htmlAnalisis('determinantes')}${panel('c12', t('det.titulo'), t('det.sub'), controles)}`;
  let problema = null;
  if (r.sinVars) problema = t('det.sinVars');
  else if (r.pocos) problema = t('det.pocos', { n: r.n });
  else if (r.constantes) problema = t('det.constantes', { x: r.constantes.map(c => etqCol(c)).join(', ') });
  else if (r.singular || !r.coef) problema = t('det.singular');
  if (problema) {
    html += panel('c12', t('det.res'), '', vacio(t('det.noSe'), problema)) + '</div>';
    v.innerHTML = html;
    cablearDet();
    return;
  }
  const cols = r.cols;
  if (!E.detFoco || !cols.find(c => c.id === E.detFoco)) E.detFoco = cols[0].id;
  const tablaCoef = `<div class="tabla-scroll"><table class="metas"><thead><tr><th>${t('det.var')}</th><th class="n">${t('det.coef')}</th><th class="n">${t('det.ee')}</th><th class="n">p</th><th class="n">${t('det.ic')}</th></tr></thead><tbody>
      ${r.coef.map((c, j) => `<tr><td>${j === 0 ? t('det.intercepto') : etqCol(cols[j - 1].id)}</td><td class="n">${c.p < 0.05 ? '<b>' : ''}${nf(c.coef, 3)}${c.p < 0.05 ? '</b>' : ''}</td><td class="n">${nf(c.se, 3)}</td><td class="n">${c.p < 0.001 ? '&lt;&nbsp;' + nf(0.001, 3) : nf(c.p, 3)}</td><td class="n">${nf(c.li, 3)} ${t('det.a')} ${nf(c.ls, 3)}</td></tr>`).join('')}
    </tbody></table></div><p class="nota">${t('det.ajuste', { n: r.n, r2: nf(r.r2, 2), r2a: nf(r.r2aj, 2) })}</p><p class="nota">${t('det.notaEE')}</p>`;
  const lecturas = cols.map((c, j) => ({ c, k: r.coef[j + 1] })).filter(o => o.k.p < 0.05).map(o => {
    const clave = o.c.tipo === 'cont' ? 'det.lecturaCont' : o.c.id === 'rm' ? 'det.lecturaRm' : 'det.lecturaNivel';
    const x = etqCol(o.c.id).toLowerCase();
    return `<li>${t(clave, { x, v: nf(Math.abs(o.k.coef) * 100, 1), dir: t(o.k.coef > 0 ? 'det.mas' : 'det.menos') })}</li>`;
  }).join('');
  html += `${panel('c7', t('det.forest'), t('det.forestSub'), `<div class="panel-b"><div class="graf" id="gForest"></div><div class="leyenda"><span><i style="background:#394049"></i>${t('det.sig')}</span><span><i style="background:#fff;border:2px solid #394049"></i>${t('det.noSig')}</span></div></div>`)}
    ${panel('c5', t('det.res'), t('det.resSub', { dep: E.detDep === 'dea' ? t('det.depDea') : t('det.depSfa', { x: t('varc.' + PE.salidaSFA()) }) }), `<div class="panel-b">${tablaCoef}</div>`)}
    ${panel('c7', t('det.disp', { x: etqCol(E.detFoco) }), t('det.dispSub'), `<div class="panel-b"><div class="graf" id="gDetDisp"></div>${leyendaNiveles([3, 2, 1, 0].filter(n => E.grupos.includes(n)))}</div>`)}
    ${panel('c5', t('det.lectura'), '', `<div class="panel-b">${lecturas ? `<ul style="margin:0;padding-left:20px;display:grid;gap:8px">${lecturas}</ul>` : `<p>${t('det.ninguna')}</p>`}<p class="nota">${t('det.cautela')}</p></div>`)}
  </div>`;
  v.innerHTML = html;
  cablearDet();
  G.bosque($('#gForest'), {
    filas: cols.map((c, j) => {
      const k = r.coef[j + 1];
      return { id: c.id, etq: etqCol(c.id), coef: k.coef, li: k.li, ls: k.ls, sig: k.p < 0.05, html: `<b>${etqCol(c.id)}</b><div class="fila"><span>${t('det.coef')}</span><span>${nf(k.coef, 3)}</span></div><div class="fila"><span>p</span><span>${nf(k.p, 3)}</span></div>` };
    }),
    fmt: x => nf(x, 2), sel: E.detFoco, alClic: id => { E.detFoco = id; vistas.determinantes(); }, titulo: t('det.forest')
  });
  const j = cols.findIndex(c => c.id === E.detFoco);
  const base = E.detDep === 'dea' ? PE.dea(a).porId : PE.sfa(a).porId;
  const pts = r.ids.map((id, i) => ({ id, x: r.crudos[i][j], y: r.y[i], color: PE.COLOR_NIVEL[nivelDe(id)], nombre: PE.nombre(id),
    html: `<b>${esc(PE.nombre(id))}</b><div class="fila"><span>${etqCol(cols[j].id)}</span><span>${fmtCol(cols[j].id, r.crudos[i][j])}</span></div><div class="fila"><span>${t('det.efic')}</span><span>${pct(r.y[i], 1)}</span></div>` }));
  G.dispersion($('#gDetDisp'), {
    puntos: pts, yMin: Math.max(0, Math.floor(Math.min(...r.y) * 10) / 10), yMax: 1, fmtY: x => fmtEf(x), fmtX: x => fmtCol(cols[j].id, x, true), xEtq: etqCol(cols[j].id), yEtq: t('det.efic'),
    sel: E.sel, alClic: id => { E.sel = id; vistas.determinantes(); }, alto: 320, titulo: t('det.disp', { x: etqCol(E.detFoco) })
  });
  void base;
};
function etqCol(id) { return id.startsWith('nivel') ? t('reg.nivel' + id.slice(5)) : t('reg.' + id); }
function fmtCol(id, x, eje) {
  if (id === 'tamano') return eje ? nf(Math.exp(x) / 365, 0) : t('det.camas', { v: nf(Math.exp(x) / 365, 0) });
  if (id.startsWith('nivel') || id === 'rm') return x ? t('gen.si') : t('gen.no');
  if (eje && (id === 'indiceocupacional' || id === 'letalidad')) return t('fmt.pct', { v: nf(x, id === 'letalidad' && Math.abs(x) < 10 ? 1 : 0) });
  return PE.valorVar(id, x, true);
}
function cablearDet() {
  $$('#segDep button').forEach(b => b.addEventListener('click', () => { E.detDep = b.dataset.v; vistas.determinantes(); }));
  $$('#chipsReg .chip').forEach(b => b.addEventListener('click', () => {
    const x = b.dataset.reg;
    E.detVars = E.detVars.includes(x) ? E.detVars.filter(y => y !== x) : PE.REGRESORES.filter(y => y === x || E.detVars.includes(y));
    vistas.determinantes();
    const nb = $(`#chipsReg .chip[data-reg="${x}"]`);
    if (nb) nb.focus();
  }));
}

/* ================================================================== GRUPOS */
vistas.grupos = function () {
  const v = $('#v-grupos');
  const a = E.anio;
  const g = PE.agrupar(a);
  const opciones = D.VARS.map(x => `<button type="button" class="chip" data-gv="${x}" aria-pressed="${E.grVars.includes(x)}" style="--c:#00756F"><span class="dot"></span>${t('varc.' + x)}</button>`).join('');
  const selK = `<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700"><label for="selK">${t('gr.k')}</label><select id="selK" style="width:auto;height:36px"><option value="">${esc(t('gr.kAuto', { k: g.kAuto || '–' }))}</option>${[2, 3, 4, 5].map(k => `<option value="${k}"${E.grK === k ? ' selected' : ''}>${k}</option>`).join('')}</select></span>`;
  let html = `${intro('grupos', t('gr.frase', { a }))}<div class="rejilla">${htmlAnalisis('grupos')}${panel('c12', t('gr.titulo'), t('gr.sub'), `<div class="panel-b"><div class="chips" id="chipsGr">${opciones}</div><p class="nota">${t('gr.nota')}</p></div>`, selK)}`;
  let problema = null;
  if (g.pocasVars) problema = t('gr.pocasVars');
  else if (g.pocos) problema = t('gr.pocos', { n: (g.ids || []).length, a });
  else if (g.constantes) problema = t('gr.constantes', { x: g.constantes.map(x => t('varc.' + x)).join(', ') });
  if (problema) {
    v.innerHTML = html + panel('c12', t('gr.mapa'), '', vacio(t('gr.noSe'), problema)) + '</div>';
    cablearGr();
    return;
  }
  const p = g.pca, k = g.k;
  const d = PE.dea(a);
  html += `${panel('c8', t('gr.mapa'), t('gr.mapaSub', { p1: pct(p.proporcion[0], 0), p2: pct(p.proporcion[1], 0), n: g.ids.length }), `<div class="panel-b"><div class="graf" id="gBiplot"></div><div class="leyenda">${Array.from({ length: k }, (_, i) => `<span><i style="background:${PE.COLOR_GRUPO[i]}"></i>${t('gr.grupo', { i: i + 1 })}</span>`).join('')}</div></div>`)}
    ${panel('c4', t('gr.silueta'), t('gr.siluetaSub'), `<div class="panel-b"><div class="graf" id="gSil"></div><p class="nota">${t('gr.siluetaNota', { s: nf(g.silueta, 2) })}</p></div>`)}
    ${panel('c12', t('gr.perfil'), t('gr.perfilSub'), `<div class="tabla-env" style="max-height:none" id="perfil"></div>`)}
  </div>`;
  v.innerHTML = html;
  cablearGr();
  $('#selK').addEventListener('change', e => { E.grK = e.target.value ? +e.target.value : null; vistas.grupos(); });
  const sc = p.puntajes;
  const maxS = Math.max(...sc.map(f => Math.max(Math.abs(f[0]), Math.abs(f[1]))));
  const maxC = Math.max(...g.vars.map((x, j) => Math.hypot(p.cargas[0][j], p.cargas[1][j])));
  const f = maxS / maxC * 0.85;
  G.dispersion($('#gBiplot'), {
    puntos: g.ids.map((id, i) => ({ id, x: sc[i][0], y: sc[i][1], color: PE.COLOR_GRUPO[g.etiq[i]], r: 4.5, nombre: PE.nombre(id),
      html: `<b>${esc(PE.nombre(id))}</b><div class="fila"><span>${t('gr.grupoC')}</span><span>${g.etiq[i] + 1}</span></div><div class="fila"><span>${t('col.nivel')}</span><span>${t('nivelc.' + PE.CLAVE_NIVEL[nivelDe(id)])}</span></div>${d.porId[id] ? `<div class="fila"><span>DEA</span><span>${pct(d.porId[id].puntaje, 1)}</span></div>` : ''}` })),
    flechas: g.vars.map((x, j) => ({ x: p.cargas[0][j] * f, y: p.cargas[1][j] * f, etq: t('varc.' + x) })), idFlecha: 'gr',
    fmtX: x => nf(x, 1), fmtY: x => nf(x, 1), xEtq: t('gr.cp1', { p: pct(p.proporcion[0], 0) }), yEtq: t('gr.cp2', { p: pct(p.proporcion[1], 0) }),
    refX: 0, refY: 0, sel: E.sel, alClic: id => { E.sel = id; vistas.grupos(); }, alto: 420, titulo: t('gr.mapa')
  });
  G.barras($('#gSil'), {
    filas: g.siluetas.map(s => ({ etq: 'k = ' + s.k, barras: [{ v: Math.max(0, s.s), color: s.k === k ? '#00756F' : '#B7C3C9', html: `<b>k = ${s.k}</b><div class="fila"><span>${t('gr.silueta')}</span><span>${nf(s.s, 3)}</span></div>` }] })),
    fmt: x => nf(x, 2), anchoEtiqueta: 56, max: Math.max(0.3, ...g.siluetas.map(s => s.s)), titulo: t('gr.silueta')
  });
  // perfil de cada grupo
  const cols = g.vars;
  const filas = Array.from({ length: k }, (_, c) => {
    const miembros = g.ids.filter((id, i) => g.etiq[i] === c);
    const comp = [3, 2, 1, 0].map(n => ({ n, c: miembros.filter(id => nivelDe(id) === n).length })).filter(o => o.c);
    const efs = miembros.map(id => (d.porId[id] ? d.porId[id].puntaje : null)).filter(x => x != null);
    return `<tr><td><span class="tag"><i style="background:${PE.COLOR_GRUPO[c]}"></i>${t('gr.grupo', { i: c + 1 })}</span></td><td class="n">${miembros.length}</td>
      <td>${comp.map(o => `${o.c} ${t('nivelc.' + PE.CLAVE_NIVEL[o.n]).toLowerCase()}`).join(', ')}</td><td class="n">${efs.length ? pct(PE.mediana(efs), 0) : '–'}</td>
      ${cols.map(x => `<td class="n">${PE.valorVar(x, PE.mediana(miembros.map(id => PE.val(id, a, x))), true)}</td>`).join('')}
      <td><details><summary class="lnk" style="cursor:pointer">${t('gr.ver')}</summary><div style="max-width:420px;font-size:13px;color:var(--ink-2);padding-top:6px">${miembros.map(id => esc(PE.nombre(id))).join('; ')}</div></details></td></tr>`;
  }).join('');
  $('#perfil').innerHTML = `<table class="tabla simple"><thead><tr><th>${t('gr.grupoC')}</th><th class="n">n</th><th>${t('gr.comp')}</th><th class="n">${t('gr.efMed')}</th>${cols.map(x => `<th class="n">${t('varc.' + x)}</th>`).join('')}<th>${t('gr.hospitales')}</th></tr></thead><tbody>${filas}</tbody></table>`;
};
function cablearGr() {
  $$('#chipsGr .chip').forEach(b => b.addEventListener('click', () => {
    const x = b.dataset.gv;
    E.grVars = E.grVars.includes(x) ? E.grVars.filter(y => y !== x) : D.VARS.filter(y => y === x || E.grVars.includes(y));
    vistas.grupos();
    const nb = $(`#chipsGr .chip[data-gv="${x}"]`);
    if (nb) nb.focus();
  }));
}

// fuentes con su enlace y descargas de la base: lo primero que se ve en Datos
const FUENTES = [
  { k: 'base', url: 'https://github.com/rez-dev/panel-eficiencia-hospitalaria/blob/master/db/hospitals.csv' },
  { k: 'grd', url: 'https://www.datosabiertos.fonasa.cl' },
  { k: 'deis', url: 'https://datos.gob.cl/dataset/3bf4cf7c-f638-4735-9a01-f65faae4beca' },
  { k: 'geo', url: 'https://www.minsal.cl/ide-minsal-geoportal-descarga-de-datos/' },
  { k: 'ss', url: 'https://github.com/Minsal-CL/eis/blob/main/VS_v4.0.0/servicios_salud_v1.0.0.csv' },
  { k: 'ipc', url: 'https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=CL' }
];
function panelFuentes() {
  const ic = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const lista = FUENTES.map(f => `<li><a href="${f.url}" target="_blank" rel="noopener">${t('fue.' + f.k)}</a><span>${t('fue.' + f.k + 'D')}</span></li>`).join('');
  return panel('c12', t('fue.titulo'), t('fue.sub'), `<div class="panel-b fuentes">
      <div class="descargas"><button type="button" class="btn btn-pri" id="btnExportar">${ic}${t('fue.organizada')}</button><button type="button" class="btn" id="btnOriginal">${ic}${t('fue.original')}</button></div>
      <p class="nota">${t('fue.notaDesc')}</p>
      <ul class="lista-fuentes">${lista}</ul></div>`, '', 'fuentes');
}

/* ================================================================== DATOS */
vistas.datos = function () {
  const v = $('#v-datos');
  const mo = PE.modelo;
  const celda = (x, a) => {
    const q = mo.calidad[x][a];
    const roto = mo.quiebre[x].has(a);
    if (q.mediana == null) return `<td class="c" style="background:#F4F6F7;color:#77838C" title="${esc(t('dat.celdaSin', { n: q.nulos, f: q.filas }))}">–</td>`;
    const r = q.mediana;
    const l = Math.max(-1, Math.min(1, Math.log(r) / Math.log(3)));
    // divergente (skill dataviz): rojo arriba de lo habitual, azul abajo y gris neutro en ×1
    const fondo = l >= 0 ? mezclar('#EFEFEF', '#B83A3A', l) : mezclar('#EFEFEF', '#2370CD', -l);
    const claro = contraste(fondo, '#FFFFFF') >= 4.5;
    const txt = r >= 100 ? '×' + nf(r, 0) : r >= 10 ? '×' + nf(r, 0) : '×' + nf(r, r < 0.95 || r > 1.05 ? 1 : 1);
    return `<td class="c${roto ? ' quiebre' : ''}" style="background:${fondo};color:${claro ? '#fff' : '#1F2A33'}" title="${esc(t('dat.celda', { r: nf(r, 2), n: q.comparables, nul: q.nulos, f: q.filas }))}${roto ? ' ' + esc(t('dat.esQuiebre')) : ''}">${txt}</td>`;
  };
  const calor = `<div class="tabla-env" style="max-height:none;border-top:0"><table class="mapa-calor" style="border-collapse:separate;border-spacing:0;min-width:760px"><thead><tr><th class="var">${t('ficha.var')}</th>${mo.anios.map(a => `<th>${a}</th>`).join('')}</tr></thead><tbody>
    ${D.VARS.map(x => `<tr><th class="var" style="font-weight:700;padding-right:12px">${t('varc.' + x)}</th>${mo.anios.map(a => celda(x, a)).join('')}</tr>`).join('')}
    </tbody></table></div>`;
  // cifras de los problemas conocidos, calculadas sobre la base cargada
  const conDc = mo.ids.filter(id => mo.anios.filter(a => mo.val[id][a] && mo.val[id][a].diascamadisponibles != null).length >= 2);
  const constantes = conDc.filter(id => { const xs = mo.anios.map(a => mo.val[id][a] && mo.val[id][a].diascamadisponibles).filter(x => x != null); return xs.every(x => x === xs[0]); });
  const grdMalo = [2021, 2022, 2023].filter(a => mo.anios.includes(a)).map(a => {
    const ids = mo.ids.filter(id => [1, 2].includes(PE.modelo.hosp[id].complejidad) && mo.bruto[id][a]);
    const malos = ids.filter(id => !(mo.bruto[id][a].grdxegresos > 0));
    return t('dat.grdAnio', { a, m: malos.length, n: ids.length });
  }).join('; ');
  const quiebres = D.VARS.filter(x => mo.quiebre[x].size).map(x => `${t('varc.' + x)} (${Array.from(mo.quiebre[x]).sort().map(a => `${a}: ×${nf(mo.calidad[x][a].mediana, mo.calidad[x][a].mediana >= 10 ? 0 : 1)}`).join(', ')})`).join('; ');
  const porVar = {};
  mo.atipico.forEach(k => { const x = k.split('|')[2]; porVar[x] = (porVar[x] || 0) + 1; });
  const atip = Object.keys(porVar).sort((p, q) => porVar[q] - porVar[p]).map(x => `${t('varc.' + x)} ${porVar[x]}`).join(', ');
  const sinNivel = mo.ids.filter(id => !mo.hosp[id].complejidad);
  const quir = mo.ids.length ? mo.anios.map(a => { const ids = mo.ids.filter(id => mo.bruto[id][a]); return ids.length ? ids.filter(id => !(mo.bruto[id][a].quirofanos > 0)).length / ids.length : 0; }) : [];
  const problemas = [
    t('dat.p.dias', { m: constantes.length, n: conDc.length }),
    t('dat.p.quiebres', { q: quiebres || t('gen.ninguno') }),
    t('dat.p.grd', { d: grdMalo }),
    t('dat.p.quir', { p: pct(PE.mediana(quir), 0) }),
    t('dat.p.atipicos', { n: mo.atipico.size, d: atip }),
    t('dat.p.nivel', { n: sinNivel.length, h: sinNivel.map(id => esc(mo.hosp[id].nombre)).join(', ') }),
    t('dat.p.nombres')
  ];
  const dic = D.VARS.map(x => `<tr><td><b>${t('varc.' + x)}</b><br><code>${x}</code></td><td>${t('dic.' + x)}</td><td>${t('uni.' + x)}</td><td>${t(PE.ENTRADAS.includes(x) ? 'dic.rolEnt' : PE.PRODUCTOS.includes(x) ? 'dic.rolSal' : 'dic.rolInd')}</td></tr>`).join('');
  const ipcFilas = mo.anios.map(a => {
    const falta = mo.ipcFalta.includes(a) || PE.ipcExtra()[a] != null;
    const base = window.DATA_IPC.indice[a];
    const tasa = window.DATA_IPC.tasas[a];
    return `<tr><td>${a}</td><td class="n">${nf(mo.ipc[a], 1)}</td><td class="n">${base != null ? (tasa != null ? t('fmt.pct', { v: nf(tasa, 1) }) : '–') : `<label class="sr" for="ipc${a}">${t('dat.ipcTasa', { a })}</label><input type="number" step="0.1" id="ipc${a}" data-ipc="${a}" value="${PE.ipcExtra()[a] != null ? PE.ipcExtra()[a] : ''}" style="width:96px;height:32px" placeholder="%">`}</td><td>${falta ? (PE.ipcExtra()[a] != null ? t('dat.ipcEscrito') : t('dat.ipcFalta')) : t('dat.ipcBM')}</td></tr>`;
  }).join('');
  v.innerHTML = `<div class="rejilla">
    ${panelFuentes()}
    ${panel('c12', t('dat.calidad'), t('dat.calidadSub'), `<div class="panel-b">${calor}<div class="leyenda" style="margin-top:12px"><span><i style="background:#2370CD"></i>${t('dat.leyMenos')}</span><span><i style="background:#EFEFEF;border:1px solid #DCE3E7"></i>${t('dat.leyIgual')}</span><span><i style="background:#B83A3A"></i>${t('dat.leyMas')}</span><span><i style="background:#fff;outline:2px solid #1F2A33;outline-offset:-2px;border-radius:3px"></i>${t('dat.leyQuiebre')}</span></div><p class="nota">${t('dat.calidadNota')}</p></div>`)}
    ${panel('c6', t('dat.problemas'), t('dat.problemasSub'), `<div class="panel-b"><ul style="margin:0;padding-left:20px;display:grid;gap:10px;font-size:14px">${problemas.map(p => `<li>${p}</li>`).join('')}</ul></div>`)}
    ${panel('c6', t('dat.cargar'), t('dat.cargarSub'), `<div class="panel-b"><p style="margin:0 0 10px;font-size:14px">${t('dat.cargarTexto')}</p><div class="archivo"><label class="btn solid" for="archivoCSV" style="cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V9m0 0-4 4m4-4 4 4M5 5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>${t('dat.elegir')}</label><input type="file" id="archivoCSV" accept=".csv,text/csv" class="sr"></div><div id="resCSV" aria-live="polite" style="margin-top:10px;font-size:14px"></div>
      <h4 style="margin:18px 0 6px;font-size:14px">${t('dat.ipc')}</h4><table class="metas"><thead><tr><th>${t('dat.anio')}</th><th class="n">${t('dat.indice')}</th><th class="n">${t('dat.var')}</th><th>${t('dat.origen')}</th></tr></thead><tbody>${ipcFilas}</tbody></table></div>`)}
    ${panel('c12', t('dat.dic'), t('dat.dicSub'), `<div class="tabla-env" style="max-height:none"><table class="dic"><thead><tr><th>${t('ficha.var')}</th><th>${t('dat.desc')}</th><th>${t('dat.unidad')}</th><th>${t('dat.rol')}</th></tr></thead><tbody>${dic}</tbody></table></div>`)}
  </div>`;
  $('#archivoCSV').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const lector = new FileReader();
    lector.onload = () => {
      const r = PE.cargarCSV(String(lector.result));
      if (!r) return;
      PE.irA('datos');
      $('#resCSV').innerHTML = t('csv.ok', { a: r.agregadas, r: r.reemplazadas, y: r.anios.join(', '), h: r.nuevos }) + (r.malas.length ? '<br>' + t('csv.malas', { l: r.malas.slice(0, 12).join(', ') + (r.malas.length > 12 ? '…' : '') }) : '') +
        (PE.modelo.ipcFalta.length ? '<br>' + t('csv.ipc', { a: PE.modelo.ipcFalta.join(', ') }) : '');
      PE.aviso(t('csv.aviso', { n: r.agregadas + r.reemplazadas }));
    };
    lector.readAsText(f, 'utf-8');
  });
  $('#btnExportar').addEventListener('click', () => PE.exportarDatos());
  $('#btnOriginal').addEventListener('click', () => PE.exportarOriginal());
  $$('[data-ipc]', v).forEach(inp => inp.addEventListener('change', () => { PE.fijarIPC(+inp.dataset.ipc, inp.value); PE.irA('datos'); }));
};

/* ------------------------------------------------------------------ glosario con tooltips
   Los términos técnicos (DEA, SFA, Malmquist, frontera, VRS, CRS, GRD, silueta, elasticidad) quedan
   subrayados con puntos en cifras, títulos, encabezados y barra lateral; al pasar el mouse o con el
   teclado aparece su definición corta (heurística de Nielsen: reconocer antes que recordar). */
const TERMINOS = ['dea', 'sfa', 'malm', 'front', 'vrs', 'crs', 'grd', 'silu', 'elas'];
function marcarTerminos(raiz) {
  if (!raiz) return;
  const lista = TERMINOS.map(k => ({ k, re: new RegExp('(^|[^\\wÁÉÍÓÚáéíóúñÑ])(' + t('gl.re.' + k) + ')(?![\\wÁÉÍÓÚáéíóúñÑ])', 'i') }));
  raiz.querySelectorAll('.kpi, .kpis > *, th, .panel-h h3, .frase-modelo, .lbl, .check > span > span, .seg button').forEach(el => {
    const usados = new Set();
    const nodos = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement.closest('.term, button.btn-ay, small.no-term') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    while (w.nextNode()) nodos.push(w.currentNode);
    nodos.forEach(n => {
      for (const { k, re } of lista) {
        if (usados.has(k)) continue;
        const m = re.exec(n.nodeValue);
        if (!m) continue;
        usados.add(k);
        const ini = m.index + m[1].length, fin = ini + m[2].length;
        const after = n.splitText(ini); after.splitText(fin - ini);
        const span = document.createElement('span');
        span.className = 'term'; span.tabIndex = 0; span.dataset.k = k; span.textContent = after.nodeValue;
        span.setAttribute('aria-describedby', 'globoTermino');
        after.replaceWith(span);
        break;
      }
    });
  });
}
(function () {
  const g = document.createElement('div');
  g.id = 'globoTermino'; g.className = 'globo-term'; g.setAttribute('role', 'tooltip'); g.hidden = true;
  document.body.appendChild(g);
  const mostrar = el => {
    g.innerHTML = `<b>${el.textContent}</b> ${t('gl.' + el.dataset.k)}`; g.hidden = false;
    const r = el.getBoundingClientRect(), ancho = Math.min(320, window.innerWidth - 16);
    g.style.width = ancho + 'px';
    g.style.left = Math.max(8, Math.min(window.innerWidth - ancho - 8, r.left + r.width / 2 - ancho / 2)) + 'px';
    const alto = g.offsetHeight;
    g.style.top = (r.top - alto - 8 > 8 ? r.top - alto - 8 : r.bottom + 8) + 'px';
  };
  const ocultar = () => { g.hidden = true; };
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('.term'); if (el) mostrar(el); });
  document.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('.term')) ocultar(); });
  document.addEventListener('focusin', e => { if (e.target.classList && e.target.classList.contains('term')) mostrar(e.target); });
  document.addEventListener('focusout', e => { if (e.target.classList && e.target.classList.contains('term')) ocultar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') ocultar(); });
  window.addEventListener('scroll', ocultar, true);
})();
PE.marcarTerminos = marcarTerminos;
// buscador de la cabecera: fija el hospital elegido para todas las pestañas y se queda en la actual;
// en Comparar además lo agrega a la comparación, y desde Datos lleva a Eficiencia
// al entrar al buscador se selecciona el nombre actual, para escribir otro encima; al salir sin elegir, vuelve el nombre
$('#buscarHosp').addEventListener('focus', e => e.target.select());
$('#buscarHosp').addEventListener('blur', e => setTimeout(() => { if (document.activeElement !== e.target) e.target.value = E.sel && PE.modelo.hosp[E.sel] ? PE.nombre(E.sel) : ''; }, 150));
buscador($('#buscarHosp'), $('#listaHosp'), id => {
  if (E.tab === 'comparar') agregarComparar(id);
  if (E.tab === 'datos') PE.verFicha(id); else PE.seleccionar(id);
  $('#buscarHosp').value = PE.nombre(id);
  $('#buscarHosp').blur();
}, { todos: true });

})();