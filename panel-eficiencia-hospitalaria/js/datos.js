/* =====================================================================
   Panel de eficiencia hospitalaria: capa de datos
   Prepara la base para los análisis sin tocar la página, así que también se
   prueba en Node. Hace cuatro cosas:
     · Limpieza: un valor cero o negativo se trata como dato faltante, porque en
       esta base el cero significa "no informado" (un hospital no produce cero
       egresos) y los negativos son errores de carga.
     · Deflactación: remuneraciones y bienes y servicios vienen en miles de pesos
       de cada año; se pasan a miles de pesos de 2023 con el IPC (2023 = 100).
     · Quiebres de serie: compara cada año con el nivel habitual de cada hospital
       (su mediana en los demás años). Si la mediana de esas razones entre
       hospitales supera 2,5 o baja de 0,4, ese año de esa variable se mide de otra
       forma y se marca como quiebre. Se hace dos veces: la segunda vuelta calcula
       el nivel habitual sin los años marcados en la primera.
     · Valores atípicos: en los años sin quiebre, un valor que es más de 5 veces o
       menos de un quinto del nivel habitual de su hospital se marca como atípico.
   El nivel habitual exige al menos 3 años válidos, y un año entra en la prueba de
   quiebre si tiene al menos 5 hospitales comparables.
   ===================================================================== */
