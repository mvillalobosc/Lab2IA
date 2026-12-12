/* =====================================================================
   Interfaz del optimizador solar para empresas
   ---------------------------------------------------------------------
   Pasos: 1 Ubicación, 2 Consumo, 3 Tarifa, 4 Sistema, 5 Resultado.
   Lee los datos embebidos (window.DATOS), calcula con window.Motor y
   muestra los textos de window.TEXTOS en español, inglés o portugués.
   Todo el cálculo ocurre en el navegador. Solo el mapa del paso 1 usa
   internet, para descargar las imágenes satelitales y el callejero de Esri
   mientras está a la vista; los límites comunales van incrustados.
   Cada color de dato tiene un solo significado: naranjo sol, azul red,
   morado batería, amarillo inyección, turquesa ahorro, gris consumo.
   ===================================================================== */
(function () {
  'use strict';
  var D = window.DATOS, M = window.Motor, TX = window.TEXTOS;
  var ANIO = 2027;                       // año de simulación (calendario y feriados)
  var DIAS_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var AZIM = { N: 180, NE: -135, NO: 135, E: -90, O: 90 }; // convención de Duffie: 180 = mirando al norte
  var PANEL_W = 600, PANEL_M2 = 2.6;     // módulo de referencia para contar paneles
  var C = { sol: '#EA7600', red: '#498BCA', bat: '#8C4799', iny: '#EAAA00', ahorro: '#00A499', ahorroOsc: '#00756D',
            ink: '#394049', ink2: '#5b636c', ink3: '#848c94', linea: '#E8EBED', rojo: '#C8102E' };
  var BT = ['BT1', 'BT2', 'BT3', 'BT4.1', 'BT4.2', 'BT4.3'], AT = ['AT2', 'AT3', 'AT4.1', 'AT4.2', 'AT4.3'];
  var FORMAS = ['Diurno', 'Nocturno', 'Plano', 'Nulo'];
  var CLAVES_PRECIO = ['fijo', 'e_bt', 'bt1_extra', 'punta', 'general', 'presente', 'parcial', 'iny_bt',
                       'at_fijo', 'e_at', 'at_punta', 'at_general', 'at_presente', 'at_parcial', 'iny_at'];
  var MESES_ES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  var DIAS_SEM = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];
  var cache = { incl: {}, cal: {}, porCodigo: {} };
  var graficos = {};
  var GRAFS = ['fuentes', 'iny', 'dia', 'boleta', 'flujo', 'mapa']; // gráficos del resultado, en el orden de las pestañas
  var grafRes = 'fuentes';               // gráfico que se ve en el resultado (uno a la vez)
  var imprimiendo = false;               // al imprimir se muestran todos los gráficos y las secciones plegadas
  var E;

  // =================================================================
  // Textos y formatos
  // =================================================================
  function tx() { return TX[E.idioma] || TX.es; }
  function t(k, v) {
    var s = tx()[k];
    if (s == null) s = TX.es[k];
    if (s == null) return k;
    if (v) s = String(s).replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; });
    return s;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var formatos = {};
  function nf(dec, pctg) {
    var k = E.idioma + '|' + dec + '|' + (pctg ? 'p' : 'n');
    if (!formatos[k]) {
      var op = { minimumFractionDigits: dec, maximumFractionDigits: dec };
      if (pctg) op.style = 'percent';
      formatos[k] = new Intl.NumberFormat(tx().locale, op);
    }
    return formatos[k];
  }
  function num(x, dec) { return nf(dec || 0).format(x); }
  function pct(x, dec) { return nf(dec == null ? 0 : dec, true).format(x); }
  function signo(x) { return x < -0.5 ? '−' : ''; }
  function prefijo() { return E.idioma === 'es' ? '$' : 'CLP\u00a0'; } // espacio duro: el monto no se corta entre líneas
  function pesos(x) { return signo(x) + prefijo() + num(Math.abs(Math.round(x)), 0); }
  /** Montos grandes: "$20,2 millones" en español; en inglés y portugués, notación compacta ("CLP 20.2M", "CLP 20,2 mi") */
  function pesosCorto(x) {
    var a = Math.abs(x), dec = a >= 1e8 ? 0 : 1;
    if (a < 1e6) return pesos(x);
    if (E.idioma === 'es') return signo(x) + prefijo() + num(a / 1e6, dec) + '\u00a0' + t('millones');
    var k = E.idioma + '|c' + dec;
    if (!formatos[k]) formatos[k] = new Intl.NumberFormat(tx().locale, { notation: 'compact', minimumFractionDigits: dec, maximumFractionDigits: dec });
    return signo(x) + prefijo() + formatos[k].format(a);
  }
  /** Decimales para kW, kWh y kWp: uno solo si el valor tiene fracción y es menor que 100 (85 kW, 84,7 kW, 250 kW) */
  function dec1(x) { var a = Math.abs(x); return a >= 100 || Math.abs(a - Math.round(a)) < 0.05 ? 0 : 1; }
  function fKwh(x) { return num(x, dec1(x)) + ' kWh'; }
  function fKw(x) { return num(x, dec1(x)) + ' kW'; }
  function fKwp(x) { return num(x, dec1(x)) + ' kWp'; }
  function fAnios(x) { return t('anios_x', { x: num(x, 1) }); }
  function suma(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function redondear(x, paso) { return Math.round(x / paso) * paso; }
  function movimientoReducido() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function normalizar(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/"/g, '').trim().toUpperCase(); }

  // =================================================================
  // Estado
  // =================================================================
  function idiomaInicial() {
    try { var g = localStorage.getItem('solar-usach-idioma'); if (g && TX[g]) return g; } catch (e) { /* sin almacenamiento */ }
    var n = (navigator.language || 'es').slice(0, 2);
    return TX[n] ? n : 'es';
  }
  function estadoInicial() {
    var p = D.param, usd = p.usd_clp;
    // el último tramo de baterías viene como "más de 500 kWh" (1e9): se usa 1.000 kWh como punto de referencia
    var bat = p.bat_usd_kwh.map(function (x) { return [x[0] >= 1e8 ? 1000 : x[0], x[1]]; });
    return {
      idioma: E ? E.idioma : idiomaInicial(),
      paso: 0, visitado: 0,
      region: '13', comuna: '13101', dist: null,
      modoUbic: 'simple', ubicacion: null, techos: [], areaDibujo: null, capa: 'sat', // paso 1: modo simple (comuna y m²) o avanzado (mapa)
      modo: 'perfil', semana: 'Diurno', finde: 'Nulo', perfil: null,
      kwhMes: 10000, usa12: false, kwh12: null, mesSemana: 6, archivo: null,
      opcion: 'BT4.3', precios: null, sellos: null, iva: false, remanentes: false, punta: null,
      componentes: 'ambos', area: 1500, empalme: null, incl: null, orient: 'N', dur: 2,
      costosFV: p.fv_usd_kwp.map(function (x) { return [x[0], redondear(x[1] * usd, 1000)]; }),
      costosBat: bat.map(function (x) { return [x[0], redondear(x[1] * usd, 1000)]; }),
      eco: { tasa: 0.08, anios: 25, escal: 0, degr: 0.005, m2kwp: 6, omFV: 0.01, omBat: 0.015, invAnio: 12, invFrac: 0.12,
             vidaBat: 15, ciclos: 6000, repos: 0.7, eta: 0.92, perdidas: 0.14, usd: usd, emision: p.factor_emision_t_mwh },
      mesDia: 6, res: null
    };
  }

  // =================================================================
  // Comuna, distribuidora y tarifa
  // =================================================================
  function comunaPorCodigo(c) { return cache.porCodigo[c]; }
  function comunaActual() { return comunaPorCodigo(E.comuna); }
  function nombreRegion(r) { var x = D.regiones.filter(function (g) { return g.c === r; })[0]; return x ? x.n : r; }
  function nombreDist(d) { return D.tarifas.dist[d] || d; }
  /** Conjuntos tarifarios de la comuna; si no tiene, los de la comuna vecina como referencia */
  function opcionesDist(c) {
    if (c.d && c.d.length) return { sets: c.d, ref: null };
    var v = c.cd ? comunaPorCodigo(c.cd) : null;
    return { sets: v && v.d && v.d.length ? v.d.slice(0, 1) : [], ref: v };
  }
  function puntaDefecto(c) {
    var p = c.sm ? D.param.punta_medianos : D.param.punta_sen;
    return { meses: p.meses.slice(), desde: p.desde, hasta: p.hasta, habiles: !!p.habiles };
  }
  function restaurarPrecios() {
    var c = comunaActual(), od = opcionesDist(c), s = E.dist != null ? D.tarifas.sets[E.dist] : null;
    E.precios = {}; E.sellos = {};
    CLAVES_PRECIO.forEach(function (k) {
      E.precios[k] = s && s[k] != null ? s[k] : 0;
      E.sellos[k] = !s ? 'u' : (od.ref ? 'e' : ((s.q && s.q[k]) || 'p'));
    });
  }
  function cargarTarifa(reiniciar) {
    var od = opcionesDist(comunaActual());
    if (E.dist == null || od.sets.indexOf(E.dist) < 0) E.dist = od.sets.length ? od.sets[0] : null;
    if (reiniciar || !E.precios) restaurarPrecios();
  }
  /** Claves de precio que usa cada opción tarifaria, con su etiqueta y unidad */
  function clavesOpcion(op) {
    var at = op.charAt(0) === 'A', tipo = op.slice(2), k = [];
    k.push([at ? 'at_fijo' : 'fijo', 'c_fijo', 'u_mes']);
    k.push([at ? 'e_at' : 'e_bt', 'c_energia', 'u_kwh']);
    if (op === 'BT1') k.push(['bt1_extra', 'c_bt1extra', 'u_kwh']);
    if (tipo === '2' || tipo === '3') {
      k.push([at ? 'at_presente' : 'presente', 'c_presente', 'u_kwmes']);
      k.push([at ? 'at_parcial' : 'parcial', 'c_parcial', 'u_kwmes']);
    }
    if (tipo.charAt(0) === '4') {
      k.push([at ? 'at_punta' : 'punta', 'c_punta', 'u_kwmes']);
      k.push([at ? 'at_general' : 'general', tipo === '4.3' ? 'c_general' : 'c_general_c', 'u_kwmes']);
    }
    k.push([at ? 'iny_at' : 'iny_bt', 'c_iny', 'u_kwh']);
    return k;
  }
  function factorIVA(clave) { return E.iva && clave.indexOf('iny') !== 0 ? 1.19 : 1; }

  // =================================================================
  // Calendario, sol y consumo
  // =================================================================
  function calendario(dt) {
    var c = comunaActual(), k = dt + '|' + (c.r === '12');
    if (!cache.cal[k]) cache.cal[k] = M.calendario(ANIO, { feriados: D.param.feriados_2027, husoFijo: c.r === '12', dt: dt });
    return cache.cal[k];
  }
  /** Modo avanzado del paso 1: la empresa se ubica con el mapa y la superficie se dibuja */
  function enModoAvanzado() { return E.modoUbic === 'mapa'; }
  /** Punto para la geometría solar: en modo avanzado, la empresa marcada en el mapa (si está en esta comuna);
   *  si no, el punto de referencia de la comuna. La radiación y la temperatura siempre son las de la comuna. */
  function sitio(c) {
    return c.c === E.comuna && enModoAvanzado() && E.ubicacion ? E.ubicacion : { lat: c.lat, lon: c.lon };
  }
  /** Series horarias reales (NASA POWER 2025) de la comuna, decodificadas una vez por serie */
  function horarioComuna(c) {
    var H = window.HORARIO, i = H.comuna[c.c];
    if (i == null) throw new Error('Sin datos horarios para la comuna ' + c.c);
    cache.hor = cache.hor || {};
    if (!cache.hor[i]) cache.hor[i] = M.decodificarHorario(H.celdas[i], H.escala);
    return cache.hor[i];
  }
  function inclOptima(c) {
    var s = sitio(c), k = [c.c, s.lat.toFixed(3), s.lon.toFixed(3)].join('|');
    if (cache.incl[k] == null) {
      cache.incl[k] = M.inclinacionOptima({ lat: s.lat, lon: s.lon, hor: horarioComuna(c), anio: ANIO, azim: 180, husoFijo: c.r === '12', perdidas: E.eco.perdidas }).incl;
    }
    return cache.incl[k];
  }
  function inclUsada() { return E.incl == null || !(E.incl >= 0) ? inclOptima(comunaActual()) : E.incl; }
  /** Generación horaria por kWp instalado (kW/kWp), con la inclinación y orientación elegidas */
  function pvBase() {
    var c = comunaActual(), incl = inclUsada(), s = sitio(c);
    var k = [c.c, s.lat.toFixed(3), s.lon.toFixed(3), incl, E.orient, E.eco.perdidas].join('|');
    if (cache.pv && cache.pv.k === k) return cache.pv;
    var g = M.generacionFV({ lat: s.lat, lon: s.lon, hor: horarioComuna(c), incl: incl, azim: AZIM[E.orient], perdidas: E.eco.perdidas,
      anio: ANIO, husoFijo: c.r === '12' });
    cache.pv = { k: k, pv: g.pv, kwhKwp: suma(g.pv) };
    return cache.pv;
  }
  function perfilesCategoria() {
    return D.perfiles.filter(function (p) { return p.s === E.semana && p.f === E.finde; })
      .sort(function (a, b) { return (a.sint ? 1 : 0) - (b.sint ? 1 : 0); });
  }
  function findesValidos(semana) {
    return FORMAS.filter(function (f) { return D.perfiles.some(function (p) { return p.s === semana && p.f === f; }); });
  }
  function perfilActual() {
    var lista = perfilesCategoria(), p = lista.filter(function (x) { return x.id === E.perfil; })[0];
    if (!p && lista.length) { p = lista[0]; E.perfil = p.id; }
    return p || D.perfiles[0];
  }
  /** Energía relativa de cada mes según la forma del perfil (para repartir el promedio mensual) */
  function pesosMensuales(forma, cal) {
    var w = new Array(12).fill(0);
    for (var i = 0; i < cal.n; i++) w[cal.mes[i]] += forma[cal.mes[i]][cal.habil[i] ? 0 : 1][Math.floor(cal.hora[i])] * cal.dt;
    return w;
  }
  function kwhMensual() {
    if (E.usa12 && E.kwh12) return E.kwh12.map(function (v) { return Math.max(0, +v || 0); });
    var p = perfilActual(), cal = calendario(1), w = pesosMensuales(p.forma, cal), tot = suma(w);
    return w.map(function (x) { return tot > 0 ? 12 * E.kwhMes * x / tot : E.kwhMes; });
  }
  /** Serie de consumo del año de simulación: {cal, carga (kW por paso)} o null si falta el archivo */
  function serieCarga() {
    if (E.modo === 'archivo') {
      if (!E.archivo) return null;
      return { cal: calendario(E.archivo.dt), carga: E.archivo.serie };
    }
    var cal = calendario(1), p = perfilActual(), meses = kwhMensual();
    var k = [p.id, meses.join(','), cal.n].join('|');
    if (!cache.carga || cache.carga.k !== k) cache.carga = { k: k, carga: M.cargaDesdePerfil(p.forma, meses, cal) };
    return { cal: cal, carga: cache.carga.carga };
  }
  function resumenCarga(cs) {
    var cal = cs.cal, L = cs.carga, enP = M.marcarPunta(cal, E.punta);
    var tot = 0, max = 0, p = 0, mes = new Array(12).fill(0);
    for (var i = 0; i < cal.n; i++) {
      var e = L[i] * cal.dt; tot += e; mes[cal.mes[i]] += e;
      if (L[i] > max) max = L[i];
      if (enP[i]) p += e;
    }
    return { anual: tot, max: max, fracPunta: tot > 0 ? p / tot : 0, mes: mes };
  }
  /** Semana típica de un mes: promedio horario de los días hábiles (x5) y de los no hábiles (x2) */
  function semanaTipica(cs, m) {
    var cal = cs.cal, L = cs.carga;
    var hab = new Array(24).fill(0), nh = new Array(24).fill(0), fin = new Array(24).fill(0), nfi = new Array(24).fill(0);
    for (var i = cal.inicioMes[m], f = i + cal.pasosMes[m]; i < f; i++) {
      var h = Math.floor(cal.hora[i]);
      if (cal.habil[i]) { hab[h] += L[i]; nh[h]++; } else { fin[h] += L[i]; nfi[h]++; }
    }
    var a = hab.map(function (v, h) { return nh[h] ? v / nh[h] : 0; });
    var b = fin.map(function (v, h) { return nfi[h] ? v / nfi[h] : 0; });
    return a.concat(a, a, a, a, b, b);
  }

  // =================================================================
  // Boleta sin sistema, límites y caso de cálculo
  // =================================================================
  function boletaSinSistema() {
    var cs = serieCarga();
    if (!cs) return null;
    var enP = M.marcarPunta(cs.cal, E.punta), cero = new Float64Array(cs.cal.n);
    var sim = M.simular({ cal: cs.cal, carga: cs.carga, pvKw: cero, enPunta: enP });
    var meses = M.resumenMensual(cs.cal, sim, enP, cs.carga, cero);
    return M.facturar(meses, E.precios, E.opcion, { fet: D.tarifas.fet, iva: E.iva, pagarRemanentes: E.remanentes, mesesPunta: E.punta.meses });
  }
  function empalmeSugerido(kwMax) { return Math.max(5, Math.ceil(1.25 * kwMax / 5) * 5); }
  function empalmeUsado(kwMax) { return E.empalme > 0 ? E.empalme : empalmeSugerido(kwMax); }
  /** Tamaños máximos de la búsqueda: paneles por superficie, empalme y ley; baterías por demanda */
  function limites() {
    var cs = serieCarga(), rc = cs ? resumenCarga(cs) : { max: 0, anual: 0 };
    var porArea = E.area > 0 ? E.area / E.eco.m2kwp : 0;
    var porEmp = empalmeUsado(rc.max), porLey = D.param.netbilling_max_kw;
    var kwpMax = E.componentes === 'bat' ? 0 : Math.max(0, Math.min(porArea, porEmp, porLey));
    // batería: hasta cubrir 4 horas de punta (o su propia duración) a la demanda máxima
    var kwhMax = E.componentes === 'fv' ? 0 : Math.max(10, Math.ceil(rc.max * Math.max(E.dur, 4) / 10) * 10);
    return { porArea: porArea, porEmpalme: porEmp, porLey: porLey, kwpMax: kwpMax, kwhMax: kwhMax, kwMax: rc.max };
  }
  function construirCaso() {
    var cs = serieCarga(), pvh = pvBase().pv;
    var pv1 = cs.cal.dt === 1 ? pvh : M.aPaso(pvh, cs.cal);
    var fi = E.iva ? 1.19 : 1, e = E.eco;
    return M.prepararCaso({
      cal: cs.cal, carga: cs.carga, pv1: pv1, punta: E.punta, tarifa: E.precios, opcion: E.opcion,
      cfg: { fet: D.tarifas.fet, iva: E.iva, pagarRemanentes: E.remanentes },
      costos: { fv: E.costosFV.map(function (p) { return [p[0], p[1] * fi]; }), bat: E.costosBat.map(function (p) { return [p[0], p[1] * fi]; }) },
      eco: { anios: e.anios, tasa: e.tasa, escalamiento: e.escal, degradacion: e.degr, omFV: e.omFV, omBat: e.omBat,
             inversorAnio: e.invAnio, inversorFrac: e.invFrac, vidaBatCal: e.vidaBat, ciclosBat: e.ciclos, reposicionBatFrac: e.repos },
      bat: { dur: E.dur, eta: e.eta }
    });
  }

  // =================================================================
  // Piezas de HTML
  // =================================================================
  var ICONOS = {
    info: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#498BCA"/><rect x="9" y="8.5" width="2" height="6.5" rx="1" fill="#fff"/><circle cx="10" cy="5.8" r="1.25" fill="#fff"/></svg>',
    alerta: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5 19 18H1z" fill="#C8102E"/><rect x="9" y="7" width="2" height="6" rx="1" fill="#fff"/><circle cx="10" cy="15.2" r="1.2" fill="#fff"/></svg>',
    ok: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#00756D"/><path d="m5.5 10.3 3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var FORMA_ICONO = {
    Diurno: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="5" fill="#EA7600"/><g stroke="#EA7600" stroke-width="2" stroke-linecap="round"><path d="M14 2.5v3M14 22.5v3M2.5 14h3M22.5 14h3M5.9 5.9l2.1 2.1M20 20l2.1 2.1M5.9 22.1 8 20M20 8l2.1-2.1"/></g></svg>',
    Nocturno: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M18.5 4.5a10 10 0 1 0 5 15.5 8 8 0 0 1-5-15.5z" fill="#394049"/></svg>',
    Plano: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 22h22" stroke="#C9CED3" stroke-width="2"/><path d="M3 12h22" stroke="#394049" stroke-width="2.6" stroke-linecap="round"/></svg>',
    Nulo: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 22h22" stroke="#394049" stroke-width="2.6" stroke-linecap="round"/><circle cx="14" cy="12" r="5" fill="none" stroke="#C9CED3" stroke-width="2"/><path d="m10.5 15.5 7-7" stroke="#C9CED3" stroke-width="2"/></svg>'
  };
  function aviso(tipo, html, id) {
    return '<div class="aviso ' + tipo + '"' + (id ? ' id="' + id + '"' : '') + ' role="' + (tipo === 'alerta' ? 'alert' : 'note') + '">' + ICONOS[tipo] + '<p>' + html + '</p></div>';
  }
  function opt(v, txt, sel) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(txt) + '</option>'; }
  var nAyuda = 0;
  /** Botón "?" que muestra u oculta una explicación corta debajo del término; devuelve {btn, pop} */
  function ayuda(clave, etiqueta, vars) {
    var id = 'ay-' + (++nAyuda);
    return {
      btn: '<button type="button" class="ayuda-btn" aria-expanded="false" aria-controls="' + id + '" aria-label="' + esc(t('ayuda_de', { x: etiqueta })) + '">?</button>',
      pop: '<span class="ayuda-pop" id="' + id + '" hidden>' + esc(t(clave, vars)) + '</span>'
    };
  }
  /** Igual que ayuda(), pero la explicación va en una fila propia de la tabla (no ensancha columnas) */
  function ayudaFila(clave, etiqueta, columnas, vars) {
    var id = 'ay-' + (++nAyuda);
    return {
      btn: '<button type="button" class="ayuda-btn" aria-expanded="false" aria-controls="' + id + '" aria-label="' + esc(t('ayuda_de', { x: etiqueta })) + '">?</button>',
      fila: '<tr class="fila-ayuda" id="' + id + '" hidden><td colspan="' + columnas + '"><span class="ayuda-pop">' + esc(t(clave, vars)) + '</span></td></tr>'
    };
  }
  function dato(valor, etiqueta, clave) {
    var a = clave ? ayuda(clave, etiqueta) : { btn: '', pop: '' };
    return '<div class="dato"><b>' + valor + '</b><span>' + etiqueta + a.btn + '</span>' + a.pop + '</div>';
  }
  function datos(items) { var n = items.filter(Boolean).length; return '<div class="datos n' + (n === 3 ? 3 : n === 1 ? 1 : 2) + '">' + items.filter(Boolean).join('') + '</div>'; }
  function acciones(anterior, siguienteHTML) {
    return '<div class="acciones">' + (anterior != null ? '<button type="button" class="boton" data-ir="' + anterior + '">' + t('anterior') + '</button>' : '<span></span>') + siguienteHTML + '</div>';
  }
  function botonContinuar(paso) { return '<button type="button" class="boton primario" data-ir="' + paso + '">' + t('continuar') + '</button>'; }
  /** Valor numérico para un campo de texto, con el separador decimal y de miles del idioma */
  function fmtEntrada(v, dec) {
    if (v == null || !isFinite(v)) return '';
    return new Intl.NumberFormat(tx().locale, { maximumFractionDigits: dec == null ? 3 : dec, useGrouping: true }).format(v);
  }
  /** Lee lo que escribió el usuario: en español y portugués la coma es decimal; en inglés, el punto */
  /** Lee lo que escribió el usuario. Si hay coma y punto, el último es el decimal. Si hay un solo
   *  separador, se toma como de miles solo cuando es el de miles del idioma y le siguen 3 cifras
   *  (10.000 en español); así 0.5 escrito con punto en español sigue siendo medio. */
  function leerEntrada(s) {
    s = String(s == null ? '' : s).replace(/[\s\u00a0$%]/g, '');
    if (!s) return NaN;
    var c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (c >= 0 || p >= 0) {
      var sep = c >= 0 ? ',' : '.', partes = s.split(sep), miles = E.idioma === 'en' ? ',' : '.';
      var esMiles = partes.length > 2 || (sep === miles && partes[1].length === 3);
      s = esMiles ? partes.join('') : partes.join('.');
    }
    var v = Number(s);
    return isFinite(v) ? v : NaN;
  }
  function entradaNum(id, valor, dec, extra) {
    return '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" id="' + id + '" value="' + esc(fmtEntrada(valor, dec)) + '"' + (extra || '') + '>';
  }
  function campoNumero(id, etiqueta, valor, unidad, ayuda, dec) {
    return '<div class="campo"><label for="' + id + '">' + etiqueta + '</label><div class="con-unidad">' + entradaNum(id, valor, dec) +
      (unidad ? '<span class="unidad">' + unidad + '</span>' : '') + '</div>' + (ayuda ? '<span class="ayuda">' + ayuda + '</span>' : '') + '</div>';
  }
  function segmento(nombre, opciones, actual, etiqueta) {
    return '<div class="segmento" role="radiogroup" aria-label="' + esc(etiqueta) + '">' + opciones.map(function (o) {
      return '<label><input type="radio" name="' + nombre + '" value="' + esc(o[0]) + '"' + (String(o[0]) === String(actual) ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
    }).join('') + '</div>';
  }
  function leyenda(items) {
    return '<div class="leyenda" aria-hidden="true">' + items.map(function (it) {
      return '<span><i class="' + (it[2] || '') + '" style="background:' + it[0] + '"></i>' + esc(it[1]) + '</span>';
    }).join('') + '</div>';
  }
  function tablaDatos(titulos, filas) {
    return '<details class="tabla-datos"><summary>' + t('ver_tabla') + '</summary><div class="tabla-scroll"><table><thead><tr>' +
      titulos.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      filas.map(function (f) { return '<tr>' + f.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div></details>';
  }
  function lienzo(id, clase, etiqueta) {
    return '<div class="grafico ' + (clase || '') + '"><canvas id="' + id + '" role="img" aria-label="' + esc(etiqueta) + '"></canvas></div>';
  }
  function selectMes(id, actual) {
    return '<label class="oculto-visual" for="' + id + '">' + t('mes_label') + '</label><select id="' + id + '">' +
      tx().meses.map(function (n, m) { return opt(m, n.charAt(0).toUpperCase() + n.slice(1), m === actual); }).join('') + '</select>';
  }
  function nombreMes(m) { var n = tx().meses[m]; return n; }
  function textoPunta() {
    var p = E.punta, ord = p.meses.slice().sort(function (a, b) { return a - b; });
    var seguidos = ord.length > 1 && ord.every(function (m, i) { return i === 0 || m === ord[i - 1] + 1; });
    var txt = seguidos ? t('punta_txt_rango', { desde: p.desde, hasta: p.hasta, mi: nombreMes(ord[0] - 1), mf: nombreMes(ord[ord.length - 1] - 1) })
      : t('punta_txt', { desde: p.desde, hasta: p.hasta, meses: ord.map(function (m) { return tx().meses_cortos[m - 1]; }).join(', ') });
    return txt + (p.habiles ? ', ' + t('punta_habiles').toLowerCase() : '');
  }

  // =================================================================
  // Gráficos (Chart.js)
  // =================================================================
  /** Sombrea las horas de punta en los gráficos de líneas (eje x lineal en horas) */
  var pluginBandas = {
    id: 'bandas',
    beforeDatasetsDraw: function (chart, args, op) {
      var r = op && op.rangos;
      if (!r || !r.length) return;
      var x = chart.scales.x, a = chart.chartArea, ctx = chart.ctx;
      ctx.save();
      ctx.fillStyle = 'rgba(57,64,73,0.08)';
      r.forEach(function (b, i) {
        var x0 = Math.max(a.left, x.getPixelForValue(b[0])), x1 = Math.min(a.right, x.getPixelForValue(b[1]));
        ctx.fillRect(x0, a.top, x1 - x0, a.bottom - a.top);
        if (i === 0 && op.texto) {
          ctx.fillStyle = C.ink2; ctx.font = '12px ' + window.Chart.defaults.font.family; ctx.textBaseline = 'top';
          var w = ctx.measureText(op.texto).width;
          ctx.fillText(op.texto, Math.min(x0 + 4, a.right - w - 2), a.top + 4);
          ctx.fillStyle = 'rgba(57,64,73,0.08)';
        }
      });
      ctx.restore();
    }
  };
  function configurarChart() {
    if (!window.Chart) return;
    var Ch = window.Chart;
    Ch.defaults.font.family = '"Lexend", "Segoe UI", Roboto, Arial, sans-serif';
    Ch.defaults.font.size = 13;
    Ch.defaults.color = C.ink2;
    Ch.defaults.borderColor = C.linea;
    Ch.defaults.maintainAspectRatio = false;
    Ch.defaults.plugins.legend.display = false;
    Ch.defaults.plugins.tooltip.backgroundColor = C.ink;
    Ch.defaults.plugins.tooltip.padding = 10;
    Ch.defaults.plugins.tooltip.cornerRadius = 6;
    Ch.defaults.plugins.tooltip.boxPadding = 4;
    Ch.defaults.plugins.tooltip.titleFont = { weight: 'bold' };
    Ch.defaults.animation.duration = movimientoReducido() ? 0 : 350;
    Ch.register(pluginBandas);
  }
  function grafico(id, cfg) {
    if (graficos[id]) { graficos[id].destroy(); delete graficos[id]; }
    var cv = document.getElementById(id);
    if (!cv || !window.Chart) return null;
    graficos[id] = new window.Chart(cv, cfg);
    return graficos[id];
  }
  function destruirGraficos() { Object.keys(graficos).forEach(function (k) { graficos[k].destroy(); delete graficos[k]; }); }
  function ejeY(titulo, fmt, extra) {
    return Object.assign({ beginAtZero: true, grid: { color: C.linea }, border: { display: false },
      title: { display: !!titulo, text: titulo }, ticks: { maxTicksLimit: 6, callback: fmt || function (v) { return num(v); } } }, extra || {});
  }
  function ejeX(extra) { return Object.assign({ grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 6 } }, extra || {}); }
  /** Escala de montos: millones, miles o pesos según el máximo */
  function escalaPesos(max) {
    if (max >= 1e6) return { div: 1e6, titulo: t('eje_mill'), dec: max >= 2e7 ? 0 : 1 };
    if (max >= 1e4) return { div: 1e3, titulo: t('eje_miles'), dec: 0 };
    return { div: 1, titulo: t('eje_pesos'), dec: 0 };
  }
  function barra(color, extra) {
    return Object.assign({ backgroundColor: color, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 30, borderWidth: 0 }, extra || {});
  }
  function linea(color, extra) {
    return Object.assign({ borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.25 }, extra || {});
  }
  function tooltipValor(fmt) {
    return { callbacks: { label: function (c) { return ' ' + (c.dataset.label ? c.dataset.label + ': ' : '') + fmt(c.parsed.y, c); } } };
  }
  function ticksHoras() {
    return { min: 0, max: 24, ticks: { stepSize: 3, maxRotation: 0, autoSkip: true, callback: function (v) { return v + ':00'; } } };
  }

  // =================================================================
  // Recorrido del sol (indicador de pasos)
  // =================================================================
  var ARCO = { p0: [60, 72], p1: [500, -8], p2: [940, 72] };
  function puntoArco(u) {
    var a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
    return [a * ARCO.p0[0] + b * ARCO.p1[0] + c * ARCO.p2[0], a * ARCO.p0[1] + b * ARCO.p1[1] + c * ARCO.p2[1]];
  }
  function largoArco(u) {
    var n = 80, L = 0, prev = puntoArco(0);
    for (var i = 1; i <= n; i++) { var q = puntoArco(u * i / n); L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
    return L;
  }
  function renderRecorrido() {
    var nav = document.getElementById('recorrido');
    if (!nav.firstChild) {
      var d = 'M' + ARCO.p0.join(',') + ' Q' + ARCO.p1.join(',') + ' ' + ARCO.p2.join(',');
      var rayos = '';
      for (var r = 0; r < 8; r++) {
        var ang = r * Math.PI / 4, c = Math.cos(ang), s = Math.sin(ang);
        rayos += '<line x1="' + (29 + 22 * c).toFixed(1) + '" y1="' + (29 + 22 * s).toFixed(1) + '" x2="' + (29 + 27 * c).toFixed(1) + '" y2="' + (29 + 27 * s).toFixed(1) + '"/>';
      }
      var lis = '';
      for (var i = 0; i < 5; i++) {
        var p = puntoArco(i / 4);
        lis += '<li style="left:' + (p[0] / 10).toFixed(2) + '%;top:' + p[1].toFixed(1) + 'px"><button type="button" class="nodo" data-paso="' + i + '">' +
          '<span class="disco"><svg class="rayos" viewBox="0 0 58 58" aria-hidden="true"><g stroke="#EA7600" stroke-width="2.5" stroke-linecap="round">' + rayos + '</g></svg>' +
          '<span class="num">' + (i + 1) + '</span></span><span class="etq"></span></button></li>';
      }
      nav.innerHTML = '<div class="recorrido-lienzo"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path class="arco" d="' + d + '"/><path class="arco-hecho" d="' + d + '" pathLength="100" stroke-dasharray="0 100"/></svg><ol></ol></div>';
      nav.querySelector('ol').innerHTML = lis;
      nav.addEventListener('click', function (ev) {
        var b = ev.target.closest('.nodo');
        if (b && !b.disabled) irA(+b.getAttribute('data-paso'));
      });
    }
    nav.setAttribute('aria-label', t('paso_aria', { n: E.paso + 1, x: tx().pasos[E.paso] }));
    var f = largoArco(E.paso / 4) / largoArco(1) * 100;
    nav.querySelector('.arco-hecho').setAttribute('stroke-dasharray', f.toFixed(2) + ' 100');
    Array.prototype.forEach.call(nav.querySelectorAll('.nodo'), function (b, i) {
      b.classList.toggle('actual', i === E.paso);
      b.classList.toggle('visitado', i !== E.paso && i <= E.visitado);
      b.disabled = i > E.visitado;
      if (i === E.paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.setAttribute('aria-label', t('paso_aria', { n: i + 1, x: tx().pasos[i] }));
      b.querySelector('.etq').textContent = tx().pasos[i];
    });
  }

  // =================================================================
  // Navegación, validación y errores
  // =================================================================
  var RENDER = [renderUbicacion, renderConsumo, renderTarifa, renderSistema, renderResultado];
  function renderPaso(enfocar) {
    destruirGraficos();
    destruirMapa();
    for (var i = 0; i < 5; i++) {
      var s = document.getElementById('paso-' + i);
      s.classList.toggle('activo', i === E.paso);
      if (i !== E.paso) s.innerHTML = '';
    }
    RENDER[E.paso]();
    if (enfocar) {
      var h = document.querySelector('#paso-' + E.paso + ' h2');
      if (h) h.focus({ preventScroll: true });
    }
  }
  function aplicarTextos() {
    document.documentElement.lang = E.idioma;
    document.title = t('app_titulo');
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.textContent = t(el.getAttribute('data-t')); });
    var g = document.getElementById('idiomas');
    g.setAttribute('aria-label', t('idioma_aria'));
    Array.prototype.forEach.call(g.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-idioma') === E.idioma)); });
    var metodo = t('metodo_html').replace(/<h3>/g, '<h4>').replace(/<\/h3>/g, '</h4>').replace('<h2>', '<h3>').replace('</h2>', '</h3>');
    document.getElementById('metodo-cuerpo').innerHTML = '<h2 id="metodo-titulo">' + t('ayuda_titulo') + '</h2>' +
      '<h3>' + t('uso_titulo') + '</h3><ol class="uso">' + t('uso_html') + '</ol><p>' + esc(t('uso_nota')) + '</p>' +
      '<h3>' + t('glosario_titulo') + '</h3><dl class="glosario">' + t('glosario_html') + '</dl>' + metodo +
      '<h3>' + t('fuentes_titulo') + '</h3><ul>' + t('fuentes_html') + '</ul>';
    document.getElementById('btn-abrir').title = t('abrir_ayuda');
    document.getElementById('btn-guardar').title = t('guardar_ayuda');
  }
  function render(enfocar) { aplicarTextos(); renderRecorrido(); renderPaso(enfocar); }
  function invalidar() {
    if (E.res) E.res = null;
    if (E.visitado > 3) { E.visitado = 3; renderRecorrido(); }
  }
  function validar(paso) {
    if (paso === 1) {
      if (E.modo === 'archivo') { if (!E.archivo) return { id: 'f-csv', msj: t('error_archivo') }; }
      else if (E.usa12) {
        if (!E.kwh12 || E.kwh12.some(function (v) { return !(v >= 0); }) || suma(E.kwh12) <= 0) return { id: 'f-mes-0', msj: t('error_kwh') };
      } else if (!(E.kwhMes > 0)) return { id: 'f-kwh', msj: t('error_kwh') };
    }
    if (paso === 2) {
      var malos = clavesOpcion(E.opcion).filter(function (k) { return !(E.precios[k[0]] >= 0); });
      if (malos.length) return { id: 'f-p-' + malos[0][0], msj: t('error_precio') };
    }
    if (paso === 3) {
      if (E.componentes !== 'bat') {
        if (!(E.area > 0)) return { id: 'f-area', msj: t('error_area') };
        if (E.empalme != null && !(E.empalme > 0)) return { id: 'f-empalme', msj: t('error_empalme') };
        if (E.incl != null && !(E.incl >= 0 && E.incl <= 90)) return { id: 'f-incl', msj: t('error_incl') };
      }
      var mal = function (lista, pre) { for (var i = 0; i < lista.length; i++) if (!(lista[i][1] >= 0)) return pre + i; return null; };
      var c1 = E.componentes !== 'bat' ? mal(E.costosFV, 'f-cfv-') : null, c2 = E.componentes !== 'fv' ? mal(E.costosBat, 'f-cbat-') : null;
      if (c1 || c2) return { id: c1 || c2, msj: t('error_precio') };
      var malEco = ECO.filter(function (e) { return !(E.eco[e[0]] >= 0); })[0];
      if (malEco) { var det = document.querySelector('#paso-3 details.avanzado'); if (det) det.open = true; return { id: 'f-e-' + malEco[0], msj: t('error_precio') }; }
    }
    return null;
  }
  function limpiarErrores() {
    Array.prototype.forEach.call(document.querySelectorAll('.error-campo'), function (e) { e.remove(); });
    Array.prototype.forEach.call(document.querySelectorAll('[aria-invalid="true"]'), function (e) { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  }
  function mostrarError(err) {
    limpiarErrores();
    var el = document.getElementById(err.id);
    if (!el) { anunciar(err.msj); return; }
    var cont = el.closest('.campo') || el.parentNode;
    var span = document.createElement('span');
    span.className = 'error-campo'; span.id = 'err-' + err.id; span.textContent = err.msj;
    cont.appendChild(span);
    el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', span.id);
    el.focus();
  }
  function anunciar(msj) { var a = document.getElementById('anuncio'); a.textContent = ''; setTimeout(function () { a.textContent = msj; }, 30); }
  function irA(n) {
    limpiarErrores();
    if (n > E.paso) {
      for (var p = E.paso; p < n; p++) {
        var err = validar(p);
        if (err) {
          if (p !== E.paso) { E.paso = p; renderRecorrido(); renderPaso(false); }
          mostrarError(err);
          return;
        }
      }
    }
    if (n === 4 && !E.res) { calcular(); return; }
    E.paso = n; E.visitado = Math.max(E.visitado, n);
    renderRecorrido(); renderPaso(true);
    window.scrollTo(0, 0);
  }
  /** Escucha un evento en un contenedor que persiste entre dibujos del paso: reemplaza el oyente anterior
   *  de la misma clave, así volver a un paso no duplica acciones (dos búsquedas, dos impresiones, dos cálculos) */
  function escuchar(el, clave, tipo, fn) {
    el._oyentes = el._oyentes || {};
    var k = clave + '|' + tipo;
    if (el._oyentes[k]) el.removeEventListener(tipo, el._oyentes[k]);
    el._oyentes[k] = fn;
    el.addEventListener(tipo, fn);
  }
  function enlazarNavegacion(sec) {
    escuchar(sec, 'navegacion', 'click', function (ev) {
      var b = ev.target.closest('[data-ir]');
      if (b) irA(+b.getAttribute('data-ir'));
    });
  }

  // =================================================================
  // Paso 1: ubicación
  // =================================================================
  function opcionesComuna() {
    return D.comunas.filter(function (x) { return x.r === E.region; })
      .sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); })
      .map(function (x) { return opt(x.c, x.n, x.c === E.comuna); }).join('');
  }
  function renderUbicacion() {
    destruirMapa(); // al cambiar de modo el paso se rehace sin pasar por renderPaso
    var sec = document.getElementById('paso-0'), avanzado = enModoAvanzado();
    var regs = D.regiones.map(function (r) { return opt(r.c, r.n, r.c === E.region); }).join('');
    sec.innerHTML = '<div class="formulario"><h2 tabindex="-1">' + t('p1_titulo') + '</h2><p class="bajada">' + t('p1_bajada') + '</p>' +
      '<fieldset class="campo"><legend class="etiqueta">' + t('ubic_modo') + '</legend>' +
      segmento('modoUbic', [['simple', t('ubic_simple')], ['mapa', t('ubic_mapa')]], E.modoUbic, t('ubic_modo')) +
      '<span class="ayuda">' + t('ubic_modo_ayuda') + '</span></fieldset>' +
      (avanzado ? bloqueMapa() : '') +
      '<div class="fila"><div class="campo"><label for="f-region">' + t('region') + '</label><select id="f-region">' + regs + '</select></div>' +
      '<div class="campo"><label for="f-comuna">' + t('comuna') + '</label><select id="f-comuna">' + opcionesComuna() + '</select></div></div>' +
      '<div id="p1-dist">' + bloqueDistribuidora() + '</div>' +
      acciones(null, botonContinuar(1)) + '</div><div class="vista" id="vista-0"></div>';
    enlazarNavegacion(sec);
    escuchar(sec, 'modo-ubicacion', 'change', function (ev) {
      if (ev.target.name !== 'modoUbic') return;
      E.modoUbic = ev.target.value === 'mapa' ? 'mapa' : 'simple';
      // al volver al modo avanzado, el marcador guardado solo sirve si sigue dentro de la comuna elegida
      if (E.ubicacion) { var r = comunaEnPunto(E.ubicacion.lat, E.ubicacion.lon); if (!r || r.c !== E.comuna) E.ubicacion = null; }
      if (enModoAvanzado()) actualizarArea();
      invalidar();
      renderUbicacion();
      focoRadio('modoUbic');
    });
    sec.querySelector('#f-region').addEventListener('change', function (ev) {
      E.region = ev.target.value;
      var cap = comunaPorCodigo(E.region + '101') || D.comunas.filter(function (x) { return x.r === E.region; })[0];
      cambiarComunaDesdeLista(cap.c);
    });
    sec.querySelector('#f-comuna').addEventListener('change', function (ev) { cambiarComunaDesdeLista(ev.target.value); });
    escuchar(sec, 'distribuidora', 'change', function (ev) {
      if (ev.target.id === 'f-dist') { E.dist = +ev.target.value; restaurarPrecios(); invalidar(); }
    });
    enlazarMapa(sec);
    renderVistaUbicacion();
    crearMapa();
  }
  /** La comuna cambió en las listas: el marcador se quita si queda fuera de ella y el mapa muestra la comuna nueva */
  function cambiarComunaDesdeLista(cut) {
    cambiarComuna(cut);
    var msj = '';
    if (E.ubicacion) {
      var r = comunaEnPunto(E.ubicacion.lat, E.ubicacion.lon);
      if (!r || r.c !== cut) { E.ubicacion = null; msj = esc(t('geo_quitado')); }
    }
    if (marcador && !E.ubicacion) { marcador.remove(); marcador = null; }
    refrescarUbicacion();
    pintarComuna(!E.ubicacion);
    mensajeMapa(msj);
  }
  /** Listas, distribuidora y datos de la comuna, sin rehacer el paso (el mapa sigue igual) */
  function refrescarUbicacion() {
    var r = document.getElementById('f-region'), c = document.getElementById('f-comuna'), d = document.getElementById('p1-dist');
    if (r) r.value = E.region;
    if (c) c.innerHTML = opcionesComuna();
    if (d) d.innerHTML = bloqueDistribuidora();
    renderVistaUbicacion();
  }
  function cambiarComuna(cut) {
    E.comuna = cut; E.dist = null; E.incl = null;
    var c = comunaActual();
    E.punta = puntaDefecto(c);
    cargarTarifa(true);
    cache.carga = null;
    invalidar();
  }
  function bloqueDistribuidora() {
    var c = comunaActual(), od = opcionesDist(c), html = '';
    if (od.ref) {
      var s = od.sets.length ? D.tarifas.sets[od.sets[0]] : null;
      html += aviso('info', esc(t('sin_tarifa', { dist: s ? nombreDist(s.dist) : '', x: od.ref.n })));
    } else if (od.sets.length > 1) {
      html += '<div class="campo"><label for="f-dist">' + t('distribuidora') + '</label><select id="f-dist">' +
        od.sets.map(function (i) { return opt(i, nombreDist(D.tarifas.sets[i].dist), i === E.dist); }).join('') +
        '</select><span class="ayuda">' + t('distribuidora_varias') + '</span></div>';
    } else if (od.sets.length === 1) {
      html += '<div class="campo"><span class="etiqueta">' + t('distribuidora') + '</span><p class="valor-fijo">' +
        esc(nombreDist(D.tarifas.sets[od.sets[0]].dist)) + '</p><span class="ayuda">' + t('distribuidora_ayuda') + '</span></div>';
    }
    if (c.cd) { var v = comunaPorCodigo(c.cd); html += aviso('info', esc(t('clima_aprox', { x: v ? v.n : c.cd }))); }
    return html;
  }
  /** Radiación media diaria (kWh/m2/día) y temperatura media de cada mes, calculadas de las series horarias
   *  reales de la comuna (hora UTC llevada a UTC-4) */
  function climaMensual(c) {
    var H = horarioComuna(c), g = new Array(12).fill(0), t = new Array(12).fill(0), n = new Array(12).fill(0);
    for (var i = 0; i < H.g.length; i++) {
      var li = (i - 4 + H.g.length) % H.g.length, m = new Date(Date.UTC(2025, 0, 1 + Math.floor(li / 24))).getUTCMonth();
      g[m] += H.g[i] / 1000; t[m] += H.t[i]; n[m]++;
    }
    return { g: g.map(function (x, m) { return x / DIAS_MES[m]; }), t: t.map(function (x, m) { return x / n[m]; }) };
  }
  function renderVistaUbicacion() {
    var c = comunaActual(), v = document.getElementById('vista-0');
    if (!v) return;
    var cm = climaMensual(c), ghiAnual = cm.g.reduce(function (s, x, m) { return s + x * DIAS_MES[m]; }, 0), tmed = suma(cm.t) / 12;
    var pv = pvBase(), p = E.punta, ms = p.meses.slice().sort(function (a, b) { return a - b; });
    v.innerHTML = '<h3>' + esc(t('v1_titulo', { x: c.n })) + '</h3>' +
      datos([dato(num(ghiAnual), t('dato_radiacion'), 'ay_radiacion'), dato(num(tmed, 1) + ' °C', t('dato_temp'), 'ay_temp'),
      dato(num(pv.kwhKwp), t('dato_rend'), 'ay_rend'), dato(inclOptima(c) + '°', t('dato_incl'), 'ay_incl')]) +
      (enModoAvanzado() && E.ubicacion ? '<p class="nota">' + esc(t('v1_sitio', { x: textoCoord(E.ubicacion) })) + '</p>' : '') +
      lienzo('g-ghi', 'bajo', t('v1_nota')) + '<p class="nota">' + t('v1_nota') + '</p>' +
      (function () {
        var a = ayuda('ay_punta', t('punta_titulo'));
        return '<p class="nota">' + esc(t('punta_zona', { desde: p.desde, hasta: p.hasta, mi: nombreMes(ms[0] - 1), mf: nombreMes(ms[ms.length - 1] - 1) })) + a.btn + '</p>' + a.pop;
      })() +
      tablaDatos([t('mes_label'), 'kWh/m²/día', '°C'], cm.g.map(function (x, m) { return [tx().meses_cortos[m], num(x, 2), num(cm.t[m], 1)]; }));
    grafico('g-ghi', {
      type: 'bar',
      data: { labels: tx().meses_cortos, datasets: [barra(C.sol, { label: t('s_radiacion'), data: cm.g })] },
      options: { scales: { x: ejeX(), y: ejeY(t('eje_kwh_m2'), function (x) { return num(x, 0); }) },
        plugins: { tooltip: tooltipValor(function (y) { return num(y, 2) + ' kWh/m²'; }) } }
    });
  }

  // =================================================================
  // Mapa del paso 1: dónde está la empresa y qué superficie tiene para paneles
  // -----------------------------------------------------------------
  // Leaflet 1.9.4 va incrustado. Las imágenes satelitales y el callejero son las teselas públicas de
  // Esri (World Imagery y World Street Map), que se descargan solo mientras el mapa está a la vista;
  // sin internet el mapa muestra igual el contorno de la comuna, porque los límites van incrustados
  // (window.LIMITES, capa de comunas de la BCN simplificada por scripts/build_limites.py).
  // El punto marcado elige la comuna (y con ella el clima y la tarifa) y se usa para la posición del sol.
  // Los polígonos dibujados suman la superficie que el paso 4 usa para limitar los kWp.
  // =================================================================
  var LF = window.L, LIM = window.LIMITES;
  var TESELAS = {
    sat: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
    calles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}']
  };
  var ATRIBUCION = {
    sat: '© <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community',
    calles: '© <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, METI, © OpenStreetMap contributors, and the GIS User Community'
  };
  var ICONO_MAPA = {
    marcar: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 18s5.6-5.6 5.6-9.7a5.6 5.6 0 1 0-11.2 0C4.4 12.4 10 18 10 18z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="8.3" r="2.1" fill="currentColor"/></svg>',
    dibujar: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6.2 13 4l3 9-8.2 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><g fill="currentColor"><circle cx="4" cy="6.2" r="2"/><circle cx="13" cy="4" r="2"/><circle cx="16" cy="13" r="2"/><circle cx="7.8" cy="16" r="2"/></g></svg>',
    borrar: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 6h13M8 6V3.8h4V6M5.6 6l.9 10.2h7l.9-10.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var PIN_EMPRESA = '<svg viewBox="0 0 32 42" width="32" height="42" aria-hidden="true"><path d="M16 1.5C8.3 1.5 2 7.6 2 15.2 2 25.6 16 40.5 16 40.5S30 25.6 30 15.2C30 7.6 23.7 1.5 16 1.5z" fill="#394049" stroke="#fff" stroke-width="2.2"/><circle cx="16" cy="15" r="6.2" fill="#EA7600"/></svg>';
  var mapa = null, capasBase = [], capaComuna = null, marcador = null, grupoTechos = null;
  var modoMapa = null, modoPrevio = null, dibujo = null, msgMapa = '', papelera = null, redMapa = { ok: 0, err: 0 }, retardoZoom = null;

  // ---------- límites comunales ----------
  /** Algoritmo de polilíneas: pares (latitud, longitud) en diferencias enteras, con 10^e unidades por grado */
  function decodificarPolilinea(s, e) {
    var f = Math.pow(10, e), pts = [], i = 0, lat = 0, lon = 0;
    while (i < s.length) {
      for (var k = 0; k < 2; k++) {
        var res = 0, sh = 0, b;
        do { b = s.charCodeAt(i++) - 63; res |= (b & 31) << sh; sh += 5; } while (b >= 32);
        var v = res & 1 ? ~(res >> 1) : res >> 1;
        if (k === 0) lat += v; else lon += v;
      }
      pts.push([lat / f, lon / f]);
    }
    return pts;
  }
  function anillosComuna(cod) {
    if (!cache.anillos) cache.anillos = {};
    if (!cache.anillos[cod]) {
      var d = LIM && LIM.c[cod];
      cache.anillos[cod] = d ? d.p.map(function (s) { return decodificarPolilinea(s, d.e); }) : [];
    }
    return cache.anillos[cod];
  }
  function cajaComuna(cod) {
    if (!cache.cajas) cache.cajas = {};
    if (cache.cajas[cod] === undefined) {
      var b = [90, 180, -90, -180];
      anillosComuna(cod).forEach(function (r) {
        r.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
      });
      cache.cajas[cod] = b[0] <= b[2] ? b : null;
    }
    return cache.cajas[cod];
  }
  /** Regla par-impar sobre todos los anillos: así los huecos y las islas quedan bien sin distinguirlos */
  function dentroAnillos(lat, lon, anillos) {
    var c = false;
    anillos.forEach(function (r) {
      for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
        if ((r[i][0] > lat) !== (r[j][0] > lat) && lon < (r[j][1] - r[i][1]) * (lat - r[i][0]) / (r[j][0] - r[i][0]) + r[i][1]) c = !c;
      }
    });
    return c;
  }
  /** Distancia en metros desde el punto al borde más cercano de los anillos (proyección local) */
  function distBorde(lat, lon, anillos) {
    var R = 6371008.8, rad = Math.PI / 180, k = Math.cos(lat * rad), best = Infinity;
    anillos.forEach(function (r) {
      for (var i = 1; i < r.length; i++) {
        var ax = (r[i - 1][1] - lon) * rad * R * k, ay = (r[i - 1][0] - lat) * rad * R;
        var bx = (r[i][1] - lon) * rad * R * k, by = (r[i][0] - lat) * rad * R;
        var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
        var u = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0;
        best = Math.min(best, Math.hypot(ax + u * dx, ay + u * dy));
      }
    });
    return best;
  }
  /** Comuna donde cae el punto. Si cae en dos (traslape de bordes simplificados), gana la de menor
   *  tolerancia, que es la más fiel; si no cae en ninguna (por ejemplo, en el mar junto a la costa),
   *  la del borde más cercano a menos de 5 km. Devuelve null fuera de las comunas disponibles. */
  function comunaEnPunto(lat, lon) {
    if (!LIM) return null;
    var dentro = [], cerca = [];
    Object.keys(LIM.c).forEach(function (cod) {
      var b = cajaComuna(cod);
      if (!b || !comunaPorCodigo(cod)) return;
      if (lat >= b[0] && lat <= b[2] && lon >= b[1] && lon <= b[3] && dentroAnillos(lat, lon, anillosComuna(cod))) dentro.push(cod);
      else if (lat >= b[0] - 0.05 && lat <= b[2] + 0.05 && lon >= b[1] - 0.05 && lon <= b[3] + 0.05) cerca.push(cod);
    });
    if (dentro.length) {
      dentro.sort(function (a, b) { return LIM.c[a].t - LIM.c[b].t || (a < b ? -1 : 1); });
      return { c: dentro[0], tipo: 'dentro' };
    }
    var mejor = null, dmin = Infinity;
    cerca.forEach(function (cod) { var d = distBorde(lat, lon, anillosComuna(cod)); if (d < dmin) { dmin = d; mejor = cod; } });
    return mejor && dmin <= 5000 ? { c: mejor, tipo: 'cerca' } : null;
  }

  // ---------- superficie ----------
  /** Superficie de un anillo en m² sobre el elipsoide WGS84, con lados rectos en latitud y longitud.
   *  Teorema de Green con la integral exacta del elemento de área M·N·cos φ: A = |Σ Δλ·F(φ)|, con
   *  F(φ) = a²(1−e²)[u/(2(1−e²u²)) + atanh(e·u)/(2e)] y u = sen φ; en cada lado, F se promedia con la
   *  regla de Simpson. test/prueba_area.js lo compara con una integración numérica independiente. */
  function areaAnillo(pts) {
    var n = pts.length;
    if (n < 3) return 0;
    var a = 6378137, fl = 1 / 298.257223563, e2 = fl * (2 - fl), e = Math.sqrt(e2), rad = Math.PI / 180;
    var F = function (lat) { var u = Math.sin(lat * rad); return a * a * (1 - e2) * (u / (2 * (1 - e2 * u * u)) + Math.atanh(e * u) / (2 * e)); };
    var F0 = F(pts[0][0]), A = 0;
    for (var i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n];
      A += (q[1] - p[1]) * rad * ((F(p[0]) + 4 * F((p[0] + q[0]) / 2) + F(q[0])) / 6 - F0);
    }
    return Math.abs(A);
  }
  /** true si dos lados no vecinos del polígono se cruzan (un dibujo así no tiene una superficie clara) */
  function seCruza(pts) {
    var n = pts.length;
    function lado(a, b, c) { var v = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); return v > 0 ? 1 : v < 0 ? -1 : 0; }
    for (var i = 0; i < n; i++) {
      for (var j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        var a = pts[i], b = pts[(i + 1) % n], c = pts[j], d = pts[(j + 1) % n];
        if (lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0) return true;
      }
    }
    return false;
  }
  function areaTechos() {
    var tot = 0, malos = 0;
    E.techos.forEach(function (r) { if (seCruza(r)) malos++; else tot += areaAnillo(r); });
    return { tot: tot, malos: malos, n: E.techos.length };
  }
  function textoCoord(u) { return u ? u.lat.toFixed(5) + ', ' + u.lon.toFixed(5) : ''; }
  function redondear7(x) { return Math.round(x * 1e7) / 1e7; }

  // ---------- interfaz ----------
  function bloqueMapa() {
    var a = ayuda('geo_ayuda', t('geo_titulo'));
    return '<div class="campo mapa-campo"><span class="etiqueta" id="mapa-etq">' + t('geo_titulo') + a.btn + '</span>' + a.pop +
      '<form class="buscador" id="buscador" role="search" novalidate><label class="oculto-visual" for="f-direccion">' + t('geo_buscar_label') + '</label>' +
      '<input type="search" id="f-direccion" autocomplete="street-address" spellcheck="false" enterkeyhint="search" aria-describedby="ayuda-direccion" placeholder="' + esc(t('geo_buscar_ph')) + '">' +
      '<button type="submit" class="boton" id="btn-buscar">' + t('geo_buscar_btn') + '</button></form>' +
      '<span class="ayuda" id="ayuda-direccion">' + t('geo_buscar_ayuda') + '</span>' +
      '<div class="resultados-dir" id="dir-resultados" aria-live="polite"></div>' +
      '<div class="mapa-barra" role="toolbar" aria-label="' + esc(t('geo_herramientas')) + '">' +
      '<button type="button" class="boton-mapa" id="mapa-marcar" aria-pressed="false">' + ICONO_MAPA.marcar + '<span>' + t('geo_marcar') + '</span></button>' +
      '<button type="button" class="boton-mapa" id="mapa-dibujar" aria-pressed="false">' + ICONO_MAPA.dibujar + '<span>' + t('geo_dibujar') + '</span></button>' +
      '<button type="button" class="boton-mapa" id="mapa-borrar">' + ICONO_MAPA.borrar + '<span>' + t('geo_borrar') + '</span></button></div>' +
      '<div class="mapa" id="mapa" aria-labelledby="mapa-etq"></div>' +
      '<div class="mapa-estado"><p id="mapa-texto" aria-live="polite"></p><div class="mapa-acciones" id="mapa-botones"></div>' +
      '<p class="mapa-msj" id="mapa-msj" aria-live="polite"></p></div></div>';
  }
  function enlazarMapa(sec) {
    escuchar(sec, 'buscador', 'submit', function (ev) {
      if (ev.target.id !== 'buscador') return;
      ev.preventDefault();
      buscarDireccion(document.getElementById('f-direccion').value);
    });
    escuchar(sec, 'mapa', 'click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-dir')) { elegirDireccion(+b.getAttribute('data-dir')); return; }
      if (!mapa) return;
      var accion = b.getAttribute('data-mapa');
      if (b.id === 'mapa-marcar') { if (modoMapa === 'marcar') salirModo(); else iniciarModo('marcar'); }
      else if (b.id === 'mapa-dibujar') { if (modoMapa === 'dibujar') salirModo(); else iniciarModo('dibujar'); }
      else if (b.id === 'mapa-borrar') borrarTechos();
      else if (accion === 'terminar') terminarDibujo();
      else if (accion === 'deshacer') deshacerPunto();
      else if (accion === 'cancelar') salirModo();
      else if (accion === 'recuperar') recuperarTechos();
    });
    escuchar(sec, 'mapa', 'change', function (ev) {
      if (ev.target.name === 'capa') { E.capa = ev.target.value === 'calles' ? 'calles' : 'sat'; ponerCapa(); }
    });
  }
  function crearMapa() {
    var el = document.getElementById('mapa');
    if (!el) return;
    if (!LF) { el.closest('.mapa-campo').hidden = true; return; }
    mapa = LF.map(el, { zoomControl: false, attributionControl: false, minZoom: 4, maxZoom: 21, scrollWheelZoom: false });
    LF.control.zoom({ zoomInTitle: t('geo_acercar'), zoomOutTitle: t('geo_alejar') }).addTo(mapa);
    LF.control.scale({ imperial: false, position: 'topleft' }).addTo(mapa); // arriba: en el celular, abajo la tapa el crédito de las imágenes
    LF.control.attribution({ prefix: '<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>' }).addTo(mapa);
    // satélite o calles, en la esquina del mapa; los clics en el control no llegan al mapa (no marcan ni dibujan)
    var Capas = LF.Control.extend({
      options: { position: 'topright' },
      onAdd: function () {
        var div = LF.DomUtil.create('div', 'leaflet-control control-capas');
        div.innerHTML = segmento('capa', [['sat', t('geo_satelite')], ['calles', t('geo_calles')]], E.capa, t('geo_capas'));
        LF.DomEvent.disableClickPropagation(div);
        LF.DomEvent.disableScrollPropagation(div);
        return div;
      }
    });
    new Capas().addTo(mapa);
    redMapa = { ok: 0, err: 0 };
    ponerCapa();
    grupoTechos = LF.layerGroup().addTo(mapa);
    pintarComuna(false);
    redibujarTechos();
    ponerMarcador();
    // vista inicial: el dibujo y el marcador completos; si solo hay marcador, a nivel de techos; si no, la comuna
    if (E.techos.length) {
      var todos = [].concat.apply([], E.techos);
      if (E.ubicacion) todos.push([E.ubicacion.lat, E.ubicacion.lon]);
      mapa.fitBounds(LF.latLngBounds(todos), { padding: [36, 36], maxZoom: 19 });
    } else if (E.ubicacion) mapa.setView([E.ubicacion.lat, E.ubicacion.lon], 18);
    else encuadrarComuna();
    mapa.on('click', clicMapa);
    mapa.on('dblclick', dobleClicMapa);
    mapa.on('mousemove', moverGuia);
    // la rueda del mouse acerca el mapa solo después de hacer clic en él: así no atrapa el desplazamiento de la página
    mapa.on('focus', function () { mapa.scrollWheelZoom.enable(); });
    mapa.on('blur', function () { mapa.scrollWheelZoom.disable(); });
    mapa.on('popupopen', function (ev) {
      var x = ev.popup.getElement() && ev.popup.getElement().querySelector('.leaflet-popup-close-button');
      if (x) x.setAttribute('aria-label', t('cerrar'));
    });
    actualizarEstadoMapa();
  }
  function destruirMapa() {
    document.removeEventListener('keydown', teclaMapa);
    clearTimeout(retardoZoom);
    if (mapa) mapa.remove();
    mapa = null; capasBase = []; capaComuna = null; marcador = null; grupoTechos = null;
    modoMapa = null; dibujo = null; msgMapa = ''; papelera = null;
  }
  function encuadrarComuna() {
    var b = cajaComuna(E.comuna), c = comunaActual();
    if (b) mapa.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: [12, 12] });
    else mapa.setView([c.lat, c.lon], 12);
  }
  function ponerCapa() {
    if (!mapa) return;
    capasBase.forEach(function (l) { mapa.removeLayer(l); });
    capasBase = TESELAS[E.capa].map(function (url, i) {
      var l = LF.tileLayer(url, { maxNativeZoom: 19, maxZoom: 21, attribution: i ? '' : ATRIBUCION[E.capa] });
      if (!i) { l.on('tileload', teselaOk); l.on('tileerror', teselaError); }
      return l.addTo(mapa);
    });
    if (capaComuna) capaComuna.eachLayer(function (x) { x.bringToBack(); });
  }
  function teselaOk() {
    redMapa.ok++;
    var x = document.getElementById('mapa-sin-red');
    if (x) x.remove();
  }
  function teselaError() {
    redMapa.err++;
    var el = document.getElementById('mapa');
    if (el && !redMapa.ok && redMapa.err >= 2 && !document.getElementById('mapa-sin-red')) {
      el.insertAdjacentHTML('beforeend', '<div class="mapa-sin-red" id="mapa-sin-red" role="note">' + esc(t('geo_sin_red')) + '</div>');
    }
  }
  function reintentarTeselas() {
    if (!mapa) return;
    redMapa = { ok: 0, err: 0 };
    capasBase.forEach(function (l) { l.redraw(); });
  }
  function pintarComuna(encuadra) {
    if (!mapa) return;
    if (capaComuna) capaComuna.remove();
    var an = anillosComuna(E.comuna);
    capaComuna = LF.layerGroup([
      LF.polygon(an, { color: '#1f2328', opacity: 0.5, weight: 5, fill: false, interactive: false }),
      LF.polygon(an, { color: '#ffffff', opacity: 0.95, weight: 2, dashArray: '6 6', fill: false, interactive: false })
    ]).addTo(mapa);
    capaComuna.eachLayer(function (x) { x.bringToBack(); });
    if (encuadra) encuadrarComuna();
  }
  function ponerMarcador() {
    if (!mapa) return;
    if (!E.ubicacion) { if (marcador) { marcador.remove(); marcador = null; } return; }
    var ll = [E.ubicacion.lat, E.ubicacion.lon];
    if (marcador) { marcador.setLatLng(ll); return; }
    marcador = LF.marker(ll, { draggable: true, autoPan: true, keyboard: true, title: t('geo_empresa'),
      icon: LF.divIcon({ className: 'pin-empresa', html: PIN_EMPRESA, iconSize: [32, 42], iconAnchor: [16, 41] }) }).addTo(mapa);
    marcador.on('dragend', function () { var p = marcador.getLatLng(); fijarUbicacion(p.lat, p.lng); });
  }
  /** Fija la empresa en el punto: elige la comuna que corresponde y recalcula el sol de ese sitio */
  function fijarUbicacion(lat, lon) {
    var r = comunaEnPunto(lat, lon);
    if (!r) {
      mensajeMapa(esc(t('geo_fuera')));
      ponerMarcador(); // vuelve a la ubicación anterior, si había una
      return false;
    }
    E.ubicacion = { lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 };
    if (r.c !== E.comuna) {
      E.region = comunaPorCodigo(r.c).r;
      cambiarComuna(r.c);
      pintarComuna(false);
    } else { cache.pv = null; invalidar(); }
    ponerMarcador();
    refrescarUbicacion();
    var c = comunaPorCodigo(r.c);
    mensajeMapa(esc(t(r.tipo === 'cerca' ? 'geo_cerca' : 'geo_empresa_en', { x: t('geo_lugar', { comuna: c.n, region: nombreRegion(c.r) }) })));
    return true;
  }
  // ---------- búsqueda de direcciones ----------
  // Primero Photon (Komoot) y, si falla o no encuentra nada, Nominatim; ambos usan datos de OpenStreetMap,
  // no piden clave y aceptan búsquedas puntuales como estas (una por clic, nunca mientras se escribe).
  // La búsqueda se sesga hacia la comuna elegida y se limita a Chile continental.
  var CAJA_CHILE = [-76.0, -56.2, -66.2, -17.4]; // oeste, sur, este, norte
  var BUSCADORES = [
    { nombre: 'Photon',
      url: function (q, c) {
        return 'https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&limit=8&lang=default&bbox=' + CAJA_CHILE.join(',') +
          '&lat=' + c.lat.toFixed(4) + '&lon=' + c.lon.toFixed(4);
      },
      leer: function (j) {
        return (j && j.features || []).filter(function (f) { return f.geometry && (!f.properties.countrycode || f.properties.countrycode === 'CL'); })
          .map(function (f) { return { lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], partes: partesPhoton(f.properties) }; });
      } },
    { nombre: 'Nominatim',
      url: function (q, c) {
        return 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=0&limit=8&countrycodes=cl&accept-language=es&q=' + encodeURIComponent(q) +
          '&viewbox=' + [c.lon - 0.3, c.lat + 0.3, c.lon + 0.3, c.lat - 0.3].map(function (x) { return x.toFixed(4); }).join(',');
      },
      leer: function (j) {
        return (Array.isArray(j) ? j : []).map(function (r) {
          var p = String(r.display_name || '').split(', ');
          return { lat: +r.lat, lon: +r.lon, partes: [p[0], p.slice(1, 4).join(', ')] };
        });
      } }
  ];
  var busqueda = { n: 0, lista: [] };
  /** Título y detalle de un resultado de Photon: "Universidad de Santiago de Chile" y "Avenida Libertador Bernardo O'Higgins 3363, Estación Central, ..." */
  function partesPhoton(p) {
    var calle = p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '';
    var lugar = [p.district, p.city || p.county, p.state].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    if (p.name && p.name !== calle) return [p.name, [calle].concat(lugar).filter(Boolean).join(', ')];
    return [calle || lugar.shift() || '', lugar.join(', ')];
  }
  /** Coordenadas escritas en el buscador ("-33.4489, -70.6693", con S y O/W o con coma decimal): se usan tal cual */
  function coordEscritas(s) {
    var m = s.replace(/[−–]/g, '-').match(/-?\d+(?:[.,]\d+)?/g);
    if (!m || m.length !== 2 || /[a-zñ]{3,}/i.test(s)) return null;
    var lat = parseFloat(m[0].replace(',', '.')), lon = parseFloat(m[1].replace(',', '.'));
    if (/\bS\b/i.test(s) && lat > 0) lat = -lat;
    if (/\b[WO]\b/i.test(s) && lon > 0) lon = -lon;
    return isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat: lat, lon: lon } : null;
  }
  function pintarResultados(html) {
    var el = document.getElementById('dir-resultados');
    if (el) el.innerHTML = html;
  }
  function buscarDireccion(texto) {
    var q = String(texto || '').trim(), boton = document.getElementById('btn-buscar');
    limpiarErrores();
    if (!q) { mostrarError({ id: 'f-direccion', msj: t('geo_vacio') }); return; }
    var coord = coordEscritas(q);
    if (coord) {
      pintarResultados('');
      if (fijarUbicacion(coord.lat, coord.lon) && mapa) mapa.setView([coord.lat, coord.lon], 18);
      return;
    }
    var n = ++busqueda.n, c = sitio(comunaActual()), hubo = { respuesta: false };
    pintarResultados('<p class="buscando">' + esc(t('geo_buscando')) + '</p>');
    if (boton) boton.disabled = true;
    var fin = function (lista, fuente) {
      if (n !== busqueda.n) return; // llegó la respuesta de una búsqueda anterior
      if (boton) boton.disabled = false;
      if (!lista) {
        // si algún buscador respondió, la dirección no existe para él; si ninguno respondió, falta conexión
        pintarResultados(aviso(hubo.respuesta ? 'info' : 'alerta', esc(t(hubo.respuesta ? 'geo_sin_resultados' : 'geo_error_busqueda'))));
        return;
      }
      busqueda.lista = lista;
      if (lista.length === 1) { elegirDireccion(0); return; }
      pintarResultados('<p class="resultados-titulo">' + esc(t('geo_elige')) + '</p><ul>' + lista.map(function (r, k) {
        return '<li><button type="button" class="resultado-dir" data-dir="' + k + '"><b>' + esc(r.partes[0]) + '</b>' +
          (r.partes[1] ? '<span>' + esc(r.partes[1]) + '</span>' : '') + '<small>' + esc(r.comuna) + '</small></button></li>';
      }).join('') + '</ul><p class="fuente-dir">' + esc(t('geo_fuente', { x: fuente })) + '</p>');
    };
    var intentar = function (k) {
      if (k >= BUSCADORES.length) { fin(null); return; }
      var ctrl = window.AbortController ? new AbortController() : null;
      var reloj = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
      fetch(BUSCADORES[k].url(q, c), { signal: ctrl ? ctrl.signal : undefined, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) {
          clearTimeout(reloj);
          hubo.respuesta = true;
          // solo puntos que caen en una comuna disponible; se descartan repetidos (mismo lugar a menos de 30 m)
          var lista = [];
          BUSCADORES[k].leer(j).forEach(function (r) {
            if (!isFinite(r.lat) || !isFinite(r.lon) || !r.partes[0]) return;
            var en = comunaEnPunto(r.lat, r.lon);
            if (!en || lista.some(function (x) { return Math.abs(x.lat - r.lat) < 3e-4 && Math.abs(x.lon - r.lon) < 3e-4 && x.partes[0] === r.partes[0]; })) return;
            var cm = comunaPorCodigo(en.c);
            r.comuna = t('geo_lugar', { comuna: cm.n, region: nombreRegion(cm.r) });
            lista.push(r);
          });
          if (lista.length) fin(lista.slice(0, 6), BUSCADORES[k].nombre); else intentar(k + 1);
        })
        .catch(function () { clearTimeout(reloj); intentar(k + 1); });
    };
    intentar(0);
  }
  function elegirDireccion(k) {
    var r = busqueda.lista[k];
    if (!r) return;
    pintarResultados('');
    var campo = document.getElementById('f-direccion');
    if (campo) campo.value = r.partes[0] + (r.partes[1] ? ', ' + r.partes[1] : '');
    if (fijarUbicacion(r.lat, r.lon) && mapa) mapa.setView([r.lat, r.lon], 18);
    mensajeMapa(msgMapa + (msgMapa ? ' ' : '') + esc(t('geo_ajusta')));
  }
  function iniciarModo(modo) {
    salirModo(true);
    modoMapa = modo;
    mensajeMapa('');
    mapa.getContainer().classList.add(modo === 'marcar' ? 'modo-marcar' : 'modo-dibujo');
    if (modo === 'dibujar') { dibujo = { pts: [], capa: LF.layerGroup().addTo(mapa), guia: null }; mapa.doubleClickZoom.disable(); clearTimeout(retardoZoom); }
    document.addEventListener('keydown', teclaMapa);
    actualizarEstadoMapa();
  }
  function salirModo(silencioso) {
    if (!mapa) return;
    mapa.getContainer().classList.remove('modo-marcar', 'modo-dibujo');
    if (dibujo) { dibujo.capa.remove(); dibujo = null; }
    // el acercamiento con doble clic vuelve un momento después: así el clic que cierra un dibujo no acerca el mapa
    clearTimeout(retardoZoom);
    retardoZoom = setTimeout(function () { if (mapa && modoMapa !== 'dibujar') mapa.doubleClickZoom.enable(); }, 400);
    if (modoMapa) modoPrevio = modoMapa;
    modoMapa = null;
    document.removeEventListener('keydown', teclaMapa);
    if (!silencioso) actualizarEstadoMapa();
  }
  function teclaMapa(ev) {
    if (!modoMapa) return;
    var tag = (ev.target.tagName || '').toLowerCase(), campo = tag === 'input' || tag === 'select' || tag === 'textarea';
    if (ev.key === 'Escape') { salirModo(); ev.preventDefault(); }
    else if (modoMapa === 'dibujar' && ev.key === 'Enter' && !campo && tag !== 'button') { terminarDibujo(); ev.preventDefault(); }
    else if (modoMapa === 'dibujar' && ev.key === 'Backspace' && !campo) { deshacerPunto(); ev.preventDefault(); }
  }
  function clicMapa(ev) {
    if (modoMapa === 'marcar') { salirModo(true); fijarUbicacion(ev.latlng.lat, ev.latlng.lng); actualizarEstadoMapa(); return; }
    if (modoMapa !== 'dibujar') return;
    var pts = dibujo.pts;
    if (pts.length >= 3 && mapa.latLngToContainerPoint(pts[0]).distanceTo(ev.containerPoint) < 14) { terminarDibujo(); return; }
    pts.push([ev.latlng.lat, ev.latlng.lng]);
    pintarDibujo();
    actualizarEstadoMapa();
  }
  function dobleClicMapa() {
    if (modoMapa !== 'dibujar') return;
    var pts = dibujo.pts, px = function (p) { return mapa.latLngToContainerPoint(p); };
    // los dos clics del doble clic sumaron dos puntos casi iguales: queda uno
    while (pts.length > 1 && px(pts[pts.length - 1]).distanceTo(px(pts[pts.length - 2])) < 8) pts.pop();
    terminarDibujo();
  }
  function pintarDibujo() {
    var d = dibujo;
    d.capa.clearLayers();
    d.guia = null;
    if (!d.pts.length) return;
    LF.polyline(d.pts, { color: C.sol, weight: 3, interactive: false }).addTo(d.capa);
    d.pts.forEach(function (p, i) {
      LF.circleMarker(p, { radius: i === 0 && d.pts.length >= 3 ? 8 : 5, color: '#fff', weight: 2, fillColor: C.sol, fillOpacity: 1, interactive: false }).addTo(d.capa);
    });
    var u = d.pts[d.pts.length - 1];
    d.guia = LF.polyline([u, u], { color: C.sol, weight: 2, dashArray: '5 6', interactive: false }).addTo(d.capa);
  }
  function moverGuia(ev) {
    if (modoMapa === 'dibujar' && dibujo && dibujo.guia) dibujo.guia.setLatLngs([dibujo.pts[dibujo.pts.length - 1], ev.latlng]);
  }
  function deshacerPunto() {
    if (!dibujo || !dibujo.pts.length) return;
    dibujo.pts.pop();
    pintarDibujo();
    actualizarEstadoMapa();
  }
  function terminarDibujo() {
    if (!dibujo) return;
    if (dibujo.pts.length < 3) { mensajeMapa(esc(t('geo_pocos'))); return; }
    E.techos.push(dibujo.pts.map(function (p) { return [redondear7(p[0]), redondear7(p[1])]; }));
    salirModo(true);
    redibujarTechos();
    actualizarArea();
  }
  function redibujarTechos() {
    if (!grupoTechos) return;
    grupoTechos.clearLayers();
    E.techos.forEach(function (r, i) {
      var etiqueta = function () { return seCruza(r) ? '!' : num(Math.round(areaAnillo(r))) + ' m²'; };
      var color = seCruza(r) ? C.rojo : C.sol;
      var pol = LF.polygon(r, { color: color, weight: 2, fillColor: color, fillOpacity: 0.3 }).addTo(grupoTechos);
      pol.bindTooltip(etiqueta(), { permanent: true, direction: 'center', className: 'etiqueta-area', interactive: false });
      pol.on('click', function (ev) {
        if (modoMapa) return; // en modo marcar o dibujar, el clic sigue al mapa
        LF.DomEvent.stopPropagation(ev);
        menuTecho(i, ev.latlng);
      });
      r.forEach(function (p, k) {
        var v = LF.marker(p, { draggable: true, keyboard: false, title: t('geo_vertice'), icon: LF.divIcon({ className: 'vertice', iconSize: [16, 16] }) }).addTo(grupoTechos);
        v.on('drag', function (e) { var ll = e.target.getLatLng(); r[k] = [ll.lat, ll.lng]; pol.setLatLngs(r); pol.setTooltipContent(etiqueta()); });
        v.on('dragend', function () { r[k] = [redondear7(r[k][0]), redondear7(r[k][1])]; redibujarTechos(); actualizarArea(); });
      });
    });
  }
  function menuTecho(i, ll) {
    var div = document.createElement('div');
    div.className = 'menu-techo';
    div.innerHTML = '<p>' + esc(num(Math.round(areaAnillo(E.techos[i]))) + ' m²') + '</p><button type="button" class="boton chico">' + esc(t('geo_borrar_una')) + '</button>';
    div.querySelector('button').addEventListener('click', function () {
      mapa.closePopup();
      papelera = [E.techos[i]];
      E.techos.splice(i, 1);
      redibujarTechos();
      actualizarArea();
      mensajeMapa(esc(t('geo_borrada')) + ' <button type="button" class="boton-enlace" data-mapa="recuperar">' + t('geo_recuperar') + '</button>');
    });
    LF.popup({ autoPan: true }).setLatLng(ll).setContent(div).openOn(mapa);
  }
  function borrarTechos() {
    if (!E.techos.length) return;
    salirModo(true);
    papelera = E.techos;
    E.techos = [];
    redibujarTechos();
    actualizarArea();
    mensajeMapa(esc(t('geo_borradas')) + ' <button type="button" class="boton-enlace" data-mapa="recuperar">' + t('geo_recuperar') + '</button>');
  }
  function recuperarTechos() {
    if (!papelera) return;
    E.techos = papelera.concat(E.techos);
    papelera = null;
    redibujarTechos();
    actualizarArea();
    mensajeMapa('');
  }
  /** La suma de las superficies dibujadas pasa al paso 4 (las que tienen lados cruzados no se suman) */
  function actualizarArea() {
    if (!enModoAvanzado()) return;
    var a = areaTechos();
    if (a.tot > 0) {
      var v = Math.round(a.tot);
      E.areaDibujo = v;
      if (E.area !== v) { E.area = v; invalidar(); }
    } else E.areaDibujo = null;
    actualizarEstadoMapa();
  }
  function mensajeMapa(html) {
    msgMapa = html || '';
    var el = document.getElementById('mapa-msj');
    if (el && el.innerHTML !== msgMapa) el.innerHTML = msgMapa;
  }
  function actualizarEstadoMapa() {
    var texto = document.getElementById('mapa-texto'), bots = document.getElementById('mapa-botones');
    if (!texto || !bots) return;
    var bM = document.getElementById('mapa-marcar'), bD = document.getElementById('mapa-dibujar'), bB = document.getElementById('mapa-borrar');
    bM.setAttribute('aria-pressed', String(modoMapa === 'marcar'));
    bD.setAttribute('aria-pressed', String(modoMapa === 'dibujar'));
    bB.disabled = !E.techos.length || modoMapa === 'dibujar';
    var msj, botones = '';
    if (modoMapa === 'marcar') {
      msj = t('geo_modo_marcar');
      botones = '<button type="button" class="boton chico" data-mapa="cancelar">' + t('geo_cancelar') + '</button>';
    } else if (modoMapa === 'dibujar') {
      var n = dibujo.pts.length;
      msj = t(n >= 3 ? 'geo_modo_cerrar' : 'geo_modo_dibujar');
      botones = '<button type="button" class="boton chico primario" data-mapa="terminar"' + (n < 3 ? ' disabled' : '') + '>' + t('geo_terminar') + '</button>' +
        '<button type="button" class="boton chico" data-mapa="deshacer"' + (n < 1 ? ' disabled' : '') + '>' + t('geo_deshacer') + '</button>' +
        '<button type="button" class="boton chico" data-mapa="cancelar">' + t('geo_cancelar') + '</button>';
    } else {
      var a = areaTechos(), validas = a.n - a.malos;
      msj = !a.n ? t('geo_inicio') : (validas ? t(validas === 1 ? 'geo_total_1' : 'geo_total_n', { x: num(Math.round(a.tot)), n: validas }) + ' ' : '') + (a.malos ? t('geo_cruza') : '');
    }
    if (texto.textContent !== msj) texto.textContent = msj;
    if (bots.innerHTML !== botones) {
      // si el foco estaba en uno de estos botones, vuelve al botón equivalente (o al de su modo)
      var foco = document.activeElement && bots.contains(document.activeElement) ? document.activeElement.getAttribute('data-mapa') : null;
      bots.innerHTML = botones;
      if (foco) {
        var destino = bots.querySelector('[data-mapa="' + foco + '"]:not([disabled])') ||
          (modoMapa ? bots.querySelector('[data-mapa="cancelar"]') : (modoPrevio === 'marcar' ? bM : bD));
        if (destino) destino.focus();
      }
    }
    mensajeMapa(msgMapa);
  }

  // =================================================================
  // Paso 2: consumo
  // =================================================================
  function renderConsumo() {
    var sec = document.getElementById('paso-1');
    sec.innerHTML = '<div class="formulario"><h2 tabindex="-1">' + t('p2_titulo') + '</h2><p class="bajada">' + t('p2_bajada') + '</p>' +
      '<div class="campo">' + segmento('modo', [['perfil', t('modo_perfil')], ['archivo', t('modo_archivo')]], E.modo, t('p2_titulo')) + '</div>' +
      '<div id="p2-modo"></div>' + acciones(0, botonContinuar(2)) + '</div><div class="vista" id="vista-1"></div>';
    enlazarNavegacion(sec);
    sec.addEventListener('change', cambioConsumo);
    sec.addEventListener('input', entradaConsumo);
    escuchar(sec, 'plantilla', 'click', function (ev) {
      if (ev.target.id === 'f-plantilla') descargarPlantilla();
    });
    renderModoConsumo();
    renderVistaConsumo();
  }
  function renderModoConsumo() {
    var cont = document.getElementById('p2-modo');
    if (!cont) return;
    if (E.modo === 'archivo') {
      var estado = '';
      if (E.archivoError) estado = aviso('alerta', esc(t('archivo_err', { x: E.archivoError })));
      else if (E.archivo) {
        var a = E.archivo;
        estado = aviso('ok', esc(t('archivo_ok', { n: num(a.n), paso: t(a.dt === 1 ? 'paso_60' : 'paso_15'), anio: a.anios, kwh: fKwh(a.kwhAnual), kw: fKw(a.kwMax) })) +
          (a.rellenos ? ' ' + esc(t('archivo_relleno', { n: a.rellenos })) : '') + '<br>' + esc(t('archivo_actual', { x: a.nombre })));
      }
      cont.innerHTML = '<div class="campo"><label for="f-csv">' + t('archivo_label') + '</label><input type="file" id="f-csv" accept=".csv,.txt,text/csv">' +
        '<span class="ayuda">' + t('archivo_ayuda') + '</span></div>' +
        '<p><button type="button" class="boton chico" id="f-plantilla">' + t('plantilla') + '</button></p>' +
        '<div class="estado-archivo" aria-live="polite">' + estado + '</div>';
      return;
    }
    var validos = findesValidos(E.semana);
    if (validos.indexOf(E.finde) < 0) { E.finde = validos[0]; E.perfil = null; }
    var formas = function (nombre, actual, habilitados) {
      return '<div class="opciones">' + FORMAS.map(function (f) {
        var dis = habilitados && habilitados.indexOf(f) < 0;
        return '<label class="opcion"><input type="radio" name="' + nombre + '" value="' + f + '"' + (f === actual ? ' checked' : '') + (dis ? ' disabled' : '') + '>' +
          '<span' + (dis ? ' class="inactiva"' : '') + '>' + FORMA_ICONO[f] + t('forma_' + f) + '</span></label>';
      }).join('') + '</div>';
    };
    var lista = perfilesCategoria(), actual = perfilActual(), nReal = 0;
    var perfiles = lista.length ? '<div class="perfiles">' + lista.map(function (p) {
      var nombre = p.sint ? t('perfil_sint') : t('perfil_real', { n: ++nReal });
      return '<label class="perfil"><input type="radio" name="perfil" value="' + p.id + '"' + (p.id === actual.id ? ' checked' : '') + '>' +
        '<span>' + miniSemana(p) + esc(nombre) + '</span></label>';
    }).join('') + '</div>' : aviso('info', t('perfiles_vacio'));
    var meses = kwhMensual();
    var doce = E.usa12 ? '<div class="meses12" id="f-meses">' + tx().meses_cortos.map(function (n, m) {
      return '<div><label for="f-mes-' + m + '">' + n + '</label>' + entradaNum('f-mes-' + m, Math.round(E.kwh12 ? E.kwh12[m] : meses[m]), 0) + '</div>';
    }).join('') + '</div>' : '';
    cont.innerHTML = '<fieldset class="campo"><legend class="etiqueta">' + t('semana_preg') + '</legend>' + formas('semana', E.semana) + '</fieldset>' +
      '<fieldset class="campo"><legend class="etiqueta">' + t('finde_preg') + '</legend>' + formas('finde', E.finde, validos) + '</fieldset>' +
      '<fieldset class="campo"><legend class="etiqueta">' + t('perfiles_titulo') + '</legend>' + perfiles + '<span class="ayuda">' + t('perfiles_nota') + '</span></fieldset>' +
      '<div class="campo"><label for="f-kwh">' + t('energia_preg') + '</label><div class="con-unidad">' + entradaNum('f-kwh', E.kwhMes, 0, E.usa12 ? ' disabled' : '') +
      '<span class="unidad">kWh/' + esc(t('mes_label').toLowerCase()) + '</span></div><span class="ayuda">' + t('energia_ayuda') + '</span></div>' +
      '<div class="campo"><label class="check"><input type="checkbox" id="f-12"' + (E.usa12 ? ' checked' : '') + '><span>' + t('energia_12') + '</span></label>' +
      '<span class="ayuda">' + t('ayuda_12') + '</span>' + doce + '</div>';
  }
  /** Miniatura de una semana del perfil (promedio anual), con el fin de semana sombreado */
  function miniSemana(p) {
    var v = [];
    for (var d = 0; d < 7; d++) for (var h = 0; h < 24; h++) {
      var s = 0; for (var m = 0; m < 12; m++) s += p.forma[m][d < 5 ? 0 : 1][h];
      v.push(s / 12);
    }
    var max = Math.max.apply(null, v) || 1;
    var pts = v.map(function (y, i) { return (i * 160 / 167).toFixed(1) + ',' + (35 - y / max * 31).toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 160 38" preserveAspectRatio="none" aria-hidden="true"><rect x="114.3" y="0" width="45.7" height="38" fill="#EEF0F1"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="#394049" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }
  function cambioConsumo(ev) {
    var el = ev.target, n = el.name, id = el.id;
    if (n === 'modo') { E.modo = el.value; E.archivoError = null; invalidar(); renderModoConsumo(); renderVistaConsumo(); return; }
    if (n === 'semana') { E.semana = el.value; E.perfil = null; invalidar(); renderModoConsumo(); renderVistaConsumo(); focoRadio('semana'); return; }
    if (n === 'finde') { E.finde = el.value; E.perfil = null; invalidar(); renderModoConsumo(); renderVistaConsumo(); focoRadio('finde'); return; }
    if (n === 'perfil') { E.perfil = el.value; invalidar(); if (E.usa12) E.kwh12 = null; renderVistaConsumo(); return; }
    if (id === 'f-12') {
      E.usa12 = el.checked;
      if (E.usa12 && !E.kwh12) { E.usa12 = false; E.kwh12 = kwhMensual().map(function (x) { return Math.round(x); }); E.usa12 = true; }
      invalidar(); renderModoConsumo(); renderVistaConsumo();
      document.getElementById('f-12').focus();
      return;
    }
    if (id === 'f-csv' && el.files && el.files[0]) { leerArchivoConsumo(el.files[0]); return; }
    if (id === 'f-mes-vista') { E.mesSemana = +el.value; renderVistaConsumo(); document.getElementById('f-mes-vista').focus(); }
  }
  function focoRadio(nombre) { var r = document.querySelector('input[name="' + nombre + '"]:checked'); if (r) r.focus(); }
  var temporizador = {};
  function demorar(clave, fn, ms) { clearTimeout(temporizador[clave]); temporizador[clave] = setTimeout(fn, ms || 250); }
  function entradaConsumo(ev) {
    var el = ev.target;
    if (el.id === 'f-kwh') { E.kwhMes = leerEntrada(el.value); invalidar(); demorar('consumo', renderVistaConsumo); }
    else if (/^f-mes-\d+$/.test(el.id)) {
      var m = +el.id.slice(6);
      if (!E.kwh12) E.kwh12 = kwhMensual();
      E.kwh12[m] = leerEntrada(el.value);
      invalidar(); demorar('consumo', renderVistaConsumo);
    }
  }
  function renderVistaConsumo() {
    var v = document.getElementById('vista-1');
    if (!v) return;
    var cs = serieCarga();
    var valido = cs && (E.modo === 'archivo' || (E.usa12 ? E.kwh12 && suma(E.kwh12.map(function (x) { return +x || 0; })) > 0 : E.kwhMes > 0));
    if (!valido) {
      v.innerHTML = '<h3>' + t('v2_titulo') + '</h3>' + aviso('info', E.modo === 'archivo' ? t('error_archivo') : t('error_kwh'));
      destruirGraficos();
      return;
    }
    var rc = resumenCarga(cs), m = E.mesSemana, sem = semanaTipica(cs, m);
    v.innerHTML = '<h3>' + t('v2_titulo') + '</h3>' + datos([dato(num(rc.anual), t('dato_anual'), 'ay_anual'), dato(num(rc.max, dec1(rc.max)), t('dato_max'), 'ay_max'),
      dato(pct(rc.fracPunta), t('dato_punta'), 'ay_fpunta')]) +
      '<div class="cabecera-grafico"><h4>' + esc(t('v2_semana', { mes: nombreMes(m) })) + '</h4>' + selectMes('f-mes-vista', m) + '</div>' +
      lienzo('g-semana', '', t('v2_semana', { mes: nombreMes(m) })) +
      '<h4>' + t('v2_meses') + '</h4>' + lienzo('g-meses', 'bajo', t('v2_meses')) +
      tablaDatos([t('mes_label'), 'kWh'], rc.mes.map(function (x, i) { return [tx().meses_cortos[i], num(x)]; }));
    var enPuntaMes = E.punta.meses.indexOf(m + 1) >= 0, bandas = [];
    if (enPuntaMes) for (var d = 0; d < (E.punta.habiles ? 5 : 7); d++) bandas.push([24 * d + E.punta.desde, 24 * d + E.punta.hasta]);
    grafico('g-semana', {
      type: 'line',
      data: { datasets: [linea(C.ink, { label: t('s_consumo'), data: sem.map(function (y, i) { return { x: i + 0.5, y: y }; }), fill: { target: 'origin', above: 'rgba(57,64,73,0.06)' } })] },
      options: {
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: ejeX({ type: 'linear', min: 0, max: 168, afterBuildTicks: function (ax) { ax.ticks = [0, 24, 48, 72, 96, 120, 144].map(function (v) { return { value: v }; }); },
            ticks: { align: 'start', maxRotation: 0, callback: function (val) { return tx().dias_cortos[Math.round(val / 24)] || ''; } }, grid: { display: true, color: C.linea } }),
          y: ejeY('kW', function (x) { return num(x); })
        },
        plugins: {
          bandas: { rangos: bandas, texto: t('punta_banda') },
          tooltip: { callbacks: {
            title: function (it) { var x = it[0].parsed.x - 0.5; return tx().dias_cortos[Math.floor(x / 24)] + ' ' + Math.floor(x % 24) + ':00'; },
            label: function (c) { return ' ' + fKw(c.parsed.y); } } }
        }
      }
    });
    grafico('g-meses', {
      type: 'bar',
      data: { labels: tx().meses_cortos, datasets: [barra(C.ink3, { label: t('s_consumo'), data: rc.mes })] },
      options: { scales: { x: ejeX(), y: ejeY('kWh', function (x) { return num(x); }) }, plugins: { tooltip: tooltipValor(function (y) { return fKwh(y); }) } }
    });
  }

  // ---- lectura de mediciones en CSV ----
  function leerArchivoConsumo(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var r = procesarCSV(String(fr.result));
        r.nombre = file.name;
        E.archivo = r; E.archivoError = null;
      } catch (e) {
        E.archivo = null; E.archivoError = e && e.message ? e.message : String(e);
      }
      invalidar(); renderModoConsumo(); renderVistaConsumo();
    };
    fr.onerror = function () { E.archivo = null; E.archivoError = t('archivo_err_vacio'); renderModoConsumo(); };
    fr.readAsText(file);
  }
  function errorArchivo(k) { return new Error(t(k)); }
  function partir(linea, sep) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < linea.length; i++) {
      var ch = linea[i];
      if (ch === '"') { q = !q; continue; }
      if (ch === sep && !q) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out;
  }
  function leerNumero(s) {
    if (s == null) return null;
    s = String(s).replace(/["\s]/g, '');
    if (!s) return null;
    var c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (c >= 0) s = s.replace(',', '.');
    var v = Number(s);
    return isFinite(v) ? v : null;
  }
  function leerHora(s) {
    var m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(s || '').trim());
    if (!m) return null;
    var h = +m[1], mi = +m[2];
    return h <= 24 && mi < 60 ? h * 60 + mi : null;
  }
  function leerFecha(s) {
    s = String(s || '').trim();
    var m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s);
    if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]);
    return null;
  }
  function leerFechaHora(s) {
    s = String(s || '').trim().replace(/Z$/, '');
    var m = /^(\S+)[ T]+(\d{1,2}:\d{2}(?::\d{2})?)(?:\.\d+)?$/.exec(s);
    if (!m) return null;
    var f = leerFecha(m[1]), h = leerHora(m[2]);
    return f == null || h == null ? null : f + h * 60000;
  }
  function esBisiesto(a) { return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; }
  /** Año de los archivos de la versión anterior: el que calza con el día de la semana del 1 de enero */
  function anioOriginal(filas) {
    var bis = filas.some(function (f) { return f.m === 1 && f.d === 29; });
    var ene1 = filas.filter(function (f) { return f.m === 0 && f.d === 1 && f.sem >= 0; })[0];
    // las mediciones son del pasado: se prueba desde el año actual hacia atrás hasta el que calza con los días de la semana
    for (var y = new Date().getFullYear(); y >= 2000; y--) {
      if (esBisiesto(y) !== bis) continue;
      if (!ene1 || new Date(Date.UTC(y, 0, 1)).getUTCDay() === ene1.sem) return y;
    }
    return bis ? 2024 : 2023;
  }
  function procesarCSV(texto) {
    var lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter(function (l) { return l.trim().length; });
    if (lineas.length < 24) throw errorArchivo('archivo_err_vacio');
    var sep = [';', '\t', ','].sort(function (a, b) { return partir(lineas[0], b).length - partir(lineas[0], a).length; })[0];
    var cab = partir(lineas[0], sep).map(normalizar);
    var regs = [];
    var iMes = cab.indexOf('MES'), iDia = cab.indexOf('DIA'), iHora = cab.indexOf('HORA');
    var iPot = cab.findIndex(function (h) { return /POTENCIA|^KW|KW$|DEMANDA|CONSUMO/.test(h); });
    if (iMes >= 0 && iDia >= 0 && iHora >= 0 && iPot >= 0) {
      // formato de la versión anterior: MES (ENE..DIC), DIA, HORA (h:mm), POTENCIA_KW, DIA_SEM
      var iSem = cab.indexOf('DIA_SEM'), filas = [];
      for (var k = 1; k < lineas.length; k++) {
        var c = partir(lineas[k], sep);
        var m = MESES_ES.indexOf(normalizar(c[iMes]).slice(0, 3)), d = parseInt(c[iDia], 10), hm = leerHora(c[iHora]), p = leerNumero(c[iPot]);
        if (m < 0 || !(d >= 1 && d <= 31) || hm == null || p == null) continue;
        filas.push({ m: m, d: d, min: hm, kw: p, sem: iSem >= 0 ? DIAS_SEM.indexOf(normalizar(c[iSem]).slice(0, 3)) : -1 });
      }
      if (!filas.length) throw errorArchivo('archivo_err_vacio');
      var anio = anioOriginal(filas);
      filas.forEach(function (f) { regs.push({ t: Date.UTC(anio, f.m, f.d) + f.min * 60000, kw: f.kw }); });
    } else {
      // formato general: fecha y hora (juntas o en dos columnas) y potencia en kW
      var inicio = leerFechaHora(partir(lineas[0], sep)[0]) != null || leerFecha(partir(lineas[0], sep)[0]) != null ? 0 : 1;
      var muestra = partir(lineas[inicio], sep), iFH = -1, iF = -1, iH = -1, iP = -1, i;
      for (i = 0; i < muestra.length; i++) if (leerFechaHora(muestra[i]) != null) { iFH = i; break; }
      if (iFH < 0) {
        for (i = 0; i < muestra.length; i++) if (leerFecha(muestra[i]) != null) { iF = i; break; }
        for (i = 0; i < muestra.length; i++) if (i !== iF && leerHora(muestra[i]) != null) { iH = i; break; }
      }
      var usadas = [iFH, iF, iH];
      if (inicio === 1) iP = cab.findIndex(function (h, j) { return usadas.indexOf(j) < 0 && /KW|POTENCIA|DEMANDA|CONSUMO/.test(h); });
      if (iP < 0) for (i = muestra.length - 1; i >= 0; i--) if (usadas.indexOf(i) < 0 && leerNumero(muestra[i]) != null) { iP = i; break; }
      if ((iFH < 0 && (iF < 0 || iH < 0)) || iP < 0) throw errorArchivo('archivo_err_cols');
      for (var j = inicio; j < lineas.length; j++) {
        var cc = partir(lineas[j], sep);
        var ts = iFH >= 0 ? leerFechaHora(cc[iFH]) : (function () { var f = leerFecha(cc[iF]), h = leerHora(cc[iH]); return f == null || h == null ? null : f + h * 60000; })();
        var kw = leerNumero(cc[iP]);
        if (ts != null && kw != null) regs.push({ t: ts, kw: kw });
      }
    }
    return armarSerie(regs);
  }
  /**
   * Lleva las mediciones al calendario 2027: cada día de 2027 toma el día medido del mismo mes
   * con el mismo día de la semana más cercano; los días sin medición se completan con el
   * promedio de los días del mismo tipo (hábil o fin de semana) de ese mes.
   */
  function armarSerie(regs) {
    if (regs.length < 24) throw errorArchivo('archivo_err_vacio');
    regs.sort(function (a, b) { return a.t - b.t; });
    var difs = [];
    for (var i = 1; i < regs.length && difs.length < 5000; i++) { var df = (regs[i].t - regs[i - 1].t) / 60000; if (df > 0) difs.push(df); }
    difs.sort(function (a, b) { return a - b; });
    var med = difs.length ? difs[Math.floor(difs.length / 2)] : 60;
    var dt = med <= 20 ? 0.25 : 1, pasosDia = Math.round(24 / dt), msPaso = dt * 3600000;
    var porDia = new Map(), anios = {};
    regs.forEach(function (r) {
      var dia = Math.floor(r.t / 864e5), k = Math.floor((r.t - dia * 864e5) / msPaso);
      var a = porDia.get(dia);
      if (!a) { a = { s: new Float64Array(pasosDia), n: new Uint16Array(pasosDia), llenos: 0 }; porDia.set(dia, a); }
      if (!a.n[k]) a.llenos++;
      a.s[k] += r.kw; a.n[k]++;
    });
    // promedios por mes y tipo de día, y año de origen de cada mes (el que tenga más días)
    var prom = {}, cuentaMes = {};
    porDia.forEach(function (a, dia) {
      var f = new Date(dia * 864e5), m = f.getUTCMonth(), y = f.getUTCFullYear(), ds = f.getUTCDay(), tipo = (ds === 0 || ds === 6) ? 1 : 0;
      anios[y] = true;
      var key = m * 2 + tipo, p = prom[key] || (prom[key] = { s: new Float64Array(pasosDia), n: new Uint16Array(pasosDia) });
      var g = prom['g' + tipo] || (prom['g' + tipo] = { s: new Float64Array(pasosDia), n: new Uint16Array(pasosDia) });
      for (var k = 0; k < pasosDia; k++) if (a.n[k]) { var v = a.s[k] / a.n[k]; p.s[k] += v; p.n[k]++; g.s[k] += v; g.n[k]++; }
      var cm = cuentaMes[m] || (cuentaMes[m] = {}); cm[y] = (cm[y] || 0) + 1;
    });
    var anioMes = [];
    for (var mm = 0; mm < 12; mm++) {
      var cm2 = cuentaMes[mm], best = null;
      if (cm2) Object.keys(cm2).forEach(function (y) { if (best == null || cm2[y] > cm2[best]) best = y; });
      anioMes.push(best == null ? null : +best);
    }
    var cal = calendario(dt), serie = new Float64Array(cal.n), rellenos = 0;
    for (var d = 0; d < cal.dias; d++) {
      var f27 = new Date(Date.UTC(ANIO, 0, 1 + d)), m = f27.getUTCMonth(), dm = f27.getUTCDate(), ds = f27.getUTCDay();
      var tipo = (ds === 0 || ds === 6) ? 1 : 0, elegido = null;
      if (anioMes[m] != null) {
        for (var off = 0; off <= 21 && !elegido; off++) {
          for (var sg = 0; sg < 2 && !elegido; sg++) {
            var o = sg ? -off : off;
            if (sg && !off) continue;
            var fc = new Date(Date.UTC(anioMes[m], m, dm + o));
            if (fc.getUTCMonth() !== m || fc.getUTCDay() !== ds) continue;
            var a = porDia.get(Math.floor(fc.getTime() / 864e5));
            if (a && a.llenos >= pasosDia / 2) elegido = a;
          }
        }
      }
      var pr = prom[m * 2 + tipo] || prom['g' + tipo] || prom['g' + (1 - tipo)];
      for (var k = 0; k < pasosDia; k++) {
        var v;
        if (elegido && elegido.n[k]) v = elegido.s[k] / elegido.n[k];
        else v = pr && pr.n[k] ? pr.s[k] / pr.n[k] : 0;
        serie[d * pasosDia + k] = Math.max(0, v);
      }
      if (!elegido) rellenos++;
    }
    var tot = 0, max = 0;
    for (i = 0; i < serie.length; i++) { tot += serie[i] * dt; if (serie[i] > max) max = serie[i]; }
    var ys = Object.keys(anios).map(Number).sort();
    return { dt: dt, serie: serie, n: regs.length, anios: ys.length > 1 ? ys[0] + '-' + ys[ys.length - 1] : String(ys[0]), rellenos: rellenos, kwhAnual: tot, kwMax: max };
  }
  function descargar(contenido, nombre, tipo) {
    var blob = new Blob([contenido], { type: tipo }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }
  /** Plantilla CSV con un año horario del perfil elegido: el usuario reemplaza la potencia por la suya */
  function descargarPlantilla() {
    var cal = calendario(1), modoPrev = E.modo;
    E.modo = 'perfil';
    var cs = serieCarga();
    E.modo = modoPrev;
    var out = ['fecha_hora;potencia_kw'];
    for (var i = 0; i < cal.n; i++) {
      var f = new Date(Date.UTC(ANIO, 0, 1 + cal.dia[i])), h = cal.hora[i];
      out.push(f.toISOString().slice(0, 10) + ' ' + (h < 10 ? '0' : '') + h + ':00;' + cs.carga[i].toFixed(2).replace('.', ','));
    }
    descargar('﻿' + out.join('\r\n'), 'plantilla-consumo-' + ANIO + '.csv', 'text/csv;charset=utf-8');
  }

  // =================================================================
  // Paso 3: tarifa
  // =================================================================
  function renderTarifa() {
    var sec = document.getElementById('paso-2');
    var item = function (op) {
      return '<label class="tarifa-item"><input type="radio" name="opcion" value="' + op + '"' + (op === E.opcion ? ' checked' : '') + '><b>' + op + '</b><small>' + t('t_' + op) + '</small></label>';
    };
    var chips = tx().meses_cortos.map(function (n, m) {
      return '<label><input type="checkbox" name="punta-mes" value="' + (m + 1) + '"' + (E.punta.meses.indexOf(m + 1) >= 0 ? ' checked' : '') + '><span>' + n + '</span></label>';
    }).join('');
    var horas = function (id, desde, hasta, actual) {
      var o = ''; for (var h = desde; h <= hasta; h++) o += opt(h, h + ':00', h === actual);
      return '<select id="' + id + '">' + o + '</select>';
    };
    var fet = D.tarifas.fet.map(function (f, i, arr) {
      var etq = i === arr.length - 1 ? t('fet_tramo_ult', { x: num(arr[i - 1][0]) }) : t('fet_tramo', { x: num(f[0]) });
      return '<tr><th scope="row">' + etq + '</th><td class="unidad">' + num(f[1] * (E.iva ? 1.19 : 1), 3) + ' $/kWh</td></tr>';
    }).join('');
    sec.innerHTML = '<div class="formulario"><h2 tabindex="-1">' + t('p3_titulo') + '</h2><p class="bajada">' + t('p3_bajada') + '</p>' +
      '<fieldset class="campo"><legend class="oculto-visual">' + t('p3_titulo') + '</legend>' +
      '<div class="grupo-tarifa">' + t('grupo_bt') + '</div><div class="tarifas-lista">' + BT.map(item).join('') + '</div>' +
      '<div class="grupo-tarifa">' + t('grupo_at') + '</div><div class="tarifas-lista">' + AT.map(item).join('') + '</div>' +
      '<span class="ayuda">' + t('ayuda_tarifa') + '</span></fieldset>' +
      '<div id="p3-alerta"></div>' +
      '<div class="campo" id="p3-precios"></div>' +
      '<div class="campo"><label class="check"><input type="checkbox" id="f-iva"' + (E.iva ? ' checked' : '') + '><span>' + t('iva_label') + '</span></label><span class="ayuda">' + t('iva_ayuda') + '</span></div>' +
      '<fieldset class="campo"><legend class="etiqueta">' + t('rem_label') + '</legend>' + segmento('rem', [['0', t('rem_pierde')], ['1', t('rem_paga')]], E.remanentes ? '1' : '0', t('rem_label')) +
      '<span class="ayuda">' + t('rem_ayuda') + '</span></fieldset>' +
      '<details class="avanzado"><summary>' + t('punta_titulo') + '</summary><div class="contenido">' +
      '<fieldset class="campo"><legend class="etiqueta">' + t('punta_meses') + '</legend><div class="chips">' + chips + '</div></fieldset>' +
      '<div class="fila"><div class="campo"><label for="f-p-desde">' + t('punta_desde') + '</label>' + horas('f-p-desde', 0, 23, E.punta.desde) + '</div>' +
      '<div class="campo"><label for="f-p-hasta">' + t('punta_hasta') + '</label>' + horas('f-p-hasta', 1, 24, E.punta.hasta) + '</div></div>' +
      '<div class="campo"><label class="check"><input type="checkbox" id="f-p-habiles"' + (E.punta.habiles ? ' checked' : '') + '><span>' + t('punta_habiles') + '</span></label>' +
      '<span class="ayuda">' + t('punta_ayuda') + '</span></div></div></details>' +
      '<details class="avanzado"><summary>' + t('fet_titulo') + '</summary><div class="contenido"><p class="ayuda">' + t('ayuda_fet') + '</p><table class="precios">' + fet + '</table></div></details>' +
      acciones(1, botonContinuar(3)) + '</div><div class="vista" id="vista-2"></div>';
    enlazarNavegacion(sec);
    sec.addEventListener('change', cambioTarifa);
    sec.addEventListener('input', entradaTarifa);
    escuchar(sec, 'restaurar', 'click', function (ev) {
      if (ev.target.id === 'f-restaurar') { restaurarPrecios(); invalidar(); renderPrecios(); renderVistaTarifa(); document.getElementById('f-restaurar') ? document.getElementById('f-restaurar').focus() : null; }
    });
    renderPrecios();
    renderVistaTarifa();
  }
  function renderPrecios() {
    var cont = document.getElementById('p3-precios');
    if (!cont) return;
    var s = E.dist != null ? D.tarifas.sets[E.dist] : null, od = opcionesDist(comunaActual());
    var claves = clavesOpcion(E.opcion), hayEst = false, hayUsr = false;
    var filas = claves.map(function (k) {
      var clave = k[0], v = E.precios[clave] * factorIVA(clave), sello = E.sellos[clave] || 'p';
      if (sello === 'e') hayEst = true;
      if (sello === 'u') hayUsr = true;
      var a = ayudaFila('ay_' + k[1], t(k[1]), 3);
      return '<tr><th scope="row"><label for="f-p-' + clave + '">' + t(k[1]) + '</label>' + a.btn + '</th>' +
        '<td class="valor"><div class="con-unidad">' + entradaNum('f-p-' + clave, isFinite(v) ? v : null, 3) + '<span class="unidad">' + t(k[2]) + '</span></div></td>' +
        '<td class="col-sello"><span class="sello ' + sello + '" id="s-' + clave + '">' + t('sello_' + sello) + '</span></td></tr>' + a.fila;
    }).join('');
    var nota = s ? t('precios_nota', { dist: nombreDist(s.dist) + (od.ref ? ' (' + od.ref.n + ')' : ''), fecha: fechaLarga(D.tarifas.vig) }) : t('precios_nota_sin');
    cont.innerHTML = '<h3>' + t(E.iva ? 'precios_titulo_iva' : 'precios_titulo') + '</h3><p class="ayuda">' + esc(nota) + '</p>' +
      '<table class="precios">' + filas + '</table>' +
      (hayEst ? '<p class="ayuda">' + t('sellos_explica') + '</p>' : '') +
      (hayUsr && s ? '<p><button type="button" class="boton chico" id="f-restaurar">' + t('restaurar') + '</button></p>' : '');
  }
  function fechaLarga(iso) {
    var p = iso.split('-');
    try { return new Intl.DateTimeFormat(tx().locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]))); }
    catch (e) { return iso; }
  }
  function cambioTarifa(ev) {
    var el = ev.target;
    if (el.name === 'opcion') { E.opcion = el.value; invalidar(); renderPrecios(); renderVistaTarifa(); return; }
    if (el.id === 'f-iva') { E.iva = el.checked; invalidar(); renderPrecios(); renderVistaTarifa(); return; }
    if (el.name === 'rem') { E.remanentes = el.value === '1'; invalidar(); renderVistaTarifa(); return; }
    if (el.name === 'punta-mes') {
      E.punta.meses = Array.prototype.map.call(document.querySelectorAll('input[name="punta-mes"]:checked'), function (x) { return +x.value; });
      invalidar(); demorar('tarifa', renderVistaTarifa); return;
    }
    if (el.id === 'f-p-desde' || el.id === 'f-p-hasta') {
      var de = +document.getElementById('f-p-desde').value, ha = +document.getElementById('f-p-hasta').value;
      if (ha <= de) { ha = Math.min(24, de + 1); document.getElementById('f-p-hasta').value = ha; }
      E.punta.desde = de; E.punta.hasta = ha; invalidar(); renderVistaTarifa(); return;
    }
    if (el.id === 'f-p-habiles') { E.punta.habiles = el.checked; invalidar(); renderVistaTarifa(); }
  }
  function entradaTarifa(ev) {
    var el = ev.target;
    if (el.id && el.id.indexOf('f-p-') === 0 && el.getAttribute('inputmode') === 'decimal') {
      var clave = el.id.slice(4), v = leerEntrada(el.value);
      E.precios[clave] = v / factorIVA(clave);
      E.sellos[clave] = 'u';
      var s = document.getElementById('s-' + clave);
      if (s) { s.className = 'sello u'; s.textContent = t('sello_u'); }
      if (!document.getElementById('f-restaurar') && E.dist != null) {
        var cont = document.getElementById('p3-precios'), p = document.createElement('p');
        p.innerHTML = '<button type="button" class="boton chico" id="f-restaurar">' + t('restaurar') + '</button>';
        cont.appendChild(p);
      }
      invalidar(); demorar('tarifa', renderVistaTarifa);
    }
  }
  function renderVistaTarifa() {
    var v = document.getElementById('vista-2');
    if (!v) return;
    var b = boletaSinSistema();
    if (!b) { v.innerHTML = '<h3>' + t('v3_titulo') + '</h3>' + aviso('info', t('vista_sin_datos')); return; }
    var tipo = E.opcion.slice(2), horaria = tipo.charAt(0) === '4';
    var alerta = document.getElementById('p3-alerta');
    if (alerta) alerta.innerHTML = E.opcion === 'BT1' && b.maxAnual > 10 ? aviso('alerta', esc(t('bt1_alerta', { kw: fKw(b.maxAnual) }))) : '';
    var meses = b.filas.map(function (f) { return f.total; });
    var esc_ = escalaPesos(Math.max.apply(null, meses));
    var partes = [[t('s_energia'), b.energia], [t('s_potencia'), b.potencia], [t('s_otros'), b.fijo + b.fet]];
    var totP = suma(partes.map(function (p) { return p[1]; })) || 1;
    v.innerHTML = '<h3>' + t('v3_titulo') + '</h3><p class="nota">' + t('v3_nota') + '</p>' +
      datos([dato(pesosCorto(b.total), t('dato_boleta'), 'ay_boleta'), dato(pesosCorto(b.total / 12), t('dato_boleta_mes')),
      horaria ? dato(num(b.maxPunta, dec1(b.maxPunta)), t('dato_dem_punta'), 'ay_dem_punta') : '', dato(num(b.maxAnual, dec1(b.maxAnual)), t('dato_dem'), 'ay_dem')]) +
      '<h4>' + t('g_boleta0') + '</h4>' + lienzo('g-boleta0', 'bajo', t('g_boleta0')) +
      '<h4>' + t('composicion') + '</h4><div class="barras-lista">' + partes.map(function (p) {
        return '<span>' + p[0] + '</span><span class="pista"><i style="width:' + (100 * p[1] / totP).toFixed(1) + '%"></i></span><b>' + pct(p[1] / totP) + '</b>';
      }).join('') + '</div>' +
      tablaDatos([t('mes_label'), t('s_energia'), t('s_potencia'), t('s_otros'), 'Total'], b.filas.map(function (f, m) {
        var fi = E.iva ? 1.19 : 1;
        return [tx().meses_cortos[m], pesos(f.energia * fi), pesos(f.potencia * fi), pesos((f.fijo + f.fet) * fi), pesos(f.total)];
      }));
    grafico('g-boleta0', {
      type: 'bar',
      data: { labels: tx().meses_cortos, datasets: [barra(C.red, { label: t('s_antes'), data: meses.map(function (x) { return x / esc_.div; }) })] },
      options: { scales: { x: ejeX(), y: ejeY(esc_.titulo, function (x) { return num(x, esc_.dec); }) },
        plugins: { tooltip: tooltipValor(function (y) { return pesos(y * esc_.div); }) } }
    });
  }

  // =================================================================
  // Paso 4: sistema
  // =================================================================
  var ECO = [ // [clave, etiqueta, unidad, escala de la vista, decimales, ayuda, componente]
    ['tasa', 'tasa_label', '%', 100, 2, 'tasa_ayuda'], ['anios', 'anios_label', 'anios_u', 1, 0, 'anios_ayuda'], ['escal', 'escal_label', '%', 100, 2, 'escal_ayuda'],
    ['degr', 'degr_label', '%', 100, 2, 'degr_ayuda', 'fv'], ['m2kwp', 'm2kwp_label', 'm²/kWp', 1, 1, 'm2kwp_ayuda', 'fv'], ['perdidas', 'perdidas_label', '%', 100, 1, 'perdidas_ayuda', 'fv'],
    ['omFV', 'om_fv_label', '%', 100, 2, 'om_ayuda', 'fv'], ['omBat', 'om_bat_label', '%', 100, 2, 'om_ayuda', 'bat'],
    ['invAnio', 'inv_anio_label', 'anio', 1, 0, 'inv_anio_ayuda', 'fv'], ['invFrac', 'inv_frac_label', '%', 100, 1, 'inv_frac_ayuda', 'fv'],
    ['vidaBat', 'vida_label', 'anios_u', 1, 0, 'vida_ayuda', 'bat'], ['ciclos', 'ciclos_label', '', 1, 0, 'ciclos_ayuda', 'bat'],
    ['repos', 'repos_label', '%', 100, 1, 'repos_ayuda', 'bat'], ['eta', 'eta_label', '%', 100, 1, 'eta_ayuda', 'bat'],
    ['usd', 'usd_label', '$/USD', 1, 2, 'usd_ayuda'], ['emision', 'emision_label', 'tCO₂e/MWh', 1, 4, 'emision_ayuda']
  ];
  function renderSistema() {
    var sec = document.getElementById('paso-3'), lim = limites();
    var compFV = E.componentes !== 'bat', compBat = E.componentes !== 'fv';
    var tablaCostos = function (clase, puntos, unidad, titulo) {
      return '<table class="tabla-costos"><caption>' + titulo + '</caption><thead><tr><th scope="col">' + t('col_tamano') + '</th><th scope="col">' + t('col_precio') + '</th></tr></thead><tbody>' +
        puntos.map(function (p, i) {
          return '<tr><th scope="row"><label for="f-c' + clase + '-' + i + '">' + num(p[0]) + ' ' + unidad + '</label></th><td><div class="con-unidad">' + entradaNum('f-c' + clase + '-' + i, Math.round(p[1]), 0) + '<span class="unidad">$/' + unidad + '</span></div></td></tr>';
        }).join('') + '</tbody></table>';
    };
    var eco = ECO.filter(function (e) { return !e[6] || (e[6] === 'fv' ? compFV : compBat); }).map(function (e) {
      var v = E.eco[e[0]] * e[3], unidad = e[2] === 'anios_u' ? t('anios_u') : e[2] === 'anio' ? t('anio') : e[2];
      return campoNumero('f-e-' + e[0], t(e[1]), v, esc(unidad), e[5] ? t(e[5]) : '', e[4]);
    }).join('');
    sec.innerHTML = '<div class="formulario"><h2 tabindex="-1">' + t('p4_titulo') + '</h2><p class="bajada">' + t('p4_bajada') + '</p>' +
      '<fieldset class="campo"><legend class="etiqueta">' + t('comp_label') + '</legend>' +
      segmento('comp', [['ambos', t('comp_ambos')], ['fv', t('comp_fv')], ['bat', t('comp_bat')]], E.componentes, t('comp_label')) +
      '<span class="ayuda">' + t('ayuda_comp') + '</span></fieldset>' +
      (compFV ? '<div class="fila">' +
        campoNumero('f-area', t('area_label'), E.area, 'm²', esc(enModoAvanzado() && E.areaDibujo != null ? t('area_ayuda_dibujo', { a: num(E.areaDibujo), x: num(E.eco.m2kwp, 1) }) : t('area_ayuda', { x: num(E.eco.m2kwp, 1) })), 0) +
        campoNumero('f-empalme', t('empalme_label'), E.empalme > 0 ? E.empalme : empalmeSugerido(lim.kwMax), 'kW', t('empalme_ayuda'), 1) + '</div>' +
        '<div class="fila">' + campoNumero('f-incl', t('incl_label'), inclUsada(), '°', esc(t('incl_ayuda', { x: inclOptima(comunaActual()) })), 0) +
        '<div class="campo"><label for="f-orient">' + t('orient_label') + '</label><select id="f-orient">' +
        ['N', 'NE', 'NO', 'E', 'O'].map(function (o) { return opt(o, t('o_' + o), o === E.orient); }).join('') + '</select>' +
        '<span class="ayuda">' + t('ayuda_orient') + '</span></div></div>' : '') +
      (compBat ? '<fieldset class="campo"><legend class="etiqueta">' + t('dur_label') + '</legend>' +
        segmento('dur', [1, 2, 4].map(function (h) { return [h, t('horas', { x: h })]; }), E.dur, t('dur_label')) + '<span class="ayuda">' + t('dur_ayuda') + '</span></fieldset>' : '') +
      '<div class="campo"><h3>' + t('costos_titulo') + '</h3><p class="ayuda">' + t('ayuda_costos') + '</p><div class="fila">' +
      (compFV ? '<div>' + tablaCostos('fv', E.costosFV, 'kWp', t('costo_fv_label')) + '</div>' : '') +
      (compBat ? '<div>' + tablaCostos('bat', E.costosBat, 'kWh', t('costo_bat_label')) + '</div>' : '') + '</div>' +
      '<p class="ayuda">' + t('costos_interp') + ' ' + esc(t('costos_fuente', { x: pesos(E.eco.usd) })) + '</p></div>' +
      '<details class="avanzado"><summary>' + t('eco_titulo') + '</summary><div class="contenido"><div class="fila">' + eco + '</div>' +
      '</div></details>' +
      acciones(2, '<button type="button" class="boton primario" data-ir="4">' + t('calcular') + '</button>') + '</div><div class="vista" id="vista-3"></div>';
    enlazarNavegacion(sec);
    sec.addEventListener('change', cambioSistema);
    sec.addEventListener('input', entradaSistema);
    renderVistaSistema();
  }
  function cambioSistema(ev) {
    var el = ev.target;
    if (el.name === 'comp') { E.componentes = el.value; invalidar(); renderSistema(); focoRadio('comp'); return; }
    if (el.id === 'f-orient') { E.orient = el.value; invalidar(); renderVistaSistema(); return; }
    if (el.name === 'dur') { E.dur = +el.value; invalidar(); renderVistaSistema(); return; }
  }
  function entradaSistema(ev) {
    var el = ev.target, v = leerEntrada(el.value), id = el.id || '';
    if (id === 'f-area') E.area = v;
    else if (id === 'f-empalme') E.empalme = v;
    else if (id === 'f-incl') E.incl = el.value.trim() === '' ? null : Math.min(90, v);
    else if (/^f-cfv-\d+$/.test(id)) E.costosFV[+id.slice(6)][1] = v;
    else if (/^f-cbat-\d+$/.test(id)) E.costosBat[+id.slice(7)][1] = v;
    else if (id.indexOf('f-e-') === 0) {
      var clave = id.slice(4), def = ECO.filter(function (e) { return e[0] === clave; })[0];
      if (!def || !(v >= 0)) return;
      if (clave === 'usd' && E.eco.usd > 0 && v > 0) {
        // los costos de equipos importados siguen al dólar
        var f = v / E.eco.usd;
        E.costosFV.forEach(function (p) { p[1] = redondear(p[1] * f, 1000); });
        E.costosBat.forEach(function (p) { p[1] = redondear(p[1] * f, 1000); });
        E.eco.usd = v;
        invalidar();
        demorar('usd', function () { renderSistema(); var c = document.getElementById('f-e-usd'); if (c) { c.closest('details').open = true; c.focus(); } }, 600);
        return;
      }
      E.eco[clave] = v / def[3];
      if (clave === 'm2kwp' || clave === 'perdidas') { cache.incl = {}; }
    } else return;
    invalidar(); demorar('sistema', renderVistaSistema);
  }
  function renderVistaSistema() {
    var v = document.getElementById('vista-3');
    if (!v) return;
    var lim = limites(), html = '<h3>' + t('v4_titulo') + '</h3>';
    if (E.componentes !== 'bat') {
      var filas = [['lim_area', lim.porArea], ['lim_empalme', lim.porEmpalme], ['lim_ley', lim.porLey]];
      var max = Math.max.apply(null, filas.map(function (f) { return f[1]; })) || 1;
      var manda = filas.reduce(function (a, b) { return b[1] < a[1] ? b : a; });
      html += '<p class="nota">' + t('v4_nota') + '</p><div class="limites">' + filas.map(function (f) {
        var cls = f === manda ? ' class="manda"' : '';
        return '<span' + cls + '>' + t(f[0]) + '</span><span class="pista' + (f === manda ? ' manda' : '') + '"><i style="width:' + Math.max(1, 100 * f[1] / max).toFixed(1) + '%"></i></span><b' + cls + '>' + fKwp(f[1]) + '</b>';
      }).join('') + '</div>';
    }
    html += datos([E.componentes !== 'bat' ? dato(num(lim.kwpMax, dec1(lim.kwpMax)), t('dato_kwpmax'), 'ay_kwpmax') : '',
      E.componentes !== 'fv' ? dato(num(lim.kwhMax), t('dato_kwhmax'), 'ay_kwhmax') : '']);
    if (E.componentes !== 'bat') html += '<p class="nota">' + esc(t('panel_w', { w: PANEL_W, a: num(PANEL_M2, 1) })) + '</p>';
    v.innerHTML = html;
  }

  // =================================================================
  // Cálculo (por partes, para que la página siga respondiendo)
  // =================================================================
  function espera(visible, avance) {
    var e = document.getElementById('espera');
    e.classList.toggle('visible', visible);
    document.getElementById('espera-texto').textContent = t('calculando');
    document.getElementById('espera-pct').textContent = visible && avance != null ? pct(avance) : '';
  }
  function calcular() {
    var caso, lim;
    try {
      lim = limites();
      caso = construirCaso();
    } catch (e) { errorCalculo(e); return; }
    espera(true, 0);
    var opt = M.crearOptimizador(caso, { kwpMax: lim.kwpMax, kwhMax: lim.kwhMax, componentes: E.componentes, pasosFV: 16, pasosBat: 8 });
    function tramo() {
      try {
        var t0 = performance.now(), fin = false;
        while (!fin && performance.now() - t0 < 45) fin = opt.avanzar(1);
        espera(true, opt.progreso());
        if (!fin) { setTimeout(tramo, 0); return; }
        E.res = armarResultado(caso, opt.resultado(), lim);
        espera(false);
        E.paso = 4; E.visitado = 4;
        renderRecorrido(); renderPaso(true); window.scrollTo(0, 0);
      } catch (e) { errorCalculo(e); }
    }
    setTimeout(tramo, 40);
  }
  function errorCalculo(e) {
    espera(false);
    var f = document.querySelector('#paso-' + E.paso + ' .acciones');
    if (f) f.insertAdjacentHTML('beforebegin', aviso('alerta', esc(String(e && e.message || e))));
    if (window.console) console.error(e);
  }
  function armarResultado(caso, r, lim) {
    var det = function (kwp, kwh) { return M.evaluarDiseno(caso, kwp, kwh, true); };
    var alt = { sin: det(0, 0) };
    if (r.mejorFV && r.mejorFV.kwp > 0) alt.fv = det(r.mejorFV.kwp, 0);
    if (r.mejorBat && r.mejorBat.kwh > 0) alt.bat = det(0, r.mejorBat.kwh);
    if (r.mejor.kwp > 0 && r.mejor.kwh > 0) alt.ambos = det(r.mejor.kwp, r.mejor.kwh);
    var optimo = r.mejor.kwp > 0 && r.mejor.kwh > 0 ? alt.ambos : r.mejor.kwp > 0 ? alt.fv : r.mejor.kwh > 0 ? alt.bat : alt.sin;
    return { caso: caso, r: r, lim: lim, alt: alt, optimo: optimo, actual: optimo, componentes: E.componentes };
  }

  // =================================================================
  // Paso 5: resultado
  // =================================================================
  function mismoDiseno(a, b) { return a && b && Math.abs(a.kwp - b.kwp) < 1e-6 && Math.abs(a.kwh - b.kwh) < 1e-6; }
  function inversion(d) { return d.capexFV + d.capexBat; }
  function emisiones(d) { return (d.consumoAnual - d.importAnual + d.exportAnual) / 1000 * E.eco.emision; }
  function fCO2(x) { var r = Math.round(x * 10) / 10; return (r < 0 ? '\u2212' : '') + num(Math.abs(r), 1) + ' ' + t('tco2'); }
  function renderResultado() {
    var R = E.res, sec = document.getElementById('paso-4');
    if (!R) { sec.innerHTML = ''; return; }
    var c = comunaActual(), s = E.dist != null ? D.tarifas.sets[E.dist] : null;
    var panelGraf = function (id, titulo, nota, cuerpo) {
      return '<section class="panel panel-graf" id="pg-' + id + '" role="tabpanel" aria-labelledby="pes-' + id + '"' + (id === grafRes ? '' : ' hidden') + '><h3>' + titulo + '</h3>' +
        (nota ? '<p class="nota">' + nota + '</p>' : '') + cuerpo + '</section>';
    };
    var plegable = function (id, titulo, nota, cuerpo) {
      return '<details class="panel plegable" id="' + id + '"><summary><h3>' + titulo + '</h3>' + (nota ? '<span class="nota">' + nota + '</span>' : '') + '</summary>' +
        '<div class="contenido">' + cuerpo + '</div></details>';
    };
    var pestanas = '<div class="pestanas no-imprimir" role="tablist" aria-label="' + esc(t('graficos_titulo')) + '">' + GRAFS.map(function (g) {
      var sel = g === grafRes, txt = esc(t('pes_' + g));
      return '<button type="button" role="tab" id="pes-' + g + '" data-graf="' + g + '" data-txt="' + txt + '" aria-controls="pg-' + g + '" aria-selected="' + sel + '" tabindex="' + (sel ? 0 : -1) + '">' + txt + '</button>';
    }).join('') + '</div>';
    document.getElementById('reporte-cabecera').innerHTML = '<h1>' + t('reporte_titulo') + '</h1><p>' +
      esc(t('reporte_fecha', { x: new Intl.DateTimeFormat(tx().locale, { dateStyle: 'long' }).format(new Date()) })) + '. ' +
      esc(c.n + ', ' + nombreRegion(c.r) + (enModoAvanzado() && E.ubicacion ? ' (' + textoCoord(E.ubicacion) + ')' : '') + (s ? ', ' + nombreDist(s.dist) : '') + ', ' + E.opcion) + '.</p>';
    sec.innerHTML = '<div class="veredicto"><h2 tabindex="-1" id="res-titulo"></h2><p class="sub" id="res-sub"></p><div class="cifras" id="res-cifras"></div>' +
      explorarHTML() + '</div>' +
      pestanas +
      '<div class="rejilla-res">' +
      panelGraf('fuentes', t('g_fuentes'), t('g_fuentes_nota'), '<div id="ley-fuentes"></div>' + lienzo('g-fuentes', '', t('g_fuentes')) + '<div id="tab-fuentes"></div>') +
      panelGraf('iny', t('g_iny'), '<span id="nota-iny"></span>', '<div id="cont-iny">' + lienzo('g-iny', '', t('g_iny')) + '</div><div id="tab-iny"></div>') +
      panelGraf('dia', t('g_dia'), t('g_dia_nota'), '<div class="cabecera-grafico"><div id="ley-dia"></div>' + selectMes('f-mes-dia', E.mesDia) + '</div>' + lienzo('g-dia', '', t('g_dia')) + '<div id="tab-dia"></div>') +
      panelGraf('boleta', t('g_boleta'), t('g_boleta_nota'), leyenda([[C.ahorro, t('s_despues')], [C.ink, t('s_antes'), 'linea']]) + lienzo('g-boleta', '', t('g_boleta')) + '<div id="tab-boleta"></div>') +
      panelGraf('flujo', t('g_flujo'), t('g_flujo_nota'), lienzo('g-flujo', '', t('g_flujo')) + '<div id="tab-flujo"></div>') +
      panelGraf('mapa', t('mapa_titulo'), '<span id="nota-mapa"></span>', '<div id="res-mapa"></div>') +
      '</div>' +
      plegable('det-comp', t('comp_titulo'), t('comp_nota'), '<div class="tabla-scroll" id="res-comparacion"></div><p class="nota-alt" id="res-alt-nota"></p>') +
      plegable('det-sup', t('sup_fuentes_titulo'), '', '<h4>' + t('supuestos_titulo') + '</h4><ul class="supuestos">' + supuestos().map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<h4>' + t('fuentes_titulo') + '</h4><ul class="fuentes">' + t('fuentes_html') +
        (s && s.url ? '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(t('pliego_link', { dist: nombreDist(s.dist) })) + '</a></li>' : '') + '</ul>') +
      '<p class="ayuda no-imprimir nota-guardar">' + esc(t('resultado_guardar_nota')) + '</p>' +
      '<div class="acciones no-imprimir"><button type="button" class="boton" data-ir="3">' + t('anterior') + '</button>' +
      '<button type="button" class="boton primario" id="btn-imprimir" title="' + esc(t('imprimir_ayuda')) + '">' + t('imprimir') + '</button></div>';
    enlazarNavegacion(sec);
    escuchar(sec, 'resultado', 'click', function (ev) {
      var id = ev.target.id;
      if (id === 'btn-imprimir') imprimir();
      else if (id === 'ex-volver') verDiseno(R.optimo.kwp, R.optimo.kwh, true);
      var pes = ev.target.closest('[data-graf]');
      if (pes) verGrafico(pes.getAttribute('data-graf'), false);
      var celda = ev.target.closest('[data-kwp]');
      if (celda) verDiseno(+celda.getAttribute('data-kwp'), +celda.getAttribute('data-kwh'), true);
    });
    escuchar(sec, 'resultado', 'input', function (ev) {
      if (ev.target.id === 'ex-fv' || ev.target.id === 'ex-bat') {
        var kp = +document.getElementById('ex-fv').value, kb = +document.getElementById('ex-bat').value;
        document.getElementById('ex-fv-out').textContent = fKwp(kp);
        document.getElementById('ex-bat-out').textContent = fKwh(kb);
        demorar('explorar', function () { verDiseno(kp, kb, false); }, 140);
      }
    });
    escuchar(sec, 'resultado', 'change', function (ev) {
      if (ev.target.id === 'f-mes-dia') { E.mesDia = +ev.target.value; pintarDia(); }
    });
    // pestañas con teclado: flechas, Inicio y Fin cambian de gráfico y llevan el foco
    escuchar(sec, 'resultado', 'keydown', function (ev) {
      var pes = ev.target.closest('[data-graf]');
      if (!pes) return;
      var i = GRAFS.indexOf(pes.getAttribute('data-graf')), n = GRAFS.length;
      var j = ev.key === 'ArrowRight' ? (i + 1) % n : ev.key === 'ArrowLeft' ? (i + n - 1) % n : ev.key === 'Home' ? 0 : ev.key === 'End' ? n - 1 : -1;
      if (j < 0) return;
      ev.preventDefault();
      verGrafico(GRAFS[j], true);
    });
    pintarResultado(false);
  }
  /** Muestra un gráfico del resultado y oculta los demás */
  function verGrafico(g, conFoco) {
    if (GRAFS.indexOf(g) < 0) return;
    grafRes = g;
    GRAFS.forEach(function (x) {
      var b = document.getElementById('pes-' + x), p = document.getElementById('pg-' + x);
      if (b) { b.setAttribute('aria-selected', x === g ? 'true' : 'false'); b.tabIndex = x === g ? 0 : -1; }
      if (p) p.hidden = x !== g;
    });
    pintarGrafico(g);
    var btn = document.getElementById('pes-' + g);
    if (btn) { if (conFoco) btn.focus(); if (btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
  function pintarGrafico(g) {
    ({ fuentes: pintarFuentes, iny: pintarInyeccion, dia: pintarDia, boleta: pintarBoleta, flujo: pintarFlujo, mapa: pintarMapa })[g]();
  }
  function explorarHTML() {
    var R = E.res, a = R.actual;
    var paso = function (max) { var s = max / 200; var p = Math.pow(10, Math.floor(Math.log10(s))); return [1, 2, 5, 10].map(function (k) { return k * p; }).filter(function (x) { return x >= s; })[0]; };
    var fv = R.lim.kwpMax > 0 ? '<div><label for="ex-fv">' + t('explorar_fv') + ' <output id="ex-fv-out">' + fKwp(a.kwp) + '</output></label>' +
      '<input type="range" id="ex-fv" min="0" max="' + R.lim.kwpMax + '" step="' + paso(R.lim.kwpMax) + '" value="' + a.kwp + '"></div>' : '<input type="hidden" id="ex-fv" value="0"><output id="ex-fv-out" hidden></output>';
    var bat = R.lim.kwhMax > 0 ? '<div><label for="ex-bat">' + t('explorar_bat') + ' <output id="ex-bat-out">' + fKwh(a.kwh) + '</output></label>' +
      '<input type="range" id="ex-bat" min="0" max="' + R.lim.kwhMax + '" step="' + paso(R.lim.kwhMax) + '" value="' + a.kwh + '"></div>' : '<input type="hidden" id="ex-bat" value="0"><output id="ex-bat-out" hidden></output>';
    return '<details class="explorar-panel" id="det-explorar"' + (mismoDiseno(a, R.optimo) ? '' : ' open') + '><summary>' + t('explorar_titulo') + '</summary><p class="ayuda">' + t('explorar_ayuda') + '</p><div class="explorar">' + fv + bat +
      '<button type="button" class="boton chico" id="ex-volver"' + (mismoDiseno(a, R.optimo) ? ' hidden' : '') + '>' + t('volver_optimo') + '</button></div></details>';
  }
  function verDiseno(kwp, kwh, moverControles) {
    var R = E.res;
    if (!R) return;
    var alts = ['sin', 'fv', 'bat', 'ambos'].map(function (k) { return R.alt[k]; }).filter(Boolean);
    var igual = alts.filter(function (d) { return Math.abs(d.kwp - kwp) < 1e-6 && Math.abs(d.kwh - kwh) < 1e-6; })[0];
    R.actual = igual || M.evaluarDiseno(R.caso, kwp, kwh, true);
    if (moverControles) {
      var f = document.getElementById('ex-fv'), b = document.getElementById('ex-bat');
      if (f) f.value = kwp;
      if (b) b.value = kwh;
      var fo = document.getElementById('ex-fv-out'), bo = document.getElementById('ex-bat-out');
      if (fo) fo.textContent = fKwp(kwp);
      if (bo) bo.textContent = fKwh(kwh);
    }
    var vo = document.getElementById('ex-volver');
    if (vo) vo.hidden = mismoDiseno(R.actual, R.optimo);
    // con un tamaño distinto del óptimo, los controles quedan a la vista para poder volver
    var de = document.getElementById('det-explorar');
    if (de && !mismoDiseno(R.actual, R.optimo)) de.open = true;
    pintarResultado(true);
  }
  function pintarResultado(rapido) {
    var anim = window.Chart ? window.Chart.defaults.animation.duration : 0;
    if (rapido && window.Chart) window.Chart.defaults.animation.duration = 0;
    pintarVeredicto(); pintarComparacion();
    (imprimiendo ? GRAFS : [grafRes]).forEach(pintarGrafico);
    if (window.Chart) window.Chart.defaults.animation.duration = anim;
  }
  function fraseBateria(a) {
    var R = E.res, u = R.caso.usos;
    var ref = a.kwp > 0 ? M.evaluarDiseno(R.caso, a.kwp, 0, true) : R.alt.sin;
    var b0 = ref.boleta, b1 = a.boleta;
    if (u.usarPunta && b0.maxPunta - b1.maxPunta > 0.5) return t('res_bat_punta', { kw: fKw(a.kw), d0: fKw(b0.maxPunta), d1: fKw(b1.maxPunta) });
    if (u.usarGeneral && b0.maxAnual - b1.maxAnual > 0.5) return t('res_bat_max', { kw: fKw(a.kw), d0: fKw(b0.maxAnual), d1: fKw(b1.maxAnual) });
    return t('res_bat_sol', { kw: fKw(a.kw) });
  }
  function pintarVeredicto() {
    var R = E.res, a = R.actual, o = R.optimo, b0 = R.alt.sin.boleta.total;
    var titulo;
    if (!mismoDiseno(a, o)) titulo = t('res_tuyo', { kwp: fKwp(a.kwp), kwh: fKwh(a.kwh) });
    else if (o.kwp <= 0 && o.kwh <= 0) titulo = t('res_no');
    else if (o.kwp > 0 && o.kwh > 0) titulo = t('res_ambos', { kwp: fKwp(o.kwp), kwh: fKwh(o.kwh) });
    else if (o.kwp > 0) titulo = t('res_fv', { kwp: fKwp(o.kwp) });
    else titulo = t('res_bat', { kwh: fKwh(o.kwh) });
    var partes = [];
    if (a.kwp <= 0 && a.kwh <= 0) partes.push(t('res_sub_no', { anios: E.eco.anios, tasa: pct(E.eco.tasa, 1) }));
    else {
      if (a.kwp > 0) partes.push(t('res_paneles', { n: num(Math.max(1, Math.round(a.kwp * 1000 / PANEL_W))), w: PANEL_W, m2: num(Math.round(a.kwp * E.eco.m2kwp)) + ' m²' }));
      if (a.kwh > 0) partes.push(fraseBateria(a));
      partes.push(t('res_boleta', { b0: pesosCorto(b0), b1: pesosCorto(a.boleta.total) }));
      var L = R.lim;
      if (mismoDiseno(a, o) && a.kwp > 0 && L.kwpMax > 0 && a.kwp >= L.kwpMax - 1e-6) {
        var manda = L.porArea <= L.porEmpalme && L.porArea <= L.porLey ? 'lim_txt_area' : L.porEmpalme <= L.porLey ? 'lim_txt_empalme' : 'lim_txt_ley';
        partes.push(t('res_limite', { x: t(manda) }));
      }
    }
    document.getElementById('res-titulo').textContent = titulo;
    document.getElementById('res-sub').textContent = partes.join(' ');
    var inv = inversion(a);
    var cifra = function (etq, clave, valor, sub, clase) {
      var y = ayuda(clave, etq, { tasa: pct(E.eco.tasa, 1) });
      return '<div class="cifra ' + (clase || '') + '"><span>' + etq + y.btn + '</span><b>' + valor + '</b><small>' + (sub || '&nbsp;') + '</small>' + y.pop + '</div>';
    };
    document.getElementById('res-cifras').innerHTML =
      cifra(t('k_inversion'), 'ay_inversion', pesosCorto(inv), t(E.iva ? 'k_con_iva' : 'k_sin_iva')) +
      cifra(t('k_ahorro'), 'ay_ahorro', pesosCorto(a.ahorro1), b0 > 0 ? esc(t('k_ahorro_sub', { x: pct(a.ahorro1 / b0) })) : '') +
      cifra(t('k_van'), 'ay_van', pesosCorto(a.van), esc(t('k_van_sub', { anios: E.eco.anios, tasa: pct(E.eco.tasa, 1) })), a.van > 0.5 ? 'positiva' : a.van < -0.5 ? 'negativa' : '') +
      cifra(t('k_tir'), 'ay_tir', a.tir == null ? t('no_aplica') : pct(a.tir, 1), '') +
      cifra(t('k_payback'), 'ay_payback', a.payback == null ? t(inv > 0 ? 'nunca' : 'no_aplica') : fAnios(a.payback),
        a.paybackDesc != null ? esc(t('k_payback_desc', { x: fAnios(a.paybackDesc) })) : '');
  }
  function columnasComparacion() {
    var R = E.res, cols = [['sin', t('col_sin'), R.alt.sin]];
    if (R.alt.fv) cols.push(['fv', t('col_fv'), R.alt.fv]);
    if (R.alt.bat) cols.push(['bat', t('col_bat'), R.alt.bat]);
    if (R.alt.ambos) cols.push(['ambos', t('col_ambos'), R.alt.ambos]);
    var esAlt = cols.some(function (c) { return mismoDiseno(c[2], R.actual); });
    if (!esAlt) cols.push(['tuyo', t('col_tuyo'), R.actual]);
    return cols;
  }
  function pintarComparacion() {
    var R = E.res, cols = columnasComparacion();
    var mejor = cols.reduce(function (m, c) { return c[2].van > m[2].van + 1e-6 ? c : m; }, cols[0]);
    var filas = [
      [t('f_paneles'), function (d) { return d.kwp > 0 ? fKwp(d.kwp) : '0'; }],
      [t('f_bateria'), function (d) { return d.kwh > 0 ? fKwh(d.kwh) + ', ' + fKw(d.kw) : '0'; }],
      [t('f_inversion'), function (d) { return pesosCorto(inversion(d)); }, 'ay_inversion'],
      [t('f_boleta'), function (d) { return pesosCorto(d.boleta.total); }],
      [t('f_ahorro'), function (d) { return pesosCorto(d.ahorro1); }, 'ay_ahorro'],
      [t('f_van'), function (d) { return pesosCorto(d.van); }, 'ay_van'],
      [t('f_tir'), function (d) { return d.tir == null ? t('no_aplica') : pct(d.tir, 1); }, 'ay_tir'],
      [t('f_payback'), function (d) { return d.payback == null ? t(inversion(d) > 0 ? 'nunca' : 'no_aplica') : fAnios(d.payback); }, 'ay_payback'],
      [t('f_auto'), function (d) { return d.fvAnual > 0 ? pct(d.autoconsumoPct) : t('no_aplica'); }, 'ay_auto'],
      [t('f_cobertura'), function (d) { return pct(Math.max(0, d.coberturaPct)); }, 'ay_cobertura'],
      [t('f_ciclos'), function (d) { return d.kwh > 0 ? num(d.ciclosAnio) : t('no_aplica'); }, 'ay_ciclos'],
      [t('f_co2'), function (d) { return fCO2(emisiones(d)); }, 'ay_co2']
    ];
    var html = '<table class="comparacion"><thead><tr><th scope="col"><span class="oculto-visual">' + t('comp_titulo') + '</span></th>' + cols.map(function (c) {
      var m = c === mejor;
      return '<th scope="col"' + (m ? ' class="mejor"' : '') + '>' + c[1] + (m ? '<span class="etiq-mejor">' + t('mejor') + '</span>' : '') + '</th>';
    }).join('') + '</tr></thead><tbody>' + filas.map(function (f) {
      var y = f[2] ? ayudaFila(f[2], f[0], cols.length + 1, { tasa: pct(E.eco.tasa, 1) }) : { btn: '', fila: '' };
      return '<tr><th scope="row">' + f[0] + y.btn + '</th>' + cols.map(function (c) { return '<td' + (c === mejor ? ' class="mejor"' : '') + '>' + f[1](c[2]) + '</td>'; }).join('') + '</tr>' + y.fila;
    }).join('') + '</tbody></table>';
    document.getElementById('res-comparacion').innerHTML = html;
    var notas = [];
    if (R.componentes === 'ambos' && !R.alt.fv) notas.push(t('alt_no_fv'));
    if (R.componentes === 'ambos' && !R.alt.bat) notas.push(t('alt_no_bat'));
    document.getElementById('res-alt-nota').textContent = notas.join(' ');
  }
  /** Energía consumida cada mes según su origen: sol directo, batería y red */
  function porFuente(d) {
    var R = E.res, cal = R.caso.cal, L = R.caso.carga, PV = d.pvKw, s = d.sim, dt = cal.dt;
    var sol = new Array(12).fill(0), bat = new Array(12).fill(0), red = new Array(12).fill(0), iny = new Array(12).fill(0);
    for (var i = 0; i < cal.n; i++) {
      var m = cal.mes[i], dir = Math.min(L[i], PV[i]);
      sol[m] += dir * dt; bat[m] += s.descarga[i] * dt; red[m] += Math.max(0, L[i] - dir - s.descarga[i]) * dt; iny[m] += s.exp[i] * dt;
    }
    return { sol: sol, bat: bat, red: red, iny: iny };
  }
  function pintarFuentes() {
    var a = E.res.actual, f = porFuente(a), sets = [], ley = [];
    if (a.kwp > 0) { sets.push(barra(C.sol, { label: t('s_sol'), data: f.sol, stack: 's' })); ley.push([C.sol, t('s_sol')]); }
    if (a.kwh > 0) { sets.push(barra(C.bat, { label: t('s_bateria'), data: f.bat, stack: 's' })); ley.push([C.bat, t('s_bateria')]); }
    sets.push(barra(C.red, { label: t('s_red'), data: f.red, stack: 's' })); ley.push([C.red, t('s_red')]);
    sets.forEach(function (s) { s.borderColor = '#fff'; s.borderWidth = { top: 2 }; s.borderSkipped = 'bottom'; s.borderRadius = 3; });
    document.getElementById('ley-fuentes').innerHTML = leyenda(ley);
    grafico('g-fuentes', {
      type: 'bar', data: { labels: tx().meses_cortos, datasets: sets },
      options: { interaction: { mode: 'index', intersect: false }, scales: { x: ejeX({ stacked: true }), y: ejeY('kWh', null, { stacked: true }) },
        plugins: { tooltip: tooltipValor(function (y) { return fKwh(y); }) } }
    });
    var tit = [t('mes_label')].concat(sets.map(function (s) { return s.label; }));
    document.getElementById('tab-fuentes').innerHTML = tablaDatos(tit, tx().meses_cortos.map(function (n, m) {
      return [n].concat(sets.map(function (s) { return num(s.data[m]); }));
    }));
  }
  function pintarInyeccion() {
    var a = E.res.actual, f = porFuente(a), tot = suma(f.iny);
    var iny = E.res.caso.opcion.charAt(0) === 'A' ? E.precios.iny_at : E.precios.iny_bt;
    document.getElementById('nota-iny').textContent = t('g_iny_nota', { x: num(iny, 1) + ' $/kWh' });
    var cont = document.getElementById('cont-iny');
    if (tot < 1) {
      if (graficos['g-iny']) { graficos['g-iny'].destroy(); delete graficos['g-iny']; }
      cont.innerHTML = aviso('info', t('sin_iny'));
      document.getElementById('tab-iny').innerHTML = '';
      return;
    }
    if (!document.getElementById('g-iny')) cont.innerHTML = lienzo('g-iny', '', t('g_iny'));
    grafico('g-iny', {
      type: 'bar', data: { labels: tx().meses_cortos, datasets: [barra(C.iny, { label: t('s_inyeccion'), data: f.iny })] },
      options: { scales: { x: ejeX(), y: ejeY('kWh') }, plugins: { tooltip: tooltipValor(function (y) { return fKwh(y); }) } }
    });
    document.getElementById('tab-iny').innerHTML = tablaDatos([t('mes_label'), t('s_inyeccion') + ' (kWh)'], f.iny.map(function (x, m) { return [tx().meses_cortos[m], num(x)]; }));
  }
  function pintarDia() {
    var R = E.res, a = R.actual, cal = R.caso.cal, L = R.caso.carga, s = a.sim, m = E.mesDia;
    var acc = { c: new Array(24).fill(0), pv: new Array(24).fill(0), b: new Array(24).fill(0), r: new Array(24).fill(0), n: new Array(24).fill(0) };
    for (var i = cal.inicioMes[m], f = i + cal.pasosMes[m]; i < f; i++) {
      if (!cal.habil[i]) continue;
      var h = Math.floor(cal.hora[i]);
      acc.c[h] += L[i]; acc.pv[h] += a.pvKw[i]; acc.b[h] += s.descarga[i] - s.carga[i]; acc.r[h] += s.imp[i] - s.exp[i]; acc.n[h]++;
    }
    var prom = function (v) { return v.map(function (x, h) { return { x: h + 0.5, y: acc.n[h] ? x / acc.n[h] : 0 }; }); };
    var sets = [linea(C.ink, { label: t('s_consumo'), data: prom(acc.c), borderWidth: 2.5 })], ley = [[C.ink, t('s_consumo'), 'linea']];
    if (a.kwp > 0) { sets.push(linea(C.sol, { label: t('s_sol'), data: prom(acc.pv) })); ley.push([C.sol, t('s_sol'), 'linea']); }
    if (a.kwh > 0) { sets.push(linea(C.bat, { label: t('s_bateria'), data: prom(acc.b) })); ley.push([C.bat, t('s_bateria'), 'linea']); }
    sets.push(linea(C.red, { label: t('s_red'), data: prom(acc.r) })); ley.push([C.red, t('s_red'), 'linea']);
    document.getElementById('ley-dia').innerHTML = leyenda(ley);
    var bandas = R.caso.punta.meses.indexOf(m + 1) >= 0 ? [[R.caso.punta.desde, R.caso.punta.hasta]] : [];
    grafico('g-dia', {
      type: 'line', data: { datasets: sets },
      options: {
        interaction: { mode: 'index', intersect: false },
        scales: { x: ejeX(Object.assign({ type: 'linear' }, ticksHoras(), { grid: { display: true, color: C.linea } })),
                  y: ejeY('kW', null, { beginAtZero: false, grid: { color: function (c) { return c.tick.value === 0 ? C.ink3 : C.linea; } } }) },
        plugins: { bandas: { rangos: bandas, texto: t('punta_banda') },
          tooltip: { callbacks: { title: function (it) { return Math.floor(it[0].parsed.x) + ':00'; }, label: function (c) { return ' ' + c.dataset.label + ': ' + fKw(c.parsed.y); } } } }
      }
    });
    document.getElementById('tab-dia').innerHTML = tablaDatos([t('hora')].concat(sets.map(function (x) { return x.label + ' (kW)'; })),
      acc.c.map(function (x, h) { return [h + ':00'].concat(sets.map(function (st) { return num(st.data[h].y, 1); })); }));
  }
  function pintarBoleta() {
    var R = E.res, a = R.actual, antes = R.alt.sin.boleta.filas.map(function (f) { return f.total; }), despues = a.boleta.filas.map(function (f) { return f.total; });
    var e = escalaPesos(Math.max.apply(null, antes.concat(despues)));
    grafico('g-boleta', {
      type: 'bar',
      data: { labels: tx().meses_cortos, datasets: [
        { type: 'line', label: t('s_antes'), data: antes.map(function (x) { return x / e.div; }), borderColor: C.ink, backgroundColor: C.ink, borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, tension: 0, order: 0 },
        barra(C.ahorro, { label: t('s_despues'), data: despues.map(function (x) { return x / e.div; }), order: 1 })] },
      options: { interaction: { mode: 'index', intersect: false }, scales: { x: ejeX(), y: ejeY(e.titulo, function (x) { return num(x, e.dec); }) },
        plugins: { tooltip: tooltipValor(function (y) { return pesos(y * e.div); }) } }
    });
    document.getElementById('tab-boleta').innerHTML = tablaDatos([t('mes_label'), t('s_antes'), t('s_despues')], antes.map(function (x, m) {
      return [tx().meses_cortos[m], pesos(x), pesos(despues[m])];
    }));
  }
  function pintarFlujo() {
    var a = E.res.actual, acc = 0, cum = a.flujos.map(function (f) { acc += f; return acc; });
    var e = escalaPesos(Math.max.apply(null, cum.map(Math.abs)));
    grafico('g-flujo', {
      type: 'bar',
      data: { labels: cum.map(function (x, y) { return y; }), datasets: [barra(C.ahorro, {
        label: t('s_flujo'), data: cum.map(function (x) { return x / e.div; }), maxBarThickness: 18,
        backgroundColor: cum.map(function (x) { return x < 0 ? C.rojo : C.ahorro; }) })] },
      options: { scales: { x: ejeX({ title: { display: true, text: t('anio') }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 14 } }),
        y: ejeY(e.titulo, function (x) { return num(x, e.dec); }, { beginAtZero: true, grid: { color: function (c) { return c.tick.value === 0 ? C.ink3 : C.linea; } } }) },
        plugins: { tooltip: { callbacks: { title: function (it) { return t('anio') + ' ' + it[0].label; }, label: function (c) { return ' ' + pesos(c.parsed.y * e.div); } } } } }
    });
    document.getElementById('tab-flujo').innerHTML = tablaDatos([t('anio'), t('s_flujo')], cum.map(function (x, y) { return [String(y), pesos(x)]; }));
  }
  function mezcla(a, b, f) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * f); }).join(',') + ')'; }
  function colorVAN(v, minNeg, maxPos) {
    var neutro = [232, 235, 237];
    if (v >= 0) return mezcla(neutro, [0, 117, 109], maxPos > 0 ? Math.pow(v / maxPos, 0.8) : 0);
    return mezcla(neutro, [200, 16, 46], minNeg < 0 ? Math.pow(v / minNeg, 0.8) : 0);
  }
  function pintarMapa() {
    var R = E.res, r = R.r, a = R.actual, cont = document.getElementById('res-mapa');
    var nF = r.valoresF.length, nB = r.valoresB.length, vans = [];
    r.malla.forEach(function (fila) { fila.forEach(function (x) { vans.push(x.van); }); });
    var minNeg = Math.min(0, Math.min.apply(null, vans)), maxPos = Math.max(0, Math.max.apply(null, vans));
    var nota = document.getElementById('nota-mapa');
    if (nF > 1 && nB > 1) {
      nota.textContent = t('mapa_nota');
      var iSel = 0, jSel = 0;
      r.valoresF.forEach(function (v, i) { if (Math.abs(v - a.kwp) < Math.abs(r.valoresF[iSel] - a.kwp)) iSel = i; });
      r.valoresB.forEach(function (v, j) { if (Math.abs(v - a.kwh) < Math.abs(r.valoresB[jSel] - a.kwh)) jSel = j; });
      var html = '<div class="mapa-ejes"><span class="eje-y-titulo">' + t('explorar_fv') + ' (kWp)</span><div class="mapa" style="grid-template-columns:auto repeat(' + nB + ',1fr)">';
      for (var i = nF - 1; i >= 0; i--) {
        html += '<span class="eje">' + num(r.valoresF[i], dec1(r.valoresF[i])) + '</span>';
        for (var j = 0; j < nB; j++) {
          var d = r.malla[i][j];
          html += '<button type="button" data-kwp="' + d.kwp + '" data-kwh="' + d.kwh + '" style="background:' + colorVAN(d.van, minNeg, maxPos) + '"' +
            (i === iSel && j === jSel ? ' class="marcado"' : '') + ' aria-label="' + esc(fKwp(d.kwp) + ', ' + fKwh(d.kwh) + ': ' + t('f_van') + ' ' + pesosCorto(d.van)) + '" title="' +
            esc(fKwp(d.kwp) + ', ' + fKwh(d.kwh) + ': ' + pesosCorto(d.van)) + '"></button>';
        }
      }
      html += '<span></span>' + r.valoresB.map(function (v, j) { return '<span class="eje-x">' + (j % 2 === 0 ? num(v) : '') + '</span>'; }).join('') + '</div>' +
        '<span class="eje-x-titulo">' + t('explorar_bat') + ' (kWh)</span></div>' +
        '<div class="escala"><span>' + t('mapa_neg') + ' ' + pesosCorto(minNeg) + '</span><span class="barra-color" style="background:linear-gradient(90deg,' +
        colorVAN(minNeg, minNeg, maxPos) + ',' + colorVAN(0, minNeg, maxPos) + ',' + colorVAN(maxPos, minNeg, maxPos) + ')"></span><span>' + t('mapa_pos') + ' ' + pesosCorto(maxPos) + '</span></div>';
      cont.innerHTML = html;
      return;
    }
    // una sola dimensión: línea del VAN según el tamaño
    nota.textContent = t('mapa_nota_1d');
    var esFV = nF > 1, xs = esFV ? r.valoresF : r.valoresB;
    var ys = esFV ? r.malla.map(function (f) { return f[0].van; }) : r.malla[0].map(function (d) { return d.van; });
    var e = escalaPesos(Math.max.apply(null, ys.map(Math.abs)));
    if (!document.getElementById('g-mapa')) cont.innerHTML = lienzo('g-mapa', '', t('mapa_titulo'));
    var sel = esFV ? a.kwp : a.kwh;
    if (!document.getElementById('ley-mapa')) cont.insertAdjacentHTML('afterbegin', '<div id="ley-mapa"></div>');
    document.getElementById('ley-mapa').innerHTML = leyenda([[C.ahorroOsc, t('f_van'), 'linea'], [C.sol, t('diseno_actual'), 'punto']]);
    grafico('g-mapa', {
      type: 'line',
      data: { datasets: [
        linea(C.ahorroOsc, { label: t('f_van'), data: xs.map(function (x, i) { return { x: x, y: ys[i] / e.div }; }), pointRadius: 4, pointHoverRadius: 6, tension: 0 }),
        { label: t('diseno_actual'), data: [{ x: sel, y: a.van / e.div }], showLine: false, pointRadius: 7, pointHoverRadius: 8, pointBackgroundColor: C.sol, pointBorderColor: '#fff', pointBorderWidth: 2, borderColor: C.sol, backgroundColor: C.sol }] },
      options: {
        onClick: function (ev, els) { var el = els.filter(function (x) { return x.datasetIndex === 0; })[0]; if (el) { var x = xs[el.index]; verDiseno(esFV ? x : 0, esFV ? 0 : x, true); } },
        scales: { x: ejeX({ type: 'linear', title: { display: true, text: esFV ? 'kWp' : 'kWh' } }),
          y: ejeY(e.titulo, function (x) { return num(x, e.dec); }, { beginAtZero: false, grid: { color: function (c) { return c.tick.value === 0 ? C.ink3 : C.linea; } } }) },
        plugins: { tooltip: { callbacks: { title: function (it) { return esFV ? fKwp(it[0].parsed.x) : fKwh(it[0].parsed.x); }, label: function (c) { return ' ' + (c.datasetIndex ? t('diseno_actual') + ', ' : '') + t('f_van') + ': ' + pesosCorto(c.parsed.y * e.div); } } } }
      }
    });
  }
  function supuestos() {
    var c = comunaActual(), s = E.dist != null ? D.tarifas.sets[E.dist] : null, cs = serieCarga(), rc = resumenCarga(cs), fi = E.iva ? 1.19 : 1;
    var rango = function (puntos) {
      var v = puntos.map(function (p) { return p[1] * fi; });
      return [pesos(Math.min.apply(null, v)), pesos(Math.max.apply(null, v))];
    };
    var rf = rango(E.costosFV), rb = rango(E.costosBat), fv = E.componentes !== 'bat', bat = E.componentes !== 'fv';
    return [
      t('sup_ubicacion', { comuna: c.n, region: nombreRegion(c.r), dist: s ? nombreDist(s.dist) : t('no_aplica') }) +
        (enModoAvanzado() && E.ubicacion ? ' ' + t('sup_sitio', { x: textoCoord(E.ubicacion) }) : ''),
      t('sup_consumo', { kwh: fKwh(rc.anual), kw: fKw(rc.max) }),
      t('sup_tarifa', { op: E.opcion, iva: t(E.iva ? 'sup_iva_si' : 'sup_iva_no') }),
      fv ? t('sup_paneles', { incl: inclUsada(), orient: t('o_' + E.orient).toLowerCase(), perd: pct(E.eco.perdidas) }) : null,
      fv ? t(enModoAvanzado() && E.areaDibujo != null && E.area === E.areaDibujo ? 'sup_area_mapa' : 'sup_area', { x: num(E.area), m: num(E.eco.m2kwp, 1) }) : null,
      bat ? t('sup_bateria', { dur: E.dur, eta: pct(E.eco.eta) }) : null,
      t('sup_eco', { anios: E.eco.anios, tasa: pct(E.eco.tasa, 1), esc: pct(E.eco.escal, 1), deg: pct(E.eco.degr, 1) }),
      fv ? t('sup_costos_fv', { min: rf[0], max: rf[1] }) : null,
      bat ? t('sup_costos_bat', { min: rb[0], max: rb[1] }) : null,
      t('sup_rem', { x: t(E.remanentes ? 'rem_paga' : 'rem_pierde').toLowerCase() }),
      t('sup_punta', { x: textoPunta() })
    ].filter(Boolean);
  }

  // =================================================================
  // Escenarios, impresión e idioma
  // =================================================================
  function limpiarNombre(s) { return String(s).replace(/[^\p{L}\p{N} ._-]/gu, '').trim().replace(/\s+/g, '-'); }
  function guardarEscenario() {
    var est = JSON.parse(JSON.stringify(E, function (k, v) { return k === 'res' || k === 'archivo' || k === 'archivoError' ? undefined : v; }));
    var datos = { app: 'optimizador-solar-usach', version: 1, guardado: new Date().toISOString(), estado: est,
      archivo: E.archivo ? Object.assign({}, E.archivo, { serie: Array.prototype.map.call(E.archivo.serie, function (v) { return Math.round(v * 1000) / 1000; }) }) : null };
    var nombre = 'evaluacion-solar-' + limpiarNombre(comunaActual().n) + '-' + new Date().toISOString().slice(0, 10) + '.json';
    descargar(JSON.stringify(datos), nombre, 'application/json');
    avisoFlotante(t('guardar_ok', { x: nombre }));
  }
  function abrirEscenario(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var d = JSON.parse(String(fr.result));
        if (!d || d.app !== 'optimizador-solar-usach' || !d.estado || !comunaPorCodigo(d.estado.comuna)) throw new Error('formato');
        var base = estadoInicial(), est = d.estado;
        Object.keys(base).forEach(function (k) { if (est[k] !== undefined && k !== 'res' && k !== 'idioma' && k !== 'paso' && k !== 'visitado') base[k] = est[k]; });
        base.eco = Object.assign(estadoInicial().eco, est.eco || {});
        // mapa: solo coordenadas válidas; el marcador se descarta si no cae en la comuna guardada
        var esPunto = function (p) { return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180; };
        base.techos = Array.isArray(est.techos) ? est.techos.filter(function (r) { return Array.isArray(r) && r.length >= 3 && r.every(esPunto); })
          .map(function (r) { return r.map(function (p) { return [+p[0], +p[1]]; }); }) : [];
        var u = est.ubicacion, ru = u && esPunto([u.lat, u.lon]) ? comunaEnPunto(+u.lat, +u.lon) : null;
        base.ubicacion = ru && ru.c === base.comuna ? { lat: +u.lat, lon: +u.lon } : null;
        base.capa = est.capa === 'calles' ? 'calles' : 'sat';
        base.modoUbic = est.modoUbic === 'mapa' || (est.modoUbic === undefined && (base.ubicacion || base.techos.length)) ? 'mapa' : 'simple';
        var at = 0;
        base.techos.forEach(function (r) { if (!seCruza(r)) at += areaAnillo(r); });
        base.areaDibujo = at > 0 ? Math.round(at) : null;
        base.archivo = null;
        if (d.archivo && d.archivo.serie) {
          var a = Object.assign({}, d.archivo, { serie: Float64Array.from(d.archivo.serie) });
          if (a.serie.length === Math.round(365 * 24 / a.dt)) base.archivo = a;
        }
        if (base.modo === 'archivo' && !base.archivo) base.modo = 'perfil';
        E = base; cache.carga = null; cache.pv = null;
        if (!E.precios) cargarTarifa(true);
        if (!E.punta) E.punta = puntaDefecto(comunaActual());
        E.paso = 0; E.visitado = 3;
        render(false);
        avisoFlotante(t('abrir_ok', { x: new Intl.DateTimeFormat(tx().locale, { dateStyle: 'long' }).format(new Date(d.guardado)) }));
        irA(4); // revisa cada paso; si falta un dato, se detiene ahí y lo marca
      } catch (e) {
        var main = document.getElementById('principal');
        var viejo = document.getElementById('aviso-global');
        if (viejo) viejo.remove();
        main.insertAdjacentHTML('afterbegin', aviso('alerta', t('escenario_err'), 'aviso-global'));
        setTimeout(function () { var x = document.getElementById('aviso-global'); if (x) x.remove(); }, 6000);
      }
    };
    fr.readAsText(file);
  }
  function imprimir() { window.print(); }
  function avisoFlotante(msj) {
    var a = document.getElementById('aviso-flotante');
    a.textContent = msj; a.hidden = false;
    clearTimeout(temporizador.aviso);
    temporizador.aviso = setTimeout(function () { a.hidden = true; }, 6000);
  }
  /** El reporte impreso lleva todos los gráficos y las secciones abiertas; después vuelve a como estaba */
  function prepararImpresion(si) {
    if (si === imprimiendo || !E.res || !document.getElementById('pg-' + grafRes)) return;
    imprimiendo = si;
    GRAFS.forEach(function (g) { var p = document.getElementById('pg-' + g); if (p) p.hidden = si ? false : g !== grafRes; });
    ['det-comp', 'det-sup'].forEach(function (id) {
      var d = document.getElementById(id);
      if (!d) return;
      if (si) { d.setAttribute('data-abierto', d.open ? '1' : '0'); d.open = true; } else d.open = d.getAttribute('data-abierto') === '1';
    });
    pintarResultado(true);
    if (!si) GRAFS.forEach(function (g) { var id = 'g-' + g; if (g !== grafRes && graficos[id]) { graficos[id].destroy(); delete graficos[id]; } });
  }
  function antesDeImprimir() {
    prepararImpresion(true);
    Object.keys(graficos).forEach(function (k) {
      var g = graficos[k], ancho = g.canvas.closest('.completo') ? 640 : 300;
      g.resize(ancho, 150);
    });
  }
  function despuesDeImprimir() { prepararImpresion(false); Object.keys(graficos).forEach(function (k) { graficos[k].resize(); }); }
  function cambiarIdioma(l) {
    if (!TX[l] || l === E.idioma) return;
    E.idioma = l;
    try { localStorage.setItem('solar-usach-idioma', l); } catch (e) { /* sin almacenamiento */ }
    render(false);
  }
  function enlazarBarra() {
    document.getElementById('idiomas').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-idioma]');
      if (b) cambiarIdioma(b.getAttribute('data-idioma'));
    });
    var dlg = document.getElementById('dialogo-metodo');
    document.getElementById('btn-metodo').addEventListener('click', function () {
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
    document.getElementById('cerrar-metodo').addEventListener('click', function () { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg && dlg.close) dlg.close(); });
    document.getElementById('btn-guardar').addEventListener('click', guardarEscenario);
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest('.ayuda-btn');
      if (!b) return;
      var p = document.getElementById(b.getAttribute('aria-controls')), abrir = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(abrir));
      if (p) p.hidden = !abrir;
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' || document.getElementById('dialogo-metodo').open) return;
      Array.prototype.forEach.call(document.querySelectorAll('.ayuda-btn[aria-expanded="true"]'), function (b) {
        b.setAttribute('aria-expanded', 'false');
        var p = document.getElementById(b.getAttribute('aria-controls'));
        if (p) p.hidden = true;
      });
    });
    var inp = document.getElementById('archivo-escenario');
    document.getElementById('btn-abrir').addEventListener('click', function () { inp.value = ''; inp.click(); });
    inp.addEventListener('change', function () { if (inp.files && inp.files[0]) abrirEscenario(inp.files[0]); });
    window.addEventListener('beforeprint', antesDeImprimir);
    window.addEventListener('afterprint', despuesDeImprimir);
    window.addEventListener('online', reintentarTeselas); // vuelve internet: el mapa pide de nuevo las imágenes
  }

  // =================================================================
  // Inicio
  // =================================================================
  function iniciar() {
    D.comunas.forEach(function (c) { cache.porCodigo[c.c] = c; });
    E = estadoInicial();
    E.punta = puntaDefecto(comunaActual());
    cargarTarifa(true);
    configurarChart();
    enlazarBarra();
    render(false);
    // la fuente incrustada puede terminar de cargar después del primer dibujo de los gráficos
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { Object.keys(graficos).forEach(function (k) { graficos[k].update('none'); }); });
  }
  // acceso para pruebas automáticas desde la consola
  window.SolarApp = { estado: function () { return E; }, irA: function (n) { irA(n); }, procesarCSV: function (s) { return procesarCSV(s); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
