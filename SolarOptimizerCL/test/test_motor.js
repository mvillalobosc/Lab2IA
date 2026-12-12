// Pruebas numéricas del motor (se corren con: node test/test_motor.js)
const M = require('../src/motor.js');
global.window = global.window || {}; require('../build/horario.js'); const HOR = window.HORARIO;
const hor = cut => M.decodificarHorario(HOR.celdas[HOR.comuna[cut]], HOR.escala);
const fs = require('fs');
const com = JSON.parse(fs.readFileSync(__dirname + '/../data/comunas.json')).comunas;
const tar = JSON.parse(fs.readFileSync(__dirname + '/../data/tarifas.json'));
const per = JSON.parse(fs.readFileSync(__dirname + '/../data/perfiles.json')).perfiles;
const par = JSON.parse(fs.readFileSync(__dirname + '/../data/parametros.json'));
let fallas = 0;
function ok(cond, msg) { console.log((cond ? '  OK  ' : '  FALLA ') + msg); if (!cond) fallas++; }
const byCut = Object.fromEntries(com.map(c => [c.cut, c]));
const DIAS = [31,28,31,30,31,30,31,31,30,31,30,31];

console.log('1) Generación solar con datos horarios reales (NASA POWER 2025)');
const esperado = { '13101': [1500, 1900], '02201': [2100, 2600], '02101': [1800, 2250], '08101': [1400, 1850], '10101': [1050, 1350], '12101': [850, 1150] };
for (const [cut, [lo, hi]] of Object.entries(esperado)) {
  const c = byCut[cut];
  const op = { lat: c.lat, lon: c.lon, hor: hor(c.cut), azim: 180, husoFijo: c.region === '12' };
  const opt = M.inclinacionOptima(op);
  const g = M.generacionFV(Object.assign({}, op, { incl: opt.incl }));
  const kwh = g.pv.reduce((a, b) => a + b, 0);
  const ghiIn = hor(c.cut).g.reduce((a, v) => a + v, 0) / 1000;
  ok(Math.abs(g.ghiAnual - ghiIn) / ghiIn < 0.01, `${c.nombre}: GHI anual reconstruido ${g.ghiAnual.toFixed(0)} vs dato ${ghiIn.toFixed(0)} kWh/m2`);
  ok(kwh >= lo && kwh <= hi, `${c.nombre}: inclinación óptima ${opt.incl}°, ${kwh.toFixed(0)} kWh/kWp/año (rango esperado ${lo}-${hi}), POA ${g.poaAnual.toFixed(0)}`);
}

console.log('2) Boleta BT1 de 250 kWh/mes en Santiago (Enel) contra la cuenta tipo del pliego (61.628 con IVA)');
const tSan = tar.sets[tar.por_comuna['13101'][0]];
const mesesPlano = Array.from({length: 12}, () => ({ imp: 250, exp: 0, dmax: 0.5, dpunta: 0.5, sumaPunta: 0, horasPunta: 0 }));
const b1 = M.facturar(mesesPlano, tSan, 'BT1', { fet: par.fet, iva: true, mesesPunta: [4,5,6,7,8,9] });
ok(Math.abs(b1.filas[0].subtotal - 61628.28) < 80, `BT1 mensual con IVA ${b1.filas[0].subtotal.toFixed(1)} (pliego: 61.628,28; diferencia esperada < $80 por el IVA del cargo de servicio público)`);

console.log('3) Cargos de potencia BT4.3 con carga constante de 100 kW');
const mesesConst = Array.from({length: 12}, (_, m) => ({ imp: 100 * 24 * DIAS[m], exp: 0, dmax: 100, dpunta: (m >= 3 && m <= 8) ? 100 : 0, sumaPunta: 0, horasPunta: 0 }));
const b43 = M.facturar(mesesConst, tSan, 'BT4.3', { fet: par.fet, iva: false, mesesPunta: [4,5,6,7,8,9] });
const potEsperada = 100 * tSan.punta + 100 * tSan.general;
ok(b43.filas.every(f => Math.abs(f.potencia - potEsperada) < 1e-6), `potencia mensual ${b43.filas[0].potencia.toFixed(0)} = 100·${tSan.punta} + 100·${tSan.general}`);
ok(Math.abs(b43.filas[0].fet - b43.filas[0].imp * 3.229) < 1e-6, 'recargo FET del tramo > 5.000 kWh (3,229 $/kWh)');

