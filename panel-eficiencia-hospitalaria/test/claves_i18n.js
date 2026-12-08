// Revisa que cada clave de texto usada por la app exista en los tres idiomas.
// Uso: node claves_i18n.js <carpeta app>
const fs = require('fs'), path = require('path'), vm = require('vm');
const app = process.argv[2];
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(app, 'js/i18n.js'), 'utf8'), ctx);
const I = ctx.window.I18N;
const fuentes = ['js/app.js', 'js/vistas.js', 'index.html'].map(f => fs.readFileSync(path.join(app, f), 'utf8')).join('\n');
const usadas = new Set();
(fuentes.match(/'[a-z]+\.[a-zA-Z0-9.]+'/g) || []).forEach(k => usadas.add(k.slice(1, -1)));
(fuentes.match(/data-i18n(?:-html|-aria|-ph|-title)?="([^"]+)"/g) || []).forEach(m => usadas.add(m.split('"')[1]));
const VARS = ['consultas', 'grdxegresos', 'bienesyservicios', 'remuneraciones', 'diascamadisponibles', 'consultasurgencias', 'examenes', 'quirofanos', 'indiceocupacional', 'indicerotacion', 'promediodiasestadia', 'letalidad', 'egresosfallecidos'];
VARS.forEach(v => ['var.', 'varc.', 'uni.', 'dic.'].forEach(p => usadas.add(p + v)));
['remuneraciones', 'bienesyservicios', 'diascamadisponibles', 'grdxegresos', 'consultasurgencias', 'consultas', 'examenes', 'quirofanos'].forEach(v => usadas.add('nota.' + v));
['alta', 'media', 'baja', 'sincl'].forEach(n => { usadas.add('nivel.' + n); usadas.add('nivelc.' + n); });
['indiceocupacional', 'indicerotacion', 'promediodiasestadia', 'letalidad', 'tamano', 'nivel', 'rm', 'nivel3', 'nivel2'].forEach(r => usadas.add('reg.' + r));
// glosario: las claves se arman con 'gl.' + término y 'gl.re.' + término (js/vistas.js, TERMINOS)
['dea', 'sfa', 'malm', 'front', 'vrs', 'crs', 'grd', 'silu', 'elas'].forEach(k => { usadas.add('gl.' + k); usadas.add('gl.re.' + k); });
usadas.delete('gl.re.');
// frases de grupo del análisis: 'an.g.' + clave del grupo (js/vistas.js, lineasAnalisis)
['todos', '3', '2', '1', '0'].forEach(k => usadas.add('an.g.' + k));
usadas.delete('an.g.');
// pregunta de cada pestaña: 'guia.preg.' y 'guia.como.' + pestaña; variables explicadas: 'an.v.' + variable
['resumen', 'eficiencia', 'productividad', 'comparar', 'determinantes', 'grupos', 'datos'].forEach(k => { usadas.add('guia.preg.' + k); usadas.add('guia.como.' + k); });
usadas.add('an.v.grdxegresos');
// análisis: indicadores 'an.f.' + clave y veredictos 'an.v.sobre|bajo' + 'In|Out'
['costo', 'gasto', 'egresos', 'urgencias', 'camas', 'ocupacion', 'estada', 'letalidad'].forEach(k => usadas.add('an.f.' + k));
['sobreIn', 'sobreOut', 'bajoIn', 'bajoOut'].forEach(k => usadas.add('an.v.' + k));
['an.f.', 'an.v.sobre', 'an.v.bajo'].forEach(k => usadas.delete(k));
// productos con artículo ('an.pv.' + variable) y separación de grupos ('an.gr.sil' + nivel)
['grdxegresos', 'consultasurgencias', 'consultas', 'examenes', 'quirofanos', 'egresosfallecidos'].forEach(k => usadas.add('an.pv.' + k));
['silDebil', 'silMedia', 'silClara'].forEach(k => usadas.add('an.gr.' + k));
usadas.delete('an.pv.');
// fuentes de la pestaña Datos: 'fue.' + clave y 'fue.' + clave + 'D'
['base', 'grd', 'deis', 'geo', 'ss', 'ipc'].forEach(k => { usadas.add('fue.' + k); usadas.add('fue.' + k + 'D'); });
['guia.preg.', 'guia.como.', 'an.v.'].forEach(k => usadas.delete(k));
// ayuda de cada panel: 'ay.' + clave del panel (js/vistas.js, panel) y sus excepciones
['res.mapa', 'res.dist', 'res.recursos', 'res.evol', 'efi.tabla', 'efi.comp', 'efi.sfa', 'prod.disp', 'prod.resumen', 'prod.cadena', 'prod.gasto', 'prod.tabla',
  'cmp.ef', 'cmp.vars', 'cmp.tabla', 'det.forest', 'det.res', 'det.disp', 'gr.mapa', 'gr.silueta', 'gr.perfil', 'dat.calidad', 'dat.problemas', 'dat.cargar', 'dat.dic'].forEach(k => usadas.add('ay.' + k));
['ay.', 'fue.'].forEach(k => usadas.delete(k));
// falsos positivos del patrón (selectores o nombres de archivo)
['data.hospitales', 'lib.leaflet'].forEach(k => usadas.delete(k));
const ignorar = k => k.includes('$') || /\.(js|css|png|html|csv)$/.test(k) || k.startsWith('img.') || k.startsWith('lib.');
let mal = 0;
['es', 'en', 'pt'].forEach(l => {
  const faltan = [...usadas].filter(k => !ignorar(k) && I[l][k] == null);
  if (faltan.length) { mal += faltan.length; console.log(`${l}: faltan ${faltan.length}:`, faltan.join(', ')); }
});
const es = Object.keys(I.es);
['en', 'pt'].forEach(l => {
  const sobran = Object.keys(I[l]).filter(k => !I.es.hasOwnProperty(k));
  const faltan = es.filter(k => !I[l].hasOwnProperty(k));
  if (sobran.length || faltan.length) { mal += sobran.length + faltan.length; console.log(`${l}: sobran [${sobran}] faltan [${faltan}]`); }
  // los marcadores {x} deben coincidir con los de castellano
  es.forEach(k => {
    const a = (I.es[k].match(/\{\w+\}/g) || []).sort().join(), b = ((I[l][k] || '').match(/\{\w+\}/g) || []).sort().join();
    if (I[l][k] != null && a !== b) { mal++; console.log(`${l}: marcadores distintos en ${k}: ${a} / ${b}`); }
  });
});
const sinUso = es.filter(k => !usadas.has(k));
console.log(`claves usadas: ${usadas.size}; claves en es: ${es.length}; sin uso: ${sinUso.join(', ') || 'ninguna'}`);
console.log(mal ? `${mal} problemas` : 'textos completos en los tres idiomas');
process.exit(mal ? 1 : 0);
