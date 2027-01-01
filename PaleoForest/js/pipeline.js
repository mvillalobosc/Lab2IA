// ============================================================================
// Núcleo del pipeline filogenético — port a JS.
//   Pipeline de medoides:  Concha, C. (2023), USACH.
//   Plataforma R/Shiny:    Acosta Méndez, C. A. (2024), USACH.
//   Publicación:           Concha-Toro et al. (2026), Org. Divers. Evol.
//                          doi:10.1007/s13127-026-00702-8
// RF distance, MDS, clustering (PAM/k-means/jerárquico), Dunn/Conn/Silhouette,
// selección por hipervolumen, medoides y soporte nodal.
// ============================================================================

/* Lectores compartidos por los dos módulos. No dependen del DOM.
   Primero se valida una importación completa, luego se modifica la sesión. */
var PFImport = (function () {
  'use strict';
  function message(lang, es, en, pt) {
    return lang === 'en' ? en : lang === 'pt' ? pt : es;
  }
  async function text(file) {
    const bytes = await file.arrayBuffer();
    // Muchas matrices TNT antiguas proceden de Windows.
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (_) { return new TextDecoder('windows-1252').decode(bytes); }
  }
  function duplicate(tx, lang) {
    return new Error(message(lang, 'Taxón repetido', 'Duplicate taxon', 'Táxon repetido') + ' · ' + tx);
  }
  function unknown(tx, lang) {
    return new Error(message(lang, 'Taxón desconocido', 'Unknown taxon', 'Táxon desconhecido') + ' · ' + tx);
  }
  function checkName(tx, lang) {
    // La interfaz usa diccionarios JSON ordinarios para filas y edades.
    if (!tx || tx in Object.prototype || /[\x00-\x1f]/.test(tx)) {
      throw new Error(message(lang, 'Nombre de taxón no válido', 'Invalid taxon name', 'Nome de táxon inválido') + ' · ' + tx);
    }
  }

  function tokens(s, lang) {
    const out = [];
    const bad = () => new Error(message(lang, 'Estado no válido en el carácter', 'Invalid state at character', 'Estado inválido no caráter') + ' ' + (out.length + 1));
    for (let i = 0; i < s.length;) {
      const ch = s[i++];
      if (/\s/.test(ch)) continue;
      if (ch === '[') {
        const end = s.indexOf(']', i);
        if (end === -1) throw bad();
        const poly = s.slice(i, end).replace(/\s+/g, '');
        if (!/^[0-9a-v]+$/i.test(poly)) throw bad();
        out.push(poly);
        i = end + 1;
      } else if (/^[0-9a-v?-]$/i.test(ch)) out.push(ch);
      else throw bad();
    }
    return out;
  }

  // TNT permite varias órdenes sobre el mismo rango, p. ej. "+[/1 2".
  function ccode(raw, n, base = 0, lang) {
    const re = /\bccode\b([^;]*);/ig;
    const ordered = new Set(), inactive = new Set(), weights = {};
    let match, changed = false;
    const invalid = tok => new Error(message(lang, 'Código de carácter no válido', 'Invalid character code', 'Código de caráter inválido') + ' · ' + tok);
    while ((match = re.exec(raw))) {
      let mode = {};
      for (const token of match[1].split(/\s+/)) {
        if (!token || token === '*') continue;
        let rest = token;
        if (/^[+\-\[\]\/]/.test(rest)) {
          mode = {};
          while (rest) {
            const prefix = /^([+\-\[\]])|^\/(\d+(?:\.\d+)?)/.exec(rest);
            if (!prefix) break;
            rest = rest.slice(prefix[0].length);
            if (prefix[2] != null) {
              mode.w = Number(prefix[2]);
              if (!Number.isFinite(mode.w)) throw invalid(token);
            } else if (prefix[1] === '+' || prefix[1] === '-') mode.ord = prefix[1] === '+';
            else mode.off = prefix[1] === ']';
          }
        }
        if (!rest || rest === '*') continue;
        const range = /^(\d+)(?:[.\-](\d+))?$/.exec(rest);
        if (!range || !Object.keys(mode).length) throw invalid(token);
        const first = Number(range[1]) - base, last = Number(range[2] || range[1]) - base;
        if (first < 0 || last < first || last >= n) throw invalid(token);
        for (let c = first; c <= last; c++) {
          if (mode.ord != null) mode.ord ? ordered.add(c) : ordered.delete(c);
          if (mode.off != null) mode.off ? inactive.add(c) : inactive.delete(c);
          if (mode.w != null) { if (mode.w === 1) delete weights[c]; else weights[c] = mode.w; }
        }
        changed = true;
      }
    }
    const sorted = set => [...set].sort((a,b) => a-b);
    return changed ? { ordered: sorted(ordered), inactive: sorted(inactive), weights } : null;
  }

  function matrix(raw, lang, base = 0) {
    const s = raw.replace(/\r\n?/g, '\n');
    const xread = /(?:^|[;\n])\s*xread\b/i.exec(s);
    const bad = () => new Error(message(lang, 'TNT requiere xread, número de caracteres y número de taxones', 'TNT requires xread, character count and taxon count', 'O TNT exige xread, número de caracteres e número de táxons'));
    if (!xread) throw bad();
    const body = s.slice(xread.index + xread[0].length).trimStart();
    const dims = /^(?:'(?:[^']|'')*'\s*)?(\d+)\s+(\d+)[ \t]*(?:\n|$)/.exec(body);
    if (!dims) throw bad();
    const nchar = Number(dims[1]), ntax = Number(dims[2]);
    if (!Number.isSafeInteger(nchar) || nchar < 1 || !Number.isSafeInteger(ntax) || ntax < 1) throw bad();
    const matrix = Object.create(null), taxa = [];
    const rows = body.slice(dims[0].length).split('\n');
    let i = 0;
    for (; i < rows.length; i++) {
      const line = rows[i].trim();
      if (!line || /^&\[num\]$/i.test(line)) continue;
      if (line.startsWith(';')) { rows[i] = line.slice(1); break; }
      if (/^(?:ccode\b|proc\s*[\/-])/i.test(line)) break;
      const row = /^(?:'((?:[^']|'')*)'|([^'\s]\S*))\s+(.+)$/.exec(line);
      if (!row) throw new Error(message(lang, 'Fila TNT no válida', 'Invalid TNT row', 'Linha TNT inválida') + ' · ' + (taxa.length + 1));
      const tx = row[1] != null ? row[1].replace(/''/g, "'").trim() : row[2];
      checkName(tx, lang);
      if (matrix[tx]) throw duplicate(tx, lang);
      const end = row[3].indexOf(';');
      const states = end < 0 ? row[3] : row[3].slice(0, end);
      try { matrix[tx] = tokens(states, lang); }
      catch (err) { throw new Error(tx + ' · ' + err.message); }
      if (matrix[tx].length !== nchar) {
        throw new Error(tx + ' · ' + matrix[tx].length + '/' + nchar + ' ' + message(lang, 'caracteres', 'characters', 'caracteres'));
      }
      taxa.push(tx);
      if (end >= 0) { rows[i] = row[3].slice(end + 1); break; }
    }
    if (taxa.length !== ntax) throw new Error('TNT · ' + taxa.length + '/' + ntax + ' ' + message(lang, 'taxones', 'taxa', 'táxons'));
    // Un nombre o un estado también puede contener la palabra «ccode».
    const tail = rows.slice(i).join('\n');
    const rawCcode = tail.split(';').filter(cmd => /^\s*ccode\b/i.test(cmd))
      .map(cmd => cmd.trimStart() + ';').join('\n');
    const cfg = ccode(rawCcode, nchar, base, lang) || { ordered: [], inactive: [], weights: {} };
    let nst = 8;
    for (const tx of taxa) for (const token of matrix[tx]) {
      if (token === '?' || token === '-') continue;
      for (const ch of token) nst = Math.max(nst, parseInt(ch, 36) + 1);
    }
    const cnames = cnamesBlock(tail, nchar);
    return { taxa, matrix, nchar, rawCcode, nst, ...cfg, ...(cnames ? { cnames } : {}) };
  }
  // Los estados en TNT son posicionales. Si la fuente repite un número o
  // salta uno, conservar la descripción completa sin inventar otra numeración.
  function cnameEntry(description) {
    const fields = description.split(/[:.,]\s*\(0\)\s*/, 2);
    let labels = [description];
    if (fields.length === 2) {
      const states = description.slice(fields[0].length).replace(/^[:.,]\s*\(0\)\s*/, '')
        .split(/;\s*\((\d+)\)\s*/);
      if (states.every((x,i) => i%2 === 0 || Number(x) === (i+1)/2))
        labels = [fields[0], ...states.filter((_,i) => i%2 === 0)];
    }
    const words = labels.map(x => x.replace(/[\s;{}'"]+/g, '_').replace(/^_+|_+$/g, '') || '_').join(' ');
    return {words, lossless: describeEntry(words) === description};
  }
  function describeEntry(words) {
    const [name,...states] = words.split(/\s+/).map(p => p.replace(/_/g, ' ').trim());
    return name + (states.length ? ': ' + states.map((p,k) => '(' + k + ') ' + p).join('; ') : '');
  }
  function cnamesBlock(tail, nchar) {
    const entries = new Map();
    for (const m of tail.matchAll(/(?:^|;)\s*cnames\b\s*((?:\{[^;]*;\s*)+)/gi)) {
      for (const e of m[1].matchAll(/\{\s*(\d+)\s+([^;]*);/g)) {
        const idx = Number(e[1]), words = e[2].trim().replace(/\s+/g,' ');
        if (idx < nchar && words) entries.set(idx,words);
      }
    }
    if (!entries.size) return null;
    const out = new Array(nchar).fill('');
    for (const [idx,words] of entries) out[idx] = describeEntry(words);
    // Los comentarios opcionales tras proc/ recuperan la puntuación original
    // solo si la línea TNT correspondiente sigue intacta.
    for (const m of tail.matchAll(/^\/\* PF-CNAME-1 (\d+) (\S+) \*\/$/gm)) {
      const idx = Number(m[1]);
      if (!entries.has(idx)) continue;
      try {
        const original = JSON.parse(decodeURIComponent(m[2]));
        if (typeof original === 'string' && cnameEntry(original).words === entries.get(idx))
          out[idx] = original;
      } catch { /* Una anotación dañada no invalida el bloque TNT. */ }
    }
    return out;
  }

  // Un nodo siempre consume entrada o informa la posición del error. Las
  // longitudes de rama se conservan al exportar, sin usarlas en la RF.
  function newick(s, lang, tnt = false) {
    let i = 0;
    const seen = new Set();
    const fail = () => { throw new Error(message(lang, 'Árbol no válido en la posición', 'Invalid tree at position', 'Árvore inválida na posição') + ' ' + (i + 1)); };
    function skip() {
      while (i < s.length) {
        if (/\s/.test(s[i])) { i++; continue; }
        if (s[i] !== '[') break;
        let depth = 1; i++;
        while (depth && i < s.length) {
          if (s[i] === '[') depth++;
          if (s[i] === ']') depth--;
          i++;
        }
        if (depth) fail();
      }
    }
    function label() {
      const q = s[i];
      if (q === "'" || q === '"') {
        let str = ''; i++;
        while (i < s.length) {
          const c = s[i++];
          if (c !== q) str += c;
          else if (s[i] === q) { str += q; i++; }
          else return str.trim();
        }
        fail();
      }
      const start = i;
      while (i < s.length && !',():;[]*'.includes(s[i]) && !(tnt && /\s/.test(s[i]))) i++;
      return s.slice(start, i).trim();
    }
    function node() {
      skip();
      const children = [];
      if (s[i] === '(') {
        i++;
        for (;;) {
          children.push(node());
          skip();
          if (s[i] === ')') { i++; break; }
          if (s[i] === ',') i++;
          else if (!tnt || i >= s.length) fail();
        }
        if (children.length < 2) fail();
      }
      skip();
      const name = children.length && tnt ? null : label() || null;
      if (!children.length) {
        if (!name) fail();
        checkName(name, lang);
        if (seen.has(name)) throw duplicate(name, lang);
        seen.add(name);
      }
      const result = { children, name };
      skip();
      if (s[i] === ':') {
        i++; skip();
        const start = i;
        while (i < s.length && !/[\s,():;\[\]*]/.test(s[i])) i++;
        const value = s.slice(start, i);
        if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) || !Number.isFinite(+value)) fail();
        result.branch = value;
        skip();
      }
      return result;
    }
    const tree = node();
    if (s[i] === ';') { i++; skip(); }
    if (i !== s.length || !tree.children.length) fail();
    return tree;
  }

  function serialize(tree) {
    const inner = tree.children.length ? '(' + tree.children.map(serialize).join(',') + ')' : '';
    const name = tree.name || '';
    const quoted = /[\s(),:;'"*\[\]]/.test(name) ? "'" + name.replace(/'/g, "''") + "'" : name;
    return inner + quoted + (tree.branch != null ? ':' + tree.branch : '');
  }
  function trees(raw, taxa, lang) {
    const s = raw.trim().replace(/^tread\b\s*(?:'(?:[^']|'')*'\s*)?/i, '').replace(/\bproc\s*[\/-]?\s*;?\s*$/i, '');
    const out = [];
    let ref = taxa && taxa.length ? new Set(taxa) : null;
    let begin = -1, depth = 0, quote = '', comment = 0, comma = false;
    const prefix = () => message(lang, 'Árbol', 'Tree', 'Árvore') + ' ' + (out.length + 1) + ' · ';
    const fail = () => { throw new Error(prefix() + message(lang, 'Revise paréntesis y separadores', 'Check parentheses and separators', 'Verifique parênteses e separadores')); };
    function flush(end) {
      if (begin < 0) return;
      if (depth || comment || quote) fail();
      const src = s.slice(begin, end).trim();
      try {
        const tree = newick(src, lang, !comma);
        const tips = leaves(tree);
        // Si no hay matriz, no inventamos etiquetas para los índices TNT.
        const indexed = taxa && taxa.length && tips.every(t => /^\d+$/.test(t)) && (!comma || !tips.every(t => ref.has(t)));
        if (indexed) {
          (function map(node) {
            if (node.children.length) return node.children.forEach(map);
            const tx = taxa[Number(node.name)];
            if (tx == null) throw unknown(node.name, lang);
            node.name = tx;
          })(tree);
        }
        const labels = indexed ? leaves(tree) : tips;
        const names = new Set(labels);
        if (!ref) ref = names;
        for (const tx of labels) if (!ref.has(tx)) throw unknown(tx, lang);
        if (labels.length !== names.size) throw duplicate(labels.find((x,j) => labels.indexOf(x) !== j), lang);
        for (const tx of ref) if (!names.has(tx)) throw new Error(message(lang, 'Falta el taxón', 'Missing taxon', 'Falta o táxon') + ' · ' + tx);
        out.push(comma && !indexed ? src + ';' : serialize(tree) + ';');
      } catch (e) { throw new Error(prefix() + e.message); }
      begin = -1; comma = false;
    }
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (comment) { if (c === '[') comment++; if (c === ']') comment--; continue; }
      if (quote) { if (c === quote) { if (s[i + 1] === c) i++; else quote = ''; } continue; }
      if (c === '[') { comment++; continue; }
      if (c === '(') {
        if (!depth) { flush(i); begin = i; }
        depth++;
      } else if (c === ')') { if (--depth < 0) fail(); }
      else if (!depth && (c === '*' || c === ';')) flush(i);
      else if (begin < 0) { if (!/\s/.test(c)) fail(); }
      else if (c === "'" || c === '"') quote = c;
      else if (c === ',') comma = true;
    }
    if (quote || comment || depth) fail();
    flush(s.length);
    if (!out.length) fail();
    return out;
  }

  function ages(raw, taxa, lang) {
    const s = raw.trim().replace(/\r\n?/g, '\n');
    const head = s.split('\n', 1)[0];
    const sep = head.includes(';') ? ';' : head.includes('\t') ? '\t' : ',';
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i <= s.length; i++) {
      const c = i < s.length ? s[i] : '\n';
      if (c === '"') {
        if (quoted && s[i + 1] === '"') { i++; cell += '"'; }
        else quoted = !quoted;
      } else if (!quoted && (c === sep || c === '\n')) {
        row.push(cell.trim()); cell = '';
        if (c === '\n') { if (row.some(Boolean)) rows.push(row); row = []; }
      } else cell += c;
    }
    if (quoted) throw new Error(message(lang, 'CSV con comillas sin cerrar', 'Unclosed CSV quote', 'Aspas não fechadas no CSV'));
    const headers = (rows.shift() || []).map(v => v.toUpperCase());
    const col = (...names) => headers.findIndex(h => names.includes(h));
    const tip = col('TIPS','TIP','TAXON','TAXÓN','TÁXON'), first = col('FIRST','FAD'), last = col('LAST','LAD');
    if ([tip, first, last].includes(-1)) throw new Error(message(lang, 'El CSV requiere TIPS, FIRST y LAST', 'CSV requires TIPS, FIRST and LAST', 'O CSV exige TIPS, FIRST e LAST'));
    const ages = Object.create(null), known = taxa && taxa.length ? new Set(taxa) : null, seen = new Set();
    const num = str => /^(?:\d+[.,]?\d*|[.,]\d+)(?:e[+-]?\d+)?$/i.test(str) ? Number(str.replace(',', '.')) : NaN;
    for (const r of rows) {
      const tx = r[tip];
      checkName(tx, lang);
      if (known && !known.has(tx)) throw unknown(tx, lang);
      if (seen.has(tx)) throw duplicate(tx, lang);
      seen.add(tx);
      if (!r[first] && !r[last]) continue;
      const fad = num(r[first]), lad = num(r[last]);
      if (!Number.isFinite(fad) || !Number.isFinite(lad) || fad < lad) {
        throw new Error(tx + ' · ' + message(lang, 'Revise las edades', 'Check ages', 'Confira as idades') + ' (FIRST ≥ LAST ≥ 0 Ma)');
      }
      const get = h => r[col(h)] || '';
      ages[tx] = { fad, lad, eon:get('INI_EON'), era:get('INI_ERA'), period:get('INI_PERIOD'), epoch:get('INI_EPOCH'), stage:get('INI_AGE'), diet:get('DIET') };
      if (get('SOURCE')) ages[tx].source = get('SOURCE');
    }
    return ages;
  }
  return { text, matrix, tokens, ccode, cnameEntry, ages, trees, newick, serialize, taxa: s => leaves(newick(s)) };
})();

