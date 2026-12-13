/* ============================================================
   descargar.js · botón de descarga de imágenes, compartido por
   Publicaciones y Tesis.

   Pone un botón en la esquina de cada gráfico (Plotly, red de
   vis-network, nube de palabras y mapa Leaflet) con un menú de
   formatos: PNG, JPG, SVG, PDF y EPS. No toca el código de los
   módulos: engancha las funciones que dibujan (Plotly.newPlot y
   Plotly.react, vis.Network, WordCloud.render, L.map) y, cada vez
   que un gráfico se dibuja, vuelve a colocar el botón.

   Formatos:
   - PNG y JPG: mapa de bits a 3x la resolución de pantalla
     (el mapa a 2x, porque su fondo ya es un mapa de bits).
   - SVG: vectorial real en los gráficos Plotly; en la red, la nube
     y el mapa es un SVG que envuelve la imagen PNG.
   - PDF: una página del tamaño del gráfico con la imagen a 3x,
     comprimida con Flate (o JPEG si el navegador no comprime).
   - EPS: PostScript encapsulado con la imagen a 3x, comprimida con
     Flate y codificada en ASCII85 (o RunLength si no hay Flate).
     Es un EPS de mapa de bits, no vectorial.

   Se carga como último script de cada módulo, antes de que
   DOMContentLoaded dispare el arranque de la app.
   ============================================================ */
