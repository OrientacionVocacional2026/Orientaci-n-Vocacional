/* =====================================================================
   festive.js — Tema navideño v2.0 con nieve 3D, luces interactivas y audio
   ---------------------------------------------------------------------
   · Se activa automáticamente entre el 15 de diciembre y el 6 de enero.
   · Para verlo antes (vista previa): agregar ?festivo=1 a la URL.
     ?festivo=0 lo apaga. El botón 🎄 del header también lo prende/apaga.
   · Optimizado para celulares y compus modestas: sprites pre-renderizados
     en memoria, densidad adaptativa según pantalla/hardware y pausa
     automática cuando la pestaña queda en segundo plano.
   ===================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var LS_KEY = "ov-festivo";            // "off" si el usuario lo apagó
  var SS_KEY = "ov-festivo-preview";    // "on" para vista previa fuera de fecha

  function inSeason(d) {
    var m = d.getMonth(), day = d.getDate();
    return (m === 11 && day >= 15) || (m === 0 && day <= 6);
  }
  function safeGet(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function safeSet(store, k, v) { try { if (v == null) store.removeItem(k); else store.setItem(k, v); } catch (e) {} }

  // Parámetro de URL para vista previa
  var param = new URLSearchParams(location.search).get("festivo");
  if (param === "1") { safeSet(sessionStorage, SS_KEY, "on"); safeSet(localStorage, LS_KEY, null); }
  if (param === "0") { safeSet(sessionStorage, SS_KEY, null); safeSet(localStorage, LS_KEY, "off"); }

  // Vista previa de fechas: ?fecha=2026-12-24 simula ese día
  var fechaParam = new URLSearchParams(location.search).get("fecha");
  var fechaSimulada = null;
  if (fechaParam && /^\d{4}-\d{2}-\d{2}$/.test(fechaParam)) {
    var pf = fechaParam.split("-");
    var fs = new Date(Number(pf[0]), Number(pf[1]) - 1, Number(pf[2]));
    if (!isNaN(fs.getTime())) fechaSimulada = fs;
  }

  var season = inSeason(fechaSimulada || new Date());
  var preview = safeGet(sessionStorage, SS_KEY) === "on";
  var available = season || preview;
  var active = available && safeGet(localStorage, LS_KEY) !== "off";

  if (active) root.classList.add("festive");

  var lowSpec = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
                (navigator.deviceMemory && navigator.deviceMemory <= 4);

  var created = [];       // nodos agregados (para poder quitarlos)
  var cleanups = [];      // funciones de limpieza (listeners, animaciones, audio)

  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVGNS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function seeded(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }

  var BULB_COLORS = ["#FF3B3B", "#FFC93C", "#3BE37A", "#3BA7FF", "#FF5FD2", "#FF8A2B"];
  var LIGHT_MODES = [
    { id: "multi", label: "Clásicas" },
    { id: "gold",  label: "Doradas" },
    { id: "party", label: "Fiesta" }
  ];
  var lightModeIdx = 0;

  function syncLightMode() {
    var mode = LIGHT_MODES[lightModeIdx];
    root.setAttribute("data-fx-lights", mode.id);
    var tree = document.querySelector(".fx-tree");
    if (tree) tree.setAttribute("data-lights", mode.id);
    var hint = document.querySelector(".fx-tree-hint-mode");
    if (hint) hint.textContent = mode.label;
  }

  /* ---------- Chispas doradas reutilizables en SVG ---------- */
  function spawnSvgSparkles(svg, ox, oy, count, minDist, maxDist) {
    var sparkCols = ["#FFD447", "#FFEAA0", "#FF3B3B", "#3BE37A", "#FFFFFF", "#3BA7FF"];
    var sparkGroup = svgEl("g", { "class": "fx-spark-group" });
    for (var s = 0; s < count; s++) {
      var ang = (Math.PI * 2 * s) / count + rand(-0.22, 0.22);
      var dist = rand(minDist, maxDist);
      var col = sparkCols[s % sparkCols.length];
      var node;
      if (s % 2 === 0) {
        // Estrellita de 4 puntas dorada/festiva
        var rOut = rand(4.5, 7.5);
        var rIn = rOut * 0.34;
        var pts = [];
        for (var p = 0; p < 8; p++) {
          var pr = p % 2 === 0 ? rOut : rIn;
          var pa = (p * Math.PI) / 4;
          pts.push((ox + pr * Math.cos(pa)).toFixed(1) + "," + (oy + pr * Math.sin(pa)).toFixed(1));
        }
        node = svgEl("polygon", { points: pts.join(" "), fill: col, "class": "fx-spark" });
      } else {
        node = svgEl("circle", {
          cx: ox.toFixed(1),
          cy: oy.toFixed(1),
          r: rand(2.2, 4.4).toFixed(1),
          fill: col,
          "class": "fx-spark"
        });
      }
      node.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
      node.style.setProperty("--dy", (Math.sin(ang) * dist).toFixed(1) + "px");
      node.style.setProperty("--rot", rand(-110, 110).toFixed(0) + "deg");
      sparkGroup.appendChild(node);
    }
    svg.appendChild(sparkGroup);
    setTimeout(function () {
      if (sparkGroup.parentNode) sparkGroup.parentNode.removeChild(sparkGroup);
    }, 900);
  }

  /* ---------- Guirnalda de luces bajo el header ---------- */
  function buildGarland() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    var wrap = document.createElement("div");
    wrap.className = "fx-garland";
    wrap.setAttribute("aria-hidden", "true");
    header.appendChild(wrap);
    created.push(wrap);

    function draw() {
      wrap.textContent = "";
      var w = header.clientWidth;
      var h = wrap.clientHeight || 36;
      var swagW = w < 640 ? 115 : 165;
      var n = Math.max(2, Math.round(w / swagW));
      var sw = w / n, y0 = 2, sag = h - 12;
      var svg = svgEl("svg", { viewBox: "0 0 " + w + " " + h, preserveAspectRatio: "none" });
      var d = "M0 " + y0;
      for (var i = 0; i < n; i++) {
        d += " Q" + (i * sw + sw / 2) + " " + (y0 + 2 * sag) + " " + ((i + 1) * sw) + " " + y0;
      }
      svg.appendChild(svgEl("path", { d: d }));
      wrap.appendChild(svg);

      var perSwag = w < 640 ? 4 : 5, c = 0;
      for (var s = 0; s < n; s++) {
        for (var j = 0; j < perSwag; j++) {
          var t = (j + 0.5) / perSwag;
          var x = s * sw + t * sw;
          var y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + 2 * sag) + t * t * y0;
          var slope = 2 * (1 - t) * (2 * sag) - 2 * t * (2 * sag);
          var ang = Math.atan2(slope, sw) * 180 / Math.PI;
          var b = document.createElement("span");
          b.className = "fx-bulb";
          b.style.left = x + "px";
          b.style.top = (y + 1) + "px";
          b.style.setProperty("--c", BULB_COLORS[c % BULB_COLORS.length]);
          b.style.setProperty("--r", (ang * 0.6) + "deg");
          b.style.setProperty("--d", (-((c * 0.16) % 2.4)).toFixed(2) + "s");
          b.style.setProperty("--wave", (-((c * 0.11) % 1.8)).toFixed(2) + "s");
          b.style.setProperty("--dur", rand(1.1, 2.1).toFixed(2) + "s");
          c++;
          wrap.appendChild(b);
        }
      }
    }
    draw();
    var t;
    function onResize() { clearTimeout(t); t = setTimeout(draw, 140); }
    window.addEventListener("resize", onResize);
    cleanups.push(function () { window.removeEventListener("resize", onResize); });
  }

  /* ---------- Sprites de copos, cristales y bokeh (pre-renderizados 1 sola vez) ---------- */
  function makeSnowSprites(isDark) {
    // 1. Copo redondo esponjoso
    var dot = document.createElement("canvas");
    dot.width = dot.height = 36;
    var dc = dot.getContext("2d");
    dc.shadowColor = isDark ? "rgba(185,228,255,0.75)" : "rgba(18,75,98,0.42)";
    dc.shadowBlur = 6;
    dc.fillStyle = "#FFFFFF";
    dc.beginPath();
    dc.arc(18, 18, 7.5, 0, Math.PI * 2);
    dc.fill();

    // 2. Cristal de nieve de 6 puntas (✻)
    var flake = document.createElement("canvas");
    flake.width = flake.height = 48;
    var fc = flake.getContext("2d");
    fc.translate(24, 24);
    fc.lineCap = "round";
    fc.shadowColor = isDark ? "rgba(180,225,255,0.8)" : "rgba(18,75,98,0.52)";
    fc.shadowBlur = isDark ? 5 : 4.5;
    fc.strokeStyle = "#FFFFFF";
    fc.lineWidth = 2.6;
    for (var a = 0; a < 6; a++) {
      fc.save();
      fc.rotate(a * Math.PI / 3);
      fc.beginPath();
      fc.moveTo(0, 0);
      fc.lineTo(0, -17);
      fc.moveTo(0, -10);
      fc.lineTo(-4.5, -14);
      fc.moveTo(0, -10);
      fc.lineTo(4.5, -14);
      fc.moveTo(0, -5.5);
      fc.lineTo(-3, -8.5);
      fc.moveTo(0, -5.5);
      fc.lineTo(3, -8.5);
      fc.stroke();
      fc.restore();
    }

    // 3. Orbe bokeh luminoso para capa cercana (profundidad 3D)
    var bokeh = document.createElement("canvas");
    bokeh.width = bokeh.height = 56;
    var bc = bokeh.getContext("2d");
    var grd = bc.createRadialGradient(28, 28, 2, 28, 28, 24);
    if (isDark) {
      grd.addColorStop(0, "rgba(255, 255, 255, 0.92)");
      grd.addColorStop(0.45, "rgba(215, 240, 255, 0.45)");
      grd.addColorStop(1, "rgba(185, 228, 255, 0)");
    } else {
      grd.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      grd.addColorStop(0.5, "rgba(235, 248, 255, 0.5)");
      grd.addColorStop(1, "rgba(140, 195, 215, 0)");
    }
    bc.fillStyle = grd;
    bc.beginPath();
    bc.arc(28, 28, 24, 0, Math.PI * 2);
    bc.fill();

    return { dot: dot, flake: flake, bokeh: bokeh };
  }

  /* ---------- Nieve 2.0 con profundidad parallax y viento suave ---------- */
  function buildSnow() {
    var canvas = document.createElement("canvas");
    canvas.className = "fx-snow";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    created.push(canvas);
    var ctx = canvas.getContext("2d");
    var flakes = [], W = 0, H = 0, dpr = 1, raf = 0, lastTs = 0;
    var spritesLight = makeSnowSprites(false);
    var spritesDark = makeSnowSprites(true);

    var wind = 0;
    var targetWind = 0;
    var lastScrollY = window.scrollY || 0;
    var scrollVel = 0;

    function newFlake(anywhere) {
      var roll = Math.random();
      // 0 = fondo lejano, 1 = plano medio, 2 = primer plano bokeh/cristal
      var layer = roll < 0.30 ? 0 : (roll < 0.82 ? 1 : 2);
      var kind = layer === 2
        ? (Math.random() < 0.55 ? "bokeh" : "flake")
        : (layer === 1 && Math.random() < 0.46 ? "flake" : "dot");
      var size = layer === 0
        ? rand(3.0, 5.2)
        : (layer === 1 ? (kind === "flake" ? rand(6.2, 10.5) : rand(4.5, 7.5)) : rand(10.5, 16.5));
      var depthSpeed = layer === 0 ? 0.58 : (layer === 1 ? 1.0 : 1.48);

      return {
        x: rand(0, W || 1200),
        y: anywhere ? rand(-20, H || 800) : rand(-38, -10),
        layer: layer,
        kind: kind,
        size: size,
        vy: rand(0.65, 1.45) * depthSpeed,
        swayAmp: rand(0.35, 1.15) * (0.65 + layer * 0.3),
        swaySpd: rand(0.0007, 0.0018),
        ph: rand(0, Math.PI * 2),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-0.017, 0.017),
        alpha: layer === 0 ? rand(0.36, 0.58) : (layer === 1 ? rand(0.66, 0.92) : rand(0.75, 0.98))
      };
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      var isMobile = W < 640;
      dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, lowSpec ? 1.25 : 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var target = isMobile ? 38 : (lowSpec || W < 1024 ? 62 : 96);
      while (flakes.length < target) flakes.push(newFlake(true));
      if (flakes.length > target) flakes.length = target;
    }

    function onPointerMove(ev) {
      if (!W || ev.pointerType === "touch") return;
      var norm = (ev.clientX / W) * 2 - 1; // -1 a +1
      targetWind = norm * 0.75;
    }

    function onScroll() {
      var curY = window.scrollY || 0;
      var dy = curY - lastScrollY;
      lastScrollY = curY;
      scrollVel = Math.max(-18, Math.min(18, scrollVel + dy * 0.14));
    }

    function frame(ts) {
      if (root.classList.contains("reading-mode")) {
        ctx.clearRect(0, 0, W, H);
        lastTs = ts;
        raf = requestAnimationFrame(frame);
        return;
      }
      var dt = lastTs ? Math.min((ts - lastTs) / 16.667, 2.5) : 1;
      lastTs = ts;

      // Brisa suave natural + respuesta al puntero
      var naturalBreeze = Math.sin(ts * 0.00028) * 0.28;
      wind += ((targetWind + naturalBreeze) - wind) * 0.04 * dt;
      scrollVel *= Math.pow(0.86, dt);

      ctx.clearRect(0, 0, W, H);
      var isDark = root.getAttribute("data-theme") === "dark";
      var sp = isDark ? spritesDark : spritesLight;

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        var depthFactor = f.layer === 0 ? 0.55 : (f.layer === 1 ? 1.0 : 1.55);
        f.y += (f.vy - scrollVel * 0.12 * depthFactor) * dt;
        f.x += (Math.sin(ts * f.swaySpd + f.ph) * f.swayAmp + wind * depthFactor) * dt;

        if (f.y > H + 26) {
          flakes[i] = newFlake(false);
          continue;
        } else if (f.y < -42) {
          f.y = H + 20;
        }
        if (f.x < -26) f.x = W + 22;
        else if (f.x > W + 26) f.x = -22;

        var d = f.size * 2;
        ctx.globalAlpha = f.alpha;
        if (f.kind === "flake") {
          f.rot += f.vrot * dt;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(sp.flake, -f.size, -f.size, d, d);
          ctx.restore();
        } else if (f.kind === "bokeh") {
          ctx.drawImage(sp.bokeh, f.x - f.size, f.y - f.size, d, d);
        } else {
          ctx.drawImage(sp.dot, f.x - f.size, f.y - f.size, d, d);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }

    function onVis() {
      cancelAnimationFrame(raf);
      lastTs = 0;
      if (!document.hidden) raf = requestAnimationFrame(frame);
    }

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    cleanups.push(function () {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    });
  }

  /* ---------- Árbol de Navidad grande (hero) ---------- */
  function treeSVG() {
    var svg = svgEl("svg", {
      "class": "fx-tree",
      viewBox: "0 0 320 400",
      role: "button",
      tabindex: "0",
      "aria-label": "Árbol navideño interactivo: tocá para cambiar las luces y lanzar chispas"
    });
    var defs = svgEl("defs", {});
    var g1 = svgEl("linearGradient", { id: "fxTreeGrad", x1: "0", y1: "0", x2: "1", y2: "1" });
    g1.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#2BA866" }));
    g1.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#0A4A2A" }));
    var g2 = svgEl("radialGradient", { id: "fxStarGlow" });
    g2.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#FFE38A", "stop-opacity": "0.95" }));
    g2.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#FFE38A", "stop-opacity": "0" }));
    var g3 = svgEl("radialGradient", { id: "fxTreeAura" });
    g3.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#E2B33C", "stop-opacity": "0.24" }));
    g3.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#E2B33C", "stop-opacity": "0" }));
    defs.appendChild(g1); defs.appendChild(g2); defs.appendChild(g3);
    svg.appendChild(defs);

    svg.appendChild(svgEl("ellipse", { cx: "160", cy: "235", rx: "130", ry: "145", fill: "url(#fxTreeAura)", "class": "fx-tree-aura" }));
    svg.appendChild(svgEl("ellipse", { cx: "160", cy: "374", rx: "112", ry: "14", fill: "rgba(255,255,255,0.22)" }));

    var body = svgEl("g", { "class": "fx-tree-body" });
    body.appendChild(svgEl("rect", { x: "144", y: "318", width: "32", height: "40", rx: "4", fill: "#6B4226" }));
    var tiers = [
      "M160 178 L44 318 Q73 330 102 318 Q131 332 160 318 Q189 332 218 318 Q247 330 276 318 Z",
      "M160 108 L72 238 Q101 250 130 238 Q160 252 190 238 Q219 250 248 238 Z",
      "M160 52 L102 156 Q131 168 160 156 Q189 168 218 156 Z"
    ];
    tiers.forEach(function (d) { body.appendChild(svgEl("path", { d: d, fill: "url(#fxTreeGrad)", stroke: "#0A3D22", "stroke-width": "2", "stroke-linejoin": "round" })); });
    ["M140 88 L160 52 L180 88 Q170 82 160 90 Q150 82 140 88Z", "M122 140 L160 108 L198 140 Q180 132 160 142 Q140 132 122 140Z"].forEach(function (d) {
      body.appendChild(svgEl("path", { d: d, fill: "#FFFFFF", opacity: ".85" }));
    });
    ["M112 138 Q160 162 210 128", "M86 214 Q160 246 236 198", "M60 296 Q160 334 262 276"].forEach(function (d) {
      body.appendChild(svgEl("path", { d: d, "class": "fx-tinsel", fill: "none", stroke: "#E2B33C", "stroke-width": "3", "stroke-linecap": "round" }));
    });
    var orns = [[132, 124, 6], [186, 120, 5], [160, 146, 6], [108, 200, 7], [150, 222, 6], [204, 206, 7], [226, 226, 5], [92, 226, 5],
                [84, 284, 7], [124, 306, 6], [170, 300, 8], [214, 292, 7], [250, 300, 6], [146, 268, 5], [196, 262, 5], [118, 254, 4]];
    var cols = ["#FF3B3B", "#FFC93C", "#3BA7FF", "#FF5FD2", "#FFFFFF", "#FF8A2B"];
    orns.forEach(function (o, i) {
      var c = cols[i % cols.length];
      var circ = svgEl("circle", { cx: o[0], cy: o[1], r: o[2], fill: c, "class": "fx-orn" });
      circ.style.setProperty("--d", (-rand(0, 2)).toFixed(2) + "s");
      circ.style.setProperty("--dur", rand(0.8, 2).toFixed(2) + "s");
      body.appendChild(circ);
      body.appendChild(svgEl("circle", { cx: o[0] - o[2] / 3, cy: o[1] - o[2] / 3, r: Math.max(1, o[2] / 3.5), fill: "#fff", opacity: ".7" }));
    });
    body.appendChild(svgEl("circle", { cx: "160", cy: "46", r: "40", fill: "url(#fxStarGlow)", "class": "fx-top-glow" }));
    var pts = [];
    for (var k = 0; k < 10; k++) {
      var R = k % 2 ? 10 : 24, a = -Math.PI / 2 + k * Math.PI / 5;
      pts.push((160 + R * Math.cos(a)).toFixed(1) + "," + (46 + R * Math.sin(a)).toFixed(1));
    }
    body.appendChild(svgEl("polygon", { points: pts.join(" "), fill: "#FFD447", stroke: "#E2A400", "stroke-width": "2", "stroke-linejoin": "round", "class": "fx-top-star" }));
    svg.appendChild(body);

    var gifts = [[70, 330, 46, 40, "#C8102E", "#FFD447"], [206, 336, 40, 34, "#1E7AD9", "#FFFFFF"], [118, 344, 32, 26, "#11603A", "#FF3B3B"], [250, 346, 30, 24, "#E2B33C", "#C8102E"]];
    gifts.forEach(function (gf, i) {
      var g = svgEl("g", { "class": "fx-gift" });
      g.style.setProperty("--d", (i * 0.6) + "s");
      g.appendChild(svgEl("rect", { x: gf[0], y: gf[1], width: gf[2], height: gf[3], rx: "3", fill: gf[4] }));
      g.appendChild(svgEl("rect", { x: gf[0] + gf[2] / 2 - 3, y: gf[1], width: "6", height: gf[3], fill: gf[5] }));
      g.appendChild(svgEl("rect", { x: gf[0], y: gf[1] + gf[3] / 2 - 3, width: gf[2], height: "6", fill: gf[5] }));
      g.appendChild(svgEl("path", { d: "M" + (gf[0] + gf[2] / 2) + " " + gf[1] + " q-10 -12 -14 -2 q4 6 14 2 q10 -12 14 -2 q-4 6 -14 2", fill: gf[5] }));
      svg.appendChild(g);
    });

    var burstTimer = 0;
    function triggerTreeBurst(ev) {
      if (root.classList.contains("reading-mode")) return;
      lightModeIdx = (lightModeIdx + 1) % LIGHT_MODES.length;
      syncLightMode();
      svg.classList.remove("fx-burst");
      void svg.getBoundingClientRect();
      svg.classList.add("fx-burst");
      clearTimeout(burstTimer);
      burstTimer = setTimeout(function () { svg.classList.remove("fx-burst"); }, 820);

      var ox = 160, oy = 46;
      var rect = svg.getBoundingClientRect();
      if (ev && typeof ev.clientX === "number" && (ev.clientX || ev.clientY) && rect.width > 0 && rect.height > 0) {
        ox = ((ev.clientX - rect.left) / rect.width) * 320;
        oy = ((ev.clientY - rect.top) / rect.height) * 400;
      }
      spawnSvgSparkles(svg, ox, oy, 20, 32, 86);
    }

    svg.addEventListener("click", triggerTreeBurst);
    svg.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        triggerTreeBurst(null);
      }
    });

    return svg;
  }

  /* ---------- Bosquecito (pie del hero y footer) ---------- */
  function forestSVG(seed, height, withLights) {
    var r = seeded(seed);
    var svg = svgEl("svg", { viewBox: "0 0 1200 " + height, preserveAspectRatio: "xMidYMax slice", "aria-hidden": "true" });
    var greens = ["#0F5A35", "#137044", "#0B4429", "#1A7F4D"];
    var x = -20;
    while (x < 1220) {
      var th = height * (0.45 + r() * 0.5), tw = th * (0.55 + r() * 0.15);
      var base = height - 14;
      var g = svgEl("g", { "class": "fx-ft" });
      g.style.setProperty("--d", (-r() * 6).toFixed(2) + "s");
      var col = greens[Math.floor(r() * greens.length)];
      for (var k = 0; k < 3; k++) {
        var top = base - th + k * th * 0.22, bot = base - th * 0.42 + k * th * 0.21, half = tw * (0.32 + k * 0.1);
        g.appendChild(svgEl("path", { d: "M" + x + " " + top + " L" + (x - half) + " " + bot + " L" + (x + half) + " " + bot + " Z", fill: col }));
      }
      if (withLights && r() > 0.35) {
        for (var l = 0; l < 3; l++) {
          var ly = base - th * (0.25 + r() * 0.5), lx = x + (r() - 0.5) * tw * 0.4;
          var c = BULB_COLORS[Math.floor(r() * BULB_COLORS.length)];
          var dot = svgEl("circle", { cx: lx.toFixed(1), cy: ly.toFixed(1), r: "2.4", fill: c, "class": "fx-fl" });
          dot.style.setProperty("--d", (-r() * 2).toFixed(2) + "s");
          dot.style.setProperty("--dur", (0.8 + r() * 1.2).toFixed(2) + "s");
          g.appendChild(dot);
        }
      }
      svg.appendChild(g);
      x += tw * (0.55 + r() * 0.5);
    }
    var wave = "M0 " + (height - 16) + " Q150 " + (height - 28) + " 300 " + (height - 16) + " T600 " + (height - 16) + " T900 " + (height - 16) + " T1200 " + (height - 16);
    var groundGroup = svgEl("g", {});
    groundGroup.appendChild(svgEl("path", { d: wave + " V" + height + " H0 Z", fill: "currentColor", opacity: "0.9" }));
    groundGroup.appendChild(svgEl("path", { d: wave, fill: "none", stroke: "#FFFFFF", "stroke-width": "3.5", opacity: "0.85" }));
    svg.appendChild(groundGroup);
    return svg;
  }

  /* ---------- Esferas colgantes exclusivas para Preguntas Frecuentes (#faq) ---------- */
  function buildFaq() {
    var faqList = document.querySelector("#faq .faq-list");
    if (!faqList || !faqList.parentNode) return;

    var banner = document.createElement("div");
    banner.className = "fx-faq-banner";
    banner.setAttribute("aria-hidden", "true");

    var svg = svgEl("svg", { viewBox: "0 0 460 72" });
    svg.appendChild(svgEl("path", {
      d: "M8 10 Q115 26 230 12 T452 14",
      fill: "none",
      stroke: "#11603A",
      "stroke-width": "3.2",
      "stroke-linecap": "round"
    }));
    svg.appendChild(svgEl("path", {
      d: "M8 10 Q115 26 230 12 T452 14",
      fill: "none",
      stroke: "#E2B33C",
      "stroke-width": "1.4",
      "stroke-dasharray": "5 6",
      "stroke-linecap": "round"
    }));

    var baubles = [
      { x: 58,  yTop: 15, len: 24, r: 12, fill: "#C8102E", band: "#FFD447", dur: "3.8s", d: "-0.4s" },
      { x: 162, yTop: 16, len: 32, r: 14, fill: "#E2B33C", band: "#FFFFFF", dur: "4.6s", d: "-1.5s" },
      { x: 280, yTop: 12, len: 26, r: 12, fill: "#11603A", band: "#FFD447", dur: "4.1s", d: "-2.3s" },
      { x: 392, yTop: 14, len: 30, r: 13, fill: "#C8102E", band: "#FFFFFF", dur: "4.9s", d: "-0.9s" }
    ];

    baubles.forEach(function (b) {
      var g = svgEl("g", { "class": "fx-faq-bauble" });
      g.style.setProperty("--dur", b.dur);
      g.style.setProperty("--d", b.d);
      var cy = b.yTop + b.len + b.r;
      g.appendChild(svgEl("line", { x1: b.x, y1: b.yTop, x2: b.x, y2: b.yTop + b.len, stroke: "#C99A26", "stroke-width": "1.6" }));
      g.appendChild(svgEl("rect", { x: b.x - 4, y: b.yTop + b.len - 3, width: "8", height: "5", rx: "1.5", fill: "#E2B33C" }));
      g.appendChild(svgEl("circle", { cx: b.x, cy: cy, r: b.r, fill: b.fill }));
      g.appendChild(svgEl("path", {
        d: "M" + (b.x - b.r + 1) + " " + cy + " Q" + b.x + " " + (cy + 4) + " " + (b.x + b.r - 1) + " " + cy,
        fill: "none",
        stroke: b.band,
        "stroke-width": "2.2",
        "stroke-linecap": "round"
      }));
      g.appendChild(svgEl("circle", { cx: b.x - b.r * 0.35, cy: cy - b.r * 0.35, r: (b.r * 0.24).toFixed(1), fill: "#FFFFFF", opacity: "0.7" }));
      g.addEventListener("click", function () {
        if (root.classList.contains("reading-mode")) return;
        spawnSvgSparkles(svg, b.x, cy, 10, 14, 34);
      });
      svg.appendChild(g);
    });

    banner.appendChild(svg);
    faqList.parentNode.insertBefore(banner, faqList);
    created.push(banner);
  }

  /* ---------- Cuenta regresiva y texto del cartel según la fecha ---------- */
  function badgeText(d) {
    var m = d.getMonth(), day = d.getDate(), y = d.getFullYear();
    var today = new Date(y, m, day);
    if (m === 11 && day >= 24 && day <= 25) return "🎅 ¡Feliz Navidad! · Que se cumplan tus metas";
    if (m === 11 && day >= 26) {
      var dNewYear = Math.round((new Date(y + 1, 0, 1) - today) / 86400000);
      return "🎆 ¡Se viene el " + (y + 1) + "! · Faltan " + dNewYear + (dNewYear === 1 ? " día" : " días");
    }
    if (m === 0 && day <= 6) return "🥂 ¡Feliz " + y + "! · Nuevo año, nuevo rumbo";
    var dXmas = Math.round((new Date(y, 11, 25) - today) / 86400000);
    if (dXmas === 1) return "🎄 ¡Felices Fiestas! · Falta 1 día para Navidad";
    if (dXmas > 1 && dXmas <= 20) return "🎄 ¡Felices Fiestas! · Faltan " + dXmas + " días para Navidad";
    return "🎄 ¡Felices Fiestas! · Armamos el arbolito";
  }

  function buildHero() {
    var hero = document.querySelector(".hero");
    if (!hero) return;

    var stars = document.createElement("div");
    stars.className = "fx-stars";
    stars.setAttribute("aria-hidden", "true");
    var starCount = window.innerWidth < 640 ? 18 : 32;
    for (var i = 0; i < starCount; i++) {
      var s = document.createElement("span");
      s.className = i % 5 === 0 ? "fx-star fx-star-cross" : "fx-star";
      s.style.left = rand(2, 98) + "%";
      s.style.top = rand(4, 72) + "%";
      s.style.setProperty("--s", rand(2.2, 4.8).toFixed(1) + "px");
      s.style.setProperty("--d", (-rand(0, 3)).toFixed(2) + "s");
      s.style.setProperty("--dur", rand(2, 4.5).toFixed(2) + "s");
      stars.appendChild(s);
    }
    // Estrellas fugaces ocasionales en el cielo del hero
    for (var sh = 0; sh < 2; sh++) {
      var shooter = document.createElement("span");
      shooter.className = "fx-shooting-star";
      shooter.style.top = (sh === 0 ? "12%" : "26%");
      shooter.style.left = (sh === 0 ? "18%" : "52%");
      shooter.style.setProperty("--delay", sh === 0 ? "2.5s" : "8.5s");
      shooter.style.setProperty("--dur", sh === 0 ? "9.5s" : "13.5s");
      stars.appendChild(shooter);
    }
    hero.insertBefore(stars, hero.firstChild);
    created.push(stars);

    var inner = hero.querySelector(".hero-inner");
    if (inner) {
      var badge = document.createElement("p");
      badge.className = "fx-badge";
      badge.textContent = badgeText(fechaSimulada || new Date());
      inner.insertBefore(badge, inner.firstChild);
      created.push(badge);
    }

    var title = hero.querySelector(".hero-title");
    if (title && !title.querySelector(".fx-word")) {
      var last = title.lastChild;
      if (last && last.nodeType === 3 && last.textContent.trim()) {
        var span = document.createElement("span");
        span.className = "fx-word";
        span.textContent = last.textContent;
        title.replaceChild(span, last);
      }
    }

    var visual = hero.querySelector(".hero-visual");
    if (visual) {
      var tree = treeSVG();
      visual.appendChild(tree);
      created.push(tree);

      var hint = document.createElement("p");
      hint.className = "fx-tree-hint";
      hint.appendChild(document.createTextNode("✨ Tocá el árbol · Luces: "));
      var modeSpan = document.createElement("strong");
      modeSpan.className = "fx-tree-hint-mode";
      modeSpan.textContent = LIGHT_MODES[lightModeIdx].label;
      hint.appendChild(modeSpan);
      visual.appendChild(hint);
      created.push(hint);
    }

    var forest = document.createElement("div");
    forest.className = "fx-forest";
    forest.style.color = "var(--bg)";
    forest.setAttribute("aria-hidden", "true");
    forest.appendChild(forestSVG(7, 110, true));
    hero.appendChild(forest);
    created.push(forest);
  }

  function buildFooter() {
    var footer = document.querySelector(".site-footer");
    if (!footer) return;
    var trees = document.createElement("div");
    trees.className = "fx-footer-trees";
    trees.style.color = "var(--bg)";
    trees.setAttribute("aria-hidden", "true");
    var svg = forestSVG(42, 80, true);
    svg.removeChild(svg.lastChild);
    trees.appendChild(svg);
    footer.insertBefore(trees, footer.firstChild);
    created.push(trees);

    var now = fechaSimulada || new Date();
    var year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    var msg = document.createElement("p");
    msg.className = "fx-footer-msg";
    msg.textContent = "🎄 ¡Felices Fiestas y un " + year + " lleno de nuevos rumbos! ✨";
    var container = footer.querySelector(".container");
    footer.insertBefore(msg, container || null);
    created.push(msg);
  }

  /* ---------- Audio ambiental navideño opcional (WebAudio, apagado por defecto) ---------- */
  function buildAudioControl() {
    var actions = document.querySelector(".header-actions");
    var toggleBtn = actions ? actions.querySelector(".fx-toggle") : null;
    if (!actions) return;

    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-btn fx-audio-toggle";
    btn.setAttribute("aria-pressed", "false");

    var playing = false;
    var ctx = null;
    var master = null;
    var timer = 0;
    var step = 0;

    // Melodía suave estilo cajita musical (dominio público: Noche de Paz / campanitas de invierno)
    var STEP_SEC = 0.42;
    var MELODY = [
      // [freqMelody, freqBass] (null = silencio/sostener)
      [392.00, 130.81], [440.00, null],   [392.00, null],   [329.63, 196.00],
      [null, null],     [null, null],     [392.00, 130.81], [440.00, null],
      [392.00, null],   [329.63, 196.00], [null, null],     [null, null],
      [587.33, 196.00], [null, null],     [587.33, null],   [493.88, 246.94],
      [null, null],     [null, null],     [523.25, 130.81], [null, null],
      [523.25, null],   [392.00, 196.00], [null, null],     [null, null],
      [440.00, 174.61], [null, null],     [440.00, null],   [523.25, 220.00],
      [493.88, null],   [440.00, null],   [392.00, 130.81], [440.00, null],
      [392.00, null],   [329.63, 196.00], [null, null],     [null, null],
      [587.33, 196.00], [null, null],     [587.33, null],   [659.25, 246.94],
      [587.33, null],   [493.88, null],   [523.25, 130.81], [null, null],
      [659.25, null],   [null, null],     [523.25, 196.00], [392.00, null],
      [329.63, 130.81], [392.00, null],   [349.23, 196.00], [293.66, null],
      [261.63, 130.81], [null, null],     [null, null],     [null, null]
    ];

    function playBell(freq, time, dur, gainPeak, type) {
      if (!ctx || !master) return;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(gainPeak, time + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }

    function tick() {
      if (!playing || !ctx) return;
      var now = ctx.currentTime;
      var item = MELODY[step % MELODY.length];
      if (item[0]) {
        playBell(item[0], now + 0.02, 1.35, 0.24, "sine");
        playBell(item[0] * 2, now + 0.02, 0.65, 0.045, "triangle");
      }
      if (item[1]) {
        playBell(item[1], now + 0.02, 1.9, 0.14, "triangle");
      }
      step++;
    }

    function syncBtn() {
      btn.textContent = playing ? "🔔" : "🔕";
      btn.setAttribute("aria-pressed", playing ? "true" : "false");
      btn.classList.toggle("is-playing", playing);
      btn.title = playing ? "Silenciar música navideña" : "Activar música navideña suave";
      btn.setAttribute("aria-label", btn.title);
    }

    function stopAudio() {
      playing = false;
      clearInterval(timer);
      timer = 0;
      if (master && ctx) {
        try {
          var t = ctx.currentTime;
          master.gain.cancelScheduledValues(t);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
          master.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        } catch (e) {}
      }
      if (ctx) {
        var closing = ctx;
        ctx = null;
        master = null;
        setTimeout(function () { try { closing.close(); } catch (e) {} }, 280);
      }
      syncBtn();
    }

    function startAudio() {
      if (root.classList.contains("reading-mode")) return;
      try {
        ctx = new AudioCtx();
        if (ctx.state === "suspended") ctx.resume();
        var filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 2600;
        master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, ctx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.6);
        master.connect(filter);
        filter.connect(ctx.destination);

        playing = true;
        step = 0;
        tick();
        timer = setInterval(tick, STEP_SEC * 1000);
        syncBtn();
      } catch (e) {
        stopAudio();
      }
    }

    btn.addEventListener("click", function () {
      if (playing) stopAudio();
      else startAudio();
    });

    var obs = new MutationObserver(function () {
      if (playing && root.classList.contains("reading-mode")) stopAudio();
    });
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });

    syncBtn();
    actions.insertBefore(btn, toggleBtn || actions.firstChild);
    created.push(btn);
    cleanups.push(function () {
      obs.disconnect();
      stopAudio();
    });
  }

  function enable() {
    root.classList.add("festive");
    syncLightMode();
    buildGarland();
    buildSnow();
    buildHero();
    buildFaq();
    buildFooter();
    buildAudioControl();
  }
  function disable() {
    root.classList.remove("festive");
    root.removeAttribute("data-fx-lights");
    cleanups.forEach(function (fn) { fn(); });
    cleanups = [];
    created.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    created = [];
  }

  /* ---------- Botón 🎄 para prender/apagar ---------- */
  function buildToggle() {
    var actions = document.querySelector(".header-actions");
    if (!actions) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-btn fx-toggle";
    btn.textContent = "🎄";
    function sync() {
      var on = root.classList.contains("festive");
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.title = on ? "Apagar decoración navideña" : "Encender decoración navideña";
      btn.setAttribute("aria-label", btn.title);
    }
    btn.addEventListener("click", function () {
      if (root.classList.contains("festive")) {
        disable();
        safeSet(localStorage, LS_KEY, "off");
      } else {
        safeSet(localStorage, LS_KEY, null);
        if (!season) safeSet(sessionStorage, SS_KEY, "on");
        enable();
      }
      sync();
    });
    actions.insertBefore(btn, actions.firstChild);
    sync();
  }

  function init() {
    if (!available) return;
    buildToggle();
    if (active) enable();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