(function (raiz) {
'use strict';

const VARS = ['consultas', 'grdxegresos', 'bienesyservicios', 'remuneraciones', 'diascamadisponibles',
  'consultasurgencias', 'examenes', 'quirofanos', 'indiceocupacional', 'indicerotacion',
  'promediodiasestadia', 'letalidad', 'egresosfallecidos'];
const MONETARIAS = ['bienesyservicios', 'remuneraciones'];
const UMBRAL = { quiebreAlto: 2.5, quiebreBajo: 0.4, atipicoAlto: 5, atipicoBajo: 0.2, minRef: 3, minAnio: 5 };

function mediana(arr) {
  const a = arr.filter(v => v != null && isFinite(v)).sort((x, y) => x - y);
  const n = a.length;
  if (!n) return null;
  return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
}

/* Índice de precios por año. Si un año no tiene IPC, se usa la tasa que haya
   escrito la persona (ipcExtra, en % anual) y, si no hay, el último índice
   conocido: en ese caso los montos de ese año quedan sin deflactar y se avisa. */
function indicePrecios(ipc, anios, ipcExtra) {
  const idx = {};
  Object.keys(ipc.indice).forEach(a => { idx[+a] = ipc.indice[a]; });
  const falta = [];
  const conocidos = Object.keys(idx).map(Number);
  const ultimo = Math.max(...conocidos), primero = Math.min(...conocidos);
  anios.slice().sort((a, b) => a - b).forEach(a => {
    if (idx[a] != null) return;
    if (a > ultimo) {
      let v = idx[ultimo];
      for (let t = ultimo + 1; t <= a; t++) {
        const tasa = ipcExtra && ipcExtra[t] != null && isFinite(ipcExtra[t]) ? +ipcExtra[t] : null;
        if (tasa == null) { if (idx[t] == null) falta.push(t); } else v = v * (1 + tasa / 100);
        if (idx[t] == null) idx[t] = v;
      }
    } else if (a < primero) { idx[a] = idx[primero]; falta.push(a); }
  });
  return { idx, falta: Array.from(new Set(falta)).filter(a => anios.includes(a)).sort() };
}

/* Arma el modelo de datos a partir de la fuente (formato de data/hospitales.js).
   Devuelve valores limpios y deflactados, las marcas de calidad y un resumen
   por variable y año para el mapa de calor de la pestaña Datos. */
function preparar(fuente, ipc, ipcExtra) {
  const col = {};
  fuente.columnas.forEach((c, i) => { col[c] = i; });
  const aniosSet = new Set();
  fuente.filas.forEach(f => aniosSet.add(f[col['año']]));
  const anios = Array.from(aniosSet).sort((a, b) => a - b);
  const precios = indicePrecios(ipc, anios, ipcExtra);
  const bruto = {}, val = {};
  fuente.filas.forEach(f => {
    const id = String(f[col.hospital_id]), a = f[col['año']];
    (bruto[id] = bruto[id] || {})[a] = {};
    (val[id] = val[id] || {})[a] = {};
    VARS.forEach(v => {
      const x = col[v] == null ? null : f[col[v]];
      bruto[id][a][v] = x == null || x === '' ? null : +x;
      let y = x == null || x === '' || !(+x > 0) ? null : +x;
      if (y != null && MONETARIAS.includes(v)) y = y * 100 / precios.idx[a];
      val[id][a][v] = y;
    });
  });
  const ids = Object.keys(val).sort((a, b) => +a - +b);
  const quiebre = {}, atipico = new Set(), calidad = {};
  VARS.forEach(v => {
    let rotos = new Set();
    const referencia = excl => {
      const ref = {};
      ids.forEach(id => {
        const xs = anios.filter(a => !excl.has(a)).map(a => (val[id][a] ? val[id][a][v] : null)).filter(x => x != null);
        ref[id] = xs.length >= UMBRAL.minRef ? mediana(xs) : null;
      });
      return ref;
    };
    const resumen = ref => {
      const out = {};
      anios.forEach(a => {
        const r = [];
        let nulos = 0, n = 0;
        ids.forEach(id => {
          if (!val[id][a]) return;
          n++;
          const x = val[id][a][v];
          if (x == null) { nulos++; return; }
          if (ref[id] != null && ref[id] > 0) r.push(x / ref[id]);
        });
        out[a] = { mediana: mediana(r), comparables: r.length, nulos, filas: n };
      });
      return out;
    };
    for (let vuelta = 0; vuelta < 2; vuelta++) {
      const res = resumen(referencia(rotos));
      const nuevos = new Set();
      anios.forEach(a => {
        const m = res[a];
        if (m.comparables >= UMBRAL.minAnio && m.mediana != null && (m.mediana > UMBRAL.quiebreAlto || m.mediana < UMBRAL.quiebreBajo)) nuevos.add(a);
      });
      rotos = nuevos;
    }
    const ref = referencia(rotos);
    calidad[v] = resumen(ref);
    quiebre[v] = rotos;
    ids.forEach(id => {
      if (ref[id] == null) return;
      anios.forEach(a => {
        if (rotos.has(a) || !val[id][a]) return;
        const x = val[id][a][v];
        if (x == null) return;
        const r = x / ref[id];
        if (r > UMBRAL.atipicoAlto || r < UMBRAL.atipicoBajo) atipico.add(id + '|' + a + '|' + v);
      });
    });
  });
  // catálogo de hospitales: el de la fuente más los que traiga un CSV nuevo
  const hosp = {};
  ids.forEach(id => {
    const h = fuente.hospitales[id] || {};
    hosp[id] = { nombre: h.nombre || ('Establecimiento ' + id), alias: h.alias || [], region: h.region == null ? null : +h.region,
                 lat: h.lat == null ? null : +h.lat, lon: h.lon == null ? null : +h.lon,
                 complejidad: h.complejidad == null || +h.complejidad === 0 ? null : +h.complejidad,
                 servicio: h.servicio || null };
  });
  return { anios, ids, hosp, bruto, val, quiebre, atipico, calidad, ipc: precios.idx, ipcFalta: precios.falta, regiones: fuente.regiones };
}

/* Valor que usan los análisis: null si falta o si la persona pidió excluir los
   años con quiebre o los valores atípicos. */
function valor(modelo, id, anio, v, opciones) {
  const fila = modelo.val[id] && modelo.val[id][anio];
  if (!fila) return null;
  const x = fila[v];
  if (x == null) return null;
  if (opciones.quiebres && modelo.quiebre[v].has(anio)) return null;
  if (opciones.atipicos && modelo.atipico.has(id + '|' + anio + '|' + v)) return null;
  return x;
}

/* ------------------------------------------------------------------ CSV */
function sinTildes(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
function partirLinea(linea, sep) {
  const out = [];
  let cur = '', dentro = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (dentro) {
      if (c === '"' && linea[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') dentro = false;
      else cur += c;
    } else if (c === '"') dentro = true;
    else if (c === sep) { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out.map(s => s.trim());
}
const ALIAS_COL = { anio: 'año', ano: 'año', year: 'año', 'año': 'año', id: 'hospital_id', hospital: 'hospital_id', hospital_id: 'hospital_id',
  hospital_name: 'nombre', nombre: 'nombre', region_id: 'region', region: 'region', latitud: 'lat', lat: 'lat', longitud: 'lon', lon: 'lon',
  complejidad: 'complejidad', servicio: 'servicio', servicio_salud: 'servicio' };

/* Lee un CSV con el formato de db/hospitals.csv del repositorio original. Acepta
   coma o punto y coma como separador (con punto y coma, la coma es decimal). */
function leerCSV(texto) {
  const lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim() !== '');
  if (lineas.length < 2) return { error: 'vacio' };
  const cab = lineas[0];
  const sep = (cab.match(/;/g) || []).length > (cab.match(/,/g) || []).length ? ';' : ',';
  const nombres = partirLinea(cab, sep).map(sinTildes);
  const mapa = nombres.map(n => {
    if (ALIAS_COL[n]) return ALIAS_COL[n];
    const v = VARS.find(x => x === n.replace(/\s+/g, ''));
    return v || null;
  });
  if (!mapa.includes('hospital_id') || !mapa.includes('año')) return { error: 'columnas' };
  const filas = [], malas = [];
  const num = s => {
    if (s == null || s === '') return null;
    let t = String(s).replace(/\s/g, '');
    if (sep === ';') t = t.replace(/\./g, '').replace(',', '.');
    const x = Number(t);
    return isFinite(x) ? x : NaN;
  };
  for (let i = 1; i < lineas.length; i++) {
    const p = partirLinea(lineas[i], sep);
    const reg = {};
    let ok = true;
    mapa.forEach((m, j) => {
      if (!m) return;
      if (m === 'nombre') { reg.nombre = p[j]; return; }
      const x = num(p[j]);
      if (Number.isNaN(x)) { if (VARS.includes(m) || m === 'hospital_id' || m === 'año') ok = false; return; }
      reg[m] = x;
    });
    if (!ok || reg.hospital_id == null || reg['año'] == null || !Number.isInteger(reg['año'])) { malas.push(i + 1); continue; }
    filas.push(reg);
  }
  return { filas, malas, variables: mapa.filter(m => VARS.includes(m)) };
}

/* Agrega o reemplaza filas (hospital y año) en una copia de la fuente. */
function fusionar(fuente, lectura) {
  const col = {};
  fuente.columnas.forEach((c, i) => { col[c] = i; });
  const nueva = { fuente: fuente.fuente, columnas: fuente.columnas.slice(), filas: fuente.filas.map(f => f.slice()),
                  hospitales: JSON.parse(JSON.stringify(fuente.hospitales)), regiones: fuente.regiones };
  const pos = {};
  nueva.filas.forEach((f, i) => { pos[f[col.hospital_id] + '|' + f[col['año']]] = i; });
  let agregadas = 0, reemplazadas = 0;
  const anios = new Set(), nuevos = [];
  lectura.filas.forEach(r => {
    const id = Math.round(r.hospital_id), a = r['año'];
    const clave = id + '|' + a;
    const fila = nueva.columnas.map(c => (c === 'hospital_id' ? id : c === 'año' ? a : (r[c] == null ? null : r[c])));
    if (pos[clave] != null) { nueva.filas[pos[clave]] = fila; reemplazadas++; }
    else { pos[clave] = nueva.filas.length; nueva.filas.push(fila); agregadas++; }
    anios.add(a);
    if (!nueva.hospitales[String(id)]) {
      nueva.hospitales[String(id)] = { nombre: r.nombre || ('Establecimiento ' + id), alias: [], region: r.region == null ? null : r.region,
        lat: r.lat == null ? null : r.lat, lon: r.lon == null ? null : r.lon, complejidad: r.complejidad == null ? null : r.complejidad, servicio: r.servicio || null };
      nuevos.push(String(id));
    }
  });
  return { fuente: nueva, agregadas, reemplazadas, anios: Array.from(anios).sort(), nuevos };
}

function celdaCSV(x) {
  if (x == null) return '';
  const s = String(x);
  return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function aCSV(cabecera, filas) {
  return '﻿' + [cabecera].concat(filas).map(f => f.map(celdaCSV).join(',')).join('\r\n') + '\r\n';
}

const Datos = { VARS, MONETARIAS, UMBRAL, mediana, preparar, valor, leerCSV, fusionar, aCSV, indicePrecios };
if (typeof module !== 'undefined' && module.exports) module.exports = Datos;
else raiz.Datos = Datos;
})(typeof window !== 'undefined' ? window : globalThis);