function parseNewick(s) { return PFImport.newick(s); }

/* Orienta una topología por un taxón externo sin cambiar biparticiones.
   Para árboles con longitudes, suprime la antigua raíz de grado 2 sumando
   ambas ramas e inserta la nueva en el punto medio de la rama terminal.
   Los rótulos internos se interpretan como soporte de las biparticiones.
   Usar sobre topologías generadas, sin comentarios ni costos direccionales. */
function PFRootNewick(nw, taxon, lang = 'es') {
  const root = PFImport.newick(nw, lang);
  const graph = new Map();
  let tip;
  function connect(a, b, branch, support) {
    graph.get(a).push({to:b, branch, support});
    graph.get(b).push({to:a, branch, support});
  }
  function visit(n) {
    graph.set(n, []);
    if (!n.children.length && n.name === taxon) tip = n;
    for (const child of n.children) {
      visit(child);
      connect(n, child, child.branch, child.children.length ? child.name : null);
    }
  }
  visit(root);
  if (!tip) throw new Error((lang === 'en' ? 'Missing outgroup' : lang === 'pt' ? 'Falta o grupo externo' : 'Falta el grupo externo') + ' · ' + taxon);
  if (root.children.length === 2) {
    if (root.children.includes(tip)) {
      if (root.children[0] !== tip) root.children.reverse();
      return PFImport.serialize(root) + ';';
    }
    const [a,b] = graph.get(root);
    for (const {to} of [a,b]) graph.set(to, graph.get(to).filter(e => e.to !== root));
    const len = a.branch != null && b.branch != null ? String(+a.branch + +b.branch) : a.branch ?? b.branch;
    connect(a.to, b.to, len, a.support || b.support);
  }
  function orient(node, parent, length, support) {
    const children = graph.get(node).filter(e => e.to !== parent).map(e => orient(e.to, node, e.branch, e.support));
    return { children, name: children.length ? support : node.name, branch:length };
  }
  const edge = graph.get(tip)[0];
  const half = edge.branch == null ? undefined : String(+edge.branch / 2);
  const children = [orient(tip, edge.to, half, null), orient(edge.to, tip, half, edge.support)];
  return PFImport.serialize({children, name:root.name, branch:root.branch}) + ';';
}

