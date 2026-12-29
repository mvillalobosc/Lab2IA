/* Módulo 1 · Inferencia filogenética
   1. Matriz     — taxones, caracteres, estados, aditividad, pesos, ccode.
   2. Búsqueda   — adición + rearreglos + ratchet, en Worker.
   3. Resultados — topologías, colapso, consensos, exportación, entrega al módulo 2.
*/
(function () {
'use strict';

/* ============================== utilidades ============================== */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (p, c) => `<svg viewBox="0 0 24 24" class="${c || ''}" aria-hidden="true" focusable="false">${p}</svg>`;
const SVGI = {
  expand: '<path d="M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  collapse: '<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  search: '<circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="2" fill="none"/><path d="m15 15 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  undo: '<path d="M9 4 3 10l6 6M4 10h10a6 6 0 0 1 6 6v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  redo: '<path d="m15 4 6 6-6 6m5-6H10a6 6 0 0 0-6 6v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  arrowL: '<path d="M19 12H5M11 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  dl: '<path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10" fill="none" stroke="currentColor" stroke-width="2"/>',
  check: '<path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5M12 8h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  warn: '<path d="M12 3.5 22 20H2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4M12 17h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  up: '<path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
};

/* Ayuda por control: un «?» que abre un panel corto. Sin esto no hay forma de
   saber qué hace cada parámetro. */
function qm(key) {
  return `<button class="qm" data-help="${key}" aria-label="${esc(t('help_a'))}: ${esc(t(key + '_l') || key)}">?</button>`;
}
let helpPop = null;
function closeHelp() { if (helpPop) { helpPop.remove(); helpPop = null; } }
function wireHelp(root) {
  $$('.qm', root || document).forEach(b => b.onclick = e => {
    e.stopPropagation();
    const open = helpPop && helpPop.dataset.k === b.dataset.help;
    closeHelp();
    if (open) return;
    helpPop = document.createElement('div');
    helpPop.className = 'helppop';
    helpPop.dataset.k = b.dataset.help;
    helpPop.setAttribute('role', 'tooltip');
    helpPop.innerHTML = `<div class="hp-t">${esc(t(b.dataset.help + '_l'))}</div><p>${t(b.dataset.help + '_h')}</p>`;
    document.body.appendChild(helpPop);
    const r = b.getBoundingClientRect();
    const w = Math.min(300, innerWidth - 24);
    helpPop.style.width = w + 'px';
    helpPop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left - w / 2 + r.width / 2)) + 'px';
    helpPop.style.top = (r.bottom + scrollY + 8) + 'px';
  });
}
addEventListener('click', closeHelp);
addEventListener('keydown', e => { if (e.key === 'Escape') closeHelp(); });

let toastWrap;
function toast(msg, warn = false) {
  if (!toastWrap) {
    toastWrap = document.createElement('div'); toastWrap.className = 'toast-wrap';
    toastWrap.setAttribute('role', 'status'); toastWrap.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastWrap);
  }
  const el = document.createElement('div'); el.className = 'toast';
  el.innerHTML = ic(warn ? SVGI.warn : SVGI.check) + '<span>' + esc(msg) + '</span>';
  if (toastWrap.lastElementChild?.textContent === el.textContent) toastWrap.lastElementChild.remove();
  while (toastWrap.childElementCount >= 2) toastWrap.firstElementChild.remove();
  toastWrap.appendChild(el);
  const raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame : (f => setTimeout(f, 16));
  raf(() => el.classList.add('on'));
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 250); }, warn ? 5200 : 2100);
}
async function copy(txt) {
  return PFUI.copy(txt,t('copied'),toast);
}
function download(name, content) {
  const b = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 4000);
  toast(t('dl_ok'));
}

/* ================================ estado ================================ */
const S = {
  lang: (() => { try {return localStorage.getItem('pf_lang') || (navigator.language || 'es').slice(0, 2).toLowerCase();} catch {return 'es';} })(),
  tab: 0,
  mx: null,            // { taxa:[], matrix:{tx->[tok]}, ordered:Set, inactive:Set, weights:{}, gapAsState, name }
  page: 0, perPage: 30, ccBase: 0, mxView: 'cells', mxq: '',
  cfg: { mode: 'SPR', replicates: 10, start: 'ras', ratchetIter: 5, ratchetFrac: .25, ratchetAmount: 2, hold: 100, seed: 1, weighting: 'equal', k: 3, fuse: true, threads: 0 },
  run: null,           // { worker, t0, phase, rep, best, archive }
  res: null
};
if (['es', 'en', 'pt'].indexOf(S.lang) < 0) S.lang = 'es';
const t = k => (I18N_INF[S.lang][k] != null ? I18N_INF[S.lang][k] : k);

/* ============================ modelo de matriz ============================ */
function emptyMx(name) {
  return { name: name || '—', taxa: [], matrix: Object.create(null), ordered: new Set(), inactive: new Set(),
           weights: {}, costs: {}, polymorphs:Object.create(null), gapAsState: false, cnames: [] };
}
/* Descripción de cada carácter (nombre y significado de sus estados), una
   cadena por columna; '' cuando no se ha registrado. Viaja en el proyecto y
   en los casos de ejemplo sale de examples/<caso>/characters.txt. */
/* Bloque cnames de TNT a partir de las descripciones: «Nombre: (0) a; (1) b»
   vuelve a «{c Nombre a b;». Los espacios pasan a guiones bajos y los
   caracteres sin descripción se omiten. */
function cnamesString(mx, notes) {
  if (!mx.cnames || !mx.cnames.some(Boolean)) return '';
  const lines = [];
  mx.cnames.forEach((d, c) => {
    if (!d) return;
    const {words,lossless} = PFImport.cnameEntry(d);
    lines.push(`{${c} ${words};`);
    // TNT lee cnames de forma normal. Conservar solo el texto que no puede
    // expresarse literalmente con sus separadores de palabras y de campos.
    if (!lossless) notes.push(`/* PF-CNAME-1 ${c} ${encodeURIComponent(JSON.stringify(d))} */\n`);
  });
  return 'cnames\n' + lines.join('\n') + '\n;\n';
}
function cname(mx, c) { return (mx.cnames && typeof mx.cnames[c] === 'string') ? mx.cnames[c] : ''; }
function cleanCname(v) { return String(v == null ? '' : v).replace(/[\x00-\x1f]+/g, ' ').trim(); }
function nChar(mx) { return mx.taxa.length ? mx.matrix[mx.taxa[0]].length : 0; }
function mxStats(mx) {
  const n = nChar(mx); let miss = 0, gaps = 0, poly = 0, cells = mx.taxa.length * n, maxSt = 0;
  const states = Array.from({length:n}, () => new Set());
  mx.taxa.forEach(tx => mx.matrix[tx].forEach((v,c) => {
    if (v === '?') miss++;
    else if (v === '-') gaps++;
    else { if (v.length > 1) poly++; for (const ch of v) { const d = parseInt(ch, 36); if (!isNaN(d)) { states[c].add(d); if (d + 1 > maxSt) maxSt = d + 1; } } }
  }));
  return { n, miss, gaps, poly, cells, maxSt, richness: states.reduce((k,st)=>Math.max(k,st.size),0) };
}
/* Emite en la misma base con la que se lee. */
/* Ancho de la matriz de costos de un carácter: hasta el mayor estado observado.
   Se dimensiona por los datos, no a ojo. */
function charK(mx, c) {
  let mx2 = 1;
  mx.taxa.forEach(tx => {
    const tok = mx.matrix[tx][c];
    if (tok === '?' || tok === '-') return;
    for (const ch of tok) { const d = parseInt(ch, 36); if (!isNaN(d) && d + 1 > mx2) mx2 = d + 1; }
  });
  return Math.max(2, mx2);
}
/* Matriz por defecto al pasar un carácter a Sankoff: costos uniformes, que es
   exactamente Fitch. Así el puntaje no cambia hasta que el usuario la edite. */
function defaultCost(k) {
  const M = [];
  for (let a = 0; a < k; a++) { M.push([]); for (let b = 0; b < k; b++) M[a].push(a === b ? 0 : 1); }
  return M;
}
function charType(mx, c) {
  if (mx.costs[c]) return 'sank';
  if (mx.ordered.has(c)) return 'ord';
  return 'fitch';
}
function setCharType(mx, c, ty) {
  delete mx.costs[c]; mx.ordered.delete(c);
  if (ty === 'ord') mx.ordered.add(c);
  else if (ty === 'sank') mx.costs[c] = defaultCost(charK(mx, c));
}

/* Reparto de caracteres por modelo: es lo que la búsqueda va a aplicar de
   verdad. Se calcula de la matriz, no se declara aparte. */
function charMix(mx) {
  const n = nChar(mx);
  let fitch = 0, ord = 0, sank = 0, off = 0;
  for (let c = 0; c < n; c++) {
    if (mx.inactive.has(c) || mx.weights[c] === 0) { off++; continue; }
    const ty = charType(mx, c);
    if (ty === 'sank') sank++; else if (ty === 'ord') ord++; else fitch++;
  }
  return { fitch: fitch, ord: ord, sank: sank, off: off, active: fitch + ord + sank };
}

