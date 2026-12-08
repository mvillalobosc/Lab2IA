/* =====================================================================
   Panel de eficiencia hospitalaria: gráficos en SVG
   Cada gráfico se dibuja con el ancho real de su contenedor, de modo que una
   unidad del SVG es un píxel y la letra se ve del mismo tamaño en un teléfono y
   en un monitor. Los gráficos no saben de idiomas: reciben los textos y las
   funciones de formato desde app.js.
   ===================================================================== */
(function (raiz) {
'use strict';
const NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs, padre) {
  const n = document.createElementNS(NS, tag);
  if (attrs) Object.keys(attrs).forEach(k => { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
  if (padre) padre.appendChild(n);
  return n;
}
function texto(padre, x, y, s, attrs) {
  const t = el('text', Object.assign({ x, y }, attrs || {}), padre);
  t.textContent = s;
  return t;
}
function ancho(cont) { return Math.max(260, Math.floor(cont.clientWidth || cont.getBoundingClientRect().width || 0)); }

// marcas "redondas" del eje (pasos de 1, 2 o 5 por potencia de 10)
function ticks(min, max, n) {
  if (!(max > min)) { max = min + 1; }
  const paso0 = (max - min) / Math.max(1, n);
  const p = Math.pow(10, Math.floor(Math.log10(paso0)));
  const r = paso0 / p;
  const paso = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * p;
  const out = [];
  for (let v = Math.ceil(min / paso - 1e-9) * paso; v <= max + paso * 1e-9; v += paso) out.push(Math.abs(v) < paso * 1e-9 ? 0 : v);
  return out;
}
const LOG_CAND = [0.2, 0.25, 0.33, 0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 2, 3, 4, 5];
function escala(d0, d1, r0, r1, log) {
  if (log) { const a = Math.log(d0), b = Math.log(d1); const f = v => r0 + (Math.log(v) - a) / (b - a) * (r1 - r0); f.inv = p => Math.exp(a + (p - r0) / (r1 - r0) * (b - a)); return f; }
  const f = v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  f.inv = p => d0 + (p - r0) / (r1 - r0) * (d1 - d0);
  return f;
}

/* Globo de ayuda: un div por contenedor, ubicado junto al puntero sin salirse. */
function globo(cont) {
  let tt = cont.querySelector(':scope > .tt');
  if (!tt) { tt = document.createElement('div'); tt.className = 'tt'; tt.setAttribute('role', 'status'); cont.appendChild(tt); }
  return {
    mostrar(html, evt) {
      tt.innerHTML = html;
      tt.classList.add('on');
      const r = cont.getBoundingClientRect();
      const px = (evt.touches ? evt.touches[0].clientX : evt.clientX) - r.left;
      const py = (evt.touches ? evt.touches[0].clientY : evt.clientY) - r.top;
      const w = tt.offsetWidth, h = tt.offsetHeight;
      let x = px + 14, y = py - h - 10;
      if (x + w > r.width) x = Math.max(0, px - w - 14);
      if (y < 0) y = py + 16;
      tt.style.left = x + 'px';
      tt.style.top = y + 'px';
    },
    ocultar() { tt.classList.remove('on'); }
  };
}
function lienzo(cont, alto, etiqueta) {
  cont.querySelectorAll(':scope > svg').forEach(s => s.remove());
  const w = ancho(cont);
  const svg = el('svg', { viewBox: `0 0 ${w} ${alto}`, width: w, height: alto, role: 'img', 'aria-label': etiqueta || '' });
  cont.insertBefore(svg, cont.firstChild);
  return { svg, w, h: alto };
}
/* Tabla gemela del gráfico para lectores de pantalla (skill dataviz: todo valor del globo se alcanza
   también sin el mouse). Va oculta a la vista dentro de un bloque recortado (una tabla sola no se
   deja recortar y ensancharía la página); los textos entran con textContent. */
function tablaOculta(cont, titulo, cab, filas) {
  cont.querySelectorAll(':scope > div.sr').forEach(t => t.remove());
  const caja = document.createElement('div');
  caja.className = 'sr';
  const tb = document.createElement('table');
  if (titulo) { const c = document.createElement('caption'); c.textContent = titulo; tb.appendChild(c); }
  const fila = (celdas, tag) => {
    const tr = document.createElement('tr');
    celdas.forEach((x, i) => { const c = document.createElement(i === 0 || tag === 'th' ? 'th' : 'td'); c.textContent = x == null ? '' : String(x); tr.appendChild(c); });
    return tr;
  };
  const th = document.createElement('thead'); th.appendChild(fila(cab, 'th')); tb.appendChild(th);
  const tbd = document.createElement('tbody'); filas.forEach(f => tbd.appendChild(fila(f))); tb.appendChild(tbd);
  caja.appendChild(tb);
  cont.appendChild(caja);
}
/* Puntos interactivos (dispersión y enjambre). Con el mouse no hace falta caer justo sobre un punto:
   responde el más cercano a menos de 24 px. Con el teclado el gráfico es una sola parada de
   tabulación: las flechas recorren los puntos, Enter elige y Escape cierra el globo.
   pts: [{x, y, nodo, html, id}] con x e y en píxeles del SVG. */
function interactuar(svg, pts, opt, tt) {
  if (!pts.length) return;
  const orden = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  let activo = -1;
  const marcar = i => {
    if (activo >= 0 && orden[activo]) orden[activo].nodo.classList.remove('foco');
    activo = i;
    if (i >= 0) orden[i].nodo.classList.add('foco');
  };
  const cerca = evt => {
    const r = svg.getBoundingClientRect();
    const px = evt.clientX - r.left, py = evt.clientY - r.top;
    let mejor = -1, dm = 24 * 24;
    orden.forEach((p, i) => { const d = (p.x - px) ** 2 + (p.y - py) ** 2; if (d < dm) { dm = d; mejor = i; } });
    return mejor;
  };
  const ajena = evt => evt.target.closest && evt.target.closest('.tope');   // la marca del tope tiene su propio globo
  svg.addEventListener('mousemove', evt => {
    if (ajena(evt)) { marcar(-1); return; }
    const i = cerca(evt);
    marcar(i);
    svg.style.cursor = i >= 0 && opt.alClic ? 'pointer' : '';
    if (i >= 0 && orden[i].html) tt.mostrar(orden[i].html, evt); else tt.ocultar();
  });
  svg.addEventListener('mouseleave', () => { marcar(-1); tt.ocultar(); });
  if (opt.alClic) svg.addEventListener('click', evt => { if (ajena(evt)) return; const i = cerca(evt); if (i >= 0) opt.alClic(orden[i].id); });
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('role', 'group');
  if (opt.ayudaTeclado) svg.setAttribute('aria-label', (opt.titulo ? opt.titulo + '. ' : '') + opt.ayudaTeclado);
  const enfocar = i => {
    marcar(i);
    const b = orden[i].nodo.getBoundingClientRect();
    if (orden[i].html) tt.mostrar(orden[i].html, { clientX: b.left + b.width / 2, clientY: b.top });
  };
  svg.addEventListener('focus', () => {
    if (!svg.matches(':focus-visible')) return;   // el foco que llega con un clic no mueve el globo
    const i = orden.findIndex(p => p.id === opt.sel);
    enfocar(i < 0 ? 0 : i);
  });
  svg.addEventListener('blur', () => { marcar(-1); tt.ocultar(); });
  svg.addEventListener('keydown', e => {
    const ult = orden.length - 1, i = activo < 0 ? 0 : activo;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); enfocar(activo < 0 ? 0 : Math.min(ult, i + 1)); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); enfocar(Math.max(0, i - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); enfocar(0); }
    else if (e.key === 'End') { e.preventDefault(); enfocar(ult); }
    else if ((e.key === 'Enter' || e.key === ' ') && activo >= 0 && opt.alClic) { e.preventDefault(); opt.alClic(orden[activo].id); }
    else if (e.key === 'Escape') tt.ocultar();
  });
}
function ejeY(g, y, vals, x0, x1, fmt) {
  vals.forEach(v => {
    el('line', { x1: x0, x2: x1, y1: y(v), y2: y(v), class: 'rejilla-l' }, g);
    texto(g, x0 - 6, y(v) + 4, fmt(v), { 'text-anchor': 'end' });
  });
}

/* ------------------------------------------------------------- líneas por año
   opt.series: [{id, nombre, color, puntos:[{x, y}], grueso, punteada}]
   opt.xs: años del eje; opt.fmtY; opt.yMin/yMax; opt.refY (línea de referencia);
   opt.sombras: [{x, etq}] años marcados (quiebres); opt.etiquetasFinales. */
function lineas(cont, opt) {
  const alto = opt.alto || 260;
  const { svg, w, h } = lienzo(cont, alto, opt.titulo);
  const m = { l: opt.margenIzq || 52, r: 16, t: 12, b: 28 };
  const xs = opt.xs;
  // margen derecho: solo el que necesitan los rótulos de las series que llegan al final del eje
  if (opt.etiquetasFinales && w >= 420) {
    const paso = (w - m.l - 16) / (xs.length - 1 + 0.6);
    opt.series.forEach(s => {
      let k = -1;
      s.puntos.forEach(p => { if (p.y != null && isFinite(p.y)) k = Math.max(k, xs.indexOf(p.x)); });
      if (k < 0) return;
      const espacio = (xs.length - 1 - k + 0.3) * paso;
      m.r = Math.max(m.r, Math.min(150, String(s.nombre).length * 6.8 + 14 - espacio + 16));
    });
  }
  let ys = [];
  opt.series.forEach(s => s.puntos.forEach(p => { if (p.y != null && isFinite(p.y)) ys.push(p.y); }));
  if (opt.refY != null) ys.push(opt.refY);
  let y0 = opt.yMin != null ? opt.yMin : Math.min(...ys), y1 = opt.yMax != null ? opt.yMax : Math.max(...ys);
  if (!ys.length) { y0 = 0; y1 = 1; }
  if (y1 - y0 < 1e-9) { y0 -= 0.5; y1 += 0.5; }
  const pad = (y1 - y0) * 0.06;
  if (opt.yMin == null) y0 -= pad;
  if (opt.yMax == null) y1 += pad;
  const tk = ticks(y0, y1, 4).filter(v => v >= y0 - 1e-9 && v <= y1 + 1e-9);
  const xMin = xs[0], xMax = xs[xs.length - 1];
  const x = escala(xMin - 0.3, xMax + 0.3, m.l, w - m.r);
  const y = escala(y0, y1, h - m.b, m.t);
  const g = el('g', null, svg);
  (opt.sombras || []).forEach(s => {
    el('rect', { x: x(s.x - 0.5), y: m.t, width: x(s.x + 0.5) - x(s.x - 0.5), height: h - m.b - m.t, fill: '#F6EDE4' }, g);
  });
  ejeY(g, y, tk, m.l, w - m.r, opt.fmtY);
  // un año cada 34 px como mínimo, sin forzar el último para que no se encime
  const paso = Math.max(1, Math.ceil(xs.length * 34 / Math.max(1, w - m.l - m.r)));
  xs.forEach((a, i) => { if (i % paso === 0) texto(g, x(a), h - m.b + 18, String(a), { 'text-anchor': 'middle' }); });
  if (opt.refY != null) el('line', { x1: m.l, x2: w - m.r, y1: y(opt.refY), y2: y(opt.refY), stroke: '#56636D', 'stroke-width': 1.2 }, g);
  const capa = el('g', null, svg);
  const finales = [];
  opt.series.forEach(s => {
    let d = '', abierto = false;
    s.puntos.forEach(p => {
      if (p.y == null || !isFinite(p.y)) { abierto = false; return; }
      d += (abierto ? 'L' : 'M') + x(p.x).toFixed(1) + ',' + y(p.y).toFixed(1);
      abierto = true;
    });
    const sel = opt.sel != null && s.id === opt.sel;
    el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.grueso || (sel ? 3 : 2), 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
      'stroke-dasharray': s.punteada ? '5 4' : null, opacity: opt.sel != null && !sel && !s.fija ? 0.45 : 1 }, capa);
    s.puntos.forEach((p, i) => {
      if (p.y == null || !isFinite(p.y)) return;
      const prev = s.puntos[i - 1], next = s.puntos[i + 1];
      const aislado = (!prev || prev.y == null) && (!next || next.y == null);
      if (s.sinPuntos && !aislado) return;
      // marcador de 8 px con anillo del color de la superficie (skill dataviz); hueco = valor atípico
      el('circle', { cx: x(p.x), cy: y(p.y), r: 4, fill: p.hueco ? '#fff' : s.color, stroke: p.hueco ? s.color : '#fff', 'stroke-width': 2 }, capa);
    });
    const ult = s.puntos.filter(p => p.y != null && isFinite(p.y)).pop();
    if (ult) finales.push({ s, x: x(ult.x), y: y(ult.y) });
  });
  if (opt.etiquetasFinales && w >= 420) {
    // el rótulo va pegado al último punto de su línea (una serie puede terminar antes del último año);
    // si dos rótulos se tocan, el de más abajo baja una línea
    finales.forEach(f => { f.ancho = String(f.s.nombre).length * 6.8; f.lx = Math.min(f.x + 9, w - f.ancho - 2); f.ly = f.y; });
    finales.sort((a, b) => a.ly - b.ly);
    for (let i = 1; i < finales.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = finales[j], b = finales[i];
        if (b.lx < a.lx + a.ancho && a.lx < b.lx + b.ancho && Math.abs(b.ly - a.ly) < 15) b.ly = a.ly + 15;
      }
    }
    finales.forEach(f => texto(capa, f.lx, f.ly + 4, f.s.nombre, { class: 'etq halo' }));
  }
  // cruz y globo
  const tt = globo(cont);
  const mira = el('line', { y1: m.t, y2: h - m.b, class: 'mira', visibility: 'hidden' }, svg);
  const zona = el('rect', { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, fill: 'transparent' }, svg);
  const valorDe = (s, a) => { const p = s.puntos.find(q => q.x === a); return p && p.y != null && isFinite(p.y) ? opt.fmtY(p.y, true) : (opt.textoSinDato || '–'); };
  const nomSerie = s => String(s.nombre).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  // el globo lista todas las series del año: el puntero apunta a un año, no a una línea de 2 px
  const mostrarAnio = (a, evt) => {
    mira.setAttribute('x1', x(a)); mira.setAttribute('x2', x(a)); mira.setAttribute('visibility', 'visible');
    const filas = opt.series.map(s => `<div class="fila"><span><i style="display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;background:${s.color};margin-right:6px"></i>${nomSerie(s)}</span><span>${valorDe(s, a)}</span></div>`).join('');
    const extra = (opt.sombras || []).find(s => s.x === a);
    tt.mostrar(`<b>${a}</b>${filas}${extra ? `<div style="margin-top:4px;color:#FFD8B0">${extra.etq}</div>` : ''}`, evt);
  };
  const ocultar = () => { mira.setAttribute('visibility', 'hidden'); tt.ocultar(); };
  const mover = evt => {
    const r = svg.getBoundingClientRect();
    const px = (evt.touches ? evt.touches[0].clientX : evt.clientX) - r.left;
    mostrarAnio(Math.max(xMin, Math.min(xMax, Math.round(x.inv(px)))), evt);
  };
  zona.addEventListener('mousemove', mover);
  zona.addEventListener('touchstart', mover, { passive: true });
  zona.addEventListener('mouseleave', ocultar);
  // teclado: el gráfico es una parada de tabulación y las flechas mueven la cruz de año en año
  let iAnio = -1;
  const enAnio = i => { iAnio = i; const b = svg.getBoundingClientRect(); mostrarAnio(xs[i], { clientX: b.left + x(xs[i]), clientY: b.top + m.t + 30 }); };
  svg.setAttribute('tabindex', '0');
  svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) enAnio(iAnio < 0 ? xs.length - 1 : iAnio); });
  svg.addEventListener('blur', ocultar);
  svg.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); enAnio(Math.min(xs.length - 1, (iAnio < 0 ? xs.length - 1 : iAnio) + 1)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); enAnio(Math.max(0, (iAnio < 0 ? xs.length - 1 : iAnio) - 1)); }
    else if (e.key === 'Escape') ocultar();
  });
  tablaOculta(cont, opt.titulo, [''].concat(opt.series.map(s => s.nombre)), xs.map(a => [a].concat(opt.series.map(s => valorDe(s, a)))));
  return svg;
}