// Hojas de un árbol (en orden)
function leaves(tree) {
  const out = [];
  (function rec(n){ if(!n.children.length) out.push(n.name); else n.children.forEach(rec); })(tree);
  return out;
}

// ---------- Bipartitions (clades) as bitsets over a fixed taxon index ----------
function bipartitions(tree, taxonIndex) {
  const n = Object.keys(taxonIndex).length;
  const words = (n >> 5) + 1;
  const clades = [], seen = new Set();
  function rec(node) {
    const bs = new Uint32Array(words);
    if (!node.children.length) {
      const idx = taxonIndex[node.name];
      if (!Number.isInteger(idx) || idx < 0 || idx >= n || seen.has(idx)) throw new Error('Taxón no válido o repetido · ' + node.name);
      seen.add(idx);
      bs[idx >> 5] |= (1 << (idx & 31));
      return bs;
    }
    for (const c of node.children) {
      const cb = rec(c);
      for (let w = 0; w < words; w++) bs[w] |= cb[w];
    }
    // internal clade (not the full set / root)
    clades.push(bs);
    return bs;
  }
  rec(tree);
  if (seen.size !== n) throw new Error('Taxones · ' + seen.size + '/' + n);
  return clades;
}

function keyOf(bs) { return Array.from(bs).join(','); }

// canonical key: use the side not containing taxon 0 so complements match
function canonicalKey(bs, words, n) {
  const inSet0 = (bs[0] & 1) === 1;
  if (inSet0) {
    const comp = new Uint32Array(words);
    for (let w = 0; w < words; w++) comp[w] = ~bs[w] >>> 0;
    // mask trailing bits
    const rem = n & 31;
    if (rem) comp[words - 1] &= (1 << rem) - 1;
    else if (words > n / 32) comp[words - 1] = 0;
    return keyOf(comp);
  }
  return keyOf(bs);
}

// ---------- Robinson–Foulds (normalized, symmetric difference of clades) ----------
// round=false deja la distancia normalizada exacta (sin los dos decimales del R)
function rfMatrix(trees, taxa, round = true) {
  const taxonIndex = Object.create(null); taxa.forEach((t, i) => taxonIndex[t] = i);
  if (Object.keys(taxonIndex).length !== taxa.length) throw new Error('Taxones repetidos');
  const n = taxa.length, words = (n >> 5) + 1;
  // precompute clade key-sets per tree (only non-trivial bipartitions)
  const sets = trees.map(tr => {
    const cl = bipartitions(tr, taxonIndex);
    const s = new Set();
    for (const bs of cl) {
      // count bits
      let cnt = 0; for (let w = 0; w < words; w++) { let x = bs[w]; while (x) { x &= x - 1; cnt++; } }
      if (cnt >= 2 && cnt <= n - 2) s.add(canonicalKey(bs, words, n));
    }
    return s;
  });
  const T = trees.length;
  const D = Array.from({ length: T }, () => new Float64Array(T));
  for (let a = 0; a < T; a++) {
    for (let b = a + 1; b < T; b++) {
      const A = sets[a], B = sets[b];
      let shared = 0;
      for (const k of A) if (B.has(k)) shared++;
      const rf = (A.size - shared) + (B.size - shared);
      const denom = A.size + B.size; // normalized RF (Robinson-Foulds / max possible for these)
      const val = denom ? rf / denom : 0;
      D[a][b] = D[b][a] = round ? Math.round(val * 100) / 100 : val;
    }
  }
  return D;
}