console.log('4) VAN, TIR y payback');
const fl = [-100, 30, 30, 30, 30, 30];
ok(Math.abs(M.van(0.10, fl) - 13.7236) < 1e-3, `VAN 10% = ${M.van(0.10, fl).toFixed(4)} (esperado 13,7236)`);
ok(Math.abs(M.tir(fl) - 0.152382) < 1e-4, `TIR = ${(M.tir(fl) * 100).toFixed(3)}% (esperado 15,238%)`);
ok(Math.abs(M.payback(fl, 0) - 3.3333) < 1e-3, `payback simple = ${M.payback(fl, 0).toFixed(3)} años (esperado 3,333)`);

console.log('5) Caso completo: empresa diurna en Santiago, BT4.3, 20.000 kWh/mes');
const cal = M.calendario(2027, { feriados: par.feriados_2027 });
const c = byCut['13101'];
const opt = M.inclinacionOptima({ lat: c.lat, lon: c.lon, hor: hor(c.cut), azim: 180 });
const g = M.generacionFV({ lat: c.lat, lon: c.lon, hor: hor(c.cut), incl: opt.incl, azim: 180 });
const forma = per.find(p => p.id === 'DX1').forma;
const carga = M.cargaDesdePerfil(forma, Array(12).fill(20000), cal);
const sumaCarga = carga.reduce((a, b) => a + b, 0);
ok(Math.abs(sumaCarga - 240000) < 1, `consumo anual reconstruido ${sumaCarga.toFixed(1)} kWh (dato 240.000)`);
const usd = par.usd_clp;
const caso = M.prepararCaso({ cal, carga, pv1: g.pv, punta: par.punta_sen, tarifa: tSan, opcion: 'BT4.3',
  cfg: { fet: par.fet, iva: false, pagarRemanentes: false },
  costos: { fv: par.fv_usd_kwp.map(([h, p]) => [h, p * usd]), bat: par.bat_usd_kwh.map(([h, p]) => [h, p * usd]) },
  eco: { anios: 25, tasa: 0.08, escalamiento: 0, degradacion: 0.005, omFV: 0.01, omBat: 0.015, inversorAnio: 12, inversorFrac: 0.12, vidaBatCal: 15, ciclosBat: 6000, reposicionBatFrac: 0.7 },
  bat: { dur: 2, eta: 0.92 } });