function ccodeString(mx, base) {
  base = base == null ? S.ccBase : (base ? 1 : 0);
  const n = nChar(mx), parts = [];
  const ord = [...mx.ordered].sort((a, b) => a - b);
  const off = [...mx.inactive].sort((a, b) => a - b);
  const rng = arr => {
    const out = []; let i = 0;
    while (i < arr.length) { let j = i; while (j + 1 < arr.length && arr[j + 1] === arr[j] + 1) j++;
      out.push(i === j ? String(arr[i] + base) : (arr[i] + base) + '.' + (arr[j] + base)); i = j + 1; }
    return out.join(' ');
  };
  const span = base + '.' + (n - 1 + base);
  parts.push('- ' + span);          // todo no aditivo
  parts.push('/1 ' + span);         // todo peso 1
  parts.push('[ ' + span);          // todo activo
  if (ord.length) parts.push('+ ' + rng(ord));
  if (off.length) parts.push('] ' + rng(off));
  const byW = {};
  Object.keys(mx.weights).forEach(k => { const w = mx.weights[k]; if (w !== 1) (byW[w] = byW[w] || []).push(+k); });
  Object.keys(byW).forEach(w => parts.push('/' + w + ' ' + rng(byW[w].sort((a, b) => a - b))));
  return 'ccode ' + parts.join(' ') + ' ;';
}
function tntString(mx) {
  const n = nChar(mx), notes = [];
  const quote = tx => /^[A-Za-z_][A-Za-z_0-9.-]*$/.test(tx)&&!/^(ccode|proc)$/i.test(tx) ? tx : "'" + tx.replace(/'/g, "''") + "'";
  const w = mx.taxa.reduce((max,tx) => Math.max(max, quote(tx).length), 8) + 2;
  const rows = mx.taxa.map(tx => quote(tx).padEnd(w) + mx.matrix[tx].map(v => v.length > 1 ? '[' + v + ']' : v).join(''));
  return `xread\n'${mx.name.replace(/['\r\n]/g, ' ')} — PaleoForest'\n${n} ${mx.taxa.length}\n${rows.join('\n')}\n;\n${ccodeString(mx, 0)}\n${cnamesString(mx, notes)}proc/;\n${notes.join('')}`;
}
function loadTNT(raw, name) {
  const m = PFExchange.matrix(raw, S.lang, 0);
  if (!m || !m.taxa.length) throw new Error(t('mx_bad'));
  return makeMatrix({...m, name});
}
function applyCcode(mx, text, base) {
  const cc = PFImport.ccode(text, nChar(mx), base, S.lang);
  if (!cc) return false;
  mx.ordered = new Set(cc.ordered);
  mx.inactive = new Set(cc.inactive);
  mx.weights = {...cc.weights};
  // An explicit change to ordered takes precedence over a custom cost matrix.
  for (const c of mx.ordered) delete mx.costs[c];
  return true;
}
function makeMatrix(data, example = false) {
  const m = emptyMx(data.name);
  m.taxa = data.taxa.slice();
  for (const tx of m.taxa) m.matrix[tx] = data.matrix[tx].map(v => v.replace(/\s+/g, ''));
  for(const tx of m.taxa){
    const polys=data.polymorphs?.[tx];
    if(!polys)continue;
    const entries=Object.entries(polys).filter(([c,v])=>/^\d+$/.test(c)&&m.matrix[tx][+c]===v&&typeof v==='string'&&v.length>1);
    if(entries.length)m.polymorphs[tx]=Object.fromEntries(entries);
  }
  m.ordered = new Set(data.ordered || []);
  m.inactive = new Set(data.inactive || []);
  m.weights = {...data.weights};
  m.costs = data.costs ? JSON.parse(JSON.stringify(data.costs)) : {};
  m.gapAsState = !!data.gapAsState;
  m.cnames = Array.isArray(data.cnames) ? data.cnames.slice(0, nChar(m)).map(cleanCname) : [];
  m.isExample = example;
  m.exampleKey = example ? data.key : typeof data.exampleKey === 'string' ? data.exampleKey : null;
  return m;
}
function mxFromExample(D = window.PF_DATA) { return makeMatrix(D, true); }
const initialConfig = {...S.cfg};
const projectFormat = 'PaleoForest.inference';
function matrixData(mx) {
  return {...mx, ordered:[...mx.ordered], inactive:[...mx.inactive]};
}
function exportProject(config = S.cfg) {
  const data = {format:projectFormat, version:1, matrix:matrixData(S.mx), search:config, base:S.ccBase};
  download(fileStem() + '.inference.json', JSON.stringify(data));
}
function fileStem() { return (S.mx.name || 'matrix').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_'); }
function projectFromText(raw) {
  // Only accept valid rows and bounded settings; never inject file data into markup.
  const reject = () => { throw new Error(t('project_error')); };
  let d;
  try { d = JSON.parse(raw); } catch { reject(); }
  if (!d || d.format !== projectFormat || d.version !== 1 || !d.search || !d.matrix) reject();
  const m = d.matrix, cfg = d.search;
  if (!Array.isArray(m.taxa) || !m.taxa.length || new Set(m.taxa).size !== m.taxa.length ||
      typeof m.name !== 'string' || !m.matrix || typeof m.gapAsState !== 'boolean') reject();
  const n = m.matrix[m.taxa[0]]?.length;
  if (!n || !m.taxa.every(tx => typeof tx === 'string' && tx.trim() === tx && tx && !(tx in Object.prototype) && !/[\x00-\x1f]/.test(tx) &&
      Array.isArray(m.matrix[tx]) && m.matrix[tx].length === n && m.matrix[tx].every(v =>
        typeof v === 'string' && /^(?:[0-9a-v]+|[?-])$/i.test(v)))) reject();
  const idx = c => Number.isInteger(c) && c >= 0 && c < n;
  if (![m.ordered, m.inactive].every(a => Array.isArray(a) && a.every(idx))) reject();
  const valid = w => Number.isFinite(w) && w >= 0;
  const inBounds = k => String(+k) === k && idx(+k);
  if (!m.weights || !m.costs || !Object.keys(m.weights).every(k => inBounds(k) && valid(m.weights[k]))) reject();
  if (m.cnames != null && !(Array.isArray(m.cnames) && m.cnames.length <= n && m.cnames.every(v => typeof v === 'string'))) reject();
  const M = makeMatrix(m);
  for (const [k, costs] of Object.entries(M.costs)) {
    if (!inBounds(k) || M.ordered.has(+k) || !Array.isArray(costs) ||
        costs.length > 32 || costs.length < charK(M,+k) ||
        !costs.every((row, i) => Array.isArray(row) && row.length === costs.length &&
          row[i] === 0 && row.every(valid))) reject();
  }
  if (!['NNI','SPR','TBR'].includes(cfg.mode) || !['ras','nj','random'].includes(cfg.start) ||
      !['equal','iw'].includes(cfg.weighting) || typeof cfg.fuse !== 'boolean') reject();
  for (const [k,lo,hi] of [['replicates',1,500],['ratchetIter',0,200],['ratchetFrac',0.01,0.9],
    ['ratchetAmount',2,10],['hold',1,200000],['threads',0,64],['k',0.5,1000],['seed',0,4294967295]]) {
    if (!Number.isFinite(cfg[k]) || cfg[k] < lo || cfg[k] > hi ||
        (k === 'k' ? !Number.isInteger(2 * cfg[k]) : k !== 'ratchetFrac' && !Number.isInteger(cfg[k]))) reject();
  }
  return {mx:M, cfg:Object.fromEntries(Object.keys(initialConfig).map(k => [k,cfg[k]])), base:d.base === 1 ? 1 : 0};
}

/* Historial en memoria. Los resultados pertenecen a una matriz y una corrida concretas. */
const past = [], future = [];
let loadSeq = 0;
function setMatrix(mx, cfg = initialConfig, base = 0, notice = '') {
  if (S.run) return;
  loadSeq++;
  past.length = future.length = 0;
  Object.assign(S, {mx, notice, charTx:null, charQuery:"", charScored:!!mx?.exampleKey, wide:false, cfg:{...cfg}, tab:0, page:0, mxq:'', mxView:'cells', ccBase:base, res:null, mk:null});
  renderSteps(); render();
  if (mx) toast(t('mx_loaded'));
}
function snap() {
  const wrap = $('.mxwrap, #char-wrap');
  return {data:JSON.stringify(matrixData(S.mx)), page:S.page, q:S.mxq, view:S.mxView, charScored:S.charScored, charQuery:S.charQuery, charTx:S.charTx,
    x:wrap?.scrollLeft || 0, y:wrap?.scrollTop || 0};
}
function pushSnap(stack, snapshot) {
  stack.push(snapshot);
  // Cap at 50 changes and approximately 16 MiB of serialized text per stack.
  let bytes = 0;
  for (let i = stack.length - 1; i >= 0; --i) {
    bytes += stack[i].data.length * 2;
    if (i < stack.length - 1 && (bytes > 16 * 1024 * 1024 || stack.length - i > 50)) {
      stack.splice(0, i + 1); break;
    }
  }
}
function changed() {
  if (S.res) {
    S.res = S.mk = null;
    toast(t('stale'), true);
    // Keep the current step buttons in place while a cell loses focus on click.
    const results = $('#steps [data-i="2"]');
    if (results) { results.classList.add('lockd'); results.setAttribute('aria-disabled', 'true'); }
  }
  if ($('#undo')) $('#undo').disabled = !past.length;
  if ($('#redo')) $('#redo').disabled = !future.length;
}
function remember(before) {
  pushSnap(past, before);
  future.length = 0;
  changed();
}
function drawAt(pos) {
  render();
  const wrap = $('.mxwrap, #char-wrap');
  if (wrap) { wrap.scrollLeft = pos.x; wrap.scrollTop = pos.y; }
}
function edit(fn, redraw = true) {
  const before = snap();
  fn();
  remember(before);
  if (redraw) drawAt(before);
}
function restore(redo) {
  const stack = redo ? future : past;
  if (!stack.length) return;
  pushSnap(redo ? past : future, snap());
  const pos = stack.pop();
  Object.assign(S, {mx:makeMatrix(JSON.parse(pos.data)), page:pos.page, mxq:pos.q, mxView:pos.view, charScored:pos.charScored, charQuery:pos.charQuery, charTx:pos.charTx});
  changed(); drawAt(pos);
}
addEventListener('keydown', e => {
  if (!S.mx || S.tab !== 0 || costModal || S.run || PFTour.open || $('dialog[open]') ||
      e.target.matches('input, textarea, select') || !(e.ctrlKey || e.metaKey) || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key !== 'z' && key !== 'y') return;
  const td = e.target.closest('.mxtbl td');
  if (td && td.textContent !== S.mx.matrix[S.mx.taxa[+td.dataset.tx]][+td.dataset.c]) return;
  e.preventDefault(); restore(key === 'y' || e.shiftKey);
});
function importError(msg) {
  const target = $('#mx-error');
  if (!target) return toast(msg, true);
  target.textContent = msg;
  target.hidden = false;
}
function loadInputMatrix(mx,notice){
 PFExchange.attachLabels(mx,S.lang);
 const linked=PFExchange.match(mx,S.lang);
 if(!linked)return setMatrix(mx,initialConfig,0,notice);
 mx.exampleKey=linked.key;
 const matched=linked.name+' · '+linked.ref;
 setMatrix(mx,{...initialConfig,...PFSamples[linked.key].run.cfg,threads:1},0,[matched,notice].filter(Boolean).join(' · '));
}
async function readTNT(f) {
  const seq = ++loadSeq;
  const input = $('#file');
  if (input) input.value = '';
  try {
    const raw = await PFImport.text(f);
    if (seq !== loadSeq || S.mx) return;
    if (/^\s*#NEXUS\b/i.test(raw) || /\.nex(us)?$/i.test(f.name)) {
      const m=PFNexus.read(raw,S.lang);
      const mx=makeMatrix({...m,name:f.name.replace(/\.[^.]+$/,'')});
      const info=['NEXUS · STANDARD',...(m.warnings||[])].join(' · ');
      loadInputMatrix(mx,info);
    } else if (/\.json$/i.test(f.name) || raw.trimStart().startsWith('{')) {
      const p = projectFromText(raw);
      if(!p.mx.cnames.length)PFExchange.attachLabels(p.mx,S.lang);
      setMatrix(p.mx, p.cfg, p.base);
    } else {
      let notice = '';
      try { notice = await window.PFCases?.identify?.(raw, f) || ''; } catch { /* El lector TNT funciona sin el catálogo. */ }
      if (seq !== loadSeq || S.mx) return;
      let mx;
      try { mx = loadTNT(raw, f.name.replace(/\.[^.]+$/, '')); }
      catch (err) { return importError([notice, err.message || t('mx_bad')].filter(Boolean).join(' · ')); }
      loadInputMatrix(mx,notice);
    }
  } catch (err) {
    if (seq === loadSeq) importError(err.message || t('file_error'));
  }
}
window.PFEditor = {
  loadExample(D = window.PF_DATA) { setMatrix(mxFromExample(D), {...initialConfig, ...D.cfg}); },
  loadTNT(raw, name) {
    try { setMatrix(loadTNT(raw, name)); }
    catch (err) { importError(err.message || t('mx_bad')); }
  }
};
/* =============================== chrome =============================== */
function renderChrome() {
  const H = I18N_HUB[S.lang];
  $('#brand').innerHTML = `${logoSVG()}<div class="brand-txt"><div class="k">${esc(t('appName'))}</div><div class="s">${esc(t('appSub'))}</div></div>`;
  $('#langs').innerHTML =
    `<button class="helpbtn tourbtn" id="tourBtn" title="${esc(t('tour_hint'))}">${ic(SVGI.play)}<span>${esc(t('tour_start'))}</span></button>` +
    `<a class="helpbtn" href="index.html">${ic(SVGI.arrowL)}<span>${esc(H.backHub)}</span></a>` +
    ['es', 'en', 'pt'].map(l => `<button class="lang ${l === S.lang ? 'on' : ''}" data-lang="${l}" lang="${l}"
       aria-label="${esc(I18N[l]._flag)}" aria-pressed="${l === S.lang}">${FLAGS[l]}</button>`).join('');
  $$('#langs .lang').forEach(b => b.onclick = () => {
    S.lang = b.dataset.lang; try { localStorage.setItem('pf_lang', S.lang); } catch {}
    // la guía se relanza sola en el idioma nuevo; dejarla abierta la deja a medias
    PFTour.end();
    document.documentElement.lang = S.lang; renderChrome(); render();
  });
  $('#tourBtn').onclick = startTour;
  renderSteps();
  $('#foot').innerHTML = PFCite.footerHTML(S.lang);
  PFCite.wireFooter($('#foot'), txt => copy(txt));
}
function renderSteps() {
  $('#steps').innerHTML = I18N_INF[S.lang].tabs.map((s, i) => {
    const lock = (i === 1 && !S.mx) || (i === 2 && !S.res);
    return `<button class="step ${i === S.tab ? 'on' : ''} ${lock ? 'lockd' : ''}" data-i="${i}"
      aria-current="${i === S.tab ? 'step' : 'false'}" ${lock ? 'aria-disabled="true"' : ''}><span class="num" aria-hidden="true">${i + 1}</span>${esc(s)}</button>`;
  }).join('');
  $$('#steps .step').forEach(b => b.onclick = () => go(+b.dataset.i));
}
function go(i) {
  if (i === 1 && !S.mx) { toast(t('se_nomx')); return; }
  if (i === 2 && !S.res) {toast(t('re_none'), true); return;}
  S.tab = i; renderSteps(); render();
  try { scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
}

/* =============================== 1. matriz =============================== */
function focalTaxon(mx){
  return mx.taxa.includes(S.charTx)?S.charTx:PFCases.focal(mx);
}
const trChar=(es,en,pt)=>PFCases.pick(S.lang,es,en,pt);
function stateReading(mx,c,tx){return PFCases.readState(mx,c,tx,S.lang)}
function viewMatrix() {
  const M = S.mx;
  if (!M) return `
    <div class="wrap">
      <h2 class="vh">${esc(t('mx_h'))}</h2>
      <p class="lead" style="margin:22px 0 16px">${t('mx_p')}</p>
      <div class="card pad">
        <div class="drop" id="drop">
          <div style="font-weight:700;color:var(--usach-slate)">${esc(t('mx_drop'))}</div>
          <div style="font-size:12px;color:var(--muted);margin:8px 0">${esc(t('mx_or'))}</div>
          <button class="btn ghost" id="pick">${ic(SVGI.dl)}${esc(t('mx_load'))}</button>
          <input type="file" id="file" accept=".tnt,.txt,.nex,.nexus,.json" hidden>
        </div>
        <div id="mx-error" role="alert" hidden></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
          <button class="btn" id="ex">${ic(SVGI.play)}${esc(t('mx_example'))}</button>
          <button class="btn ghost" id="nw">${ic(SVGI.plus)}${esc(t('mx_new'))}</button>
        </div>
      </div>
    </div>`;

  const st = mxStats(M), n = st.n;
  const chars=S.mxView==='chars', selected=chars?focalTaxon(M):null;
  const selectedProfile=PFCases.profile(selected||focalTaxon(M),M);
  const normalize=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const query=chars?normalize(S.charQuery.trim()):'';
  const observed=chars?M.matrix[selected].filter(PFCases.observed).length:0;
  const scored=chars&&S.charScored&&observed>0;
  const indices=Array.from({length:n},(_,i)=>i).filter(i=>
    (!scored||PFCases.observed(M.matrix[selected][i]))&&(!query||normalize(cname(M,i)).includes(query)));

  const pages = Math.max(1, Math.ceil(indices.length / S.perPage));
  S.page = Math.min(S.page, pages - 1);
  const c0 = S.page * S.perPage, c1 = Math.min(n, c0 + S.perPage);
  const cols = indices.slice(c0,c1);

  const head = cols.map(c => {
    const cls = (M.inactive.has(c) ? 'off ' : '') + (M.ordered.has(c) ? 'ord' : '');
    const st = M.inactive.has(c) ? t('mx_inact') : t('mx_act');
    return `<th class="${cls}" data-c="${c}" scope="col" tabindex="0" role="columnheader"
      aria-label="${esc(t('mx_char'))} ${c + 1}, ${esc(st)}${cname(M,c) ? ', ' + esc(cname(M,c)) : ''}" title="${esc(t('mx_char'))} ${c + 1}${cname(M,c) ? ' · ' + esc(cname(M,c)) : ''}">${c + 1}</th>`;
  }).join('');
  const q = S.mxq.trim().toLowerCase();
  const rows = M.taxa.map((tx, i) => [tx, i]).filter(r => !q || normalize(r[0].replaceAll('_',' ')).includes(normalize(q.replaceAll('_',' '))));
  const taxonCell=tx=>{
    const c=PFCases.profile(tx,M), name=esc(tx.replaceAll('_',' '));
    return `<div class="taxon-tools"><button type="button" class="taxon-name" ${c?`data-read="${c.key}"`:'data-row-info'} aria-haspopup="dialog" title="${PFCases.see(S.lang)} · ${name}">${name}</button>
      <button type="button" class="tx-pencil" title="${esc(t('mx_rename'))}" aria-label="${esc(t('mx_rename'))} · ${name}">✎</button></div>`;
  };
  const body = S.mxView === 'cells' && rows.length ? rows.map(([tx, ti], ri) => `<tr>
      <th class="tx" data-tx="${ti}" scope="row">${taxonCell(tx)}</th>`+`
      ${cols.map(c => {
        const v = M.matrix[tx][c];
        const k = v === '?' ? 'q' : v === '-' ? 'g' : v.length > 1 ? 'p' : '';
        return `<td class="${k} ${M.inactive.has(c) ? 'off' : ''}" data-tx="${ti}" data-c="${c}"
          contenteditable="plaintext-only" tabindex="${!ri && c === c0 ? 0 : -1}" spellcheck="false" role="textbox" autocapitalize="off"
          aria-label="${esc(tx)}, ${esc(t('mx_char'))} ${c + 1}${cname(M,c) ? ', ' + esc(cname(M,c)) : ''}"${cname(M,c) ? ` title="${esc(cname(M,c))}"` : ''}>${esc(v)}</td>`;
      }).join('')}
    </tr>`).join('') : `<tr><td class="no-matches" colspan="${cols.length + 1}">${esc(t('no_match'))}</td></tr>`;

  const chRows = S.mxView !== 'chars' ? '' : cols.map(c => {
    const cs = charStates(M.matrix, c);
    const cov = Math.round(100 * (M.taxa.length - cs.missing - (M.gapAsState ? 0 : cs.gaps)) / M.taxa.length);
    return `<tr class="${M.inactive.has(c) ? 'off' : ''}" data-c="${c}">
      <td class="c1">${c + 1}</td>
      <td class="cn"><textarea class="cname" rows="2" data-c="${c}" placeholder="${esc(M.exampleKey?trChar('Sin descripción verificada','No verified description','Sem descrição verificada'):t('mx_desc_ph'))}" aria-label="${esc(t('mx_desc'))} ${c + 1}">${esc(cname(M,c))}</textarea>
        <div class="tx-reading" data-c="${c}">${esc(stateReading(M,c,selected))}</div></td>
      <td class="st">${cs.states.length ? esc(cs.states.join(' ')) : '<span class="c1">—</span>'}</td>
      <td>${cov}%</td>
      <td>${cs.poly || '<span class="c1">·</span>'}</td>
      <td><select class="tysel" data-c="${c}" aria-label="${esc(t('mx_type'))} ${c + 1}">
        <option value="fitch" ${charType(M, c) === 'fitch' ? 'selected' : ''}>${esc(t('ty_fitch'))}</option>
        <option value="ord" ${charType(M, c) === 'ord' ? 'selected' : ''}>${esc(t('ty_ord'))}</option>
        <option value="sank" ${charType(M, c) === 'sank' ? 'selected' : ''}>${esc(t('ty_sank'))}</option>
      </select>${charType(M, c) === 'sank' ? `<button class="toolbtn cmx" data-c="${c}" aria-label="${esc(t('mx_costs'))} ${c + 1}">${esc(t('mx_costs'))}</button>` : ''}</td>
      <td><input type="checkbox" class="ck-act" aria-label="${esc(t('mx_act'))} ${c + 1}" data-c="${c}" ${M.inactive.has(c) ? '' : 'checked'}></td>
      <td><input class="win" type="number" min="0" step="any" required aria-label="${esc(t('mx_w'))} ${c + 1}" data-c="${c}" value="${M.weights[c] == null ? 1 : M.weights[c]}"></td>
      <td><button class="toolbtn rm-char" data-c="${c}" aria-label="${esc(t('delete'))} · ${esc(t('mx_char'))} ${c+1}" ${n===1?'disabled':''}>${ic(SVGI.trash)}</button></td>
    </tr>`;
  }).join('');

  return `
  <div class="mx-title">
    <div><h2>${esc(t('mx_h'))}</h2>${M.name!==selectedProfile?.name?`<div class="mx-name">${esc(M.name)}</div>`:''}</div>
    ${PFCases.previewButton(selectedProfile,S.lang,true)}
    <div class="spacer"></div>
    <button class="toolbtn" id="mx-close">${esc(t('switch_matrix'))}</button>
    <button class="toolbtn" id="mx-save" title="${esc(t('project_tip'))}">${ic(SVGI.dl)}${esc(t('project'))}</button>
    <button class="btn" id="to-search">${esc(t('mx_search'))}${ic(SVGI.arrowR)}</button>
  </div>

    ${S.notice ? `<p class="mx-source" role="status">${esc(S.notice)}</p>` : ''}
    <div class="statrow" id="mx-stats"  style="margin-bottom:18px">
      <div class="stat"><div class="v">${M.taxa.length}</div><div class="l">${esc(t('mx_taxa'))}${qm('mx_taxa')}</div></div>
      <div class="stat"><div class="v">${n}</div><div class="l">${esc(t('mx_chars'))}${qm('mx_chars')}</div></div>
      <div class="stat"><div class="v">${st.richness}</div><div class="l">${esc(t('mx_states'))}${qm('mx_states')}</div></div>
      <div class="stat"><div class="v">${st.cells ? Math.round(100 * st.miss / st.cells) : 0}%</div><div class="l">${esc(t('mx_miss'))}${qm('mx_miss')}</div></div>
    </div>

    <div class="toolbar">
      <span class="kpi">${M.ordered.size} <b>${esc(t('mx_addc'))}</b></span>
      <span class="kpi">${M.inactive.size} <b>${esc(t('mx_inact'))}</b></span>
      <span class="kpi">${Object.keys(M.weights).filter(k => M.weights[k] !== 1).length} <b>${esc(t('mx_wt'))}</b></span>
      <div class="spacer"></div>
      <div class="seg" id="gapseg" role="group" aria-label="${esc(t('mx_gapmode'))}">
        <button data-g="0" class="${M.gapAsState ? '' : 'on'}" aria-pressed="${!M.gapAsState}">${esc(t('mx_gap_missing'))}</button>
        <button data-g="1" class="${M.gapAsState ? 'on' : ''}" aria-pressed="${M.gapAsState}">${esc(t('mx_gap_state'))}</button>
      </div>${qm('mx_gapmode')}
      <button class="toolbtn accent" id="mx-dl">${ic(SVGI.dl)}${esc(t('mx_export'))}</button>
      <button class="toolbtn" id="mx-nex">${ic(SVGI.dl)}Mesquite · .nex</button>
      <button class="toolbtn" id="mx-cc">${ic(SVGI.copy)}${esc(t('mx_exportcc'))}</button>
    </div>

    ${st.poly?`<p class="viewnote">${esc(t('sets_note'))}</p>`:''}
    ${M.gapAsState || Object.keys(M.costs).length ? `<p class="viewnote">${esc(t('warn_tnt'))}</p>` : ''}
    <div class="viewbar">
      <div class="seg mxseg" id="mx-view" role="tablist" aria-label="${esc(t('mx_h'))}">
        <button data-v="cells" id="mx-tab-cells" tabindex="${S.mxView==='cells'?0:-1}" aria-controls="mx-panel" class="${S.mxView === 'cells' ? 'on' : ''}" role="tab" aria-selected="${S.mxView === 'cells'}">${esc(t('mx_grid'))}</button>
        <button data-v="chars" id="mx-tab-chars" tabindex="${S.mxView==='chars'?0:-1}" aria-controls="mx-panel" class="${S.mxView === 'chars' ? 'on' : ''}" role="tab" aria-selected="${S.mxView === 'chars'}">${esc(t('mx_charpanel'))}</button>
      </div>
      ${qm(S.mxView === 'cells' ? 'mx_grid' : 'mx_charpanel')}
      <div class="mx-history">
        <button class="toolbtn" id="undo" ${past.length ? '' : 'disabled'} title="${esc(t('undo'))} (Ctrl+Z)">${ic(SVGI.undo)}${esc(t('undo'))}</button>
        <button class="toolbtn" id="redo" ${future.length ? '' : 'disabled'} title="${esc(t('redo'))} (Ctrl+Y)">${ic(SVGI.redo)}${esc(t('redo'))}</button>
      </div>
      <div class="spacer"></div>
      ${S.mxView === 'cells' ? `<div class="searchbox">
        ${ic(SVGI.search)}
        <input id="mx-q" type="search" value="${esc(S.mxq)}" placeholder="${esc(t('mx_find'))}" aria-label="${esc(t('mx_find'))}">
        <span id="mx-count" class="mono" aria-live="polite">${rows.length}/${M.taxa.length}</span>
      </div>` : ''}
      <form id="mx-goto">
        <label for="mx-number">${esc(t('jump'))}</label>
        <input id="mx-number" type="number" required min="1" max="${n}" value="${(cols[0]??0)+1}">
        <button class="toolbtn" type="submit">${esc(t('jump_go'))}</button>
      </form>
    </div>
    <p class="viewnote">${esc(t(S.mxView === 'cells' ? 'mx_grid_p' : 'mx_charpanel_p'))}</p>

    <div id="mx-panel" role="tabpanel" aria-labelledby="mx-tab-${S.mxView}">
    ${S.mxView === 'cells' ? `
    <div class="card pad">
      <div class="legend mxlegend">
        <span class="lg-item"><i class="lg-cell q">?</i>${esc(t('lg_miss'))}</span>
        <span class="lg-item"><i class="lg-cell g">-</i>${esc(t('lg_gap'))}</span>
        <span class="lg-item"><i class="lg-cell p">01</i>${esc(t('lg_poly'))}</span>
        <span class="lg-item"><i class="lg-cell ord">15</i>${esc(t('lg_ord'))}</span>
        <span class="lg-item"><i class="lg-cell off">7</i>${esc(t('lg_off'))}</span>${qm('mx_cell')}
      </div>
      <div class="mxpage">
        <button class="toolbtn" id="pg-prev" ${S.page === 0 ? 'disabled' : ''}>${ic(SVGI.arrowL)}${esc(t('mx_prev'))}</button>
        <span class="mono">${esc(t('mx_page'))} ${S.page + 1} ${esc(t('mx_of'))} ${pages} · ${esc(t('mx_char'))} ${c0 + 1}–${c1}</span>
        <button class="toolbtn" id="pg-next" ${S.page >= pages - 1 ? 'disabled' : ''}>${esc(t('mx_next'))}${ic(SVGI.arrowR)}</button>
        <div class="spacer"></div>
        <button class="toolbtn" id="add-tax">${ic(SVGI.plus)}${esc(t('mx_addtax'))}</button>
        <button class="toolbtn" id="add-char" >${ic(SVGI.plus)}${esc(t('mx_addchar'))}</button>
        <button class="toolbtn" id="mx-expand" aria-pressed="${!!S.wide}" title="${esc(t(S.wide ? 'shrink_grid' : 'expand_grid'))}">${ic(S.wide ? SVGI.collapse : SVGI.expand)}${esc(t(S.wide ? 'shrink_grid' : 'expand_grid'))}</button>
      </div>
      ${M.cnames.some(Boolean)?'<div id="cell-description" class="cell-description" aria-live="polite"></div>':''}
      <div class="mxwrap"><table class="mxtbl"><caption class="vh">${esc(t('mx_h'))}</caption><thead><tr><th class="tx" scope="col">${esc(t('mx_taxa'))}</th>${head}</tr></thead><tbody>${body}</tbody></table></div>
    </div>` : `
    <div class="card pad">
      <div class="char-options">
        <label>${trChar('Estado en','State in','Estado em')}
          <select id="char-taxon">${M.taxa.map((tx,i)=>`<option value="${i}"${tx===selected?' selected':''}>${esc(tx.replaceAll('_',' '))}</option>`).join('')}</select>
        </label>
        <label>${trChar('Buscar en las descripciones','Search descriptions','Pesquisar nas descrições')}
          <input type="search" id="char-search" value="${esc(S.charQuery)}" placeholder="${trChar('Nombre o estado','Name or state','Nome ou estado')}">
        </label>
      </div>
      <div class="char-display">
        <div class="seg" id="char-scope">
          <button data-scored="1" class="${scored?'on':''}" aria-pressed="${scored}" ${observed?'':'disabled'}>${trChar('Con dato','Scored','Com dado')} (${observed})</button>
          <button data-scored="0" class="${scored?'':'on'}" aria-pressed="${!scored}">${trChar('Todos','All','Todos')} (${n})</button>
        </div>
        <span class="char-coverage" aria-live="polite"></span>
        <button id="char-list" class="toolbtn" type="button">${ic(SVGI.dl)}${trChar('Lista completa','Full list','Lista completa')} · TXT</button>
      </div>
      <div class="mxpage">
        <button class="toolbtn" id="pg-prev" ${S.page === 0 ? 'disabled' : ''}>${ic(SVGI.arrowL)}${esc(t('mx_prev'))}</button>
        <span class="mono">${esc(t('mx_page'))} ${S.page+1} ${esc(t('mx_of'))} ${pages} · ${indices.length} ${esc(t('mx_charpanel'))}</span>
        <button class="toolbtn" id="pg-next" ${S.page >= pages - 1 ? 'disabled' : ''}>${esc(t('mx_next'))}${ic(SVGI.arrowR)}</button>
      </div>
      <div class="tbl-wrap" id="char-wrap" style="max-height:460px;overflow:auto">
        <table class="cetbl"><thead><tr>
          <th scope="col">#${qm('mx_num')}</th><th scope="col">${esc(t('mx_desc'))}${qm('mx_desc')}</th><th scope="col">${esc(t('mx_st'))}${qm('mx_st')}</th><th scope="col">${esc(t('mx_cov'))}${qm('mx_cov')}</th><th scope="col">${esc(t('mx_poly'))}${qm('mx_poly')}</th>
          <th scope="col">${esc(t('mx_type'))}${qm('mx_type')}</th><th scope="col">${esc(t('mx_act'))}${qm('mx_act')}</th><th scope="col">${esc(t('mx_w'))}${qm('mx_w')}</th><th scope="col"><span class="vh">${esc(t('delete'))}</span></th>
        </tr></thead><tbody>${chRows||`<tr><td colspan="9">${esc(t('no_match'))} ${scored?trChar('Prueba con «Todos».','Try “All”.','Tente «Todos».'):''}</td></tr>`}</tbody></table>
      </div>
      ${Object.keys(M.costs).length ? `<p class="viewnote" style="margin-top:12px">${esc(t('mx_sank_slow').replace('{n}', Object.keys(M.costs).length))}</p>` : ''}
      <div class="eyebrow" style="margin-top:20px">${esc(t('mx_ccode'))}${qm('mx_ccode')}</div>
      <p style="font-size:12.5px;color:var(--muted);margin-top:6px">${t('mx_ccode_p')}</p>
      <textarea class="pcin" id="cc-txt" rows="3" style="margin-top:8px" aria-label="ccode">${esc(ccodeString(M))}</textarea>
      <div style="display:flex;gap:9px;align-items:center;margin-top:8px;flex-wrap:wrap">
        <button class="toolbtn" id="cc-apply">${ic(SVGI.check)}${esc(t('mx_ccode_apply'))}</button>
        <span class="mono" style="font-size:11px;color:var(--muted)">${esc(t('mx_base'))}</span>
        <div class="seg" id="seg-base" role="group" aria-label="${esc(t('mx_base'))}">
          <button data-b="0" class="${S.ccBase === 0 ? 'on' : ''}" aria-pressed="${S.ccBase === 0}">0</button>
          <button data-b="1" class="${S.ccBase === 1 ? 'on' : ''}" aria-pressed="${S.ccBase === 1}">1</button>
        </div>
        ${qm('mx_base')}
      </div>
    </div>`}
    </div>

  `;
}

function wireMatrix() {
  const M = S.mx;
  if (!M) {
    const file = $('#file');
    $('#pick').onclick = () => file.click();
    file.onchange = e => { const f = e.target.files[0]; if (f) readTNT(f); };
    const dz = $('#drop');
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('hi'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('hi'); }));
    dz.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) readTNT(f); });
    $('#ex').onclick = () => setMatrix(mxFromExample());
    $('#nw').onclick = () => {
      const mx = emptyMx(t('new_name'));
      for (let i = 0; i < 4; i++) { const nm = 'Taxon_' + (i + 1); mx.taxa.push(nm); mx.matrix[nm] = new Array(10).fill('?'); }
      setMatrix(mx);
    };
    return;
  }

  $('#mx-close').onclick = () => {
    if ((past.length || S.res || !M.isExample) && !confirm(t('confirm_switch'))) return;
    setMatrix(null);
  };
  $('#mx-save').onclick = () => exportProject();
  $('#undo').onclick = () => restore(false);
  $('#redo').onclick = () => restore(true);
  const tabs=$$('#mx-view button');
  tabs.forEach((b,i) => {
    b.onclick=()=>{
      if (S.mxView===b.dataset.v) return;
      if(S.charQuery||S.charScored)S.page=0;
      S.charQuery=''; S.mxView = b.dataset.v; render();
      $('#mx-view [aria-selected="true"]').focus({preventScroll:true});
    };
    b.onkeydown=e=>{
      const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(!Number.isInteger(next)||e.altKey||e.metaKey||e.ctrlKey)return;
      e.preventDefault();tabs[next].click();
    };
  });
  $('#pg-prev').onclick = () => { S.page--; render(); };
  $('#pg-next').onclick = () => { S.page++; render(); };
  $('#mx-dl').onclick = () => download(fileStem()+'.tnt', tntString(M));
  $('#mx-nex').onclick=()=>download(fileStem()+'.nex', PFExchange.exportNexus(M));
  $('#mx-cc').onclick = () => copy(ccodeString(M));
  $('#mx-goto').onsubmit = e => {
    e.preventDefault();
    const c = +$('#mx-number').value-1;
    if (S.mxView === 'cells') {
      const first = visibleRows()[0];
      if (!first) { toast(t('no_match'), true); return; }
      focusCell(+first.cells[0].dataset.tx, c);
    } else {
      S.charQuery = ''; S.charScored=false; S.page = Math.floor(c / S.perPage);
      render();
      const row = $('#char-wrap tr[data-c="'+c+'"]');
      row.scrollIntoView({block:'center',inline:'nearest'});
      $('.tysel',row).focus({preventScroll:true});
    }
    $('#mx-number').value = c+1;
  };
  const qi = $('#mx-q');
  if (qi) {
    qi.oninput = () => {
      S.mxq = qi.value;
      const el = document.createElement('div');
      el.innerHTML = viewMatrix();
      const wrap = $('.mxwrap');
      wrap.replaceChildren($('.mxtbl',el));
      wrap.scrollTop = 0;
      $('#mx-count').textContent = $('#mx-count',el).textContent;
      wireCells();
    };
    qi.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); $('#mx-goto').requestSubmit(); }
    };
  }
  $('#to-search').onclick = () => go(1);
  $$('#gapseg button').forEach(b => b.onclick = () => {
    const next = b.dataset.g === '1';
    if (next !== M.gapAsState) edit(() => { M.gapAsState = next; });
  });
  if ($('#mx-expand')) $('#mx-expand').onclick = () => {
    S.wide = !S.wide;
    const grid = $('.mxwrap');
    const pos = {x:grid.scrollLeft,y:grid.scrollTop};
    drawAt(pos);
    if (S.wide) scrollTo(0,0);
    $('#mx-expand').focus({preventScroll:true});
    if (!S.wide) $('#mx-expand').scrollIntoView({block:'center'});
  };
  if ($('#add-tax')) $('#add-tax').onclick = () => editTaxon();
  if ($('#add-char')) $('#add-char').onclick = () => {
    edit(() => {
      M.taxa.forEach(tx => M.matrix[tx].push('?'));
      if (M.cnames.length) M.cnames.push('');
      S.page = Math.floor((nChar(M) - 1) / S.perPage);
    });
    const row = visibleRows()[0];
    if (row) focusCell(+row.cells[0].dataset.tx, nChar(M)-1);
  };
  wireCells();
  function describeCount(){
    const label=$('.char-coverage');
    if(label)label.textContent=M.cnames.filter(Boolean).length+' / '+nChar(M)+' '+trChar('con descripción','described','com descrição');
  }
  if($('#char-taxon')){
    describeCount();
    $('#char-taxon').onchange=e=>{
      S.charTx=M.taxa[+e.target.value];
      S.page=0;render();$('#char-taxon').focus({preventScroll:true});
    };
    $$('#char-scope button').forEach(b=>b.onclick=()=>{
      S.charScored=b.dataset.scored==='1';S.page=0;render();
      $('#char-scope button.on').focus({preventScroll:true});
    });
    $('#char-list').onclick=()=>{
      const tx=focalTaxon(M);
      const lines=M.matrix[tx].map((val,i)=>[i+1,cname(M,i),stateReading(M,i,tx)].join('\t'));
      download(tx.replace(/[^\w.-]+/g,'_')+'_characters.txt',
        '\uFEFF# '+tx+'\r\n'+['#',t('mx_desc'),trChar('Estado en','State in','Estado em')+' '+tx].join('\t')+'\r\n'+lines.join('\r\n')+'\r\n');
    };
    $('#char-search').oninput=e=>{
      const q=e.target, cursor=q.selectionStart;
      S.charQuery=q.value;S.page=0;render();
      const next=$('#char-search');next.focus({preventScroll:true});next.setSelectionRange(cursor,cursor);
    };
  }
  $$('.cname').forEach(i => i.onchange = () => {
    const c = +i.dataset.c, v = cleanCname(i.value);
    if (v === cname(M, c)) { i.value = v; return; }
    edit(() => { while (M.cnames.length < nChar(M)) M.cnames.push(''); M.cnames[c] = v; }, false);
    i.value = v;
    describeCount();
    i.nextElementSibling.textContent=stateReading(M,c,focalTaxon(M));
  });
  $$('.tysel').forEach(sel => sel.onchange = () => edit(() => setCharType(M, +sel.dataset.c, sel.value)));
  $$('.cmx').forEach(b => b.onclick = () => openCosts(+b.dataset.c));
  $$('.ck-act').forEach(b => b.onchange = () => toggleChar(+b.dataset.c));
  $$('.win').forEach(i => i.onchange = () => {
    const c = +i.dataset.c, w = +i.value;
    if (!i.checkValidity()) { toast(t('bad_weight'), true); i.value = M.weights[c] ?? 1; return; }
    if (w === (M.weights[c] ?? 1)) return;
    edit(() => { if (w === 1) delete M.weights[c]; else M.weights[c] = w; }, false);
    $('#cc-txt').value = ccodeString(M);
    $('.toolbar .kpi:nth-child(3)').firstChild.textContent = Object.keys(M.weights).length + ' ';
  });
  $$('.rm-char').forEach(b => b.onclick = () => {
    const c = +b.dataset.c;
    if (nChar(M) <= 1 || !confirm(t('remove_char').replace('{n}',c+1))) return;
    edit(() => {
      for (const tx of M.taxa) M.matrix[tx].splice(c,1);
      if (M.cnames.length > c) M.cnames.splice(c,1);
      const shift = i => i > c ? i-1 : i;
      for (const key of ['ordered','inactive']) M[key] = new Set([...M[key]].filter(i => i!==c).map(shift));
      for(const [tx,row] of Object.entries(M.polymorphs)){
        M.polymorphs[tx]=Object.fromEntries(Object.entries(row).filter(([k])=>+k!==c).map(([k,v])=>[shift(+k),v]));
      }
      for (const key of ['costs','weights']) {
        M[key] = Object.fromEntries(Object.entries(M[key]).filter(([k])=>+k!==c).map(([k,v])=>[shift(+k),v]));
      }
    });
  });
  if ($('#cc-apply')) $('#cc-apply').onclick = () => {
    try {
      const before = snap();
      if (!applyCcode(M, $('#cc-txt').value, S.ccBase)) return toast(t('mx_ccode_bad'), true);
      if (JSON.stringify(matrixData(M)) !== before.data) remember(before);
      toast(t('mx_ccode_ok')); drawAt(before);
    } catch (err) { toast(err.message || t('mx_ccode_bad'), true); }
  };
  $$('#seg-base button').forEach(b => b.onclick = () => { S.ccBase = +b.dataset.b; render(); });
}
function editTaxon(i) {
  const M = S.mx, add = i == null, old = M.taxa[i];
  const dialog = document.createElement('dialog');
  let seq = M.taxa.length + 1;
  while (M.matrix['Taxon_'+seq]) seq++;
  dialog.className = 'mx-dialog';
  dialog.setAttribute('aria-labelledby','mx-tx-title');
  dialog.innerHTML = `<form>
    <h3 id="mx-tx-title">${esc(t(add ? 'mx_addtax' : 'mx_rename'))}</h3>
    <label for="mx-tx-name">${esc(t('mx_newtax'))}</label>
    <input id="mx-tx-name" class="pcin" type="text" value="${esc(add ? 'Taxon_'+seq : old)}" required>
    <div class="mx-actions">
      ${add ? '' : `<button type="button" id="mx-tx-delete" class="toolbtn" ${M.taxa.length <= 1 ? 'disabled' : ''}>${ic(SVGI.trash)}${esc(t('delete'))}</button>`}
      <div class="spacer"></div>
      <button type="button" class="toolbtn" id="mx-cancel">${esc(t('cancel'))}</button>
      <button class="btn" type="submit">${esc(t('mx_ccode_apply'))}</button>
    </div></form>`;
  document.body.append(dialog);
  const input = $('input',dialog);
  dialog.onclose = () => dialog.remove();
  $('#mx-cancel',dialog).onclick = () => dialog.close();
  if (!add) $('#mx-tx-delete',dialog).onclick = () => {
    dialog.close();
    edit(() => { M.taxa.splice(i,1); delete M.matrix[old]; delete M.polymorphs[old]; S.mxq = ''; });
  };
  input.oninput = () => input.setCustomValidity('');
  $('form',dialog).onsubmit = e => {
    e.preventDefault();
    const nm = input.value.trim();
    if (!add && nm === old) return dialog.close();
    if (!nm || nm in Object.prototype || M.matrix[nm] || /[\x00-\x1f]/.test(nm)) {
      input.setCustomValidity(t('bad_name')); input.reportValidity(); return;
    }
    dialog.close();
    edit(() => {
      if (add) { M.matrix[nm] = new Array(nChar(M)).fill('?'); M.taxa.push(nm); }
      else { M.matrix[nm] = M.matrix[old]; delete M.matrix[old]; if(M.polymorphs[old]){M.polymorphs[nm]=M.polymorphs[old]; delete M.polymorphs[old]} M.taxa[i] = nm; }
      S.mxq = '';
    });
    focusCell(add ? M.taxa.length-1 : i, S.page*S.perPage);
  };
  dialog.showModal();
  input.select();
}
function toggleChar(c) {
  const M = S.mx;
  edit(() => { if (M.inactive.has(c)) M.inactive.delete(c); else M.inactive.add(c); });
}
function visibleRows() { return $$('.mxtbl tbody tr').filter(row => row.cells[0].hasAttribute('data-tx')); }
function focusCell(ti, c) {
  if (ti == null || c < 0 || c >= nChar(S.mx)) return;
  const page = Math.floor(c / S.perPage);
  if (page !== S.page) { S.page = page; render(); }
  const td = $('.mxtbl td[data-tx="'+ti+'"][data-c="'+c+'"]');
  if (!td) return;
  td.focus({preventScroll:true});
  td.scrollIntoView({block:'nearest',inline:'nearest'});
}
function cleanState(str) {
  const s = str.trim().replace(/^\[([0-9a-v\s]+)\]$/i, (_,v) => v.replace(/\s+/g,''));
  if (!s) return '?';
  if (/^[?-]$/.test(s)) return s;
  if (!/^[0-9a-v]+$/i.test(s)) return null;
  return [...new Set(s.toUpperCase())].join('');
}
function updateState(ti,c,v) {
  const M = S.mx;
  if(M.matrix[M.taxa[ti]][c]!==v)delete M.polymorphs[M.taxa[ti]]?.[c];
  M.matrix[M.taxa[ti]][c] = v;
  // Expand a user-defined cost matrix when a previously unseen state is added.
  const old = M.costs[c];
  if (!old) return;
  const k = charK(M, c);
  if (old.length >= k) return;
  M.costs[c] = defaultCost(k);
  old.forEach((row,a) => row.forEach((w,b) => { M.costs[c][a][b] = w; }));
}
function commitCell(td) {
  const M = S.mx, ti = +td.dataset.tx, c = +td.dataset.c, old = M.matrix[M.taxa[ti]][c];
  const raw = td.textContent;
  if (raw === old) return;
  const v = cleanState(raw);
  td.textContent = v || old;
  if (!v) { toast(t('invalid_state'),true); return; }
  if (v === old) return;
  edit(() => updateState(ti,c,v), false);
  showCellDescription(M.taxa[ti],c);
  td.classList.toggle('q', v === '?'); td.classList.toggle('g', v === '-'); td.classList.toggle('p', v.length>1);
  const st = mxStats(M), values = $$('#mx-stats .v');
  values[2].textContent = st.richness;
  values[3].textContent = Math.round(100 * st.miss / st.cells) + '%';
}
function pasteCells(e,td) {
  e.preventDefault();
  const text = e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n').replace(/\n$/,'');
  const grid = text.split('\n').map(line => line.split('\t').map(cleanState));
  const shown = visibleRows(), start = shown.indexOf(td.parentNode), col = +td.dataset.c;
  if (start < 0 || start + grid.length > shown.length || col + grid[0].length > nChar(S.mx) ||
      !grid.every(row => row.length === grid[0].length)) return toast(t('paste_error'),true);
  if (grid.some(row => row.some(v => !v))) return toast(t('invalid_state'),true);
  const rows = shown.slice(start,start+grid.length).map(tr => +tr.cells[0].dataset.tx);
  if (grid.length === 1 && grid[0].length === 1) {
    td.textContent = grid[0][0];
    commitCell(td); selectState(td); return;
  }
  td.textContent = S.mx.matrix[S.mx.taxa[rows[0]]][col];
  edit(() => {
    grid.forEach((row,i) => row.forEach((v,j) => updateState(rows[i],col+j,v)));
  });
  focusCell(rows[0],col);
  toast(t('paste_ok') + ' · ' + (rows.length*grid[0].length));
}
function selectState(td) {
  const range = document.createRange();
  range.selectNodeContents(td);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}