// ---------- Classical MDS (PCoA) to 2D ----------
function classicalMDS(D, dim = 2) {
  const n = D.length;
  const B = Array.from({ length: n }, () => new Float64Array(n));
  const sq = D.map(r => r.map(v => v * v));
  const rowMean = sq.map(r => r.reduce((a, b) => a + b, 0) / n);
  const grand = rowMean.reduce((a, b) => a + b, 0) / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      B[i][j] = -0.5 * (sq[i][j] - rowMean[i] - rowMean[j] + grand);
  // La RF normalizada puede generar valores propios negativos. Desplazar
  // el espectro antes de iterar ordena por valor, no por valor absoluto.
  // El cociente de Rayleigh se evalúa sobre la matriz original.
  const vecs = [], vals = [];
  const shift = B.reduce((mx,row)=>Math.max(mx,row.reduce((s,x)=>s+Math.abs(x),0)),0);
  function orthonormalize(v) {
    for (const prev of vecs) {
      const dot = prev.reduce((s,x,i)=>s+x*v[i],0);
      for (let i=0; i<n; i++) v[i] -= dot*prev[i];
    }
    const norm = Math.sqrt(v.reduce((s,x)=>s+x*x,0));
    if (!norm) return false;
    for (let i=0; i<n; i++) v[i] /= norm;
    return true;
  }
  for (let d = 0; d < dim; d++) {
    const rnd = rng(7 + d);
    let v = new Float64Array(n).map(() => rnd() - 0.5);
    let lambda = 0;
    if (shift && d < n-1 && orthonormalize(v)) {
      for (let it = 0; it < 300; it++) {
        const w = new Float64Array(n);
        lambda = 0;
        for (let i = 0; i < n; i++) {
          let dot = 0;
          for (let j = 0; j < n; j++) dot += B[i][j]*v[j];
          lambda += v[i]*dot;
          w[i] = dot + shift*v[i];
        }
        if (!orthonormalize(w)) break;
        let diff = 0;
        for (let i = 0; i < n; i++) diff += Math.abs(w[i] - v[i]);
        v = w;
        if (diff < 1e-9) break;
      }
    }
    vecs.push(v);
    vals.push(lambda > shift*1e-13 ? lambda : 0);
  }
  const coords = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let d = 0; d < dim; d++) row.push(vecs[d][i] * Math.sqrt(Math.max(vals[d], 0)));
    coords.push(row);
  }
  return coords;
}

// ---------- k-medoids (PAM, build + swap) on precomputed distances ----------
function pam(D, k, seedList) {
  const n = D.length;
  if (!Number.isInteger(k) || k < 1 || k > n) throw new RangeError('1 ≤ k ≤ ' + n);
  let medoids = seedList ? seedList.slice() : [];
  if (!medoids.length) {
    // BUILD phase
    const totals = D.map(r => r.reduce((a, b) => a + b, 0));
    medoids.push(totals.indexOf(Math.min(...totals)));
    // En BUILD cada iteración añade un solo medoide. La distancia al más
    // próximo se actualiza una vez por punto y se reutiliza en cada candidato.
    const near = new Float64Array(n).fill(Infinity);
    while (medoids.length < k) {
      const last = medoids[medoids.length - 1];
      for (let j = 0; j < n; j++) near[j] = Math.min(near[j], D[j][last]);
      let best = -1, bestGain = -Infinity;
      for (let c = 0; c < n; c++) {
        if (medoids.includes(c)) continue;
        let gain = 0;
        for (let j = 0; j < n; j++) {
          gain += Math.max(0, near[j] - D[j][c]);
        }
        if (gain > bestGain) { bestGain = gain; best = c; }
      }
      medoids.push(best);
    }
  }
  if (medoids.length!==k || new Set(medoids).size!==k ||
      medoids.some(m=>!Number.isInteger(m)||m<0||m>=n)) throw new RangeError('PAM · medoids');
  // SWAP considera cualquier candidato externo y permite que los puntos
  // cambien de grupo. La segunda distancia evita recalcular k distancias
  // al retirar cada medoide. Los empates conservan cada medoide en su grupo.
  const a = new Int32Array(n), near = new Float64Array(n), next = new Float64Array(n);
  for (;;) {
    let cost=0;
    for (let i=0; i<n; i++) {
      near[i]=next[i]=Infinity;
      for (let m=0; m<k; m++) {
        const d=D[i][medoids[m]];
        if (d<near[i] || (d===near[i] && medoids[m]===i)) {
          next[i]=near[i]; near[i]=d; a[i]=m;
        } else if (d<next[i]) next[i]=d;
      }
      cost+=near[i];
    }
    let best=-Number.EPSILON*Math.abs(cost)*Math.max(n,16), from=-1, to=-1;
    const penalty=new Float64Array(k);
    for (let cand=0; cand<n; cand++) {
      if (medoids.includes(cand)) continue;
      penalty.fill(0);
      let add=0;
      for (let i=0; i<n; i++) {
        const d=D[i][cand], keep=Math.min(d,near[i]);
        add+=keep-near[i];
        penalty[a[i]]+=Math.min(next[i],d)-keep;
      }
      for (let m=0; m<k; m++) {
        const delta=add+penalty[m];
        if (delta<best) {best=delta; from=m; to=cand;}
      }
    }
    if (from<0) break;
    medoids[from]=to;
  }
  return { clustering: Array.from(a).map(x => x + 1), medoids };
}

// ---------- k-means on MDS coordinates ----------
function kmeans(coords, k, iters = 50) {
  const n = coords.length, d = coords[0].length;
  let seeds = []; let step = Math.floor(n / k);
  for (let i = 0; i < k; i++) seeds.push(coords[(i * step) % n].slice());
  let assign = new Int32Array(n);
  for (let it = 0; it < iters; it++) {
    for (let j = 0; j < n; j++) {
      let bd = Infinity, bi = 0;
      for (let c = 0; c < k; c++) {
        let s = 0; for (let x = 0; x < d; x++) s += (coords[j][x] - seeds[c][x]) ** 2;
        if (s < bd) { bd = s; bi = c; }
      }
      assign[j] = bi;
    }
    const sums = Array.from({ length: k }, () => new Float64Array(d)), cnt = new Int32Array(k);
    for (let j = 0; j < n; j++) { cnt[assign[j]]++; for (let x = 0; x < d; x++) sums[assign[j]][x] += coords[j][x]; }
    for (let c = 0; c < k; c++) if (cnt[c]) for (let x = 0; x < d; x++) seeds[c][x] = sums[c][x] / cnt[c];
  }
  return Array.from(assign).map(x => x + 1);
}

// ---------- hierarchical (average linkage) on distances ----------

// ---------- Cluster validity indices ----------
function silhouette(D, labels) {
  const n = D.length, groups = {};
  labels.forEach((l, i) => (groups[l] = groups[l] || []).push(i));
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const own = groups[labels[i]];
    if (own.length <= 1) { continue; }
    const a = own.reduce((s, j) => s + (j === i ? 0 : D[i][j]), 0) / (own.length - 1);
    let b = Infinity;
    for (const l in groups) { if (+l === labels[i]) continue;
      const g = groups[l]; const avg = g.reduce((s, j) => s + D[i][j], 0) / g.length;
      if (avg < b) b = avg;
    }
    // Un solo grupo o dos distancias nulas no dan información de separación.
    if (Number.isFinite(b) && Math.max(a, b) > 0) sum += (b - a) / Math.max(a, b);
  }
  return sum / n;
}
function dunn(D, labels) {
  const groups = {};
  labels.forEach((l, i) => (groups[l] = groups[l] || []).push(i));
  const ids = Object.keys(groups);
  let minInter = Infinity, maxIntra = 0;
  for (const g of ids) {
    const pts = groups[g];
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++)
      if (D[pts[a]][pts[b]] > maxIntra) maxIntra = D[pts[a]][pts[b]];
  }
  for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
    const A = groups[ids[x]], B = groups[ids[y]];
    for (const a of A) for (const b of B) if (D[a][b] < minInter) minInter = D[a][b];
  }
  return maxIntra === 0 || !Number.isFinite(minInter) ? 0 : minInter / maxIntra;
}
function connectivity(D, labels, L = 10) {
  const n = D.length;
  L = Math.min(L, n - 1);
  const nn = [];
  for (let i = 0; i < n; i++) {
    const order = [...Array(n).keys()].filter(j => j !== i).sort((p, q) => D[i][p] - D[i][q]);
    nn.push(order.slice(0, L));
  }
  let conn = 0;
  for (let i = 0; i < n; i++) for (let r = 0; r < L; r++) {
    const j = nn[i][r];
    if (labels[i] !== labels[j]) conn += 1 / (r + 1);
  }
  return conn;
}

