/* ======================================================================
 * PaleoForest — Cliente Paleobiology Database (PBDB)
 * Réplica del comportamiento del pipeline original en R:
 *   pbdb_occurrences(base_name=..., show=c("coords","classext"), vocab="pbdb")
 *   pbdb_temp_range(..., rank="species")  ->  FAD / LAD
 *   emparejamiento por stringdist(method="lv") <= 4  |  coincidencia de prefijo
 *   estados: encontrada / AMBIGUO / NO ENCONTRADA
 * La consulta usa la red solo bajo acción explícita del
 * usuario. Sin conexión, el flujo continúa con ingreso manual.
 * ==================================================================== */
(function (global) {
  'use strict';

  const ENDPOINT = 'https://paleobiodb.org/data1.2/occs/taxa.json';
  const CHUNK = 12;          // nombres por consulta (mantiene la URL corta)
  const LV_MAX = 4;          // umbral Levenshtein del R original

  /* ---------- distancia de Levenshtein ---------- */
  function lev(a, b) {
    a = String(a); b = String(b);
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = new Array(n + 1), cur = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = cur; cur = tmp;
    }
    return prev[n];
  }

  // "Arackar_licanantay" -> "Arackar licanantay"  (formatear_nombre_especies del R)
  function formatName(t) { return String(t ?? '').replace(/[_\s]+/g, ' ').trim(); }
  const norm = s => formatName(s).toLowerCase();

  /* ---------- consulta HTTP ---------- */
  function fetchChunk(names, signal) {
    const url = ENDPOINT + '?base_name=' + encodeURIComponent(names.join(','))
      + '&show=app,classext&vocab=pbdb&limit=all';
    return fetch(url, { signal: signal })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => (j && j.records) || []);
  }

  /* ---------- rango temporal por registro PBDB ---------- */
  // JSON puede devolver números o decimales en texto. No convertir vacíos en cero.
  function ageNumber(value) {
    if (typeof value === 'number') return value;
    if (typeof value !== 'string' || !/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) return NaN;
    return Number(value);
  }
  function record(r) {
    const name = formatName(r?.taxon_name || r?.accepted_name || r?.nam);
    if (!name) return null;
    // No mezclar dos pares distintos ni ocultar errores de un par con el otro.
    const app = 'firstapp_max_ma' in r || 'lastapp_min_ma' in r;
    const fad = ageNumber(app ? r.firstapp_max_ma : r.max_ma);
    const lad = ageNumber(app ? r.lastapp_min_ma : r.min_ma);
    if (!Number.isFinite(fad) || !Number.isFinite(lad) || lad < 0 || fad < lad) return null;
    const ids = {};
    for (const field of ['taxon_no','orig_no','accepted_no','reference_no','oid','acc','rid']) {
      if (r[field] != null && String(r[field]).trim()) ids[field] = String(r[field]).trim();
    }
    const source = ['Paleobiology Database', name, ...Object.entries(ids).map(([k,v]) => k+'='+v)].join(' · ');
    return {name, fad, lad, ...ids, source, rank:r.taxon_rank || r.rnk || '',
      family:r.family || '', genus:r.genus || '', clazz:r.class || ''};
  }

  /**
   * Consulta PBDB para una lista de taxones y devuelve, por cada uno:
   *   { tip, status:'found'|'ambiguous'|'notfound'|'error', match, fad, lad, hierarchy, family, genus, clazz }
   * onProgress(done, total, currentName)
   */
  function lookup(tips, opts) {
    opts = opts || {};
    const onProgress = opts.onProgress || function () { };
    const signal = opts.signal;
    const queries = tips.map(formatName);
    const out = [];
    let i = 0;

    function step() {
      if (i >= queries.length) return Promise.resolve(out);
      const slice = queries.slice(i, i + CHUNK);
      const tipSlice = tips.slice(i, i + CHUNK);
      onProgress(i, queries.length, slice[0]);
      const names = slice.filter(Boolean);
      return (names.length ? fetchChunk(names, signal) : Promise.resolve([]))
        .then(records => {
          const rows = records.map(record).filter(Boolean);
          tipSlice.forEach(tip => {
            const q = norm(tip);
            const exact = []; let partial = [];
            if (q) for (const row of rows) {
              const p = norm(row.name);
              if (p === q) exact.push(row);
              else if (p.includes(q) || q.includes(p) ||
                (Math.abs(q.length-p.length) <= LV_MAX && lev(q,p) <= LV_MAX)) partial.push(row);
            }
            // Una coincidencia exacta única gana: las parciales (especies del
            // mismo género y nombres a <= 4 letras, como Camarasaurus frente a
            // Alamosaurus) solo se consideran cuando no hay ninguna exacta.
            // Antes bastaba una parcial para declarar ambiguo, y con géneros
            // terminados en "-saurus" casi ningún taxón recibía edad.
            if (exact.length === 1) partial = [];
            // Una coincidencia parcial, incluso única, nunca actualiza la edad.
            if (!exact.length && !partial.length) out.push({tip, status:'notfound'});
            else if (exact.length !== 1 || partial.length) {
              out.push({tip, status:'ambiguous', candidates:exact.concat(partial)});
            } else {
              const r = exact[0];
              out.push({...r, tip, status:'found', match:r.name,
                hierarchy:global.GEO ? global.GEO.hierarchyAt(r.fad) : null,
                hierarchyEnd:global.GEO ? global.GEO.hierarchyAt(r.lad) : null});
            }
          });
          i += CHUNK;
          onProgress(Math.min(i, queries.length), queries.length, '');
          return step();
        });
    }
    return step();
  }



  /* ---------- clado de referencia ----------
     Saurópodo, terópodo y ornitisquio NO son rangos linneanos: son clados, y
     `classext` sólo devuelve rangos (class, order, family). El linaje completo
     se pide aparte, con rel=all_parents, y se busca en él el primero de la
     lista. Una consulta más por taxón, así que se cachea. */
  const CLADES = [
    { key: 'sauropoda', names: ['Sauropoda'] },
    { key: 'theropoda', names: ['Theropoda'] },
    { key: 'ornithischia', names: ['Ornithischia'] },
    { key: 'crocodylomorpha', names: ['Crocodylomorpha', 'Crocodyliformes'] },
    { key: 'pterosauria', names: ['Pterosauria'] },
    { key: 'mammalia', names: ['Mammalia', 'Mammaliaformes'] },
    { key: 'testudinata', names: ['Testudinata', 'Testudines'] }
  ];
  const cladeCache = {};

  /** Devuelve la clave del clado, o '' si no está en la lista o no se conoce. */
  async function cladeOf(name) {
    const q = String(name || '').replace(/_/g, ' ').trim();
    if (!q) return '';
    if (cladeCache[q] !== undefined) return cladeCache[q];
    try {
      const url = 'https://paleobiodb.org/data1.2/taxa/list.json?base_name=' +
        encodeURIComponent(q) + '&rel=all_parents&vocab=pbdb&limit=all';
      const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('PBDB ' + r.status);
      const j = await r.json();
      const names = ((j && j.records) || []).map(x => String(x.taxon_name || x.nam || ''));
      let hit = '';
      for (let i = 0; i < CLADES.length && !hit; i++)
        if (CLADES[i].names.some(n => names.indexOf(n) >= 0)) hit = CLADES[i].key;
      cladeCache[q] = hit;
      return hit;
    } catch (e) { cladeCache[q] = ''; return ''; }
  }

  /** Resuelve una lista, en tandas. cb(hechos, total). */
  async function cladesFor(tips, cb) {
    const out = {};
    for (let i = 0; i < tips.length; i++) {
      out[tips[i]] = await cladeOf(tips[i]);
      if (cb && (i & 3) === 0) cb(i + 1, tips.length);
    }
    if (cb) cb(tips.length, tips.length);
    return out;
  }

  global.PBDB = { lookup: lookup, lev: lev, formatName: formatName, ENDPOINT: ENDPOINT,
    cladeOf: cladeOf, cladesFor: cladesFor, CLADES: CLADES };

})(typeof window !== 'undefined' ? window : globalThis);
