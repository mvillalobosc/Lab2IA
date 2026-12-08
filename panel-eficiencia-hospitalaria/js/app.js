/* =====================================================================
   Panel de eficiencia hospitalaria: estado, cálculos y navegación
   Este archivo guarda lo que eligió la persona (los filtros, las opciones de
   «Ajustar el cálculo», la pestaña, el hospital elegido), llama al motor con
   los datos limpios y guarda los resultados en memoria para no recalcular. Las
   pestañas y la columna del hospital se dibujan en vistas.js con las funciones
   que este archivo deja en window.PE.
   ===================================================================== */
(function () {
'use strict';
const D = window.Datos, M = window.Motor;
const PE = window.PE = window.PE || {};

/* ------------------------------------------------------------------ constantes */
const ENTRADAS = ['remuneraciones', 'bienesyservicios', 'diascamadisponibles'];
const PRODUCTOS = ['grdxegresos', 'consultasurgencias', 'consultas', 'examenes', 'quirofanos'];
const INDICADORES = ['indiceocupacional', 'indicerotacion', 'promediodiasestadia', 'letalidad', 'egresosfallecidos'];
const NIVELES = [3, 2, 1, 0];                 // 0 = sin clasificar
const CLAVE_NIVEL = { 3: 'alta', 2: 'media', 1: 'baja', 0: 'sincl' };
/* Colores (skill dataviz, validados con scripts/validate_palette.js):
   - Nivel de complejidad: los colores USACH del proyecto (morado alta, naranjo media, verde azulado
     baja), aclarados un 10 % para que no se vean cargados; pasan --pairs all. El naranjo y el verde
     azulado quedan bajo 3:1 sobre blanco: la leyenda y los rótulos de cada fila son el respaldo.
   - Grupos (k-medias) y hospitales que se comparan: 5 colores que pasan --pairs all.
   - Mapa: magnitud (distancia a la frontera), rampa secuencial gris pizarra, sin tono, para que no
     se confunda con los colores de los niveles que aparecen al lado. */
const COLOR_NIVEL = { 3: '#9859A3', 2: '#EC8419', 1: '#1AADA3', 0: '#8A949B' };
const COLOR_GRUPO = ['#EA7600', '#498BCA', '#7A6A00', '#6A4CE2', '#B83280'];
// rampa secuencial de un solo tono para el mapa: más oscuro = más lejos de la frontera
const RAMPA = ['#EEF1F3', '#C9D1D6', '#98A5AE', '#62707A', '#2F3A43'];
const LOCALE = { es: 'es-CL', en: 'en-US', pt: 'pt-BR' };
const VOLUMEN = ['consultas', 'grdxegresos', 'bienesyservicios', 'remuneraciones', 'diascamadisponibles', 'consultasurgencias', 'examenes', 'quirofanos', 'egresosfallecidos'];
const PREDET = {
  anio: 2020, grupos: [3, 2, 1], region: 'todas', frontera: 'grupo', rts: 'VRS', orient: 'in',
  ent: ['remuneraciones', 'bienesyservicios', 'diascamadisponibles'], sal: ['grdxegresos', 'consultasurgencias'],
  quiebres: true, atipicos: true, sfaSalida: null
};
const E = PE.E = Object.assign(JSON.parse(JSON.stringify(PREDET)), {
  lang: 'es', tab: 'resumen', sel: null, comparar: [], base: null, hospAbierto: false,
  detDep: 'dea', detVars: ['indiceocupacional', 'promediodiasestadia', 'letalidad', 'tamano'], detFoco: null,
  grVars: ['remuneraciones', 'bienesyservicios', 'diascamadisponibles', 'grdxegresos', 'consultasurgencias', 'indiceocupacional', 'promediodiasestadia'],
  grK: null, orden: {}
});
Object.assign(PE, { ENTRADAS, PRODUCTOS, INDICADORES, NIVELES, CLAVE_NIVEL, COLOR_NIVEL, COLOR_GRUPO, RAMPA, VOLUMEN, PREDET });

/* ------------------------------------------------------------------ idioma y formato */
function t(clave, p) {
  const dic = window.I18N[E.lang] || window.I18N.es;
  let s = dic[clave];
  if (s == null) s = window.I18N.es[clave];
  if (s == null) return clave;
  // {n?singular|plural}: elige la forma según el valor de n
  s = s.replace(/\{(\w+)\?([^|{}]*)\|([^{}]*)\}/g, (m, k, uno, varios) => (p && +p[k] === 1 ? uno : varios));
  if (p) s = s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? p[k] : m));
  return s;
}
function nf(v, dec) {
  if (v == null || !isFinite(v)) return '–';
  return new Intl.NumberFormat(LOCALE[E.lang], { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }).format(v);
}
function pct(v, dec) { return v == null || !isFinite(v) ? '–' : t('fmt.pct', { v: nf(v * 100, dec == null ? 0 : dec) }); }
function pctCambio(v, dec) {
  if (v == null || !isFinite(v)) return '–';
  const x = (v - 1) * 100, s = nf(Math.abs(x), dec == null ? 1 : dec);
  return t('fmt.pct', { v: (x > 0.05 ? '+' : x < -0.05 ? '−' : '') + s });
}
// montos en miles de pesos de 2023
function dinero(milesPesos, corto) {
  if (milesPesos == null || !isFinite(milesPesos)) return '–';
  const a = Math.abs(milesPesos);
  if (a >= 1e6) return t(corto ? 'fmt.mmC' : 'fmt.mm', { v: nf(milesPesos / 1e6, a >= 1e8 ? 0 : 1) });
  if (a >= 1e3) return t(corto ? 'fmt.mC' : 'fmt.m', { v: nf(milesPesos / 1e3, a >= 1e5 ? 0 : 1) });
  return t('fmt.miles', { v: nf(milesPesos, 0) });
}
function valorVar(variable, x, corto) {
  if (x == null || !isFinite(x)) return '–';
  if (D.MONETARIAS.includes(variable)) return dinero(x, corto);
  if (variable === 'grdxegresos') return nf(x, x < 100 ? 1 : 0);
  if (variable === 'indiceocupacional') return t('fmt.pct', { v: nf(x, 1) });
  if (variable === 'letalidad') return t('fmt.pct', { v: nf(x, 2) });
  if (variable === 'promediodiasestadia' || variable === 'indicerotacion') return nf(x, 1);
  return nf(x, 0);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
Object.assign(PE, { t, nf, pct, pctCambio, dinero, valorVar, esc });

/* ------------------------------------------------------------------ datos y memoria */
let fuente = window.DATA_HOSPITALES;
let ipcExtra = {};
let modelo = null;
const cache = new Map();
function rehacerModelo() {
  modelo = PE.modelo = D.preparar(fuente, window.DATA_IPC, ipcExtra);
  cache.clear();
}
function memo(clave, fn) {
  if (cache.has(clave)) return cache.get(clave);
  const r = fn();
  cache.set(clave, r);
  return r;
}
function claveModelo() {
  return [E.ent.join('+'), E.sal.join('+'), E.rts, E.orient, E.frontera, E.grupos.slice().sort().join(''), E.quiebres ? 1 : 0, E.atipicos ? 1 : 0].join('|');
}
const nivel = id => modelo.hosp[id].complejidad || 0;
const opcCal = () => ({ quiebres: E.quiebres, atipicos: E.atipicos });
function val(id, a, variable) { return D.valor(modelo, id, a, variable, opcCal()); }
function visible(id) { return E.region === 'todas' || String(modelo.hosp[id].region) === String(E.region); }
function nombre(id) { return modelo.hosp[id] ? modelo.hosp[id].nombre : id; }
function enAnalisis(id) { return E.grupos.includes(nivel(id)); }
// hospitales del análisis que tienen todas las variables pedidas en el año
function completos(a, vars) {
  return modelo.ids.filter(id => enAnalisis(id) && modelo.val[id][a] && vars.every(x => val(id, a, x) != null));
}
function conRegistro(a) { return modelo.ids.filter(id => enAnalisis(id) && modelo.val[id][a]); }
function gruposFrontera(ids) {
  if (E.frontera === 'unica') return [{ clave: 'todos', ids }];
  const out = [];
  [3, 2, 1].forEach(n => { const g = ids.filter(id => nivel(id) === n); if (g.length) out.push({ clave: n, ids: g }); });
  const sin = ids.filter(id => nivel(id) === 0);
  if (sin.length) out.push({ clave: 0, ids: sin, excluido: true });
  return out;
}
function geo(xs) {
  const v = xs.filter(x => x > 0 && isFinite(x));
  return v.length ? Math.exp(v.reduce((a, x) => a + Math.log(x), 0) / v.length) : null;
}
const mediana = D.mediana;
Object.assign(PE, { val, visible, nombre, nivel, completos, conRegistro, geo, mediana, enAnalisis });

/* ------------------------------------------------------------------ DEA por año */
function dea(a) {
  return memo('dea|' + a + '|' + claveModelo(), () => {
    const res = { anio: a, porId: {}, grupos: [], ids: [] };
    if (!E.ent.length || !E.sal.length) return res;
    const ids = completos(a, E.ent.concat(E.sal));
    gruposFrontera(ids).forEach(gr => {
      const nv = E.ent.length + E.sal.length;
      const info = { clave: gr.clave, n: gr.ids.length, excluido: !!gr.excluido, pocos: false, aviso: false };
      res.grupos.push(info);
      if (gr.excluido) return;
      if (gr.ids.length < nv + 1) { info.pocos = true; return; }
      info.aviso = gr.ids.length < 3 * nv;
      const X = gr.ids.map(id => E.ent.map(x => val(id, a, x)));
      const Y = gr.ids.map(id => E.sal.map(x => val(id, a, x)));
      const r = M.dea(X, Y, { rts: E.rts, orient: E.orient });
      gr.ids.forEach((id, i) => {
        const o = r[i];
        if (!o || !isFinite(o.puntaje)) return;
        const suma = o.pares.reduce((s, p) => s + p.lambda, 0) || 1;
        res.porId[id] = {
          id, puntaje: o.puntaje, grupo: gr.clave, n: gr.ids.length, frontera: o.puntaje > 1 - 1e-6,
          pares: o.pares.map(p => ({ id: gr.ids[p.j], lambda: p.lambda, peso: p.lambda / suma })).filter(p => p.id !== id),
          x: X[i], y: Y[i], metaX: o.metaX, metaY: o.metaY
        };
        res.ids.push(id);
      });
      const orden = gr.ids.filter(id => res.porId[id]).sort((p, q) => res.porId[q].puntaje - res.porId[p].puntaje);
      orden.forEach((id, k) => {
        const o = res.porId[id], prev = k ? res.porId[orden[k - 1]] : null;
        o.rango = prev && Math.abs(prev.puntaje - o.puntaje) < 1e-9 ? prev.rango : k + 1;
        o.nEval = orden.length;
      });
      info.nEval = orden.length;
      info.mediana = mediana(orden.map(id => res.porId[id].puntaje));
    });
    return res;
  });
}
// recursos que sobran (entradas) y producción que falta (productos) frente a la meta
function brecha(o) {
  const out = { dinero: 0, hayDinero: false, porEntrada: {}, porProducto: {} };
  E.ent.forEach((x, i) => {
    const d = Math.max(0, o.x[i] - o.metaX[i]);
    out.porEntrada[x] = { actual: o.x[i], meta: o.metaX[i], dif: d };
    if (D.MONETARIAS.includes(x)) { out.dinero += d; out.hayDinero = true; }
  });
  E.sal.forEach((x, r) => { out.porProducto[x] = { actual: o.y[r], meta: o.metaY[r], dif: Math.max(0, o.metaY[r] - o.y[r]) }; });
  return out;
}

/* ------------------------------------------------------------------ SFA */
function salidaSFA() { return E.sfaSalida && E.sal.includes(E.sfaSalida) ? E.sfaSalida : E.sal[0]; }
function sfa(a, salida) {
  salida = salida || salidaSFA();
  return memo('sfa|' + a + '|' + salida + '|' + claveModelo(), () => {
    const out = { porId: {}, grupos: [], salida };
    if (!E.ent.length || !salida) return out;
    const ids = completos(a, E.ent.concat([salida]));
    gruposFrontera(ids).forEach(gr => {
      const info = { clave: gr.clave, n: gr.ids.length, excluido: !!gr.excluido };
      out.grupos.push(info);
      if (gr.excluido) return;
      if (gr.ids.length < Math.max(15, E.ent.length + 6)) { info.pocos = true; return; }
      const yL = gr.ids.map(id => Math.log(val(id, a, salida)));
      const XL = gr.ids.map(id => E.ent.map(x => Math.log(val(id, a, x))));
      let r = null;
      try { r = M.sfa(yL, XL); } catch (e) { r = null; }
      if (!r || !r.te || r.te.some(v => !isFinite(v))) { info.fallo = true; return; }
      info.r = r;
      gr.ids.forEach((id, i) => { out.porId[id] = { te: r.te[i], grupo: gr.clave }; });
    });
    return out;
  });
}

/* ------------------------------------------------------------------ Malmquist */
function malmquist(a0, a1) {
  return memo('malm|' + a0 + '|' + a1 + '|' + claveModelo(), () => {
    const out = { a0, a1, porId: {}, grupos: [] };
    if (!E.ent.length || !E.sal.length || a0 === a1) return out;
    const vars = E.ent.concat(E.sal);
    const base = new Set(completos(a0, vars));
    const ids = completos(a1, vars).filter(id => base.has(id));
    gruposFrontera(ids).forEach(gr => {
      const info = { clave: gr.clave, n: gr.ids.length, excluido: !!gr.excluido };
      out.grupos.push(info);
      if (gr.excluido) return;
      if (gr.ids.length < vars.length + 1) { info.pocos = true; return; }
      const mat = (a, lista) => gr.ids.map(id => lista.map(x => val(id, a, x)));
      const r = M.malmquist(mat(a0, E.ent), mat(a0, E.sal), mat(a1, E.ent), mat(a1, E.sal));
      const ok = [];
      gr.ids.forEach((id, i) => {
        const o = r[i];
        if (o && isFinite(o.malmquist) && o.malmquist > 0 && isFinite(o.techch)) { out.porId[id] = Object.assign({ grupo: gr.clave }, o); ok.push(o); }
      });
      info.nOk = ok.length;
      info.m = geo(ok.map(o => o.malmquist));
      info.effch = geo(ok.map(o => o.effch));
      info.techch = geo(ok.map(o => o.techch));
    });
    return out;
  });
}
function aniosConDatos() { return modelo.anios.filter(a => dea(a).ids.length > 0); }
function anioAnterior(a) { const prev = aniosConDatos().filter(x => x < a); return prev.length ? prev[prev.length - 1] : null; }
// productividad acumulada: encadena los índices de años consecutivos con datos
function cadena() {
  return memo('cadena|' + claveModelo(), () => {
    const anios = aniosConDatos();
    const claves = E.frontera === 'unica' ? ['todos'] : [3, 2, 1].filter(n => E.grupos.includes(n));
    const series = {};
    claves.forEach(c => { series[c] = anios.length ? [{ x: anios[0], y: 1 }] : []; });
    // un tramo cuenta solo si el grupo tiene hospitales suficientes para la
    // frontera (tres por variable); si un tramo falla, la cadena se corta ahí
    const minimo = 3 * (E.ent.length + E.sal.length);
    for (let i = 1; i < anios.length; i++) {
      const m = malmquist(anios[i - 1], anios[i]);
      claves.forEach(c => {
        const g = m.grupos.find(q => q.clave === c);
        const prev = series[c][series[c].length - 1];
        const y = g && g.m && g.nOk >= minimo && prev && prev.y != null ? prev.y * g.m : null;
        series[c].push({ x: anios[i], y, n: g ? g.nOk : 0 });
      });
    }
    return { anios, series };
  });
}

/* ------------------------------------------------------------------ gasto por egreso GRD */
function gastoPorEgreso() {
  return memo('gasto|' + claveModelo(), () => {
    const claves = [3, 2, 1].filter(n => E.grupos.includes(n));
    const series = {};
    claves.forEach(c => {
      series[c] = modelo.anios.map(a => {
        const registros = modelo.ids.filter(id => nivel(id) === c && modelo.val[id][a]);
        const xs = registros.map(id => {
          const r = val(id, a, 'remuneraciones'), b = val(id, a, 'bienesyservicios'), g = val(id, a, 'grdxegresos');
          return r != null && b != null && g != null ? (r + b) / g : null;
        }).filter(x => x != null);
        // la mediana se muestra si la calculan al menos 5 hospitales y la mitad del grupo
        return { x: a, y: xs.length >= Math.max(5, 0.5 * registros.length) ? mediana(xs) : null, n: xs.length };
      });
    });
    return series;
  });
}

/* ------------------------------------------------------------------ determinantes */
const REGRESORES = ['indiceocupacional', 'indicerotacion', 'promediodiasestadia', 'letalidad', 'tamano', 'nivel', 'rm'];
function regresion(a) {
  const dep = E.detDep;
  const vars = E.detVars.filter(v => REGRESORES.includes(v));
  return memo('reg|' + a + '|' + dep + '|' + vars.join('+') + '|' + salidaSFA() + '|' + claveModelo(), () => {
    const base = dep === 'dea' ? dea(a).porId : sfa(a).porId;
    const ids = Object.keys(base);
    const filas = [], nombres = [];
    // columnas: continuas estandarizadas; nivel y región como indicadores 0/1
    const cols = [];
    vars.forEach(v => {
      if (v === 'nivel') {
        if (E.frontera === 'unica') [3, 2].filter(n => E.grupos.includes(n) && E.grupos.includes(1)).forEach(n => cols.push({ id: 'nivel' + n, tipo: 'ind', f: id => (nivel(id) === n ? 1 : 0) }));
      } else if (v === 'rm') cols.push({ id: 'rm', tipo: 'ind', f: id => (+modelo.hosp[id].region === 13 ? 1 : 0) });
      else if (v === 'tamano') cols.push({ id: 'tamano', tipo: 'cont', f: id => { const x = val(id, a, 'diascamadisponibles'); return x ? Math.log(x) : null; } });
      else cols.push({ id: v, tipo: 'cont', f: id => val(id, a, v) });
    });
    ids.forEach(id => {
      const fila = cols.map(c => c.f(id));
      if (fila.every(x => x != null && isFinite(x))) { filas.push(fila); nombres.push(id); }
    });
    const n = filas.length, k = cols.length + 1;
    const out = { n, k, cols, ids: nombres, dep };
    if (!cols.length) { out.sinVars = true; return out; }
    if (n < k + 5) { out.pocos = true; return out; }
    const medias = cols.map((c, j) => filas.reduce((s, f) => s + f[j], 0) / n);
    const des = cols.map((c, j) => Math.sqrt(filas.reduce((s, f) => s + (f[j] - medias[j]) ** 2, 0) / (n - 1)) || 1);
    const constantes = cols.filter((c, j) => filas.every(f => f[j] === filas[0][j])).map(c => c.id);
    if (constantes.length) { out.constantes = constantes; return out; }
    const X = filas.map(f => [1].concat(f.map((x, j) => (cols[j].tipo === 'cont' ? (x - medias[j]) / des[j] : x))));
    const y = nombres.map(id => (dep === 'dea' ? base[id].puntaje : base[id].te));
    const r = M.mco(y, X);
    if (!r) { out.singular = true; return out; }
    Object.assign(out, r, { medias, des, X, y, crudos: filas });
    return out;
  });
}

/* ------------------------------------------------------------------ grupos (PCA y k-medias) */
function agrupar(a) {
  const vars = E.grVars.slice();
  return memo('grupos|' + a + '|' + vars.join('+') + '|' + E.grK + '|' + claveModelo(), () => {
    const out = { vars };
    if (vars.length < 2) { out.pocasVars = true; return out; }
    const ids = modelo.ids.filter(id => enAnalisis(id) && modelo.val[id][a] && vars.every(x => val(id, a, x) != null));
    out.ids = ids;
    if (ids.length < 12) { out.pocos = true; return out; }
    const datos = ids.map(id => vars.map(x => (VOLUMEN.includes(x) ? Math.log(val(id, a, x)) : val(id, a, x))));
    const constantes = vars.filter((x, j) => datos.every(f => Math.abs(f[j] - datos[0][j]) < 1e-12));
    if (constantes.length) { out.constantes = constantes; return out; }
    const p = M.pca(datos);
    const Z = p.Z;
    out.siluetas = [];
    // de 2 a 5 grupos: el selector llega a 5 y la paleta validada tiene 5 colores (antes la silueta
    // podía elegir 6 y el sexto grupo quedaba sin color)
    for (let k = 2; k <= 5; k++) {
      const km = M.kmedias(Z, k, { reps: 25, semilla: 42 });
      out.siluetas.push({ k, s: M.silueta(Z, km.etiq), km });
    }
    const mejor = out.siluetas.reduce((b, s) => (s.s > b.s ? s : b), out.siluetas[0]);
    out.kAuto = mejor.k;
    out.k = E.grK || mejor.k;
    const elegido = out.siluetas.find(s => s.k === out.k);
    Object.assign(out, { pca: p, etiq: elegido.km.etiq, silueta: elegido.s, datos });
    return out;
  });
}
Object.assign(PE, { dea, brecha, sfa, salidaSFA, malmquist, aniosConDatos, anioAnterior, cadena, gastoPorEgreso, regresion, REGRESORES, agrupar });

/* ------------------------------------------------------------------ diagnóstico de años vacíos */
function motivosSinDatos(a) {
  const ids = conRegistro(a);
  return E.ent.concat(E.sal).map(x => {
    const conValor = ids.filter(id => val(id, a, x) != null).length;
    const quiebre = modelo.quiebre[x].has(a);
    return { x, conValor, quiebre, total: ids.length };
  }).filter(m => m.conValor < Math.max(3, m.total * 0.2));
}
PE.motivosSinDatos = motivosSinDatos;

/* ------------------------------------------------------------------ utilidades de página */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
PE.$ = $; PE.$$ = $$;
let temporizadorAviso = null;
function aviso(msg) {
  const el = $('#toast');
  const anfitrion = document.querySelector('dialog[open]') || document.body;
  if (el.parentNode !== anfitrion) anfitrion.appendChild(el);
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => el.classList.remove('on'), 4200);
}
function descargar(nombreArchivo, texto) {
  const blob = new Blob([texto], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombreArchivo;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
Object.assign(PE, { aviso, descargar });

/* ------------------------------------------------------------------ textos fijos de la página */
function aplicarIdioma() {
  document.documentElement.lang = E.lang;
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  $$('[data-i18n-ph]').forEach(el => { el.setAttribute('placeholder', t(el.dataset.i18nPh)); });
  $$('[data-i18n-title]').forEach(el => { el.setAttribute('title', t(el.dataset.i18nTitle)); });
  $$('.lang-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === E.lang)));
  document.title = t('app.titulo');
}

/* ------------------------------------------------------------------ filtros y «Ajustar el cálculo»
   La fila de filtros (año, complejidad, región) vale para todas las pestañas menos Datos. Las
   opciones que se tocan de vez en cuando (con quién se compara, tamaño, orientación, recursos,
   producción, calidad de datos) están en el cajón que abre «Ajustar el cálculo». */
function abrirDlg(dlg) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
function cerrarDlg(dlg) { if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); }
// un clic en el velo (fuera del cuadro) cierra el diálogo
function cerrarAlVelo(dlg) {
  dlg.addEventListener('click', e => {
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cerrarDlg(dlg);
  });
}
function construirModelo() {
  $('#chipsNivel').innerHTML = NIVELES.map(n =>
    `<button type="button" class="chip" data-n="${n}" style="--c:${COLOR_NIVEL[n]}"><span class="dot"></span><span data-i18n="nivelc.${CLAVE_NIVEL[n]}">${t('nivelc.' + CLAVE_NIVEL[n])}</span></button>`).join('');
  const check = (lista, id) => lista.map(x =>
    `<label class="check${x === 'quirofanos' || x === 'examenes' || x === 'consultas' ? ' aviso' : ''}"><input type="checkbox" value="${x}" data-lista="${id}"><span><span data-i18n="var.${x}">${t('var.' + x)}</span><small data-i18n="nota.${x}">${t('nota.' + x)}</small></span></label>`).join('');
  $('#chkEnt').innerHTML = check(ENTRADAS, 'ent');
  $('#chkSal').innerHTML = check(PRODUCTOS, 'sal');
  $('#chipsNivel').addEventListener('click', e => {
    const b = e.target.closest('.chip');
    if (!b) return;
    const n = +b.dataset.n;
    E.grupos = E.grupos.includes(n) ? E.grupos.filter(x => x !== n) : E.grupos.concat([n]);
    if (!E.grupos.length) { E.grupos = [n]; aviso(t('aviso.unNivel')); }
    actualizar();
  });
  $$('#chkEnt input, #chkSal input').forEach(inp => inp.addEventListener('change', () => {
    const lista = inp.dataset.lista;
    const orden = lista === 'ent' ? ENTRADAS : PRODUCTOS;
    let sel = $$(`#${lista === 'ent' ? 'chkEnt' : 'chkSal'} input:checked`).map(i => i.value);
    if (!sel.length) { inp.checked = true; sel = [inp.value]; aviso(t(lista === 'ent' ? 'aviso.unaEntrada' : 'aviso.unProducto')); }
    E[lista] = orden.filter(x => sel.includes(x));
    if (E.sfaSalida && !E.sal.includes(E.sfaSalida)) E.sfaSalida = null;
    actualizar();
  }));
  const seg = (id, campo) => $(id).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    E[campo] = b.dataset.v;
    actualizar();
  });
  seg('#segFrontera', 'frontera'); seg('#segRts', 'rts'); seg('#segOrient', 'orient');
  $('#selAnio').addEventListener('change', e => { E.anio = +e.target.value; actualizar(); });
  $('#selRegion').addEventListener('change', e => { E.region = e.target.value; actualizar({ soloVista: true }); });
  $('#selSfa').addEventListener('change', e => { E.sfaSalida = e.target.value === E.sal[0] ? null : e.target.value; actualizar(); });
  $('#chkQuiebres').addEventListener('change', e => { E.quiebres = e.target.checked; actualizar(); });
  $('#chkAtipicos').addEventListener('change', e => { E.atipicos = e.target.checked; actualizar(); });
  $('#btnRestablecer').addEventListener('click', () => {
    Object.assign(E, JSON.parse(JSON.stringify(PREDET)));
    actualizar();
    aviso(t('aviso.restablecido'));
    $('#btnModelo').focus();   // el enlace se oculta al volver al inicio: el foco pasa al botón vecino
  });
  const cajon = $('#modelo');
  $('#btnModelo').addEventListener('click', () => abrirDlg(cajon));
  $('#cerrarModelo').addEventListener('click', () => cerrarDlg(cajon));
  cerrarAlVelo(cajon);
  // en el teléfono los filtros se abren con un botón que resume lo elegido
  $('#filtrosTog').addEventListener('click', () => {
    const ab = !$('#filtros').classList.contains('abierto');
    $('#filtros').classList.toggle('abierto', ab);
    $('#filtrosTog').setAttribute('aria-expanded', String(ab));
  });
}
function sincronizarModelo() {
  $$('#chipsNivel .chip').forEach(b => b.setAttribute('aria-pressed', String(E.grupos.includes(+b.dataset.n))));
  $$('#chkEnt input').forEach(i => { i.checked = E.ent.includes(i.value); });
  $$('#chkSal input').forEach(i => { i.checked = E.sal.includes(i.value); });
  [['#segFrontera', 'frontera'], ['#segRts', 'rts'], ['#segOrient', 'orient']].forEach(([id, c]) =>
    $$(id + ' button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === E[c]))));
  $('#chkQuiebres').checked = E.quiebres;
  $('#chkAtipicos').checked = E.atipicos;
  // años: los que no tienen hospitales con todos los datos del cálculo lo dicen en la lista
  const vars = E.ent.concat(E.sal);
  if (!modelo.anios.includes(E.anio)) E.anio = modelo.anios[modelo.anios.length - 1];
  $('#selAnio').innerHTML = modelo.anios.slice().reverse().map(a =>
    `<option value="${a}"${a === E.anio ? ' selected' : ''}>${esc(completos(a, vars).length ? String(a) : t('modelo.anioSin', { a }))}</option>`).join('');
  const regiones = Object.keys(modelo.regiones).map(Number).sort((a, b) => a - b);
  const ordenNorteSur = [15, 1, 2, 3, 4, 5, 13, 6, 7, 16, 8, 9, 14, 10, 11, 12].filter(r => regiones.includes(r));
  $('#selRegion').innerHTML = `<option value="todas">${esc(t('modelo.regionTodas'))}</option>` +
    ordenNorteSur.map(r => `<option value="${r}"${String(r) === String(E.region) ? ' selected' : ''}>${esc(modelo.regiones[r])}</option>`).join('');
  // el segundo método (SFA) usa un solo producto: se elige solo si el cálculo tiene más de uno
  $('#campoSfa').hidden = E.sal.length < 2;
  $('#selSfa').innerHTML = E.sal.map(x => `<option value="${x}"${x === salidaSFA() ? ' selected' : ''}>${esc(t('varc.' + x))}</option>`).join('');
  sincronizarEstado();
}
// lo que cambia con cualquier filtro: la frase del cálculo, el resumen del teléfono y el enlace para volver al inicio
function sincronizarEstado() {
  $('#modeloFrase').innerHTML = resumenModelo();
  $('#filtrosResumen').textContent = t('fil.resumen', { a: E.anio, n: E.grupos.length, r: E.region === 'todas' ? t('fil.pais') : (modelo.regiones[E.region] || '') });
  $('#btnRestablecer').hidden = !modificado();
  medirCromo();
}
// ¿el cálculo o los filtros difieren de los iniciales?
function modificado() {
  const norm = (k, v) => JSON.stringify(k === 'grupos' ? v.slice().sort() : v);
  return Object.keys(PREDET).some(k => norm(k, E[k]) !== norm(k, PREDET[k]));
}
function resumenModelo() {
  return t('frase.modelo', {
    rts: t(E.rts === 'VRS' ? 'frase.vrs' : 'frase.crs'), or: t(E.orient === 'in' ? 'frase.in' : 'frase.out'),
    fr: t(E.frontera === 'grupo' ? 'frase.porNivel' : 'frase.unica'),
    ent: E.ent.map(x => t('varc.' + x)).join(', '), sal: E.sal.map(x => t('varc.' + x)).join(', '), a: E.anio
  });
}
PE.resumenModelo = resumenModelo;
PE.modificado = modificado;

/* ------------------------------------------------------------------ barras fijas
   La cabecera, las pestañas y los filtros quedan fijos arriba en pantallas anchas. Su alto real
   (los filtros pueden ocupar dos filas) se mide y se deja en variables CSS, que usan la columna
   del hospital y los saltos a secciones. En pantallas angostas solo quedan fijas las pestañas. */
function medirCromo() {
  const fija = el => (el && !el.hidden && getComputedStyle(el).position === 'sticky' ? el.offsetHeight : 0);
  const hTop = fija($('#top')), hTabs = fija($('#pestanas')), hFil = fija($('#filtros'));
  const r = document.documentElement.style;
  r.setProperty('--top-h', hTop + 'px');
  r.setProperty('--tabs-h', hTabs + 'px');
  r.setProperty('--cromo-h', (hTop + hTabs + hFil) + 'px');
}
const angosto = () => window.matchMedia('(max-width:1179px)').matches;
PE.angosto = angosto;

/* ------------------------------------------------------------------ pestañas */
const PESTANAS = ['resumen', 'eficiencia', 'productividad', 'comparar', 'determinantes', 'grupos', 'datos'];
function irA(tab, foco) {
  if (!PESTANAS.includes(tab)) tab = 'resumen';
  E.tab = tab;
  $$('.tab').forEach(b => {
    const on = b.dataset.tab === tab;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  $$('.vista').forEach(v => v.classList.toggle('activa', v.id === 'v-' + tab));
  // Datos describe la base completa: ahí no aplican los filtros ni el hospital elegido
  const sinFiltros = tab === 'datos';
  $('#filtros').hidden = sinFiltros;
  $('#hosp').hidden = sinFiltros;
  $('#cuerpo').classList.toggle('sin-hosp', sinFiltros);
  medirCromo();
  try { history.replaceState(null, '', '#' + tab); } catch (e) { /* file:// en algunos navegadores */ }
  dibujar();
  if (foco) { const v = $('#v-' + tab); v.setAttribute('tabindex', '-1'); v.focus({ preventScroll: true }); }
  window.scrollTo({ top: 0 });
}
PE.irA = irA;
// elegir un hospital: vale para todas las pestañas y no cambia de pestaña. Si el clic vino del
// contenido (un punto, una fila) y la columna del hospital está arriba (pantalla angosta), se muestra
function seleccionar(id, desdeContenido) {
  E.sel = id;
  dibujar();
  if (desdeContenido && PE.mostrarHosp) PE.mostrarHosp();
}
// desde Datos, donde no hay columna del hospital, elegir uno lleva a Eficiencia
function verFicha(id) { E.sel = id; irA('eficiencia'); }
PE.verFicha = verFicha; PE.seleccionar = seleccionar; PE.dibujar = () => dibujar();

function dibujar() {
  const v = PE.vistas && PE.vistas[E.tab];
  if (!v) return;
  try { v(); } catch (err) { console.error(err); }
  if (PE.pintarHosp) { try { PE.pintarHosp(); } catch (err) { console.error(err); } }
  sincronizarBuscador();
  // términos técnicos con su definición al pasar el mouse o con el teclado
  if (PE.marcarTerminos) ['v-' + E.tab, 'hosp', 'modelo'].forEach(id => PE.marcarTerminos(document.getElementById(id)));
}
// el buscador de la cabecera muestra siempre el hospital elegido (vacío si no hay), salvo mientras se escribe
function sincronizarBuscador() {
  const bh = document.getElementById('buscarHosp');
  if (bh && document.activeElement !== bh) bh.value = E.sel && modelo.hosp[E.sel] ? nombre(E.sel) : '';
}
PE.sincronizarBuscador = sincronizarBuscador;
let actualizando = false;
function actualizar(op) {
  if (actualizando) return;
  actualizando = true;
  try {
    if (!(op && op.soloVista)) sincronizarModelo(); else sincronizarEstado();
    if (E.sel && !modelo.hosp[E.sel]) E.sel = null;
    dibujar();
  } finally { actualizando = false; }
}
PE.actualizar = actualizar;

/* ------------------------------------------------------------------ datos nuevos (CSV) */
function cargarCSV(texto) {
  const lec = D.leerCSV(texto);
  if (lec.error) { aviso(t(lec.error === 'columnas' ? 'csv.errColumnas' : 'csv.errVacio')); return null; }
  if (!lec.filas.length) { aviso(t('csv.errFilas')); return null; }
  const r = D.fusionar(fuente, lec);
  fuente = r.fuente;
  rehacerModelo();
  if (r.anios.length) E.anio = Math.max(...r.anios);
  actualizar();
  return { agregadas: r.agregadas, reemplazadas: r.reemplazadas, anios: r.anios, nuevos: r.nuevos.length, malas: lec.malas, variables: lec.variables };
}
function fijarIPC(anio, tasa) {
  if (tasa == null || tasa === '' || !isFinite(+tasa)) delete ipcExtra[anio]; else ipcExtra[anio] = +tasa;
  rehacerModelo();
  actualizar();
}
function exportarDatos() {
  const cab = ['hospital_id', 'nombre', 'servicio_salud', 'region', 'complejidad', 'lat', 'lon', 'año'].concat(D.VARS).concat(['marcas']);
  const filas = [];
  modelo.ids.forEach(id => modelo.anios.forEach(a => {
    if (!modelo.val[id][a]) return;
    const h = modelo.hosp[id];
    const marcas = [];
    D.VARS.forEach(x => {
      if (modelo.quiebre[x].has(a) && modelo.val[id][a][x] != null) marcas.push(x + ':quiebre');
      if (modelo.atipico.has(id + '|' + a + '|' + x)) marcas.push(x + ':atipico');
    });
    filas.push([id, h.nombre, h.servicio || '', h.region == null ? '' : modelo.regiones[h.region] || h.region, h.complejidad || '', h.lat == null ? '' : h.lat, h.lon == null ? '' : h.lon, a]
      .concat(D.VARS.map(x => { const y = modelo.val[id][a][x]; return y == null ? '' : +y.toFixed(D.MONETARIAS.includes(x) ? 0 : 4); }))
      .concat([marcas.join('; ')]));
  }));
  descargar('panel-eficiencia-base-organizada.csv', D.aCSV(cab, filas));
}
// la base tal como viene del panel original (db/hospitals.csv), sin limpiar ni deflactar
function exportarOriginal() { descargar('panel-eficiencia-base-original.csv', D.aCSV(fuente.columnas, fuente.filas)); }
Object.assign(PE, { cargarCSV, fijarIPC, exportarDatos, exportarOriginal, ipcExtra: () => ipcExtra });

/* ------------------------------------------------------------------ arranque */
function iniciar() {
  try { const l = localStorage.getItem('pe-idioma'); if (l && window.I18N[l]) E.lang = l; } catch (e) { /* sin almacenamiento */ }
  rehacerModelo();
  aplicarIdioma();
  construirModelo();
  sincronizarModelo();
  // parte sin hospital elegido: lo elige la persona con el buscador de la cabecera o con un clic
  E.sel = null;
  $$('.tab').forEach(b => b.addEventListener('click', () => irA(b.dataset.tab)));
  // el pie lleva a las fuentes y descargas de la pestaña Datos
  $('#irFuentes').addEventListener('click', () => { irA('datos'); const f = document.getElementById('fuentes'); if (f) f.scrollIntoView({ block: 'start' }); });
  $('#pestanas').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = PESTANAS.indexOf(E.tab) + (e.key === 'ArrowRight' ? 1 : -1);
    const nueva = PESTANAS[(i + PESTANAS.length) % PESTANAS.length];
    irA(nueva);
    $(`.tab[data-tab="${nueva}"]`).focus();
  });
  $$('.lang-btn').forEach(b => b.addEventListener('click', () => {
    E.lang = b.dataset.lang;
    try { localStorage.setItem('pe-idioma', E.lang); } catch (e) { /* sin almacenamiento */ }
    aplicarIdioma();
    sincronizarModelo();
    dibujar();
  }));
  const ayuda = $('#ayuda');
  $('#btnAyuda').addEventListener('click', () => abrirDlg(ayuda));
  $('#cerrarAyuda').addEventListener('click', () => cerrarDlg(ayuda));
  cerrarAlVelo(ayuda);
  // las barras fijas se vuelven a medir cuando cambian de alto (los filtros pueden pasar a dos filas)
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(medirCromo);
    ['#top', '#pestanas', '#filtros'].forEach(q => ro.observe($(q)));
  }
  let tr = null;
  let anchoPrevio = window.innerWidth;
  window.addEventListener('resize', () => {
    medirCromo();
    clearTimeout(tr);
    tr = setTimeout(() => { if (Math.abs(window.innerWidth - anchoPrevio) > 8) { anchoPrevio = window.innerWidth; dibujar(); } }, 160);
  });
  const h = (location.hash || '').replace('#', '');
  irA(PESTANAS.includes(h) ? h : 'resumen');
}
PE.iniciar = iniciar;
document.addEventListener('DOMContentLoaded', iniciar);
})();