// ---------- Hipervolumen (réplica de la función R) ----------
// objetivos: minimizar k, -Dunn, Connectivity, -Silhouette ; normalizar [0,1]; ref=2
function hypervolume(rows) {
  const obj = rows.map(r => [Number(r.k), -Number(r.Dunn), Number(r.Connectivity), -Number(r.Silhouette)]);
  for (let c = 0; c < 4; c++) {
    let mn = Infinity, mx = -Infinity;
    obj.forEach(o => { if (o[c] < mn) mn = o[c]; if (o[c] > mx) mx = o[c]; });
    obj.forEach(o => { o[c] = (mx === mn) ? 0 : Math.round(((o[c] - mn) / (mx - mn)) * 1e4) / 1e4; });
  }
  return obj.map(o => o.reduce((p, v) => p * (2 - v), 1));
}

// ---------- medoids ----------
function generalMedoid(D) {
  const means = D.map(r => r.reduce((a, b) => a + b, 0) / r.length);
  return means.indexOf(Math.min(...means));
}
function clusterMedoids(D, labels) {
  const groups = {};
  labels.forEach((l, i) => (groups[l] = groups[l] || []).push(i));
  const out = {};
  for (const l in groups) {
    const pts = groups[l];
    let bm = pts[0], bd = Infinity;
    for (const p of pts) { const m = pts.reduce((s, q) => s + D[p][q], 0) / pts.length; if (m < bd) { bd = m; bm = p; } }
    out[l] = bm;
  }
  return out;
}

// ---------- node support (recurrence of each clade across all trees) ----------
function nodeSupport(medoidTree, trees, taxa) {
  const taxonIndex = Object.create(null); taxa.forEach((t, i) => taxonIndex[t] = i);
  const n = taxa.length, words = (n >> 5) + 1;
  const counts = new Map();
  for (const tr of trees) {
    const cl = bipartitions(tr, taxonIndex);
    const seen = new Set();
    for (const bs of cl) { const k = canonicalKey(bs, words, n); seen.add(k); }
    for (const k of seen) counts.set(k, (counts.get(k) || 0) + 1);
  }
  // annotate medoid tree internal nodes
  (function rec(node) {
    if (!node.children.length) { node._bs = null; return; }
    node.children.forEach(rec);
    const bs = new Uint32Array(words);
    let size=0;
    (function collect(nn){
      if (!nn.children.length) {
        const idx=taxonIndex[nn.name];
        bs[idx>>5] |= 1 << (idx&31);
        size++;
      } else nn.children.forEach(collect);
    })(node);
    const k = canonicalKey(bs, words, n);
    // Una raíz insertada junto a una punta induce una partición trivial
    // presente incluso al orientar los otros árboles por otro taxón.
    node.support = size >= n-1 ? 1 : (counts.get(k) || 0) / trees.length;
  })(medoidTree);
  return medoidTree;
}


/* =====================================================================
 * Fidelidad a la plataforma original en R (Acosta Méndez, 2024).
 *
 * Detalle que cambia los resultados: en el R la matriz RF se pasa a
 * kmeans/pam/fanny/clara SIN diss=TRUE, es decir NO como disimilitud.
 * Cada árbol se trata como un vector de sus distancias RF al resto y el
 * agrupamiento ocurre en espacio EUCLÍDEO sobre esas filas. En cambio,
 * los índices (Dunn, Connectivity, Silhouette) sí se calculan con la
 * matriz RF como disimilitud. Se replica esa asimetría.
 *
 *   distancia_arboles <- RF.dist(arboles, normalize=TRUE)
 *   distancia_arboles <- round(distancia_arboles, 2)   <- se replica
 *   distancia_arboles <- as.matrix(distancia_arboles)
 * =================================================================== */

// redondeo a 2 decimales, como round(RF.dist(...), 2) en el R
function roundMatrix2(D) {
  return D.map(r => r.map(v => Math.round(v * 100) / 100));
}

// distancias euclídeas entre las FILAS de la matriz RF (el espacio en que agrupa el R)
function euclideanFromRows(X) {
  const n = X.length, E = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let s = 0;
      for (let d = 0; d < X[i].length; d++) { const t = X[i][d] - X[j][d]; s += t * t; }
      const v = Math.sqrt(s); E[i][j] = v; E[j][i] = v;
    }
  }
  return E;
}

/* ---- PRNG determinista: reemplaza a set.seed(2) del R ---- */
function rng(seed) {
  let s = seed >>> 0;
  return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/* ---- FANNY (fuzzy analysis clustering), memb.exp = 1.1 ----
   Minimiza  sum_v [ sum_ij u_iv^m u_jv^m d_ij / (2 sum_j u_jv^m) ]
   (Kaufman & Rousseeuw). Asignación dura = máxima pertenencia. */
function fanny(E, k, membExp, iters) {
  membExp = membExp || 1.1; iters = iters || 300;
  const n = E.length, m = membExp;
  // Inicialización desde PAM: fanny con memb.exp bajo (1.1) es casi dura y
  // desde membresías uniformes se queda en un punto silla (todo un clúster).
  const p0 = pam(E, k);
  let U = Array.from({ length: n }, (_, i) => {
    const r = new Float64Array(k).fill(0.1 / (k - 1 || 1));
    r[p0.clustering[i] - 1] = 0.9;
    return Array.from(r);
  });
  // La potencia de cada pertenencia es constante dentro de la columna.
  const powered = new Float64Array(n), a = new Float64Array(n), lg = new Float64Array(k);
  const K = Array.from({ length: n }, () => new Float64Array(k));

  for (let it = 0; it < iters; it++) {
    for (let v = 0; v < k; v++) {
      // b_v = sum_j u_jv^m
      let b = 0;
      for (let j = 0; j < n; j++) {
        powered[j] = Math.pow(U[j][v], m);
        b += powered[j];
      }
      b = Math.max(b, 1e-12);
      // a_iv = sum_j u_jv^m d_ij      y      N_v = sum_i u_iv^m a_iv
      let N = 0;
      for (let i = 0; i < n; i++) {
        let s = 0;
        const Ei = E[i];
        for (let j = 0; j < n; j++) if (j !== i) s += powered[j] * Ei[j];
        a[i] = s; N += powered[i] * s;
      }
      const Cv = N / (2 * b);   // coste del clúster v
      // ∂C/∂u_iv = 0 con la restricción sum_v u_iv = 1  ->  u_iv ∝ (1/K_iv)^(1/(m-1))
      for (let i = 0; i < n; i++) K[i][v] = Math.max(1e-12, (a[i] - Cv) / b);
    }
    let delta = 0;
    for (let i = 0; i < n; i++) {
      // en log para sobrevivir al exponente 1/(m-1) = 10 con m = 1.1
      let mx = -Infinity;
      for (let v = 0; v < k; v++) { lg[v] = -Math.log(K[i][v]) / (m - 1); if (lg[v] > mx) mx = lg[v]; }
      let s = 0;
      for (let v = 0; v < k; v++) { lg[v] = Math.exp(lg[v] - mx); s += lg[v]; }
      for (let v = 0; v < k; v++) {
        const nv = lg[v] / (s || 1e-12);
        delta = Math.max(delta, Math.abs(nv - U[i][v]));
        U[i][v] = nv;
      }
    }
    if (delta < 1e-7) break;
  }
  const labels = U.map(u => { let b = 0; for (let v = 1; v < u.length; v++) if (u[v] > u[b]) b = v; return b + 1; });
  return { clustering: relabel(labels), membership: U };
}

/* ---- CLARA: PAM sobre muestras (R: samples=5, sampsize=40+2k) ---- */
function clara(X, k, E) {
  const n = X.length, rnd = rng(2 + k);
  const sampsize = Math.min(n, 40 + 2 * k), samples = 5;
  let best = null, bestCost = Infinity;
  for (let s = 0; s < samples; s++) {
    // muestra aleatoria sin reemplazo
    const idx = [];
    const pool = Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < sampsize; i++) { const j = Math.floor(rnd() * pool.length); idx.push(pool.splice(j, 1)[0]); }
    const sub = idx.map(i => idx.map(j => E[i][j]));
    const r = pam(sub, k);
    const meds = r.medoids.map(mi => idx[mi]);
    // asigna TODOS los puntos al medoide más cercano y evalúa el coste global
    let cost = 0;
    const labels = new Array(n);
    for (let i = 0; i < n; i++) {
      let b = 0, bd = E[i][meds[0]];
      for (let v = 1; v < meds.length; v++) if (E[i][meds[v]] < bd || meds[v]===i) { bd = E[i][meds[v]]; b = v; }
      labels[i] = b + 1; cost += bd;
    }
    if (cost < bestCost) { bestCost = cost; best = { clustering: labels, medoids: meds }; }
  }
  return best;
}