(function () {
  'use strict';

  const SCALE = 3;        // factor de resolución para los mapas de bits
  const PREFIX = 'ResearchAnalyser';

  const T = {
    es: { btn: 'Descargar imagen', wait: 'Generando…', err: 'No se pudo generar la imagen.',
          png: 'Imagen PNG', jpg: 'Imagen JPG', svg: 'Vectorial SVG', svgr: 'SVG (con imagen)', pdf: 'Documento PDF', eps: 'PostScript EPS' },
    en: { btn: 'Download image', wait: 'Generating…', err: 'The image could not be generated.',
          png: 'PNG image', jpg: 'JPG image', svg: 'SVG vector', svgr: 'SVG (with image)', pdf: 'PDF document', eps: 'PostScript EPS' },
    pt: { btn: 'Baixar imagem', wait: 'Gerando…', err: 'Não foi possível gerar a imagem.',
          png: 'Imagem PNG', jpg: 'Imagem JPG', svg: 'Vetorial SVG', svgr: 'SVG (com imagem)', pdf: 'Documento PDF', eps: 'PostScript EPS' }
  };
  function lang() {
    let l = 'es';
    try { if (window.S && S.lang) l = S.lang; else if (window.MEM_LANG) l = MEM_LANG; else l = (document.documentElement.lang || 'es'); } catch (e) {}
    l = String(l).slice(0, 2);
    return T[l] ? l : 'es';
  }
  function t(k) { return T[lang()][k] || T.es[k]; }

  const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14"/></svg>';

  /* ---------- estilos ---------- */
  const CSS = `
.dl-host{position:relative}
.dl-btn{position:absolute;top:8px;right:8px;z-index:1100;width:30px;height:30px;padding:0;display:flex;align-items:center;justify-content:center;
  border:1px solid #DBE2E8;border-radius:8px;background:#fff;color:#394049;cursor:pointer;opacity:.88;box-shadow:0 1px 3px rgba(0,0,0,.10);transition:opacity .12s,border-color .12s,color .12s}
.dl-btn:hover,.dl-btn:focus-visible,.dl-btn.on{opacity:1;border-color:#00A499;color:#00A499;outline:none}
.dl-btn:disabled{cursor:wait;opacity:.6}
.dl-btn svg{display:block}
.dl-menu{position:fixed;z-index:10000;min-width:200px;padding:6px;background:#fff;border:1px solid #DBE2E8;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);font:14px/1.3 Inter,"Atkinson Hyperlegible Next",system-ui,sans-serif;color:#21262B}
.dl-menu[hidden]{display:none}
.dl-menu button{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;border-radius:7px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dl-menu button:hover,.dl-menu button:focus-visible{background:#E6F6F5;color:#007A72;outline:none}
.dl-menu button b{display:inline-block;min-width:38px;font-weight:700;letter-spacing:.02em}
.dl-menu .dl-msg{padding:8px 10px;font-size:13px;color:#5C636B}
.dl-menu .dl-msg.err{color:#C8102E}
.js-plotly-plot .plotly .modebar{right:44px!important}
`;
  function injectCSS() {
    if (document.getElementById('dl-css')) return;
    const s = document.createElement('style'); s.id = 'dl-css'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------- botón y menú ---------- */
  let menu = null, current = null;
  function ensureMenu() {
    if (menu) return menu;
    menu = document.createElement('div'); menu.className = 'dl-menu'; menu.hidden = true; menu.setAttribute('role', 'menu');
    document.body.appendChild(menu);
    document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', closeMenu);
    window.addEventListener('scroll', () => { if (current && !menu.hidden) placeMenu(current.btn); }, true);
    return menu;
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (current) { current.btn.classList.remove('on'); current = null; }
  }
  function openMenu(host, btn) {
    const m = ensureMenu();
    if (current && current.host === host && !m.hidden) { closeMenu(); return; }
    closeMenu();
    current = { host, btn };
    btn.classList.add('on');
    const vector = host.__dl.kind === 'plotly' || host.__dl.kind === 'svg';
    m.innerHTML = '';
    [['png', t('png')], ['jpg', t('jpg')], ['svg', vector ? t('svg') : t('svgr')], ['pdf', t('pdf')], ['eps', t('eps')]].forEach(([f, label]) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem');
      b.innerHTML = '<b>' + f.toUpperCase() + '</b><span>' + label + '</span>';
      b.addEventListener('click', () => download(host, btn, f));
      m.appendChild(b);
    });
    m.hidden = false;
    placeMenu(btn);
    const first = m.querySelector('button'); if (first) first.focus();
  }
  function placeMenu(btn) {
    const r = btn.getBoundingClientRect();
    const mw = menu.offsetWidth, mh = menu.offsetHeight;
    let left = r.right - mw, top = r.bottom + 6;
    if (left < 6) left = 6;
    if (top + mh > window.innerHeight - 6) top = r.top - mh - 6;
    menu.style.left = left + 'px'; menu.style.top = top + 'px';
  }
  function showMsg(text, isErr) {
    const m = ensureMenu();
    m.innerHTML = '<div class="dl-msg' + (isErr ? ' err' : '') + '">' + text + '</div>';
    m.hidden = false;
  }

  function attach(host, kind, extra) {
    if (!host || !host.nodeType) return;
    injectCSS();
    host.__dl = { kind, extra: extra || {} };
    let btn = null;
    for (const ch of host.children) if (ch.classList && ch.classList.contains('dl-btn')) { btn = ch; break; }
    if (btn) { btn.title = t('btn'); btn.setAttribute('aria-label', t('btn')); return; }
    host.classList.add('dl-host');
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dl-btn';
    btn.title = t('btn'); btn.setAttribute('aria-label', t('btn')); btn.setAttribute('aria-haspopup', 'menu');
    btn.innerHTML = ICON;
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); btn.title = t('btn'); openMenu(host, btn); });
    btn.addEventListener('mousedown', e => e.stopPropagation());
    host.appendChild(btn);
    // Si el gráfico vacía su contenedor al redibujarse (nube al cambiar el ancho, red), el botón vuelve solo
    if (!host.__dlObs && typeof MutationObserver !== 'undefined') {
      host.__dlObs = new MutationObserver(() => {
        if (host.querySelector(':scope > .dl-btn')) return;
        if (host.__dl.kind === 'words' && !host.querySelector('.wc-word')) return;
        if (host.__dl.kind === 'canvas' && !host.querySelector('canvas')) return;
        requestAnimationFrame(() => { if (!host.querySelector(':scope > .dl-btn')) attach(host, host.__dl.kind, host.__dl.extra); });
      });
      host.__dlObs.observe(host, { childList: true });
    }
  }

  /* ---------- nombre de archivo ---------- */
  function fileName(host, ext) {
    const inner = host.querySelector('svg[id]');
    const id = (host.id || (inner && inner.id) || host.__dl.kind || 'grafico').replace(/[^\w-]+/g, '_');
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return PREFIX + '_' + id + '_' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.' + ext;
  }
  function saveBlob(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function loadImg(src) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = src; });
  }
  function whiteCanvas(w, h) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  /* ---------- cada tipo de gráfico a un canvas ---------- */
  // Devuelve {canvas, w, h}: w y h son el tamaño en pantalla (puntos del PDF y del EPS).
  async function plotlyToCanvas(gd) {
    const w = gd.clientWidth || 800, h = gd.clientHeight || 500;
    const url = await Plotly.toImage(gd, { format: 'png', width: w, height: h, scale: SCALE });
    const im = await loadImg(url);
    const c = whiteCanvas(im.width, im.height);
    c.getContext('2d').drawImage(im, 0, 0);
    return { canvas: c, w, h };
  }
  async function plotlyToSVG(gd) {
    const w = gd.clientWidth || 800, h = gd.clientHeight || 500;
    const url = await Plotly.toImage(gd, { format: 'svg', width: w, height: h });
    const i = url.indexOf(',');
    return decodeURIComponent(url.slice(i + 1));
  }
  function canvasHostToCanvas(host) {
    const src = host.querySelector('canvas');
    if (!src) throw new Error('canvas');
    const c = whiteCanvas(src.width, src.height);
    c.getContext('2d').drawImage(src, 0, 0);
    return { canvas: c, w: src.clientWidth || src.width, h: src.clientHeight || src.height };
  }
  function wordsToCanvas(host) {
    const w = host.clientWidth, h = host.clientHeight;
    const c = whiteCanvas(w * SCALE, h * SCALE);
    const g = c.getContext('2d'); g.scale(SCALE, SCALE);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    host.querySelectorAll('.wc-word').forEach(sp => {
      const cs = getComputedStyle(sp);
      g.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      g.fillStyle = cs.color;
      if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      const x = sp.offsetLeft + sp.offsetWidth / 2, y = sp.offsetTop + sp.offsetHeight / 2;
      g.save(); g.translate(x, y);
      if (sp.classList.contains('wc-v')) g.rotate(-Math.PI / 2);
      g.fillText(sp.textContent, 0, 0);
      g.restore();
    });
    return { canvas: c, w, h };
  }
  async function mapToCanvas(host) {
    const S2 = 2;
    const rect = host.getBoundingClientRect(), w = rect.width, h = rect.height;
    function base(withTiles) {
      const c = whiteCanvas(w * S2, h * S2);
      const g = c.getContext('2d'); g.scale(S2, S2);
      g.beginPath(); g.rect(0, 0, w, h); g.clip();
      if (withTiles) host.querySelectorAll('img.leaflet-tile-loaded').forEach(im => {
        const r = im.getBoundingClientRect();
        try { g.drawImage(im, r.left - rect.left, r.top - rect.top, r.width, r.height); } catch (e) {}
      });
      return c;
    }
    let c = base(true);
    try { c.toDataURL(); } catch (e) { c = base(false); } // teselas sin CORS: se exporta sin fondo
    const g = c.getContext('2d');
    const svg = host.querySelector('.leaflet-overlay-pane svg');
    if (svg) {
      const r = svg.getBoundingClientRect();
      const clone = svg.cloneNode(true); clone.removeAttribute('style'); clone.removeAttribute('class');
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', r.width); clone.setAttribute('height', r.height);
      const xml = new XMLSerializer().serializeToString(clone);
      const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
      try { const im = await loadImg(url); g.drawImage(im, r.left - rect.left, r.top - rect.top, r.width, r.height); } finally { URL.revokeObjectURL(url); }
    }
    return { canvas: c, w, h };
  }
  // SVG dibujado a mano (p. ej. "Publicaciones por año" del Resumen): sus colores vienen de CSS,
  // así que se copian los estilos calculados a cada nodo antes de serializar.
  const SVG_PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
    'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'visibility'];
  function inlineSVG(host) {
    const svg = host.querySelector('svg');
    if (!svg) throw new Error('svg');
    const r = svg.getBoundingClientRect();
    const clone = svg.cloneNode(true);
    const src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
    for (let i = 0; i < src.length; i++) {
      const cs = getComputedStyle(src[i]);
      if (cs.display === 'none') { dst[i].remove(); continue; }
      let st = '';
      SVG_PROPS.forEach(p => { const v = cs.getPropertyValue(p); if (v) st += p + ':' + v + ';'; });
      dst[i].setAttribute('style', st);
      dst[i].removeAttribute('tabindex');
    }
    const cs = getComputedStyle(svg);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', r.width); clone.setAttribute('height', r.height);
    clone.setAttribute('style', 'font-family:' + cs.fontFamily + ';background:#fff');
    if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
    return { xml: '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone), w: r.width, h: r.height };
  }
  async function svgToCanvas(host) {
    const { xml, w, h } = inlineSVG(host);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const im = await loadImg(url);
      const c = whiteCanvas(w * SCALE, h * SCALE);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      return { canvas: c, w, h };
    } finally { URL.revokeObjectURL(url); }
  }
  async function toCanvas(host) {
    switch (host.__dl.kind) {
      case 'plotly': return plotlyToCanvas(host);
      case 'canvas': return canvasHostToCanvas(host);
      case 'words': return wordsToCanvas(host);
      case 'map': return mapToCanvas(host);
      case 'svg': return svgToCanvas(host);
    }
    throw new Error('kind');
  }

  /* ---------- codificadores ---------- */
  function canvasBlob(c, type, q) { return new Promise(res => c.toBlob(b => res(b), type, q)); }
  function rgbBytes(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const out = new Uint8Array(c.width * c.height * 3);
    for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { out[j] = d[i]; out[j + 1] = d[i + 1]; out[j + 2] = d[i + 2]; }
    return out;
  }
  async function deflate(bytes) { // zlib (RFC 1950), lo que esperan FlateDecode de PostScript y de PDF
    if (typeof CompressionStream === 'undefined') return null;
    try {
      const cs = new CompressionStream('deflate');
      const w = cs.writable.getWriter(); w.write(bytes); w.close();
      return new Uint8Array(await new Response(cs.readable).arrayBuffer());
    } catch (e) { return null; }
  }
  function runLength(b) { // RunLengthDecode de PostScript
    const out = []; let i = 0; const n = b.length;
    while (i < n) {
      let run = 1; while (i + run < n && run < 128 && b[i + run] === b[i]) run++;
      if (run >= 3) { out.push(257 - run, b[i]); i += run; continue; }
      let j = i + 1; while (j < n && j - i < 128 && !(j + 2 < n && b[j] === b[j + 1] && b[j] === b[j + 2])) j++;
      out.push(j - i - 1); for (let k = i; k < j; k++) out.push(b[k]); i = j;
    }
    out.push(128);
    return Uint8Array.from(out);
  }
  function ascii85(b) {
    const parts = []; let line = '';
    const push = s => { line += s; if (line.length >= 76) { parts.push(line); line = ''; } };
    for (let i = 0; i < b.length; i += 4) {
      const n = Math.min(4, b.length - i);
      let v = 0; for (let k = 0; k < 4; k++) v = v * 256 + (k < n ? b[i + k] : 0);
      const ch = new Array(5); for (let k = 4; k >= 0; k--) { ch[k] = String.fromCharCode(33 + (v % 85)); v = Math.floor(v / 85); }
      push(ch.slice(0, n + 1).join(''));
    }
    if (line) parts.push(line);
    return parts.join('\n') + '~>';
  }
  async function toEPS(c, w, h, title) {
    const rgb = rgbBytes(c);
    const fl = await deflate(rgb);
    const filter = fl ? '/ASCII85Decode filter /FlateDecode filter' : '/ASCII85Decode filter /RunLengthDecode filter';
    const data = ascii85(fl || runLength(rgb));
    const W = c.width, H = c.height, bw = Math.ceil(w), bh = Math.ceil(h);
    const head = [
      '%!PS-Adobe-3.0 EPSF-3.0', '%%Creator: ' + PREFIX, '%%Title: ' + title,
      '%%BoundingBox: 0 0 ' + bw + ' ' + bh, '%%HiResBoundingBox: 0 0 ' + bw + ' ' + bh,
      '%%LanguageLevel: ' + (fl ? 3 : 2), '%%Pages: 1', '%%EndComments',
      'gsave', bw + ' ' + bh + ' scale', '/DeviceRGB setcolorspace',
      '<< /ImageType 1 /Width ' + W + ' /Height ' + H + ' /BitsPerComponent 8 /Decode [0 1 0 1 0 1]',
      '   /ImageMatrix [' + W + ' 0 0 -' + H + ' 0 ' + H + ']',
      '   /DataSource currentfile ' + filter + ' >> image'
    ].join('\n');
    return new Blob([head + '\n' + data + '\ngrestore\nshowpage\n%%EOF\n'], { type: 'application/postscript' });
  }
  async function toPDF(c, w, h, title) {
    const enc = new TextEncoder();
    const rgb = rgbBytes(c);
    let img = await deflate(rgb), filter = '/FlateDecode';
    if (!img) { img = new Uint8Array(await (await canvasBlob(c, 'image/jpeg', 0.95)).arrayBuffer()); filter = '/DCTDecode'; }
    const bw = Math.ceil(w), bh = Math.ceil(h);
    const content = 'q ' + bw + ' 0 0 ' + bh + ' 0 0 cm /Im0 Do Q';
    const esc = s => s.replace(/[\\()]/g, m => '\\' + m).replace(/[^\x20-\x7e]/g, '');
    const parts = []; let len = 0; const offs = [];
    const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const obj = (i, s) => { offs[i] = len; add(i + ' 0 obj\n' + s + '\nendobj\n'); };
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + bw + ' ' + bh + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    offs[4] = len;
    add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + c.width + ' /Height ' + c.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter ' + filter + ' /Length ' + img.length + ' >>\nstream\n');
    add(img); add('\nendstream\nendobj\n');
    obj(5, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    obj(6, '<< /Title (' + esc(title) + ') /Creator (' + PREFIX + ') >>');
    const xref = len;
    let x = 'xref\n0 7\n0000000000 65535 f \n';
    for (let i = 1; i <= 6; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    add(x + 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function wrapSVG(dataURL, w, h) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">\n<image width="' + w + '" height="' + h + '" xlink:href="' + dataURL + '"/>\n</svg>\n';
  }

  /* ---------- descarga ---------- */
  async function download(host, btn, fmt) {
    btn.disabled = true; showMsg(t('wait'), false);
    try {
      const name = fileName(host, fmt);
      const title = name.replace(/\.[a-z]+$/, '');
      if (fmt === 'svg' && host.__dl.kind === 'plotly') {
        saveBlob(new Blob([await plotlyToSVG(host)], { type: 'image/svg+xml;charset=utf-8' }), name);
      } else if (fmt === 'svg' && host.__dl.kind === 'svg') {
        saveBlob(new Blob([inlineSVG(host).xml], { type: 'image/svg+xml;charset=utf-8' }), name);
      } else {
        const { canvas, w, h } = await toCanvas(host);
        let blob;
        if (fmt === 'png') blob = await canvasBlob(canvas, 'image/png');
        else if (fmt === 'jpg') blob = await canvasBlob(canvas, 'image/jpeg', 0.95);
        else if (fmt === 'svg') blob = new Blob([wrapSVG(canvas.toDataURL('image/png'), w, h)], { type: 'image/svg+xml;charset=utf-8' });
        else if (fmt === 'pdf') blob = await toPDF(canvas, w, h, title);
        else if (fmt === 'eps') blob = await toEPS(canvas, w, h, title);
        saveBlob(blob, name);
      }
      closeMenu();
    } catch (e) {
      console.error('descargar.js', e);
      showMsg(t('err'), true);
    } finally { btn.disabled = false; }
  }

  /* ---------- enganches a las librerías ---------- */
  function hookPlotly() {
    if (!window.Plotly || Plotly.__dl) return; Plotly.__dl = true;
    ['newPlot', 'react'].forEach(fn => {
      const orig = Plotly[fn];
      Plotly[fn] = function (gd, data, layout, config) {
        if (config && typeof config === 'object' && config.displayModeBar !== false) {
          // el botón propio reemplaza a la cámara de Plotly
          const rem = (config.modeBarButtonsToRemove || []).slice(); if (!rem.includes('toImage')) rem.push('toImage');
          config = Object.assign({}, config, { modeBarButtonsToRemove: rem });
        }
        const p = orig.call(this, gd, data, layout, config);
        const el = typeof gd === 'string' ? document.getElementById(gd) : gd;
        const done = () => attach(el, 'plotly');
        if (p && typeof p.then === 'function') p.then(done, () => {}); else done();
        return p;
      };
    });
  }
  function hookVis() {
    if (!window.vis || !vis.Network || vis.__dl) return;
    const O = vis.Network;
    function N(container, data, options) { const n = new O(container, data, options); attach(container, 'canvas'); return n; }
    N.prototype = O.prototype; Object.setPrototypeOf(N, O);
    try { vis.Network = N; vis.__dl = true; } catch (e) {}
  }
  function hookWordCloud() {
    if (!window.WordCloud || WordCloud.__dl) return;
    const orig = WordCloud.render;
    WordCloud.render = function (container, words, opts) {
      const r = orig.call(this, container, words, opts);
      if (container && container.querySelector('.wc-word')) attach(container, 'words');
      return r;
    };
    WordCloud.__dl = true;
  }
  function hookLeaflet() {
    if (!window.L || !L.map || L.__dl) return; L.__dl = true;
    const om = L.map;
    L.map = function () { const m = om.apply(this, arguments); attach(m.getContainer(), 'map', { map: m }); return m; };
    const otl = L.tileLayer; // teselas con CORS para poder dibujarlas en el canvas
    L.tileLayer = function (url, opts) { return otl.call(this, url, Object.assign({ crossOrigin: 'anonymous' }, opts || {})); };
    Object.assign(L.tileLayer, otl);
  }
  // SVG dibujados a mano: no hay función que enganchar, así que se vigila el documento
  const SVG_HOSTS = '.overview-chart-canvas';
  let svgRaf = null;
  function scanSVG() {
    svgRaf = null;
    document.querySelectorAll(SVG_HOSTS).forEach(h => { if (h.querySelector('svg') && !h.querySelector(':scope > .dl-btn')) attach(h, 'svg'); });
  }
  function hookSVG() {
    if (!document.body || document.__dlSvg || typeof MutationObserver === 'undefined') return;
    document.__dlSvg = true;
    new MutationObserver(() => { if (!svgRaf) svgRaf = requestAnimationFrame(scanSVG); }).observe(document.body, { childList: true, subtree: true });
    scanSVG();
  }
  function hookAll() { hookPlotly(); hookVis(); hookWordCloud(); hookLeaflet(); hookSVG(); }
  hookAll();
  document.addEventListener('DOMContentLoaded', hookAll);

  window.Descargar = { attach, hookAll };
})();
