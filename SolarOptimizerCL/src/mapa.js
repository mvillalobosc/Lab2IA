  var LF = window.L, LIM = window.LIMITES;
  var TESELAS = {
    sat: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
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
  // Dibujo en otra comuna: se guarda con su geometría y se recupera
  // al volver al lugar. Los límites BCN son referenciales. Si la figura
  // toca el borde se conserva y se muestra un aviso para revisarla.
  function techoDeComuna(r) {
    var an = anillosComuna(E.comuna);
    if (r.some(function (p) { return dentroAnillos(p[0],p[1],an); })) return true;
    var medio = r.reduce(function (p,q) { return [p[0]+q[0]/r.length, p[1]+q[1]/r.length]; },[0,0]);
    var sitio = comunaEnPunto(medio[0], medio[1]);
    return sitio && sitio.c === E.comuna;
  }
  function areaTechos() {
    var tot = 0, malos = 0, n = 0;
    E.techos.forEach(function (r) {
      if (!techoDeComuna(r)) return;
      n++;
      if (seCruza(r)) malos++; else tot += areaAnillo(r);
    });
    return { tot: tot, malos: malos, n: n };
  }
  function textoCoord(u) { return u ? u.lat.toFixed(5) + ', ' + u.lon.toFixed(5) : ''; }
  function redondear7(x) { return Math.round(x * 1e7) / 1e7; }

  // ---------- interfaz ----------
  var baseLocal, nombresLocales, observadorMapa, esperaTiles, falloImagen;
  var trazos = {}, fichaMedida;
  function bloqueMapa() {
    var m = '<div class="mapa" id="mapa" role="region" aria-labelledby="mapa-etq" aria-describedby="geo-ayuda"></div>';
    if (!enModoAvanzado()) return '<div class="mapa-campo mapa-simple"><span id="mapa-etq" class="oculto-visual">' +
      t('geo_simple_titulo') + '</span>' + m + '<p class="geo-ayuda" id="geo-ayuda"><i aria-hidden="true"></i>' +
      t('geo_ayuda_local') + '</p></div>';
    var a = ayuda('geo_ayuda', t('geo_titulo'));
    return '<div class="mapa-campo mapa-avanzado">' +
      '<div class="mapa-superior"><span class="etiqueta" id="mapa-etq">' + t('geo_titulo') + a.btn + '</span>' +
      '<div class="control-capas">' + segmento('capa', [['local', t('geo_local')], ['calles', t('geo_calles')], ['sat', t('geo_satelite')]], E.capa, t('geo_capas')) + '</div></div>' + a.pop +
      '<div class="campo mapa-direccion"><form class="buscador" id="buscador" role="search" novalidate><label class="oculto-visual" for="f-direccion">' + t('geo_buscar_label') + '</label>' +
      '<input type="search" id="f-direccion" autocomplete="street-address" spellcheck="false" enterkeyhint="search" aria-describedby="ayuda-direccion" placeholder="' + esc(t('geo_buscar_ph')) + '">' +
      '<button type="submit" class="boton" id="btn-buscar">' + t('geo_buscar_btn') + '</button></form>' +
      '<span class="ayuda" id="ayuda-direccion">' + t('geo_buscar_ayuda') + '</span>' +
      '<div class="resultados-dir" id="dir-resultados" aria-live="polite"></div></div>' +
      '<div class="mapa-barra" role="group" aria-label="' + esc(t('geo_herramientas')) + '">' +
      '<button type="button" class="boton-mapa" id="mapa-marcar" aria-pressed="false">' + ICONO_MAPA.marcar + '<span>' + t('geo_marcar') + '</span></button>' +
      '<button type="button" class="boton-mapa" id="mapa-dibujar" aria-pressed="false">' + ICONO_MAPA.dibujar + '<span>' + t('geo_dibujar') + '</span></button>' +
      '<button type="button" class="boton-mapa" id="mapa-borrar">' + ICONO_MAPA.borrar + '<span>' + t('geo_borrar') + '</span></button></div>' +
      m + '<div class="mapa-estado" id="geo-ayuda"><div class="mapa-acciones" id="mapa-botones"></div><p id="mapa-texto" aria-live="polite"></p>' +
      '<p class="mapa-msj" id="mapa-msj" aria-live="polite"></p><p id="geo-sitio-aviso" role="status"></p>' +
      '<div id="geo-estado-capa" role="status"></div></div></div>';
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
      else if (accion === 'reintentar') ponerCapa();
      else if (accion === 'terminar') terminarDibujo();
      else if (accion === 'deshacer') deshacerPunto();
      else if (accion === 'cancelar') salirModo();
      else if (accion === 'recuperar') recuperarTechos();
    });
    escuchar(sec, 'mapa', 'change', function (ev) {
      if (ev.target.name === 'capa') { E.capa = ev.target.value; ponerCapa(); }
    });
  }
  function rosaVientos() {
    var marcas = '', agujas = '';
    for (var i = 0; i < 32; i++) {
      marcas += '<path transform="rotate(' + (i * 11.25) + ' 50 50)" d="M50 21v' + (i % 4 ? 2 : 4) + '"/>';
      if (i >= 4) continue;
      agujas += '<g transform="rotate(' + (90 * i) + ' 50 50)">' +
        '<path d="M50 50L45 45L36 36L55 45Z" fill="#a3bebb"/>' +
        '<path d="M44 50L50 23L56 50Z" fill="' + (i ? '#17384d' : '#dc6513') + '"/>' +
        '<path d="M50 50V23L56 50Z" fill="' + (i ? '#628594' : '#ffb042') + '"/></g>';
    }
    return '<svg viewBox="0 0 100 100" role="img" aria-label="' + esc(t('geo_brujula')) + '">' +
      '<circle cx="50" cy="50" r="49" fill="white" fill-opacity=".98"/><circle cx="50" cy="50" r="30" stroke="#bacfce" fill="#f4f9f8"/>' +
      '<g stroke="#67878d" stroke-width="1.1">' + marcas + '</g>' + agujas +
      '<circle cx="50" cy="50" r="4" fill="#fff" stroke="#17384d" stroke-width="2"/>' +
      '<g fill="#132e43" text-anchor="middle" font-size="14" font-weight="700"><text x="50" y="16" fill="#b1430e">N</text>' +
      '<text x="89" y="55">' + t('geo_este') + '</text><text x="50" y="94">S</text><text x="11" y="55">' + t('geo_oeste') + '</text></g></svg>';
  }
  function controlesCartograficos() {
    LF.control.zoom({ zoomInTitle: t('geo_acercar'), zoomOutTitle: t('geo_alejar') }).addTo(mapa);
    LF.control.scale({ imperial: false, position: 'bottomleft', maxWidth: 80 }).addTo(mapa);
    LF.control.attribution({ prefix: esc(t('geo_limites')) + ' · BCN · <a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>' }).addTo(mapa);
    var Rosa = LF.Control.extend({ options: { position:'topright' }, onAdd:function () {
      var div = LF.DomUtil.create('div', 'geo-rosa');
      div.innerHTML = rosaVientos(); div.title = t('geo_brujula');
      return div;
    } });
    new Rosa().addTo(mapa);
    var Centro = LF.Control.extend({ options: { position:'topleft' }, onAdd: function () {
      var b = LF.DomUtil.create('button', 'geo-centrar');
      b.type = 'button'; b.title = t('geo_centro'); b.setAttribute('aria-label', b.title);
      b.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></svg>';
      LF.DomEvent.disableClickPropagation(b);
      LF.DomEvent.on(b, 'click', function () { encuadrarComuna(); });
      return b;
    } });
    new Centro().addTo(mapa);
    if (typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
      var Expandir = LF.Control.extend({options:{position:'topleft'},onAdd:function(){
        var b=LF.DomUtil.create('button','geo-centrar geo-expandir');
        b.type='button'; b.title=t('geo_ampliar');
        b.setAttribute('aria-label',b.title); b.setAttribute('aria-haspopup','dialog');
        b.innerHTML='<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        LF.DomEvent.disableClickPropagation(b);
        LF.DomEvent.on(b,'click',function(){ampliarMapa(b);});
        return b;
      }});
      new Expandir().addTo(mapa);
    }
  }
  /* Se mueve el bloque completo al diálogo sin recrear Leaflet ni los dibujos. */
  function ampliarMapa(b) {
    var bloque=b.closest('.mapa-campo'), padre=bloque.parentNode;
    var dlg=document.createElement('dialog');
    dlg.id='geo-ampliado';dlg.setAttribute('aria-labelledby','geo-ampliado-titulo');
    dlg.innerHTML='<header><strong id="geo-ampliado-titulo">'+esc(comunaActual().n)+'</strong>'+
        '<button type="button" class="boton chico" autofocus>'+t('geo_volver')+'</button></header>';
    padre.insertBefore(dlg,bloque);
    dlg.appendChild(bloque);
    var volver=dlg.querySelector('header button');
    volver.addEventListener('click',function(){dlg.close();});
    dlg.addEventListener('cancel',function(e){if(modoMapa){e.preventDefault();salirModo();}});
    dlg.addEventListener('close',function(){
      if (!dlg.isConnected || !mapa) return;
      padre.insertBefore(bloque,dlg);dlg.remove();
      mapa.invalidateSize({animate:false});
      if(!enModoAvanzado()) encuadrarComuna();
      else refrescarAtlas();
      b.focus({preventScroll:true});
    });
    dlg.showModal();
    mapa.invalidateSize({animate:false});
    if(!enModoAvanzado()) encuadrarComuna();
    else refrescarAtlas();
  }
  function crearMapa() {
    var el = document.getElementById('mapa');
    if (!el) return;
    if (!LF) { el.closest('.mapa-campo').hidden = true; return; }
    mapa = LF.map(el, { zoomControl: false, attributionControl: false, minZoom: 4, maxZoom: enModoAvanzado() ? 21 : 15,
      zoomSnap: enModoAvanzado() ? 1 : .25, zoomAnimation: !movimientoReducido(), scrollWheelZoom: false, maxBounds:[[-64,-90],[-10,-52]] });
    controlesCartograficos();
    // Las comunas permanecen bajo los techos y las herramientas de medición.
    var fondo = mapa.createPane('comunales'); fondo.style.zIndex = 305;
    var pane = mapa.createPane('rotulos'); pane.style.zIndex = 310; pane.style.pointerEvents = 'none';
    baseLocal = LF.layerGroup().addTo(mapa); nombresLocales = LF.layerGroup().addTo(mapa);
    grupoTechos = LF.layerGroup().addTo(mapa); trazos = {};
    mapa.on('moveend', refrescarAtlas);
    mapa.on('zoomstart', function () { pane.style.visibility = 'hidden'; });
    mapa.on('zoomend', function () { pane.style.visibility = ''; });
    falloImagen = false;
    var locales = enModoAvanzado() ? E.techos.filter(techoDeComuna) : [];
    if (locales.length) {
      var todos = [].concat.apply([], locales);
      if (E.ubicacion) todos.push([E.ubicacion.lat, E.ubicacion.lon]);
      mapa.fitBounds(LF.latLngBounds(todos), { padding: [42, 42], maxZoom: 19 });
    } else if (enModoAvanzado() && E.ubicacion) mapa.setView([E.ubicacion.lat, E.ubicacion.lon], 18);
    else encuadrarComuna();
    ponerCapa();
    if (enModoAvanzado()) { redibujarTechos(); ponerMarcador(); }
    mapa.on('click', clicMapa);
    mapa.on('dblclick', dobleClicMapa);
    mapa.on('mousemove', moverGuia);
    mapa.on('focus', function () { mapa.scrollWheelZoom.enable(); });
    mapa.on('blur', function () { mapa.scrollWheelZoom.disable(); });
    mapa.on('popupopen', function (ev) {
      var x = ev.popup.getElement() && ev.popup.getElement().querySelector('.leaflet-popup-close-button');
      if (x) { x.setAttribute('aria-label', t('cerrar')); x.title = t('cerrar'); }
    });
    if (window.ResizeObserver) {
      observadorMapa = new ResizeObserver(function () {
        if (!mapa || !el.clientWidth) return;
        var tam = mapa.getSize();
        if (tam.x === el.clientWidth && tam.y === el.clientHeight) return;
        mapa.invalidateSize({animate:false});
        if (!enModoAvanzado()) encuadrarComuna();
      });
      observadorMapa.observe(el);
    }
    actualizarEstadoMapa();
    if (document.fonts) document.fonts.ready.then(function () { if (mapa && mapa.getContainer() === el) refrescarAtlas(); });
  }
  function destruirMapa() {
    document.removeEventListener('keydown', teclaMapa);
    clearTimeout(retardoZoom); clearTimeout(esperaTiles); 
    busqueda.n++; busqueda.lista = [];
    if (observadorMapa) observadorMapa.disconnect(); observadorMapa = null;
    if (mapa) { mapa.off('moveend',refrescarAtlas); mapa.remove(); }
    mapa = null; capasBase = []; capaComuna = null; marcador = null; grupoTechos = null;
    baseLocal = null; nombresLocales = null; trazos = {};
    modoMapa = null; dibujo = null; msgMapa = ''; papelera = null;
  }
  function encuadrarComuna() {
    var b = cajaComuna(E.comuna), c = comunaActual(), s = mapa.getSize();
    if (b) mapa.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: [Math.max(38, s.x * .145), Math.max(40,s.y * .18)], animate:false });
    else mapa.setView([c.lat, c.lon], 12);
  }
  function esLocal() { return !enModoAvanzado() || E.capa === 'local' || falloImagen; }
  function ponerCapa() {
    if (!mapa) return;
    clearTimeout(esperaTiles);
    capasBase.forEach(function (l) { l.off('tileload', teselaOk); l.off('tileerror', teselaError); l.remove(); });
    capasBase = []; falloImagen = false;
    redMapa = { ok: 0, err: 0 };
    var avisoCapa = document.getElementById('geo-estado-capa');
    if (avisoCapa) avisoCapa.textContent = E.capa === 'local' ? t('geo_referencia') : '';
    if (!esLocal()) {
      capasBase = TESELAS[E.capa].map(function (url, i) {
        var l = LF.tileLayer(url, { maxNativeZoom: 19, maxZoom: 21, attribution: i ? '' : ATRIBUCION[E.capa] });
        if (!i) { l.on('tileload', teselaOk); l.on('tileerror', teselaError); }
        return l.addTo(mapa);
      });
      esperaTiles = setTimeout(function () { if (mapa && !redMapa.ok) sinImagen(); }, 7500);
    }
    refrescarAtlas();
  }
  function teselaOk() { redMapa.ok++; clearTimeout(esperaTiles); }
  function teselaError() {
    redMapa.err++;
    if (!redMapa.ok && redMapa.err >= 2 && !falloImagen) {
      clearTimeout(esperaTiles);
      esperaTiles = setTimeout(function () { if (!redMapa.ok) sinImagen(); }, 200);
    }
  }
  function sinImagen() {
    if (!mapa || esLocal()) return;
    falloImagen = true;
    capasBase.forEach(function (l) { l.off('tileload',teselaOk); l.off('tileerror',teselaError); l.remove(); });
    capasBase = [];
    var el = document.getElementById('geo-estado-capa');
    if (el) el.innerHTML = '<span id="mapa-sin-red">' + esc(t('geo_sin_red')) + '</span> <button type="button" data-mapa="reintentar" class="boton-enlace">' + t('geo_reintentar') + '</button>';
    refrescarAtlas();
  }
  function reintentarTeselas() { if (mapa && falloImagen) ponerCapa(); }
  function pintarComuna(encuadra) {
    if (!mapa) return;
    if (enModoAvanzado() && E.techos.length) {
      if (modoMapa === 'dibujar') salirModo(true);
      redibujarTechos();
      actualizarArea();
    }
    if (encuadra) encuadrarComuna();
    refrescarAtlas();
    verificarTechos();
  }
  function verificarTechos() {
    var el = document.getElementById('geo-sitio-aviso');
    if (!el) return;
    var fuera = E.techos.some(function (r) { return r.some(function (p) { return !dentroAnillos(p[0],p[1],anillosComuna(E.comuna)); }); });
    var omitido = E.techos.some(function (r) { return !techoDeComuna(r); });
    el.textContent = omitido ? t('geo_techo_excluido') : fuera ? t('geo_techo_ajeno') : '';
  }
  // La posición de cada rótulo se calcula en píxeles de pantalla a partir
  // del polígono visible. Evitamos la rosa, los controles y los otros nombres.
  function sitioNombre(c, grande, ocupados, tam) {
    var caja = cajaComuna(c.c), so = mapa.latLngToContainerPoint([caja[0], caja[1]]), ne = mapa.latLngToContainerPoint([caja[2], caja[3]]);
    var x0 = Math.max(0, so.x), x1 = Math.min(tam.x, ne.x), y0 = Math.max(0, ne.y), y1 = Math.min(tam.y, so.y);
    if (x0 >= x1 || y0 >= y1) return;
    var medio = (y1 + y0) * .5, mx = (x0 + x1) * .5;
    if (!fichaMedida) fichaMedida = document.createElement('canvas').getContext('2d');
    var fuente = grande ? (tam.x < 380 ? 12 : 14) : (tam.x < 380 ? 11 : 12);
    fichaMedida.font = (grande ? '700 ' : '400 ') + fuente + 'px Lexend, sans-serif';
    var w = Math.ceil(fichaMedida.measureText(c.n).width) + (grande ? 30 : 8), h = grande ? 34 : 18;
    if (!grande && (x1-x0 < w*.7 || y1-y0 < h*1.5)) return;
    var an = anillosComuna(c.c).map(function (r) { return r.map(function (p) { return mapa.latLngToContainerPoint(p); }); });
    var mejor = null, score = -Infinity;
    for (var y = Math.max(y0, h*.5 + 7); y < Math.min(y1, tam.y - h*.5 - 7); y += 6) {
      var cortes = [];
      an.forEach(function (r) {
        for (var i=0, j=r.length-1; i<r.length; j=i++) {
          var a=r[i], b=r[j];
          if ((a.y>y)!==(b.y>y)) cortes.push(a.x + (b.x-a.x)*(y-a.y)/(b.y-a.y));
        }
      });
      cortes.sort(function (a,b) { return a-b; });
      for (var k=0; k+1<cortes.length; k+=2) {
        var izq = Math.max(cortes[k],0), der = Math.min(cortes[k+1],tam.x);
        if (der <= izq || (!grande && der-izq < w*.97)) continue;
        var x = Math.max(w/2 + 7, Math.min((izq+der)*.5,tam.x-w/2-7));
        if (x < izq || x > der) continue;
        var rect = [x - w/2, y - h/2, x + w/2, y + h/2];
        if (ocupados.some(function (r) { return r[0]<rect[2]+5 && r[1]<rect[3]+5 && r[2]>rect[0]-5 && r[3]>rect[1]-5; })) continue;
        var s = Math.min(der-izq, w+60) - .95*Math.abs(medio-y) - .25*Math.abs(mx-x) + .3*Math.min(y - y0,y1-y);
        if (s > score) {
          score = s; mejor = {x:x, y:y, rect:rect, fuente:fuente};
        }
      }
    }
    return mejor;
  }
  function refrescarAtlas() {
    if (!mapa || !baseLocal) return;
    var local = esLocal(), tam = mapa.getSize(), b = mapa.getBounds(), visibles = [], quedan = {};
    var el = mapa.getContainer();
    el.classList.toggle('geo-local',local);
    var colores = ['#dee9e5','#e8efdd','#e3ebea','#d5e9e0','#efefdf','#d8e7e9','#e6eee8'];
    D.comunas.forEach(function (c) {
      var sel = c.c === E.comuna, r = cajaComuna(c.c);
      if ((!sel && !local) || !r || r[3]<b.getWest() || r[1]>b.getEast() || r[0]>b.getNorth() || r[2]<b.getSouth()) return;
      quedan[c.c]=true;
      var color = colores[(+c.c*17 + Math.floor(+c.c/10))%colores.length];
      var opt = {pane:'comunales', className:'geo-limite', smoothFactor:.4, interactive:!enModoAvanzado(),
        fill:local, fillColor:sel ? '#66cfbc' : color, fillOpacity:sel ? .74 : 1, opacity:1, weight:sel ? 2.7 : 1.75,
        color:sel ? (local ? '#00786e' : '#fff') : '#ffffff', dashArray:local ? null : '8 6'};
      if (!trazos[c.c]) {
        var pol = LF.polygon(anillosComuna(c.c), opt).addTo(baseLocal);
        trazos[c.c]=pol;
        var trazo = pol.getElement();
        if (trazo) {
          trazo.dataset.cut = c.c;
          var titulo = document.createElementNS('http://www.w3.org/2000/svg','title');
          titulo.textContent = c.n; trazo.appendChild(titulo);
        }
      } else trazos[c.c].setStyle(opt);
      if (trazos[c.c].getElement()) trazos[c.c].getElement().classList.toggle('geo-elegida',sel);
      visibles.push(c);
    });
    Object.keys(trazos).forEach(function (k) { if (!quedan[k]) { baseLocal.removeLayer(trazos[k]); delete trazos[k]; } });
    if (trazos[E.comuna]) trazos[E.comuna].bringToFront();
    // A escalas de techo el límite puede quedar fuera de la vista.
    // Una cuadrícula ligera muestra la escala y se desplaza con el mapa local.
    var panel = el.querySelector('.geo-cuadricula');
    if (panel) panel.remove();
    if (local && mapa.getZoom()>=15) {
      var metro = 1 / mapa.distance(mapa.containerPointToLatLng([0,0]),mapa.containerPointToLatLng([1,0]));
      var m = [1,2,5,10,20,50,100,200,500].find(function (k) { return k*metro > 34; }) || 500;
      var paso = m * metro;
      var grid = LF.DomUtil.create('div','geo-cuadricula',mapa.getPane('comunales'));
      var origen = mapa.containerPointToLayerPoint([0,0]), p=mapa.getPixelOrigin();
      LF.DomUtil.setPosition(grid,origen.subtract([tam.x,tam.y]));
      grid.style.width = (3*tam.x) + 'px'; grid.style.height = (3*tam.y) + 'px';
      grid.style.backgroundSize= paso + 'px ' + paso + 'px';
      grid.style.backgroundPosition = -((p.x+origen.x-tam.x)%paso) + 'px ' + -((p.y+origen.y-tam.y)%paso) + 'px';
    }
    nombresLocales.clearLayers();
    if ((!local && E.capa !== 'sat') || (enModoAvanzado() && (E.ubicacion || E.techos.some(techoDeComuna) || modoMapa || mapa.getZoom()>=15))) return;
    var ocupados = [];
    var cont = el.getBoundingClientRect();
    el.querySelectorAll('.leaflet-control').forEach(function (ctrl) {
      var r=ctrl.getBoundingClientRect();
      ocupados.push([r.left-cont.left,r.top-cont.top,r.right-cont.left,r.bottom-cont.top]);
    });
    visibles.sort(function (a,b) { return +(b.c===E.comuna) - +(a.c===E.comuna); });
    visibles.forEach(function (c) {
      var sel = c.c===E.comuna, pos=sitioNombre(c,sel,ocupados,tam);
      if (!pos) return;
      ocupados.push(pos.rect);
      LF.marker(mapa.containerPointToLatLng([pos.x,pos.y]),{pane:'rotulos',interactive:false,keyboard:false,
        icon:LF.divIcon({className:'geo-label',iconSize:[0,0], html:'<span style="font-size:' + pos.fuente + 'px" class="' + (sel ? 'geo-destacado':'geo-vecina') + '">' + esc(c.n) + '</span>'})}).addTo(nombresLocales);
    });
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
    nombresLocales.clearLayers();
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
        return 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=0&limit=8&countrycodes=cl&accept-language=' + E.idioma + '&q=' + encodeURIComponent(q) +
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
      busqueda.n++;
      if (boton) boton.disabled=false;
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
      if (n!==busqueda.n) return;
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
    nombresLocales.clearLayers();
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
    if (!silencioso) { actualizarEstadoMapa(); refrescarAtlas(); }
  }
  function teclaMapa(ev) {
    if (!modoMapa) return;
    var tag = (ev.target.tagName || '').toLowerCase(), campo = tag === 'input' || tag === 'select' || tag === 'textarea';
    if (ev.key === 'Escape') { salirModo(); ev.preventDefault(); }
    else if (modoMapa === 'dibujar' && ev.key === 'Enter' && !campo && tag !== 'button') { terminarDibujo(); ev.preventDefault(); }
    else if (modoMapa === 'dibujar' && ev.key === 'Backspace' && !campo) { deshacerPunto(); ev.preventDefault(); }
  }
  function clicMapa(ev) {
    if (!enModoAvanzado()) {
      var r = comunaEnPunto(ev.latlng.lat, ev.latlng.lng);
      if (r && r.tipo === 'dentro' && r.c !== E.comuna) {
        E.region = comunaPorCodigo(r.c).r;
        cambiarComunaDesdeLista(r.c);
        anunciar(t('geo_seleccion') + ', ' + comunaActual().n);
      }
      return;
    }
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
      var color = seCruza(r) ? C.rojo : techoDeComuna(r) ? C.sol : '#637483';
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
  function sincronizarAreaImportada() {
    var marcada = E.areaDibujo, manual = E.area;
    var tot = areaTechos().tot;
    E.areaDibujo = tot > 0 ? Math.round(tot) : null;
    if (marcada != null && marcada === manual) {
      E.area = E.areaDibujo != null ? E.areaDibujo :
        (Number.isFinite(E.areaManual) && E.areaManual >= 0 ? E.areaManual : 1500);
    }
  }
  function restaurarAreaManual() {
    if (E.areaDibujo != null && E.area === E.areaDibujo) {
      E.area = Number.isFinite(E.areaManual) && E.areaManual >= 0 ? E.areaManual : 1500;
      invalidar();
    }
  }
  function actualizarArea() {
    if (!enModoAvanzado()) return;
    var a = areaTechos();
    if (a.tot > 0) {
      if (E.areaDibujo == null || E.area !== E.areaDibujo) E.areaManual = E.area;
      var v = Math.round(a.tot);
      E.areaDibujo = v;
      if (E.area !== v) { E.area = v; invalidar(); }
    } else {
      restaurarAreaManual();
      E.areaDibujo = null;
    }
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
    verificarTechos();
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
      if (n>=3) msj += ' ' + (seCruza(dibujo.pts) ? t('geo_cruce_previo') : t('geo_previa') + ' · ' + num(areaAnillo(dibujo.pts),1) + ' m²');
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

