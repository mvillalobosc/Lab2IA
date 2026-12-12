// Comprueba que la interfaz arma el caso igual que una llamada directa al motor (escenario por defecto:
// Santiago, Enel, perfil diurno sin fin de semana, 10.000 kWh/mes, BT4.3) y compara con lo que muestra la app.
const M = require('../src/motor.js');
global.window = global.window || {}; require('../build/horario.js'); const HOR = window.HORARIO;
const hor = cut => M.decodificarHorario(HOR.celdas[HOR.comuna[cut]], HOR.escala);
global.window = {}; require('../build/datos.js'); const D = window.DATOS;
const c = D.comunas.find(x => x.c === '13101'), t = D.tarifas.sets[c.d[0]], par = D.param;
const cal = M.calendario(2027, { feriados: par.feriados_2027, dt: 1 });
const perfil = D.perfiles.filter(p => p.s === 'Diurno' && p.f === 'Nulo' && !p.sint)[0];
const w = new Array(12).fill(0);
for (let i = 0; i < cal.n; i++) w[cal.mes[i]] += perfil.forma[cal.mes[i]][cal.habil[i] ? 0 : 1][Math.floor(cal.hora[i])];
const tot = w.reduce((a, b) => a + b, 0), meses = w.map(x => 12 * 10000 * x / tot);
const carga = M.cargaDesdePerfil(perfil.forma, meses, cal);
const incl = M.inclinacionOptima({ lat: c.lat, lon: c.lon, hor: hor(c.c), azim: 180, perdidas: 0.14 }).incl;
const pv = M.generacionFV({ lat: c.lat, lon: c.lon, hor: hor(c.c), incl, azim: 180, perdidas: 0.14, anio: 2027 }).pv;
const r1000 = x => Math.round(x / 1000) * 1000;
const caso = M.prepararCaso({ cal, carga, pv1: pv, punta: par.punta_sen, tarifa: t, opcion: 'BT4.3',
  cfg: { fet: D.tarifas.fet, iva: false, pagarRemanentes: false },
  costos: { fv: par.fv_usd_kwp.map(([h, p]) => [h, r1000(p * par.usd_clp)]), bat: par.bat_usd_kwh.map(([h, p]) => [h >= 1e8 ? 1000 : h, r1000(p * par.usd_clp)]) },
  eco: { anios: 25, tasa: 0.08, escalamiento: 0, degradacion: 0.005, omFV: 0.01, omBat: 0.015, inversorAnio: 12, inversorFrac: 0.12, vidaBatCal: 15, ciclosBat: 6000, reposicionBatFrac: 0.7 },
  bat: { dur: 2, eta: 0.92 } });
const kwMax = Math.max(...carga), emp = Math.max(5, Math.ceil(1.25 * kwMax / 5) * 5);
const kwpMax = Math.min(1500 / 6, emp, 300), kwhMax = Math.max(10, Math.ceil(kwMax * 4 / 10) * 10);
const r = M.optimizar(caso, { kwpMax, kwhMax, componentes: 'ambos', pasosFV: 16, pasosBat: 8 });
const d = M.evaluarDiseno(caso, r.mejor.kwp, r.mejor.kwh, true);
const fmt = x => Math.round(x).toLocaleString('es-CL');
console.log(`perfil ${perfil.id}, inclinación ${incl}°, pico ${kwMax.toFixed(1)} kW, empalme ${emp} kW, kWp máx ${kwpMax}, kWh máx ${kwhMax}`);
console.log(`boleta sin sistema $${fmt(caso.boleta0.total)}; óptimo ${d.kwp.toFixed(1)} kWp + ${d.kwh.toFixed(1)} kWh`);
console.log(`inversión $${fmt(d.capexFV + d.capexBat)}, ahorro año 1 $${fmt(d.ahorro1)} (${(100 * d.ahorro1 / caso.boleta0.total).toFixed(0)}%), boleta con sistema $${fmt(d.boletaTotal)}`);
console.log(`VAN $${fmt(d.van)}, TIR ${(100 * d.tir).toFixed(1)}%, payback ${d.payback.toFixed(1)} años (descontado ${d.paybackDesc.toFixed(1)}), autoconsumo ${(100 * d.autoconsumoPct).toFixed(0)}%, cobertura ${(100 * d.coberturaPct).toFixed(0)}%`);
console.log(`emisiones evitadas ${((d.consumoAnual - d.importAnual + d.exportAnual) / 1000 * par.factor_emision_t_mwh).toFixed(1)} t CO2e/año; paneles ${Math.round(d.kwp * 1000 / 600)}; superficie ${Math.round(d.kwp * 6)} m2`);