function showCellDescription(tx,c){
  const box=$('#cell-description');
  if(!box)return;
  const title=document.createElement('strong'), desc=document.createElement('span'), state=document.createElement('span');
  title.textContent=t('mx_char')+' '+(c+1);
  desc.textContent=cname(S.mx,c)||trChar('Sin descripción','No description','Sem descrição');
  state.textContent=tx.replaceAll('_',' ')+' · '+stateReading(S.mx,c,tx);
  box.replaceChildren(title,desc,state);
}
function wireCells() {
  const table = $('.mxtbl');
  if (!table) return;
  const first=table.querySelector('th[data-c]');
  if(first)showCellDescription(focalTaxon(S.mx),+first.dataset.c);
  for (const th of $$('th[data-tx], th[data-c]',table)) {
    if(th.dataset.tx!=null){
      const i=+th.dataset.tx, btn=th.querySelector('.taxon-name');
      th.querySelector('.tx-pencil').onclick=()=>editTaxon(i);
      if(!btn.dataset.read)btn.onclick=()=>PFCases.readRow(S.mx,S.mx.taxa[i],S.lang);
      th.onclick=e=>{if(!e.target.closest('button'))btn.click()};
      continue;
    }
    th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); th.click(); } };
    th.onclick = () => toggleChar(+th.dataset.c);
  }
  // Delegation keeps keyboard navigation and pasted ranges cheap on large matrices.
  table.addEventListener('focusin',e => {
    const td = e.target.closest('td[contenteditable]');
    if (!td) return;
    const old = $('td[tabindex="0"]', table); if (old) old.tabIndex = -1;
    td.tabIndex = 0;
    selectState(td);
    $('#mx-number').value = +td.dataset.c + 1;
    showCellDescription(S.mx.taxa[+td.dataset.tx],+td.dataset.c);
  });
  table.addEventListener('focusout',e => {
    if (e.target.matches('td[contenteditable]') && table.isConnected) commitCell(e.target);
  });
  table.onclick = e => { if (e.target.matches('td[contenteditable]') && e.detail === 1) selectState(e.target); };
  table.onpaste = e => { if (e.target.matches('td[contenteditable]')) pasteCells(e,e.target); };
  table.ondrop = e => e.preventDefault();
  table.onkeydown = e => {
    const td = e.target;
    if (!td.matches('td[contenteditable]') || e.isComposing) return;
    const ti = +td.dataset.tx, c = +td.dataset.c;
    if (e.key === 'Escape') {
      e.preventDefault();
      td.textContent = S.mx.matrix[S.mx.taxa[ti]][c];
      td.blur(); return;
    }
    if (!['Enter','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Tab'].includes(e.key) ||
        e.ctrlKey || e.metaKey || e.altKey) return;
    let col = c;
    const rows = visibleRows();
    let row = rows.indexOf(td.parentElement);
    if (e.key === 'Enter') row += e.shiftKey ? -1 : 1;
    else if (e.key === 'ArrowDown') row++;
    else if (e.key === 'ArrowUp') row--;
    else if (e.key === 'Tab') {
      col += e.shiftKey ? -1 : 1;
      if (col >= nChar(S.mx)) { row++; col=0; }
      if (col < 0) { row--; col=nChar(S.mx)-1; }
      if (!rows[row]) return;
    } else col += e.key === 'ArrowLeft' ? -1 : 1;
    e.preventDefault();
    if (!rows[row] || col < 0 || col >= nChar(S.mx)) { commitCell(td); selectState(td); return; }
    td.blur();
    focusCell(+rows[row].cells[0].dataset.tx, col);
  };
}

