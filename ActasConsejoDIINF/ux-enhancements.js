/* ========================================================================
   Actas DIINF: mejoras de usabilidad
   Búsqueda predictiva, comandos, navegación adaptable y estados visibles.
   ======================================================================== */
(function () {
  "use strict";

  var ICONS = {
    search: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>',
    panel: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    acta: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 3h8l4 4v14H7z"/><path d="M15 3v5h5M10 12h6M10 16h6"/></svg>',
    plus: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    vote: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 11V4h10v7M4 11h16v9H4z"/><path d="m9.5 7 1.7 1.7L15 5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>'
  };

  var shellEnhanced = false;
  var viewObserver = null;
  var saveTimer = null;
  var commandIndex = 0;
  var quickCache = { signature: "", rows: [] };
  var quickTimer = null;

  function appStore() {
    return window.__ActasApp && window.__ActasApp.Store;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function fmtDate(s) {
    if (!s) return "Sin fecha";
    try { return new Date(s + "T12:00:00").toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" }); }
    catch (e) { return s; }
  }
  /* El mismo título que usa la app en todas partes. */
  function titleOf(a) {
    return "Acta N° " + (a.numero || "-") + "/" + ((a.fecha || "").slice(0, 4) || a.anio || "");
  }
  function tipoOf(a) { return a && a.tipo === "extraordinario" ? "Extraordinaria" : "Ordinaria"; }
  function go(hash) {
    if (window.__ActasApp && window.__ActasApp.Router) window.__ActasApp.Router.go(hash);
    else location.hash = hash;
  }

  function wrapNavLabels() {
    document.querySelectorAll("nav.menu a").forEach(function (a) {
      if (a.querySelector(".nav-label")) return;
      var nodes = Array.prototype.slice.call(a.childNodes).filter(function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      nodes.forEach(function (n) {
        var span = document.createElement("span");
        span.className = "nav-label";
        span.textContent = n.textContent.trim();
        a.replaceChild(span, n);
      });
      a.setAttribute("title", (a.querySelector(".nav-label") || {}).textContent || "");
    });
  }

  function updateNavCounts() {
    var store = appStore();
    if (!store) return;
    var actas = store.getActas ? store.getActas() : [];
    var counts = {
      "#/actas": actas.length,
      "#/votaciones": actas.reduce(function (n, a) {
        function walk(puntos) {
          (puntos || []).forEach(function (p) {
            if (p.votos && ((+p.votos.aFavor || 0) + (+p.votos.enContra || 0) + (+p.votos.abstenciones || 0) > 0)) n++;
            walk(p.subpuntos);
          });
        }
        walk(a.puntos); return n;
      }, 0)
    };
    Object.keys(counts).forEach(function (hash) {
      var a = document.querySelector('nav.menu a[data-nav="' + hash + '"]');
      if (!a) return;
      var b = a.querySelector(".nav-count");
      if (!b) { b = document.createElement("span"); b.className = "nav-count"; a.appendChild(b); }
      b.textContent = counts[hash];
      b.setAttribute("aria-label", counts[hash] + " elementos");
    });
  }

  function addShellUtilities() {
    if (shellEnhanced || !document.querySelector(".app")) return;
    shellEnhanced = true;
    document.body.insertAdjacentHTML("afterbegin", '<a class="skip-link" href="#view">Saltar al contenido</a>');

    var side = document.getElementById("side");
    if (side) {
      side.insertAdjacentHTML("beforeend", '<button class="side-collapse" type="button" aria-label="Contraer navegación" title="Contraer navegación">' + ICONS.chevron + '</button>');
      var collapse = side.querySelector(".side-collapse");
      var stored = false;
      try { stored = localStorage.getItem("actas-nav-collapsed") === "1"; } catch (e) {}
      if (stored && matchMedia("(min-width:901px)").matches) document.body.classList.add("nav-collapsed");
      collapse.addEventListener("click", function () {
        document.body.classList.toggle("nav-collapsed");
        try { localStorage.setItem("actas-nav-collapsed", document.body.classList.contains("nav-collapsed") ? "1" : "0"); } catch (e) {}
        collapse.setAttribute("aria-label", document.body.classList.contains("nav-collapsed") ? "Expandir navegación" : "Contraer navegación");
      });
    }

    document.body.insertAdjacentHTML("beforeend", '<div class="side-backdrop" aria-hidden="true"></div>');
    var backdrop = document.querySelector(".side-backdrop");
    var toggle = document.getElementById("mtoggle");
    function closeSide() {
      if (side) side.classList.remove("open");
      backdrop.classList.remove("open");
    }
    if (toggle) toggle.addEventListener("click", function () { setTimeout(function () { backdrop.classList.toggle("open", side && side.classList.contains("open")); }, 0); });
    backdrop.addEventListener("click", closeSide);
    document.querySelectorAll("nav.menu a").forEach(function (a) { a.addEventListener("click", closeSide); });

    /* El estado de guardado lo muestra solo la app (#disk-status), que sabe de
       verdad si el servidor guardó. Aquí había un segundo aviso que decía
       "Datos guardados" con solo escribir, aunque el guardado fallara. */

    setupQuickSearch();
    setupCommandPalette();
    setupMobileNav();
    wrapNavLabels();
    updateNavCounts();
    observeView();
  }

  function setupQuickSearch() {
    var input = document.getElementById("quicksearch");
    if (!input || input.dataset.uxReady) return;
    input.dataset.uxReady = "1";
    input.placeholder = "Buscar actas, temas o personas";
    input.setAttribute("aria-label", "Buscar en todas las actas");
    input.setAttribute("aria-expanded", "false");
    input.parentNode.insertAdjacentHTML("beforeend", '<div class="quick-results" id="quick-results" hidden></div>');
    var box = document.getElementById("quick-results");
    var active = -1;

    function results(q) {
      var store = appStore();
      var actas = store && store.getActas ? store.getActas() : [];
      var signature = actas.length + "|" + actas.reduce(function (m, a) { return Math.max(m, +a.updatedAt || 0); }, 0);
      if (quickCache.signature !== signature) {
        quickCache.signature = signature;
        quickCache.rows = actas.map(function (a) {
          var pts = [];
          function walk(list) { (list || []).forEach(function (p) { pts.push((p.titulo || "") + " " + (p.contenido || "") + " " + (p.acuerdo || "")); walk(p.subpuntos); }); }
          walk(a.puntos);
          return { a: a, title: norm(titleOf(a)), tags: norm((a.etiquetas || []).join(" ")), all: norm([titleOf(a), a.fecha, a.preside, a.secretario, (a.etiquetas || []).join(" "), pts.join(" "), (a.asistentes || []).map(function (x) { return x.nombre; }).join(" ")].join(" ")) };
        });
      }
      var n = norm(q);
      if (!n) return actas.slice().sort(function (a, b) { return String(b.fecha).localeCompare(String(a.fecha)); }).slice(0, 5);
      return quickCache.rows.map(function (x) {
        var score = x.title.indexOf(n) >= 0 ? 0 : x.tags.indexOf(n) >= 0 ? 1 : x.all.indexOf(n) >= 0 ? 2 : 9;
        return { a: x.a, score: score };
      }).filter(function (x) { return x.score < 9; }).sort(function (x, y) { return x.score - y.score || String(y.a.fecha).localeCompare(String(x.a.fecha)); }).slice(0, 7).map(function (x) { return x.a; });
    }
    function draw() {
      var q = input.value.trim();
      var list = results(q);
      active = -1;
      box.innerHTML = '<div class="qr-head">' + (q ? "Resultados" : "Actas recientes") + '</div>' + (list.length ? list.map(function (a, i) {
        var tags = (a.etiquetas || []).slice(0, 2).join(", ");
        return '<button class="qr-item" type="button" data-quick="' + esc(a.id) + '" data-qi="' + i + '"><span class="qr-icon">' + ICONS.acta + '</span><span class="qr-copy"><b>' + esc(titleOf(a)) + '</b><small>' + esc(fmtDate(a.fecha) + ", " + tipoOf(a).toLowerCase() + (tags ? ". " + tags : "")) + '</small></span></button>';
      }).join("") : '<div class="qr-empty">No encontré coincidencias. Prueba con una fecha, persona o tema.</div>') + (q ? '<button class="qr-item" type="button" data-all-search="1"><span class="qr-icon">' + ICONS.search + '</span><span class="qr-copy"><b>Ver búsqueda completa</b><small>Usar filtros y el asistente</small></span></button>' : '');
      box.hidden = false;
      input.setAttribute("aria-expanded", "true");
      box.querySelectorAll("[data-quick]").forEach(function (b) { b.addEventListener("click", function () { go("#/acta/" + b.dataset.quick); close(); }); });
      var all = box.querySelector("[data-all-search]");
      if (all) all.addEventListener("click", function () { go("#/buscar"); close(); });
    }
    function close() { box.hidden = true; input.setAttribute("aria-expanded", "false"); active = -1; }
    function mark() {
      var items = box.querySelectorAll("[data-quick]");
      items.forEach(function (x, i) { x.classList.toggle("active", i === active); });
      if (items[active]) items[active].scrollIntoView({ block: "nearest" });
    }
    input.addEventListener("input", function () { clearTimeout(quickTimer); quickTimer = setTimeout(draw, 90); });
    input.addEventListener("focus", draw);
    input.addEventListener("keydown", function (e) {
      var items = box.querySelectorAll("[data-quick]");
      if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(items.length - 1, active + 1); mark(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(0, active - 1); mark(); }
      else if (e.key === "Escape") { close(); input.blur(); }
      else if (e.key === "Enter" && active >= 0 && items[active]) { e.preventDefault(); e.stopImmediatePropagation(); items[active].click(); }
    }, true);
    document.addEventListener("click", function (e) { if (!input.parentNode.contains(e.target)) close(); });
  }

  function commandEntries(q) {
    var n = norm(q);
    var pages = [
      { title: "Panel", sub: "El libro de actas y lo que falta hacer", hash: "#/panel", icon: ICONS.panel, key: "panel indicadores tareas libro" },
      { title: "Todas las actas", sub: "Filtrar, ordenar y revisar sesiones", hash: "#/actas", icon: ICONS.acta, key: "actas sesiones" },
      { title: "Votaciones", sub: "Revisar acuerdos y resultados", hash: "#/votaciones", icon: ICONS.vote, key: "votaciones acuerdos" },
      { title: "Buscar y asistente", sub: "Buscar contenido dentro del archivo", hash: "#/buscar", icon: ICONS.search, key: "buscar asistente" }
    ];
    var admin = !!document.querySelector('nav.menu [data-nav="#/nueva"]');
    if (admin) {
      pages.unshift({ title: "Crear una nueva acta", sub: "Iniciar una sesión en borrador", hash: "#/nueva", icon: ICONS.plus, key: "nueva crear acta" });
      pages.push({ title: "Personas y grupos", sub: "La nómina y los grupos para convocar", hash: "#/personas", icon: ICONS.panel, key: "personas nomina grupos convocar claustro" });
    }
    if (document.querySelector('nav.menu [data-nav="#/admin"]')) pages.push({ title: "Administración", sub: "Usuarios, clave del Departamento y respaldos", hash: "#/admin", icon: ICONS.panel, key: "administracion usuarios clave respaldo" });
    var pageOut = pages.filter(function (x) { return !n || norm(x.title + " " + x.sub + " " + x.key).indexOf(n) >= 0; });
    var store = appStore();
    var actas = store && store.getActas ? store.getActas() : [];
    var actaOut = n ? actas.filter(function (a) {
      return norm([titleOf(a), a.fecha, (a.etiquetas || []).join(" "), a.preside, a.secretario].join(" ")).indexOf(n) >= 0;
    }).slice(0, 8).map(function (a) { return { title: titleOf(a), sub: fmtDate(a.fecha) + ", " + tipoOf(a).toLowerCase() + ((a.etiquetas || []).length ? ". " + a.etiquetas.slice(0, 2).join(", ") : ""), hash: "#/acta/" + a.id, icon: ICONS.acta }; }) : [];
    return pageOut.concat(actaOut).slice(0, 12);
  }

  function setupCommandPalette() {
    if (document.getElementById("command-overlay")) return;
    document.body.insertAdjacentHTML("beforeend",
      '<div class="command-overlay" id="command-overlay" hidden role="dialog" aria-modal="true" aria-label="Comandos rápidos">' +
        '<div class="command-box"><div class="command-search">' + ICONS.search + '<input id="command-input" autocomplete="off" placeholder="Escribe una acción, acta o tema"><span class="command-esc">Esc</span></div>' +
        '<div class="command-list" id="command-list"></div><div class="command-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Ctrl</kbd><kbd>K</kbd> comandos</span></div></div></div>');
    var overlay = document.getElementById("command-overlay");
    var input = document.getElementById("command-input");
    var list = document.getElementById("command-list");
    function draw() {
      var entries = commandEntries(input.value.trim());
      commandIndex = Math.max(0, Math.min(commandIndex, entries.length - 1));
      list.innerHTML = entries.length ? '<div class="qr-head">Acciones y resultados</div>' + entries.map(function (x, i) {
        return '<button class="qr-item' + (i === commandIndex ? " active" : "") + '" type="button" data-command="' + esc(x.hash) + '" data-ci="' + i + '"><span class="qr-icon">' + x.icon + '</span><span class="qr-copy"><b>' + esc(x.title) + '</b><small>' + esc(x.sub) + '</small></span></button>';
      }).join("") : '<div class="qr-empty">No hay resultados para esa búsqueda.</div>';
      list.querySelectorAll("[data-command]").forEach(function (b) { b.addEventListener("click", function () { go(b.dataset.command); close(); }); });
    }
    function open() { overlay.hidden = false; commandIndex = 0; input.value = ""; draw(); setTimeout(function () { input.focus(); }, 20); }
    function close() { overlay.hidden = true; }
    input.addEventListener("input", function () { commandIndex = 0; draw(); });
    input.addEventListener("keydown", function (e) {
      var items = list.querySelectorAll("[data-command]");
      if (e.key === "ArrowDown") { e.preventDefault(); commandIndex = Math.min(items.length - 1, commandIndex + 1); draw(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); commandIndex = Math.max(0, commandIndex - 1); draw(); }
      else if (e.key === "Enter" && items[commandIndex]) { e.preventDefault(); items[commandIndex].click(); }
      else if (e.key === "Escape") close();
    });
    overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) close(); });
    document.addEventListener("keydown", function (e) {
      var target = e.target;
      var typing = target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
      else if (!typing && e.key === "/") { e.preventDefault(); open(); }
      else if (e.key === "Escape") {
        if (!overlay.hidden) close();
        var side = document.getElementById("side"); if (side) side.classList.remove("open");
        var bd = document.querySelector(".side-backdrop"); if (bd) bd.classList.remove("open");
      }
      if (!typing && e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var admin = !!document.querySelector('nav.menu [data-nav="#/nueva"]');
        if (admin) { e.preventDefault(); go("#/nueva"); }
      }
    });
    window.ActasCommand = { open: open, close: close };
  }

  function setupMobileNav() {
    if (document.querySelector(".mobile-nav")) return;
    var admin = !!document.querySelector('nav.menu [data-nav="#/nueva"]');
    document.body.insertAdjacentHTML("beforeend", '<nav class="mobile-nav" aria-label="Navegación móvil">' +
      '<button data-mobile="#/panel">' + ICONS.panel + '<span>Panel</span></button>' +
      '<button data-mobile="#/actas">' + ICONS.acta + '<span>Actas</span></button>' +
      (admin ? '<button data-mobile="#/nueva">' + ICONS.plus + '<span>Nueva</span></button>' : '<button data-mobile="#/votaciones">' + ICONS.vote + '<span>Votos</span></button>') +
      '<button data-mobile="command">' + ICONS.search + '<span>Buscar</span></button></nav>');
    document.querySelectorAll("[data-mobile]").forEach(function (b) {
      b.addEventListener("click", function () { if (b.dataset.mobile === "command") window.ActasCommand.open(); else go(b.dataset.mobile); });
    });
    updateMobileNav();
  }

  function updateMobileNav() {
    var hash = location.hash.split("?")[0] || "#/panel";
    document.querySelectorAll("[data-mobile]").forEach(function (b) {
      var route = b.dataset.mobile;
      b.classList.toggle("active", route !== "command" && (hash === route || (route === "#/actas" && hash.indexOf("#/acta/") === 0)));
    });
  }

  function enhanceCurrentView() {
    if (!document.querySelector(".app")) return;
    wrapNavLabels(); updateNavCounts(); updateMobileNav();
    var view = document.getElementById("view");
    if (view) {
      view.querySelectorAll("button:not([aria-label]),a.btn:not([aria-label])").forEach(function (b) {
        var txt = (b.textContent || "").trim(); if (txt) b.setAttribute("aria-label", txt);
      });
    }
  }

  function observeView() {
    if (viewObserver) return;
    var view = document.getElementById("view");
    if (!view) return;
    viewObserver = new MutationObserver(function () { enhanceCurrentView(); });
    viewObserver.observe(view, { childList: true, subtree: true });
    window.addEventListener("hashchange", function () { updateMobileNav(); setTimeout(enhanceCurrentView, 20); });
    enhanceCurrentView();
  }

  function hookShell() {
    if (typeof window.renderShell !== "function" || window.renderShell.__uxHooked) return false;
    var original = window.renderShell;
    window.renderShell = function () {
      var result = original.apply(this, arguments);
      shellEnhanced = false;
      setTimeout(addShellUtilities, 0);
      return result;
    };
    window.renderShell.__uxHooked = true;
    return true;
  }

  /* La función vive en el mismo contexto global del script principal. En caso de
     que el navegador la exponga después, se intenta nuevamente al arrancar. */
  hookShell();
  document.addEventListener("DOMContentLoaded", function () {
    hookShell();
    var root = document.getElementById("root");
    if (root) {
      var rootObserver = new MutationObserver(function () { if (document.querySelector(".app")) addShellUtilities(); });
      rootObserver.observe(root, { childList: true, subtree: true });
    }
    if (document.querySelector(".app")) addShellUtilities();
  });
})();
