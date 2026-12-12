// Casos con consumo en horas de punta para revisar el despacho de la batería
const M = require('../src/motor.js');
global.window = global.window || {}; require('../build/horario.js'); const HOR = window.HORARIO;
const hor = cut => M.decodificarHorario(HOR.celdas[HOR.comuna[cut]], HOR.escala);
const fs = require('fs');
const com = JSON.parse(fs.readFileSync(__dirname + '/../data/comunas.json')).comunas;
const tar = JSON.parse(fs.readFileSync(__dirname + '/../data/tarifas.json'));
const per = JSON.parse(fs.readFileSync(__dirname + '/../data/perfiles.json')).perfiles;
const par = JSON.parse(fs.readFileSync(__dirname + '/../data/parametros.json'));
const c = com.find(x => x.cut === '13101');
const t = tar.sets[tar.por_comuna['13101'][0]];
const cal = M.calendario(2027, { feriados: par.feriados_2027 });
const g = M.generacionFV({ lat: c.lat, lon: c.lon, hor: hor(c.cut), incl: 24, azim: 180 });
const usd = par.usd_clp;
const fmt = v => Math.round(v).toLocaleString('es-CL');
for (const [pid, opcion, kwhMes] of [['PP1', 'BT4.3', 30000], ['PP1', 'AT4.3', 30000], ['DD7', 'BT4.3', 15000], ['PP1', 'BT3', 30000], ['DX3', 'BT1', 900]]) {
  const carga = M.cargaDesdePerfil(per.find(p => p.id === pid).forma, Array(12).fill(kwhMes), cal);
  const caso = M.prepararCaso({ cal, carga, pv1: g.pv, punta: par.punta_sen, tarifa: t, opcion,
    cfg: { fet: par.fet, iva: false, pagarRemanentes: false },
    costos: { fv: par.fv_usd_kwp.map(([h, p]) => [h, p * usd]), bat: par.bat_usd_kwh.map(([h, p]) => [h, p * usd]) },
    eco: { anios: 25, tasa: 0.08, escalamiento: 0, degradacion: 0.005, omFV: 0.01, omBat: 0.015, inversorAnio: 12, inversorFrac: 0.12, vidaBatCal: 15, ciclosBat: 6000, reposicionBatFrac: 0.7 },
    bat: { dur: 2, eta: 0.92 } });
  const pico = Math.max(...carga);
  console.log(`\n== ${pid} ${opcion} ${kwhMes} kWh/mes, pico ${pico.toFixed(0)} kW; boleta base $${fmt(caso.boleta0.total)} (energía ${fmt(caso.boleta0.energia)}, potencia ${fmt(caso.boleta0.potencia)}, FET ${fmt(caso.boleta0.fet)}); punta máx ${caso.boleta0.maxPunta.toFixed(1)} kW, presente en punta: ${caso.boleta0.presente}`);
  for (const comp of ['bat', 'fv', 'ambos']) {
    const t0 = Date.now();
    const r = M.optimizar(caso, { kwpMax: Math.min(300, kwhMes * 12 / 1700 * 1.3), kwhMax: Math.max(10, pico * 4), componentes: comp });
    const b = M.evaluarDiseno(caso, r.mejor.kwp, r.mejor.kwh, true);
    console.log(`  [${comp}] ${b.kwp.toFixed(1)} kWp + ${b.kwh.toFixed(0)} kWh/${b.kw.toFixed(0)} kW | VAN $${fmt(b.van)} TIR ${b.tir == null ? '-' : (b.tir*100).toFixed(1)+'%'} payback ${b.payback ? b.payback.toFixed(1) : '-'} | ahorro $${fmt(b.ahorro1)} | punta ${caso.boleta0.maxPunta.toFixed(0)}→${b.boleta.maxPunta.toFixed(0)} kW, máx ${caso.boleta0.maxAnual.toFixed(0)}→${b.boleta.maxAnual.toFixed(0)} kW | ciclos ${b.ciclosAnio.toFixed(0)}, red→bat ${fmt(b.sim.cargaDesdeRed)} kWh | ${Date.now()-t0} ms`);
  }
}