/* Editor de la matriz de costos: C[i][j] = lo que cuesta pasar del estado i al j.
   La diagonal es 0 y no se toca. */
let costModal = null;
function openCosts(c) {
  const M = S.mx, C = M.costs[c];
  const k = C.length;
  closeCosts();
  costModal = document.createElement('div');
  costModal.className = 'loadscrim on';
  costModal.setAttribute('role', 'dialog');
  costModal.setAttribute('aria-modal', 'true');
  costModal.setAttribute('aria-label', t('mx_costs') + ' ' + (c + 1));
  let grid = '<table class="costtbl"><thead><tr><th></th>';
  for (let b = 0; b < k; b++) grid += `<th scope="col">${b}</th>`;
  grid += '</tr></thead><tbody>';
  for (let a = 0; a < k; a++) {
    grid += `<tr><th scope="row">${a}</th>`;
    for (let b = 0; b < k; b++) {
      grid += a === b
        ? '<td class="diag">0</td>'
        : `<td><input type="number" min="0" step="any" required data-a="${a}" data-b="${b}" value="${C[a][b]}"
             aria-label="${a} → ${b}"></td>`;
    }
    grid += '</tr>';
  }
  grid += '</tbody></table>';
  costModal.innerHTML = `<div class="loadcard costcard">
      <div class="hp-t">${esc(t('mx_costs'))} · ${esc(t('mx_char'))} ${c + 1}</div>
      <p class="costp">${esc(t('mx_costs_p'))}</p>
      <div class="mx-cost-body">${grid}</div>
      <div class="costbtns">
        <button class="toolbtn" data-preset="flat">${esc(t('cost_flat'))}</button>
        <button class="toolbtn" data-preset="lin">${esc(t('cost_lin'))}</button>
        <div class="spacer"></div>
        <button class="toolbtn" id="cost-cancel">${esc(t('cancel'))}</button>
        <button class="btn" id="cost-ok">${esc(t('mx_ccode_apply'))}</button>
      </div>
    </div>`;
  document.body.appendChild(costModal);
  const inputs = $$('input',costModal);
  $$('[data-preset]', costModal).forEach(b => b.onclick = () => {
    for (const i of inputs) i.value = b.dataset.preset === 'flat' ? 1 : Math.abs(+i.dataset.a - +i.dataset.b);
  });
  $('#cost-ok', costModal).onclick = () => {
    const bad = inputs.find(i => !i.checkValidity());
    if (bad) { bad.reportValidity(); return; }
    closeCosts();
    if (inputs.some(i => +i.value !== C[+i.dataset.a][+i.dataset.b])) {
      edit(() => { for (const i of inputs) C[+i.dataset.a][+i.dataset.b] = +i.value; });
    }
  };
  $('#cost-cancel',costModal).onclick = closeCosts;
  costModal.addEventListener('keydown', e => { if (e.key === 'Escape') closeCosts(); });
  costModal.addEventListener('click', e => { if (e.target === costModal) closeCosts(); });
  $('#main').inert = true;
  try { $('#cost-ok', costModal).focus(); } catch (e) {}
}
function closeCosts() { if (costModal) { costModal.remove(); costModal = null; $('#main').inert = false; } }

