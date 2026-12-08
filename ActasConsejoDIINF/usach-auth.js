/*
 * usach-auth.js
 * Login con cuenta institucional Google Workspace (@usach.cl) para apps estáticas.
 * Sin registro de cuentas: la persona entra con su correo USACH y el módulo
 * valida que el token de Google venga del dominio institucional.
 *
 * Uso mínimo (antes de </body>):
 *
 *   <script>
 *     window.USACH_AUTH_CONFIG = {
 *       clientId: 'TU_CLIENT_ID.apps.googleusercontent.com',
 *       appName: 'Mi aplicación'
 *     };
 *   </script>
 *   <script src="usach-auth.js"></script>
 *
 * Modos de acceso (allowedDomains):
 *   ['usach.cl']              solo cuentas Workspace usach.cl (default)
 *   ['usach.cl', 'gmail.com'] institucionales y Gmail
 *   null                      cualquier cuenta de Google
 *   []                        solo los correos listados en allowedEmails
 *
 * API pública:
 *   UsachAuth.getUser()             -> objeto usuario o null
 *   UsachAuth.isAuthenticated()     -> boolean
 *   UsachAuth.ready(cb)             -> ejecuta cb(user) cuando hay sesión válida
 *   UsachAuth.logout()              -> cierra sesión y recarga
 *   UsachAuth.reautenticar(msg, cb) -> vuelve a pedir el ingreso sin recargar;
 *                                      cb(user, credential) al terminar
 *   UsachAuth.mountUserBadge(el)    -> pinta avatar + nombre + botón salir
 *
 * Importante: la validación de este archivo es solo para dar aviso rápido en
 * pantalla. Quien protege los datos es el servidor, que vuelve a validar el
 * token de Google (en esta app, api.php?action=login).
 *
 * Requiere servirse por http(s), no file://, y conexión a accounts.google.com.
 */
