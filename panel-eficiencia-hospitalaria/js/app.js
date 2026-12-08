/* Panel de eficiencia hospitalaria. Sin dependencias: lee window.DATOS y window.TEXTOS. */
(function () {
  "use strict";
  var D = window.DATOS, HOSP = D.hospitales, POR_ID = {};
  HOSP.forEach(function (h) { POR_ID[h.id] = h; h.porAnio = {}; h.anios.forEach(function (r) { h.porAnio[r.a] = r; }); });
  var RES = {}; D.resumen.forEach(function (r) { RES[r.a] = r; });
  var ANIOS = D.anios, ULTIMO = ANIOS[ANIOS.length - 1];
  var COLOR = { marca: "#00A499", contexto: "#8A949B", banda: "#E3E8EB", eje: "#DCE3E7" };

  var est = { idioma: "es", anio: ULTIMO, hosp: null, graf: "ef", orden: "ef", sentido: -1 };
  var T = window.TEXTOS.es;
  try { var g = localStorage.getItem("panel_ef_idioma"); if (g === "en" || g === "es") est.idioma = g; } catch (e) {}

  /* ------------------------------------------------------------ utilidades */
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag), k;
    for (k in (attrs || {})) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "on") for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    }
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function svg(tag, attrs, hijos) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", tag), k;
    for (k in (attrs || {})) { if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    (hijos || []).forEach(function (h) { if (h) n.appendChild(h); });
    return n;
  }
  function num(x, dec) { return x === null || x === undefined ? "" : new Intl.NumberFormat(T.loc, { maximumFractionDigits: dec || 0, minimumFractionDigits: dec || 0 }).format(x); }
  function pc(x) { return x === null || x === undefined ? "" : Math.round(x * 100) + "%"; }
  function plata(mm) { return mm === null || mm === undefined ? "" : "$" + num(mm) + " " + T.millones; }
  function sinTilde(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function nombreCorto(h) { return h.nombre; }

  /* ------------------------------------------------------------ ruta */
  function leerRuta() {
    var p = new URLSearchParams(location.hash.replace(/^#/, ""));
    var h = parseInt(p.get("h"), 10), a = parseInt(p.get("a"), 10), g = p.get("g");
    est.hosp = POR_ID[h] ? h : null;
    if (ANIOS.indexOf(a) >= 0) est.anio = a;
    if (g && T.pestanas[g]) est.graf = g;
  }
  function escribirRuta(reemplazar) {
    var p = new URLSearchParams();
    if (est.hosp) p.set("h", est.hosp);
    p.set("a", est.anio);
    if (est.hosp && est.graf !== "ef") p.set("g", est.graf);
    var nuevo = "#" + p.toString();
    if (nuevo === location.hash) return;
    if (reemplazar) history.replaceState(null, "", nuevo); else history.pushState(null, "", nuevo);
  }
  function ir(cambios, reemplazar) {
    var cambiaVista = ("hosp" in cambios) && cambios.hosp !== est.hosp;
    for (var k in cambios) est[k] = cambios[k];
    escribirRuta(reemplazar); pintar();
    if (cambiaVista) { window.scrollTo(0, 0); document.getElementById("vista").focus({ preventScroll: true }); }
  }

  /* ------------------------------------------------------------ idioma y barra */
  function ponerIdioma() {
    T = window.TEXTOS[est.idioma];
    document.documentElement.lang = T.lang; document.title = T.tituloPagina;
    document.getElementById("t-titulo").textContent = T.titulo;
    document.getElementById("t-buscar-etq").textContent = T.buscarEtq;
    document.getElementById("buscar").placeholder = T.buscarPh;
    document.querySelectorAll(".idioma button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.idioma === est.idioma ? "true" : "false"); });
  }
  document.querySelectorAll(".idioma button").forEach(function (b) {
    b.addEventListener("click", function () {
      est.idioma = b.dataset.idioma; try { localStorage.setItem("panel_ef_idioma", est.idioma); } catch (e) {}
      ponerIdioma(); pintar();
    });
  });
  document.getElementById("ir-inicio").addEventListener("click", function (e) { e.preventDefault(); ir({ hosp: null }); });

  /* ------------------------------------------------------------ buscador */
  var inp = document.getElementById("buscar"), lista = document.getElementById("sugerencias"), activo = -1, hallados = [];
  var INDICE = HOSP.map(function (h) { return { h: h, t: sinTilde(h.nombre + " " + h.ss) }; });
  function cerrarLista() { lista.hidden = true; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); activo = -1; }
  function sugerir() {
    var q = sinTilde(inp.value.trim()); lista.textContent = "";
    if (!q) { cerrarLista(); return; }
    var pal = q.split(/\s+/);
    hallados = INDICE.filter(function (x) { return pal.every(function (p) { return x.t.indexOf(p) >= 0; }); }).slice(0, 12).map(function (x) { return x.h; });
    if (!hallados.length) lista.appendChild(el("li", { class: "nada", text: T.sinResultados }));
    hallados.forEach(function (h, i) {
      lista.appendChild(el("li", { role: "option", id: "sug-" + i, "aria-selected": "false", on: { mousedown: function (e) { e.preventDefault(); elegir(h); } } },
        [h.nombre, el("small", { text: T.ss(h.ss) })]));
    });
    lista.hidden = false; inp.setAttribute("aria-expanded", "true"); activo = -1;
  }
  function marcar(i) {
    var items = lista.querySelectorAll("[role=option]"); if (!items.length) return;
    activo = (i + items.length) % items.length;
    items.forEach(function (li, k) { li.setAttribute("aria-selected", k === activo ? "true" : "false"); });
    inp.setAttribute("aria-activedescendant", "sug-" + activo); items[activo].scrollIntoView({ block: "nearest" });
  }
  function elegir(h) { inp.value = ""; cerrarLista(); inp.blur(); ir({ hosp: h.id, graf: "ef" }); }
  inp.addEventListener("input", sugerir);
  inp.addEventListener("focus", function () { if (inp.value.trim()) sugerir(); });
  inp.addEventListener("blur", function () { setTimeout(cerrarLista, 120); });
  inp.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (lista.hidden) sugerir(); marcar(activo + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); marcar(activo - 1); }
    else if (e.key === "Enter") { if (hallados.length) { e.preventDefault(); elegir(hallados[Math.max(activo, 0)]); } }
    else if (e.key === "Escape") { cerrarLista(); }
  });

  /* ------------------------------------------------------------ piezas comunes */
  function filtroAnio() {
    var sel = el("select", { id: "sel-anio", on: { change: function () { ir({ anio: parseInt(sel.value, 10) }, true); document.getElementById("sel-anio").focus(); } } },
      ANIOS.slice().reverse().map(function (a) { return el("option", { value: a, selected: a === est.anio ? "selected" : null, text: String(a) }); }));
    return el("div", { class: "fila-filtro" }, [el("label", { for: "sel-anio", text: T.anio }), sel]);
  }
  function plegable(titulo, cuerpo, id) {
    return el("details", { id: id || null }, [el("summary", { text: titulo }), el("div", {}, cuerpo)]);
  }
  function plegMetodo() {
    return plegable(T.dMetodo, T.metodo.map(function (p) { return el("p", { text: p }); })
      .concat([el("p", {}, [el("strong", { text: T.limitesTit })]), el("ul", {}, T.limites.map(function (p) { return el("li", { text: p }); }))]), "det-metodo");
  }
  function plegFuentes() {
    return plegable(T.dFuentes, [el("p", { text: T.fuentesTxt }),
      el("ul", {}, T.fuentes.map(function (f) { return el("li", {}, [el("a", { href: f[1], rel: "noopener", target: "_blank", text: f[0] })]); })),
      el("p", {}, [el("a", { href: "data/eficiencia_hospital_anio.csv", download: "eficiencia_hospital_anio.csv", text: T.descargar })])], "det-fuentes");
  }
  function pie() { return el("p", { class: "pie", text: T.pie }); }

  /* ------------------------------------------------------------ vista de inicio */
  var COLS = [["nombre", "colHospital"], ["ss", "colSS"], ["ef", "colEf"], ["egr", "colEgr"], ["urg", "colUrg"], ["camas", "colCamas"]];
  function vistaInicio(v) {
    var a = est.anio, r = RES[a];
    v.appendChild(el("h1", { text: T.inicioH1 }));
    v.appendChild(el("p", { class: "sub", text: T.inicioSub }));
    v.appendChild(filtroAnio());
    v.appendChild(el("div", { class: "tarjeta" }, [el("p", { style: "margin:0;max-width:74ch", text: T.resumenAnio(a, r) })]));

    var filas = HOSP.filter(function (h) { return h.porAnio[a] && h.porAnio[a].ef !== null; }).map(function (h) { var x = h.porAnio[a]; return { h: h, nombre: h.nombre, ss: h.ss, ef: x.ef, egr: x.egr, urg: x.urg, camas: x.camas }; });
    var k = est.orden, s = est.sentido;
    filas.sort(function (p, q) {
      var A = p[k], B = q[k];
      if (typeof A === "string") return s * A.localeCompare(B, T.lang);
      if (A === null) return 1; if (B === null) return -1;
      return s * (A - B) || p.nombre.localeCompare(q.nombre, T.lang);
    });
    var thead = el("tr", {}, COLS.map(function (c) {
      var act = est.orden === c[0];
      return el("th", { scope: "col", "aria-sort": act ? (est.sentido > 0 ? "ascending" : "descending") : null }, [
        el("button", { type: "button", text: T[c[1]], on: { click: function () {
          var texto = c[0] === "nombre" || c[0] === "ss";
          ir({ orden: c[0], sentido: act ? -est.sentido : (texto ? 1 : -1) }, true);
          var b = document.querySelector('th[aria-sort] button'); if (b) b.focus();
        } } })]);
    }));
    var tbody = el("tbody", {}, filas.map(function (f) {
      return el("tr", { class: "fila-hosp", on: { click: function () { ir({ hosp: f.h.id, graf: "ef" }); } } }, [
        el("td", { class: "nombre" }, [el("button", { type: "button", class: "enlace-fila", text: f.nombre, on: { click: function (e) { e.stopPropagation(); ir({ hosp: f.h.id, graf: "ef" }); } } })]),
        el("td", { style: "text-align:left;white-space:normal", text: f.ss }),
        el("td", {}, [el("span", { class: "medidor", "aria-hidden": "true" }, [el("b", { style: "width:" + Math.round(f.ef * 100) + "%" })]), pc(f.ef)]),
        el("td", { text: num(f.egr) }), el("td", { text: f.urg === null ? (f.h.urgReg ? T.sinDato : T.sinUrg) : num(f.urg) }), el("td", { text: num(f.camas) })]);
    }));
    v.appendChild(el("div", { class: "tarjeta" }, [el("h2", { text: T.tablaTitulo(a) }),
      el("div", { class: "tabla-caja" }, [el("table", { id: "tabla-hosp" }, [el("thead", {}, [thead]), tbody])])]));

    var fuera = HOSP.filter(function (h) { return h.porAnio[a] && h.porAnio[a].ef === null; });
    v.appendChild(plegable(T.dFuera(a), fuera.length ? [el("p", { text: T.fueraTxt }), el("ul", {}, fuera.map(function (h) {
      return el("li", {}, [el("button", { type: "button", class: "enlace-fila", text: h.nombre, on: { click: function () { ir({ hosp: h.id, graf: "egr" }); } } }), ": " + (T.motivos[h.porAnio[a].motivo] || h.porAnio[a].motivo)]);
    }))] : [el("p", { text: T.fueraNada })], "det-fuera"));
    v.appendChild(plegMetodo()); v.appendChild(plegFuentes()); v.appendChild(pie());
  }

  /* ------------------------------------------------------------ vista de hospital */
  function veredicto(h, a) {
    var r = h.porAnio[a], res = RES[a], parr = [], cifra;
    if (!r || r.ef === null) {
      var m = r ? (T.motivos[r.motivo] || r.motivo) : T.sinDato;
      return el("div", { class: "tarjeta" }, [el("p", { class: "aviso", id: "veredicto", text: T.vSinDato(a, m) })]);
    }
    var ef = r.ef >= 0.9999;
    cifra = el("div", { class: "cifra" }, [pc(r.ef), el("small", { text: T.efEn(a) })]);
    parr.push(ef ? T.vEficiente(a, res.eficientes) : T.vNoEficiente(a, pc(r.ef), Math.round((r.phi - 1) * 100) + "%"));
    if (!ef) parr.push(T.vPuesto(r.puesto, r.n, pc(res.mediana)));
    var prim = h.anios.filter(function (x) { return x.ef !== null; })[0];
    if (prim && prim.a < a) {
      var d = Math.round(r.ef * 100) - Math.round(prim.ef * 100);
      parr.push(d >= 3 ? T.vSube(prim.a, pc(prim.ef), a, pc(r.ef)) : d <= -3 ? T.vBaja(prim.a, pc(prim.ef), a, pc(r.ef)) : T.vIgual(prim.a, a, pc(r.ef)));
    }
    if (r.camas !== null && r.camas < 30) parr.push(T.vChico(num(r.camas)));
    return el("div", { class: "tarjeta veredicto", id: "veredicto" }, [cifra, el("div", {}, parr.map(function (p) { return el("p", { text: p }); }))]);
  }
  function cifras(h, a) {
    var r = h.porAnio[a] || {};
    function item(t, v, det) { return el("div", {}, [el("dt", { text: t }), el("dd", {}, [v || T.sinDato, det ? el("small", { text: " " + det }) : null])]); }
    var hayGasto = r.gp !== null && r.gp !== undefined && r.gb !== null;
    return el("dl", { class: "cifras" }, [
      item(T.cEgresos, num(r.egr)),
      item(T.cUrg, r.urg === null || r.urg === undefined ? (h.urgReg ? "" : T.sinUrg) : num(r.urg)),
      item(T.cCamas, num(r.camas)),
      item(T.cGasto, hayGasto ? "$" + num(r.gp + r.gb) : "", hayGasto ? T.millones : null)]);
  }

  var SERIES = {
    ef: function (h) { return [{ nombre: T.leyHosp, color: COLOR.marca, pts: h.anios.filter(function (r) { return r.a >= 2016; }).map(function (r) { return { a: r.a, v: r.ef === null ? null : r.ef * 100 }; }) },
                               { nombre: T.leyMed, color: COLOR.contexto, contexto: true, pts: D.resumen.map(function (r) { return { a: r.a, v: r.mediana * 100 }; }) }]; },
    egr: function (h) { return [{ nombre: T.cEgresos, color: COLOR.marca, pts: h.anios.map(function (r) { return { a: r.a, v: r.egr }; }) }]; },
    urg: function (h) { return [{ nombre: T.cUrg, color: COLOR.marca, pts: h.anios.map(function (r) { return { a: r.a, v: r.urg }; }) }]; },
    camas: function (h) { return [{ nombre: T.cCamas, color: COLOR.marca, pts: h.anios.map(function (r) { return { a: r.a, v: r.camas }; }) }]; },
    gasto: function (h) { return [{ nombre: T.cGasto, color: COLOR.marca, pts: h.anios.filter(function (r) { return r.a >= 2016; }).map(function (r) { return { a: r.a, v: r.gp === null || r.gb === null ? null : r.gp + r.gb }; }) }]; }
  };
  function fmtGraf(g, v) { return g === "ef" ? Math.round(v) + "%" : g === "gasto" ? "$" + num(v) : g === "camas" ? num(v, v < 100 ? 1 : 0) : num(v); }

  function escalaBonita(max) {
    if (!(max > 0)) return { tope: 1, paso: 1 };
    var bruto = max / 4, pot = Math.pow(10, Math.floor(Math.log10(bruto))), f = bruto / pot;
    var paso = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pot;
    return { tope: Math.ceil(max / paso) * paso, paso: paso };
  }
  function compacto(v, tope) {
    if (tope >= 1e6) return num(v / 1e6, tope < 4e6 ? 1 : 0) + " M";
    if (tope >= 10000) return num(v / 1000, 0) + (T.lang === "es" ? " mil" : "K");
    return num(v, tope < 5 ? 1 : 0);
  }

  function grafico(g, h) {
    // el dibujo se hace al ancho real disponible, para que la letra no se achique en el celular
    var ancho = Math.min(860, Math.max(300, document.getElementById("vista").clientWidth - 46));
    var angosto = ancho < 560;
    var series = SERIES[g](h), W = ancho, H = angosto ? 250 : 330, m = { i: angosto ? 60 : 62, d: g === "gasto" ? (angosto ? 74 : 92) : (angosto ? 50 : 64), a: 18, b: 34 };
    var anios = series[0].pts.map(function (p) { return p.a; });
    var max = 0; series.forEach(function (s) { s.pts.forEach(function (p) { if (p.v !== null && p.v > max) max = p.v; }); });
    var esc = g === "ef" ? { tope: 100, paso: 25 } : escalaBonita(max);
    function X(a) { return m.i + (anios.length === 1 ? 0.5 : (anios.indexOf(a)) / (anios.length - 1)) * (W - m.i - m.d); }
    function Y(v) { return m.a + (1 - v / esc.tope) * (H - m.a - m.b); }
    var raiz = svg("svg", { class: "graf", viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group", "aria-label": T.gTitulo[g] });
    // rejilla y eje Y
    for (var t = 0; t <= esc.tope + 1e-9; t += esc.paso) {
      raiz.appendChild(svg("line", { class: "eje", x1: m.i, x2: W - m.d, y1: Y(t), y2: Y(t) }));
      raiz.appendChild(svg("text", { x: m.i - 10, y: Y(t) + 4.5, "text-anchor": "end", text: g === "ef" ? t + "%" : compacto(t, esc.tope) }));
    }
    anios.forEach(function (a, i) {
      if (angosto && (anios.length - 1 - i) % 2 !== 0) return;      // en pantallas angostas, un año por medio (siempre el último)
      raiz.appendChild(svg("text", { x: X(a), y: H - 10, "text-anchor": "middle", text: String(a) }));
    });
    // franja central (solo eficiencia)
    if (g === "ef") {
      var arr = D.resumen.map(function (r) { return X(r.a) + "," + Y(r.p75 * 100); }), aba = D.resumen.slice().reverse().map(function (r) { return X(r.a) + "," + Y(r.p25 * 100); });
      raiz.appendChild(svg("polygon", { points: arr.concat(aba).join(" "), fill: COLOR.banda }));
    }
    // líneas (el contexto primero, para que el hospital quede encima)
    series.slice().sort(function (p, q) { return (q.contexto ? 1 : 0) - (p.contexto ? 1 : 0); }).forEach(function (s) {
      var tramo = [], d = "";
      s.pts.forEach(function (p) { if (p.v === null) { tramo = []; return; } d += (tramo.length ? "L" : "M") + X(p.a).toFixed(1) + " " + Y(p.v).toFixed(1); tramo.push(p); });
      raiz.appendChild(svg("path", { d: d, fill: "none", stroke: s.color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
      if (!s.contexto) s.pts.forEach(function (p) { if (p.v !== null) raiz.appendChild(svg("circle", { cx: X(p.a), cy: Y(p.v), r: 4.5, fill: s.color, stroke: "#fff", "stroke-width": 2 })); });
    });
    // etiqueta directa: último valor del hospital y marca del año elegido
    var prin = series[0], validos = prin.pts.filter(function (p) { return p.v !== null; });
    if (validos.length) {
      var ult = validos[validos.length - 1];
      raiz.appendChild(svg("text", { class: "valor", x: X(ult.a) + 10, y: Y(ult.v) + 5, text: fmtGraf(g, ult.v) }));
    }
    var sel = prin.pts.filter(function (p) { return p.a === est.anio && p.v !== null; })[0];
    if (sel) raiz.appendChild(svg("circle", { cx: X(sel.a), cy: Y(sel.v), r: 8, fill: "none", stroke: "#1F2A33", "stroke-width": 1.5 }));
    // capa de lectura: una zona por año, con foco de teclado
    var guia = svg("line", { class: "eje", y1: m.a, y2: H - m.b, stroke: "#56636D", visibility: "hidden" }); raiz.appendChild(guia);
    var paso = anios.length > 1 ? (W - m.i - m.d) / (anios.length - 1) : W - m.i - m.d;
    anios.forEach(function (a) {
      var filas = series.map(function (s) { var p = s.pts.filter(function (x) { return x.a === a; })[0]; return { s: s, v: p ? p.v : null }; });
      var txt = filas.map(function (f) { return f.s.nombre + ": " + (f.v === null ? T.sinDato : fmtGraf(g, f.v)); }).join("; ");
      var z = svg("g", { class: "punto", tabindex: 0, role: "img", "aria-label": a + ". " + txt }, [
        svg("rect", { class: "zona", x: X(a) - paso / 2, y: m.a, width: paso, height: H - m.a - m.b })]);
      function mostrar(ev) {
        guia.setAttribute("x1", X(a)); guia.setAttribute("x2", X(a)); guia.setAttribute("visibility", "visible");
        var caja = raiz.getBoundingClientRect(), px = caja.left + X(a) / W * caja.width, py = ev && ev.clientY ? ev.clientY : caja.top + caja.height * 0.3;
        tip(String(a), filas.map(function (f) { return { color: f.s.color, valor: f.v === null ? T.sinDato : fmtGraf(g, f.v), nombre: f.s.nombre }; }), px, py);
      }
      function ocultar() { guia.setAttribute("visibility", "hidden"); tip(null); }
      z.addEventListener("pointermove", mostrar); z.addEventListener("pointerleave", ocultar);
      z.addEventListener("focus", function () { mostrar(null); }); z.addEventListener("blur", ocultar);
      z.addEventListener("click", function () { if (ANIOS.indexOf(a) >= 0 && a !== est.anio) { ocultar(); ir({ anio: a }, true); } });
      raiz.appendChild(z);
    });
    return raiz;
  }
  function tip(titulo, filas, x, y) {
    var t = document.getElementById("tip");
    if (titulo === null) { t.hidden = true; return; }
    t.textContent = ""; t.appendChild(el("span", { text: titulo }));
    filas.forEach(function (f) { t.appendChild(el("div", {}, [el("i", { style: "border-color:" + f.color }), el("b", { style: "display:inline", text: f.valor }), el("span", { style: "display:inline", text: " " + f.nombre })])); });
    t.hidden = false;
    var w = t.offsetWidth, hh = t.offsetHeight, izq = x + 14;
    if (izq + w > window.innerWidth - 8) izq = x - w - 14;
    t.style.left = Math.max(8, izq) + "px"; t.style.top = Math.max(8, Math.min(window.innerHeight - hh - 8, y - hh / 2)) + "px";
  }
  function tablaGraf(g, h) {
    var series = SERIES[g](h), anios = series[0].pts.map(function (p) { return p.a; });
    var cab = [T.tablaAnio].concat(series.map(function (s) { return s.nombre; }));
    if (g === "gasto") cab = [T.tablaAnio, T.cGasto, T.cGastoDet("", "").split(" · ")[0].trim(), T.cGastoDet("", "").split(" · ")[1].trim()];
    return el("table", {}, [el("thead", {}, [el("tr", {}, cab.map(function (c) { return el("th", { scope: "col", text: c }); }))]),
      el("tbody", {}, anios.map(function (a) {
        var celdas = series.map(function (s) { var p = s.pts.filter(function (x) { return x.a === a; })[0]; return el("td", { text: p && p.v !== null ? fmtGraf(g, p.v) : T.sinDato }); });
        if (g === "gasto") { var r = h.porAnio[a] || {}; celdas.push(el("td", { text: r.gp === null || r.gp === undefined ? T.sinDato : "$" + num(r.gp) })); celdas.push(el("td", { text: r.gb === null || r.gb === undefined ? T.sinDato : "$" + num(r.gb) })); }
        return el("tr", {}, [el("td", { text: String(a) })].concat(celdas));
      }))]);
  }
  function tarjetaGrafico(h) {
    var orden = ["ef", "egr", "urg", "camas", "gasto"], g = est.graf;
    var tabs = el("div", { class: "pestanas", role: "tablist", "aria-label": T.gTitulo.ef }, orden.map(function (k) {
      return el("button", { type: "button", role: "tab", id: "pes-" + k, "aria-selected": k === g ? "true" : "false", "aria-controls": "panel-graf", tabindex: k === g ? 0 : -1, text: T.pestanas[k],
        on: { click: function () { ir({ graf: k }, true); document.getElementById("pes-" + k).focus(); },
              keydown: function (e) {
                var i = orden.indexOf(k), n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? orden.length - 1 : null;
                if (n === null) return; e.preventDefault(); n = (n + orden.length) % orden.length;
                ir({ graf: orden[n] }, true); document.getElementById("pes-" + orden[n]).focus();
              } } });
    }));
    var ley = g === "ef" ? el("ul", { class: "leyenda" }, [
      el("li", {}, [el("i", { style: "border-color:" + COLOR.marca }), T.leyHosp]),
      el("li", {}, [el("i", { style: "border-color:" + COLOR.contexto }), T.leyMed]),
      el("li", {}, [el("i", { class: "banda", style: "background:" + COLOR.banda }), T.leyBanda])]) : null;
    var panel = el("div", { id: "panel-graf", role: "tabpanel", "aria-labelledby": "pes-" + g }, [
      el("p", { class: "graf-titulo", text: T.gTitulo[g] }), el("p", { class: "graf-nota", text: T.gNota[g] }), ley, grafico(g, h),
      el("details", { style: "margin:12px 0 0", id: "det-tabla" }, [el("summary", { text: T.verTabla }), el("div", { class: "tabla-caja" }, [tablaGraf(g, h)])])]);
    return el("div", { class: "tarjeta" }, [tabs, panel]);
  }
  function plegPares(h, a) {
    var r = h.porAnio[a], cuerpo;
    if (!r || r.ef === null) cuerpo = [el("p", { text: T.paresNo })];
    else if (r.ef >= 0.9999 || !r.ref.length) cuerpo = [el("p", { text: T.paresRef })];
    else cuerpo = [el("p", { text: T.paresTxt(a) }), el("ul", {}, r.ref.map(function (id) {
      var p = POR_ID[id], x = p.porAnio[a];
      return el("li", {}, [el("button", { type: "button", class: "enlace-fila", text: p.nombre, on: { click: function () { ir({ hosp: p.id }); } } }),
        " (" + num(x.camas) + " " + T.colCamas.toLowerCase() + ", " + num(x.egr) + " " + T.colEgr.toLowerCase() + ")"]);
    }))];
    return plegable(T.dPares, cuerpo, "det-pares");
  }
  function plegOtros(h) {
    var filas = h.anios.map(function (r) {
      return el("tr", {}, [el("td", { text: String(r.a) }), el("td", { text: r.ocup === null ? T.sinDato : num(r.ocup, 1) + "%" }),
        el("td", { text: r.estada === null ? T.sinDato : num(r.estada, 1) }), el("td", { text: r.grd === null ? T.sinDato : num(r.grd, 2) })]);
    });
    return plegable(T.dOtros, [el("div", { class: "tabla-caja" }, [el("table", {}, [
      el("thead", {}, [el("tr", {}, [T.tablaAnio, T.oOcup, T.oEstada, T.oGrd].map(function (c) { return el("th", { scope: "col", text: c }); }))]), el("tbody", {}, filas)])]),
      el("p", { style: "margin-top:10px", text: T.oGrdNota })], "det-otros");
  }
  function vistaHospital(v, h) {
    v.appendChild(el("button", { type: "button", class: "volver", text: T.volver, on: { click: function () { ir({ hosp: null }); } } }));
    v.appendChild(el("h1", { text: h.nombre }));
    v.appendChild(el("p", { class: "sub", text: T.ss(h.ss) + " · " + T.codigo(h.id) }));
    v.appendChild(filtroAnio());
    v.appendChild(veredicto(h, est.anio));
    v.appendChild(cifras(h, est.anio));
    v.appendChild(tarjetaGrafico(h));
    v.appendChild(plegPares(h, est.anio)); v.appendChild(plegOtros(h)); v.appendChild(plegMetodo()); v.appendChild(plegFuentes()); v.appendChild(pie());
  }

  /* ------------------------------------------------------------ pintar */
  function pintar() {
    var v = document.getElementById("vista"), abiertos = [];
    v.querySelectorAll("details[open]").forEach(function (d) { if (d.id) abiertos.push(d.id); });
    v.textContent = ""; tip(null);
    if (est.hosp) vistaHospital(v, POR_ID[est.hosp]); else vistaInicio(v);
    abiertos.forEach(function (id) { var d = document.getElementById(id); if (d) d.open = true; });
  }
  var anchoPrevio = window.innerWidth, espera = null;
  window.addEventListener("resize", function () {
    if (window.innerWidth === anchoPrevio) return; anchoPrevio = window.innerWidth;
    clearTimeout(espera); espera = setTimeout(function () { if (est.hosp && !document.activeElement.closest("#buscador")) pintar(); }, 150);
  });
  window.addEventListener("hashchange", function () { leerRuta(); pintar(); });
  window.addEventListener("popstate", function () { leerRuta(); pintar(); });
  window.addEventListener("beforeprint", function () { document.querySelectorAll("details").forEach(function (d) { d.dataset.estaba = d.open ? "1" : ""; d.open = true; }); });
  window.addEventListener("afterprint", function () { document.querySelectorAll("details").forEach(function (d) { d.open = d.dataset.estaba === "1"; }); });
  ponerIdioma(); leerRuta(); pintar();
})();
