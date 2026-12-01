/* INERZIA ARCADE · tres minijuegos con música sintetizada en el navegador (sin temas de terceros).
   INERZIA: mantén girando el isotipo a ritmo. GROOVE RUN: salta los bafles. LOOP: toca cuando el punto pasa por la marca.
   Los récords se guardan solo en tu navegador. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var EN = (document.documentElement.lang || "es").slice(0, 2) === "en";
  var T = EN ? { tap: "Tap, click or press space", best: "Best", score: "Score", again: "Play again", start: "Play", over: "Game over", sound: "Sound", rpm: "RPM", lap: "Lap", copied: "Score copied", share: "Share score" }
             : { tap: "Toca, haz clic o pulsa espacio", best: "Récord", score: "Puntos", again: "Otra vez", start: "Jugar", over: "Fin de la partida", sound: "Sonido", rpm: "RPM", lap: "Vuelta", copied: "Puntuación copiada", share: "Compartir" };
  var INK = "#0E1020", BONE = "#ECE8E0", PAPER = "#F5F2EC", STONE = "#7E808C", NAVY = "#1B2051";
  var ISO = window.INZ_ISO || null; // {d, vb}
  var isoPath = null; try { if (ISO) isoPath = new Path2D(ISO.d); } catch (e) {}

  /* ---------------- música: groove sintetizado ---------------- */
  var AC = null, master = null, muted = false, seqTimer = 0, step = 0, nextT = 0, t0 = 0, bpm = 138, onBeat = null;
  try { muted = localStorage.getItem("inz_arcade_mute") === "1"; } catch (e) {}
  function audio() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AC = new C(); master = AC.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(AC.destination);
    return AC;
  }
  function noiseBuf() { var b = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  var NB = null;
  function kick(t) { var o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.34); }
  function hat(t, open, vol) { var s = AC.createBufferSource(); s.buffer = NB || (NB = noiseBuf()); var f = AC.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7500;
    var g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.18 : 0.045)); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.2); }
  function clap(t) { var s = AC.createBufferSource(); s.buffer = NB || (NB = noiseBuf()); var f = AC.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 0.9;
    var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.2); }
  function perc(t, fr, vol) { var o = AC.createOscillator(), g = AC.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * 0.6, t + 0.09);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12); }
  var PERC = [0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1];
  function schedule() {
    if (!AC) return;
    var sp = 60 / bpm / 4;
    while (nextT < AC.currentTime + 0.12) {
      var s = step % 16, swing = (s % 2) ? sp * 0.16 : 0, t = nextT + swing;
      if (s % 4 === 0) { kick(t); if (onBeat) { (function (tt, b) { setTimeout(function () { if (onBeat) onBeat(b); }, Math.max(0, (tt - AC.currentTime) * 1000)); })(t, s / 4); } }
      if (s % 4 === 2) hat(t, true, 0.12); else hat(t, false, s % 2 ? 0.05 : 0.08);
      if (s === 4 || s === 12) clap(t);
      if (PERC[s]) perc(t, s % 3 ? 420 : 300, 0.16);
      nextT += sp; step++;
    }
  }
  var pT0 = 0; /* reloj de reserva si el navegador no tiene audio */
  function startMusic(b) { bpm = b || 138; pT0 = performance.now() / 1000 + 0.06; if (!audio()) return; if (AC.state === "suspended") AC.resume(); nextT = AC.currentTime + 0.06; t0 = nextT; step = 0; clearInterval(seqTimer); seqTimer = setInterval(schedule, 25); }
  function stopMusic() { clearInterval(seqTimer); seqTimer = 0; onBeat = null; }
  function setMute(m) { muted = m; try { localStorage.setItem("inz_arcade_mute", m ? "1" : "0"); } catch (e) {} if (master) master.gain.value = m ? 0 : 0.55; }
  /* posición en pulsos desde el primer bombo (2,5 = medio pulso después del tercero). Sigue al reloj del audio,
     descontando lo que tarda en sonar, para que lo que se ve y lo que se oye vayan juntos; sin audio, al del navegador. */
  function beatPos() { var spb = 60 / bpm;
    if (AC && seqTimer) { var lat = AC.outputLatency || AC.baseLatency || 0; return (AC.currentTime - lat - t0) / spb; }
    return (performance.now() / 1000 - pT0) / spb; }
  function beatPhase() { if (!AC || !seqTimer) return null; var spb = 60 / bpm, lat = (AC.outputLatency || AC.baseLatency || 0); return (((AC.currentTime - lat - t0) % spb) + spb) % spb / spb; }

  /* ---------------- récords ---------------- */
  function best(id) { try { return +localStorage.getItem("inz_best_" + id) || 0; } catch (e) { return 0; } }
  function saveBest(id, v) { if (v > best(id)) { try { localStorage.setItem("inz_best_" + id, String(v)); } catch (e) {} return true; } return false; }

  /* ---------------- motor común ---------------- */
  var current = null; /* solo un juego a la vez: al empezar otro, el anterior termina */
  function Game(root, id, impl) {
    var cv = $("canvas", root), ctx = cv.getContext("2d"), hud = $(".hud", root), ov = $(".ov", root), btn = $(".ov button", root), shareB = $(".share", root);
    var W = 0, H = 0, dpr = 1, raf = 0, running = false, state = {}, last = 0;
    function size() { var r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener("resize", function () { size(); if (!running) draw(0); });
    function draw(dt) { ctx.clearRect(0, 0, W, H); impl.draw(ctx, W, H, state, dt); }
    function loop(t) { var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (running) { impl.update(state, dt, W, H, end); } draw(dt); hud.textContent = impl.hud(state) + " · " + T.best + " " + best(id); if (running) raf = requestAnimationFrame(loop); }
    function start() { if (current && current !== end) current(); current = end; state = impl.init(W, H); running = true; ov.hidden = true; startMusic(impl.bpm); onBeat = function (b) { if (impl.beat) impl.beat(state, b); }; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      if (window.inztrack) window.inztrack("arcade_start", { game: id }); }
    function end() { if (!running) return; running = false; if (current === end) { current = null; stopMusic(); } var sc = impl.score(state), rec = saveBest(id, sc);
      $(".ov h3", root).textContent = T.over; $(".ov p", root).textContent = T.score + ": " + sc + (rec && sc > 0 ? " · ¡" + (EN ? "new best" : "nuevo récord") + "!" : ""); btn.textContent = T.again; ov.hidden = false; root.dataset.last = sc;
      if (window.inztrack) window.inztrack("arcade_score", { game: id, value: sc }); setTimeout(function () { btn.focus(); }, 50); }
    function input(e) { if (!running) return; if (e) e.preventDefault(); impl.tap(state, W, H); }
    btn.addEventListener("click", start);
    cv.addEventListener("pointerdown", input);
    root.addEventListener("keydown", function (e) { if (e.code === "Space" || e.key === " " || e.key === "ArrowUp") { if (running) input(e); else if (!ov.hidden) { e.preventDefault(); start(); } } });
    if (shareB) shareB.addEventListener("click", function () {
      var txt = (EN ? "I scored " : "He hecho ") + (root.dataset.last || 0) + (EN ? " points in " : " puntos en ") + impl.name + " · INERZIA ARCADE · https://www.inerziaclub.com/" + (EN ? "en/game/" : "juego/");
      try { navigator.clipboard.writeText(txt).then(function () { shareB.textContent = T.copied; setTimeout(function () { shareB.textContent = T.share; }, 1800); }); } catch (e) {} });
    state = impl.init(W, H); draw(0); hud.textContent = impl.hud(state) + " · " + T.best + " " + best(id);
  }
  function iso(ctx, x, y, s, rot, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col || INK;
    if (isoPath) { var vb = ISO.vb.split(" ").map(Number), sc = s / Math.max(vb[2], vb[3]); ctx.scale(sc, sc); ctx.translate(-vb[0] - vb[2] / 2, -vb[1] - vb[3] / 2); ctx.fill(isoPath); }
    else { ctx.fillRect(-s / 2, -s / 8, s, s / 4); ctx.fillRect(-s / 8, -s / 2, s / 4, s); }
    ctx.restore(); }

  /* ---------------- 1 · INERZIA: inercia ----------------
     Un anillo se cierra sobre el círculo en cada bombo: toca justo cuando llega. Cada acierto da impulso al isotipo,
     el rozamiento lo frena y crece con el tiempo. Solo cuenta un toque por pulso (aporrear no sirve) y un pulso sin tocar rompe el combo.
     Empieza con 4 pulsos de cuenta atrás para cogerle el ritmo. */
  var IN = 4, PERF = 0.05, GOOD = 0.115, WMAX = 2.4, WMIN = 0.22;
  var G1 = { name: "INERZIA", bpm: 128,
    init: function () { return { w: 1.1, ang: 0, t: 0, b: -1, combo: 0, maxc: 0, pts: 0, flash: 0, msg: "", lastHit: -9, checked: IN - 1, burst: 0 }; },
    update: function (s, dt, W, H, end) { var b = beatPos(); s.b = b; s.ang += s.w * dt * 6.2832;
      s.flash = Math.max(0, s.flash - dt * 2.4); s.burst = Math.max(0, s.burst - dt * 3);
      if (b < IN) return;
      s.t += dt; var k = 0.15 + s.t * 0.005;
      s.w = Math.max(0, s.w - k * dt * (0.45 + s.w)); s.pts += s.w * dt * 4;
      var spb = 60 / bpm, n = Math.floor(b - GOOD / spb);
      if (n >= IN && n > s.checked) { if (s.lastHit !== n && s.combo) { s.combo = 0; s.msg = EN ? "MISS" : "TARDE"; s.flash = 0.7; } s.checked = n; }
      if (s.w < WMIN) end(); },
    tap: function (s) { var spb = 60 / bpm, b = beatPos(), n = Math.round(b), off = Math.abs(b - n) * spb;
      if (n < IN) return;
      if (off <= GOOD && s.lastHit !== n) { var p = off <= PERF; s.lastHit = n; s.combo++; s.maxc = Math.max(s.maxc, s.combo);
        s.w = Math.min(WMAX, s.w + (p ? 0.2 : 0.11)); s.pts += (p ? 100 : 50) * (1 + Math.min(30, s.combo) / 10);
        s.msg = p ? "PERFECT" : (EN ? "GOOD" : "BIEN"); s.flash = 1; s.burst = 1; }
      else { s.combo = 0; s.w = Math.max(0, s.w - 0.1); s.msg = EN ? "OFF BEAT" : "FUERA"; s.flash = 0.8; } },
    score: function (s) { return Math.round(s.pts); },
    hud: function (s) { return T.rpm + " " + Math.round(s.w * 60) + " · x" + s.combo + " · " + T.score + " " + Math.round(s.pts); },
    draw: function (c, W, H, s) { var cx = W / 2, cy = H / 2 - 22, R = Math.min(W, H) * 0.18, TR = R * 1.42, b = s.b;
      c.fillStyle = BONE; c.fillRect(0, 0, W, H);
      var live = b > -0.5, ph = b - Math.floor(b);
      /* círculo objetivo, que se ilumina en cada bombo */
      var hitGlow = live ? Math.max(0, 1 - ph * 5) : 0;
      c.lineWidth = 2; c.strokeStyle = "rgba(27,32,81," + (0.35 + hitGlow * 0.55) + ")"; c.beginPath(); c.arc(cx, cy, TR, 0, 6.2832); c.stroke();
      /* anillo que se acerca: llega al círculo justo en el bombo */
      if (live) { var r = TR + R * 0.95 * (1 - ph); c.lineWidth = 1.5; c.strokeStyle = "rgba(14,16,32," + (0.12 + ph * 0.6) + ")"; c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.stroke(); }
      if (s.burst > 0) { c.lineWidth = 3; c.strokeStyle = "rgba(27,32,81," + s.burst * 0.6 + ")"; c.beginPath(); c.arc(cx, cy, TR + (1 - s.burst) * R * 0.35, 0, 6.2832); c.stroke(); }
      iso(c, cx, cy, R * 1.7, s.ang, INK);
      /* cuenta atrás de entrada */
      var fs = Math.round(Math.min(W, H) * 0.07);
      if (live && b < IN + 0.6) { var k = Math.floor(b); c.textAlign = "center"; c.font = "400 " + fs + "px Rinter, Helvetica, Arial";
        c.fillStyle = NAVY; c.globalAlpha = b < IN ? 1 - ph * 0.5 : Math.max(0, 1 - (b - IN) / 0.6); c.fillText(b < IN ? String(IN - k) : (EN ? "GO!" : "¡YA!"), cx, cy + fs * 0.35); c.globalAlpha = 1; }
      else if (s.flash > 0) { c.globalAlpha = s.flash; c.fillStyle = (s.msg === "PERFECT" || s.msg === "BIEN" || s.msg === "GOOD") ? NAVY : STONE; c.font = "400 " + fs + "px Rinter, Helvetica, Arial";
        var mt = s.msg + (s.combo > 2 && (s.msg === "PERFECT" || s.msg === "BIEN" || s.msg === "GOOD") ? "  x" + s.combo : ""), outR = TR + R * 0.95;
        c.textAlign = "center"; c.fillText(mt, cx, Math.max(fs, Math.min(cy - outR - 12, fs + 14)));; c.globalAlpha = 1; }
      /* compás: 4 puntos */
      if (live) { var bi = ((Math.floor(b) % 4) + 4) % 4; for (var i = 0; i < 4; i++) { c.fillStyle = i === bi ? NAVY : "rgba(14,16,32,.18)"; c.beginPath(); c.arc(cx - 27 + i * 18, H - 62, i === bi ? 4.5 : 3.5, 0, 6.2832); c.fill(); } }
      /* barra de inercia */
      var bw = Math.min(220, W * 0.5), bx = cx - bw / 2, by = H - 46; c.fillStyle = "rgba(14,16,32,.1)"; c.fillRect(bx, by, bw, 3);
      c.fillStyle = s.w < 0.5 ? STONE : NAVY; c.fillRect(bx, by, bw * Math.min(1, s.w / WMAX), 3);
      c.fillStyle = STONE; c.font = "400 12px Rinter, Helvetica, Arial"; c.textAlign = "center"; c.fillText(EN ? "TAP WHEN THE RING HITS THE CIRCLE" : "TOCA CUANDO EL ANILLO LLEGUE AL CÍRCULO", cx, H - 18); } };

  /* ---------------- 2 · GROOVE RUN ---------------- */
  var G2 = { name: "GROOVE RUN", bpm: 140,
    init: function (W, H) { return { y: 0, vy: 0, ground: true, obs: [], sp: 260, t: 0, dist: 0, next: 1.2, legs: 0 }; },
    update: function (s, dt, W, H, end) { s.t += dt; s.sp = 260 + s.t * 9; s.dist += s.sp * dt / 10; s.legs += dt * s.sp / 30;
      s.vy += 2200 * dt; s.y += s.vy * dt; if (s.y >= 0) { s.y = 0; s.vy = 0; s.ground = true; }
      s.next -= dt; if (s.next <= 0) { var big = Math.random() < 0.35; s.obs.push({ x: W + 20, w: big ? 34 : 24, h: big ? 58 : 38 }); s.next = 0.75 + Math.random() * 0.9 - Math.min(0.35, s.t * 0.004); }
      var px = W * 0.18, gy = H * 0.74, sz = 34;
      for (var i = s.obs.length - 1; i >= 0; i--) { var o = s.obs[i]; o.x -= s.sp * dt; if (o.x < -60) s.obs.splice(i, 1);
        else if (o.x < px + sz * 0.38 && o.x + o.w > px - sz * 0.38 && gy + s.y > gy - o.h + 6) end(); } },
    tap: function (s) { if (s.ground) { s.vy = -760; s.ground = false; } },
    score: function (s) { return Math.round(s.dist); },
    hud: function (s) { return T.score + " " + Math.round(s.dist); },
    draw: function (c, W, H, s) { var gy = H * 0.74, px = W * 0.18;
      c.fillStyle = BONE; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(14,16,32,.14)"; c.lineWidth = 1; for (var i = 0; i < 6; i++) { var yy = gy * (i / 6); c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
      var off = (s.t * s.sp * 0.5) % 80; for (var x = -off; x < W; x += 80) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x - 40, H); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
      s.obs.forEach(function (o) { c.fillStyle = INK; c.fillRect(o.x, gy - o.h, o.w, o.h); c.fillStyle = BONE;
        c.beginPath(); c.arc(o.x + o.w / 2, gy - o.h * 0.32, o.w * 0.28, 0, 7); c.fill(); c.beginPath(); c.arc(o.x + o.w / 2, gy - o.h * 0.75, o.w * 0.16, 0, 7); c.fill(); });
      iso(c, px, gy - 17 + s.y, 34, s.ground ? Math.sin(s.legs) * 0.15 : s.t * 8, INK);
      c.fillStyle = STONE; c.font = "400 12px Rinter, Helvetica, Arial"; c.textAlign = "center"; c.fillText(EN ? "JUMP THE SPEAKERS" : "SALTA LOS BAFLES", W / 2, H - 18); } };

  /* ---------------- 3 · LOOP ---------------- */
  var G3 = { name: "LOOP", bpm: 132,
    init: function () { return { a: -Math.PI / 2, sp: 2.2, lap: 0, pts: 0, win: 0.42, mark: Math.PI / 2, hit: 0, miss: 0, lives: 3, passed: false, msg: "" }; },
    update: function (s, dt, W, H, end) { var prev = s.a; s.a += s.sp * dt; s.hit = Math.max(0, s.hit - dt * 3); s.miss = Math.max(0, s.miss - dt * 3);
      if (s.armed && angDist(s.a, s.mark) > s.win) { s.armed = false; s.lives--; s.miss = 1; s.msg = "MISS"; if (s.lives <= 0) end(); }
      if (!s.armed && Math.abs(angDist(s.a, s.mark)) > Math.PI * 0.6) s.armed = true; },
    tap: function (s) { var d = Math.abs(angDist(s.a, s.mark));
      if (s.armed && d < s.win) { s.armed = false; s.pts += Math.round(10 + (s.win - d) * 60) * (1 + s.lap); s.lap++; s.sp *= 1.06; s.win = Math.max(0.12, s.win * 0.96);
        s.mark = Math.random() * Math.PI * 2; s.hit = 1; s.msg = d < s.win * 0.35 ? "PERFECT" : "OK"; }
      else { s.lives--; s.miss = 1; s.msg = "MISS"; } },
    score: function (s) { return s.pts; },
    hud: function (s) { return T.lap + " " + s.lap + " · " + T.score + " " + s.pts + " · " + "●".repeat(Math.max(0, s.lives)); },
    draw: function (c, W, H, s) { var cx = W / 2, cy = H / 2 - 6, R = Math.min(W, H) * 0.34;
      c.fillStyle = BONE; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(14,16,32,.22)"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      c.strokeStyle = s.miss > 0 ? STONE : NAVY; c.lineWidth = 10; c.lineCap = "round"; c.beginPath(); c.arc(cx, cy, R, s.mark - s.win, s.mark + s.win); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(cx + Math.cos(s.a) * R, cy + Math.sin(s.a) * R, 9 + s.hit * 6, 0, 7); c.fill();
      iso(c, cx, cy, R * 0.9, -s.a * 0.25, s.hit > 0 ? NAVY : INK);
      if (s.hit > 0 || s.miss > 0) { c.globalAlpha = Math.max(s.hit, s.miss); c.fillStyle = s.miss > 0 ? STONE : NAVY; c.font = "400 " + Math.round(Math.min(W, H) * 0.05) + "px Rinter, Helvetica, Arial"; c.textAlign = "center"; c.fillText(s.msg, cx, cy + R + 34); c.globalAlpha = 1; }
      c.fillStyle = STONE; c.font = "400 12px Rinter, Helvetica, Arial"; c.textAlign = "center"; c.fillText(EN ? "TAP WHEN THE DOT HITS THE MARK" : "TOCA CUANDO EL PUNTO PASE POR LA MARCA", cx, H - 18); } };
  function angDist(a, b) { var d = ((a - b + Math.PI) % (Math.PI * 2)); if (d < 0) d += Math.PI * 2; return d - Math.PI; }
  /* LOOP necesita poder terminar desde tap */
  var g3tap = G3.tap; G3.tap = function (s, W, H) { g3tap.call(G3, s, W, H); if (s.lives <= 0 && G3._endFn) G3._endFn(); };
  var g3upd = G3.update; G3.update = function (s, dt, W, H, end) { G3._endFn = end; g3upd(s, dt, W, H, end); };

  window.INZ_ARCADE = { beatPos: beatPos }; /* para pruebas */
  var map = { inerzia: G1, run: G2, loop: G3 };
  document.querySelectorAll("[data-game]").forEach(function (el) { Game(el, el.getAttribute("data-game"), map[el.getAttribute("data-game")]); });
  var mb = $("#arcadeMute"); if (mb) { var upd = function () { mb.textContent = T.sound + (muted ? ": OFF" : ": ON"); mb.setAttribute("aria-pressed", muted ? "true" : "false"); }; upd();
    mb.addEventListener("click", function () { setMute(!muted); upd(); }); }
  document.addEventListener("visibilitychange", function () { if (document.hidden && AC && AC.state === "running") AC.suspend(); else if (!document.hidden && AC && seqTimer) AC.resume(); });
})();
