/* INERZIA CLUB · páginas interiores: barra, menú, isotipo que gira con el scroll, aviso de idioma,
   cuenta atrás y venta integrada de Fourvenues (igual que en la portada). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* isotipo central: horario al bajar, antihorario al subir */
  var spin = $("#spinIso"), last = scrollY, ang = 0, raf = 0;
  if (spin && !reduce) addEventListener("scroll", function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; ang += (scrollY - last) * 0.14; last = scrollY; spin.style.transform = "rotate(" + ang.toFixed(1) + "deg)"; }); }, { passive: true });

  /* menú móvil */
  var menu = $("#menu"), mBtn = $("#menuBtn");
  function setMenu(o) { if (!menu) return; menu.classList.toggle("open", o); mBtn.setAttribute("aria-expanded", o); mBtn.setAttribute("aria-label", o ? mBtn.dataset.close : mBtn.dataset.open); document.documentElement.style.overflow = (o && matchMedia("(max-width:900px)").matches) ? "hidden" : ""; }
  if (mBtn) { mBtn.addEventListener("click", function (e) { e.stopPropagation(); setMenu(!menu.classList.contains("open")); });
    document.addEventListener("click", function (e) { if (menu.classList.contains("open") && !menu.contains(e.target) && !mBtn.contains(e.target)) setMenu(false); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false); }); }

  /* aviso de idioma: si tu navegador no está en un idioma de España, te ofrecemos la versión en inglés (y al revés) */
  var alt = $('link[rel="alternate"][hreflang="en"]'), altEs = $('link[rel="alternate"][hreflang="es"]');
  var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "es"]).join(",");
  var spanish = /(^|,)\s*(es|ca|gl|eu)\b/i.test(langs), pageLang = (document.documentElement.lang || "es").slice(0, 2);
  var dismissed = false; try { dismissed = sessionStorage.getItem("inz_lang_bar") === "1"; } catch (e) {}
  var target = pageLang === "es" && !spanish && alt ? alt : pageLang === "en" && spanish && altEs ? altEs : null;
  if (target && !dismissed) {
    var en = pageLang === "es";
    var bar = document.createElement("div"); bar.className = "langbar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", en ? "Language" : "Idioma");
    bar.innerHTML = '<div class="wrap"><span>' + (en ? 'This page is also available in English. <a href="' + target.href + '" lang="en">Read it in English →</a>' : 'Esta página también está en español. <a href="' + target.href + '" lang="es">Leer en español →</a>') +
      '</span><button type="button">' + (en ? "Dismiss" : "Cerrar") + '</button></div>';
    bar.querySelector("button").addEventListener("click", function () { bar.remove(); try { sessionStorage.setItem("inz_lang_bar", "1"); } catch (e) {} });
    var main = $("main"); main.parentNode.insertBefore(bar, main);
  }

  /* cuenta atrás */
  $$("[data-cd-at]").forEach(function (el) {
    var at = Date.parse(el.getAttribute("data-cd-at")), b = $$("b", el); if (!at || b.length !== 4) return;
    var pad = function (n) { return String(n).padStart(2, "0"); };
    var tick = function () { var s = Math.max(0, Math.floor((at - Date.now()) / 1000)), d = Math.floor(s / 86400); s -= d * 86400; var h = Math.floor(s / 3600); s -= h * 3600; var m = Math.floor(s / 60); s -= m * 60;
      [d, h, m, s].forEach(function (v, i) { b[i].textContent = pad(v); }); };
    tick(); setInterval(tick, 1000);
  });
  /* las fechas pasadas se ocultan solas */
  $$("[data-end]").forEach(function (el) { var end = Date.parse(el.getAttribute("data-end")); if (end && end < Date.now()) el.hidden = true; });

  /* ---------- venta integrada (Fourvenues) ----------
     Mismo funcionamiento que en la portada y que en haterclub.es: el código oficial de la cuenta INERZIA pinta la venta
     dentro de #fourvenues-iframe y la web la lleva a la ficha del evento. Solo se carga con permiso para su contenido y publicidad. */
  var buy = $(".buy[data-fv]"); if (!buy) return;
  var FV_SRC = "https://www.fourvenues.com/assets/iframe/inerzia/events", FV_FRAME = "https://www.fourvenues.com/iframe/inerzia/events/";
  var framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  var PREVIEW = /(^|\.)(claude\.ai|claude\.site|claudeusercontent\.com|anthropic\.com)$/i.test(location.hostname) || (framed && !/(^|\.)inerziaclub\.com$/i.test(location.hostname));
  var slug = buy.getAttribute("data-fv"), st = "idle", mounted = false;
  var C = function () { return window.INZConsent; };
  function set(s) { st = s; buy.setAttribute("data-state", s); }
  function paint() { if (PREVIEW || st === "blocked") return set("preview"); if (!(C() && C().has("marketing"))) return set("consent"); if (!mounted) set("idle"); }
  function mount() {
    if (PREVIEW || st === "blocked") return set("preview");
    if (!(C() && C().has("marketing"))) return set("consent");
    if (mounted) return; mounted = true; set("loading");
    var host = document.createElement("div"); host.id = "fourvenues-iframe"; $(".fv-slot", buy).appendChild(host);
    var mo = new MutationObserver(function () { var f = host.querySelector("iframe"); if (!f) return; mo.disconnect();
      f.setAttribute("title", "Venta de entradas de INERZIA"); if (!f.hasAttribute("allow")) f.setAttribute("allow", "payment *; clipboard-write");
      if (!/^#(events|calendar|passes)\//.test(location.hash) && f.src.indexOf("/events/" + slug) < 0) { var q = f.src.split("?")[1] || ""; f.src = FV_FRAME + slug + (q ? "?" + q : ""); }
      f.addEventListener("load", function () { if (st === "blocked") return; set("ready"); try { window.fvCookies && window.fvCookies.enableAnalytics(); } catch (e) {} }); });
    mo.observe(host, { childList: true, subtree: true });
    var s = document.createElement("script"); s.src = FV_SRC; s.async = true; s.onerror = function () { if (st !== "blocked") set("error"); }; document.body.appendChild(s);
    setTimeout(function () { if (st === "loading") set("error"); }, 20000);
  }
  document.addEventListener("securitypolicyviolation", function (e) { if (/fourvenues/i.test(e.blockedURI || "")) { st = "blocked"; set("preview"); } });
  addEventListener("inz:consent", function () { if (C() && C().has("marketing")) mount(); else paint(); });
  var ok = $("[data-fv-ok]", buy); if (ok) ok.addEventListener("click", function () { if (C()) C().allow("marketing"); mount(); });
  var retry = $("[data-fv-retry]", buy); if (retry) retry.addEventListener("click", function () { try { history.replaceState(null, "", "#entradas"); } catch (e) {} location.reload(); });
  paint();
  if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); mount(); } }, { rootMargin: "700px 0px" }); io.observe(buy); }
  else mount();
  $$("[data-buy]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); mount(); var y = buy.getBoundingClientRect().top + scrollY - 76; scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); }); });
  if (/^#(entradas|events\/)/.test(location.hash)) setTimeout(function () { mount(); var y = buy.getBoundingClientRect().top + scrollY - 76; scrollTo({ top: y }); }, 200);
})();
