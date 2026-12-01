/* INERZIA CLUB · aviso y configuración de cookies (LSSI-CE art. 22.2, RGPD y Guía de cookies de la AEPD).
   - Primera capa con tres opciones del mismo nivel: Aceptar, Rechazar y Configurar. Seguir navegando no es aceptar.
   - Nada que no sea técnico se carga sin permiso: Google Analytics (análisis) y la venta integrada de Fourvenues
     (contenido de terceros y publicidad de Meta y TikTok).
   - La elección se guarda 12 meses; después se vuelve a preguntar. Se cambia desde «Configurar cookies» en el pie.
   - Se habla en el idioma del visitante: español si su navegador está en un idioma de España; si no, inglés. */
(function () {
  "use strict";
  /* Contra el «clickjacking»: en el dominio real, la web no se muestra dentro de páginas de otros */
  try { if (/(^|\.)inerziaclub\.com$/i.test(location.hostname) && window.top !== window.self) { var same = false; try { same = window.top.location.hostname === location.hostname; } catch (e) {}
    if (!same) { document.documentElement.style.display = "none"; try { window.top.location = location.href; } catch (e) {} } } } catch (e) {}
  if (window.INZConsent) return;
  var KEY = "inz_consent", VERSION = 1, MAX_AGE = 365 * 864e5, GA_ID = "G-TPESPPWEGK";
  var docLang = (document.documentElement.getAttribute("lang") || "es").slice(0, 2).toLowerCase();
  var navLangs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "es"]).join(",");
  var EN = docLang === "en" || (docLang === "es" && !/(^|,)\s*(es|ca|gl|eu)\b/i.test(navLangs));
  var ROOT = (document.querySelector('meta[name="inz-root"]') || {}).content || "/";
  /* Global Privacy Control: si tu navegador pide no compartir tus datos, «Aceptar» no activa la publicidad de la venta integrada
     (puedes activarla tú en «Configurar»). */
  var GPC = navigator.globalPrivacyControl === true;
  var T = EN ? {
    aria: "Cookie notice", title: "Cookies",
    intro: "We use technical cookies and, if you accept, third-party ones: Google Analytics to measure visits, and Fourvenues to sell tickets here, which adds its own analytics (Google Analytics and Microsoft Clarity, which records how you use the page) and Meta and TikTok ads that profile your browsing. You can change this any time at the bottom of the page.",
    policy: "Cookie policy", policyUrl: ROOT + "en/cookie-policy/", accept: "Accept", reject: "Reject", config: "Settings",
    cfgTitle: "Cookie settings", cfgIntro: "Choose which cookies you allow. More information in our ",
    always: "Always on", save: "Save my choice", acceptAll: "Accept all", rejectAll: "Reject all", close: "Close",
    cats: [
      { id: "necessary", locked: true, title: "Technical (necessary)", text: "They remember your cookie choice and keep the site working and secure. No consent is needed for them." },
      { id: "analytics", title: "Analytics", text: "Google Analytics counts visits and pages viewed in an aggregated, pseudonymous way (_ga cookies, up to 2 years). No Google signals, no ad personalisation." },
      { id: "marketing", title: "Ticket shop and advertising", text: "Lets you buy tickets without leaving the site with Fourvenues. Fourvenues stores its own session data, measures use of the shop with Google Analytics and Microsoft Clarity (which records clicks, scrolling and movements on the page) and may send browser identifiers and purchase events to Meta (Facebook, Instagram) and TikTok to measure campaigns and show you personalised ads." }
    ]
  } : {
    aria: "Aviso de cookies", title: "Cookies",
    intro: "Usamos cookies técnicas y, si aceptas, de terceros: Google Analytics para medir visitas y Fourvenues para vender entradas aquí, que añade su analítica (Google Analytics y Microsoft Clarity, que registra cómo usas la página) y publicidad de Meta y TikTok que crea un perfil de tu navegación. Puedes cambiarlo cuando quieras al pie de la página.",
    policy: "Política de cookies", policyUrl: ROOT + "politica-de-cookies/", accept: "Aceptar", reject: "Rechazar", config: "Configurar",
    cfgTitle: "Configurar cookies", cfgIntro: "Elige qué cookies permites. Más información en la ",
    always: "Siempre activas", save: "Guardar mi elección", acceptAll: "Aceptar todas", rejectAll: "Rechazar todas", close: "Cerrar",
    cats: [
      { id: "necessary", locked: true, title: "Técnicas (necesarias)", text: "Recuerdan tu elección sobre las cookies y hacen que la web funcione de forma segura. No necesitan tu permiso." },
      { id: "analytics", title: "Análisis", text: "Google Analytics cuenta las visitas y las páginas vistas de forma agregada y seudónima (cookies _ga, hasta 2 años). Sin señales de Google ni personalización de anuncios." },
      { id: "marketing", title: "Venta de entradas y publicidad", text: "Te deja comprar las entradas sin salir de la web con Fourvenues. Fourvenues guarda sus propios datos de sesión, mide el uso de la venta con Google Analytics y Microsoft Clarity (que registra clics, desplazamiento y movimientos en la página) y puede enviar a Meta (Facebook, Instagram) y TikTok identificadores de tu navegador y lo que haces en la venta para medir campañas y mostrarte anuncios personalizados." }
    ]
  };

  /* ---------- estado ---------- */
  function read() {
    try { var c = JSON.parse(localStorage.getItem(KEY) || "null");
      if (c && c.v === VERSION && Date.now() - c.t < MAX_AGE) return c; } catch (e) {}
    return null;
  }
  var state = read();
  function has(cat) { return cat === "necessary" || !!(state && state[cat === "analytics" ? "a" : cat === "marketing" ? "m" : "x"]); }
  function rid() { var a = new Uint8Array(8); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function save(a, m, how) {
    var before = state;
    state = { v: VERSION, id: (before && before.id) || rid(), t: Date.now(), a: !!a, m: !!m };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    log(how);
    var revoked = before && ((before.a && !state.a) || (before.m && !state.m));
    if (before && before.a && !state.a) dropGA();
    loadGA();
    try { window.dispatchEvent(new CustomEvent("inz:consent", { detail: { analytics: state.a, marketing: state.m } })); } catch (e) {}
    if (revoked) setTimeout(function () { location.reload(); }, 150);
  }
  /* registro de la elección (para poder demostrar el consentimiento: art. 7.1 RGPD) */
  function log(how) { return; /* GitHub Pages: sin servidor, la elección queda en el navegador */
    if (!/(^|\.)inerziaclub\.com$/i.test(location.hostname)) return;
    var body = JSON.stringify({ id: state.id, v: VERSION, a: state.a, m: state.m, how: how || "", lang: EN ? "en" : "es", path: location.pathname });
    try { if (navigator.sendBeacon) navigator.sendBeacon("/api/consent.php", new Blob([body], { type: "application/json" }));
      else fetch("/api/consent.php", { method: "POST", body: body, keepalive: true, headers: { "Content-Type": "application/json" } }); } catch (e) {}
  }

  /* ---------- Google Analytics 4: solo con permiso de análisis ---------- */
  var gaDone = false;
  function loadGA() {
    if (gaDone || !has("analytics")) return;
    gaDone = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
    (window.inzq || []).forEach(function (q) { track(q[0], q[1]); }); window.inzq = [];
  }
  function dropGA() {
    var hosts = [location.hostname, "." + location.hostname.replace(/^www\./, "")];
    document.cookie.split(";").forEach(function (c) { var n = c.split("=")[0].trim();
      if (/^_ga/.test(n)) hosts.forEach(function (h) { document.cookie = n + "=; Max-Age=0; path=/; domain=" + h; document.cookie = n + "=; Max-Age=0; path=/"; }); });
  }
  function track(ev, p) {
    try { if (typeof window.gtag === "function" && has("analytics")) window.gtag("event", ev, p || {}); else if (!state) (window.inzq = window.inzq || []).push([ev, p]); } catch (e) {}
  }
  /* conversiones: clics en entradas, redes, contacto y merch */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href],[data-buy],[data-tickets],[data-merch]") : null; if (!a) return;
    var href = a.getAttribute("href") || "";
    if (a.hasAttribute("data-buy") || a.hasAttribute("data-tickets") || /fourvenues\.com/.test(href)) return track("ticket_intent", { method: /fourvenues\.com/.test(href) ? "link" : "embed", event_id: a.getAttribute("data-event") || "005" });
    if (a.hasAttribute("data-merch")) return track("merch_reserve", { item: a.getAttribute("data-merch"), method: /^mailto:/.test(href) ? "email" : "instagram" });
    if (/^mailto:/i.test(href)) return track("contact", { method: "email" });
    var m = href.match(/(instagram\.com|tiktok\.com|soundcloud\.com|linktr\.ee)/); if (m) return track("social_click", { network: m[1].split(".")[0], link_url: href });
  }, true);

  /* ---------- interfaz ---------- */
  var css = ".inzc{position:fixed;z-index:80;left:max(14px,env(safe-area-inset-left,0px));right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));max-width:560px;margin:0 auto 0 0;background:#F5F2EC;color:#0E1020;border-radius:16px;box-shadow:0 0 0 1px rgba(14,16,32,.18),0 18px 50px rgba(14,16,32,.18);padding:20px;font:400 14px/1.5 Rinter,'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:.005em}" +
    ".inzc h2{margin:0 0 8px;font-weight:400;font-size:20px;letter-spacing:-.01em;text-transform:uppercase}.inzc p{margin:0 0 14px}.inzc a{color:inherit;text-decoration:underline;text-underline-offset:3px}" +
    ".inzc .b{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.inzc button{font:inherit;font-size:12px;letter-spacing:.12em;text-transform:uppercase;min-height:42px;border-radius:99px;cursor:pointer;border:0;background:#0E1020;color:#F5F2EC;padding:0 12px}" +
    ".inzc button.o{background:transparent;color:#0E1020;box-shadow:inset 0 0 0 1px #0E1020}.inzc button:focus-visible{outline:2px solid #1B2051;outline-offset:2px}" +
    ".inzm{position:fixed;inset:0;z-index:81;background:rgba(14,16,32,.35);display:flex;align-items:flex-end;justify-content:center;padding:14px}" +
    ".inzm .p{width:min(620px,100%);max-height:calc(100vh - 28px);overflow:auto;background:#F5F2EC;color:#0E1020;border-radius:18px;padding:22px;font:400 14px/1.5 Rinter,'Helvetica Neue',Helvetica,Arial,sans-serif;box-shadow:0 18px 60px rgba(14,16,32,.3)}" +
    ".inzm h2{margin:0 0 8px;font-weight:400;font-size:24px;text-transform:uppercase;letter-spacing:-.01em}.inzm .c{border-top:1px solid rgba(14,16,32,.18);padding:14px 0}.inzm .c h3{display:flex;justify-content:space-between;gap:12px;align-items:center;margin:0 0 6px;font-weight:400;font-size:15px}" +
    ".inzm .c p{margin:0;color:#4a4c57;font-size:13px}.inzm .lock{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#7E808C}.inzm input[type=checkbox]{appearance:none;-webkit-appearance:none;width:44px;height:26px;border-radius:99px;background:#cfcabf;position:relative;cursor:pointer;flex:none;transition:background .25s}" +
    ".inzm input[type=checkbox]::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .25s}.inzm input[type=checkbox]:checked{background:#0E1020}.inzm input[type=checkbox]:checked::after{transform:translateX(18px)}" +
    ".inzm input[type=checkbox]:focus-visible{outline:2px solid #1B2051;outline-offset:2px}.inzm .b{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}" +
    ".inzm button{font:inherit;font-size:12px;letter-spacing:.12em;text-transform:uppercase;min-height:42px;border-radius:99px;cursor:pointer;border:0;background:#0E1020;color:#F5F2EC;padding:0 12px}.inzm button.o{background:transparent;color:#0E1020;box-shadow:inset 0 0 0 1px #0E1020}" +
    "@media (max-width:520px){.inzc .b,.inzm .b{grid-template-columns:1fr}.inzc{max-width:none;padding:16px;font-size:13px}.inzc h2{font-size:17px;margin-bottom:6px}.inzc p{margin-bottom:12px}.inzc button{min-height:40px}.inzc .b{gap:6px}}";
  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }
  function style() { if (document.getElementById("inzc-css")) return; var s = document.createElement("style"); s.id = "inzc-css"; s.textContent = css; document.head.appendChild(s); }
  var banner = null, modal = null, lastFocus = null;
  function showBanner() {
    style(); if (banner) return;
    banner = el('<section class="inzc" role="region" aria-label="' + T.aria + '"><h2>' + T.title + '</h2><p>' + T.intro + ' <a href="' + T.policyUrl + '">' + T.policy + '</a>.</p>' +
      '<div class="b"><button type="button" data-a="accept">' + T.accept + '</button><button type="button" data-a="reject">' + T.reject + '</button><button type="button" class="o" data-a="config">' + T.config + '</button></div></section>');
    banner.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; var a = b.getAttribute("data-a");
      if (a === "accept") { save(true, !GPC, GPC ? "banner_accept_gpc" : "banner_accept"); hideBanner(); } else if (a === "reject") { save(false, false, "banner_reject"); hideBanner(); } else openSettings(); });
    document.body.appendChild(banner);
  }
  function hideBanner() { if (banner) { banner.remove(); banner = null; } }
  function openSettings() {
    style(); closeSettings(); lastFocus = document.activeElement;
    var rows = T.cats.map(function (c) { return '<div class="c"><h3><span>' + c.title + '</span>' + (c.locked ? '<span class="lock">' + T.always + '</span>' :
      '<input type="checkbox" id="inz-' + c.id + '" aria-label="' + c.title + '"' + (has(c.id) ? " checked" : "") + '>') + '</h3><p>' + c.text + '</p></div>'; }).join("");
    modal = el('<div class="inzm" role="dialog" aria-modal="true" aria-labelledby="inzm-t"><div class="p"><h2 id="inzm-t">' + T.cfgTitle + '</h2><p>' + T.cfgIntro + '<a href="' + T.policyUrl + '">' + T.policy + '</a>.</p>' + rows +
      '<div class="b"><button type="button" class="o" data-a="rejectAll">' + T.rejectAll + '</button><button type="button" class="o" data-a="save">' + T.save + '</button><button type="button" data-a="acceptAll">' + T.acceptAll + '</button></div></div></div>');
    modal.addEventListener("click", function (e) {
      if (e.target === modal) { if (state) closeSettings(); return; }
      var b = e.target.closest("button"); if (!b) return; var a = b.getAttribute("data-a");
      if (a === "acceptAll") save(true, true, "settings_accept_all");
      else if (a === "rejectAll") save(false, false, "settings_reject_all");
      else if (a === "save") save(modal.querySelector("#inz-analytics").checked, modal.querySelector("#inz-marketing").checked, "settings_save");
      hideBanner(); closeSettings();
    });
    modal.addEventListener("keydown", function (e) { if (e.key === "Escape" && state) closeSettings();
      if (e.key === "Tab") { var f = modal.querySelectorAll("a,button,input"); var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } });
    document.body.appendChild(modal);
    setTimeout(function () { var f = modal.querySelector("input,button"); if (f) f.focus(); }, 30);
  }
  function closeSettings() { if (modal) { modal.remove(); modal = null; if (lastFocus && lastFocus.focus) lastFocus.focus(); } }

  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-cookie-settings],a[href$='#configurar-cookies'],a[href$='#cookie-settings']");
    if (a) { e.preventDefault(); openSettings(); } });
  function boot() {
    if (!state) showBanner(); else loadGA();
    if (/^#(configurar-cookies|cookie-settings)$/.test(location.hash)) openSettings();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.INZConsent = {
    has: has, open: openSettings, track: track, decided: function () { return !!state; },
    allow: function (cat) { save(cat === "analytics" ? true : has("analytics"), cat === "marketing" ? true : has("marketing"), "inline_" + cat); hideBanner(); }
  };
  window.inztrack = track;
})();
