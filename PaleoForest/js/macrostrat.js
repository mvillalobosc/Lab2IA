/* ======================================================================
 * PaleoForest — Cliente Macrostrat
 *
 * Segunda fuente de edades, y por otra vía que PaleoDB: Macrostrat no busca
 * taxones, busca UNIDADES ESTRATIGRÁFICAS. Sirve cuando sabes la formación
 * pero PaleoDB no tiene el taxón: le pides «Hornitos Formation» y devuelve su
 * rango.
 *
 * Cubre pocos casos, y hay que decirlo: el resto de los faltantes no es
 * problema de base de datos, es que nadie publicó un rango para ese taxón. Ahí
 * la única fuente es el paper original, a mano.
 *
 * La edad que devuelve es la de la FORMACIÓN, no la del taxón: el taxón podría
 * ocupar solo una parte de ella. Por eso la fuente se marca aparte.
 *
 * Como PaleoDB: único punto que usa la red, y sólo bajo acción explícita.
 * ==================================================================== */
(function (global) {
  'use strict';

  const ENDPOINT = 'https://macrostrat.org/api/v2/defs/strat_names';
  const UNITS = 'https://macrostrat.org/api/v2/units';

  // JSON puede devolver números o decimales en texto. No convertir vacíos en cero.
  function ageNumber(value) {
    if (typeof value === 'number') return value;
    if (typeof value !== 'string' || !/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) return NaN;
    return Number(value);
  }

  /** Devuelve unidades candidatas para selección explícita. */
  async function findUnit(name) {
    const q = String(name || '').trim();
    if (!q) return [];
    const url = UNITS + '?strat_name=' + encodeURIComponent(q) + '&response=long&format=json';
    const r = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('Macrostrat ' + r.status);
    const j = await r.json();
    const rows = (j && j.success && j.success.data) || [];
    const out = [];
    const seen = new Set();
    rows.forEach(u => {
      const name = String(u?.strat_name_long || u?.unit_name || u?.strat_name || '').trim();
      if (!name) return;
      const fad = ageNumber(u.b_age), lad = ageNumber(u.t_age);
      if (!Number.isFinite(fad) || !Number.isFinite(lad) || lad < 0 || fad < lad) return;
      const ids = {};
      for (const field of ['unit_id','strat_name_id','col_id','ref_id']) {
        if (u[field] != null && String(u[field]).trim()) ids[field] = String(u[field]).trim();
      }
      const refs = (Array.isArray(u.refs) ? u.refs : [u.refs])
        .map(x => String(x?.ref_id ?? x ?? '').trim()).filter(Boolean);
      const source = ['Macrostrat', name, ...Object.entries(ids).map(([k,v]) => k+'='+v),
        ...(refs.length ? ['refs='+refs.join(',')] : [])].join(' · ');
      const item = {name, rank:u.strat_name_rank || '', fad, lad, col:u.col_area || '',
        ...ids, refs, ref:refs[0] || '', source};
      // Las unidades homónimas pueden tener las mismas edades y distintos IDs.
      const key = JSON.stringify(item);
      if (seen.has(key)) return;
      seen.add(key);
      out.push(item);
    });
    // el rango más acotado primero: es el más informativo
    out.sort((a, b) => (a.fad - a.lad) - (b.fad - b.lad));
    return out;
  }

  /** Sugerencias de nombre, para cuando el usuario no sabe cómo se escribe. */
  async function suggest(name) {
    const q = String(name || '').trim();
    if (q.length < 3) return [];
    const r = await fetch(ENDPOINT + '?strat_name_like=' + encodeURIComponent(q) + '&format=json',
      { headers: { Accept: 'application/json' } });
    if (!r.ok) return [];
    const j = await r.json();
    const rows = (j && j.success && j.success.data) || [];
    const out = [], seen = new Set();
    rows.forEach(u => {
      const n = u.strat_name_long || u.strat_name;
      if (!n || seen.has(n)) return;
      seen.add(n);
      out.push({ name: n, rank: u.rank || '' });
    });
    return out.slice(0, 12);
  }

  global.PFMacro = { findUnit: findUnit, suggest: suggest };
})(typeof window !== 'undefined' ? window : globalThis);
