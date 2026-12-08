// Compara la capa de datos (js/datos.js) con la referencia de Python.
// Uso: node validar_datos.js <carpeta app> <valid_datos.json>
const fs = require('fs'), path = require('path'), vm = require('vm');
const app = process.argv[2], refPath = process.argv[3];
const ctx = { window: {} };
vm.createContext(ctx);
['data/hospitales.js', 'data/ipc.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(app, f), 'utf8'), ctx));
const Datos = require(path.resolve(app, 'js/datos.js'));
const ref = JSON.parse(fs.readFileSync(refPath, 'utf8'));
const m = Datos.preparar(ctx.window.DATA_HOSPITALES, ctx.window.DATA_IPC);
let ok = 0, mal = 0;
const chk = (cond, msg) => { if (cond) ok++; else { mal++; console.log('FALLA', msg); } };
Datos.VARS.forEach(v => {
  const a = Array.from(m.quiebre[v]).sort().join(','), b = (ref.quiebres[v] || []).join(',');
  chk(a === b, `quiebres ${v}: js=${a} py=${b}`);
  m.anios.forEach(an => {
    const x = m.calidad[v][an].mediana, y = ref.medianas[v][an];
    chk((x == null && y == null) || Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(y)), `mediana ${v} ${an}: ${x} vs ${y}`);
  });
});
const at = Array.from(m.atipico).sort(), atr = ref.atipicos.slice().sort();
chk(at.length === atr.length && at.every((k, i) => k === atr[i]), `atípicos js=${at.length} py=${atr.length}`);
Object.entries(ref.deflactado_101100_2020).forEach(([v, y]) => chk(Math.abs(m.val['101100'][2020][v] - y) < 1e-6, `deflactado ${v}`));
// CSV: ida y vuelta con separador punto y coma y coma decimal
const csv = 'hospital_id;año;consultas;grdxegresos;remuneraciones\n101100;2024;"1.234.567";12345,5;31000000\n999999;2024;100;;5\n';
const lec = Datos.leerCSV(csv);
chk(lec.filas.length === 2 && lec.filas[0].consultas === 1234567 && lec.filas[0].grdxegresos === 12345.5, 'leerCSV con punto y coma');
const fu = Datos.fusionar(ctx.window.DATA_HOSPITALES, lec);
chk(fu.agregadas === 2 && fu.nuevos.length === 1, 'fusionar agrega 2 filas y 1 hospital nuevo');
const m2 = Datos.preparar(fu.fuente, ctx.window.DATA_IPC);
chk(m2.anios.includes(2024) && m2.ipcFalta.length === 0, 'año 2024 con IPC conocido');
const lec3 = Datos.leerCSV('hospital_id,año,remuneraciones\n101100,2025,1000\n');
const m3 = Datos.preparar(Datos.fusionar(ctx.window.DATA_HOSPITALES, lec3).fuente, ctx.window.DATA_IPC);
chk(m3.ipcFalta.join() === '2025', 'año 2025 sin IPC queda avisado');
const m4 = Datos.preparar(Datos.fusionar(ctx.window.DATA_HOSPITALES, lec3).fuente, ctx.window.DATA_IPC, { 2025: 4 });
chk(m4.ipcFalta.length === 0 && Math.abs(m4.ipc[2025] - ctx.window.DATA_IPC.indice[2024] * 1.04) < 1e-9, 'IPC 2025 con tasa escrita');
console.log(`datos: ${ok} ok, ${mal} fallas; quiebres=${Datos.VARS.reduce((s, v) => s + m.quiebre[v].size, 0)} atípicos=${m.atipico.size}`);
process.exit(mal ? 1 : 0);