/* ------------------------------------------------------------- dispersión
   opt.puntos: [{id, x, y, color, r, html}]; opt.xLog/yLog; opt.refX/refY;
   opt.isoProducto (curva x·y = 1); opt.flechas: [{x, y, etq}] para el biplot;
   opt.sel: id destacado; opt.alClic(id). */
function dispersion(cont, opt) {
  const alto = opt.alto || 340;
  const { svg, w, h } = lienzo(cont, alto, opt.titulo);
  const m = { l: 56, r: 18, t: 14, b: 44 };
  const pts = opt.puntos.filter(p => isFinite(p.x) && isFinite(p.y) && (!opt.xLog || p.x > 0) && (!opt.yLog || p.y > 0));
  const xsV = pts.map(p => p.x), ysV = pts.map(p => p.y);
  (opt.flechas || []).forEach(f => { xsV.push(f.x); ysV.push(f.y); });
  if (opt.refX != null) xsV.push(opt.refX);
  if (opt.refY != null) ysV.push(opt.refY);
  let x0 = opt.xMin != null ? opt.xMin : Math.min(...xsV), x1 = opt.xMax != null ? opt.xMax : Math.max(...xsV);
  let y0 = opt.yMin != null ? opt.yMin : Math.min(...ysV), y1 = opt.yMax != null ? opt.yMax : Math.max(...ysV);
  if (!pts.length) { x0 = 0; x1 = 1; y0 = 0; y1 = 1; }
  const ampliar = (a, b, log, fijoA, fijoB) => {
    if (log) { const la = Math.log(a), lb = Math.log(b); const pad = Math.max((lb - la) * 0.06, 0.02); return [fijoA ? a : Math.exp(la - pad), fijoB ? b : Math.exp(lb + pad)]; }
    if (b - a < 1e-9) { a -= 0.5; b += 0.5; }
    const pad = (b - a) * 0.06;
    return [fijoA ? a : a - pad, fijoB ? b : b + pad];
  };
  [x0, x1] = ampliar(x0, x1, opt.xLog, opt.xMin != null, opt.xMax != null);
  [y0, y1] = ampliar(y0, y1, opt.yLog, opt.yMin != null, opt.yMax != null);
  // margen derecho para los rótulos de las flechas que apuntan hacia ese borde (biplot)
  if (opt.flechas) {
    for (let paso = 0; paso < 2; paso++) {
      const xt = escala(x0, x1, m.l, w - m.r, opt.xLog);
      let exceso = 0;
      opt.flechas.forEach(f => { if (f.x >= 0) exceso = Math.max(exceso, xt(f.x) + 4 + f.etq.length * 6.6 - (w - 2)); });
      if (exceso <= 0) break;
      m.r = Math.min(Math.round(w * 0.3), Math.ceil(m.r + exceso));
    }
  }
  const x = escala(x0, x1, m.l, w - m.r, opt.xLog);
  const y = escala(y0, y1, h - m.b, m.t, opt.yLog);
  const g = el('g', null, svg);
  const tkx = opt.xLog ? LOG_CAND.filter(v => v >= x0 && v <= x1) : ticks(x0, x1, Math.max(3, Math.floor((w - m.l - m.r) / 90)));
  const tky = opt.yLog ? LOG_CAND.filter(v => v >= y0 && v <= y1) : ticks(y0, y1, 5);
  const espaciar = (vals, f, minPx) => { const out = []; let ult = -1e9; vals.forEach(v => { const p = f(v); if (Math.abs(p - ult) >= minPx) { out.push(v); ult = p; } }); return out; };
  const tkx2 = espaciar(tkx.filter(v => v >= x0 - 1e-9 && v <= x1 + 1e-9), x, 46);
  const tky2 = espaciar(tky.filter(v => v >= y0 - 1e-9 && v <= y1 + 1e-9), v => -y(v), 26);
  ejeY(g, y, tky2, m.l, w - m.r, opt.fmtY);
  tkx2.forEach(v => {
    el('line', { x1: x(v), x2: x(v), y1: m.t, y2: h - m.b, class: 'rejilla-l' }, g);
    texto(g, x(v), h - m.b + 17, opt.fmtX(v), { 'text-anchor': 'middle' });
  });
  if (opt.xEtq) texto(g, (m.l + w - m.r) / 2, h - 6, opt.xEtq, { 'text-anchor': 'middle', class: 'etq' });
  if (opt.yEtq) texto(g, 14, (m.t + h - m.b) / 2, opt.yEtq, { 'text-anchor': 'middle', class: 'etq', transform: `rotate(-90 14 ${(m.t + h - m.b) / 2})` });
  if (opt.refX != null) el('line', { x1: x(opt.refX), x2: x(opt.refX), y1: m.t, y2: h - m.b, stroke: '#56636D', 'stroke-width': 1.2 }, g);
  if (opt.refY != null) el('line', { x1: m.l, x2: w - m.r, y1: y(opt.refY), y2: y(opt.refY), stroke: '#56636D', 'stroke-width': 1.2 }, g);
  if (opt.diagonal) el('line', { x1: x(Math.max(x0, y0)), y1: y(Math.max(x0, y0)), x2: x(Math.min(x1, y1)), y2: y(Math.min(x1, y1)), stroke: '#77838C', 'stroke-dasharray': '4 3' }, g);
  if (opt.isoProducto) {
    // x·y = 1: con ambos ejes en logaritmo es una recta
    const a = Math.max(x0, 1 / y1), b = Math.min(x1, 1 / y0);
    if (b > a) el('line', { x1: x(a), y1: y(1 / a), x2: x(b), y2: y(1 / b), stroke: '#EA7600', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, g);
  }
  (opt.textosEsquina || []).forEach(t => {
    const ax = t.lado.includes('d') ? w - m.r - 6 : m.l + 6, ay = t.lado.includes('a') ? m.t + 14 : h - m.b - 8;
    texto(g, ax, ay, t.texto, { 'text-anchor': t.lado.includes('d') ? 'end' : 'start', style: 'font-size:12px;fill:#56636D' });
  });
  if (opt.flechas) {
    const defs = el('defs', null, svg);
    const mk = el('marker', { id: 'punta' + (opt.idFlecha || ''), viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 z', fill: '#394049' }, mk);
    const etqs = opt.flechas.map(f => {
      el('line', { x1: x(0), y1: y(0), x2: x(f.x), y2: y(f.y), stroke: '#394049', 'stroke-width': 1.5, 'marker-end': `url(#punta${opt.idFlecha || ''})` }, g);
      const w0 = f.etq.length * 6.6;
      let ax = x(f.x) + (f.x >= 0 ? 4 : -4), ancla = f.x >= 0 ? 'start' : 'end';
      // un rótulo que se saldría del gráfico se ancla al borde, para que no quede cortado en pantallas angostas
      if (ancla === 'start' && ax + w0 > w - 2) { ancla = 'end'; ax = w - 2; }
      if (ancla === 'end' && ax - w0 < 2) { ancla = 'start'; ax = 2; }
      return { f, x: ax, ancla, y: y(f.y) + (f.y >= 0 ? -5 : 13), ini: ancla === 'start' ? ax : ax - w0, fin: ancla === 'start' ? ax + w0 : ax };
    });
    // etiquetas sin choques: si dos se tocan, la de más abajo baja una línea
    etqs.sort((a, b) => a.y - b.y);
    for (let i = 1; i < etqs.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = etqs[j], b = etqs[i];
        if (b.ini < a.fin && a.ini < b.fin && Math.abs(b.y - a.y) < 13) b.y = a.y + 13;
      }
    }
    etqs.forEach(e => texto(g, e.x, e.y, e.f.etq, { 'text-anchor': e.ancla, class: 'etq halo', style: 'font-size:11.5px' }));
  }
  const capa = el('g', null, svg);
  const tt = globo(cont);
  const orden = pts.slice().sort((a, b) => (a.id === opt.sel) - (b.id === opt.sel));
  const interactivos = orden.map(p => {
    const sel = opt.sel != null && p.id === opt.sel;
    const c = el('circle', { cx: x(p.x), cy: y(p.y), r: p.r || 5, fill: p.color, class: 'pt' + (sel ? ' sel' : '') + (p.apagado ? ' apagado' : '') }, capa);
    return { x: x(p.x), y: y(p.y), nodo: c, html: p.html, id: p.id };
  });
  interactuar(svg, interactivos, opt, tt);
  return svg;
}

/* ------------------------------------------------------------- barras horizontales
   opt.filas: [{etq, barras:[{v, color, nombre, html}]}]; opt.fmt; opt.max. */
function barras(cont, opt) {
  const nB = Math.max(1, ...opt.filas.map(f => f.barras.length));
  const altoBarra = nB > 1 ? 13 : 18, sepB = 3, sepF = 14;
  const alturaFila = nB * altoBarra + (nB - 1) * sepB;
  const alto = 10 + opt.filas.length * (alturaFila + sepF) + 6;
  const { svg, w } = lienzo(cont, alto, opt.titulo);
  const etqW = Math.min(opt.anchoEtiqueta || 150, Math.floor(w * 0.38));
  const m = { l: etqW + 8, r: 58, t: 10 };
  const vals = [];
  opt.filas.forEach(f => f.barras.forEach(b => { if (isFinite(b.v)) vals.push(b.v); }));
  const max = opt.max != null ? opt.max : Math.max(1e-9, ...vals);
  const x = escala(0, max, m.l, w - m.r);
  const tt = globo(cont);
  opt.filas.forEach((f, i) => {
    const y0 = m.t + i * (alturaFila + sepF);
    const t = texto(svg, etqW, y0 + alturaFila / 2 + 4, f.etq, { 'text-anchor': 'end', class: 'etq' });
    if (f.etq.length * 7 > etqW) t.setAttribute('style', 'font-size:11.5px');
    f.barras.forEach((b, j) => {
      const yb = y0 + j * (altoBarra + sepB);
      const ww = isFinite(b.v) ? Math.max(0, x(Math.max(0, b.v)) - m.l) : 0;
      const r = el('path', { d: barraRedondeada(m.l, yb, ww, altoBarra, 4), fill: b.color }, svg);
      texto(svg, m.l + ww + 6, yb + altoBarra / 2 + 4, isFinite(b.v) ? opt.fmt(b.v) : '–', { style: 'font-size:12px;fill:#394049;font-variant-numeric:tabular-nums' });
      if (b.html) {
        r.addEventListener('mousemove', e => tt.mostrar(b.html, e));
        r.addEventListener('mouseleave', () => tt.ocultar());
      }
    });
  });
  const nombres = (opt.filas[0] ? opt.filas[0].barras : []).map(b => b.nombre || '');
  tablaOculta(cont, opt.titulo, [''].concat(nombres), opt.filas.map(f => [f.etq].concat(f.barras.map(b => (isFinite(b.v) ? opt.fmt(b.v) : '–')))));
  return svg;
}
// barra con el extremo de datos redondeado y la base recta, anclada al eje
function barraRedondeada(x, y, w, h, r) {
  if (w <= 0) return '';
  r = Math.min(r, w, h / 2);
  return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`;
}

/* ------------------------------------------------------------- franjas (enjambre)
   Una fila por grupo con un punto por hospital; la línea vertical marca la mediana.
   opt.grupos: [{id, nombre, color, puntos:[{id, v, html}]}]; opt.xMin/xMax; opt.fmt.
   Con opt.tope (por ejemplo 1), los puntos que llegan al tope no se apilan: se
   resumen en una sola marca con su número, porque en DEA suelen ser muchos y
   formarían una columna que estira el gráfico sin decir nada nuevo. */
function franjas(cont, opt) {
  const r = 4.2, d = 2 * r + 1.2;
  const w0 = ancho(cont);
  // en pantallas angostas el nombre del grupo va sobre su fila y no a la izquierda
  const compacto = w0 < 560, cab = compacto ? 22 : 0;
  const m = { l: compacto ? 12 : Math.min(118, Math.floor(w0 * 0.3)), r: opt.tope != null ? 44 : 16, t: 8, b: 28 };
  const x = escala(opt.xMin, opt.xMax, m.l, w0 - m.r);
  const enTope = p => opt.tope != null && p.v >= opt.tope - 1e-6;
  // ubicación sin choques: cada punto busca el desplazamiento vertical libre más cercano
  const filas = opt.grupos.map(gr => {
    const colocados = [];
    const orden = gr.puntos.filter(p => isFinite(p.v) && !enTope(p)).slice().sort((a, b) => a.v - b.v);
    let maxOff = 0;
    orden.forEach(p => {
      const px = x(p.v);
      let off = 0;
      for (let k = 0; k < 400; k++) {
        off = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * d / 2;
        if (!colocados.some(q => Math.abs(q.px - px) < d && Math.abs(q.off - off) < d - 0.01 && (q.px - px) ** 2 + (q.off - off) ** 2 < d * d)) break;
      }
      colocados.push({ p, px, off });
      maxOff = Math.max(maxOff, Math.abs(off));
    });
    return { gr, colocados, tope: gr.puntos.filter(p => isFinite(p.v) && enTope(p)), alto: Math.max(opt.tope != null ? 40 : 30, 2 * maxOff + d + 10) };
  });
  const alto = m.t + filas.reduce((a, f) => a + f.alto + cab, 0) + m.b;
  const { svg, w, h } = lienzo(cont, alto, opt.titulo);
  const g = el('g', null, svg);
  const tk = ticks(opt.xMin, opt.xMax, Math.max(3, Math.floor((w - m.l - m.r) / 80)));
  tk.forEach(v => {
    el('line', { x1: x(v), x2: x(v), y1: m.t, y2: h - m.b, class: 'rejilla-l' }, g);
    texto(g, x(v), h - m.b + 18, opt.fmt(v), { 'text-anchor': 'middle' });
  });
  const tt = globo(cont);
  const interactivos = [];
  let yAcc = m.t;
  filas.forEach(f => {
    const yBanda = yAcc + cab, yc = yBanda + f.alto / 2;
    if (yAcc > m.t) el('line', { x1: m.l, x2: w - m.r, y1: yAcc, y2: yAcc, stroke: '#E9EEF0' }, g);
    if (compacto) {
      const tl = el('text', { x: m.l, y: yAcc + 16 }, g);
      const a1 = el('tspan', { class: 'etq' }, tl); a1.textContent = f.gr.nombre;
      const a2 = el('tspan', { dx: 8, style: 'font-size:11.5px' }, tl); a2.textContent = f.gr.sub || '';
    } else {
      const tn = texto(g, m.l - 10, yc - 2, f.gr.nombre, { 'text-anchor': 'end', class: 'etq' });
      texto(g, m.l - 10, yc + 13, f.gr.sub || '', { 'text-anchor': 'end', style: 'font-size:11.5px' });
      if (f.gr.nombre.length * 7.2 > m.l - 12) tn.setAttribute('style', 'font-size:11.5px');
    }
    const vals = f.gr.puntos.filter(p => isFinite(p.v)).map(p => p.v);
    if (vals.length) {
      const sorted = vals.slice().sort((a, b) => a - b);
      const med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      el('line', { x1: x(med), x2: x(med), y1: yBanda + 3, y2: yBanda + f.alto - 3, stroke: '#1F2A33', 'stroke-width': 2 }, g);
    }
    if (f.tope.length) {
      // marca única con el número de hospitales en el tope; el globo los nombra
      // la marca va justo a la derecha del 100 % para no tapar a los que quedan cerca
      const txt = String(f.tope.length), wp = Math.max(24, 12 + txt.length * 8);
      const cx = x(opt.tope) + wp / 2 + 4;
      const marca = el('g', { class: 'tope', tabindex: 0, role: 'img', 'aria-label': opt.textoTope ? opt.textoTope(f.tope.length) : txt }, svg);
      // fondo suave del color del grupo con borde del mismo color y número en tinta: el texto nunca va
      // en blanco sobre el color de la serie (skill dataviz, marks-and-anatomy)
      el('rect', { x: cx - wp / 2, y: yc - 11, width: wp, height: 22, rx: 11, fill: `color-mix(in srgb, ${f.gr.color} 18%, #fff)`, stroke: f.gr.color, 'stroke-width': 1.5 }, marca);
      texto(marca, cx, yc + 4.5, txt, { 'text-anchor': 'middle', style: 'fill:#1F2A33;font-size:12.5px;font-weight:800' });
      const sel = f.tope.some(p => p.id === opt.sel);
      if (sel) el('rect', { x: cx - wp / 2 - 3, y: yc - 14, width: wp + 6, height: 28, rx: 14, fill: 'none', stroke: '#1F2A33', 'stroke-width': 2 }, marca);
      const html = opt.htmlTope ? opt.htmlTope(f.tope) : txt;
      marca.addEventListener('mousemove', e => tt.mostrar(html, e));
      marca.addEventListener('mouseleave', () => tt.ocultar());
      marca.addEventListener('focus', () => { const b = marca.getBoundingClientRect(); tt.mostrar(html, { clientX: b.left + b.width / 2, clientY: b.top }); });
      marca.addEventListener('blur', () => tt.ocultar());
    }
    f.colocados.sort((a, b) => (a.p.id === opt.sel) - (b.p.id === opt.sel)).forEach(c => {
      const sel = opt.sel != null && c.p.id === opt.sel;
      const ci = el('circle', { cx: c.px, cy: yc + c.off, r, fill: f.gr.color, class: 'pt' + (sel ? ' sel' : '') }, svg);
      interactivos.push({ x: c.px, y: yc + c.off, nodo: ci, html: c.p.html, id: c.p.id });
    });
    yAcc += f.alto + cab;
  });
  interactuar(svg, interactivos, opt, tt);
  return svg;
}