/* ============================== 2. búsqueda ============================== */
function viewSearch() {
  const C = S.cfg;
  const mix = charMix(S.mx);
  return `
  <div class="mx-title">
      <div><h2>${esc(t('se_h'))}</h2><div class="mx-name">${esc(S.mx.name)}</div></div>
      <div class="spacer"></div>
      <button class="toolbtn" id="mx-back">${ic(SVGI.arrowL)}${esc(t('back_search'))}</button>
      <button class="toolbtn" id="mx-save" title="${esc(t('project_tip'))}">${ic(SVGI.dl)}${esc(t('project'))}</button>
  </div>
  <p class="lead" style="margin-bottom:18px">${esc(t('se_p'))}</p>

    <div class="grid g2">
      <div class="card pad">
        <div class="eyebrow">${esc(t('se_crit'))}${qm('se_crit')}</div>
        <div class="critbox">
          <div class="crit-h">${esc(t('se_crit_name'))}${C.weighting === 'iw' ? ` <span class="crit-k">k = ${C.k}</span>` : ''}</div>
          <p class="crit-p">${esc(t('se_crit_p'))}</p>
          <div class="cfgrow" style="margin:12px 0 4px">
            <label>${esc(t('se_wt'))}${qm('se_wt')}</label>
            <div class="seg" id="seg-wt">
              <button data-v="equal" class="${C.weighting === 'equal' ? 'on' : ''}">${esc(t(Object.values(S.mx.weights).some(w=>w>0 && w!==1) ? 'se_declared' : 'se_wt_eq'))}</button>
              <button data-v="iw" ${mix.sank?"disabled":""} class="${C.weighting === 'iw' ? 'on' : ''}">${esc(t('se_wt_iw'))}</button>
            </div>
          </div>
          ${C.weighting === 'iw' ? `
          <div class="cfgrow" style="margin:0 0 10px">
            <label>${esc(t('se_k'))}${qm('se_k')}</label>
            <input type="number" class="pcin num" id="c-k" aria-label="${esc(t('se_k'))}" min="0.5" max="1000" step="0.5" value="${C.k}">
          </div>
          <p class="viewnote" style="margin:0 0 8px">${esc(t('se_iw_slow'))}</p>` : ''}
          ${mix.sank?`<p class="viewnote">${PFCases.pick(S.lang,'Sankoff requiere pesos iguales o declarados. Para elegir pesos implícitos, desactiva los caracteres Sankoff.','Sankoff requires equal or declared weights. Disable Sankoff characters to use implied weights.','Sankoff exige pesos iguais ou declarados. Desative os caracteres Sankoff para usar pesos implícitos.')}</p>`:C.weighting==='iw'&&Object.values(S.mx.weights).some(w=>w>0&&w!==1)?`<p class="viewnote">${PFCases.pick(S.lang,'Con pesos implícitos, cada carácter activo con peso positivo aporta una vez a la inaptitud.','With implied weights, each active character with positive weight contributes once to the total misfit.','Com pesos implícitos, cada caráter ativo com peso positivo contribui uma vez para a inaptidão.')}</p>`:''}
          <div class="critrows">
            <div class="critrow"><i class="cd f"></i><span>${esc(t('ty_fitch'))} <b class="mono">(Fitch)</b></span><b>${mix.fitch}</b></div>
            <div class="critrow"><i class="cd o"></i><span>${esc(t('ty_ord'))} <b class="mono">(Wagner)</b></span><b>${mix.ord}</b></div>
            <div class="critrow ${mix.sank ? '' : 'nil'}"><i class="cd s"></i><span>${esc(t('ty_sank'))} <b class="mono">(${esc(t('mx_costs'))})</b></span><b>${mix.sank}</b></div>
            <div class="critrow ${mix.off ? '' : 'nil'}"><i class="cd x"></i><span>${esc(t('mx_inact'))}</span><b>${mix.off}</b></div>
          </div>
          <button class="toolbtn" id="crit-edit">${ic(SVGI.arrowL)}${esc(t('se_crit_edit'))}</button>
        </div>

        <div class="eyebrow" style="margin-top:20px">${esc(t('se_start'))}</div>
        <div class="cfgrow">
          <label>${esc(t('se_startmode'))}${qm('se_startmode')}</label>
          <div class="seg" id="seg-start">
            <button data-v="ras" class="${C.start === 'ras' ? 'on' : ''}">${esc(t('se_ras'))}</button>
            <button data-v="nj" class="${C.start === 'nj' ? 'on' : ''}">${esc(t('se_nj'))}</button>
            <button data-v="random" class="${C.start === 'random' ? 'on' : ''}">${esc(t('se_rand'))}</button>
          </div>
        </div>
        <div class="cfgrow"><label>${esc(t('se_reps'))}${qm('se_reps')}</label>
          <input type="number" class="pcin num" id="c-reps" aria-label="${esc(t('se_reps'))}" min="1" max="500" value="${C.replicates}"></div>

        <div class="eyebrow" style="margin-top:20px">${esc(t('se_swap'))}</div>
        <div class="cfgrow">
          <label>${esc(t('se_mode'))}${qm('se_mode')}</label>
          <div class="seg" id="seg-mode">
            <button data-v="NNI" class="${C.mode === 'NNI' ? 'on' : ''}">NNI</button>
            <button data-v="SPR" class="${C.mode === 'SPR' ? 'on' : ''}">SPR</button>
            <button data-v="TBR" class="${C.mode === 'TBR' ? 'on' : ''}">TBR</button>
          </div>
        </div>

        <div class="cfgrow" style="margin-top:20px">
          <label>${esc(t('se_fuse'))}${qm('se_fuse')}</label>
          <label class="chk"><input type="checkbox" id="c-fuse" ${C.fuse ? 'checked' : ''}> ${esc(t('se_fuse_on'))}</label>
        </div>

        <div class="eyebrow" style="margin-top:20px">${esc(t('se_ratchet'))}</div>
        <div class="cfgrow"><label>${esc(t('se_ratiter'))}${qm('se_ratiter')}</label><input type="number" class="pcin num" id="c-rit" aria-label="${esc(t('se_ratiter'))}" min="0" max="200" value="${C.ratchetIter}"></div>
        <div class="cfgrow"><label>${esc(t('se_ratfrac'))}${qm('se_ratfrac')}</label><input type="number" class="pcin num" id="c-rfr" aria-label="${esc(t('se_ratfrac'))}" min="1" max="90" value="${Math.round(C.ratchetFrac * 100)}"></div>
        <div class="cfgrow"><label>${esc(t('se_ratamt'))}${qm('se_ratamt')}</label><input type="number" class="pcin num" id="c-ram" aria-label="${esc(t('se_ratamt'))}" min="2" max="10" value="${C.ratchetAmount}"></div>
      </div>

      <div class="card pad">
        <div class="eyebrow">${esc(t('se_out'))}</div>
        <div class="cfgrow"><label>${esc(t('se_hold'))}${qm('se_hold')}</label>
          <input type="number" class="pcin num" id="c-hold" aria-label="${esc(t('se_hold'))}" min="1" max="200000" step="1" value="${C.hold}"></div>

        <div class="cfgrow"><label>${esc(t('se_threads'))}${qm('se_threads')}</label>
          <input type="number" class="pcin num" id="c-th" aria-label="${esc(t('se_threads'))}" min="0" max="64" step="1" value="${C.threads}"
                 placeholder="0" title="${esc(t('se_threads_auto'))}"></div>
        <div class="cfgrow"><label>${esc(t('se_seed'))}${qm('se_seed')}</label>
          <input type="number" class="pcin num" id="c-seed" aria-label="${esc(t('se_seed'))}" min="0" max="4294967295" step="1" value="${C.seed}"></div>

        <div class="statrow" style="grid-template-columns:1fr 1fr;margin-top:20px">
          <div class="stat"><div class="v">${S.mx.taxa.length}</div><div class="l">${esc(t('mx_taxa'))}</div></div>
          <div class="stat"><div class="v">${mix.active}</div><div class="l">${esc(t('mx_chars'))}${qm('mx_chars')}</div></div>
        </div>

        <div style="margin-top:20px">
          <button class="btn" id="run" ${mix.sank && C.weighting==="iw"?"disabled":""}>${ic(SVGI.play)}${esc(t('se_run'))}</button>
          <p class="runnote">${esc(t('se_slow'))}</p>
        </div>
      </div>
    </div>
  </div>`;
}
function wireSearch() {
  const C = S.cfg;
  $$('#seg-start button').forEach(b => b.onclick = () => { C.start = b.dataset.v; render(); });
  $$('#seg-mode button').forEach(b => b.onclick = () => { C.mode = b.dataset.v; render(); });
  const num = (id, k, f) => {
    const e = $(id); if (!e) return;
    e.required = true;
    const label = e.closest('.cfgrow').querySelector('label');
    if (label) label.htmlFor = e.id;
    e.oninput = () => {
      if (!e.checkValidity()) return;
      C[k] = f ? f(+e.value) : +e.value;
      if (k === 'k') $('.crit-k').textContent = 'k = '+C.k;
    };
  };
  const valid = () => {
    const bad = $$('#main input[type="number"]').find(i => !i.checkValidity());
    if (!bad) return true;
    bad.reportValidity();
    return false;
  };
  $('#mx-back').onclick = () => go(0);
  $('#mx-save').onclick = () => { if (valid()) exportProject(); };
  num('#c-th','threads'); num('#c-k', 'k');
  num('#c-reps', 'replicates'); num('#c-rit', 'ratchetIter'); num('#c-rfr', 'ratchetFrac', v => v / 100);
  num('#c-ram', 'ratchetAmount'); num('#c-hold', 'hold'); num('#c-seed', 'seed');
  $$('#seg-wt button').forEach(b => b.onclick = () => { C.weighting = b.dataset.v; render(); });

  const ce = $('#crit-edit'); if (ce) ce.onclick = () => { S.mxView = 'chars'; go(0); };
  const cf = $('#c-fuse'); if (cf) cf.onchange = () => C.fuse = cf.checked;
  const r = $('#run'); if (r) r.onclick = () => { if (valid()) startRun(); };
}
function startRun() {
  const M = S.mx, C = S.cfg;
  if (S.run) return;
  if (M.taxa.length < 4) return toast(t('min_taxa'), true);
  if (!M.taxa.some(tx => M.matrix[tx].some((v,c) =>
    !M.inactive.has(c) && M.weights[c] !== 0 && v !== '?' && (M.gapAsState || v !== '-')))) return toast(t('no_data'), true);
  const pack = {
    lang:S.lang, ordered: [...M.ordered], inactive: [...M.inactive], weights: M.weights,
    nst: Math.max(8, mxStats(M).maxSt + 1), gapAsState: M.gapAsState, stripUninformative: !window.PFSamples?.[PFCases.get(M.exampleKey)?.source||M.exampleKey]?.run,
    costs: M.costs,
    implied: C.weighting === 'iw' ? C.k : null
  };
  const search = {
    mode: C.mode, replicates: C.replicates, start: C.start,
    ratchetIter: C.ratchetIter, ratchetFrac: C.ratchetFrac, ratchetAmount: C.ratchetAmount,
    hold: C.hold, seed: C.seed, expand: true, fuse: C.fuse
  };
  const useWorkers = PFPool.canWork();
  const job = S.run = {stop:false, t0:Date.now(), last:null, done:new Set(), best:Infinity,
    threads:useWorkers ? PFPool.threadsFor(C.replicates,C.threads) : 1};
  const stop = () => S.run !== job || job.stop;
  const progress = p => {
    if (stop()) return;
    if (p.phase === 'replicate' && p.finished) job.done.add(p.rep);
    if (Number.isFinite(p.best)) job.best = Math.min(job.best, p.best);
    job.last = {...p,best:job.best};
    paintProgress(job.last);
  };
  const complete = d => { if (!stop()) finish(d); };
  const failed = e => {
    if (stop()) return;
    hideScrim(); S.run = null;
    toast(String(e?.message || e), true);
    renderSteps(); render();
  };
  renderSteps(); render(); showScrim();
  if (useWorkers) {
    job.pool = {matrix:M.matrix, taxa:M.taxa, pack, search, threads:C.threads, onProgress:progress,
      onPhase:phase => { if (!stop()) progress({phase}); }};
    try { PFPool.runPool(job.pool).then(complete).catch(failed); }
    catch (err) { failed(err); }
  } else {
    runInline(M,pack,search,stop,progress).then(complete).catch(failed);
  }
}
async function runInline(M,pack,search,stop,onProgress) {
  await PFSearch.yieldNow();
  if (stop()) return;
  const D = PFSearch.packData(M.matrix, M.taxa, pack);
  const R = await PFSearch.searchMPA(D, {...search,onProgress,stop});
  if (stop()) return;
  return PFSearch.finishSearchA(D,R,M.taxa,{onProgress,stop});
}