/* ---- DBSCAN. Réplica del R: minPts=5, k=4, eps = codo de la curva kNN ---- */
function knnDist(E, k) {
  return E.map(row => {
    const d = Array.from(row).slice().sort((a, b) => a - b);
    return d[Math.min(k, d.length - 1)]; // d[0] es la distancia a sí mismo (0)
  });
}
function dbscanEps(E, k) {
  const d = knnDist(E, k).map(v => Math.round(v * 1000) / 1000).sort((a, b) => a - b);
  let pos = 0, mx = -Infinity;
  for (let i = 0; i < d.length - 1; i++) { const diff = d[i + 1] - d[i]; if (diff > mx) { mx = diff; pos = i; } }
  return d[pos];
}
function dbscan(E, eps, minPts) {
  const n = E.length, labels = new Array(n).fill(0); // 0 = ruido (como en R)
  let cid = 0;
  const neigh = i => { const o = []; for (let j = 0; j < n; j++) if (E[i][j] <= eps) o.push(j); return o; };
  const visited = new Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    visited[i] = true;
    let N = neigh(i);
    if (N.length < minPts) continue;         // ruido, por ahora
    cid++; labels[i] = cid;
    for (let q = 0; q < N.length; q++) {
      const j = N[q];
      if (!visited[j]) {
        visited[j] = true;
        const N2 = neigh(j);
        if (N2.length >= minPts) N2.forEach(x => { if (N.indexOf(x) < 0) N.push(x); });
      }
      if (labels[j] === 0) labels[j] = cid;
    }
  }
  return labels;
}

/* ---- SOM: grilla hexagonal i×i, entrenamiento en línea (R: rlen=1000, alpha .05→.01)
       Los clústeres son las neuronas ganadoras ocupadas (predict()$unit.classif). ---- */
function somClusters(X, side, rlen) {
  rlen = rlen || 1000;
  const n = X.length, dim = X[0].length, nodes = side * side, rnd = rng(2 + side);
  // posiciones hexagonales de la grilla
  const px = [], py = [];
  for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) { px.push(c + (r % 2) * 0.5); py.push(r * Math.sqrt(3) / 2); }
  // pesos iniciales: muestras al azar del conjunto
  const W = Array.from({ length: nodes }, () => Array.from(X[Math.floor(rnd() * n)]));
  const radius0 = Math.max(1, side / 2);
  for (let t = 0; t < rlen; t++) {
    const prog = t / rlen;
    const alpha = 0.05 + (0.01 - 0.05) * prog;
    const radius = radius0 * (1 - prog) + 0.5;
    const i = Math.floor(rnd() * n), x = X[i];
    // neurona ganadora
    let bmu = 0, bd = Infinity;
    for (let u = 0; u < nodes; u++) {
      let s = 0;
      for (let d = 0; d < dim; d++) { const df = x[d] - W[u][d]; s += df * df; }
      if (s < bd) { bd = s; bmu = u; }
    }
    for (let u = 0; u < nodes; u++) {
      const gx = px[u] - px[bmu], gy = py[u] - py[bmu];
      const gd2 = gx * gx + gy * gy;
      if (gd2 > radius * radius) continue;
      const h = alpha * Math.exp(-gd2 / (2 * radius * radius));
      for (let d = 0; d < dim; d++) W[u][d] += h * (x[d] - W[u][d]);
    }
  }
  // asignación final
  const unit = X.map(x => {
    let bmu = 0, bd = Infinity;
    for (let u = 0; u < nodes; u++) {
      let s = 0;
      for (let d = 0; d < dim; d++) { const df = x[d] - W[u][d]; s += df * df; }
      if (s < bd) { bd = s; bmu = u; }
    }
    return bmu;
  });
  return relabel(unit.map(u => u + 1));
}

/* ---- MST-kNN: intersección de grafo kNN y árbol de expansión mínima,
       aplicada de forma recursiva sobre cada componente (Inostroza-Ponta). ---- */
function mstknn(E) {
  const n = E.length;
  const labels = new Array(n).fill(0);
  let next = 1;
  const work = [Array.from({ length: n }, (_, i) => i)];
  while (work.length) {
    const S_ = work.pop();
    const m = S_.length;
    if (m <= 2) { S_.forEach(i => labels[i] = next); next++; continue; }
    // MST (Prim) sobre el subconjunto
    const inT = new Array(m).fill(false), best = new Float64Array(m).fill(Infinity), par = new Int32Array(m).fill(-1);
    best[0] = 0;
    const edges = [];
    for (let it = 0; it < m; it++) {
      let u = -1, bd = Infinity;
      for (let i = 0; i < m; i++) if (!inT[i] && best[i] < bd) { bd = best[i]; u = i; }
      inT[u] = true;
      if (par[u] >= 0) edges.push([u, par[u], E[S_[u]][S_[par[u]]]]);
      for (let v = 0; v < m; v++) if (!inT[v] && E[S_[u]][S_[v]] < best[v]) { best[v] = E[S_[u]][S_[v]]; par[v] = u; }
    }
    // k = min(floor(ln(m)), grado máx del MST)
    const deg = new Int32Array(m);
    edges.forEach(([a, b]) => { deg[a]++; deg[b]++; });
    const kk = Math.max(1, Math.min(Math.floor(Math.log(m)), Math.max(...deg)));
    // grafo kNN
    const knnSet = new Set();
    for (let i = 0; i < m; i++) {
      const order = Array.from({ length: m }, (_, j) => j).filter(j => j !== i)
        .sort((a, b) => E[S_[i]][S_[a]] - E[S_[i]][S_[b]]).slice(0, kk);
      order.forEach(j => knnSet.add(Math.min(i, j) + ':' + Math.max(i, j)));
    }
    // intersección MST ∩ kNN
    const keep = edges.filter(([a, b]) => knnSet.has(Math.min(a, b) + ':' + Math.max(a, b)));
    // componentes conexas del grafo resultante
    const adj = Array.from({ length: m }, () => []);
    keep.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const seen = new Array(m).fill(false);
    const comps = [];
    for (let i = 0; i < m; i++) {
      if (seen[i]) continue;
      const q = [i]; seen[i] = true; const c = [];
      while (q.length) { const u = q.pop(); c.push(u); adj[u].forEach(v => { if (!seen[v]) { seen[v] = true; q.push(v); } }); }
      comps.push(c);
    }
    if (comps.length === 1) { S_.forEach(i => labels[i] = next); next++; }
    else comps.forEach(c => work.push(c.map(i => S_[i])));
  }
  return relabel(labels);
}

