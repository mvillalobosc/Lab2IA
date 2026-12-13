/* ============================================================================
   ResearchAnalyser · apariencia de los gráficos Plotly
   ----------------------------------------------------------------------------
   Solo apariencia. Envuelve Plotly.newPlot y Plotly.react para aplicar una
   plantilla visual común (letra Atkinson Hyperlegible Next, rejilla fina,
   paleta USACH, barras delgadas sin borde). Los datos, cálculos y
   disposiciones que definen los módulos no se modifican: la plantilla solo
   rellena lo que cada gráfico no especifica.
   Además, cada gráfico de barras o líneas suma una tabla plegable con sus
   valores, para quien no distingue colores o necesita las cifras exactas.
   ============================================================================ */
(() => {
  if (typeof Plotly === 'undefined') return;
  const module = document.body.dataset.module;
  // Paleta oficial USACH (Manual de Normas Gráficas 2024 2S, 1.7): principales y PEI 2030
  const teal = '#00A499', orange = '#E77500', gray = '#394049', blue = '#498BCA', purple = '#8C4799', yellow = '#EAAA00', red = '#C8102E';
  /* Seis colores por módulo, en orden fijo, comprobados con el validador de paleta (bandas de
     luminosidad y croma, separación para daltonismo y para visión normal entre vecinos). El gris y
     los tonos pastel que seguían no pasaban: se confundían entre sí. En Tesis el morado va entre el
     turquesa y el azul, que juntos no se distinguen bien. Un gráfico con más de seis series agrupa
     las menores o separa en paneles; los colores no se repiten en ciclo. */
  const colorway = module === 'tesis'
    ? [orange, teal, purple, blue, yellow, red]
    : [teal, orange, blue, purple, yellow, red];
  // Paleta categórica del módulo de publicaciones: la misma, en el mismo orden
  if (typeof CAT !== 'undefined' && Array.isArray(CAT)) {
    CAT.length = 0;
    [teal, orange, blue, purple, yellow, red].forEach(c => CAT.push(c));
  }
  const FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
  const axis = {
    gridcolor: '#ECF0F2', gridwidth: 1, zerolinecolor: '#D5DCE0', linecolor: '#E1E6E9',
    tickfont: { family: FONT, size: 13, color: '#56616B' },
    title: { font: { family: FONT, size: 13.5, color: '#56616B' } },
    automargin: true
  };
  const template = {
    layout: {
      font: { family: FONT, size: 14, color: '#262E35' },
      colorway,
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      hoverlabel: {
        bgcolor: '#262E35', bordercolor: '#262E35',
        font: { family: FONT, size: 14, color: '#FFFFFF' },
        align: 'left'
      },
      xaxis: axis, yaxis: axis,
      legend: { font: { family: FONT, size: 13.5, color: '#394049' }, bgcolor: 'rgba(0,0,0,0)' },
      hovermode: 'closest',
      bargap: 0.35,
      barcornerradius: 4
    },
    data: {
      bar: [{ marker: { cornerradius: 4, line: { width: 0 } } }],
      scatter: [{ marker: { line: { width: 0 } } }]
    }
  };
  const node = gd => (typeof gd === 'string' ? document.getElementById(gd) : gd);
  /* Barras delgadas: una serie de barras nunca ocupa todo el espacio de su categoría
     (máximo 24 px de grosor en columnas y 20 px en barras horizontales). */
  function thinBars(gd, data, layout) {
    if (!Array.isArray(data) || data.length !== 1) return;
    const trace = data[0];
    if (!trace || trace.type !== 'bar' || trace.width !== undefined) return;
    const horizontal = trace.orientation === 'h';
    const categories = (horizontal ? trace.y : trace.x) || [];
    const count = categories.length, el = node(gd);
    if (!count || !el) return;
    const margin = (layout && layout.margin) || {};
    const size = horizontal
      ? ((layout && layout.height) || el.clientHeight || 360) - (margin.t ?? 20) - (margin.b ?? 40)
      : (el.clientWidth || 600) - (margin.l ?? 60) - (margin.r ?? 20);
    if (size <= 0) return;
    trace.width = Math.min(horizontal ? 0.8 : 0.62, (horizontal ? 20 : 24) / (size / count));
  }
  function dress(gd, data, layout, config) {
    const next = Object.assign({}, layout || {});
    if (!next.template) next.template = template;
    try { thinBars(gd, data, next); } catch (e) { console.warn('thinBars', e); }
    const cfg = Object.assign({ displaylogo: false }, config || {});
    return [next, cfg];
  }

  /* ---------- Vista de tabla para cada gráfico de barras o líneas ---------- */
  const TABLE_TEXT = {
    es: { show: 'Ver tabla', category: 'Categoría', value: 'Valor' },
    en: { show: 'Show table', category: 'Category', value: 'Value' },
    pt: { show: 'Ver tabela', category: 'Categoria', value: 'Valor' }
  };
  function currentLang() {
    try { if (typeof MEM_LANG === 'string') return MEM_LANG; } catch (e) {}
    try { if (typeof S !== 'undefined' && S && typeof S.lang === 'string') return S.lang; } catch (e) {}
    return document.documentElement.lang || 'es';
  }
  const localeOf = lang => (lang === 'en' ? 'en-GB' : lang === 'pt' ? 'pt-BR' : 'es-CL');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = v => String(v ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
  function chartTable(gd, data, layout) {
    const el = node(gd);
    if (!el || !el.id || !el.parentElement) return;
    const old = el.parentElement.querySelector('details.chart-table[data-for="' + el.id + '"]');
    const usable = Array.isArray(data) && data.length > 0 && data.length <= 6 && data.every(t => t && t.hoverinfo !== 'skip' && (t.type === 'bar' || t.type === 'scatter' || t.type === undefined) && Array.isArray(t.x) && Array.isArray(t.y) && t.x.length === t.y.length && t.x.length > 0 && t.x.length <= 80);
    // Un trazo con hoverinfo 'skip' es un marcador invisible (dendrogramas dibujados con formas): no lleva tabla.
    // Los gráficos que ya traen su propia tabla (por ejemplo, la frecuencia anual de Tesis) no suman otra.
    const ownTable = [...el.parentElement.querySelectorAll('details')].some(d => !d.classList.contains('chart-table'));
    if (!usable || ownTable || el.dataset.noTable === 'true') { if (old) old.remove(); return; }
    const lang = currentLang(), words = TABLE_TEXT[lang] || TABLE_TEXT.es;
    const fmt = new Intl.NumberFormat(localeOf(lang), { maximumFractionDigits: 3 });
    const horizontal = data.every(t => t.orientation === 'h');
    const keys = [], rows = new Map();
    data.forEach((t, i) => {
      const cats = horizontal ? t.y : t.x, vals = horizontal ? t.x : t.y;
      cats.forEach((c, j) => {
        const label = Array.isArray(t.customdata) && typeof t.customdata[j] === 'string' ? t.customdata[j] : c;
        const key = plain(label);
        if (!rows.has(key)) { rows.set(key, new Array(data.length).fill('')); keys.push(key); }
        const v = vals[j];
        rows.get(key)[i] = typeof v === 'number' && isFinite(v) ? fmt.format(v) : plain(v);
      });
    });
    const axisTitle = layout && (horizontal ? layout.yaxis : layout.xaxis);
    const titleText = axisTitle && (typeof axisTitle.title === 'string' ? axisTitle.title : axisTitle.title && axisTitle.title.text);
    const head = plain(titleText || words.category);
    const names = data.map((t, i) => plain(t.name) || (data.length === 1 ? words.value : words.value + ' ' + (i + 1)));
    const ordered = horizontal ? keys.slice().reverse() : keys;
    const body = ordered.map(k => '<tr><th scope="row">' + esc(k) + '</th>' + rows.get(k).map(v => '<td>' + esc(v) + '</td>').join('') + '</tr>').join('');
    const details = old || document.createElement('details');
    const wasOpen = old ? old.open : false;
    details.className = 'chart-table';
    details.dataset.for = el.id;
    details.innerHTML = '<summary>' + esc(words.show) + '</summary><div class="chart-table-wrap"><table><thead><tr><th scope="col">' + esc(head) + '</th>' + names.map(n => '<th scope="col">' + esc(n) + '</th>').join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>';
    details.open = wasOpen;
    if (!old) el.insertAdjacentElement('afterend', details);
  }
  const newPlot = Plotly.newPlot, react = Plotly.react;
  function after(result, gd, data, layout) {
    const done = () => { try { chartTable(gd, data, layout); } catch (e) { console.warn('chartTable', e); } };
    if (result && typeof result.then === 'function') result.then(done, () => {}); else done();
    return result;
  }
  Plotly.newPlot = function (gd, data, layout, config) {
    if (Array.isArray(data) || data === undefined) { const [l, c] = dress(gd, data, layout, config); return after(newPlot.call(Plotly, gd, data, l, c), gd, data, l); }
    return newPlot.apply(Plotly, arguments);
  };
  Plotly.react = function (gd, data, layout, config) {
    if (Array.isArray(data) || data === undefined) { const [l, c] = dress(gd, data, layout, config); return after(react.call(Plotly, gd, data, l, c), gd, data, l); }
    return react.apply(Plotly, arguments);
  };
})();