function finish(d) {
  hideScrim();
  S.mk = null;   // el conjunto cambió: la puntuación anterior ya no aplica
  if (d.threads == null) d.threads = (S.run && S.run.threads) || 1;
  S.res = d;
  S.res.cfg = JSON.parse(JSON.stringify(S.cfg));
  S.res.mix = charMix(S.mx);
  S.run = null;
  toast(t('se_done'));
  go(2);
}

/* Popup de espera. Se pinta antes de arrancar; bajo file:// el motor corre en
   este mismo hilo, así que sin ceder control primero no alcanzaría a aparecer. */
let scrim = null;
function showScrim() {
  if (!scrim) {
    scrim = document.createElement('div');
    scrim.className = 'loadscrim';
    scrim.setAttribute('role', 'dialog');
    scrim.setAttribute('aria-modal', 'true');
    scrim.setAttribute('aria-label', t('se_running'));
    scrim.addEventListener('keydown', e => { if (e.key === 'Escape') stopRun(); });
    document.body.appendChild(scrim);
  }
  scrim.innerHTML = `<div class="loadcard">
      <div class="spinner"></div>
      <h4>${esc(t('se_running'))}</h4>
      <div class="lphase" id="sc-ph" role="status" aria-live="polite">—</div>
      <div class="lbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" id="sc-pb"><i id="sc-bar"></i></div>
      <div class="lstats">
        <div><span>${esc(t(S.cfg.weighting === 'iw' ? 're_fit' : 'se_best'))}</span><b id="sc-best">—</b></div>
        <div><span>${esc(t('se_found'))}</span><b id="sc-arc">—</b></div>
        <div><span>${esc(t('se_threads'))}</span><b id="sc-th">${S.run && S.run.threads ? S.run.threads : 1}</b></div>
        <div><span>${esc(t('se_elapsed'))}</span><b id="sc-ms">0s</b></div>
      </div>
      <button class="btn ghost" id="sc-stop">${ic(SVGI.stop)}${esc(t('se_stop'))}</button>
    </div>`;
  const sb = $('#sc-stop', scrim);
  sb.onclick = stopRun;
  const raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame : (f => setTimeout(f, 16));
  const panel = scrim;
  for (const element of $$('.topbar, .steps, #main, #foot')) element.inert = true;
  panel.clock = setInterval(() => {
    if (S.run && scrim === panel) $('#sc-ms',panel).textContent = Math.floor((Date.now()-S.run.t0)/1000)+'s';
  },1000);
  raf(() => { if (scrim === panel) { panel.classList.add('on'); sb.focus(); } });
}
function hideScrim() {
  if (!scrim) return;
  clearInterval(scrim.clock);
  scrim.remove();
  for (const element of $$('.topbar, .steps, #main, #foot')) element.inert = false;
  scrim = null;
}