/* ------------------------------------------------------------- bosque de coeficientes
   opt.filas: [{id, etq, coef, li, ls, sig}]; opt.fmt; opt.alClic(id); opt.sel. */
function bosque(cont, opt) {
  const fila = 30;
  const alto = 14 + opt.filas.length * fila + 30;
  const { svg, w, h } = lienzo(cont, alto, opt.titulo);
  const etqW = Math.min(190, Math.floor(w * 0.4));
  const m = { l: etqW + 10, r: 20, t: 10, b: 30 };
  const vals = [0];
  opt.filas.forEach(f => { [f.li, f.ls, f.coef].forEach(v => { if (isFinite(v)) vals.push(v); }); });
  let a = Math.min(...vals), b = Math.max(...vals);
  const pad = (b - a) * 0.08 || 0.1;
  a -= pad; b += pad;
  const x = escala(a, b, m.l, w - m.r);
  const g = el('g', null, svg);
  ticks(a, b, Math.max(3, Math.floor((w - m.l - m.r) / 80))).forEach(v => {
    if (v < a || v > b) return;
    el('line', { x1: x(v), x2: x(v), y1: m.t, y2: h - m.b, class: 'rejilla-l' }, g);
    texto(g, x(v), h - m.b + 18, opt.fmt(v), { 'text-anchor': 'middle' });
  });
  el('line', { x1: x(0), x2: x(0), y1: m.t, y2: h - m.b, stroke: '#394049', 'stroke-width': 1.3 }, g);
  const tt = globo(cont);
  opt.filas.forEach((f, i) => {
    const yc = m.t + i * fila + fila / 2;
    const sel = opt.sel === f.id;
    if (sel) el('rect', { x: 0, y: yc - fila / 2 + 1, width: w, height: fila - 2, fill: '#E3F4F2', rx: 6 }, svg);
    const t = texto(svg, etqW, yc + 4, f.etq, { 'text-anchor': 'end', class: 'etq' });
    if (f.etq.length * 7 > etqW) t.setAttribute('style', 'font-size:11.5px');
    el('line', { x1: x(f.li), x2: x(f.ls), y1: yc, y2: yc, stroke: f.color || '#394049', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
    const c = el('circle', { cx: x(f.coef), cy: yc, r: 6, fill: f.sig ? (f.color || '#394049') : '#fff', stroke: f.color || '#394049', 'stroke-width': 2, class: 'pb', tabindex: opt.alClic ? 0 : null }, svg);
    if (f.html) {
      c.addEventListener('mousemove', e => tt.mostrar(f.html, e)); c.addEventListener('mouseleave', () => tt.ocultar());
      c.addEventListener('focus', () => { const b = c.getBoundingClientRect(); tt.mostrar(f.html, { clientX: b.left + b.width / 2, clientY: b.top }); });
      c.addEventListener('blur', () => tt.ocultar());
    }
    if (opt.alClic) { c.addEventListener('click', () => opt.alClic(f.id)); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opt.alClic(f.id); } }); }
  });
  return svg;
}