console.log('     boleta base anual neta: $' + Math.round(caso.boleta0.total).toLocaleString('es-CL'), ' energía', Math.round(caso.boleta0.energia), ' potencia', Math.round(caso.boleta0.potencia));
const t0 = Date.now();
const res = M.optimizar(caso, { kwpMax: 250, kwhMax: 400, componentes: 'ambos' });
console.log('     optimización en ' + (Date.now() - t0) + ' ms');
const best = M.evaluarDiseno(caso, res.mejor.kwp, res.mejor.kwh, true);
console.log(`     óptimo: ${best.kwp.toFixed(1)} kWp + ${best.kwh.toFixed(0)} kWh / ${best.kw.toFixed(0)} kW; VAN $${Math.round(best.van).toLocaleString('es-CL')}; TIR ${(best.tir*100).toFixed(1)}%; payback ${best.payback ? best.payback.toFixed(1) : '-'} años`);
console.log(`     ahorro año 1 $${Math.round(best.ahorro1).toLocaleString('es-CL')}; autoconsumo ${(best.autoconsumoPct*100).toFixed(0)}%; cobertura ${(best.coberturaPct*100).toFixed(0)}%; FV ${Math.round(best.fvAnual)} kWh; ciclos/año ${best.ciclosAnio.toFixed(0)}`);
const sumDesc = best.boleta.filas.reduce((a, f) => a + f.descuento, 0);
ok(Math.abs(sumDesc - best.boleta.descuento) < 1, `descuentos mensuales suman el descuento anual (${sumDesc.toFixed(0)} vs ${best.boleta.descuento.toFixed(0)})`);
ok(best.van >= 0, 'el óptimo tiene VAN no negativo');
const soloFV = M.evaluarDiseno(caso, best.kwp, 0, true);
console.log(`     mismo FV sin batería: VAN $${Math.round(soloFV.van).toLocaleString('es-CL')}, potencia punta boleta: base ${caso.boleta0.maxPunta.toFixed(0)} kW -> ${soloFV.boleta.maxPunta.toFixed(0)} kW (con batería ${best.boleta.maxPunta.toFixed(0)} kW)`);
// balance de energía: consumo = importado + autoconsumo FV + descarga - carga desde FV ... comprobación simple
const imp = best.importAnual, expo = best.exportAnual, fv = best.fvAnual;
const perdidasBat = best.sim.throughput > 0 ? (best.sim.carga.reduce((a,b)=>a+b,0) - best.sim.throughput) : 0;
ok(Math.abs((imp + fv - expo) - (sumaCarga + perdidasBat)) / sumaCarga < 0.01, `balance: importado + FV - exportado = consumo + pérdidas de batería (${(imp+fv-expo).toFixed(0)} vs ${(sumaCarga+perdidasBat).toFixed(0)})`);
console.log('6) Costos interpolados: continuos y crecientes con el tamaño');
const ptsFV = par.fv_usd_kwp.map(([h, p]) => [h, p * usd]);
ok(Math.abs(M.costoInterp(5, ptsFV) - 5 * 1544 * usd) < 1e-6 && Math.abs(M.costoInterp(10, ptsFV) - 10 * 1156 * usd) < 1e-6, 'en los tamaños de referencia el costo es tamaño x precio del punto');
ok(Math.abs(M.precioUnitario(7.5, ptsFV) - (1544 + 1156) / 2 * usd) < 1e-6, 'a mitad de camino entre 5 y 10 kWp el precio unitario es el promedio');
let crece = true, previo = 0;
for (let k = 0.5; k <= 400; k += 0.5) { const v = M.costoInterp(k, ptsFV); if (v < previo - 1e-6) crece = false; previo = v; }
ok(crece, 'el costo total de los paneles nunca baja al crecer el sistema (0,5 a 400 kWp)');
const ptsBat = par.bat_usd_kwh.map(([h, p]) => [h >= 1e8 ? 1000 : h, p * usd]);
crece = true; previo = 0;
for (let k = 1; k <= 3000; k += 1) { const v = M.costoInterp(k, ptsBat); if (v < previo - 1e-6) crece = false; previo = v; }
ok(crece, 'el costo total de las baterías nunca baja al crecer (1 a 3.000 kWh)');
console.log('7) Optimizador por partes = optimizador de una vez');
const lim7 = { kwpMax: 120, kwhMax: 200, componentes: 'ambos' };
const r1 = M.optimizar(caso, lim7);
const op7 = M.crearOptimizador(caso, lim7); let vueltas = 0; while (!op7.avanzar(7)) vueltas++;
const r2 = op7.resultado();
ok(r1.mejor.kwp === r2.mejor.kwp && r1.mejor.kwh === r2.mejor.kwh && op7.progreso() === 1, `mismo óptimo en ${vueltas + 1} tramos (${r2.mejor.kwp.toFixed(1)} kWp, ${r2.mejor.kwh.toFixed(0)} kWh; ${r2.evaluaciones} evaluaciones)`);
ok(r2.mejorFV.kwh === 0 && r2.mejorBat.kwp === 0 && r2.mejorFV.van <= r2.mejor.van + 1e-6 && r2.mejorBat.van <= r2.mejor.van + 1e-6, `alternativas: solo paneles ${r2.mejorFV.kwp.toFixed(1)} kWp (VAN ${Math.round(r2.mejorFV.van).toLocaleString('es-CL')}), solo baterías ${r2.mejorBat.kwh.toFixed(0)} kWh (VAN ${Math.round(r2.mejorBat.van).toLocaleString('es-CL')})`);
console.log(fallas ? `\n${fallas} pruebas fallaron` : '\nTodas las pruebas pasaron');
process.exit(fallas ? 1 : 0);