function stopRun() {
  if (!S.run) return;
  S.run.stop = true;
  if (S.run.pool && S.run.pool.__kill) S.run.pool.__kill();
  S.run = null;
  hideScrim();
  toast(t('se_stopped')); renderSteps(); render();
}
function paintProgress(p) {
  if (!scrim || !S.run) return;
  const secs = Math.floor((Date.now() - S.run.t0) / 1000);
  let head = '', pct = 0;
  if (p.phase === 'replicate') {
    head = t('se_rep') + ' ' + (p.rep + 1) + ' / ' + p.of + (p.cur != null ? ' · ' + p.cur : '');
    pct = 100 * S.run.done.size / p.of;
  }
  else if (p.phase === 'fuse') { head = t('se_fuse') + (p.fused ? ' · ' + p.fused : ''); pct = 100; }
  else if (p.phase === 'expand') { head = t('se_expand'); pct = 100; }
  const set = (id, v) => { const e = $(id, scrim); if (e) e.textContent = v; };
  set('#sc-ph', head);
  set('#sc-best', p.best != null && isFinite(p.best) ? p.best : '—');
  set('#sc-arc', p.archive != null ? p.archive : '—');
  set('#sc-ms', secs + 's');
  const bar = $('#sc-bar', scrim);
  if (bar) bar.style.width = Math.min(100, pct).toFixed(1) + '%';
  const pb = $('#sc-pb', scrim);
  if (pb) pb.setAttribute('aria-valuenow', Math.round(Math.min(100, pct)));
}

