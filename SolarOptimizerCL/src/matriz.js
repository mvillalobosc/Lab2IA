  // Cuadrícula del primer barrido. El óptimo refinado puede caer entre dos celdas.
  function pintarMapa() {
    var R = E.res, r = R.r, a = R.actual, cont = document.getElementById('res-mapa');
    var nF = r.valoresF.length, nB = r.valoresB.length, doble = nF > 1 && nB > 1;
    var valores = [].concat.apply([], r.malla);
    var mejor = valores.reduce(function (b, d) { return d.van > b.van ? d : b; });
    var minNeg = Math.min.apply(null, valores.map(function (d) { return d.van; }));
    var e = escalaPesos(Math.max(Math.abs(minNeg), mejor.van));
    var titulo = t(e.div === 1e6 ? 'm_mill' : e.div === 1e3 ? 'm_miles' : 'm_pesos');
    var esFV = nF > 1;
    var iSel = 0, jSel = 0;
    r.valoresF.forEach(function (v, i) { if (Math.abs(v - a.kwp) < Math.abs(r.valoresF[iSel] - a.kwp)) iSel = i; });
    r.valoresB.forEach(function (v, j) { if (Math.abs(v - a.kwh) < Math.abs(r.valoresB[jSel] - a.kwh)) jSel = j; });
    var cercana = r.malla[iSel][jSel];
    var nota = document.getElementById('nota-mapa');
    nota.textContent = t(doble ? 'mapa_nota' : 'mapa_nota_1d');
    function abreviar(v) {
      var x = Math.abs(v / e.div);
      if (Math.abs(v) < .5) return '0';
      var dec = e.div === 1 || x >= 100 ? 0 : x >= 1 ? 1 : 2;
      if (x < .01) return (v < 0 ? '&gt;−' : '&lt;') + num(.01, 2);
      return (v < 0 ? '−' : '') + num(x, dec);
    }
    function valorEje(v) {
      return num(v, Number.isInteger(v) ? 0 : v < 1 ? 2 : 1);
    }
    function tamanos(d) {
      return [nF > 1 ? valorEje(d.kwp) + ' kWp' : '', nB > 1 ? valorEje(d.kwh) + ' kWh' : ''].filter(Boolean).join(' · ');
    }
    function ficha(d) {
      var dif = d.van - R.optimo.van;
      var dato = function (k,v) { return '<div><span>' + esc(t(k)) + '</span><b>' + esc(v) + '</b></div>'; };
      return dato(mismoDiseno(a,d) ? 'm_seleccion' : 'm_vista', tamanos(d)) +
        dato('f_van', pesos(d.van)) + dato('m_dif', pesos(dif));
    }
    function boton(i, j) {
      var d = r.malla[i][j], mejorCelda = d === mejor;
      var etiqueta = (mejorCelda ? t('m_max') + '. ' : '') + tamanos(d) + '. ' + t('m_van') + ' ' + pesos(d.van);
      var ratio = Math.abs(d.van) / (Math.abs(d.van >= 0 ? mejor.van : minNeg) || 1);
      var f = Math.pow(ratio, .8);
      var base = [243,246,247], color = d.van >= 0 ? [0,100,94] : [168,60,38];
      var fondo = mezcla(base, color, f);
      var lum = color.map(function (c,k) {
        var x = (base[k] + (c - base[k]) * f) / 255;
        return x <= .04045 ? x / 12.92 : Math.pow((x + .055)/1.055,2.4);
      });
      var l = .2126*lum[0] + .7152*lum[1] + .0722*lum[2];
      var tinta = l < .18 ? '#fff' : l < .30 ? '#000' : '#132e43';
      return '<button type="button" data-i="'+i+'" data-j="'+j+'" data-kwp="'+d.kwp+'" data-kwh="'+d.kwh+'" tabindex="-1" style="background:'+fondo+';color:'+tinta+'" aria-label="'+esc(etiqueta)+'" title="'+esc(etiqueta)+'">' +
        (mejorCelda ? '<svg class="mv-star" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 0l3 6.5 7 .8-5.1 5 1.2 7.2-6.1-3.4-6.1 3.4 1.2-7.2-5.1-5 7-.8z"/></svg>' : '') +
        (doble ? abreviar(d.van) : pesos(d.van)) + '</button>';
    }
    // Se mantiene el DOM de la tabla durante la exploración para conservar foco y desplazamiento.
    if (cont._casoMatriz !== r || cont._idiomaMatriz !== E.idioma) {
      cont._casoMatriz = r;
      cont._idiomaMatriz = E.idioma;
      var html = '<div class="mv-ficha" id="mv-ficha"></div>';
      if (doble) {
        html += '<div class="mv-unidades"><b>' + esc(titulo) + '</b><span>' + esc(t('m_x')) + ' →</span></div>' +
          '<span class="mv-desliza no-imprimir">' + esc(t('m_desliza')) + '</span>' +
          '<div class="mv-desplaza"><table class="matriz-van" aria-label="'+esc(t('mapa_titulo') + '. ' + titulo)+'" aria-describedby="nota-mapa mv-teclas"><thead><tr><th scope="col" aria-label="'+esc(t('m_y'))+'">kWp</th>' +
          r.valoresB.map(function (v) { return '<th scope="col">' + valorEje(v) + '</th>'; }).join('') + '</tr></thead><tbody>';
        for (var i = nF - 1; i >= 0; i--) {
          html += '<tr><th scope="row">' + valorEje(r.valoresF[i]) + '</th>';
          for (var j = 0; j < nB; j++) html += '<td>' + boton(i,j) + '</td>';
          html += '</tr>';
        }
        html += '</tbody></table></div><div class="mv-escala"><span>' + esc(pesosCorto(minNeg)) +
          '</span><i aria-hidden="true" style="background:linear-gradient(90deg,' + (minNeg < 0 ? '#a83c26,' : '') + (minNeg || mejor.van ? '#f3f6f7' : '#f3f6f7,#f3f6f7') + (mejor.van > 0 ? ',#00645e' : '') +
          ')"></i><span>' + esc(pesosCorto(mejor.van)) + '</span></div><p id="mv-cercana" class="nota">'+esc(t('m_cercano'))+'</p>';
      } else {
        html += '<div id="ley-mapa">' + leyenda([[C.ahorroOsc,t('f_van'),'linea'],[C.sol,t('diseno_actual'),'punto']]) + '</div>' +
          lienzo('g-mapa', '', t('mapa_titulo')) + '<details class="mv-lista no-imprimir"><summary>' + esc(t('m_tabla')) +
          '</summary><table class="matriz-van mv-unica" aria-describedby="mv-teclas"><thead><tr><th scope="col">' +
          esc(t(esFV ? 'm_y' : 'm_x')) + '</th><th scope="col">' + esc(t('f_van')) + '</th></tr></thead><tbody>';
        valores.forEach(function (d,k) {
          html += '<tr><th scope="row">' + esc(tamanos(d)) + '</th><td>' + boton(esFV?k:0, esFV?0:k) + '</td></tr>';
        });
        html += '</tbody></table></details>';
      }
      html += '<div class="nota no-imprimir mv-ayuda" id="mv-teclas">' + esc(t('m_teclas')) + '</div>';
      cont.innerHTML = html;
    }
    var tabla = cont.querySelector('.matriz-van'), fichaEl = cont.querySelector('#mv-ficha');
    var celdas = Array.from(tabla.querySelectorAll('button[data-i]'));
    function diseno(b) { return r.malla[+b.dataset.i][+b.dataset.j]; }
    function puntoTab(b) {
      var prev = tabla.querySelector('button[tabindex="0"]');
      if (prev && prev !== b) prev.tabIndex = -1;
      b.tabIndex = 0;
    }
    celdas.forEach(function (b) {
      var d = diseno(b);
      b.classList.toggle('marcado', d === cercana);
      b.setAttribute('aria-pressed', String(mismoDiseno(a,d)));
      if (d === cercana) puntoTab(b);
    });
    fichaEl.innerHTML = ficha(a);
    if (doble) {
      cont.querySelector('#mv-cercana').hidden = mismoDiseno(cercana,a);
      // La selección puede caer fuera de la ventana en pantallas estrechas.
      // Se desplaza únicamente la tabla, manteniendo la página en su posición.
      if (!imprimiendo && cont._vistaMatriz !== cercana) {
        var zona = tabla.parentElement, caja = zona.getBoundingClientRect();
        var marca = tabla.querySelector('.marcado').getBoundingClientRect();
        var origen = tabla.querySelector('thead th:first-child').getBoundingClientRect();
        if (marca.left < origen.right || marca.right > caja.right) zona.scrollLeft += marca.left - caja.left - (caja.width - marca.width) / 2;
        if (marca.top < origen.bottom || marca.bottom > caja.bottom) zona.scrollTop += marca.top - caja.top - (caja.height - marca.height) / 2;
        cont._vistaMatriz = cercana;
      }
    }
    function previsualizar(ev) {
      var b = ev.target.closest('button[data-i]');
      if (!b) return;
      if (ev.type === 'focusin') puntoTab(b);
      fichaEl.innerHTML = ficha(diseno(b));
    }
    escuchar(tabla, 'van', 'focusin', previsualizar);
    var vista = null;
    tabla.onpointermove = function (ev) {
      if (ev.pointerType !== 'mouse') return;
      var b = ev.target.closest('button[data-i]');
      if (vista !== b) {
        vista = b;
        if (b) previsualizar(ev);
        else fichaEl.innerHTML = ficha(a);
      }
    };
    tabla.onmouseleave = function () {
      vista = null;
      var b = document.activeElement;
      fichaEl.innerHTML = ficha(tabla.contains(b) && b.matches('button[data-i]') ? diseno(b) : a);
    };
    escuchar(tabla, 'van', 'focusout', function (ev) { if (!tabla.contains(ev.relatedTarget)) fichaEl.innerHTML = ficha(a); });
    tabla.onkeydown = function (ev) {
      var b = ev.target.closest('button[data-i]');
      if (!b) return;
      var index = celdas.indexOf(b), cols = doble ? nB : 1, col = index % cols;
      switch (ev.key) {
        case 'ArrowLeft': index -= doble ? (col ? 1 : 0) : 1; break;
        case 'ArrowRight': index += doble ? (col < cols-1 ? 1 : 0) : 1; break;
        case 'ArrowUp': if (index >= cols) index -= cols; break;
        case 'ArrowDown': if (index + cols < celdas.length) index += cols; break;
        case 'Home': index = ev.ctrlKey || !doble ? 0 : index - col; break;
        case 'End': index = ev.ctrlKey || !doble ? celdas.length-1 : index-col+cols-1; break;
        default: return;
      }
      ev.preventDefault();
      vista = null;
      var destino=celdas[Math.min(celdas.length-1,Math.max(0,index))];
      puntoTab(destino);
      destino.focus({preventScroll:true});
      destino.scrollIntoView({block:'nearest',inline:'nearest'});
    };
    if (doble) return;
    var xs = esFV ? r.valoresF : r.valoresB, sel = esFV ? a.kwp : a.kwh;
    grafico('g-mapa', {
      type: 'line',
      data: { datasets: [
        linea(C.ahorroOsc, { label: t('f_van'), data: valores.map(function (d,i) { return { x: xs[i], y: d.van / e.div }; }), pointRadius: 4, pointHoverRadius: 6, tension: 0 }),
        { label: t('diseno_actual'), data: [{ x: sel, y: a.van / e.div }], showLine: false, pointRadius: 7, pointHoverRadius: 8, pointBackgroundColor: C.sol, pointBorderColor: '#fff', pointBorderWidth: 2, borderColor: C.sol }] },
      options: {
        onClick: function (ev, els) { var el = els.filter(function (x) { return x.datasetIndex === 0; })[0]; if (el) { var d = valores[el.index]; verDiseno(d.kwp, d.kwh, true); } },
        scales: { x: ejeX({ type: 'linear', title: { display: true, text: esFV ? 'kWp' : 'kWh' } }),
          y: ejeY(e.titulo, function (x) { return num(x, e.dec); }, { beginAtZero: false, grid: { color: function (c) { return c.tick.value === 0 ? C.ink3 : C.linea; } } }) },
        plugins: { tooltip: { callbacks: { title: function (it) { return esFV ? fKwp(it[0].parsed.x) : fKwh(it[0].parsed.x); }, label: function (c) { return ' ' + (c.datasetIndex ? t('diseno_actual') + ', ' : '') + pesos(c.parsed.y * e.div); } } } }
      }
    });
  }