(function () {
  'use strict';

  /* ---------- Configuración ---------- */

  var cfg = Object.assign({
    clientId: '',
    allowedDomains: ['usach.cl'],   // ver modos en el encabezado; null = cualquier cuenta Google
    allowedEmails: [],              // correos exactos que siempre entran, ej: ['colega@gmail.com']
    lang: null,                 // 'es' | 'en' | 'pt'; autodetecta si es null
    sessionHours: 8,            // duración de la sesión local en horas
    appName: document.title || 'Aplicación',
    storageKey: 'usachAuth.session',
    onLogin: null,              // function(user, credential) credential es null si la sesión venía guardada
    onLogout: null,             // function()
    logo: ''                    // imagen (URL o data:) que se muestra arriba de la tarjeta
  }, window.USACH_AUTH_CONFIG || {});

  var lang = (cfg.lang || (navigator.language || 'es').slice(0, 2)).toLowerCase();
  if (['es', 'en', 'pt'].indexOf(lang) === -1) lang = 'es';

  var I18N = {
    es: {
      title: 'Acceso institucional',
      subtitle: 'Inicia sesión con tu cuenta USACH',
      hintDomains: 'Solo cuentas {domains}',
      hintAny: 'Cualquier cuenta de Google',
      hintEmails: 'Solo cuentas autorizadas',
      errDomain: 'Esa cuenta no tiene acceso a esta aplicación. Prueba con otra cuenta de Google.',
      errToken: 'No se pudo validar la sesión. Intenta de nuevo.',
      errConfig: 'Falta el Client ID de Google (googleClientId en APP_CONFIG, dentro de index.html).',
      errNetwork: 'No se pudo cargar Google Sign-In. Revisa tu conexión.',
      logout: 'Cerrar sesión',
      footer: 'Universidad de Santiago de Chile'
    },
    en: {
      title: 'Institutional access',
      subtitle: 'Sign in with your USACH account',
      hintDomains: 'Only {domains} accounts',
      hintAny: 'Any Google account',
      hintEmails: 'Only authorized accounts',
      errDomain: 'That account does not have access to this app. Try another Google account.',
      errToken: 'The session could not be validated. Try again.',
      errConfig: 'The Google Client ID is missing (googleClientId in APP_CONFIG, inside index.html).',
      errNetwork: 'Could not load Google Sign-In. Check your connection.',
      logout: 'Sign out',
      footer: 'Universidad de Santiago de Chile'
    },
    pt: {
      title: 'Acesso institucional',
      subtitle: 'Entre com sua conta USACH',
      hintDomains: 'Apenas contas {domains}',
      hintAny: 'Qualquer conta do Google',
      hintEmails: 'Apenas contas autorizadas',
      errDomain: 'Essa conta não tem acesso a este aplicativo. Tente outra conta do Google.',
      errToken: 'Não foi possível validar a sessão. Tente novamente.',
      errConfig: 'Falta o Client ID do Google (googleClientId em APP_CONFIG, dentro de index.html).',
      errNetwork: 'Não foi possível carregar o Google Sign-In. Verifique sua conexão.',
      logout: 'Sair',
      footer: 'Universidad de Santiago de Chile'
    }
  };
  var T = I18N[lang];
  var GSI_LOCALE = { es: 'es-419', en: 'en', pt: 'pt-BR' }[lang];

  function hintText() {
    if (cfg.allowedDomains == null || cfg.allowedDomains === '*') return T.hintAny;
    if (!cfg.allowedDomains.length) return T.hintEmails;
    var list = cfg.allowedDomains.map(function (d) { return '@' + d; }).join(', ');
    return T.hintDomains.replace('{domains}', list);
  }

  var currentUser = null;
  var readyQueue = [];

  /* ---------- Utilidades ---------- */

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function decodeJwtPayload(token) {
    try {
      var b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      var json = decodeURIComponent(atob(b64).split('').map(function (c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  }

  var CONSUMER_DOMAINS = ['gmail.com', 'googlemail.com'];

  function matchesDomain(d, a) {
    d = String(d || '').toLowerCase();
    a = String(a || '').toLowerCase();
    return d === a || d.slice(-(a.length + 1)) === '.' + a;
  }

  // Decide si la cuenta {email, hd} puede entrar según allowedEmails y allowedDomains.
  function accountAllowed(acc) {
    var email = String((acc && acc.email) || '').toLowerCase();
    if (!email) return false;
    if ((cfg.allowedEmails || []).some(function (e) { return String(e).toLowerCase() === email; })) return true;
    if (cfg.allowedDomains == null || cfg.allowedDomains === '*') return true;   // cualquier cuenta Google
    var emailDomain = email.split('@')[1] || '';
    return cfg.allowedDomains.some(function (a) {
      if (!matchesDomain(emailDomain, a)) return false;
      // Gmail y otros dominios de consumidor no traen claim hd
      if (CONSUMER_DOMAINS.indexOf(String(a).toLowerCase()) !== -1) return true;
      // Dominios Workspace: exigir además el claim hd
      return matchesDomain(acc.hd, a);
    });
  }

  // Validación en el navegador del ID token de Google.
  // Devuelve null si está ok, o la clave del mensaje de error.
  function validatePayload(p) {
    if (!p || typeof p !== 'object') return 'errToken';
    if (p.aud !== cfg.clientId) return 'errToken';
    if (p.iss !== 'https://accounts.google.com' && p.iss !== 'accounts.google.com') return 'errToken';
    if (!p.exp || p.exp * 1000 < Date.now()) return 'errToken';
    if (!p.email || p.email_verified !== true) return 'errToken';
    if (!accountAllowed({ email: p.email, hd: p.hd })) return 'errDomain';
    return null;
  }

  /* ---------- Sesión local ---------- */

  function saveSession(user) {
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify({
        user: user,
        exp: Date.now() + cfg.sessionHours * 3600 * 1000
      }));
    } catch (e) { /* modo privado sin storage: la sesión dura solo la página */ }
  }

  function readSession() {
    try {
      var raw = localStorage.getItem(cfg.storageKey);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.user || !s.exp || s.exp < Date.now()) return null;
      if (!accountAllowed(s.user)) return null;
      return s.user;
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    try { localStorage.removeItem(cfg.storageKey); } catch (e) {}
  }

  /* ---------- UI: overlay de login ---------- */

  var STYLE = '' +
    '#ua-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;' +
      'justify-content:center;padding:16px;background:#EEF2F3;' +
      'font-family:var(--sans,"Atkinson Hyperlegible Next",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Ubuntu,sans-serif);}' +
    '#ua-overlay *{box-sizing:border-box;margin:0;}' +
    '#ua-overlay .ua-card{width:min(400px,100%);background:#fff;border-radius:12px;overflow:hidden;' +
      'border:1px solid #D6DEE1;box-shadow:0 18px 48px rgba(20,48,52,.12);}' +
    '#ua-overlay .ua-bar{height:5px;background:linear-gradient(90deg,#00A499 0%,#00A499 62%,#EA7600 62%,#EA7600 100%);}' +
    '#ua-overlay .ua-body{padding:28px 30px 22px;text-align:center;}' +
    '#ua-overlay .ua-logo{display:block;width:200px;max-width:70%;height:auto;margin:0 auto 18px;}' +
    '#ua-overlay .ua-app{font-size:15px;font-weight:700;color:#00756D;margin-bottom:6px;}' +
    '#ua-overlay .ua-title{font-size:23px;font-weight:800;color:#22303A;margin-bottom:6px;}' +
    '#ua-overlay .ua-sub{font-size:15px;color:#4F5B66;margin-bottom:22px;line-height:1.45;}' +
    '#ua-overlay .ua-msg{display:block;background:#E6F5F3;color:#0E4F4A;font-size:14px;line-height:1.45;' +
      'border-radius:8px;padding:10px 12px;margin-bottom:16px;text-align:left;}' +
    '#ua-overlay .ua-msg[hidden]{display:none;}' +
    '#ua-overlay #ua-btn{display:flex;justify-content:center;min-height:44px;margin-bottom:14px;}' +
    '#ua-overlay .ua-error{display:block;background:#FDECEA;color:#B3261E;font-size:14px;line-height:1.45;' +
      'border-radius:8px;padding:10px 12px;margin-bottom:14px;text-align:left;}' +
    '#ua-overlay .ua-error[hidden]{display:none;}' +
    '#ua-overlay .ua-hint{font-size:13.5px;color:#5A6672;}' +
    '#ua-overlay .ua-foot{font-size:13px;color:#5A6672;text-align:center;padding:12px 20px 16px;border-top:1px solid #E6ECEE;}' +
    '.ua-badge{display:inline-flex;align-items:center;gap:8px;font-family:inherit;}' +
    '.ua-badge img{width:28px;height:28px;border-radius:50%;display:block;}' +
    '.ua-badge .ua-name{font-size:13px;font-weight:600;color:inherit;}' +
    '.ua-badge button{font:inherit;font-size:12px;padding:5px 10px;border-radius:8px;cursor:pointer;' +
      'border:1px solid currentColor;background:transparent;color:inherit;opacity:.85;}' +
    '.ua-badge button:hover{opacity:1;}';

  var overlayEl = null;
  var prevOverflow = '';

  function injectStyle() {
    if (document.getElementById('ua-style')) return;
    var st = document.createElement('style');
    st.id = 'ua-style';
    st.textContent = STYLE;
    document.head.appendChild(st);
  }

  function showOverlay() {
    injectStyle();
    if (!overlayEl) {
      overlayEl = document.createElement('div');
      overlayEl.id = 'ua-overlay';
      overlayEl.innerHTML =
        '<div class="ua-card">' +
          '<div class="ua-bar"></div>' +
          '<div class="ua-body">' +
            (cfg.logo ? '<img class="ua-logo" src="' + escapeHtml(cfg.logo) + '" alt="">' : '') +
            '<div class="ua-app">' + escapeHtml(cfg.appName) + '</div>' +
            '<h1 class="ua-title">' + escapeHtml(T.title) + '</h1>' +
            '<p class="ua-sub">' + escapeHtml(T.subtitle) + '</p>' +
            '<div id="ua-msg" class="ua-msg" hidden></div>' +
            '<div id="ua-btn"></div>' +
            '<div id="ua-error" class="ua-error" hidden></div>' +
            '<p class="ua-hint">' + escapeHtml(hintText()) + '</p>' +
          '</div>' +
          '<div class="ua-foot">' + escapeHtml(T.footer) + '</div>' +
        '</div>';
      document.body.appendChild(overlayEl);
    }
    overlayEl.style.display = 'flex';
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }

  function hideOverlay() {
    if (overlayEl) overlayEl.style.display = 'none';
    document.body.style.overflow = prevOverflow;
  }

  function showError(key) {
    var el = document.getElementById('ua-error');
    if (el) {
      el.textContent = T[key] || T.errToken;
      el.hidden = false;
    }
  }

  /* ---------- Google Identity Services ---------- */

  function loadGsi() {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      initGsi();
      return;
    }
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = initGsi;
    s.onerror = function () { showError('errNetwork'); };
    document.head.appendChild(s);
  }

  function initGsi() {
    try {
      var opts = {
        client_id: cfg.clientId,
        callback: handleCredential,
        auto_select: false,
        itp_support: true
      };
      // Sugerencia de dominio para el selector de cuentas; la validación real es validatePayload.
      if (Array.isArray(cfg.allowedDomains) && cfg.allowedDomains.length === 1 &&
          CONSUMER_DOMAINS.indexOf(String(cfg.allowedDomains[0]).toLowerCase()) === -1) {
        opts.hd = cfg.allowedDomains[0];
      }
      google.accounts.id.initialize(opts);
      google.accounts.id.renderButton(document.getElementById('ua-btn'), {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        logo_alignment: 'left',
        width: 280,
        locale: GSI_LOCALE
      });
    } catch (e) {
      showError('errToken');
    }
  }

  var reauthCb = null;   // si está puesto, el ingreso vuelve a quien lo pidió y no recarga nada

  function handleCredential(response) {
    var payload = decodeJwtPayload(response && response.credential);
    var err = validatePayload(payload);
    if (err) {
      try { google.accounts.id.disableAutoSelect(); } catch (e) {}
      showError(err);
      return;
    }
    var user = {
      email: payload.email,
      name: payload.name || payload.email,
      givenName: payload.given_name || '',
      picture: payload.picture || '',
      hd: payload.hd,
      sub: payload.sub
    };
    saveSession(user);
    currentUser = user;
    hideOverlay();
    if (reauthCb) {
      var cb = reauthCb; reauthCb = null;
      try { cb(user, response.credential); } catch (e) { console.error(e); }
      return;
    }
    fireReady(user, response.credential);
  }

  /* ---------- Ciclo de vida ---------- */

  function fireReady(user, credential) {
    if (typeof cfg.onLogin === 'function') {
      try { cfg.onLogin(user, credential || null); } catch (e) { console.error(e); }
    }
    while (readyQueue.length) {
      var fn = readyQueue.shift();
      try { fn(user); } catch (e) { console.error(e); }
    }
  }

  function boot() {
    if (!cfg.clientId) {
      showOverlay();
      showError('errConfig');
      console.error('[usach-auth] ' + T.errConfig);
      return;
    }
    var user = readSession();
    if (user) {
      currentUser = user;
      fireReady(user, null);
      return;
    }
    showOverlay();
    loadGsi();
  }

  /* ---------- API pública ---------- */

  window.UsachAuth = {
    getUser: function () { return currentUser; },
    isAuthenticated: function () { return !!currentUser; },
    ready: function (cb) {
      if (typeof cb !== 'function') return;
      if (currentUser) setTimeout(function () { cb(currentUser); }, 0);
      else readyQueue.push(cb);
    },
    logout: function () {
      clearSession();
      try { google.accounts.id.disableAutoSelect(); } catch (e) {}
      if (typeof cfg.onLogout === 'function') {
        try { cfg.onLogout(); } catch (e) { console.error(e); }
      }
      location.reload();
    },
    reautenticar: function (mensaje, cb) {
      clearSession();
      reauthCb = typeof cb === 'function' ? cb : null;
      showOverlay();
      var m = document.getElementById('ua-msg');
      if (m) { m.textContent = mensaje || ''; m.hidden = !mensaje; }
      var e = document.getElementById('ua-error'); if (e) e.hidden = true;
      loadGsi();
    },
    mountUserBadge: function (target) {
      var el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el || !currentUser) return;
      injectStyle();
      el.innerHTML =
        '<span class="ua-badge">' +
          (currentUser.picture
            ? '<img src="' + escapeHtml(currentUser.picture) + '" alt="" referrerpolicy="no-referrer">'
            : '') +
          '<span class="ua-name">' + escapeHtml(currentUser.name) + '</span>' +
          '<button type="button" id="ua-logout">' + escapeHtml(T.logout) + '</button>' +
        '</span>';
      el.querySelector('#ua-logout').addEventListener('click', window.UsachAuth.logout);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