/* ============================= 3. resultados ============================= */
function viewResults() {
  const R = S.res;
  if (!R) return `<div class="wrap"><div class="card pad">${esc(t('re_none'))}</div></div>`;
  const C = R.cfg;
  const cons = [['strict', 're_strict'], ['major', 're_maj'], ['greedy', 're_greedy']];
  return `
  <div class="wrap">
    <div class="mx-title">
      <div><h2>${esc(t('re_h'))}</h2><div class="mx-name">${esc(S.mx.name)}</div></div>
      <div class="spacer"></div>
      <button class="toolbtn" id="mx-save" title="${esc(t('project_tip'))}">${ic(SVGI.dl)}${esc(t('project'))}</button>
    </div>
    ${JSON.stringify(S.cfg) !== JSON.stringify(R.cfg) ? `<p class="warnbox">${ic(SVGI.info)}${esc(t('res_note'))}</p>` : ''}
    <div class="statrow" style="margin-bottom:18px">
      <div class="stat"><div class="v">${R.cfg && R.cfg.weighting === 'iw' ? R.best.toFixed(2) : R.best}</div>
        <div class="l">${esc(R.cfg && R.cfg.weighting === 'iw' ? t('re_fit') : t('re_len'))}${qm(R.cfg && R.cfg.weighting === 'iw' ? 're_fit' : 're_len')}</div></div>
      <div class="stat"><div class="v">${R.unique}</div><div class="l">${esc(t('se_found'))}${qm('re_uniq')}</div></div>
      <div class="stat"><div class="v">${R.log.length}</div><div class="l">${esc(t('se_reps'))}</div></div>
      <div class="stat"><div class="v">${R.ms < 1000 ? Math.round(R.ms) + ' ms' : (R.ms / 1000).toFixed(1) + ' s'}</div><div class="l">${esc(t('se_elapsed'))}</div></div>
    </div>

    <div class="card pad sendbar">
      <div class="sendtxt">
        <b>${esc(t('re_ready'))}</b>
        <p>${esc(t(R.truncated ? 're_ready_pt' : R.unique===1 ? 're_single' : 're_ready_p').replace('{n}', R.unique).replace('{l}', R.best))}</p>
      </div>
      <button class="btn" id="to-pipe">${esc(t('re_topipe'))}${ic(SVGI.arrowR)}</button>
    </div>

    ${R.truncated ? `<div class="warnbox" style="margin-bottom:18px">${ic(SVGI.warn)}
      <div><b>${esc(t('re_trunc_t'))}</b>
        <p>${esc(t('re_trunc_p'))}</p>
        <p style="margin-top:8px">${t(R.rate > 0.5 ? 're_rate_hi' : R.rate > 0.1 ? 're_rate_mid' : 're_rate_lo')
          .replace('{p}', Math.round((R.rate == null ? 1 : R.rate) * 100))
          .replace('{v}', R.visited || 0).replace('{n}', R.unique)}</p>
        <button class="toolbtn" id="tr-more">${esc(t('re_trunc_up'))}</button>
      </div></div>`
    : `<div class="warnbox ok" style="margin-bottom:18px">${ic(SVGI.check)}
      <div><b>${esc(t('re_sat_t'))}</b><p>${esc(t('re_sat_p'))}</p></div></div>`}

    <div class="grid g2">
      <div class="card pad">
        <div class="eyebrow">${esc(t('re_cons'))}${qm('re_cons')}</div>
        <div class="cluout" style="margin-top:12px">
          ${cons.map(([k, lbl]) => {
            const c = R.consensus[k];
            return `<div class="clurow">
              <span class="clun">${esc(t(lbl))}${qm('re_' + k)}</span>
              <span class="clus">${c.nodes} ${esc(t(c.nodes===1 ? 're_node' : 're_consnodes'))} ${c.maxNodes}</span>
              <span class="clum">${Math.round(100 * c.nodes / c.maxNodes)}%</span>
              <button class="toolbtn" data-cons="${k}" aria-label="${esc(t('re_dl_cons'))}: ${esc(t(lbl))}">${ic(SVGI.dl)}</button>
            </div>`;
          }).join('')}
        </div>
        <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:16px">
          <button class="toolbtn accent" id="dl-all-nex">${ic(SVGI.dl)}${esc(t('combined_nex'))}</button>
          <button class="toolbtn" id="dl-nex">${ic(SVGI.dl)}${esc(t('re_dl_nex'))}</button>
          <button class="toolbtn" id="dl-nwk">${ic(SVGI.dl)}${esc(t('re_dl_nwk'))}</button>
          <button class="toolbtn" id="dl-tnt">${ic(SVGI.dl)}TNT · .tnt</button>
          <button class="toolbtn" id="dl-tre">${ic(SVGI.dl)}${esc(t('re_dl_tre'))}</button>
          <button class="toolbtn" id="cp-nwk">${ic(SVGI.copy)}${esc(t('re_copy_nwk'))}</button>
          <p class="viewnote">${PFCases.pick(S.lang,'En TNT carga primero la matriz .tnt y luego el archivo .tre. Los números del árbol corresponden a las filas de la matriz, desde 0.','In TNT load the .tnt matrix first, then the .tre file. Tip numbers follow the zero-based row order.','No TNT, abra primeiro a matriz .tnt e depois o arquivo .tre. Os números correspondem às linhas da matriz, a partir de 0.')}</p>
          ${S.mx.gapAsState||Object.keys(S.mx.costs).length?`<p class="viewnote">${esc(t('warn_tnt'))}</p>`:''}
        </div>

      </div>

      <div class="card pad">
        <div class="eyebrow">${esc(t('re_params'))}</div>
        <table class="pctbl" style="margin-top:10px;width:100%">
          <tr><th>${esc(t('se_crit'))}</th><td class="mono">${esc(t('se_crit_name'))}${C.weighting === 'iw' ? ' · ' + esc(t('se_wt_iw')) + ' k=' + C.k : ' · ' + esc(t(Object.values(S.mx.weights).some(w=>w>0 && w!==1) ? 'se_declared' : 'se_wt_eq'))}</td></tr>
          <tr><th>${esc(t('mx_type'))}</th><td class="mono">${R.mix ? `${R.mix.fitch} Fitch · ${R.mix.ord} Wagner${R.mix.sank ? ' · ' + R.mix.sank + ' Sankoff' : ''}` : '—'}</td></tr>
          <tr><th>${esc(t('se_startmode'))}</th><td class="mono">${esc(t(C.start === 'nj' ? 'se_nj' : C.start === 'ras' ? 'se_ras' : 'se_rand'))}</td></tr>
          <tr><th>${esc(t('mx_gapmode'))}</th><td class="mono">${esc(t(S.mx.gapAsState ? 'mx_gap_state' : 'mx_gap_missing'))}</td></tr>
          <tr><th>${esc(t('se_mode'))}</th><td class="mono">${esc(R.mode)}</td></tr>
          <tr><th>${esc(t('se_reps'))}</th><td class="mono">${C.replicates}</td></tr>
          <tr><th>${esc(t('se_ratchet'))}${qm('se_ratiter')}</th><td class="mono">${C.ratchetIter} · ${Math.round(C.ratchetFrac * 100)}% · ×${C.ratchetAmount}</td></tr>
          <tr><th>${esc(t('se_hold'))}</th><td class="mono">${R.hold}</td></tr>
          <tr><th>${esc(t('se_seed'))}</th><td class="mono">${R.seed}</td></tr>
          <tr><th>${esc(t('se_fuse'))}${qm('se_fuse')}</th><td class="mono">${esc(t(C.fuse ? 'se_fuse_on' : 'se_fuse_off'))}</td></tr>
          <tr><th>${esc(t('se_threads'))}</th><td class="mono">${R.threads || 1}${qm('se_threads')}</td></tr>
        </table>
        <div class="eyebrow" style="margin-top:18px">${esc(t('re_supp'))}${qm('re_supp')}</div>
        <p style="font-size:12.5px;color:var(--muted);margin-top:6px">${esc(t('re_supp_p'))}</p>
        <div class="legend" style="margin-top:8px">
          <span class="lg-item"><i class="lg-dot" style="background:var(--usach-teal)"></i>100%</span>
          <span class="lg-item"><i class="lg-dot" style="background:var(--usach-orange)"></i>50–99%</span>
          <span class="lg-item"><i class="lg-dot" style="background:#d64545"></i>&lt;50%</span>
        </div>
        <div class="suppwrap">${suppBars(R.support)}</div>
      </div>
    </div>

    <div class="card pad" style="margin-top:18px">
      <div class="eyebrow">${esc(t('mk_h'))}${qm('mk_h')}</div>
      <p style="font-size:12.5px;color:var(--muted);margin-top:6px">${esc(t('mk_p'))}</p>
      ${S.mk ? mkTable() : `<button class="btn ghost" id="mk-run" style="margin-top:12px">${ic(SVGI.play)}${esc(t('mk_run').replace('{n}', R.unique))}</button>`}
    </div>

    <div class="card pad" style="margin-top:18px">
        <div class="mx-actions" style="margin:0">
          <div class="eyebrow">${esc(t('re_log'))}${qm('re_log')}</div>
          <div class="spacer"></div>
          <button class="toolbtn" id="dl-log">${ic(SVGI.dl)}${esc(t('re_log_csv'))}</button>
        </div>
      <div class="tbl-wrap" style="max-height:260px;overflow:auto;margin-top:10px">
        <table class="cetbl"><thead><tr>
          <th scope="col">${esc(t('re_rep'))}</th><th scope="col">${esc(t('re_wag'))}${qm('re_wag')}</th>
          <th scope="col">${esc(t('re_final'))}${qm('re_final')}</th>
          <th scope="col">${esc(t('se_best'))}${qm('re_best')}</th>
          <th scope="col">${esc(t('re_arc'))}${qm('re_arc')}</th></tr></thead>
          <tbody>${R.log.map(l => `<tr><td class="c1">${l.rep + 1}</td><td class="mono">${l.wagner}</td>
            <td class="mono">${l.final}</td><td class="mono" style="color:var(--usach-teal-d);font-weight:700">${l.best}</td>
            <td class="mono">${l.archive}</td></tr>`).join('')}</tbody></table>
      </div>
    </div>
  </div>`;
}
/* Nexus con TODOS los árboles (bloque TAXA + TREES). */
function nexusTrees(R) {
  const tx = S.mx.taxa;
  const q=n=>"'"+n.replace(/'/g,"''")+"'";
  const render=node=>node.children.length?'('+node.children.map(render).join(',')+')':q(node.name);
  return '#NEXUS\n\n' +
    'BEGIN TAXA;\n  DIMENSIONS NTAX=' + tx.length + ';\n  TAXLABELS\n    ' +
    tx.map(q).join('\n    ') + '\n  ;\nEND;\n\n' +
    'BEGIN TREES;\n' +
    R.newicks.map((n, i) => '  TREE t' + (i + 1) + ' = [&U] ' + render(PFImport.newick(n)) + ';').join('\n') +
    '\nEND;\n';
}

/* La tabla de verosimilitud: los árboles ordenados por lnL. Todos empatan bajo
   parsimonia, así que este orden es lo único que los distingue. */
function mkTable() {
  const R = S.res, mk = S.mk;
  const best = mk.rows[0].lnL, worst = mk.rows[mk.rows.length - 1].lnL;
  const span = (best - worst) || 1;
  return `
    <div class="statrow" style="grid-template-columns:repeat(3,1fr);margin:14px 0">
      <div class="stat"><div class="v">${mk.rows.length}</div><div class="l">${esc(t('re_uniq'))}</div></div>
      <div class="stat"><div class="v">${new Set(mk.rows.map(r => r.lnL.toFixed(4))).size}</div><div class="l">${esc(t('mk_uniq'))}${qm('mk_uniq')}</div></div>
      <div class="stat"><div class="v">${span.toFixed(1)}</div><div class="l">${esc(t('mk_span'))}${qm('mk_span')}</div></div>
    </div>
    <div class="tbl-wrap" style="max-height:280px;overflow:auto">
      <table class="cetbl"><thead><tr>
        <th scope="col">#</th><th scope="col">${esc(t('mk_tree'))}</th>
        <th scope="col">ln L</th><th scope="col">${esc(t('mk_t'))}${qm('mk_t')}</th>
        <th scope="col" style="width:38%">${esc(t('mk_rel'))}</th>
      </tr></thead><tbody>
      ${mk.rows.map((r, i) => `<tr>
        <td class="c1">${i + 1}</td>
        <td class="mono">${r.i + 1}</td>
        <td class="mono" style="${i === 0 ? 'color:var(--usach-teal-d);font-weight:700' : ''}">${r.lnL.toFixed(2)}</td>
        <td class="mono">${r.t.toFixed(3)}</td>
        <td><div class="suppr"><i style="width:${(100 * (r.lnL - worst) / span).toFixed(1)}%;background:${i === 0 ? 'var(--usach-teal)' : 'var(--usach-orange)'}"></i></div></td>
      </tr>`).join('')}
      </tbody></table>
    </div>
    <div style="display:flex;gap:9px;margin-top:12px;flex-wrap:wrap">
      <button class="toolbtn" id="mk-dl">${ic(SVGI.dl)}${esc(t('mk_csv'))}</button>
      <button class="toolbtn" id="mk-again">${esc(t('mk_again'))}</button>
    </div>`;
}

function suppBars(sup) {
  if (!sup || !sup.length) return '';
  const s = sup.slice().sort((a, b) => b.freq - a.freq);
  return s.map(x => {
    const p = Math.round(x.freq * 100);
    const col = p === 100 ? 'var(--usach-teal)' : p >= 50 ? 'var(--usach-orange)' : '#d64545';
    return `<div class="suppr"><i style="width:${p}%;background:${col}"></i><span class="mono">${p}%</span></div>`;
  }).join('');
}
function wireResults() {
  const R = S.res; if (!R) return;
  $('#mx-save').onclick = () => exportProject(R.cfg);
  const tm = $('#tr-more');
  if (tm) tm.onclick = () => { S.cfg.hold = Math.min(200000, Math.max(1000, S.cfg.hold * 10)); S.tab = 1; renderSteps(); render(); toast(t('re_trunc_set').replace('{n}', S.cfg.hold)); };
  $$('[data-cons]').forEach(b => b.onclick = () => download('consensus_' + b.dataset.cons + '.tre', PFExchange.tntTrees(S.mx,[R.consensus[b.dataset.cons].newick]) + '\n'));
  $('#dl-log').onclick = () => download(fileStem() + '_search.csv',
    'replicate;initial_score;final_score;best_score;archive;seed;threads;operator;start;weighting;concavity;hold;ratchet_iterations;ratchet_fraction;ratchet_amount;fuse;gap_as_state\n' +
    R.log.map(l => [l.rep+1,l.wagner,l.final,l.best,l.archive,R.seed,R.threads || 1,R.mode,R.cfg.start,R.cfg.weighting,
      R.cfg.weighting === 'iw' ? R.cfg.k : '',R.hold,R.cfg.ratchetIter,R.cfg.ratchetFrac,R.cfg.ratchetAmount,R.cfg.fuse,S.mx.gapAsState].join(';')).join('\n') + '\n');
  $('#dl-nwk').onclick = () => download('trees.nwk', R.newicks.join('\n') + '\n');
  $('#dl-tnt').onclick=()=>download(fileStem()+'.tnt', tntString(S.mx));
  $('#dl-tre').onclick=()=>download(fileStem()+'.tre',PFExchange.tntTrees(S.mx,R.newicks));
  $('#dl-all-nex').onclick=()=>download(fileStem()+'_trees.nex', PFExchange.exportNexus(S.mx,R.newicks));
  $('#dl-nex').onclick = () => download('trees.nex', nexusTrees(R));
  $('#cp-nwk').onclick = () => copy(R.newicks.join('\n'));
  const mkb = $('#mk-run');
  if (mkb) mkb.onclick = () => runMk();
  const mka = $('#mk-again'); if (mka) mka.onclick = () => { S.mk = null; render(); };
  const mkd = $('#mk-dl');
  if (mkd) mkd.onclick = () => download('mk_lnl.csv',
    'orden;arbol;lnL;longitud_rama\n' + S.mk.rows.map((r, i) => [i + 1, r.i + 1, r.lnL.toFixed(6), r.t.toFixed(6)].join(';')).join('\n') + '\n');
  $('#to-pipe').onclick = () => {
    try {
      /* localStorage, no sessionStorage: sessionStorage es POR PESTAÑA, así que
         si el módulo 2 ya estaba abierto en otra pestaña no veía nada y cargaba
         el ejemplo. Con localStorage cualquier pestaña lo levanta. La marca de
         tiempo evita que un envío viejo reviva días después. */
      localStorage.setItem('pf_handoff', JSON.stringify({
        from: 'inferencia', at: Date.now(), name: S.mx.name, taxa: S.mx.taxa,
        exampleKey:S.mx.exampleKey, matrix:S.mx.matrix, polymorphs:S.mx.polymorphs, cnames:S.mx.cnames, ordered:[...S.mx.ordered], inactive:[...S.mx.inactive], weights:S.mx.weights,
        gapAsState:S.mx.gapAsState, nst:Math.max(8,mxStats(S.mx).maxSt + 1), costs:S.mx.costs,
        implied:R.cfg.weighting === 'iw' ? R.cfg.k : null,
        newicks: R.newicks,
        best: R.best, seed: R.seed, truncated: R.truncated,cfg:{...R.cfg,threads:R.threads||1}
      }));
      toast(t('re_sent'));
      setTimeout(() => location.href = 'pipeline.html?from=inferencia', 500);
    } catch (e) { toast(String(e.message || e)); }
  };
}

/* Recorrido guiado. Cada paso apunta a algo que EXISTE en la pantalla que
   corresponde, así que la guía navega sola. Si un objetivo no está (por ejemplo
   Resultados sin haber buscado), tour.js lo salta en vez de reventar. */
function startTour() {
  const L = I18N_INF[S.lang];
  /* Sin matriz cargada la vista de Matriz no existe, y la guía se saltaba del
     paso 1 al 6 sin decir nada: cinco pasos de trece, invisibles. La guía es
     para mostrar cómo funciona, así que si no hay nada carga el ejemplo. */
  if (!S.mx) setMatrix(mxFromExample());
  PFTour.start({
    targets: [
      '#steps [data-i="0"]',
      '#mx-view',
      '.mxwrap',
      '#mx-view [data-v="chars"]',
      '#mx-save',
      '#steps [data-i="1"]',
      '.critbox',
      '#seg-mode',
      '#c-hold',
      '#c-seed',
      '#run',
      '#steps [data-i="2"]',
      '#tourBtn'
    ],
    steps: L.tour,
    labels: { skip: L.tr_skip, prev: L.tr_prev, next: L.tr_next, done: L.tr_done },
    before: i => {
      // la guía lleva al usuario a la pestaña donde vive cada cosa
      if (i <= 4) { if (S.tab !== 0) { S.tab = 0; renderSteps(); render(); } }
      else if (i >= 5 && i <= 10) { if (S.mx && S.tab !== 1) { S.tab = 1; renderSteps(); render(); } }
      if (i === 2 && S.mxView !== 'cells') { S.mxView = 'cells'; render(); }
      if (i === 3 && S.mxView !== 'chars') { S.mxView = 'chars'; render(); }
    }
  });
}

/* Puntuar la meseta bajo Mk. Buscar bajo verosimilitud no cabe —habría que
   optimizar 173 ramas por topología candidata—, pero puntuar un conjunto ya
   encontrado sí: ~170 ms por árbol. */
async function runMk() {
  const R = S.res, M = S.mx;
  const b = $('#mk-run');
  if (b) { b.disabled = true; b.textContent = t('mk_running'); }
  await PFSearch.yieldNow();
  try {
    if (R !== S.res) return;
    const P = PFMk.packMk(M.matrix, M.taxa, { inactive: [...M.inactive,...Object.keys(M.weights).filter(i => M.weights[i] === 0).map(Number)] });
    if (!P.chars.length) throw new Error(t('mk_none'));
    const ti = {}; M.taxa.forEach((n, i) => ti[n] = i);
    const trees = R.newicks.map(nw => newickToFlat(nw, ti, M.taxa.length)).filter(Boolean);
    const rows = await PFMk.scoreSet(trees, P, { yield: () => PFSearch.yieldNow() });
    if (R !== S.res) return;
    if (!rows.length || rows.length !== R.newicks.length || !rows.every(r => Number.isFinite(r.lnL))) throw new Error(t('nl_fail'));
    S.mk = { rows: rows, nChar: P.chars.length };
    if (S.tab === 2) render();
  } catch (e) {
    toast(String((e && e.message) || e),true);
    if (b) { b.disabled = false; b.textContent = t('mk_run').replace('{n}', R.unique); }
  }
}

/* Newick -> árbol plano. Sólo binarios. */
function newickToFlat(nw, ti, nTax) {
  const r = PFImport.newick(nw, S.lang);
  let ok = true;
  (function chk(x) { if (!x.children.length) return; if (x.children.length !== 2) ok = false; x.children.forEach(chk); })(r);
  if (!ok) return null;
  const t2 = PFSearch.newTree(nTax);
  const ints = []; for (let k = nTax; k < t2.nNode; k++) ints.push(k);
  let bad = false;
  function build(x) {
    if (!x.children.length) { const ix = ti[x.name]; if (ix == null) { bad = true; return 0; } return ix; }
    const m = ints.pop(), a = build(x.children[0]), b2 = build(x.children[1]);
    t2.left[m] = a; t2.right[m] = b2; t2.up[a] = m; t2.up[b2] = m; return m;
  }
  const rt = build(r);
  if (bad) return null;
  t2.root = rt; t2.up[rt] = -1; t2.free = ints;
  return t2;
}

/* =============================== render =============================== */
function render() {
  closeHelp();
  const m = $('#main');
  if (S.tab !== 0 || S.mxView !== 'cells') S.wide = false;
  document.body.classList.toggle('mx-wide', !!S.wide);
  m.innerHTML = S.tab === 0 ? viewMatrix() : S.tab === 1 ? viewSearch() : viewResults();
  if (S.tab === 0) wireMatrix(); else if (S.tab === 1) wireSearch(); else wireResults();
  wireHelp(m);
  if (!S.mx) document.dispatchEvent(new CustomEvent('pf:inference-ready', {detail:{lang:S.lang}}));
}
addEventListener('keydown',e => {
  if (S.wide && e.key === 'Escape' && !e.defaultPrevented && !$('dialog[open]') &&
      !e.target.matches('input,textarea,select')) $('#mx-expand')?.click();
});
function boot() { S.lang=PFUI.lang();document.documentElement.lang = S.lang; renderChrome(); render(); }
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();

})();
