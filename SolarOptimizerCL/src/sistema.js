  // La brújula usa norte geográfico = 0°, sentido horario. El motor aplica
  // la convención de Duffie (sur = 0°, oeste = 90°, este = -90°).
  var RUMBOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  RUMBOS.forEach(function (rumbo, i) { AZIM[rumbo] = i ? i * 45 - 180 : 180; });

  function orientacionTexto(o) {
    return t('o_' + o) + ' · ' + (RUMBOS.indexOf(o) * 45) + '°';
  }

  function inclinacionSugerida() {
    var c = comunaActual(), s = sitio(c);
    if (E.orient === 'N') return inclOptima(c);
    var k = [c.c, s.lat.toFixed(3), s.lon.toFixed(3), E.orient, E.eco.perdidas].join('|');
    if (cache.incl[k] == null) {
      cache.incl[k] = M.inclinacionOptima({ lat: s.lat, lon: s.lon, hor: horarioComuna(c), anio: ANIO,
        azim: AZIM[E.orient], husoFijo: c.r === '12', perdidas: E.eco.perdidas }).incl;
    }
    return cache.incl[k];
  }

  function brujulaPanel() {
    var giro = 45 * RUMBOS.indexOf(E.orient);
    var marcas = '';
    for (var j = 0; j < 48; j++) {
      marcas += '<path transform="rotate(' + (7.5 * j) + ' 100 100)" d="M100 46v' + (j % 6 ? 4 : 9) + '" stroke="' + (j % 6 ? '#abbfc6' : '#547785') + '"/>';
    }
    var rueda = '<div class="sis-rosa" role="radiogroup" aria-label="' + esc(t('orient_label')) + '" aria-describedby="sis-rumbo-nota">' +
      '<svg viewBox="0 0 200 200" aria-hidden="true" fill="none">' +
      '<circle cx="100" cy="100" r="77" stroke="#b5ccd1"/><circle cx="100" cy="100" r="55" fill="#fff" stroke="#dbe8ec"/>' +
      marcas + '<g id="sis-aguja" transform="rotate(' + giro + ' 100 100)">' +
      '<path d="M100 57L88 105L100 99L112 105Z" fill="#ed8a1a"/><path d="M100 57V99L112 105Z" fill="#c3640b"/>' +
      '<path d="M100 143L88 105L100 99L112 105Z" fill="#365369"/><path d="M100 143V99L112 105Z" fill="#132e43"/>' +
      '<circle cx="100" cy="100" r="7" stroke="white" stroke-width="3" fill="#132e43"/></g></svg>' +
      RUMBOS.map(function (o, i) {
        var ang = i * Math.PI / 4;
        var x = (50 + 38.5 * Math.sin(ang)).toFixed(3), y = (50 - 38.5 * Math.cos(ang)).toFixed(3);
        return '<label class="sis-punto" style="left:' + x + '%;top:' + y + '%" title="' + esc(orientacionTexto(o)) + '">' +
          '<input type="radio" name="sis-rumbo" value="' + o + '" aria-label="' + esc(orientacionTexto(o)) + '"' +
          (o === E.orient ? ' checked' : '') + '><span>' + tx().sis_abrev[i] + '</span></label>';
      }).join('') + '</div>';
    var a = ayuda('sis_sugerir', t('incl_label'));
    return '<div class="sis-wrap"><div class="sis-posicion">' + rueda +
      '<div class="sis-angulos"><div class="campo"><label for="f-orient">' + t('orient_label') + '</label><select id="f-orient">' +
      RUMBOS.map(function (o) { return opt(o, orientacionTexto(o), o === E.orient); }).join('') + '</select></div>' +
      '<div class="campo"><label for="f-incl">' + t('incl_label') + '</label><div class="con-unidad">' +
      entradaNum('f-incl', inclUsada(), 2, ' aria-describedby="sis-tilt-nota"') + '<span class="unidad">°</span></div>' +
      '<span class="ayuda" id="sis-tilt-nota">' + t('sis_tilt') + '</span>' +
      '<div class="sis-sugerencia"><button type="button" id="sis-incl" title="' + esc(t('sis_sugerir')) + '">' +
      t('sis_aplicar', { x: inclinacionSugerida() }) + '</button>' + a.btn + '</div>' + a.pop + '</div></div></div>' +
      '<p class="nota" id="sis-rumbo-nota">' + t('sis_orient') + '</p><button type="button" id="sis-resumen" aria-controls="vista-3"></button></div>';
  }

  function errorEco(clave, valor) {
    if (clave === 'anios') return Number.isInteger(valor) && valor >= 1 && valor <= 100 ? '' : 'sis_err_anos';
    if (['invAnio','vidaBat','ciclos'].indexOf(clave) >= 0) return Number.isSafeInteger(valor) && valor > 0 ? '' : 'sis_err_ent';
    if (clave === 'eta') return valor > 0 && valor <= 1 ? '' : 'sis_err_eta';
    if (clave === 'degr' || clave === 'perdidas') return valor >= 0 && valor <= 1 ? '' : 'sis_err_pct';
    if (clave === 'm2kwp' || clave === 'usd') return Number.isFinite(valor) && valor > 0 ? '' : 'sis_err_pos';
    return Number.isFinite(valor) && valor >= 0 ? '' : 'sis_err_no_neg';
  }
  function validarSistema() {
    var conFV = E.componentes !== 'bat', conBat = E.componentes !== 'fv';
    if (conFV) {
      if (!(E.area > 0)) return { id: 'f-area', msj: t('error_area') };
      if (E.empalme != null && !(E.empalme > 0)) return { id: 'f-empalme', msj: t('error_empalme') };
      if (E.incl != null && !(E.incl >= 0 && E.incl <= 90)) return { id: 'f-incl', msj: t('error_incl') };
    }
    function mal(lista, pre) {
      for (var i = 0; i < lista.length; i++) if (!Number.isFinite(lista[i][1]) || lista[i][1] < 0) return pre + i;
      return null;
    }
    var costo = (conFV && mal(E.costosFV, 'f-cfv-')) || (conBat && mal(E.costosBat, 'f-cbat-'));
    if (costo) return { id: costo, msj: t('error_precio') };
    for (var j = 0; j < ECO.length; j++) {
      var e = ECO[j];
      if (e[6] && (e[6] === 'fv' ? !conFV : !conBat)) continue;
      var id = 'f-e-' + e[0], el = document.getElementById(id);
      var err = errorEco(e[0], el ? leerEntrada(el.value) / e[3] : E.eco[e[0]]);
      if (err) return { id: id, msj: t(err) };
    }
    return null;
  }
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
        brujulaPanel() : '') +
      (compBat ? '<fieldset class="campo sis-dur"><legend class="etiqueta">' + t('dur_label') + '</legend>' +
        segmento('dur', [1, 2, 4].map(function (h) { return [h, t('horas', { x: h })]; }), E.dur, t('dur_label')) + '<span class="ayuda">' + t('dur_ayuda') + '</span></fieldset>' : '') +
      '<details class="avanzado" id="sis-costos"><summary>' + t('costos_titulo') + '</summary><div class="contenido"><p class="ayuda">' + t('ayuda_costos') + '</p><div class="sis-tablas">' +
      (compFV ? '<div>' + tablaCostos('fv', E.costosFV, 'kWp', t('costo_fv_label')) + '</div>' : '') +
      (compBat ? '<div>' + tablaCostos('bat', E.costosBat, 'kWh', t('costo_bat_label')) + '</div>' : '') + '</div>' +
      '<p class="ayuda">' + t('costos_interp') + ' <span id="sis-dolar">' + esc(t('costos_fuente', { x: pesos(E.eco.usd) })) + '</span></p></div></details>' +
      '<details class="avanzado"><summary>' + t('eco_titulo') + '</summary><div class="contenido"><div class="fila">' + eco + '</div>' +
      '</div></details>' +
      acciones(2, '<button type="button" class="boton primario" data-ir="4">' + t('calcular') + '</button>') + '</div><div class="vista" id="vista-3"></div>';
    enlazarNavegacion(sec);
    escuchar(sec, 'sistema', 'change', cambioSistema);
    escuchar(sec, 'sistema', 'input', entradaSistema);
    escuchar(sec, 'sistema', 'click', function (ev) {
      if (ev.target.id === 'sis-resumen') {
        var vista = document.getElementById('vista-3');
        if (vista) { vista.tabIndex = -1; vista.focus({preventScroll: true}); vista.scrollIntoView({block:'start'}); }
        return;
      }
      if (ev.target.id !== 'sis-incl') return;
      E.incl = inclinacionSugerida();
      document.getElementById('f-incl').value = fmtEntrada(E.incl, 2);
      limpiarErrores(); invalidar(); renderVistaSistema();
    });
    renderVistaSistema();
  }
  function cambioSistema(ev) {
    var el = ev.target;
    if (el.name === 'comp') {
      E.componentes = el.value; invalidar(); renderSistema(); focoRadio('comp'); return;
    }
    if (el.id === 'f-orient' || el.name === 'sis-rumbo') {
      E.orient = el.value;
      var rumbo = RUMBOS.indexOf(E.orient);
      document.getElementById('f-orient').value = E.orient;
      document.querySelectorAll('input[name="sis-rumbo"]')[rumbo].checked = true;
      document.getElementById('sis-aguja').setAttribute('transform', 'rotate(' + (45 * rumbo) + ' 100 100)');
      document.getElementById('sis-incl').textContent = t('sis_aplicar', { x: inclinacionSugerida() });
      invalidar(); renderVistaSistema(); return;
    }
    if (el.name === 'dur') { E.dur = +el.value; invalidar(); renderVistaSistema(); return; }
    if (el.id === 'f-incl' && !el.value.trim()) el.value = fmtEntrada(inclUsada(), 2);
    if (el.id === 'f-e-usd') el._usdBase = null;
  }
  function entradaSistema(ev) {
    var el = ev.target, v = leerEntrada(el.value), id = el.id || '';
    if (el.getAttribute('aria-invalid') === 'true') limpiarErrores();
    if (id === 'f-area') E.area = v;
    else if (id === 'f-empalme') E.empalme = v;
    else if (id === 'f-incl') E.incl = el.value.trim() === '' ? null : v;
    else if (/^f-cfv-\d+$/.test(id)) E.costosFV[+id.slice(6)][1] = v;
    else if (/^f-cbat-\d+$/.test(id)) E.costosBat[+id.slice(7)][1] = v;
    else if (id.indexOf('f-e-') === 0) {
      var clave = id.slice(4), def = ECO.filter(function (e) { return e[0] === clave; })[0];
      if (!def) return;
      if (!errorEco(clave, v / def[3])) {
        if (clave === 'usd' && E.eco.usd > 0) {
          // Recalcular siempre desde los precios antes de editar el dólar.
          // Redondear al teclear cada cifra acumula errores de conversión.
          var base = el._usdBase || (el._usdBase = { usd: E.eco.usd,
            fv: E.costosFV.map(function (p) { return p[1]; }),
            bat: E.costosBat.map(function (p) { return p[1]; }) });
          [E.costosFV,E.costosBat].forEach(function (lista, k) {
            var grupo = k ? 'bat' : 'fv';
            lista.forEach(function (p, i) {
              p[1] = Math.round(base[grupo][i] * v / base.usd);
              var costo = document.getElementById('f-c' + grupo + '-' + i);
              if (costo) costo.value = fmtEntrada(p[1], 0);
            });
          });
          document.getElementById('sis-dolar').textContent = t('costos_fuente', { x: pesos(v) });
        }
        E.eco[clave] = v / def[3];
      }
    } else return;
    invalidar(); demorar('sistema', renderVistaSistema);
  }

  function produccionOrientada() {
    var c = comunaActual(), s = sitio(c), pv = pvBase(), norte = null;
    var mes = calendario(1).mes, etiqueta = t('o_' + E.orient) + ' · ' + t('incl_label') + ' ' + num(inclUsada(), 2) + '°';
    function meses(serie) {
      var total = new Array(12).fill(0);
      for (var k = 0; k < serie.length; k++) total[mes[k]] += serie[k];
      return total;
    }
    var actual = meses(pv.pv), referencia = [], nota = '', ley = [['#ed8a1a', etiqueta]];
    var series = [barra('#ed8a1a', { label: etiqueta, data: actual, order: 1 })];
    var columnas = [t('mes_label'), t('o_' + E.orient) + ' (kWh/kWp)'];
    if (E.orient !== 'N') {
      norte = M.generacionFV({lat: s.lat, lon: s.lon, hor: horarioComuna(c), incl: inclUsada(), azim: AZIM.N,
        perdidas: E.eco.perdidas, anio: ANIO, husoFijo: c.r === '12' }).pv;
      referencia = meses(norte);
      series.push(linea('#00786e', {type: 'line', label: t('sis_ref'), data: referencia, order: 0, pointRadius: 3, tension: 0.15}));
      ley.push(['#00786e', t('sis_ref'),'linea']);
      columnas.push(t('sis_ref') + ' (kWh/kWp)');
      var totalRef = suma(norte);
      if (totalRef > 0) {
        var dif = pv.kwhKwp / totalRef - 1;
        nota = Math.abs(dif) < 0.0005 ? t('sis_igual') : t('sis_vs', {x: (dif > 0 ? '+' : '') + pct(dif, 1)});
      }
    }
    var filas = actual.map(function (x, i) {
      var fila = [tx().meses_cortos[i], num(x, 1)];
      if (norte) fila.push(num(referencia[i], 1));
      return fila;
    });
    var html = '<h3>' + t('sis_mes') + '</h3><div class="sis-anual" role="status">' +
      '<strong>' + num(pv.kwhKwp) + '</strong> ' + t('sis_kwh') + (nota ? '<span>' + esc(nota) + '</span>' : '') + '</div>' +
      leyenda(ley) + lienzo('g-orientacion', 'bajo', t('sis_mes') + ' · ' + etiqueta) +
      '<p class="nota">' + esc(t('sis_clima', {x: c.n, y: pct(E.eco.perdidas, 1)})) + '</p>' +
      tablaDatos(columnas, filas);
    return {html: html, chart: {
      type: 'bar', data: {labels: tx().meses_cortos, datasets: series},
      options: {interaction: {mode:'index', intersect:false}, animation:false,
        scales: {x: ejeX(), y: ejeY('kWh/kWp')}, plugins: {tooltip: tooltipValor(function (y) {return num(y, 1) + ' kWh/kWp';})}}
    }};
  }
  function renderVistaSistema() {
    clearTimeout(temporizador.sistema);
    var v = document.getElementById('vista-3');
    if (!v) return;
    if (graficos['g-orientacion']) { graficos['g-orientacion'].destroy(); delete graficos['g-orientacion']; }
    var resumen = document.getElementById('sis-resumen');
    var err = validarSistema();
    if (resumen) resumen.hidden = !!err;
    if (err) {
      var campo = document.querySelector('label[for="' + err.id + '"]');
      v.innerHTML = aviso('alerta', esc(t('sis_err_validar')) + '<br>' + (campo ? '<b>' + esc(campo.textContent) + '</b> · ' : '') + esc(err.msj));
      return;
    }
    var lim = limites(), prod = E.componentes !== 'bat' ? produccionOrientada() : null;
    if (resumen && prod) resumen.textContent = num(pvBase().kwhKwp) + ' ' + t('sis_kwh') + ' ↓';
    var html = prod ? prod.html + '<hr class="sis-divider">' : '';
    html += '<h3>' + t('v4_titulo') + '</h3>';
    if (prod) {
      var filas = [['lim_area', lim.porArea], ['lim_empalme', lim.porEmpalme], ['lim_ley', lim.porLey]];
      var max = Math.max.apply(null, filas.map(function (f) { return f[1]; })) || 1;
      html += '<p class="nota">' + t('v4_nota') + '</p><div class="limites">' + filas.map(function (f) {
        var manda = f[1] === lim.kwpMax;
        var cls = manda ? ' class="manda"' : '';
        return '<span' + cls + '>' + t(f[0]) + '</span><span class="pista' + (manda ? ' manda' : '') + '"><i style="width:' + Math.max(1, 100 * f[1] / max).toFixed(1) + '%"></i></span><b' + cls + '>' + fKwp(f[1]) + '</b>';
      }).join('') + '</div>';
    }
    html += datos([prod ? dato(num(lim.kwpMax, dec1(lim.kwpMax)), t('dato_kwpmax'), 'ay_kwpmax') : '',
      E.componentes !== 'fv' ? dato(num(lim.kwhMax), t('dato_kwhmax'), 'ay_kwhmax') : '']);
    if (prod) html += '<p class="nota">' + esc(t('panel_w', { w: PANEL_W, a: num(PANEL_M2, 1) })) + '</p>';
    v.innerHTML = html;
    if (prod) grafico('g-orientacion', prod.chart);
  }