/* ------------------------------------------------------------- tira de posición
   Una raya por hospital del grupo sobre un eje; un punto destaca al elegido y una línea de tinta
   marca la mediana. El puntero responde a la raya más cercana y un clic la elige.
   opt.puntos: [{id, v, html}]; opt.sel; opt.xMin/xMax; opt.mediana; opt.etqMediana; opt.color; opt.fmt; opt.alClic. */
function tira(cont, opt) {
  const alto = 62;
  const { svg, w, h } = lienzo(cont, alto, opt.titulo);
  const m = { l: 7, r: 7, t: 20, b: 18 };
  const x = escala(opt.xMin, opt.xMax, m.l, w - m.r);
  const base = h - m.b, altoRaya = 16;
  el('line', { x1: m.l, x2: w - m.r, y1: base, y2: base, class: 'rejilla-l' }, svg);
  const pts = opt.puntos.filter(p => isFinite(p.v)).map(p => ({ p, px: x(Math.max(opt.xMin, Math.min(opt.xMax, p.v))) }));
  pts.forEach(q => { q.nodo = el('line', { x1: q.px, x2: q.px, y1: base - altoRaya, y2: base, stroke: opt.color, 'stroke-width': 1.5, opacity: 0.6 }, svg); });
  texto(svg, m.l, h - 3, opt.fmt(opt.xMin), { 'text-anchor': 'start' });
  texto(svg, w - m.r, h - 3, opt.fmt(opt.xMax), { 'text-anchor': 'end' });
  if (opt.mediana != null && isFinite(opt.mediana)) {
    const xm = x(opt.mediana);
    el('line', { x1: xm, x2: xm, y1: base - altoRaya - 5, y2: base, stroke: '#1F2A33', 'stroke-width': 2 }, svg);
    if (opt.etqMediana) {
      const ancla = xm > w - 70 ? 'end' : xm < 70 ? 'start' : 'middle';
      texto(svg, ancla === 'end' ? Math.min(w - m.r, xm + 4) : ancla === 'start' ? Math.max(m.l, xm - 4) : xm, base - altoRaya - 9, opt.etqMediana, { 'text-anchor': ancla });
    }
  }
  const elegido = pts.find(q => q.p.id === opt.sel);
  if (elegido) el('circle', { cx: elegido.px, cy: base - altoRaya / 2, r: 6, fill: opt.color, class: 'pt sel' }, svg);
  // capa del puntero: responde la raya más cercana en horizontal
  const tt = globo(cont);
  const mira = el('line', { y1: base - altoRaya - 3, y2: base + 3, class: 'mira', visibility: 'hidden' }, svg);
  const zona = el('rect', { x: 0, y: m.t - 8, width: w, height: base - m.t + 14, fill: 'transparent', class: opt.alClic ? 'zona-tira' : null }, svg);
  const cerca = evt => {
    const r = svg.getBoundingClientRect(), px = (evt.touches ? evt.touches[0].clientX : evt.clientX) - r.left;
    let mejor = null, dm = Infinity;
    pts.forEach(q => { const d = Math.abs(q.px - px); if (d < dm) { dm = d; mejor = q; } });
    return mejor;
  };
  const mover = evt => {
    const q = cerca(evt);
    if (!q) return;
    mira.setAttribute('x1', q.px); mira.setAttribute('x2', q.px); mira.setAttribute('visibility', 'visible');
    if (q.p.html) tt.mostrar(q.p.html, evt);
  };
  zona.addEventListener('mousemove', mover);
  zona.addEventListener('touchstart', mover, { passive: true });
  zona.addEventListener('mouseleave', () => { mira.setAttribute('visibility', 'hidden'); tt.ocultar(); });
  if (opt.alClic) zona.addEventListener('click', evt => { const q = cerca(evt); if (q) opt.alClic(q.p.id); });
  return svg;
}

raiz.Graficos = { lineas, dispersion, barras, franjas, bosque, tira, ticks, ancho };
})(window);