// reetiqueta a 1..k consecutivos preservando el orden de aparición
function relabel(labels) {
  const map = new Map(); let next = 1;
  return labels.map(l => { if (!map.has(l)) map.set(l, next++); return map.get(l); });
}

/* ---- PCA sobre las filas de la matriz RF (lo que hace fviz_cluster del R) ----
   fviz_cluster(obj, data = distancia_arboles) aplica prcomp() a `data` y
   grafica Dim1/Dim2 con su % de varianza. No es lo mismo que MDS clásico. */
function pcaRows(X, dim) {
  dim = dim || 2;
  const n = X.length, p = X[0].length;
  if (n === 1) return { scores: [Array(dim).fill(0)], pct: Array(dim).fill(0) };
  const mean = new Float64Array(p);
  for (let j = 0; j < p; j++) { let s = 0; for (let i = 0; i < n; i++) s += X[i][j]; mean[j] = s / n; }
  const C = X.map(r => Float64Array.from(r, (v, j) => v - mean[j]));
  // potencias iteradas con deflación sobre la matriz de covarianza (n×p, p puede ser grande)
  const comps = [], vars = [];
  const Cw = C.map(r => Float64Array.from(r));
  let totVar = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) totVar += C[i][j] * C[i][j];
  totVar /= (n - 1);
  for (let d = 0; d < dim; d++) {
    let v = new Float64Array(p);
    const rnd = rng(7 + d);
    for (let j = 0; j < p; j++) v[j] = rnd() - 0.5;
    let norm = Math.hypot(...v); for (let j = 0; j < p; j++) v[j] /= norm;
    let lambda = 0;
    for (let it = 0; it < 300; it++) {
      // w = C^T (C v) / (n-1)
      const Cv = new Float64Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < p; j++) s += Cw[i][j] * v[j]; Cv[i] = s; }
      const w = new Float64Array(p);
      for (let j = 0; j < p; j++) { let s = 0; for (let i = 0; i < n; i++) s += Cw[i][j] * Cv[i]; w[j] = s / (n - 1); }
      norm = Math.sqrt(w.reduce((a, b) => a + b * b, 0)) || 1e-12;
      let diff = 0;
      for (let j = 0; j < p; j++) { const nv = w[j] / norm; diff = Math.max(diff, Math.abs(nv - v[j])); v[j] = nv; }
      lambda = norm;
      if (diff < 1e-9) break;
    }
    comps.push(v); vars.push(lambda);
    // deflación
    for (let i = 0; i < n; i++) {
      let s = 0; for (let j = 0; j < p; j++) s += Cw[i][j] * v[j];
      for (let j = 0; j < p; j++) Cw[i][j] -= s * v[j];
    }
  }
  const scores = C.map(r => comps.map(v => { let s = 0; for (let j = 0; j < p; j++) s += r[j] * v[j]; return s; }));
  const pct = vars.map(v => totVar > 0 ? (v / totVar) * 100 : 0);
  return { scores, pct };
}

/* =====================================================================
 * Parsimonia (Fitch, caracteres no aditivos)
 *
 * Ni el pipeline en R ni la memoria calculan el puntaje de parsimonia: lo
 * produce TNT antes, fuera de la herramienta. Aquí sí se calcula, a partir
 * de la matriz de caracteres, para poder (a) mostrarlo por árbol y (b)
 * detectar topologías que NO son más parsimoniosas coladas en el conjunto.
 *
 * Advertencia: TNT puede tratar caracteres como aditivos (ordenados) vía
 * `ccode`, y este cálculo los asume todos no aditivos. Si la matriz original
 * declaraba caracteres ordenados, el número no coincidirá con el de TNT.
 * =================================================================== */

// tokeniza una fila de estados TNT: "01?[01]-2" -> ['0','1','?','01','-','2']
function tntTokens(s) { return PFImport.tokens(s); }

// máscara de estados; '?' y '-' se tratan como faltantes (cualquier estado)
const PARS_ALL = 0xFFFFFFFF | 0;
const GAP_STATE = 31;   // reservado si '-' se trata como estado propio
function stateMask(tok, gapAsState) {
  if (tok === '?') return PARS_ALL;
  if (tok === '-') return gapAsState ? (1 << GAP_STATE) : PARS_ALL;
  let m = 0;
  for (const c of tok) { const d = parseInt(c, 36); if (!isNaN(d)) m |= 1 << d; }
  return m || PARS_ALL;
}

/* --- Wagner (Farris): caracteres aditivos/ordenados ---
   El estado de cada nodo es un intervalo [min,max]; cuando los intervalos de
   dos hijos son disjuntos, el coste es la distancia entre ellos. Fitch cobra
   1 paso pase lo que pase; Wagner cobra la distancia real entre estados. */
function stateRange(tok, nst, gapAsState) {
  if (tok === '?') return [0, gapAsState ? nst : nst - 1];
  if (tok === '-') return gapAsState ? [nst, nst] : [0, nst - 1];
  const v = [];
  for (const c of tok) { const d = parseInt(c, 36); if (!isNaN(d)) v.push(d); }
  if (!v.length) return [0, nst - 1];
  return [Math.min.apply(null, v), Math.max.apply(null, v)];
}

/* Sankoff y los pesos implícitos usan el mismo motor y la misma orientación
   de la raíz del módulo de inferencia. Empaqueta una sola vez cada análisis.
   No introducir resoluciones binarias arbitrarias en una politomía. */
function PFMakeTreeScorer(matrix, opts = {}) {
  const custom = opts.implied > 0 || Object.keys(opts.costs || {}).length > 0;
  if (!custom) return tree => parsimonyScoreEx(tree, matrix, opts);
  const need = (es, en, pt) => {
    const err = new Error(opts.lang === 'en' ? en : opts.lang === 'pt' ? pt : es);
    err.code = 'PF_UNSUPPORTED';
    throw err;
  };
  if (typeof PFSearch === 'undefined') need('Falta el motor de inferencia', 'Inference engine unavailable', 'Motor de inferência indisponível');
  const taxa = Object.keys(matrix);
  const index = new Map(taxa.map((tx, i) => [tx,i]));
  let data;
  try {
    data = PFSearch.packData(matrix, taxa, opts);
  } catch (err) {
    if (/^Sankoff/.test(err.message)) err.code = 'PF_UNSUPPORTED';
    throw err;
  }
  return function score(tree) {
    const t = PFSearch.newTree(taxa.length), seen = new Set();
    let next = t.n;
    const badTaxa = () => need('Revise los taxones del árbol y la matriz', 'Check the tree and matrix taxa', 'Confira os táxons da árvore e da matriz');
    function visit(node) {
      if (!node.children.length) {
        const id = index.get(node.name);
        if (id == null || seen.has(id)) badTaxa();
        seen.add(id);
        return id;
      }
      if (node.children.length !== 2) need(
        'Sankoff y los pesos implícitos requieren árboles binarios con raíz de dos ramas.',
        'Sankoff and implied weights require binary trees with a two-branch root.',
        'Sankoff e os pesos implícitos exigem árvores binárias com raiz de dois ramos.'
      );
      const id = next++;
      if (id >= t.nNode) badTaxa();
      const a = visit(node.children[0]), b = visit(node.children[1]);
      t.left[id] = a; t.right[id] = b; t.up[a] = id; t.up[b] = id;
      return id;
    }
    t.root = visit(tree);
    if (seen.size !== t.n) badTaxa();
    return PFSearch.scoreFull(t, data, Infinity);
  };
}

/**
 * opts = { ordered:[idx], inactive:Set|[idx], weights:{idx:w}, nst, gapAsState, costs, implied }
 * Replica lo que declara `ccode` en TNT: aditividad (+/-), activación ([/])
 * y peso (/N). Un carácter inactivo no aporta pasos; el peso multiplica.
 */
