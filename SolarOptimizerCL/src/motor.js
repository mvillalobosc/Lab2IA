/* =====================================================================
   Motor de cálculo: generación FV, consumo, baterías, boleta y economía
   ---------------------------------------------------------------------
   Todo corre en el navegador, sin llamadas a internet.
   Convenciones:
     - Paso horario (dt = 1 h) o de 15 minutos (dt = 0,25 h) si el usuario
       carga datos de 15 minutos. Potencias en kW, energías en kWh.
     - Precios netos (sin IVA) en $ chilenos; el IVA se agrega al final
       si el usuario elige ver precios con IVA.
     - Geometría solar según Duffie & Beckman (2013), "Solar Engineering
       of Thermal Processes", 4a ed.: declinación y ecuación del tiempo
       de Spencer, distribución horaria de Collares-Pereira & Rabl,
       fracción difusa diaria de Erbs et al. y transposición HDKR.
   ===================================================================== */
(function (raiz) {
  'use strict';

  var RAD = Math.PI / 180;
  var GSC = 1367; // constante solar, W/m2

  // ------------------------------------------------------------------
  // Números pseudoaleatorios reproducibles (mulberry32) para que el mismo
  // escenario entregue siempre el mismo resultado.
  // ------------------------------------------------------------------
  function rng(semilla) {
    var a = semilla >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(r) { // Box-Muller
    var u = Math.max(r(), 1e-12), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // ------------------------------------------------------------------
  // Calendario del año de simulación (hora local de reloj)
  // ------------------------------------------------------------------
  function esBisiesto(a) { return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; }

  function primerDomingo(anio, mes) { // mes 0-11; devuelve el día del mes
    var d = new Date(Date.UTC(anio, mes, 1)).getUTCDay();
    return 1 + ((7 - d) % 7);
  }

  /**
   * calendario(anio, opciones)
   * opciones.feriados: ['2027-05-21', ...]
   * opciones.husoFijo: true para Magallanes (UTC-3 todo el año)
   * opciones.dt: 1 o 0.25
   */
  function calendario(anio, op) {
    op = op || {};
    var dt = op.dt || 1;
    var pasosHora = Math.round(1 / dt);
    var dias = esBisiesto(anio) ? 366 : 365;
    var n = dias * 24 * pasosHora;
    var fer = {};
    (op.feriados || []).forEach(function (f) { fer[f] = true; });
    // horario de invierno de Chile continental: desde el primer domingo de abril
    // hasta el primer domingo de septiembre (UTC-4); el resto del año UTC-3
    var iniInv = Date.UTC(anio, 3, primerDomingo(anio, 3));
    var finInv = Date.UTC(anio, 8, primerDomingo(anio, 8));
    var cal = {
      anio: anio, dt: dt, n: n, dias: dias,
      mes: new Uint8Array(n), dia: new Uint16Array(n), hora: new Float32Array(n),
      habil: new Uint8Array(n), finde: new Uint8Array(n), huso: new Int8Array(n),
      diaMes: [], inicioMes: [], pasosMes: []
    };
    var conteo = new Array(12).fill(0);
    for (var d = 0; d < dias; d++) {
      var fecha = new Date(Date.UTC(anio, 0, 1 + d));
      var m = fecha.getUTCMonth();
      var iso = fecha.toISOString().slice(0, 10);
      var ds = fecha.getUTCDay();
      var esFer = !!fer[iso];
      var habil = (ds >= 1 && ds <= 5 && !esFer) ? 1 : 0;
      var huso = op.husoFijo ? -3 : ((fecha.getTime() >= iniInv && fecha.getTime() < finInv) ? -4 : -3);
      for (var k = 0; k < 24 * pasosHora; k++) {
        var i = d * 24 * pasosHora + k;
        cal.mes[i] = m; cal.dia[i] = d; cal.hora[i] = k * dt;
        cal.habil[i] = habil; cal.finde[i] = habil ? 0 : 1; cal.huso[i] = huso;
        conteo[m]++;
      }
    }
    var acum = 0;
    for (var mm = 0; mm < 12; mm++) { cal.inicioMes.push(acum); cal.pasosMes.push(conteo[mm]); acum += conteo[mm]; }
    return cal;
  }

  /** Marca los pasos en horas de punta. punta = {meses:[4..9], desde:18, hasta:22, habiles:true} */
  function marcarPunta(cal, punta) {
    var p = new Uint8Array(cal.n);
    if (!punta) return p;
    var meses = {};
    (punta.meses || []).forEach(function (m) { meses[m - 1] = true; });
    for (var i = 0; i < cal.n; i++) {
      if (!meses[cal.mes[i]]) continue;
      if (punta.habiles && !cal.habil[i]) continue;
      var h = cal.hora[i];
      if (h >= punta.desde && h < punta.hasta) p[i] = 1;
    }
    return p;
  }

  // ------------------------------------------------------------------
  // Geometría solar
  // ------------------------------------------------------------------
  function diaAngulo(nDia) { return 2 * Math.PI * (nDia - 1) / 365; } // nDia 1..365
  function declinacion(nDia) { // Spencer, radianes
    var B = diaAngulo(nDia);
    return 0.006918 - 0.399912 * Math.cos(B) + 0.070257 * Math.sin(B) - 0.006758 * Math.cos(2 * B) +
      0.000907 * Math.sin(2 * B) - 0.002697 * Math.cos(3 * B) + 0.00148 * Math.sin(3 * B);
  }
  function ecuacionTiempo(nDia) { // minutos
    var B = diaAngulo(nDia);
    return 229.18 * (0.000075 + 0.001868 * Math.cos(B) - 0.032077 * Math.sin(B) - 0.014615 * Math.cos(2 * B) - 0.04089 * Math.sin(2 * B));
  }
  function excentricidad(nDia) { return 1 + 0.033 * Math.cos(2 * Math.PI * nDia / 365); }

  /** Radiación extraterrestre diaria sobre horizontal, kWh/m2/día */
  function H0dia(phi, nDia) {
    var d = declinacion(nDia);
    var x = -Math.tan(phi) * Math.tan(d);
    var ws = Math.acos(Math.max(-1, Math.min(1, x)));
    return 24 / Math.PI * GSC * excentricidad(nDia) *
      (Math.cos(phi) * Math.cos(d) * Math.sin(ws) + ws * Math.sin(phi) * Math.sin(d)) / 1000;
  }

  // Fracción difusa diaria (Erbs, Klein y Duffie 1982)
  function fraccionDifusaDiaria(KT, ws) {
    var wsg = ws / RAD;
    if (wsg <= 81.4) {
      return KT < 0.715 ? 1 - 0.2727 * KT + 2.4495 * KT * KT - 11.9514 * KT * KT * KT + 9.3879 * Math.pow(KT, 4) : 0.143;
    }
    return KT < 0.722 ? 1 + 0.2832 * KT - 2.5557 * KT * KT + 0.8448 * KT * KT * KT : 0.175;
  }

  /**
   * Generación FV horaria por kWp instalado (kWh/kWp en cada hora), año típico.
   * op = {lat, lon, ghi:[12 kWh/m2/día], tmed:[12 °C], incl:°, azim:° (Duffie: 0 = mirando al ecuador
   *       en el hemisferio norte; en Chile mirar al norte = 180), albedo, perdidas (0-1), coefT (1/°C),
   *       noct (°C), amplitudT (°C), variabilidad (bool), semilla, anio, husoFijo, feriados}
   * Devuelve {pv: Float64Array (8760 u 8784), poaAnual, ghiAnual}
   */
  function generacionFV(op) {
    var anio = op.anio || 2027;
    var cal = calendario(anio, { husoFijo: op.husoFijo, dt: 1 });
    var phi = op.lat * RAD;
    var beta = (op.incl == null ? 30 : op.incl) * RAD;
    var gam = (op.azim == null ? 180 : op.azim) * RAD;
    var albedo = op.albedo == null ? 0.2 : op.albedo;
    var perdidas = op.perdidas == null ? 0.14 : op.perdidas;
    var coefT = op.coefT == null ? -0.0035 : op.coefT;
    var noct = op.noct == null ? 45 : op.noct;
    var ampT = op.amplitudT == null ? 6 : op.amplitudT;
    var r = rng(op.semilla || 12345);
    var dias = cal.dias;
    var pv = new Float64Array(cal.n);
    // 1) índice de claridad diario
    var H0 = new Float64Array(dias), KTd = new Float64Array(dias), mesDia = new Uint8Array(dias);
    var sumaH0 = new Array(12).fill(0), nd = new Array(12).fill(0);
    for (var d = 0; d < dias; d++) {
      var f = new Date(Date.UTC(anio, 0, 1 + d)); var m = f.getUTCMonth();
      var nDia = Math.min(365, d + 1);
      H0[d] = H0dia(phi, nDia); mesDia[d] = m; sumaH0[m] += H0[d]; nd[m]++;
    }
    var KTm = sumaH0.map(function (s, m) { return Math.min(0.82, op.ghi[m] / (s / nd[m])); });
    var z = 0;
    for (d = 0; d < dias; d++) {
      m = mesDia[d];
      if (op.variabilidad) {
        z = 0.5 * z + Math.sqrt(1 - 0.25) * normal(r); // AR(1) con memoria de un día
        var sig = Math.max(0.03, Math.min(0.18, 0.45 * (0.80 - KTm[m])));
        KTd[d] = Math.max(0.05, Math.min(0.80, KTm[m] + sig * z));
      } else {
        KTd[d] = KTm[m];
      }
    }
    // reescalar para que cada mes conserve exactamente su radiación media
    var Hd = new Float64Array(dias);
    for (var it = 0; it < 3; it++) {
      var sumH = new Array(12).fill(0);
      for (d = 0; d < dias; d++) { Hd[d] = KTd[d] * H0[d]; sumH[mesDia[d]] += Hd[d]; }
      for (d = 0; d < dias; d++) {
        m = mesDia[d];
        var s = op.ghi[m] * nd[m] / sumH[m];
        KTd[d] = Math.min(0.82, KTd[d] * s);
      }
    }
    for (d = 0; d < dias; d++) Hd[d] = KTd[d] * H0[d];
    // 2) distribución horaria y transposición
    var poaAnual = 0, ghiAnual = 0;
    var rt = new Float64Array(24), rd = new Float64Array(24), w = new Float64Array(24);
    for (d = 0; d < dias; d++) {
      nDia = Math.min(365, d + 1);
      var dec = declinacion(nDia), eot = ecuacionTiempo(nDia), E0 = excentricidad(nDia);
      var ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(dec))));
      if (ws < 1e-3) continue; // noche polar (no ocurre en Chile continental)
      var a = 0.409 + 0.5016 * Math.sin(ws - 60 * RAD), b = 0.6609 - 0.4767 * Math.sin(ws - 60 * RAD);
      var den = Math.sin(ws) - ws * Math.cos(ws);
      var huso = cal.huso[d * 24];
      var lstd = 15 * huso; // meridiano del huso (-60 o -45)
      var sumRt = 0, sumRd = 0;
      for (var h = 0; h < 24; h++) {
        var tsol = h + 0.5 + (4 * (op.lon - lstd) + eot) / 60;
        var om = (15 * (tsol - 12)) * RAD;
        w[h] = om;
        if (Math.abs(om) < ws) {
          rt[h] = Math.PI / 24 * (a + b * Math.cos(om)) * (Math.cos(om) - Math.cos(ws)) / den;
          rd[h] = Math.PI / 24 * (Math.cos(om) - Math.cos(ws)) / den;
        } else { rt[h] = 0; rd[h] = 0; }
        sumRt += rt[h]; sumRd += rd[h];
      }
      if (sumRt <= 0) continue;
      var KT = KTd[d];
      var HdDif = fraccionDifusaDiaria(KT, ws) * Hd[d];
      var mmes = mesDia[d];
      for (h = 0; h < 24; h++) {
        if (rt[h] <= 0) continue;
        var G = Hd[d] * rt[h] / sumRt;                 // kWh/m2 en la hora
        var Gd = Math.min(G, HdDif * rd[h] / sumRd);
        var Gb = G - Gd;
        om = w[h];
        var cz = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(om);
        if (cz < 0.02) cz = 0.02;
        var ct = Math.sin(dec) * Math.sin(phi) * Math.cos(beta) - Math.sin(dec) * Math.cos(phi) * Math.sin(beta) * Math.cos(gam) +
          Math.cos(dec) * Math.cos(phi) * Math.cos(beta) * Math.cos(om) + Math.cos(dec) * Math.sin(phi) * Math.sin(beta) * Math.cos(gam) * Math.cos(om) +
          Math.cos(dec) * Math.sin(beta) * Math.sin(gam) * Math.sin(om);
        var Rb = ct > 0 ? Math.min(5, ct / cz) : 0;
        var G0h = GSC * E0 * cz / 1000;                 // extraterrestre horizontal en la hora, kWh/m2
        var Ai = G0h > 0 ? Math.min(1, Gb / G0h) : 0;
        var fH = G > 0 ? Math.sqrt(Gb / G) : 0;
        var GT = (Gb + Gd * Ai) * Rb + Gd * (1 - Ai) * (1 + Math.cos(beta)) / 2 * (1 + fH * Math.pow(Math.sin(beta / 2), 3)) +
          G * albedo * (1 - Math.cos(beta)) / 2;
        if (GT < 0) GT = 0;
        var Ta = op.tmed[mmes] + ampT * Math.cos(2 * Math.PI * (h + 0.5 - 15) / 24);
        var Tc = Ta + (noct - 20) / 800 * GT * 1000;
        var idx = d * 24 + h;
        pv[idx] = GT * (1 + coefT * (Tc - 25)) * (1 - perdidas);
        poaAnual += GT; ghiAnual += G;
      }
    }
    return { pv: pv, poaAnual: poaAnual, ghiAnual: ghiAnual, cal: cal };
  }

  /** Inclinación que maximiza la generación anual (búsqueda de 0 a 60° cada 2°) */
  function inclinacionOptima(op) {
    var mejor = { incl: 0, kwh: -1 };
    for (var b = 0; b <= 60; b += 2) {
      var g = generacionFV(Object.assign({}, op, { incl: b, variabilidad: false }));
      var s = 0; for (var i = 0; i < g.pv.length; i++) s += g.pv[i];
      if (s > mejor.kwh) mejor = { incl: b, kwh: s };
    }
    return mejor;
  }

  /** Lleva una serie horaria a paso dt (repite el valor de la hora; energías se reparten) */
  function aPaso(serieHoraria, cal) {
    if (cal.dt === 1) return serieHoraria;
    var k = Math.round(1 / cal.dt), out = new Float64Array(cal.n);
    for (var i = 0; i < cal.n; i++) out[i] = serieHoraria[Math.floor(i / k)] || 0;
    return out; // queda como potencia media (kW por kWp) en el subpaso
  }

  // ------------------------------------------------------------------
  // Consumo
  // ------------------------------------------------------------------
  /** forma[mes][0 hábil|1 fin de semana][hora] relativa; kwhMes[12] */
  function cargaDesdePerfil(forma, kwhMes, cal) {
    var L = new Float64Array(cal.n), suma = new Array(12).fill(0);
    for (var i = 0; i < cal.n; i++) {
      var m = cal.mes[i], t = cal.habil[i] ? 0 : 1, h = Math.floor(cal.hora[i]);
      L[i] = forma[m][t][h];
      suma[m] += L[i] * cal.dt;
    }
    for (i = 0; i < cal.n; i++) {
      m = cal.mes[i];
      L[i] = suma[m] > 0 ? L[i] * kwhMes[m] / suma[m] : 0;
    }
    return L;
  }

  // ------------------------------------------------------------------
  // Despacho de la batería y balance con la red
  // ------------------------------------------------------------------
  /**
   * Límites de potencia de red que la batería intentará respetar.
   * Para cada día calcula el menor límite factible con la batería llena al
   * comenzar el día; el límite del mes es el peor día (la boleta cobra el máximo).
   */
  function limitesMensuales(cal, neta, enPunta, E, P, etaD, usarPunta, usarGeneral) {
    var dt = cal.dt, pasosDia = Math.round(24 / dt);
    var Tp = new Array(12).fill(0), Tg = new Array(12).fill(0);
    var maxPuntaMes = new Array(12).fill(0), maxMes = new Array(12).fill(0);
    for (var i = 0; i < cal.n; i++) {
      var m = cal.mes[i];
      if (neta[i] > maxMes[m]) maxMes[m] = neta[i];
      if (enPunta[i] && neta[i] > maxPuntaMes[m]) maxPuntaMes[m] = neta[i];
    }
    function energiaNecesaria(ini, fin, lim, soloPunta, limP) {
      var e = 0, pmax = 0;
      for (var k = ini; k < fin; k++) {
        if (soloPunta && !enPunta[k]) continue;
        var cap = soloPunta ? lim : (enPunta[k] && limP != null ? Math.min(lim, limP) : lim);
        var exceso = neta[k] - cap;
        if (exceso > 0) { e += exceso * dt / etaD; if (exceso > pmax) pmax = exceso; }
      }
      return { e: e, p: pmax };
    }
    function buscar(ini, fin, alto, soloPunta, limP) {
      var lo = 0, hi = alto;
      for (var it = 0; it < 28; it++) {
        var mid = (lo + hi) / 2, r = energiaNecesaria(ini, fin, mid, soloPunta, limP);
        if (r.e <= E && r.p <= P) hi = mid; else lo = mid;
      }
      return hi;
    }
    for (var d = 0; d < cal.dias; d++) {
      var ini = d * pasosDia, fin = ini + pasosDia, mes = cal.mes[ini];
      var hayPunta = false, maxD = 0, maxP = 0;
      for (var k = ini; k < fin; k++) {
        if (neta[k] > maxD) maxD = neta[k];
        if (enPunta[k]) { hayPunta = true; if (neta[k] > maxP) maxP = neta[k]; }
      }
      if (usarPunta && hayPunta && maxP > 0) {
        var tpd = buscar(ini, fin, maxP, true, null);
        if (tpd > Tp[mes]) Tp[mes] = tpd;
      }
    }
    if (usarGeneral) {
      for (d = 0; d < cal.dias; d++) {
        ini = d * pasosDia; fin = ini + pasosDia; mes = cal.mes[ini];
        maxD = 0; for (k = ini; k < fin; k++) if (neta[k] > maxD) maxD = neta[k];
        if (maxD <= 0) continue;
        var tgd = buscar(ini, fin, maxD, false, usarPunta ? Tp[mes] : null);
        if (tgd > Tg[mes]) Tg[mes] = tgd;
      }
    }
    for (var mm = 0; mm < 12; mm++) {
      if (!usarPunta || maxPuntaMes[mm] <= 0) Tp[mm] = Infinity;
      if (!usarGeneral) Tg[mm] = Infinity;
    }
    return { Tp: Tp, Tg: Tg };
  }

  /**
   * simular(entrada)
   * entrada = {cal, carga (kW), pvKw (kW por paso), enPunta, bat:{E,P,eta,soc0}, usarPunta, usarGeneral, cargaRed}
   * Devuelve series de importación y exportación más el estado de la batería.
   */
  function simular(e) {
    var cal = e.cal, n = cal.n, dt = cal.dt;
    var L = e.carga, PV = e.pvKw;
    var imp = new Float64Array(n), exp = new Float64Array(n);
    var bat = e.bat || { E: 0, P: 0 };
    var E = bat.E || 0, P = bat.P || 0;
    var res = { imp: imp, exp: exp, carga: new Float64Array(n), descarga: new Float64Array(n), soc: new Float64Array(n), throughput: 0, cargaDesdeRed: 0 };
    if (E <= 0 || P <= 0) {
      for (var i = 0; i < n; i++) {
        var net = L[i] - PV[i];
        if (net >= 0) imp[i] = net; else exp[i] = -net;
      }
      return res;
    }
    var etaC = Math.sqrt(bat.eta || 0.92), etaD = etaC;
    var neta = new Float64Array(n);
    for (i = 0; i < n; i++) neta[i] = L[i] - PV[i];
    var lim = limitesMensuales(cal, neta, e.enPunta, E, P, etaD, e.usarPunta, e.usarGeneral);
    var pasosDia = Math.round(24 / dt);
    // reserva: energía que hará falta en lo que queda del día para respetar los límites
    var reserva = new Float64Array(n + 1);
    for (var d = cal.dias - 1; d >= 0; d--) {
      var ini = d * pasosDia, fin = ini + pasosDia, acc = 0;
      reserva[fin] = 0;
      for (var k = fin - 1; k >= ini; k--) {
        var m = cal.mes[k];
        var cap = Math.min(lim.Tg[m], e.enPunta[k] ? lim.Tp[m] : Infinity);
        if (neta[k] > cap) acc += (neta[k] - cap) * dt / etaD;
        reserva[k] = acc;
      }
    }
    // excedente solar que todavía llegará en lo que queda del día (para no cargar desde la red
    // energía que el sol entregará gratis antes de que se necesite)
    var solFut = new Float64Array(n + 1);
    for (d = cal.dias - 1; d >= 0; d--) {
      ini = d * pasosDia; fin = ini + pasosDia; acc = 0;
      solFut[fin] = 0;
      for (k = fin - 1; k >= ini; k--) {
        if (neta[k] < 0) acc += -neta[k] * dt * etaC;
        solFut[k] = acc;
      }
    }
    var soc = E * (bat.soc0 == null ? 0.5 : bat.soc0);
    for (i = 0; i < n; i++) {
      m = cal.mes[i];
      cap = Math.min(lim.Tg[m], e.enPunta[i] ? lim.Tp[m] : Infinity);
      net = neta[i];
      var resFut = reserva[i + 1] || 0; // lo que se necesitará después de este paso
      if (net < 0) {
        // excedente solar: cargar la batería primero
        var sobra = -net;
        var c = Math.min(sobra, P, (E - soc) / (etaC * dt));
        soc += c * etaC * dt; res.carga[i] = c;
        exp[i] = sobra - c;
        res.soc[i] = soc;
        continue;
      }
      // déficit: decidir descarga
      var desc = 0;
      var excesoLim = cap < Infinity ? Math.max(0, net - cap) : 0;
      var dispPico = soc * etaD / dt;
      var dPico = Math.min(excesoLim, P, dispPico);
      var libre = Math.max(0, soc - resFut - dPico / etaD * dt); // energía que no compromete los límites futuros
      var dAuto = Math.min(net - dPico, P - dPico, libre * etaD / dt);
      desc = dPico + Math.max(0, dAuto);
      soc -= desc / etaD * dt; if (soc < 0) soc = 0;
      res.descarga[i] = desc; res.throughput += desc * dt;
      var red = net - desc;
      // carga desde la red si falta energía para los límites que vienen (sin crear un nuevo pico)
      var porSol = solFut[i + 1] || 0;
      if (e.cargaRed !== false && resFut > soc + porSol + 1e-9 && net <= cap) {
        var holgura = (cap < Infinity ? cap : Infinity) - red;
        var falta = (resFut - soc - porSol) / (etaC * dt);
        var cr = Math.max(0, Math.min(P - desc, falta, holgura === Infinity ? P : holgura, (E - soc) / (etaC * dt)));
        if (cr > 0) { soc += cr * etaC * dt; red += cr; res.carga[i] += cr; res.cargaDesdeRed += cr * dt; }
      }
      imp[i] = red;
      res.soc[i] = soc;
    }
    res.limites = lim;
    return res;
  }

  // ------------------------------------------------------------------
  // Resumen mensual de un balance
  // ------------------------------------------------------------------
  function resumenMensual(cal, sim, enPunta, carga, pvKw) {
    var dt = cal.dt;
    var R = [];
    for (var m = 0; m < 12; m++) R.push({ imp: 0, exp: 0, dmax: 0, dpunta: 0, sumaPunta: 0, horasPunta: 0, consumo: 0, fv: 0, autoconsumo: 0 });
    for (var i = 0; i < cal.n; i++) {
      var r = R[cal.mes[i]];
      var im = sim.imp[i], ex = sim.exp[i];
      r.imp += im * dt; r.exp += ex * dt;
      if (im > r.dmax) r.dmax = im;
      if (enPunta[i]) { if (im > r.dpunta) r.dpunta = im; r.sumaPunta += im * dt; r.horasPunta += dt; }
      if (carga) r.consumo += carga[i] * dt;
      if (pvKw) { r.fv += pvKw[i] * dt; r.autoconsumo += Math.max(0, pvKw[i] - ex) * dt; }
    }
    return R;
  }

  // ------------------------------------------------------------------
  // Boleta según opción tarifaria (Decreto 5T/2024, numerales 4.1 a 4.8)
  // ------------------------------------------------------------------
  function tasaFET(kwh, fet) {
    for (var i = 0; i < fet.length; i++) if (kwh <= fet[i][0]) return fet[i][1];
    return fet[fet.length - 1][1];
  }
  function promedio2Mayores(v) {
    var s = v.slice().sort(function (a, b) { return b - a; });
    if (s.length === 0) return 0;
    if (s.length === 1) return s[0];
    return (s[0] + s[1]) / 2;
  }

  /**
   * facturar(meses, t, opcion, cfg)
   * meses: resumen mensual (imp, exp, dmax, dpunta, sumaPunta, horasPunta)
   * t: conjunto tarifario neto; opcion: 'BT1','BT2','BT3','BT4.1','BT4.2','BT4.3','AT2',...,'AT4.3'
   * cfg: {fet, iva (bool), pagarRemanentes (bool), mesesPunta:[1..12]}
   */
  function facturar(meses, t, opcion, cfg) {
    var AT = opcion.charAt(0) === 'A';
    var tipo = opcion.slice(2); // '1','2','3','4.1','4.2','4.3'
    var precioE = (AT ? t.e_at : t.e_bt) + (opcion === 'BT1' ? (t.bt1_extra || 0) : 0);
    var fijo = AT ? (t.at_fijo || t.fijo) : t.fijo;
    var pPunta = AT ? t.at_punta : t.punta, pGen = AT ? t.at_general : t.general;
    var pPres = AT ? t.at_presente : t.presente, pParc = AT ? t.at_parcial : t.parcial;
    var iny = AT ? t.iny_at : t.iny_bt;
    var esPuntaMes = new Array(12).fill(false);
    (cfg.mesesPunta || []).forEach(function (m) { esPuntaMes[m - 1] = true; });
    var dmax = meses.map(function (x) { return x.dmax; });
    var dpuntaMeses = meses.filter(function (x, m) { return esPuntaMes[m]; }).map(function (x) { return x.dpunta; });
    var dmaxPuntaMeses = meses.filter(function (x, m) { return esPuntaMes[m]; }).map(function (x) { return x.dmax; });
    var maxAnual = Math.max.apply(null, dmax);
    var promTop2Punta = promedio2Mayores(dpuntaMeses);
    var promTop2PuntaMax = promedio2Mayores(dmaxPuntaMeses);
    var promTop2Anual = promedio2Mayores(dmax);
    var maxPunta = Math.max.apply(null, dpuntaMeses.concat([0]));
    // clasificación presente / parcialmente presente en punta (numeral 5.4):
    // demanda media en horas de punta dividida por la demanda leída o contratada
    var sumaP = 0, horasP = 0;
    meses.forEach(function (x, m) { if (esPuntaMes[m]) { sumaP += x.sumaPunta; horasP += x.horasPunta; } });
    var demMediaPunta = horasP > 0 ? sumaP / horasP : 0;
    var baseClasif = (tipo === '2') ? Math.ceil(maxAnual) : Math.max(promTop2PuntaMax, 1e-9);
    var presente = baseClasif > 0 && demMediaPunta / baseClasif >= 0.5;
    var pBT23 = presente ? pPres : pParc;
    var filas = [];
    var cargosPot = [];
    for (var m = 0; m < 12; m++) {
      var x = meses[m];
      var energia = x.imp * precioE;
      var fet = x.imp * tasaFET(x.imp, cfg.fet);
      var pot = 0, demFact = 0, demPunta = 0;
      if (tipo === '2') { demFact = Math.ceil(maxAnual); pot = demFact * pBT23; }
      else if (tipo === '3') { demFact = Math.max(x.dmax, promTop2PuntaMax); pot = demFact * pBT23; }
      else if (tipo === '4.1') { demPunta = Math.ceil(maxPunta); demFact = Math.ceil(maxAnual); pot = demPunta * pPunta + demFact * pGen; }
      else if (tipo === '4.2' || tipo === '4.3') {
        demPunta = esPuntaMes[m] ? x.dpunta : promTop2Punta;
        demFact = tipo === '4.2' ? Math.ceil(maxAnual) : promTop2Anual;
        pot = demPunta * pPunta + demFact * pGen;
      }
      cargosPot.push(pot);
      filas.push({ mes: m, fijo: fijo, energia: energia, fet: fet, potencia: pot, demFact: demFact, demPunta: demPunta, imp: x.imp, exp: x.exp });
    }
    if (tipo === '3') { // piso del 40% del mayor cargo por demanda de los últimos 12 meses
      var mayor = Math.max.apply(null, cargosPot);
      filas.forEach(function (f) { if (f.potencia < 0.4 * mayor) f.potencia = 0.4 * mayor; });
    }
    var factorIVA = cfg.iva ? 1.19 : 1;
    var totalCargos = 0, totalCredito = 0;
    filas.forEach(function (f) {
      f.subtotal = (f.fijo + f.energia + f.fet + f.potencia) * factorIVA;
      f.credito = f.exp * iny; // las inyecciones no llevan IVA
      totalCargos += f.subtotal; totalCredito += f.credito;
    });
    // net billing con saldo a favor que se arrastra mes a mes (año típico en régimen)
    var descuento = Math.min(totalCredito, totalCargos);
    var remanente = Math.max(0, totalCredito - totalCargos);
    var pago = cfg.pagarRemanentes ? remanente : 0;
    // reparto mensual para mostrar: se arrastra el saldo desde el mes de mayor excedente
    var saldo = 0, inicio = 0, mejor = -Infinity;
    for (m = 0; m < 12; m++) { var b = filas[m].credito - filas[m].subtotal; if (b > mejor) { mejor = b; inicio = m; } }
    for (var vuelta = 0; vuelta < 2; vuelta++) {
      for (var j = 0; j < 12; j++) {
        var f = filas[(inicio + j) % 12];
        var disp = saldo + f.credito, des = Math.min(f.subtotal, disp);
        saldo = disp - des;
        if (vuelta === 1) { f.descuento = des; f.total = f.subtotal - des; }
      }
      if (vuelta === 0) saldo = Math.max(0, saldo - remanente);
    }
    var total = totalCargos - descuento - pago;
    return {
      opcion: opcion, filas: filas, totalCargos: totalCargos, totalCredito: totalCredito,
      descuento: descuento, remanente: remanente, pagoRemanente: pago, total: total,
      presente: presente, demMediaPunta: demMediaPunta,
      energia: sum(filas, 'energia') * factorIVA, fet: sum(filas, 'fet') * factorIVA,
      potencia: sum(filas, 'potencia') * factorIVA, fijo: sum(filas, 'fijo') * factorIVA,
      maxAnual: maxAnual, maxPunta: maxPunta
    };
  }
  function sum(arr, k) { var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i][k] || 0; return s; }

  // ------------------------------------------------------------------
  // Costos y evaluación económica
  // ------------------------------------------------------------------
  /** Costo por tramos: tramos = [[hasta, precio], ...]; se aplica el precio del tramo del tamaño total */
  function costoTramo(tam, tramos) {
    if (tam <= 0) return 0;
    for (var i = 0; i < tramos.length; i++) if (tam <= tramos[i][0]) return tam * tramos[i][1];
    return tam * tramos[tramos.length - 1][1];
  }

  /**
   * Precio por unidad interpolado entre tamaños de referencia: puntos = [[tamaño, precio], ...].
   * Bajo el primer punto vale el primer precio y sobre el último, el último. Así el costo total
   * crece en forma continua con el tamaño y el optimizador no salta en los bordes de un tramo.
   */
  function precioUnitario(tam, puntos) {
    if (!puntos || !puntos.length) return 0;
    if (tam <= puntos[0][0]) return puntos[0][1];
    for (var i = 1; i < puntos.length; i++) {
      if (tam <= puntos[i][0]) {
        var a = puntos[i - 1], b = puntos[i];
        return a[1] + (b[1] - a[1]) * (tam - a[0]) / (b[0] - a[0]);
      }
    }
    return puntos[puntos.length - 1][1];
  }
  function costoInterp(tam, puntos) { return tam > 0 ? tam * precioUnitario(tam, puntos) : 0; }

  function van(tasa, flujos) {
    var v = 0;
    for (var t = 0; t < flujos.length; t++) v += flujos[t] / Math.pow(1 + tasa, t);
    return v;
  }
  function tir(flujos) {
    // bisección entre -99% y 1000%; null si no cambia de signo
    if (!flujos.length || flujos[0] >= 0) return null; // sin inversión no hay TIR
    var f = function (r) { return van(r, flujos); };
    var lo = -0.99, hi = 10, flo = f(lo), fhi = f(hi);
    if (isNaN(flo) || isNaN(fhi) || flo * fhi > 0) return null;
    for (var i = 0; i < 200; i++) {
      var mid = (lo + hi) / 2, fm = f(mid);
      if (Math.abs(fm) < 1e-6) return mid;
      if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  }
  function payback(flujos, tasa) {
    // año (con fracción) en que el flujo acumulado (descontado si tasa > 0) se vuelve positivo
    if (!flujos.length || flujos[0] >= 0) return null;
    var acc = 0;
    for (var t = 0; t < flujos.length; t++) {
      var v = flujos[t] / Math.pow(1 + (tasa || 0), t);
      var prev = acc; acc += v;
      if (t > 0 && acc >= 0 && prev < 0) return t - 1 + (-prev) / v;
    }
    return null;
  }

  /**
   * evaluar(c)
   * c = {ahorro1, capexFV, capexBat, kwp, kwh, eco:{anios, tasa, escalamiento, degradacion, omFV, omBat,
   *      inversorAnio, inversorFrac, vidaBatCal, ciclosBat, reposicionBatFrac}, ciclosAnio}
   */
  function evaluar(c) {
    var eco = c.eco, N = eco.anios;
    var fl = [-(c.capexFV + c.capexBat)];
    var vidaBat = 0;
    if (c.kwh > 0) {
      var porCiclos = c.ciclosAnio > 0 ? eco.ciclosBat / c.ciclosAnio : Infinity;
      vidaBat = Math.max(1, Math.min(eco.vidaBatCal, porCiclos));
    }
    var reposiciones = [];
    for (var y = 1; y <= N; y++) {
      var factor = Math.pow(1 - eco.degradacion, y - 1) * Math.pow(1 + eco.escalamiento, y - 1);
      var f = c.ahorro1 * factor - eco.omFV * c.capexFV - eco.omBat * c.capexBat;
      if (c.kwp > 0 && y === eco.inversorAnio && y < N) f -= eco.inversorFrac * c.capexFV;
      if (c.kwh > 0 && vidaBat > 0) {
        var k = Math.floor((y) / vidaBat + 1e-9);
        var kPrev = Math.floor((y - 1) / vidaBat + 1e-9);
        if (k > kPrev && y < N) { f -= eco.reposicionBatFrac * c.capexBat; reposiciones.push(y); }
      }
      fl.push(f);
    }
    return {
      flujos: fl, van: van(eco.tasa, fl), tir: tir(fl), payback: payback(fl, 0), paybackDesc: payback(fl, eco.tasa),
      vidaBat: vidaBat, reposiciones: reposiciones
    };
  }

  // ------------------------------------------------------------------
  // Escenario completo: dimensiones -> balance -> boleta -> economía
  // ------------------------------------------------------------------
  function usosBateria(opcion) {
    var tipo = opcion.slice(2);
    return {
      usarPunta: tipo === '4.1' || tipo === '4.2' || tipo === '4.3',
      usarGeneral: tipo === '2' || tipo === '3' || tipo === '4.1' || tipo === '4.2' || tipo === '4.3'
    };
  }

  /**
   * prepararCaso(base) precalcula lo que no depende del tamaño del sistema.
   * base = {cal, carga, pv1 (kW por kWp en cada paso), punta:{meses,desde,hasta,habiles}, tarifa, opcion, cfg, costos, eco, bat:{dur, eta, ciclos}}
   */
  function prepararCaso(b) {
    var enPunta = marcarPunta(b.cal, b.punta);
    var cero = new Float64Array(b.cal.n);
    var sim0 = simular({ cal: b.cal, carga: b.carga, pvKw: cero, enPunta: enPunta });
    var mes0 = resumenMensual(b.cal, sim0, enPunta, b.carga, cero);
    var boleta0 = facturar(mes0, b.tarifa, b.opcion, Object.assign({}, b.cfg, { mesesPunta: b.punta.meses }));
    return Object.assign({}, b, { enPunta: enPunta, mes0: mes0, boleta0: boleta0, usos: usosBateria(b.opcion) });
  }

  function evaluarDiseno(caso, kwp, kwh, detalle) {
    var cal = caso.cal, n = cal.n;
    var pvKw = new Float64Array(n);
    for (var i = 0; i < n; i++) pvKw[i] = caso.pv1[i] * kwp;
    var P = kwh > 0 ? kwh / (caso.bat.dur || 2) : 0;
    var sim = simular({
      cal: cal, carga: caso.carga, pvKw: pvKw, enPunta: caso.enPunta,
      bat: { E: kwh, P: P, eta: caso.bat.eta, soc0: 0.5 },
      usarPunta: caso.usos.usarPunta, usarGeneral: caso.usos.usarGeneral, cargaRed: true
    });
    var meses = resumenMensual(cal, sim, caso.enPunta, caso.carga, pvKw);
    var boleta = facturar(meses, caso.tarifa, caso.opcion, Object.assign({}, caso.cfg, { mesesPunta: caso.punta.meses }));
    var ahorro1 = caso.boleta0.total - boleta.total;
    var capexFV = costoInterp(kwp, caso.costos.fv);
    var capexBat = costoInterp(kwh, caso.costos.bat);
    var ciclosAnio = kwh > 0 ? sim.throughput / kwh : 0;
    var ev = evaluar({ ahorro1: ahorro1, capexFV: capexFV, capexBat: capexBat, kwp: kwp, kwh: kwh, eco: caso.eco, ciclosAnio: ciclosAnio });
    var out = { kwp: kwp, kwh: kwh, kw: P, ahorro1: ahorro1, capexFV: capexFV, capexBat: capexBat, van: ev.van, tir: ev.tir, payback: ev.payback, paybackDesc: ev.paybackDesc, boletaTotal: boleta.total, ciclosAnio: ciclosAnio, vidaBat: ev.vidaBat };
    if (detalle) {
      var fvTotal = 0, auto = 0, expT = 0, impT = 0, consumo = 0;
      meses.forEach(function (x) { fvTotal += x.fv; expT += x.exp; impT += x.imp; consumo += x.consumo; });
      auto = Math.max(0, fvTotal - expT);
      Object.assign(out, { sim: sim, meses: meses, boleta: boleta, flujos: ev.flujos, reposiciones: ev.reposiciones, pvKw: pvKw,
        fvAnual: fvTotal, exportAnual: expT, importAnual: impT, consumoAnual: consumo, autoconsumoAnual: auto,
        autoconsumoPct: fvTotal > 0 ? auto / fvTotal : 0, coberturaPct: consumo > 0 ? 1 - impT / consumo : 0 });
    }
    return out;
  }

  /**
   * crearOptimizador(caso, lim) busca el par (kWp, kWh) de mayor VAN por partes, para
   * que la página siga respondiendo mientras calcula.
   * lim = {kwpMax, kwhMax, componentes: 'ambos'|'fv'|'bat', pasosFV, pasosBat}
   * Fases: 0) malla regular; 1-2) refinamiento alrededor del mejor punto con pasos
   * de 1/3 y 1/9 de la malla; 3-4) lo mismo solo con paneles; 5-6) solo con baterías
   * (3 a 6 solo si se buscan ambos componentes, para comparar las alternativas).
   * avanzar(n) evalúa hasta n diseños y devuelve true al terminar.
   */
  function crearOptimizador(caso, lim) {
    var comp = lim.componentes || 'ambos';
    var kwpMax = comp === 'bat' ? 0 : Math.max(0, lim.kwpMax || 0);
    var kwhMax = comp === 'fv' ? 0 : Math.max(0, lim.kwhMax || 0);
    var nF = kwpMax > 0 ? (lim.pasosFV || 16) : 0, nB = kwhMax > 0 ? (lim.pasosBat || 8) : 0;
    var ambos = nF > 0 && nB > 0;
    var valoresF = [], valoresB = [], malla = [];
    for (var i = 0; i <= nF; i++) valoresF.push(nF ? kwpMax * i / nF : 0);
    for (var j = 0; j <= nB; j++) valoresB.push(nB ? kwhMax * j / nB : 0);
    var dF0 = nF ? kwpMax / nF : 0, dB0 = nB ? kwhMax / nB : 0;
    var hechos = {}, cola = [], fase = 0, procesados = 0, evaluaciones = 0;
    var mejor = null, mejorFV = null, mejorBat = null;
    var total = valoresF.length * valoresB.length + 2 * 25 + (ambos ? 4 * 5 : 0);
    for (i = 0; i < valoresF.length; i++) {
      malla.push(new Array(valoresB.length));
      for (j = 0; j < valoresB.length; j++) cola.push({ kwp: valoresF[i], kwh: valoresB[j], i: i, j: j });
    }
    function probar(kwp, kwh) {
      var k = kwp.toFixed(4) + '|' + kwh.toFixed(4);
      var r = hechos[k];
      if (!r) {
        r = evaluarDiseno(caso, kwp, kwh, false); hechos[k] = r; evaluaciones++;
        if (!mejor || r.van > mejor.van + 1e-6) mejor = r;
        if (kwh === 0 && (!mejorFV || r.van > mejorFV.van + 1e-6)) mejorFV = r;
        if (kwp === 0 && (!mejorBat || r.van > mejorBat.van + 1e-6)) mejorBat = r;
      }
      return r;
    }
    function acotar(v, max) { return Math.min(max, Math.max(0, v)); }
    function prepararFase() {
      // arma la cola de la fase actual a partir del mejor punto conocido
      var div = (fase === 1 || fase === 3 || fase === 5) ? 3 : 9;
      var a, b;
      if (fase === 1 || fase === 2) {
        for (a = -2; a <= 2; a++) for (b = -2; b <= 2; b++)
          cola.push({ kwp: acotar(mejor.kwp + a * dF0 / div, kwpMax), kwh: acotar(mejor.kwh + b * dB0 / div, kwhMax) });
      } else if (fase === 3 || fase === 4) {
        for (a = -2; a <= 2; a++) cola.push({ kwp: acotar(mejorFV.kwp + a * dF0 / div, kwpMax), kwh: 0 });
      } else if (fase === 5 || fase === 6) {
        for (b = -2; b <= 2; b++) cola.push({ kwp: 0, kwh: acotar(mejorBat.kwh + b * dB0 / div, kwhMax) });
      }
    }
    function avanzar(n) {
      var hechosAhora = 0;
      while (hechosAhora < n) {
        if (!cola.length) {
          fase++;
          if (fase === 3 && !ambos) fase = 7;
          if (fase > 6) return true;
          prepararFase();
          continue;
        }
        var p = cola.shift();
        var r = probar(p.kwp, p.kwh);
        if (p.i != null) malla[p.i][p.j] = r;
        procesados++; hechosAhora++;
      }
      return fase > 6;
    }
    function resultado() {
      return {
        mejor: mejor, mejorFV: comp === 'bat' ? null : mejorFV, mejorBat: comp === 'fv' ? null : mejorBat,
        malla: malla, valoresF: valoresF, valoresB: valoresB, evaluaciones: evaluaciones
      };
    }
    return { avanzar: avanzar, resultado: resultado, progreso: function () { return Math.min(1, procesados / total); } };
  }

  /** optimizar(caso, lim): versión de una sola vez (pruebas y uso fuera del navegador) */
  function optimizar(caso, lim) {
    var opt = crearOptimizador(caso, lim);
    while (!opt.avanzar(1000)) { /* sigue */ }
    return opt.resultado();
  }

  var Motor = {
    calendario: calendario, marcarPunta: marcarPunta, generacionFV: generacionFV, inclinacionOptima: inclinacionOptima,
    aPaso: aPaso, cargaDesdePerfil: cargaDesdePerfil, simular: simular, resumenMensual: resumenMensual,
    facturar: facturar, tasaFET: tasaFET, costoTramo: costoTramo, costoInterp: costoInterp, precioUnitario: precioUnitario, van: van, tir: tir, payback: payback, evaluar: evaluar,
    prepararCaso: prepararCaso, evaluarDiseno: evaluarDiseno, optimizar: optimizar, crearOptimizador: crearOptimizador,
    usosBateria: usosBateria, H0dia: H0dia, declinacion: declinacion
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Motor;
  else raiz.Motor = Motor;
})(typeof window !== 'undefined' ? window : this);