function parsimonyScoreEx(tree, matrix, opts) {
  opts = opts || {};
  if (opts.implied > 0 || Object.keys(opts.costs || {}).length) return PFMakeTreeScorer(matrix, opts)(tree);
  const names = Object.keys(matrix);
  if (!names.length) return null;
  const nchar = matrix[names[0]].length;
  const ord = new Set(opts.ordered || []);
  const off = new Set(opts.inactive || []);
  const wts = opts.weights || {};
  const nst = opts.nst || 8, gap = !!opts.gapAsState;
  let total = 0;
  for (let c = 0; c < nchar; c++) {
    if (off.has(c)) continue;
    const steps = charSteps(tree, matrix, c, ord.has(c), nst, gap);
    const w = wts[c] == null ? 1 : wts[c];
    total += steps * w;
  }
  return total;
}

// pasos de un solo carácter
function charSteps(tree, matrix, c, isOrdered, nst, gapAsState) {
  let steps = 0;
  if (isOrdered) {
    (function down(nd) {
      if (!nd.children || !nd.children.length) {
        const row = matrix[nd.name];
        return stateRange(row ? row[c] : '?', nst, gapAsState);
      }
      if (nd.children.length > 2) {
        // Politomía dura. La suma de distancias a los intervalos de los
        // hijos se minimiza entre las dos medianas de sus extremos.
        const ranges = nd.children.map(down);
        const ends = ranges.flat().sort((a,b) => a-b);
        const lo = ends[ranges.length - 1], hi = ends[ranges.length];
        for (const [a,b] of ranges) steps += Math.max(a - lo, lo - b, 0);
        return [lo,hi];
      }
      let cur = null;
      for (const kid of nd.children) {
        const a = down(kid);
        if (cur === null) cur = a;
        else {
          const lo = Math.max(cur[0], a[0]), hi = Math.min(cur[1], a[1]);
          if (lo <= hi) cur = [lo, hi];
          else if (cur[1] < a[0]) { steps += a[0] - cur[1]; cur = [cur[1], a[0]]; }
          else { steps += cur[0] - a[1]; cur = [a[1], cur[0]]; }
        }
      }
      return cur;
    })(tree);
  } else {
    (function down(nd) {
      if (!nd.children || !nd.children.length) {
        const row = matrix[nd.name];
        return row ? stateMask(row[c], gapAsState) : PARS_ALL;
      }
      if (nd.children.length > 2) {
        // Fitch generalizado. Un estado cuesta un paso por cada hijo
        // que no lo admite. No introducir nodos binarios según el orden.
        const counts = new Uint32Array(32);
        for (const child of nd.children) {
          let mask = down(child);
          while (mask) {
            counts[31-Math.clz32(mask & -mask)]++;
            mask &= mask - 1;
          }
        }
        const best = Math.max(...counts);
        let opt = 0;
        for (let i=0; i<32; i++) if (counts[i] === best) opt |= 1 << i;
        steps += nd.children.length - best;
        return opt;
      }
      let s = null;
      for (const kid of nd.children) {
        const b = down(kid);
        if (s === null) s = b;
        else { const inter = s & b; if (inter) s = inter; else { s = s | b; steps++; } }
      }
      return s;
    })(tree);
  }
  return steps;
}

// estados observados de un carácter (para el editor)
function charStates(matrix, c) {
  const out = new Set(); let miss = 0, gaps = 0, poly = 0;
  Object.keys(matrix).forEach(n => {
    const t = matrix[n][c];
    if (t === '?') { miss++; return; }
    if (t === '-') { gaps++; return; }
    if (t.length > 1) poly++;
    for (const ch of t) out.add(ch);
  });
  return { states: [...out].sort(), missing: miss, gaps: gaps, poly: poly };
}

function parsimonyScore(tree, matrix, ordered, nst, gapAsState) {
  return parsimonyScoreEx(tree, matrix, {ordered, nst, gapAsState});
}

// compatibilidad: Fitch puro = parsimonyScore sin caracteres ordenados
function fitchScore(tree, matrix) { return parsimonyScore(tree, matrix, [], 8, false); }

/* Lee una lista de caracteres escrita a mano: "14, 61, 276-279, 299".
   Admite rangos con guion o con punto (sintaxis TNT). `base` es 0 o 1. */
function parseCharList(txt, base = 0, nchar = 100000) {
  const out = [];
  String(txt || '').split(/[\s,;]+/).forEach(tok => {
    if (!tok) return;
    const r = /^(\d+)\s*(?:-|\.\.?)\s*(\d+)$/.exec(tok);
    if (r && +r[2] < nchar + base) { for (let i = +r[1]; i <= +r[2]; i++) out.push(i - base); }
    else if (/^\d+$/.test(tok) && +tok < nchar + base) out.push(+tok - base);
  });
  return out.filter(x => x >= 0).sort((a, b) => a - b);
}
function charListToText(arr, base) {
  return (arr || []).map(x => x + base).join(' ');
}

/* Lee el bloque `ccode + ...` de un .tnt y devuelve los índices aditivos.
   TNT numera los caracteres desde 0 y admite rangos con punto: `276.279`. */
function parseCcode(text, nchar = 100000) {
  try {
    const cfg = PFImport.ccode(text, nchar);
    return cfg && cfg.ordered;
  } catch (_) { return null; }
}

// grado máximo de un nodo interno: >2 indica politomías (árbol de consenso)
function maxDegree(tree) {
  let mx = 0;
  (function walk(n) {
    if (n.children && n.children.length) { mx = Math.max(mx, n.children.length); n.children.forEach(walk); }
  })(tree);
  return mx;
}

/* =====================================================================
 * Detección de árboles de consenso colados en el conjunto.
 *
 * Los .tre de TNT suelen traer el consenso pegado al final. Ese árbol no es
 * una solución más parsimoniosa: tiene politomías y, por monotonía de Fitch/
 * Wagner, nunca puede costar menos que los árboles resueltos. Si entra al
 * análisis contamina la matriz RF, el agrupamiento y los medoides.
 *
 * No basta con "tiene politomías y puntúa peor": se comprueba de verdad que
 * sus biparticiones sean EXACTAMENTE el consenso estricto de los demás.
 * =================================================================== */

// clave canónica de una bipartición, para poder compararlas entre árboles
function cladeKeys(tree, taxonIndex) {
  const n = Object.keys(taxonIndex).length;
  const out = new Set();
  bipartitions(tree, taxonIndex).forEach(bs => {
    let cnt = 0;
    for (let i = 0; i < n; i++) if (bs[i >> 5] & (1 << (i & 31))) cnt++;
    if (cnt <= 1 || cnt >= n) return;             // trivial
    // se normaliza al lado que NO contiene al taxón 0, para que A|B == B|A
    const flip = !!(bs[0] & 1);
    const bits = [];
    for (let i = 0; i < n; i++) {
      const on = !!(bs[i >> 5] & (1 << (i & 31)));
      if (on !== flip) bits.push(i);
    }
    out.add(bits.join(','));
  });
  return out;
}

/**
 * Devuelve los índices de los árboles que son el consenso estricto del resto.
 * Requiere politomías (un árbol resuelto no puede ser consenso de un conjunto
 * en conflicto) y coincidencia exacta de biparticiones.
 */
function findConsensusTrees(trees, taxa) {
  const n = trees.length;
  if (n < 3) return [];
  const taxonIndex = Object.create(null);
  taxa.forEach((t, i) => taxonIndex[t] = i);
  const keys = trees.map(t => cladeKeys(t, taxonIndex));
  const polys = [];
  for (let i = 0; i < n; i++) if (maxDegree(trees[i]) > 2) polys.push(i);
  if (!polys.length) return [];
  const found = [];
  polys.forEach(i => {
    // consenso estricto de todos los demás (excluyendo otros candidatos ya hallados)
    let inter = null;
    for (let j = 0; j < n; j++) {
      if (j === i || found.indexOf(j) >= 0 || polys.indexOf(j) >= 0) continue;
      if (inter === null) { inter = new Set(keys[j]); continue; }
      const next = new Set();
      keys[j].forEach(k => { if (inter.has(k)) next.add(k); });
      inter = next;
    }
    if (!inter) return;
    if (inter.size !== keys[i].size) return;
    let same = true;
    keys[i].forEach(k => { if (!inter.has(k)) same = false; });
    if (same) found.push(i);
  });
  return found;
}
