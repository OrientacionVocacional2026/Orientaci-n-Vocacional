/* =====================================================================
   script.js — lógica de la página (JavaScript puro, sin frameworks)
   ===================================================================== */

(function () {

  "use strict";

  const { h, svg, clear, safeUrl } = window.OVUI;

  function iconHeart(filled) {
    return svg("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: filled ? "currentColor" : "none", stroke: "currentColor", "stroke-width": 2 }, [
      svg("path", { d: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" })
    ]);
  }
  function iconCheckBox() {
    return svg("svg", { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "aria-hidden": "true" }, [
      svg("path", { d: "M9 11l3 3L22 4" }),
      svg("path", { d: "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" })
    ]);
  }
  function iconArrowRight(cls) {
    return svg("svg", Object.assign({ width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2 }, cls ? { class: cls } : null), [
      svg("line", { x1: 5, y1: 12, x2: 19, y2: 12 }),
      svg("polyline", { points: "12 5 19 12 12 19" })
    ]);
  }
  function iconDownload(size) {
    const s = size || 18;
    return svg("svg", { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2 }, [
      svg("path", { d: "M12 3v12" }),
      svg("polyline", { points: "7 10 12 15 17 10" }),
      svg("path", { d: "M5 19h14" })
    ]);
  }
  function iconSpeaker() {
    return svg("svg", { width: 17, height: 17, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2 }, [
      svg("path", { d: "M11 5 6 9H2v6h4l5 4V5z" }),
      svg("path", { d: "M15.5 8.5a5 5 0 0 1 0 7" }),
      svg("path", { d: "M18.5 5.5a9 9 0 0 1 0 13" })
    ]);
  }
  function iconWhatsapp() {
    return svg("svg", { width: 17, height: 17, viewBox: "0 0 24 24", fill: "currentColor" }, [
      svg("path", { d: "M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.35 5.07L2 22l5.06-1.33A9.94 9.94 0 0 0 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-1.6 0-3.09-.46-4.35-1.26l-.31-.19-3.01.79.8-2.93-.2-.3A7.95 7.95 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8zm4.4-5.9c-.24-.12-1.43-.71-1.65-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.44-1.34-1.68-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.47-.39-.4-.54-.41-.14-.01-.3-.01-.46-.01-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.13 3.64.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.43-.58 1.63-1.15.2-.57.2-1.05.14-1.15-.06-.1-.22-.16-.46-.28z" })
    ]);
  }

  const grid = document.getElementById("careersGrid");
  const searchInput = document.getElementById("searchInput");
  const searchClearBtn = document.getElementById("searchClear");
  const searchSuggestions = document.getElementById("searchSuggestions");
  const searchHint = document.getElementById("searchHint");
  const chipsWrap = document.getElementById("categoryChips");
  const titleChipsWrap = document.getElementById("titleChips");
  const modalityChipsWrap = document.getElementById("modalityChips");
  const durationChipsWrap = document.getElementById("durationChips");
  const institutionSelect = document.getElementById("institutionFilter");
  const locationChipsWrap = document.getElementById("locationChips");
  const cityFilter = document.getElementById("cityFilter");
  const sortSelect = document.getElementById("sortSelect");
  const clearFiltersBtn = document.getElementById("clearFilters");
  const filtersToggleBtn = document.getElementById("filtersToggle");
  const filtersPanel = document.getElementById("filtersPanel");
  const filtersActiveBadge = document.getElementById("filtersActiveBadge");
  const resultsCount = document.getElementById("resultsCount");
  const noResults = document.getElementById("noResults");
  const totalCarrerasEl = document.getElementById("totalCarreras");

  let activeCategory = "Todas";
  let activeTitleType = "Todos";
  let activeModality = "Todas";
  let activeDuration = "Todas";
  let activeInstitution = "todas";
  let activeProvince = "Todas";
  let activeCity = "todas";
  let activeSort = "relevancia";
  let query = "";
  let showOnlyFavorites = false;

  totalCarrerasEl.textContent = CAREERS.length;
  const totalCarrerasContactoEl = document.getElementById("totalCarrerasContacto");
  if (totalCarrerasContactoEl) totalCarrerasContactoEl.textContent = CAREERS.length;

  /* ---------------------- Estadísticas del sitio ---------------------- */
  (function renderSiteStats() {
    const statsEl = document.getElementById("siteStats");
    if (!statsEl) return;
    const totalInstituciones = Object.keys(INSTITUCIONES).length;
    const totalCategorias = new Set(CAREERS.map(c => c.categoria)).size;
    const conFuenteReal = CAREERS.filter(c =>
      c.salario && c.salario.fuentes && c.salario.fuentes.length &&
      !c.salario.fuentes[0].startsWith("Estimación interna")
    ).length;
    const pctReal = Math.round((conFuenteReal / CAREERS.length) * 100);

    clear(statsEl);
    [
      [String(CAREERS.length), "Carreras"],
      [String(totalInstituciones), "Instituciones"],
      [String(totalCategorias), "Áreas de estudio"],
      [pctReal + "%", "Con sueldo de fuentes relevadas"]
    ].forEach(([num, label]) => {
      statsEl.appendChild(h("div", { class: "stat-item" }, [
        h("span", { class: "stat-number" }, num),
        h("span", { class: "stat-label" }, label)
      ]));
    });
  })();

  /* ---------------------- Tipo de título y modalidad (derivados) ---------------------- */
  function tipoTitulo(nombre) {
    const n = nombre.toLowerCase();
    if (n.startsWith("licenciatura")) return "Licenciatura";
    if (n.startsWith("ingeniería") || n.startsWith("ingenieria")) return "Ingeniería";
    if (n.startsWith("tecnicatura") || n.startsWith("técnico") || n.startsWith("tecnico")) return "Tecnicatura";
    if (n.startsWith("profesorado")) return "Profesorado";
    if (n.startsWith("analista universitario")) return "Analista Universitario";
    if (n.startsWith("doctorado")) return "Posgrado";
    return "Otros títulos";
  }

  // Modalidad de cada carrera. Si la carrera trae el campo modalidadTipo
  // (por ejemplo ["virtual"] o ["presencial", "virtual"]) se usa tal cual.
  // Si no lo trae, se deduce como antes: Siglo 21 es virtual y cualquier
  // otra institución se considera presencial (con el detalle fino aclarado
  // en el campo modalidadInstituciones de esa carrera).
  function institucionIds(career) {
    return Array.isArray(career.institucion) ? career.institucion : (career.institucion ? [career.institucion] : []);
  }
  function modalidadesDe(career) {
    if (Array.isArray(career.modalidadTipo) && career.modalidadTipo.length) return career.modalidadTipo;
    const ids = institucionIds(career);
    const out = [];
    if (ids.includes("siglo21")) out.push("virtual");
    if (ids.some(id => id !== "siglo21")) out.push("presencial");
    return out;
  }
  function esVirtual(career) { return modalidadesDe(career).includes("virtual"); }
  function esPresencial(career) { return modalidadesDe(career).includes("presencial"); }
  function esSoloADistancia(career) { return esVirtual(career) && !esPresencial(career); }

  // Ubicación de cada carrera. Cada institución declara dónde funciona
  // (ubicaciones: [{ ciudad, provincia }]) y una carrera puede sobreescribirlo
  // con su propio campo ubicaciones cuando se dicta solo en algunas sedes.
  // Las carreras 100% virtuales figuran donde está su centro de apoyo local.
  const PROVINCIAS_REGION = ["Chaco", "Corrientes", "Formosa", "Santiago del Estero", "Santa Fe", "Salta"];
  const OTRAS_PROVINCIAS = "Otras provincias";
  const CIUDAD_BASE = "Presidencia Roque Sáenz Peña";
  function ubicacionesDe(career) {
    if (Array.isArray(career.ubicaciones) && career.ubicaciones.length) return career.ubicaciones;
    const out = [];
    const vistos = new Set();
    institucionIds(career).forEach(id => {
      const inst = typeof INSTITUCIONES === "object" ? INSTITUCIONES[id] : null;
      ((inst && inst.ubicaciones) || []).forEach(u => {
        const k = u.ciudad + "|" + u.provincia;
        if (!vistos.has(k)) { vistos.add(k); out.push(u); }
      });
    });
    return out;
  }
  function provinciaFiltro(provincia) { return PROVINCIAS_REGION.includes(provincia) ? provincia : OTRAS_PROVINCIAS; }
  function ubicacionTextoCompleto(career) {
    return ubicacionesDe(career).map(u => u.ciudad + " (" + u.provincia + ")").join(" · ");
  }

  /* ---------------------- Instituciones ---------------------- */
  function institucionNombres(institucionField) {
    if (!institucionField) return [];
    const ids = Array.isArray(institucionField) ? institucionField : [institucionField];
    return ids.map(id => (INSTITUCIONES[id] ? INSTITUCIONES[id].nombre : id));
  }

  // Ícono según el tipo de institución (se usa en la tarjeta y en la ficha).
  function institucionIcono(inst) {
    const t = normalizeAccents((inst && inst.tipo) || "").toLowerCase();
    if (/ejercito|armada|fuerza aerea/.test(t)) return "🎖️";
    if (/oficiales|suboficiales|policial|penitenciari|gendarme|seguridad federal/.test(t)) return "🛡️";
    if (/terciari/.test(t)) return "📚";
    if (/universidad privada/.test(t)) return "🎓";
    return "🏛️";
  }

  function buildIngresoBecasNode(inst, isOpen) {
    const ib = inst.ingresoBecas;
    const attrs = { class: "institucion-ingreso", open: !!isOpen };
    if (!ib) {
      const webUrl = safeUrl(inst.web);
      return h("details", attrs, [
        h("summary", null, "Ingreso y becas"),
        h("p", { class: "institucion-ingreso-empty" }, [
          "No encontramos información oficial verificable sobre el proceso de ingreso o becas propias de esta institución. Te recomendamos consultarlo directamente ",
          webUrl ? ["en ", h("a", { href: webUrl, target: "_blank", rel: "noopener noreferrer" }, "su sitio web")] : "por sus canales de contacto",
          "."
        ])
      ]);
    }
    const becasNodes = Array.isArray(ib.becas) && ib.becas.length
      ? [h("p", { class: "institucion-ingreso-label" }, "Becas propias"), h("ul", null, ib.becas.map(b => h("li", null, b)))]
      : [h("p", { class: "institucion-ingreso-label" }, "Becas propias"), h("p", { class: "institucion-ingreso-empty" }, "No encontramos becas propias documentadas para esta institución. Podés acceder igual a las becas nacionales y provinciales (más abajo en esta página).")];
    return h("details", attrs, [
      h("summary", null, "Ingreso y becas"),
      ib.arancel ? h("p", { class: "institucion-ingreso-arancel" }, ib.arancel) : null,
      h("p", { class: "institucion-ingreso-label" }, "Cómo es el ingreso"),
      h("p", null, ib.ingreso),
      becasNodes,
      h("p", { class: "institucion-ingreso-fuente" }, "Fuente: " + ib.fuente)
    ]);
  }

  const institucionesGrid = document.getElementById("institucionesGrid");
  const institucionesProvinceChipsWrap = document.getElementById("institucionesProvinceChips");

  if (institucionesGrid && typeof INSTITUCIONES === "object") {
    let activeInstProvince = "Todas";
    let activeInstQuery = "";
    let activeInstCiudad = "Todas";
    let activeInstTipo = "Todos";
    let activeInstGestion = "Todas";

    // Grupo de la institución a partir de su campo "tipo" (no se inventa nada: sale del dato cargado).
    function grupoTipoInst(inst) {
      const t = normalizeAccents(inst.tipo || "").toLowerCase();
      if (/policia|penitenciari|gendarmeria|prefectura|seguridad aeroportuaria|ejercito|armada|fuerza aerea|oficiales|suboficiales|fuerza de seguridad/.test(t)) return "Fuerzas de seguridad y armadas";
      if (/universidad|facultad/.test(t)) return "Universidades y facultades";
      return "Institutos terciarios";
    }
    function gestionInst(inst) {
      const t = normalizeAccents(inst.tipo || "").toLowerCase();
      if (/privad/.test(t)) return "Privada";
      if (/public|estatal|nacional|policia|penitenciari|ejercito|armada|fuerza aerea|gendarmeria|prefectura|oficiales|suboficiales/.test(t)) return "Pública";
      return null;
    }
    function ciudadDeInstitucion(inst) { const u = inst.ubicaciones || []; return u.length ? u[0].ciudad : null; }
    // La lista de ciudades depende de la provincia elegida (así "Provincia" y "Ciudad" no se pisan):
    // solo muestra las ciudades de esa provincia y se oculta si hay una sola.
    function refrescarCiudadesInst() {
      const sel = document.getElementById("instCiudadSelect");
      if (!sel) return;
      const ciudades = [...new Set(Object.values(INSTITUCIONES)
        .filter(i => activeInstProvince === "Todas" || provinciaDeInstitucion(i) === activeInstProvince)
        .map(ciudadDeInstitucion).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
      if (activeInstCiudad !== "Todas" && !ciudades.includes(activeInstCiudad)) activeInstCiudad = "Todas";
      clear(sel);
      ["Todas"].concat(ciudades).forEach(v => { const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); });
      sel.value = activeInstCiudad;
      const wrap = sel.closest(".inst-select-wrap");
      if (wrap) wrap.hidden = ciudades.length <= 1;
    }
    // Enlace a Google Maps con la dirección cargada (Maps muestra su propio pin; no se guardan coordenadas propias).
    function mapsUrlInst(inst) {
      const vaga = /no verific|exacta|sede en|aprox/i.test(inst.direccion || "");
      const u = (inst.ubicaciones || [])[0] || {};
      const consulta = vaga || !inst.direccion
        ? [inst.nombre, u.ciudad, u.provincia].filter(Boolean).join(", ")
        : inst.direccion;
      return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(consulta);
    }
    const instHaystackCache = {};

    function instHaystack(instId, inst) {
      if (instHaystackCache[instId]) return instHaystackCache[instId];
      const carreras = CAREERS
        .filter(c => institucionIds(c).includes(instId))
        .map(c => c.nombre + " " + (c.categoria || ""))
        .join(" ");
      const ciudades = (inst.ubicaciones || []).map(u => u.ciudad + " " + u.provincia).join(" ");
      const texto = [inst.nombre, inst.tipo, inst.direccion, ciudades, inst.descripcion, carreras].join(" ");
      return (instHaystackCache[instId] = normalizeAccents(texto).toLowerCase());
    }

    function matchesInstQuery(instId, inst) {
      if (!activeInstQuery) return true;
      const hay = instHaystack(instId, inst);
      return activeInstQuery.split(/\s+/).every(t => hay.includes(t));
    }

    /* ---- Comparador de instituciones: estado ---- */
    const MAX_COMPARE_INST = 3;
    const INST_COMPARE_KEY = "ov_compare_instituciones";
    const institucionesCompareBar = document.getElementById("institucionesCompareBar");
    const institucionesCompareBarList = document.getElementById("institucionesCompareBarList");
    const institucionesCompareCount = document.getElementById("institucionesCompareCount");
    const institucionesCompareOpenBtn = document.getElementById("institucionesCompareOpen");
    const institucionesCompareClearBtn = document.getElementById("institucionesCompareClear");
    const institucionesCompareOverlay = document.getElementById("institucionesCompareOverlay");
    const institucionesCompareContent = document.getElementById("institucionesCompareContent");
    const closeInstitucionesCompareBtn = document.getElementById("closeInstitucionesCompare");

    let instCompareList = [];
    try {
      const saved = JSON.parse(localStorage.getItem(INST_COMPARE_KEY) || "[]");
      if (Array.isArray(saved)) instCompareList = saved.filter(id => INSTITUCIONES[id]).slice(0, MAX_COMPARE_INST);
    } catch (e) { /* modo privado o dato corrupto: se ignora */ }

    function isInstInCompare(id) { return instCompareList.includes(id); }
    function saveInstCompareList() {
      try { localStorage.setItem(INST_COMPARE_KEY, JSON.stringify(instCompareList)); } catch (e) { /* modo privado */ }
    }
    function syncInstCompareButtons() {
      document.querySelectorAll(".institucion-compare-toggle").forEach(btn => {
        const active = isInstInCompare(btn.dataset.id);
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
        btn.querySelector(".institucion-compare-label").textContent = active ? "En comparación" : "Comparar";
      });
    }
    function toggleInstCompare(id) {
      const idx = instCompareList.indexOf(id);
      if (idx >= 0) {
        instCompareList.splice(idx, 1);
      } else {
        if (instCompareList.length >= MAX_COMPARE_INST) {
          showToast(`Podés comparar hasta ${MAX_COMPARE_INST} instituciones a la vez.`);
          return;
        }
        instCompareList.push(id);
      }
      saveInstCompareList();
      syncInstCompareButtons();
      renderInstCompareBar();
      if (institucionesCompareOverlay && institucionesCompareOverlay.classList.contains("open")) renderInstitucionesCompareContent();
    }
    function renderInstCompareBar() {
      if (!institucionesCompareBar) return;
      const insts = instCompareList.map(id => ({ id, inst: INSTITUCIONES[id] })).filter(x => x.inst);
      clear(institucionesCompareBarList);
      insts.forEach(({ id, inst }) => {
        institucionesCompareBarList.appendChild(h("span", { class: "inst-compare-bar-chip" }, [
          inst.nombre + " ",
          h("button", { type: "button", class: "inst-compare-bar-remove", "data-id": id, "aria-label": "Quitar " + inst.nombre + " de la comparación" }, "✕")
        ]));
      });
      institucionesCompareCount.textContent = `(${insts.length})`;
      institucionesCompareOpenBtn.disabled = insts.length < 2;
      const visible = insts.length > 0;
      institucionesCompareBar.hidden = !visible;
      institucionesCompareBar.classList.toggle("visible", visible);
    }
    if (institucionesCompareBarList) {
      institucionesCompareBarList.addEventListener("click", (e) => {
        const btn = e.target.closest(".inst-compare-bar-remove");
        if (!btn) return;
        toggleInstCompare(btn.dataset.id);
      });
    }
    if (institucionesCompareClearBtn) {
      institucionesCompareClearBtn.addEventListener("click", () => {
        instCompareList = [];
        saveInstCompareList();
        syncInstCompareButtons();
        renderInstCompareBar();
      });
    }
    function attachInstitucionCompareButtons() {
      document.querySelectorAll(".institucion-compare-toggle").forEach(btn => {
        btn.addEventListener("click", () => toggleInstCompare(btn.dataset.id));
      });
      syncInstCompareButtons();
    }

    /* ---- Comparador de instituciones: contenido del panel ---- */
    function estadisticasDeInstitucion(instId) {
      const carreras = CAREERS.filter(c => institucionIds(c).includes(instId));
      const porCategoria = {};
      carreras.forEach(c => { porCategoria[c.categoria] = (porCategoria[c.categoria] || 0) + 1; });
      const topCategorias = Object.entries(porCategoria).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([cat]) => cat);
      return {
        total: carreras.length,
        investigadas: carreras.filter(c => c.investigado).length,
        soloDistancia: carreras.filter(c => esSoloADistancia(c)).length,
        topCategorias
      };
    }
    function buildInstitucionesCompareNodes(ids) {
      const insts = ids.map(id => ({ id, inst: INSTITUCIONES[id], stats: estadisticasDeInstitucion(id) })).filter(x => x.inst);
      const filas = [
        { label: "Tipo", get: x => x.inst.tipo },
        { label: "Dirección", get: x => "📍 " + x.inst.direccion },
        { label: "Modalidad", get: x => x.inst.modalidad },
        { label: "Carreras en el sitio", get: x => String(x.stats.total) },
        { label: "Ya investigadas a fondo", get: x => x.stats.investigadas + " de " + x.stats.total },
        { label: "100% a distancia", get: x => String(x.stats.soloDistancia) },
        { label: "Áreas más fuertes", get: x => x.stats.topCategorias.length ? x.stats.topCategorias.join(" · ") : "—" },
        { label: "Arancel", get: x => (x.inst.ingresoBecas && x.inst.ingresoBecas.arancel) || "No disponible" },
        { label: "Cómo se ingresa", get: x => (x.inst.ingresoBecas && x.inst.ingresoBecas.ingreso) || "No disponible" },
        { label: "Becas", get: x => {
            const b = x.inst.ingresoBecas && x.inst.ingresoBecas.becas;
            if (!b) return "No disponible";
            return Array.isArray(b) ? b.join(" · ") : b;
          } },
        { label: "Sitio web", get: x => {
            const u = safeUrl(x.inst.web);
            return u ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, u + " →") : "No disponible";
          } }
      ];
      return [
        h("div", { class: "detail-header" }, [
          h("span", { class: "detail-icon", "aria-hidden": "true" }, "🏛️"),
          h("div", null, [
            h("span", { class: "detail-category" }, "Comparador de instituciones"),
            h("h2", { class: "detail-title" }, insts.map(x => x.inst.nombre).join(" vs. "))
          ])
        ]),
        h("div", { class: "compare-table-wrap instituciones-compare-wrap" }, [
          h("table", { class: "compare-table instituciones-table" }, [
            h("thead", null, [
              h("tr", null, [h("th", null, "Institución")].concat(insts.map(x => h("th", null, x.inst.nombre))))
            ]),
            h("tbody", null, filas.map(fila =>
              h("tr", null, [h("td", null, fila.label)].concat(insts.map(x => h("td", null, fila.get(x)))))
            ))
          ])
        ]),
        h("p", { class: "compare-scroll-hint instituciones-scroll-hint" }, "Deslizá hacia los costados para ver todas las columnas →")
      ];
    }
    function renderInstitucionesCompareContent() {
      if (!institucionesCompareContent) return;
      clear(institucionesCompareContent);
      const insts = instCompareList.filter(id => INSTITUCIONES[id]);
      if (insts.length < 2) {
        institucionesCompareContent.appendChild(h("p", { class: "compare-empty" }, 'Elegí al menos 2 instituciones (con el botón "Comparar" de cada tarjeta) para verlas una al lado de la otra acá.'));
        return;
      }
      buildInstitucionesCompareNodes(insts).forEach(n => institucionesCompareContent.appendChild(n));
    }
    function openInstitucionesCompare() {
      renderInstitucionesCompareContent();
      institucionesCompareOverlay.classList.add("open");
      institucionesCompareOverlay.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      institucionesCompareOverlay.scrollTop = 0;
    }
    function closeInstitucionesCompare() {
      institucionesCompareOverlay.classList.remove("open");
      institucionesCompareOverlay.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    if (institucionesCompareOpenBtn) institucionesCompareOpenBtn.addEventListener("click", openInstitucionesCompare);
    if (closeInstitucionesCompareBtn) closeInstitucionesCompareBtn.addEventListener("click", closeInstitucionesCompare);
    if (institucionesCompareOverlay) {
      institucionesCompareOverlay.addEventListener("keydown", (e) => { if (e.key === "Escape") closeInstitucionesCompare(); });
    }

    function provinciaDeInstitucion(inst) {
      const ubs = inst.ubicaciones || [];
      // Usa la provincia de la primera ubicación como representativa de la institución.
      return ubs.length ? ubs[0].provincia : null;
    }

    function renderInstitucionesGrid() {
      if (!institucionesGrid) return;
      clear(institucionesGrid);
      const totalInst = Object.keys(INSTITUCIONES).length;
      const visibles = Object.entries(INSTITUCIONES)
        .filter(([, inst]) => activeInstProvince === "Todas" || provinciaDeInstitucion(inst) === activeInstProvince)
        .filter(([, inst]) => activeInstCiudad === "Todas" || ciudadDeInstitucion(inst) === activeInstCiudad)
        .filter(([, inst]) => activeInstTipo === "Todos" || grupoTipoInst(inst) === activeInstTipo)
        .filter(([, inst]) => activeInstGestion === "Todas" || gestionInst(inst) === activeInstGestion)
        .filter(([instId, inst]) => matchesInstQuery(instId, inst));
      const countEl = document.getElementById("instSearchCount");
      if (countEl) {
        countEl.textContent = (activeInstQuery || activeInstProvince !== "Todas" || activeInstCiudad !== "Todas" || activeInstTipo !== "Todos" || activeInstGestion !== "Todas")
          ? "Mostrando " + visibles.length + " de " + totalInst + " instituciones"
          : "";
      }
      if (!visibles.length) {
        institucionesGrid.appendChild(h("p", { class: "no-results", style: "grid-column:1/-1" }, "No encontramos instituciones con esa búsqueda. Probá con otra palabra o cambiá la provincia."));
        return;
      }
      visibles.forEach(([instId, inst]) => {
        const cantCarreras = CAREERS.filter(c => institucionIds(c).includes(instId)).length;
        const webUrl = safeUrl(inst.web);
        const card = h("article", { class: "institucion-card" }, [
          h("div", { class: "institucion-card-top" }, [
            h("span", { class: "institucion-icon", "aria-hidden": "true" }, institucionIcono(inst)),
            h("span", { class: "institucion-tipo" }, inst.tipo)
          ]),
          h("h3", null, inst.nombre),
          h("p", null, truncateText(inst.descripcion, 130)),
          h("p", { class: "institucion-direccion" }, "📍 " + inst.direccion),
          h("p", { class: "institucion-carreras-count" }, "📚 " + cantCarreras + " " + (cantCarreras === 1 ? "carrera" : "carreras")),
          h("div", { class: "institucion-card-actions" }, [
            h("button", { type: "button", class: "compare-view-btn institucion-detail-btn", "data-id": instId }, "Ver ficha completa →"),
            webUrl ? h("a", { class: "institucion-web", href: webUrl, target: "_blank", rel: "noopener noreferrer" }, "Sitio web →") : null,
            h("a", { class: "institucion-web institucion-maps", href: mapsUrlInst(inst), target: "_blank", rel: "noopener noreferrer", "aria-label": "Ver en Maps: " + inst.nombre + " (se abre en una pestaña nueva)" }, "📍 Ver en Maps")
          ]),
          h("button", { type: "button", class: "institucion-compare-toggle", "data-id": instId, "aria-pressed": "false" }, [
            iconCheckBox(),
            h("span", { class: "institucion-compare-label" }, "Comparar")
          ])
        ]);
        institucionesGrid.appendChild(card);
      });
      attachInstitucionCompareButtons();
      attachInstitucionDetailButtons();
    }

    /* ---- Ficha completa de institución (overlay) ---- */
    function attachInstitucionDetailButtons() {
      document.querySelectorAll(".institucion-detail-btn").forEach(btn => {
        btn.addEventListener("click", () => openInstitucionDetail(btn.dataset.id));
      });
    }

    // Filtros extra: ciudad, tipo y gestión (las opciones salen de los datos reales).
    (function iniciarFiltrosExtraInst() {
      const selCiudad = document.getElementById("instCiudadSelect");
      const selTipo = document.getElementById("instTipoSelect");
      const selGestion = document.getElementById("instGestionSelect");
      if (!selCiudad || !selTipo || !selGestion) return;
      const llenar = (sel, primera, valores) => {
        clear(sel);
        [primera].concat(valores).forEach(v => { const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); });
      };
      const insts = Object.values(INSTITUCIONES);
      refrescarCiudadesInst();
      llenar(selTipo, "Todos", [...new Set(insts.map(grupoTipoInst))].sort((a, b) => a.localeCompare(b, "es")));
      llenar(selGestion, "Todas", [...new Set(insts.map(gestionInst).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")));
      selCiudad.addEventListener("change", () => { activeInstCiudad = selCiudad.value; renderInstitucionesGrid(); });
      selTipo.addEventListener("change", () => { activeInstTipo = selTipo.value; renderInstitucionesGrid(); });
      selGestion.addEventListener("change", () => { activeInstGestion = selGestion.value; renderInstitucionesGrid(); });
    })();

    const instSearchInput = document.getElementById("instSearchInput");
    const instSearchClear = document.getElementById("instSearchClear");
    if (instSearchInput) {
      let instSearchTimer = null;
      const aplicarBusqueda = () => {
        activeInstQuery = normalizeAccents(instSearchInput.value).toLowerCase().trim();
        if (instSearchClear) instSearchClear.hidden = !instSearchInput.value;
        renderInstitucionesGrid();
      };
      instSearchInput.addEventListener("input", () => {
        clearTimeout(instSearchTimer);
        instSearchTimer = setTimeout(aplicarBusqueda, 150);
      });
      if (instSearchClear) {
        instSearchClear.addEventListener("click", () => {
          instSearchInput.value = "";
          aplicarBusqueda();
          instSearchInput.focus();
        });
      }
    }

    if (institucionesProvinceChipsWrap) {
      const provinciasPresentes = new Set();
      Object.values(INSTITUCIONES).forEach(inst => {
        const p = provinciaDeInstitucion(inst);
        if (p) provinciasPresentes.add(p);
      });
      const ORDEN_PROVINCIAS = ["Chaco", "Corrientes", "Formosa", "Santiago del Estero", "Santa Fe", "Salta"];
      const provinciasChips = ["Todas"]
        .concat(ORDEN_PROVINCIAS.filter(p => provinciasPresentes.has(p)))
        .concat([...provinciasPresentes].filter(p => !ORDEN_PROVINCIAS.includes(p)).sort((a, b) => a.localeCompare(b, "es")));

      provinciasChips.forEach(prov => {
        const btn = document.createElement("button");
        btn.className = "chip" + (prov === "Todas" ? " active" : "");
        btn.textContent = prov;
        btn.setAttribute("role", "tab");
        btn.addEventListener("click", () => {
          activeInstProvince = prov;
          refrescarCiudadesInst();
          institucionesProvinceChipsWrap.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
          btn.classList.add("active");
          renderInstitucionesGrid();
        });
        institucionesProvinceChipsWrap.appendChild(btn);
      });
    }

    renderInstitucionesGrid();
    renderInstCompareBar();
  }

  /* ---------------------- Becas generales y permanencia ---------------------- */
  const becasGrid = document.getElementById("becasGrid");
  if (becasGrid && typeof BECAS_GENERALES !== "undefined") {
    // Cuándo se revisó por última vez esta lista (montos, requisitos, links).
    const BECAS_ACTUALIZADO_EN = "octubre de 2026";
    clear(becasGrid);
    BECAS_GENERALES.forEach((b, i) => {
      const becaUrl = safeUrl(b.url);
      becasGrid.appendChild(h("article", { class: "beca-card" }, [
        h("span", { class: "beca-alcance" }, b.alcance),
        h("h3", null, b.nombre),
        h("p", null, b.descripcion),
        b.estado ? h("p", { class: "beca-row beca-estado" }, [h("strong", null, "Estado:"), " " + b.estado]) : null,
        h("p", { class: "beca-row" }, [h("strong", null, "Organismo responsable:"), " " + (b.organismo || "Consultar en el sitio oficial")]),
        h("p", { class: "beca-row" }, [h("strong", null, "Quiénes pueden postularse y requisitos:"), " " + b.requisitos]),
        h("p", { class: "beca-row" }, [h("strong", null, "Monto:"), " " + b.monto]),
        h("p", { class: "beca-row" }, [h("strong", null, "Cómo anotarte:"), " " + b.comoAnotarse]),
        h("p", { class: "beca-row" }, [h("strong", null, "Fecha límite:"), " " + (b.fechaLimite || "no confirmada — cambia en cada convocatoria; consultala en el sitio oficial")]),
        becaUrl ? h("p", { class: "beca-row" }, [h("strong", null, "Enlace oficial:"), " ", h("a", { href: becaUrl, target: "_blank", rel: "noopener noreferrer" }, becaUrl.replace(/^https?:\/\//, ""))]) : null,
        h("p", { class: "beca-fuente" }, "Fuente: " + b.fuente),
        h("p", { class: "detail-updated" }, "Última verificación: " + (b.verificado || BECAS_ACTUALIZADO_EN)),
        h("button", { type: "button", class: "compare-view-btn beca-share-btn", "data-idx": String(i) }, "📤 Compartir por WhatsApp")
      ]));
    });
    becasGrid.querySelectorAll(".beca-share-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const b = BECAS_GENERALES[Number(btn.dataset.idx)];
        const texto = `Mirá esta beca: *${b.nombre}* (${b.alcance})\n${b.descripcion}\n\nMonto: ${b.monto}\nCómo anotarte: ${b.comoAnotarse}\n\nMás becas acá 👉 ${location.origin + location.pathname}#becas`;
        window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
      });
    });
  }

  const permanenciaCallout = document.getElementById("permanenciaCallout");
  if (permanenciaCallout && typeof DATOS_PERMANENCIA !== "undefined") {
    clear(permanenciaCallout);
    [
      h("p", { class: "permanencia-title" }, "Sobre el abandono en el primer año"),
      h("p", null, DATOS_PERMANENCIA.dato),
      h("p", null, DATOS_PERMANENCIA.contexto),
      h("p", { class: "permanencia-fuente" }, "Fuente: " + DATOS_PERMANENCIA.fuente)
    ].forEach(n => permanenciaCallout.appendChild(n));
  }

  /* ---------------------- Ficha completa de institución (overlay) ---------------------- */
  const institucionDetailOverlay = document.getElementById("institucionDetailOverlay");
  const institucionDetailContent = document.getElementById("institucionDetailContent");
  const closeInstitucionDetailBtn = document.getElementById("closeInstitucionDetail");

  // Cuándo se revisó por última vez la info de instituciones (aranceles, becas,
  // modalidad, fechas de ingreso). Actualizar este texto cada vez que se
  // revisen los datos de INSTITUCIONES.
  const INSTITUCIONES_ACTUALIZADO_EN = "octubre de 2026";

  /* ---------------------------------------------------------------------
     Glosario: términos técnicos que aparecen en las fichas (carreras e
     instituciones) y que un estudiante secundario puede no conocer. Se
     marca la PRIMERA aparición de cada término dentro de una ficha con un
     subrayado punteado; al tocarla se abre una definición corta. */
  const GLOSARIO = {
    "arancel": "Lo que cuesta cursar en una institución privada. En las universidades públicas, en general, no hay arancel.",
    "preinscripción": "Anotarse primero, antes de la inscripción definitiva. Después suele haber que presentar documentación y confirmar el lugar.",
    "tecnicatura": "Carrera corta (2 a 3 años) enfocada en lo práctico, con una salida laboral más rápida que una licenciatura.",
    "diplomatura": "Curso de formación en un tema puntual, más corto que una carrera y sin el nivel de una licenciatura.",
    "posgrado": "Estudios que se hacen después de terminar una carrera de grado (especializaciones, maestrías, doctorados).",
    "ciclo de complementación curricular": "Un tramo corto para que alguien que ya tiene un título terciario (una tecnicatura) obtenga el título de licenciatura, sin cursar la carrera completa de nuevo.",
    "curso de ingreso": "Un curso, con o sin examen final, que hay que aprobar antes de empezar a cursar las materias de la carrera.",
    "título intermedio": "Un título más corto que se obtiene a mitad de camino de una carrera más larga (por ejemplo, una tecnicatura dentro de una licenciatura).",
    "sied": "Sistema Institucional de Educación a Distancia: el área de una universidad que organiza las materias o carreras que se cursan de forma virtual.",
  };
  const GLOSARIO_TERMINOS = Object.keys(GLOSARIO).sort((a, b) => b.length - a.length);
  const glosarioPopup = document.getElementById("glosarioPopup");

  function aplicarGlosario(root) {
    if (!root || !glosarioPopup) return;
    const pendientes = new Set(GLOSARIO_TERMINOS);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!pendientes.size) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        // p.closest (no solo el padre inmediato) evita marcar un término
        // dentro de un <button>/<a> que ya envuelve toda la tarjeta —
        // eso metería un <button> anidado adentro de otro <button>.
        if (!p || p.closest("button, a, h2, h3, script, style")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodos = [];
    let n;
    while ((n = walker.nextNode())) nodos.push(n);
    nodos.forEach((nodo) => {
      if (!pendientes.size) return;
      const texto = nodo.nodeValue;
      const lower = normalizeAccents(texto).toLowerCase();
      // Puede haber más de un término pendiente en el mismo párrafo: se
      // buscan TODAS las coincidencias (no solo la primera) y se arma un
      // solo fragmento con todos los <button> en el orden en que aparecen.
      const matches = [];
      pendientes.forEach((term) => {
        const idx = lower.indexOf(normalizeAccents(term).toLowerCase());
        if (idx !== -1) matches.push({ term, idx });
      });
      if (!matches.length) return;
      matches.sort((a, b) => a.idx - b.idx || b.term.length - a.term.length);
      const elegidos = [];
      let cursor = -1;
      matches.forEach((m) => {
        if (m.idx < cursor) return; // se pisa con una coincidencia anterior
        elegidos.push(m);
        cursor = m.idx + m.term.length;
      });
      const frag = document.createDocumentFragment();
      let pos = 0;
      elegidos.forEach((m) => {
        if (m.idx > pos) frag.appendChild(document.createTextNode(texto.slice(pos, m.idx)));
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "glosario-term";
        btn.dataset.term = m.term;
        btn.textContent = texto.slice(m.idx, m.idx + m.term.length);
        frag.appendChild(btn);
        pos = m.idx + m.term.length;
        pendientes.delete(m.term);
      });
      if (pos < texto.length) frag.appendChild(document.createTextNode(texto.slice(pos)));
      nodo.parentNode.replaceChild(frag, nodo);
    });
  }

  function cerrarGlosarioPopup() {
    if (!glosarioPopup) return;
    glosarioPopup.classList.remove("visible");
    glosarioPopup.setAttribute("aria-hidden", "true"); // cerrado: no cuenta como contenido fuera de las regiones de la página
    glosarioPopup.dataset.abiertoPara = "";
  }

  if (glosarioPopup) {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".glosario-term");
      if (btn) {
        const term = btn.dataset.term;
        if (glosarioPopup.dataset.abiertoPara === term) { cerrarGlosarioPopup(); return; }
        glosarioPopup.textContent = GLOSARIO[term] || "";
        glosarioPopup.dataset.abiertoPara = term;
        glosarioPopup.classList.add("visible");
        glosarioPopup.removeAttribute("aria-hidden");
        const r = btn.getBoundingClientRect();
        const popupWidth = 260;
        let left = r.left + r.width / 2 - popupWidth / 2;
        left = Math.max(12, Math.min(left, window.innerWidth - popupWidth - 12));
        glosarioPopup.style.left = left + "px";
        const arriba = r.top > 160;
        glosarioPopup.style.top = arriba ? "" : (r.bottom + 10) + "px";
        glosarioPopup.style.bottom = arriba ? (window.innerHeight - r.top + 10) + "px" : "";
        return;
      }
      if (!e.target.closest("#glosarioPopup")) cerrarGlosarioPopup();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarGlosarioPopup(); });
    window.addEventListener("scroll", cerrarGlosarioPopup, true);
  }

  function openInstitucionDetail(instId) {
    if (!institucionDetailOverlay || !institucionDetailContent) return;
    const inst = typeof INSTITUCIONES === "object" ? INSTITUCIONES[instId] : null;
    if (!inst) return;

    const carrerasAqui = CAREERS
      .filter(c => institucionIds(c).includes(instId))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

    const carrerasSection = carrerasAqui.length
      ? h("div", { class: "detail-section" }, [
          h("h3", null, "📚 Carreras que se dictan acá (" + carrerasAqui.length + ")"),
          h("div", { class: "related-careers-grid" }, carrerasAqui.map(c =>
            h("button", { type: "button", class: "related-career-card", "data-id": c.id }, [
              h("span", { class: "related-icon", "aria-hidden": "true" }, c.icono || "🎓"),
              h("span", { class: "related-info" }, [
                h("strong", null, c.nombre),
                h("span", { class: "related-meta" }, c.categoria || "")
              ]),
              iconArrowRight("related-arrow")
            ])
          ))
        ])
      : h("div", { class: "detail-section" }, [
          h("h3", null, "📚 Carreras que se dictan acá"),
          h("p", { class: "empty-field", style: "color:var(--text-faint)" }, "Todavía no hay carreras cargadas para esta institución.")
        ]);

    const webUrl = safeUrl(inst.web);
    clear(institucionDetailContent);
    [
      h("div", { class: "detail-header" }, [
        h("span", { class: "detail-icon", "aria-hidden": "true" }, institucionIcono(inst)),
        h("div", null, [
          h("span", { class: "detail-category" }, inst.tipo),
          h("h2", { class: "detail-title", id: "institucionDetailTitle" }, inst.nombre),
          h("p", { style: "margin:8px 0 0;font-size:.82rem;color:var(--text-faint);" }, "📍 " + inst.direccion),
          webUrl ? h("p", { style: "margin:6px 0 0;" }, [h("a", { class: "institucion-web", href: webUrl, target: "_blank", rel: "noopener noreferrer" }, "Sitio web →")]) : null
        ])
      ]),
      h("div", { class: "detail-quick-actions" }, [
        h("button", { type: "button", id: "shareInstitucionWhatsappBtn", class: "quick-action-btn whatsapp-quick-btn" }, [
          iconWhatsapp(),
          h("span", null, "Compartir por WhatsApp")
        ])
      ]),
      h("div", { class: "detail-section" }, [h("h3", null, "ℹ️ Sobre la institución"), h("p", null, textOr(inst.descripcion))]),
      h("div", { class: "detail-section" }, [h("h3", null, "🧭 Modalidad"), h("p", null, textOr(inst.modalidad))]),
      h("div", { class: "detail-section" }, [h("h3", null, "🎓 Ingreso y becas propias"), buildIngresoBecasNode(inst, true)]),
      carrerasSection,
      inst.fuente ? h("p", { class: "salary-sources", style: "margin-top:26px;" }, "Fuente: " + inst.fuente) : null,
      h("p", { class: "detail-updated" }, "Última actualización: " + INSTITUCIONES_ACTUALIZADO_EN)
    ].filter(Boolean).forEach(n => institucionDetailContent.appendChild(n));

    const shareInstBtn = document.getElementById("shareInstitucionWhatsappBtn");
    if (shareInstBtn) {
      shareInstBtn.addEventListener("click", () => {
        const url = location.origin + location.pathname + "#inst-" + instId;
        const cant = carrerasAqui.length;
        const texto = `Mirá esta institución: *${inst.nombre}* 🏛️\n${inst.tipo} · ${inst.direccion}` +
          (cant ? `\n${cant} ${cant === 1 ? "carrera" : "carreras"} para elegir` : "") + `\n\n${url}`;
        window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
      });
    }

    institucionDetailContent.querySelectorAll(".related-career-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeInstitucionDetail();
        openDetail(btn.dataset.id);
      });
    });
    aplicarGlosario(institucionDetailContent);

    institucionDetailOverlay.classList.add("open");
    institucionDetailOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    institucionDetailOverlay.scrollTop = 0;
    history.pushState({ institucionId: instId }, "", "#inst-" + instId);
  }

  function closeInstitucionDetail() {
    if (!institucionDetailOverlay) return;
    institucionDetailOverlay.classList.remove("open");
    institucionDetailOverlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    const backToTopBtn = document.getElementById("backToTopBtn");
    if (backToTopBtn) backToTopBtn.classList.remove("visible");
    if (location.hash) history.pushState({}, "", location.pathname + location.search);
  }

  if (closeInstitucionDetailBtn) closeInstitucionDetailBtn.addEventListener("click", closeInstitucionDetail);
  if (institucionDetailOverlay) {
    institucionDetailOverlay.addEventListener("keydown", (e) => { if (e.key === "Escape") closeInstitucionDetail(); });
  }
  window.addEventListener("popstate", () => {
    if (institucionDetailOverlay && institucionDetailOverlay.classList.contains("open")) closeInstitucionDetail();
  });

  // Deep-link: si la URL trae un hash de institución (#inst-<id>) al cargar, abrir directo
  window.addEventListener("DOMContentLoaded", () => {
    const hash = location.hash.replace("#", "");
    if (hash.indexOf("inst-") === 0) {
      const instId = hash.slice(5);
      if (typeof INSTITUCIONES === "object" && INSTITUCIONES[instId]) openInstitucionDetail(instId);
    }
  });

  /* ---------------------- Chips de categoría ---------------------- */
  const categorias = ["Todas", ...Array.from(new Set(CAREERS.map(c => c.categoria))).sort((a,b)=>a.localeCompare(b,"es"))];

  categorias.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = "chip" + (cat === "Todas" ? " active" : "");
    btn.textContent = cat;
    btn.setAttribute("role", "tab");
    btn.addEventListener("click", () => {
      activeCategory = cat;
      chipsWrap.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      renderGrid();
      updateClearButton();
    });
    chipsWrap.appendChild(btn);
  });

  /* ---------------------- Chips de tipo de título ---------------------- */
  const tiposTitulo = ["Todos", ...Array.from(new Set(CAREERS.map(c => tipoTitulo(c.nombre)))).sort((a,b)=>a.localeCompare(b,"es"))];

  tiposTitulo.forEach(tipo => {
    const btn = document.createElement("button");
    btn.className = "chip" + (tipo === "Todos" ? " active" : "");
    btn.textContent = tipo;
    btn.setAttribute("role", "tab");
    btn.addEventListener("click", () => {
      activeTitleType = tipo;
      titleChipsWrap.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      renderGrid();
      updateClearButton();
    });
    titleChipsWrap.appendChild(btn);
  });

  /* ---------------------- Chips de modalidad ---------------------- */
  const modalidades = ["Todas", "Presencial", "Virtual", "100% a distancia"];
  const modalidadTitulos = {
    "Presencial": "Carreras que se cursan en una sede física (incluye las que además tienen opción virtual)",
    "Virtual": "Carreras con cursado virtual o a distancia (incluye las que además son presenciales)",
    "100% a distancia": "Carreras que se cursan solo a distancia, sin sede presencial"
  };

  modalidades.forEach(mod => {
    const btn = document.createElement("button");
    btn.className = "chip" + (mod === "Todas" ? " active" : "");
    btn.textContent = mod;
    if (modalidadTitulos[mod]) btn.title = modalidadTitulos[mod];
    btn.setAttribute("role", "tab");
    btn.addEventListener("click", () => {
      activeModality = mod;
      modalityChipsWrap.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      renderGrid();
      updateClearButton();
    });
    modalityChipsWrap.appendChild(btn);
  });

  /* ---------------------- Ubicación: provincia y ciudad ---------------------- */
  if (locationChipsWrap && cityFilter) {
    const provinciasPresentes = new Set();
    CAREERS.forEach(c => ubicacionesDe(c).forEach(u => provinciasPresentes.add(provinciaFiltro(u.provincia))));
    const provinciasChips = ["Todas"]
      .concat(PROVINCIAS_REGION.filter(p => provinciasPresentes.has(p)))
      .concat(provinciasPresentes.has(OTRAS_PROVINCIAS) ? [OTRAS_PROVINCIAS] : []);

    function rebuildCityOptions() {
      const mapa = new Map();
      CAREERS.forEach(c => ubicacionesDe(c).forEach(u => {
        if (activeProvince !== "Todas" && provinciaFiltro(u.provincia) !== activeProvince) return;
        const k = u.ciudad + "|" + u.provincia;
        if (!mapa.has(k)) mapa.set(k, u);
      }));
      const items = Array.from(mapa.entries()).sort((a, b) => a[1].ciudad.localeCompare(b[1].ciudad, "es"));
      clear(cityFilter);
      const todas = document.createElement("option");
      todas.value = "todas";
      todas.textContent = activeProvince === "Todas" ? "Todas las ciudades" : "Todas las ciudades de la provincia";
      cityFilter.appendChild(todas);
      items.forEach(([k, u]) => {
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = activeProvince === "Todas" ? u.ciudad + " (" + u.provincia + ")" : u.ciudad;
        cityFilter.appendChild(opt);
      });
      cityFilter.value = activeCity;
      if (cityFilter.value !== activeCity) { activeCity = "todas"; cityFilter.value = "todas"; }
    }

    provinciasChips.forEach(prov => {
      const btn = document.createElement("button");
      btn.className = "chip" + (prov === "Todas" ? " active" : "");
      btn.textContent = prov;
      if (prov === OTRAS_PROVINCIAS) btn.title = "Escuelas nacionales de las fuerzas armadas y de seguridad, ubicadas fuera de la región";
      btn.setAttribute("role", "tab");
      btn.addEventListener("click", () => {
        activeProvince = prov;
        activeCity = "todas";
        locationChipsWrap.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
        btn.classList.add("active");
        rebuildCityOptions();
        renderGrid();
        updateClearButton();
      });
      locationChipsWrap.appendChild(btn);
    });
    cityFilter.addEventListener("change", (e) => {
      activeCity = e.target.value;
      renderGrid();
      updateClearButton();
    });
    rebuildCityOptions();
    window.__resetLocationFilters = function () {
      activeProvince = "Todas";
      activeCity = "todas";
      locationChipsWrap.querySelectorAll(".chip").forEach((c, i) => c.classList.toggle("active", i === 0));
      rebuildCityOptions();
    };
  }

  /* ---------------------- Chips de duración ---------------------- */
  // Clasifica la duración en baldes simples y legibles para un estudiante
  // de secundario que recién está comparando opciones.
  function duracionCategoria(anios) {
    if (anios === null || anios === undefined) return "Variable / posgrado";
    if (anios <= 2) return "Corta (hasta 2 años)";
    if (anios <= 4) return "Media (3 a 4 años)";
    return "Larga (5 años o más)";
  }
  const duraciones = ["Todas", "Corta (hasta 2 años)", "Media (3 a 4 años)", "Larga (5 años o más)", "Variable / posgrado"];

  duraciones.forEach(dur => {
    const btn = document.createElement("button");
    btn.className = "chip" + (dur === "Todas" ? " active" : "");
    btn.textContent = dur;
    btn.setAttribute("role", "tab");
    btn.addEventListener("click", () => {
      activeDuration = dur;
      durationChipsWrap.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      renderGrid();
      updateClearButton();
    });
    durationChipsWrap.appendChild(btn);
  });

  /* ---------------------- Selector de institución/facultad ---------------------- */
  const institucionesOrdenadas = Object.entries(INSTITUCIONES).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, "es"));
  const optTodas = document.createElement("option");
  optTodas.value = "todas";
  optTodas.textContent = "Todas las instituciones";
  institutionSelect.appendChild(optTodas);
  institucionesOrdenadas.forEach(([id, inst]) => {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = inst.nombre;
    institutionSelect.appendChild(opt);
  });
  institutionSelect.addEventListener("change", (e) => {
    activeInstitution = e.target.value;
    renderGrid();
    updateClearButton();
  });

  /* ---------------------- Ordenar por ---------------------- */
  sortSelect.addEventListener("change", (e) => {
    activeSort = e.target.value;
    renderGrid();
    updateClearButton();
  });

  /* ---------------------- Limpiar filtros ---------------------- */
  function updateClearButton() {
    const hayFiltros = activeCategory !== "Todas" || activeTitleType !== "Todos" || activeModality !== "Todas"
      || activeDuration !== "Todas" || activeInstitution !== "todas" || activeProvince !== "Todas" || activeCity !== "todas"
      || activeSort !== "relevancia" || query !== "";
    clearFiltersBtn.hidden = !hayFiltros;

    // El badge solo cuenta los filtros que viven DENTRO del panel plegable
    // (tipo de título, modalidad, duración, institución, orden), no la
    // categoría ni la búsqueda, que quedan siempre visibles afuera.
    const activosEnPanel = [
      activeTitleType !== "Todos",
      activeModality !== "Todas",
      activeDuration !== "Todas",
      activeInstitution !== "todas",
      activeProvince !== "Todas" || activeCity !== "todas",
      activeSort !== "relevancia"
    ].filter(Boolean).length;
    filtersActiveBadge.textContent = activosEnPanel;
    filtersActiveBadge.hidden = activosEnPanel === 0;
  }

  /* ---------------------- Plegar / desplegar filtros avanzados ---------------------- */
  // Colapsado por defecto: se abre para tocar los filtros, se cierra para
  // no molestar al buscador, y todo sigue filtrando igual estando oculto
  // porque el estado vive en las variables de JS, no en la visibilidad del DOM.
  filtersToggleBtn.addEventListener("click", () => {
    const abierto = filtersToggleBtn.getAttribute("aria-expanded") === "true";
    filtersToggleBtn.setAttribute("aria-expanded", String(!abierto));
    filtersPanel.hidden = abierto;
  });

  clearFiltersBtn.addEventListener("click", () => {
    activeCategory = "Todas";
    activeTitleType = "Todos";
    activeModality = "Todas";
    activeDuration = "Todas";
    activeInstitution = "todas";
    activeSort = "relevancia";
    if (typeof window.__resetLocationFilters === "function") window.__resetLocationFilters();
    query = "";
    searchInput.value = "";
    hideSuggestions();
    searchClearBtn.hidden = true;
    searchHint.hidden = true;
    chipsWrap.querySelectorAll(".chip").forEach((c, i) => c.classList.toggle("active", i === 0));
    titleChipsWrap.querySelectorAll(".chip").forEach((c, i) => c.classList.toggle("active", i === 0));
    modalityChipsWrap.querySelectorAll(".chip").forEach((c, i) => c.classList.toggle("active", i === 0));
    durationChipsWrap.querySelectorAll(".chip").forEach((c, i) => c.classList.toggle("active", i === 0));
    institutionSelect.value = "todas";
    sortSelect.value = "relevancia";
    renderGrid();
    updateClearButton();
  });

  /* ---------------------- Buscador ---------------------- */
  // Sin esto, buscar "ingenieria" (como escribe la mayoría en el celular)
  // no encontraría "Ingeniería" por la tilde. Se normaliza todo (haystack
  // y consulta) sacando los diacríticos antes de comparar.
  function normalizeAccents(str) {
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  // El haystack ahora incluye mucho más que nombre/descripción/categoría:
  // salidas laborales, habilidades, materias, empresas, datos interesantes
  // e institución. Así "programación" encuentra Ingeniería en Sistemas,
  // "sueldo alto" no sirve como texto libre pero "docente" sí encuentra
  // carreras cuya salida laboral es dar clases, aunque no lo diga el nombre.
  function buildHaystack(c) {
    const partes = [
      c.nombre, c.descripcionBreve, c.categoria, c.queHace,
      c.salidasLaborales, c.habilidades, c.materiasPrincipales,
      c.empresasArgentinas, c.organismosPublicos, c.datosInteresantes,
      c.especializaciones, institucionNombres(c.institucion),
      ubicacionesDe(c).map(u => u.ciudad + " " + u.provincia)
    ];
    return partes
      .flat()
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }
  function normalizedHaystack(c) {
    return normalizeAccents(buildHaystack(c));
  }
  // Precalculado una sola vez: recorrer 139 carreras en cada tecleo es barato,
  // pero armar el string es lo único que vale la pena cachear.
  const haystackCache = new Map();
  function haystackOf(c) {
    if (!haystackCache.has(c.id)) haystackCache.set(c.id, normalizedHaystack(c));
    return haystackCache.get(c.id);
  }

  // Búsqueda por palabras: "ingeniero sueldo alto" exige que las tres
  // palabras aparezcan en algún lugar de la ficha, no como frase exacta.
  function matchesQuery(c, q) {
    if (!q) return true;
    const haystack = haystackOf(c);
    const words = normalizeAccents(q).split(/\s+/).filter(Boolean);
    return words.every(w => haystack.includes(w));
  }
  // Para el hint: ¿el match vino del nombre, o solo de campos ampliados?
  function matchesNameOnly(c, q) {
    if (!q) return true;
    const nombreLower = normalizeAccents(c.nombre.toLowerCase());
    const words = normalizeAccents(q).split(/\s+/).filter(Boolean);
    return words.every(w => nombreLower.includes(w));
  }

  function hideSuggestions() {
    searchSuggestions.hidden = true;
    clear(searchSuggestions);
    searchInput.setAttribute("aria-expanded", "false");
  }

  const ACCENT_MAP = { a: "[aá]", e: "[eé]", i: "[ií]", o: "[oó]", u: "[uúü]", n: "[nñ]" };
  function accentInsensitivePattern(word) {
    return word.split("").map(ch => {
      const lower = ch.toLowerCase();
      if (ACCENT_MAP[lower]) return ACCENT_MAP[lower];
      return ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("");
  }

  function highlightMatchNodes(text, q) {
    if (!q) return [text];
    const words = normalizeAccents(q).split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
    if (!words.length) return [text];
    const re = new RegExp("(" + words.map(accentInsensitivePattern).join("|") + ")", "ig");
    const parts = [];
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) parts.push(text.slice(last, m.index));
      parts.push(h("mark", null, m[0]));
      last = m.index + m[0].length;
      if (m[0].length === 0) re.lastIndex++;
    }
    if (last < text.length) parts.push(text.slice(last));
    return parts.length ? parts : [text];
  }

  let suggestionIndex = -1;

  function renderSuggestions(q) {
    if (!q) { hideSuggestions(); return; }
    const matches = CAREERS.filter(c => matchesQuery(c, q)).slice(0, 7);
    if (matches.length === 0) { hideSuggestions(); return; }

    clear(searchSuggestions);
    matches.forEach((c, i) => {
      searchSuggestions.appendChild(h("button", { type: "button", class: "search-suggestion-item", "data-id": c.id, role: "option", id: "suggestion-" + i }, [
        h("span", { class: "search-suggestion-icon", "aria-hidden": "true" }, c.icono),
        h("span", { class: "search-suggestion-text" }, highlightMatchNodes(c.nombre, q)),
        h("span", { class: "search-suggestion-category" }, c.categoria)
      ]));
    });
    searchSuggestions.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
    suggestionIndex = -1;

    searchSuggestions.querySelectorAll(".search-suggestion-item").forEach(item => {
      item.addEventListener("click", () => {
        hideSuggestions();
        openDetail(item.dataset.id);
      });
    });
  }

  function updateSuggestionHighlight() {
    const items = searchSuggestions.querySelectorAll(".search-suggestion-item");
    items.forEach((item, i) => item.classList.toggle("active-suggestion", i === suggestionIndex));
    if (suggestionIndex >= 0 && items[suggestionIndex]) {
      items[suggestionIndex].scrollIntoView({ block: "nearest" });
    }
  }

  let debounceTimer;
  searchInput.addEventListener("input", (e) => {
    const raw = e.target.value;
    searchClearBtn.hidden = raw.trim() === "";
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      query = raw.trim().toLowerCase();
      renderGrid();
      updateClearButton();
      renderSuggestions(query);

      // Si hay resultados pero ninguno matchea por el nombre, avisamos que
      // el match viene de salidas laborales / materias / habilidades, para
      // que no parezca un resultado "raro".
      const list = filteredCareers();
      if (query && list.length > 0 && !list.some(c => matchesNameOnly(c, query))) {
        searchHint.hidden = false;
        searchHint.textContent = `No hay carreras que se llamen "${query}", pero encontramos coincidencias en salidas laborales, materias o habilidades.`;
      } else {
        searchHint.hidden = true;
      }
    }, 140);
  });

  searchInput.addEventListener("keydown", (e) => {
    const items = searchSuggestions.querySelectorAll(".search-suggestion-item");
    if (searchSuggestions.hidden || items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      suggestionIndex = Math.min(suggestionIndex + 1, items.length - 1);
      updateSuggestionHighlight();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      suggestionIndex = Math.max(suggestionIndex - 1, -1);
      updateSuggestionHighlight();
    } else if (e.key === "Enter" && suggestionIndex >= 0) {
      e.preventDefault();
      hideSuggestions();
      openDetail(items[suggestionIndex].dataset.id);
    } else if (e.key === "Escape") {
      hideSuggestions();
    }
  });

  searchInput.addEventListener("focus", () => { if (query) renderSuggestions(query); });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) hideSuggestions();
  });

  searchClearBtn.addEventListener("click", () => {
    searchInput.value = "";
    query = "";
    searchClearBtn.hidden = true;
    searchHint.hidden = true;
    hideSuggestions();
    searchInput.focus();
    renderGrid();
    updateClearButton();
  });

  /* ---------------------- Orden ---------------------- */
  // Extrae el primer número del rango de sueldo junior ("700.000 – 1.400.000"
  // → 700000). Las fichas de posgrado/diplomatura tienen "N/A" y quedan al
  // final cuando se ordena por sueldo.
  function sueldoJuniorNumero(c) {
    const j = c.salario && c.salario.junior;
    if (!j) return -1;
    const digits = j.replace(/\./g, "").match(/\d+/);
    return digits ? parseInt(digits[0], 10) : -1;
  }
  function ordenarCareers(list) {
    const arr = list.slice();
    switch (activeSort) {
      case "az":
        return arr.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      case "duracion-asc":
        return arr.sort((a, b) => (a.duracionAnios ?? 99) - (b.duracionAnios ?? 99));
      case "duracion-desc":
        return arr.sort((a, b) => (b.duracionAnios ?? -1) - (a.duracionAnios ?? -1));
      case "sueldo-desc":
        return arr.sort((a, b) => sueldoJuniorNumero(b) - sueldoJuniorNumero(a));
      default:
        return arr; // "relevancia": orden alfabético que ya trae CAREERS
    }
  }

  /* ---------------------- Render de la grilla ---------------------- */
  function filteredCareers() {
    return CAREERS.filter(c => {
      const matchesCategory = activeCategory === "Todas" || c.categoria === activeCategory;
      const matchesTitleType = activeTitleType === "Todos" || tipoTitulo(c.nombre) === activeTitleType;
      const matchesModality = activeModality === "Todas"
        || (activeModality === "Presencial" && esPresencial(c))
        || (activeModality === "Virtual" && esVirtual(c))
        || (activeModality === "100% a distancia" && esSoloADistancia(c));
      const matchesDuration = activeDuration === "Todas" || duracionCategoria(c.duracionAnios) === activeDuration;
      const matchesInstitution = activeInstitution === "todas" || institucionIds(c).includes(activeInstitution);
      const matchesLocation = (activeProvince === "Todas" && activeCity === "todas")
        || ubicacionesDe(c).some(u =>
          (activeProvince === "Todas" || provinciaFiltro(u.provincia) === activeProvince)
          && (activeCity === "todas" || (u.ciudad + "|" + u.provincia) === activeCity));
      const matchesFavorite = !showOnlyFavorites || isFavorite(c.id);
      return matchesCategory && matchesTitleType && matchesModality && matchesDuration && matchesInstitution && matchesLocation && matchesFavorite && matchesQuery(c, query);
    });
  }

  const CAREERS_PAGE_SIZE = 24;
  const careersPagination = document.getElementById("careersPagination");
  const careersPaginationInfo = document.getElementById("careersPaginationInfo");
  const loadMoreCareersBtn = document.getElementById("loadMoreCareersBtn");
  const showAllCareersBtn = document.getElementById("showAllCareersBtn");
  let currentCareersList = [];
  let renderedCareersCount = 0;

  function createCareerCard(career, idxInBatch) {
    const inCompare = isInCompare(career.id);
    const isFav = isFavorite(career.id);
    const insts = institucionNombres(career.institucion);

    // Accesibilidad: la tarjeta ya no es un role="button" (contenía otros botones: favorito y comparar).
    // El control principal es el botón del título, que se extiende sobre toda la tarjeta con CSS.
    const card = h("article", { class: "career-card", style: "animation-delay:" + Math.min(idxInBatch * 24, 300) + "ms" }, [
      h("button", { type: "button", class: "card-fav-btn" + (isFav ? " active" : ""), "data-id": career.id, "aria-pressed": isFav ? "true" : "false", "aria-label": isFav ? "Quitar de favoritos" : "Agregar a favoritos" }, [
        iconHeart(isFav)
      ]),
      h("div", { class: "card-top" }, [
        h("span", { class: "card-icon", "aria-hidden": "true" }, career.icono),
        h("span", { class: "card-category" }, career.categoria)
      ]),
      h("h3", { class: "card-title" }, [
        h("button", { type: "button", class: "card-open-btn", "aria-label": "Ver información de " + career.nombre }, career.nombre)
      ]),
      h("p", { class: "card-desc" }, career.descripcionBreve),
      h("div", { class: "card-meta" }, [
        career.duracionAnios ? h("span", null, "⏱ " + career.duracionAnios + " años") : null,
        !career.investigado ? h("span", { class: "badge-unverified" }, "En construcción") : null
      ]),
      insts.length ? h("div", { class: "card-meta" }, insts.map(n => h("span", { class: "badge-institucion" }, "🏛️ " + n))) : null,
      h("div", { class: "card-actions" }, [
        h("button", { type: "button", class: "compare-toggle-btn" + (inCompare ? " active" : ""), "data-id": career.id, "aria-pressed": inCompare ? "true" : "false" }, [
          iconCheckBox(),
          h("span", { class: "compare-toggle-label" }, inCompare ? "En comparación" : "Comparar")
        ]),
        h("span", { class: "card-cta" }, ["Ver información ", iconArrowRight()])
      ])
    ]);

    card.addEventListener("click", () => openDetail(career.id));

    const compareBtn = card.querySelector(".compare-toggle-btn");
    compareBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleCompare(career.id);
    });
    compareBtn.addEventListener("keypress", (e) => e.stopPropagation());

    const favBtn = card.querySelector(".card-fav-btn");
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorite(career.id);
    });
    favBtn.addEventListener("keypress", (e) => e.stopPropagation());

    return card;
  }

  function updatePaginationUI() {
    if (!careersPagination) return;
    const total = currentCareersList.length;
    const remaining = total - renderedCareersCount;
    if (remaining <= 0) {
      careersPagination.hidden = true;
      return;
    }
    careersPagination.hidden = false;
    if (careersPaginationInfo) {
      careersPaginationInfo.textContent = "Mostrando " + renderedCareersCount + " de " + total + " carreras";
    }
    if (loadMoreCareersBtn) {
      const nextStep = Math.min(CAREERS_PAGE_SIZE, remaining);
      loadMoreCareersBtn.textContent = "Ver " + nextStep + " carreras más";
    }
    if (showAllCareersBtn) {
      showAllCareersBtn.hidden = remaining <= CAREERS_PAGE_SIZE;
    }
  }

  function appendCareersBatch(count) {
    const end = Math.min(renderedCareersCount + count, currentCareersList.length);
    const frag = document.createDocumentFragment();
    for (let i = renderedCareersCount; i < end; i++) {
      frag.appendChild(createCareerCard(currentCareersList[i], i - renderedCareersCount));
    }
    grid.appendChild(frag);
    renderedCareersCount = end;
    updatePaginationUI();
  }

  if (loadMoreCareersBtn) {
    loadMoreCareersBtn.addEventListener("click", () => appendCareersBatch(CAREERS_PAGE_SIZE));
  }
  if (showAllCareersBtn) {
    showAllCareersBtn.addEventListener("click", () => appendCareersBatch(currentCareersList.length - renderedCareersCount));
  }

  function renderGrid() {
    currentCareersList = ordenarCareers(filteredCareers());
    renderedCareersCount = 0;
    clear(grid);
    grid.dataset.totalFiltered = String(currentCareersList.length);
    resultsCount.textContent = currentCareersList.length + (currentCareersList.length === 1 ? " carrera" : " carreras");
    noResults.hidden = currentCareersList.length !== 0;

    if (currentCareersList.length === 0) {
      updatePaginationUI();
      return;
    }
    appendCareersBatch(CAREERS_PAGE_SIZE);
  }

  /* ---------------------- Panel de detalle ---------------------- */
  const overlay = document.getElementById("detailOverlay");
  const detailContent = document.getElementById("detailContent");
  const closeDetailBtn = document.getElementById("closeDetail");

  // Si una carrera no tiene duración fija publicada, se explica en vez de mostrar un vacío.
  function duracionFaltante(c) {
    const n = (c.nombre || "").toLowerCase();
    if (c.categoria === "Posgrado" || /^(diplomatura|doctorado|maestr|especializaci)/.test(n)) return "Según cada cohorte";
    return "A confirmar con la institución";
  }

  function renderList(items) {
    if (!items || items.length === 0) return h("p", { class: "empty-field" }, "Información no disponible todavía.");
    return h("ul", { class: "plain-list" }, items.map(i => h("li", null, i)));
  }
  function renderTags(items) {
    if (!items || items.length === 0) return h("p", { class: "empty-field" }, "Información no disponible todavía.");
    return h("ul", { class: "tag-list" }, items.map(i => h("li", null, i)));
  }
  function textOr(value) {
    return value && value.trim() !== "" ? value : h("span", { class: "empty-field", style: "color:var(--text-faint)" }, "Información no disponible todavía.");
  }

  function pdfButton(label, filename, careerId) {
    if (filename) {
      const downloadName = careerId + "-" + filename;
      return h("a", { class: "download-btn", href: "pdfs/" + careerId + "/" + filename, download: downloadName, target: "_blank", rel: "noopener noreferrer" }, [
        h("span", null, label),
        iconDownload(18)
      ]);
    }
    if (label === "Plan de estudios") {
      return h("span", { class: "download-btn disabled" }, [
        h("span", null, label),
        h("small", null, "No disponible · Buscalo por tu cuenta en la institución")
      ]);
    }
    return h("span", { class: "download-btn disabled" }, [
      h("span", null, label),
      h("small", null, "Próximamente disponible")
    ]);
  }

  function openDetail(id) {
    const c = CAREERS.find(x => x.id === id);
    if (!c) return;

    const salaryHasData = c.salario && (c.salario.junior || c.salario.semiSenior || c.salario.senior);
    const insts = institucionNombres(c.institucion);
    const related = relatedCareers(c, 3);
    const relatedSection = related.length
      ? h("div", { class: "detail-section" }, [
          h("h3", null, "🔎 Carreras relacionadas"),
          h("div", { class: "related-careers-grid" }, related.map(rc =>
            h("button", { type: "button", class: "related-career-card", "data-id": rc.id }, [
              h("span", { class: "related-icon", "aria-hidden": "true" }, rc.icono),
              h("span", { class: "related-info" }, [
                h("strong", null, rc.nombre),
                h("span", { class: "related-meta" }, rc.categoria)
              ]),
              iconArrowRight("related-arrow")
            ])
          ))
        ])
      : null;

    const salaryCard = (lvl, amt, usd) => h("div", { class: "salary-card" }, [
      h("div", { class: "lvl" }, lvl),
      h("div", { class: "amt" }, amt || "—"),
      usd ? h("div", { class: "amt-usd" }, usd + " /mes") : null
    ]);

    const salarySectionChildren = salaryHasData
      ? [
          buildSalaryChartNode(c),
          h("div", { class: "salary-grid" }, [
            salaryCard("Junior", c.salario.junior, c.salario.juniorUSD),
            salaryCard("Semi senior", c.salario.semiSenior, c.salario.semiSeniorUSD),
            salaryCard("Senior", c.salario.senior, c.salario.seniorUSD)
          ]),
          h("p", { class: "salary-note" }, "Valores aproximados en " + (c.salario.moneda || "ARS") + ". Referencia: " + (c.salario.fechaReferencia || "no especificada") + ". Equivalente en dólares calculado a ~$1.500 ARS = US$1 (referencia julio 2026; varía día a día). " + (c.salario.nota || "")),
          h("p", { class: "salary-sources" }, "Fuentes: " + (c.salario.fuentes && c.salario.fuentes.length ? c.salario.fuentes.join(" · ") : "no especificadas"))
        ]
      : [h("p", { class: "empty-field", style: "color:var(--text-faint)" }, "No pudo verificarse un rango salarial confiable para esta carrera todavía.")];

    clear(detailContent);
    [
      h("div", { class: "detail-header" }, [
        h("span", { class: "detail-icon", "aria-hidden": "true" }, c.icono),
        h("div", null, [
          h("span", { class: "detail-category" }, c.categoria),
          h("h2", { class: "detail-title", id: "detailTitle" }, c.nombre),
          insts.length ? h("div", { style: "margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;" }, insts.map(n => h("span", { class: "badge-institucion" }, "🏛️ " + n))) : null,
          c.modalidadInstituciones ? h("p", { style: "margin:8px 0 0;font-size:.82rem;color:var(--text-faint);" }, "🧭 " + c.modalidadInstituciones) : null,
          c.duracionInstituciones ? h("p", { style: "margin:4px 0 0;font-size:.82rem;color:var(--text-faint);" }, "⏳ " + c.duracionInstituciones) : null,
          ubicacionesDe(c).length ? h("p", { style: "margin:4px 0 0;font-size:.82rem;color:var(--text-faint);" }, "📍 Dónde se cursa: " + ubicacionTextoCompleto(c)) : null
        ])
      ]),
      h("div", { class: "detail-quick-actions" }, [
        h("button", { type: "button", id: "speakBtn", class: "quick-action-btn" }, [iconSpeaker(), h("span", { id: "speakBtnLabel" }, "Escuchar esta ficha")]),
        h("button", { type: "button", id: "downloadPdfBtn", class: "quick-action-btn" }, [iconDownload(17), h("span", { id: "downloadPdfBtnLabel" }, "Descargar ficha en PDF")]),
        h("button", { type: "button", id: "shareWhatsappBtn", class: "quick-action-btn whatsapp-quick-btn" }, [iconWhatsapp(), h("span", null, "Compartir por WhatsApp")])
      ]),
      !c.investigado ? h("div", { class: "detail-unverified-banner" }, [
        h("strong", null, "Ficha en construcción."),
        " Todavía no se investigó esta carrera a fondo con fuentes verificadas de Argentina.",
        c.faltaInvestigar && c.faltaInvestigar.length ? [h("br"), h("br"), h("strong", null, "Falta confirmar:"), " " + c.faltaInvestigar.join(" · ")] : null
      ]) : null,
      esSoloADistancia(c) ? h("div", { class: "detail-distance-banner" }, [
        h("strong", null, "💻 Se cursa 100% a distancia."),
        " No hace falta trasladarse: esta carrera no tiene clases presenciales."
      ]) : null,
      h("div", { class: "detail-stats" }, [
        h("div", { class: "stat-box" }, [h("div", { class: "stat-label" }, "Duración"), h("div", { class: "stat-value" }, c.duracionAnios ? c.duracionAnios + " años" : duracionFaltante(c))]),
        h("div", { class: "stat-box" }, [h("div", { class: "stat-label" }, "Carga horaria"), h("div", { class: "stat-value" }, c.cargaHoraria || "No disponible")]),
        h("div", { class: "stat-box" }, [h("div", { class: "stat-label" }, "Dificultad"), h("div", { class: "stat-value" }, c.dificultad || "No disponible")])
      ]),
      buildTimelineNode(c),
      h("div", { class: "detail-section" }, [h("h3", null, "🎯 ¿Qué hace este profesional?"), h("p", null, textOr(c.queHace))]),
      h("div", { class: "detail-section" }, [h("h3", null, "🧩 ¿Qué problemas resuelve?"), h("p", null, textOr(c.problemasQueResuelve))]),
      h("div", { class: "detail-section" }, [h("h3", null, "🙋 Perfil recomendado"), h("p", null, textOr(c.perfilRecomendado))]),
      h("div", { class: "detail-section" }, [h("h3", null, "🛠️ Habilidades necesarias"), renderTags(c.habilidades)]),
      h("div", { class: "detail-section" }, [h("h3", null, "📚 Materias principales"), renderTags(c.materiasPrincipales)]),
      h("div", { class: "detail-section" }, [h("h3", null, "🔬 Áreas de especialización"), renderTags(c.especializaciones)]),
      h("div", { class: "detail-section" }, [h("h3", null, "💼 Salidas laborales"), renderList(c.salidasLaborales)]),
      h("div", { class: "detail-section" }, [h("h3", null, "🏢 Empresas en Argentina"), renderTags(c.empresasArgentinas)]),
      h("div", { class: "detail-section" }, [h("h3", null, "🏛️ Organismos públicos"), renderTags(c.organismosPublicos)]),
      h("div", { class: "detail-section" }, [
        h("h3", null, "🧭 Modalidades de trabajo"),
        h("div", { class: "detail-stats" }, [
          h("div", { class: "stat-box" }, [h("div", { class: "stat-label" }, "Independiente"), h("div", { class: "stat-value", style: "font-size:.85rem;font-weight:400;" }, textOr(c.trabajoIndependiente))]),
          h("div", { class: "stat-box" }, [h("div", { class: "stat-label" }, "Remoto"), h("div", { class: "stat-value", style: "font-size:.85rem;font-weight:400;" }, textOr(c.trabajoRemoto))]),
          h("div", { class: "stat-box" }, [h("div", { class: "stat-label" }, "Para el exterior"), h("div", { class: "stat-value", style: "font-size:.85rem;font-weight:400;" }, textOr(c.trabajoExterior))])
        ])
      ]),
      h("div", { class: "detail-section" }, [h("h3", null, "📊 Demanda laboral actual en Argentina"), h("p", null, textOr(c.demandaActual))]),
      h("div", { class: "detail-section" }, [h("h3", null, "📈 Proyección laboral"), h("p", null, textOr(c.proyeccion))]),
      h("div", { class: "detail-section" }, [h("h3", null, "💰 Salarios de referencia en Argentina")].concat(salarySectionChildren)),
      h("div", { class: "detail-section" }, [h("h3", null, "🧰 Tecnologías y herramientas utilizadas"), renderTags(c.herramientas)]),
      h("div", { class: "detail-section" }, [h("h3", null, "✅ Ventajas"), renderList(c.ventajas)]),
      h("div", { class: "detail-section" }, [h("h3", null, "⚠️ Desafíos"), renderList(c.desafios)]),
      h("div", { class: "detail-section" }, [h("h3", null, "✨ Datos interesantes"), renderList(c.datosInteresantes)]),
      relatedSection,
      h("div", { class: "detail-section" }, [
        h("h3", null, "📥 Material descargable"),
        h("div", { class: "downloads-grid" }, [
          pdfButton("Plan de estudios", c.pdfs.plan, c.id),
          pdfButton("Programa", c.pdfs.programa, c.id),
          pdfButton("Información adicional", c.pdfs.info, c.id)
        ])
      ])
    ].filter(Boolean).forEach(n => detailContent.appendChild(n));

    stopSpeech();
    const speakBtn = document.getElementById("speakBtn");
    const downloadPdfBtn = document.getElementById("downloadPdfBtn");
    if (speakBtn) {
      if (!("speechSynthesis" in window)) {
        speakBtn.hidden = true;
      } else {
        speakBtn.addEventListener("click", () => toggleSpeech(c));
      }
    }
    if (downloadPdfBtn) {
      downloadPdfBtn.addEventListener("click", () => downloadCareerPdf(c));
    }
    const shareWhatsappBtn = document.getElementById("shareWhatsappBtn");
    if (shareWhatsappBtn) {
      shareWhatsappBtn.addEventListener("click", () => shareCareerOnWhatsapp(c));
    }
    detailContent.querySelectorAll(".related-career-card").forEach((btn) => {
      btn.addEventListener("click", () => openDetail(btn.dataset.id));
    });
    aplicarGlosario(detailContent);

    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    overlay.scrollTop = 0;
    history.pushState({ careerId: id }, "", "#" + id);
  }

  function closeDetail() {
    stopSpeech();
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    const backToTopBtn = document.getElementById("backToTopBtn");
    if (backToTopBtn) backToTopBtn.classList.remove("visible");
    if (location.hash) history.pushState({}, "", location.pathname + location.search);
  }

  closeDetailBtn.addEventListener("click", closeDetail);
  overlay.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDetail(); });

  /* ---------------------------------------------------------------------
     Botón "Volver arriba" en las fichas largas (carreras e instituciones).
     Un solo botón flotante que aparece al bajar, y sube al tope el overlay
     que esté abierto en ese momento. */
  const backToTopBtn = document.getElementById("backToTopBtn");
  if (backToTopBtn) {
    const BACK_TO_TOP_THRESHOLD = 420;
    function wireBackToTop(overlayEl) {
      if (!overlayEl) return;
      overlayEl.addEventListener("scroll", () => {
        backToTopBtn.classList.toggle("visible", overlayEl.classList.contains("open") && overlayEl.scrollTop > BACK_TO_TOP_THRESHOLD);
      });
    }
    wireBackToTop(overlay);
    if (typeof institucionDetailOverlay !== "undefined") wireBackToTop(institucionDetailOverlay);
    backToTopBtn.addEventListener("click", () => {
      [overlay, typeof institucionDetailOverlay !== "undefined" ? institucionDetailOverlay : null].forEach((el) => {
        if (el && el.classList.contains("open")) el.scrollTo({ top: 0, behavior: "smooth" });
      });
      backToTopBtn.classList.remove("visible");
    });
  }
  window.addEventListener("popstate", () => { if (overlay.classList.contains("open")) closeDetail(); });

  // Deep-link: si la URL trae un hash de carrera al cargar, abrir directo
  window.addEventListener("DOMContentLoaded", () => {
    const hash = location.hash.replace("#", "");
    if (hash && CAREERS.some(c => c.id === hash)) openDetail(hash);
  });

  /* ---------------------- Accesibilidad: lectura en voz alta ---------------------- */
  let speechState = "idle"; // idle | playing | paused

  function buildSpeechText(c) {
    const parts = [`Ficha de ${c.nombre}.`];
    if (c.categoria) parts.push(`Categoría: ${c.categoria}.`);
    if (c.queHace) parts.push(`¿Qué hace este profesional? ${c.queHace}`);
    if (c.problemasQueResuelve) parts.push(`¿Qué problemas resuelve? ${c.problemasQueResuelve}`);
    if (c.perfilRecomendado) parts.push(`Perfil recomendado: ${c.perfilRecomendado}`);
    if (c.duracionAnios) parts.push(`Duración: ${c.duracionAnios} años.`);
    if (c.habilidades && c.habilidades.length) parts.push(`Habilidades necesarias: ${c.habilidades.join(", ")}.`);
    if (c.salidasLaborales && c.salidasLaborales.length) parts.push(`Salidas laborales: ${c.salidasLaborales.join(", ")}.`);
    if (c.salario && (c.salario.junior || c.salario.semiSenior || c.salario.senior)) {
      parts.push(`Sueldos de referencia en Argentina. Junior: ${c.salario.junior || "no disponible"}${c.salario.juniorUSD ? ", equivalente aproximado " + c.salario.juniorUSD.replace("US$", "dólares") : ""}. Semi senior: ${c.salario.semiSenior || "no disponible"}. Senior: ${c.salario.senior || "no disponible"}.`);
    }
    if (c.ventajas && c.ventajas.length) parts.push(`Ventajas: ${c.ventajas.join(". ")}.`);
    if (c.desafios && c.desafios.length) parts.push(`Desafíos a tener en cuenta: ${c.desafios.join(". ")}.`);
    return parts.join(" ");
  }

  function updateSpeakButtonLabel() {
    const label = document.getElementById("speakBtnLabel");
    if (!label) return;
    if (speechState === "playing") label.textContent = "Pausar lectura";
    else if (speechState === "paused") label.textContent = "Continuar lectura";
    else label.textContent = "Escuchar esta ficha";
  }

  function toggleSpeech(c) {
    if (!("speechSynthesis" in window)) return;

    if (speechState === "playing") {
      window.speechSynthesis.pause();
      speechState = "paused";
      updateSpeakButtonLabel();
      return;
    }
    if (speechState === "paused") {
      window.speechSynthesis.resume();
      speechState = "playing";
      updateSpeakButtonLabel();
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(buildSpeechText(c));
    utter.lang = "es-AR";
    utter.rate = 0.98;
    utter.onend = () => { speechState = "idle"; updateSpeakButtonLabel(); };
    utter.onerror = () => { speechState = "idle"; updateSpeakButtonLabel(); };
    window.speechSynthesis.speak(utter);
    speechState = "playing";
    updateSpeakButtonLabel();
  }

  function stopSpeech() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    speechState = "idle";
  }

  // Si el usuario cambia de pestaña o cierra el navegador, no dejar la voz sonando sola
  window.addEventListener("pagehide", stopSpeech);

  /* ---------------------- Accesibilidad: descargar ficha en PDF ---------------------- */
  // El PDF replica la identidad visual del sitio (modo oscuro): mismos colores,
  // mismas tipografías (Fraunces para títulos, Inter para texto) y el isotipo
  // de la brújula en el encabezado y pie de página.
  let jsPdfLoadPromise = null;
  let pdfAssetsPromise = null;

  const PDF_COLORS = {
    bg: [14, 20, 32],        // --bg (oscuro)
    card: [22, 30, 46],      // --card (oscuro)
    cardBorder: [38, 47, 66],// --card-border (oscuro)
    text: [234, 237, 244],   // --text (oscuro)
    textMuted: [160, 168, 186], // --text-muted (oscuro)
    textFaint: [107, 115, 133], // --text-faint (oscuro)
    accent: [227, 167, 91],  // --accent (oscuro)
  };

  function loadJsPDF() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (jsPdfLoadPromise) return jsPdfLoadPromise;
    jsPdfLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      script.onload = () => {
        if (window.jspdf && window.jspdf.jsPDF) resolve(window.jspdf.jsPDF);
        else reject(new Error("No se pudo preparar el generador de PDF."));
      };
      script.onerror = () => reject(new Error("No se pudo descargar el generador de PDF. Revisá tu conexión."));
      document.head.appendChild(script);
    });
    return jsPdfLoadPromise;
  }

  // Las tipografías y el logo viven en pdf-assets.js (embebidos en base64, no
  // por fetch, para que funcione también con file://). Pesan unos 500 KB, así
  // que se cargan recién cuando alguien descarga una ficha o el test en PDF.
  function loadPdfAssets() {
    if (pdfAssetsPromise) return pdfAssetsPromise;
    pdfAssetsPromise = new Promise((resolve, reject) => {
      if (window.PDF_ASSETS) { resolve(window.PDF_ASSETS); return; }
      const sc = document.createElement("script");
      sc.src = "pdf-assets.js";
      sc.onload = () => window.PDF_ASSETS ? resolve(window.PDF_ASSETS) : reject(new Error("No se pudieron cargar las tipografías del PDF."));
      sc.onerror = () => reject(new Error("No se pudieron cargar las tipografías del PDF. Revisá tu conexión."));
      document.head.appendChild(sc);
    }).catch((e) => { pdfAssetsPromise = null; throw e; });
    return pdfAssetsPromise;
  }

  function downloadCareerPdf(c) {
    const btnLabel = document.getElementById("downloadPdfBtnLabel");
    const originalLabel = btnLabel ? btnLabel.textContent : null;
    if (btnLabel) btnLabel.textContent = "Generando PDF…";

    Promise.all([loadJsPDF(), loadPdfAssets()]).then(([jsPDF, assets]) => {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 48;
      const maxWidth = pageWidth - marginX * 2;
      const contentTop = 132;
      const footerReserve = 46;

      // ---- Registrar tipografías propias del sitio ----
      doc.addFileToVFS("Fraunces-SemiBold.ttf", assets.frauncesSemiBold);
      doc.addFont("Fraunces-SemiBold.ttf", "FrauncesSB", "normal");
      doc.addFileToVFS("Fraunces-Bold.ttf", assets.frauncesBold);
      doc.addFont("Fraunces-Bold.ttf", "FrauncesBold", "normal");
      doc.addFileToVFS("Inter-Regular.ttf", assets.interRegular);
      doc.addFont("Inter-Regular.ttf", "Inter", "normal");
      doc.addFileToVFS("Inter-SemiBold.ttf", assets.interSemiBold);
      doc.addFont("Inter-SemiBold.ttf", "InterSB", "normal");
      doc.addFileToVFS("Inter-Bold.ttf", assets.interBold);
      doc.addFont("Inter-Bold.ttf", "InterBold", "normal");

      let y = contentTop;
      let pageNum = 1;

      function paintBackground() {
        doc.setFillColor(...PDF_COLORS.bg);
        doc.rect(0, 0, pageWidth, pageHeight, "F");
      }

      function drawContinuationHeader() {
        doc.addImage(assets.logoMark, "PNG", marginX, 30, 18, 18);
        doc.setFont("InterSB", "normal"); doc.setFontSize(9); doc.setTextColor(...PDF_COLORS.accent);
        doc.text("ORIENTACIÓN VOCACIONAL", marginX + 26, 42);
        doc.setDrawColor(...PDF_COLORS.cardBorder);
        doc.setLineWidth(0.75);
        doc.line(marginX, 66, pageWidth - marginX, 66);
      }

      function newPage() {
        doc.addPage();
        pageNum++;
        paintBackground();
        drawContinuationHeader();
        y = 92;
      }

      function ensureSpace(h) {
        if (y + h > pageHeight - footerReserve) newPage();
      }

      function addHeading(text) {
        ensureSpace(28); y += 14;
        doc.setFont("FrauncesSB", "normal"); doc.setFontSize(13); doc.setTextColor(...PDF_COLORS.accent);
        doc.text(text, marginX, y);
        y += 17;
      }
      function addParagraph(text) {
        doc.setFont("Inter", "normal"); doc.setFontSize(10); doc.setTextColor(...PDF_COLORS.textMuted);
        doc.splitTextToSize(text, maxWidth).forEach((line) => { ensureSpace(15); doc.text(line, marginX, y); y += 14.5; });
        y += 4;
      }
      function addList(items) {
        doc.setFont("Inter", "normal"); doc.setFontSize(10);
        items.forEach((item) => {
          doc.splitTextToSize(item, maxWidth - 16).forEach((line, i) => {
            ensureSpace(15);
            if (i === 0) { doc.setTextColor(...PDF_COLORS.accent); doc.text("•", marginX, y); }
            doc.setTextColor(...PDF_COLORS.textMuted);
            doc.text(line, marginX + 14, y);
            y += 14.5;
          });
        });
        y += 4;
      }

      // Tarjeta con fondo tipo "card" del sitio, para datos clave (duración,
      // modalidad, sueldos). Mide el contenido antes de dibujar el fondo.
      function addCard(title, rows) {
        const pad = 16;
        doc.setFont("Inter", "normal"); doc.setFontSize(10);
        const innerWidth = maxWidth - pad * 2;
        const wrappedRows = rows.map((r) => doc.splitTextToSize(r, innerWidth));
        const lineCount = wrappedRows.reduce((sum, w) => sum + w.length, 0);
        const titleH = 22;
        const lineH = 14.5;
        const totalH = pad * 2 + titleH + lineCount * lineH;

        ensureSpace(totalH + 16);
        y += 10;
        doc.setFillColor(...PDF_COLORS.card);
        doc.setDrawColor(...PDF_COLORS.cardBorder);
        doc.setLineWidth(0.75);
        doc.roundedRect(marginX, y, maxWidth, totalH, 8, 8, "FD");

        let cy = y + pad + 13;
        doc.setFont("FrauncesSB", "normal"); doc.setFontSize(11.5); doc.setTextColor(...PDF_COLORS.accent);
        doc.text(title, marginX + pad, cy);
        cy += titleH;

        doc.setFont("Inter", "normal"); doc.setFontSize(10); doc.setTextColor(...PDF_COLORS.textMuted);
        wrappedRows.forEach((wrapped) => {
          wrapped.forEach((line) => { doc.text(line, marginX + pad, cy); cy += lineH; });
        });

        y += totalH + 18;
      }

      // ---- Fondo + encabezado principal (portada) ----
      paintBackground();
      doc.addImage(assets.logoMark, "PNG", marginX, 34, 34, 34);
      doc.setFont("InterSB", "normal"); doc.setFontSize(10.5); doc.setTextColor(...PDF_COLORS.accent);
      doc.text("ORIENTACIÓN VOCACIONAL", marginX + 44, 48);
      doc.setFont("Inter", "normal"); doc.setFontSize(8.5); doc.setTextColor(...PDF_COLORS.textFaint);
      doc.text("Guía para estudiantes secundarios · Chaco", marginX + 44, 60);
      doc.setDrawColor(...PDF_COLORS.cardBorder);
      doc.setLineWidth(0.75);
      doc.line(marginX, 86, pageWidth - marginX, 86);

      y = 118;
      doc.setFont("FrauncesBold", "normal"); doc.setFontSize(20); doc.setTextColor(...PDF_COLORS.text);
      doc.splitTextToSize(c.nombre, maxWidth).forEach((line) => { ensureSpace(26); doc.text(line, marginX, y); y += 26; });

      doc.setFont("Inter", "normal"); doc.setFontSize(10); doc.setTextColor(...PDF_COLORS.textMuted);
      const subtitle = c.categoria + (institucionNombres(c.institucion).length ? " · " + institucionNombres(c.institucion).join(", ") : "");
      doc.splitTextToSize(subtitle, maxWidth).forEach((line) => { doc.text(line, marginX, y); y += 13; });
      y += 8;

      addCard("Datos generales", [
        `Duración: ${c.duracionInstituciones || (c.duracionAnios ? c.duracionAnios + " años" : duracionFaltante(c))}`,
        `Carga horaria: ${c.cargaHoraria || "No disponible"}`,
        `Dificultad: ${c.dificultad || "No disponible"}`,
        `Modalidad: ${modalidadTexto(c)}`,
      ]);

      if (c.queHace) { addHeading("¿Qué hace este profesional?"); addParagraph(c.queHace); }
      if (c.problemasQueResuelve) { addHeading("¿Qué problemas resuelve?"); addParagraph(c.problemasQueResuelve); }
      if (c.perfilRecomendado) { addHeading("Perfil recomendado"); addParagraph(c.perfilRecomendado); }
      if (c.habilidades && c.habilidades.length) { addHeading("Habilidades necesarias"); addList(c.habilidades); }
      if (c.materiasPrincipales && c.materiasPrincipales.length) { addHeading("Materias principales"); addList(c.materiasPrincipales); }
      if (c.salidasLaborales && c.salidasLaborales.length) { addHeading("Salidas laborales"); addList(c.salidasLaborales); }

      const salaryHasData = c.salario && (c.salario.junior || c.salario.semiSenior || c.salario.senior);
      if (salaryHasData) {
        const salaryRows = [
          `Junior: ${c.salario.junior || "—"}${c.salario.juniorUSD ? " (" + c.salario.juniorUSD + ")" : ""}`,
          `Semi senior: ${c.salario.semiSenior || "—"}${c.salario.semiSeniorUSD ? " (" + c.salario.semiSeniorUSD + ")" : ""}`,
          `Senior: ${c.salario.senior || "—"}${c.salario.seniorUSD ? " (" + c.salario.seniorUSD + ")" : ""}`,
          `Moneda: ${c.salario.moneda || "ARS"}. Referencia: ${c.salario.fechaReferencia || "no especificada"}.`,
        ];
        if (c.salario.fuentes && c.salario.fuentes.length) salaryRows.push(`Fuentes: ${c.salario.fuentes.join(" · ")}`);
        addCard("Salarios de referencia en Argentina", salaryRows);
      }

      if (c.ventajas && c.ventajas.length) { addHeading("Ventajas"); addList(c.ventajas); }
      if (c.desafios && c.desafios.length) { addHeading("Desafíos"); addList(c.desafios); }
      if (c.datosInteresantes && c.datosInteresantes.length) { addHeading("Datos interesantes"); addList(c.datosInteresantes); }

      // ---- Pie de página en todas las hojas ----
      const totalPages = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setDrawColor(...PDF_COLORS.cardBorder);
        doc.setLineWidth(0.5);
        doc.line(marginX, pageHeight - 34, pageWidth - marginX, pageHeight - 34);
        doc.addImage(assets.logoMark, "PNG", marginX, pageHeight - 26, 11, 11);
        doc.setFont("Inter", "normal"); doc.setFontSize(8); doc.setTextColor(...PDF_COLORS.textFaint);
        doc.text(`Orientación Vocacional · ${c.nombre}`, marginX + 16, pageHeight - 18);
        doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 18, { align: "right" });
      }

      doc.save("ficha-" + c.id + ".pdf");
      if (btnLabel) btnLabel.textContent = originalLabel;
    }).catch((err) => {
      showToast(err && err.message ? err.message : "No se pudo generar el PDF");
      if (btnLabel) btnLabel.textContent = originalLabel;
    });
  }

  /* ---------------------------------------------------------------------
     PDF del resultado del test vocacional
     Reutiliza el mismo cargador de jsPDF, tipografías y paleta de colores
     que ya usa downloadCareerPdf, pero arma un documento propio (portada +
     perfil por dimensión + áreas afines + carreras recomendadas +
     preferencias elegidas). Se expone en window para que lo llame
     vocational-test.js, que vive en un archivo aparte.
     --------------------------------------------------------------------- */
  function exportTestResultPdf(payload) {
    return Promise.all([loadJsPDF(), loadPdfAssets()]).then(([jsPDF, assets]) => {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 48;
      const maxWidth = pageWidth - marginX * 2;
      const footerReserve = 46;

      doc.addFileToVFS("Fraunces-SemiBold.ttf", assets.frauncesSemiBold);
      doc.addFont("Fraunces-SemiBold.ttf", "FrauncesSB", "normal");
      doc.addFileToVFS("Fraunces-Bold.ttf", assets.frauncesBold);
      doc.addFont("Fraunces-Bold.ttf", "FrauncesBold", "normal");
      doc.addFileToVFS("Inter-Regular.ttf", assets.interRegular);
      doc.addFont("Inter-Regular.ttf", "Inter", "normal");
      doc.addFileToVFS("Inter-SemiBold.ttf", assets.interSemiBold);
      doc.addFont("Inter-SemiBold.ttf", "InterSB", "normal");
      doc.addFileToVFS("Inter-Bold.ttf", assets.interBold);
      doc.addFont("Inter-Bold.ttf", "InterBold", "normal");

      let y = 118;

      function paintBackground() {
        doc.setFillColor(...PDF_COLORS.bg);
        doc.rect(0, 0, pageWidth, pageHeight, "F");
      }
      function drawContinuationHeader() {
        doc.addImage(assets.logoMark, "PNG", marginX, 30, 18, 18);
        doc.setFont("InterSB", "normal"); doc.setFontSize(9); doc.setTextColor(...PDF_COLORS.accent);
        doc.text("ORIENTACIÓN VOCACIONAL", marginX + 26, 42);
        doc.setDrawColor(...PDF_COLORS.cardBorder);
        doc.setLineWidth(0.75);
        doc.line(marginX, 66, pageWidth - marginX, 66);
      }
      function newPage() {
        doc.addPage();
        paintBackground();
        drawContinuationHeader();
        y = 92;
      }
      function ensureSpace(h) { if (y + h > pageHeight - footerReserve) newPage(); }
      function addHeading(text) {
        ensureSpace(28); y += 14;
        doc.setFont("FrauncesSB", "normal"); doc.setFontSize(13); doc.setTextColor(...PDF_COLORS.accent);
        doc.text(text, marginX, y);
        y += 17;
      }
      function addParagraph(text) {
        doc.setFont("Inter", "normal"); doc.setFontSize(10); doc.setTextColor(...PDF_COLORS.textMuted);
        doc.splitTextToSize(text, maxWidth).forEach((line) => { ensureSpace(15); doc.text(line, marginX, y); y += 14.5; });
        y += 4;
      }
      function addList(items) {
        doc.setFont("Inter", "normal"); doc.setFontSize(10);
        items.forEach((item) => {
          doc.splitTextToSize(item, maxWidth - 16).forEach((line, i) => {
            ensureSpace(15);
            if (i === 0) { doc.setTextColor(...PDF_COLORS.accent); doc.text("•", marginX, y); }
            doc.setTextColor(...PDF_COLORS.textMuted);
            doc.text(line, marginX + 14, y);
            y += 14.5;
          });
        });
        y += 4;
      }
      function addCard(title, rows) {
        const pad = 16;
        doc.setFont("Inter", "normal"); doc.setFontSize(10);
        const innerWidth = maxWidth - pad * 2;
        const wrappedRows = rows.map((r) => doc.splitTextToSize(r, innerWidth));
        const lineCount = wrappedRows.reduce((sum, w) => sum + w.length, 0);
        const titleH = 22;
        const lineH = 14.5;
        const totalH = pad * 2 + titleH + lineCount * lineH;
        ensureSpace(totalH + 16);
        y += 10;
        doc.setFillColor(...PDF_COLORS.card);
        doc.setDrawColor(...PDF_COLORS.cardBorder);
        doc.setLineWidth(0.75);
        doc.roundedRect(marginX, y, maxWidth, totalH, 8, 8, "FD");
        let cy = y + pad + 13;
        doc.setFont("FrauncesSB", "normal"); doc.setFontSize(11.5); doc.setTextColor(...PDF_COLORS.accent);
        doc.text(title, marginX + pad, cy);
        cy += titleH;
        doc.setFont("Inter", "normal"); doc.setFontSize(10); doc.setTextColor(...PDF_COLORS.textMuted);
        wrappedRows.forEach((wrapped) => { wrapped.forEach((line) => { doc.text(line, marginX + pad, cy); cy += lineH; }); });
        y += totalH + 18;
      }

      // ---- Portada ----
      paintBackground();
      doc.addImage(assets.logoMark, "PNG", marginX, 34, 34, 34);
      doc.setFont("InterSB", "normal"); doc.setFontSize(10.5); doc.setTextColor(...PDF_COLORS.accent);
      doc.text("ORIENTACIÓN VOCACIONAL", marginX + 44, 48);
      doc.setFont("Inter", "normal"); doc.setFontSize(8.5); doc.setTextColor(...PDF_COLORS.textFaint);
      doc.text("Resultado del test vocacional · Chaco", marginX + 44, 60);
      doc.setDrawColor(...PDF_COLORS.cardBorder);
      doc.setLineWidth(0.75);
      doc.line(marginX, 86, pageWidth - marginX, 86);

      doc.setFont("FrauncesBold", "normal"); doc.setFontSize(20); doc.setTextColor(...PDF_COLORS.text);
      doc.splitTextToSize(payload.codeLabel, maxWidth).forEach((line) => { ensureSpace(26); doc.text(line, marginX, y); y += 26; });
      doc.setFont("Inter", "normal"); doc.setFontSize(10); doc.setTextColor(...PDF_COLORS.textMuted);
      doc.text(`Código Holland: ${payload.codeLetters} · ${payload.date}`, marginX, y);
      y += 20;

      addParagraph(payload.explainText);

      addCard("Tu perfil por dimensión (RIASEC)", payload.dimRows);
      addCard("Tus áreas más afines", payload.categoryRows);

      if (payload.contextRows && payload.contextRows.length) {
        addCard("Tus preferencias", payload.contextRows);
      }

      if (payload.careers && payload.careers.length) {
        addHeading("Carreras que te recomendamos explorar");
        addList(payload.careers.map(c => c.reason ? `${c.nombre} (${c.categoria}) — ${c.reason}` : `${c.nombre} (${c.categoria})`));
      }

      addHeading("Sobre este resultado");
      addParagraph("Este test es una orientación, no una obligación ni un diagnóstico. Sirve como punto de partida para investigar carreras que quizás no tenías en el radar, no para cerrar puertas. Podés volver a hacerlo cuando quieras en orientacionvocacional (la página web).");

      // ---- Pie de página ----
      const totalPages = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setDrawColor(...PDF_COLORS.cardBorder);
        doc.setLineWidth(0.5);
        doc.line(marginX, pageHeight - 34, pageWidth - marginX, pageHeight - 34);
        doc.addImage(assets.logoMark, "PNG", marginX, pageHeight - 26, 11, 11);
        doc.setFont("Inter", "normal"); doc.setFontSize(8); doc.setTextColor(...PDF_COLORS.textFaint);
        doc.text("Orientación Vocacional · Resultado del test", marginX + 16, pageHeight - 18);
        doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 18, { align: "right" });
      }

      doc.save("resultado-test-vocacional.pdf");
    });
  }

  /* ---------------------- Favoritos ---------------------- */
  // Se guardan en este navegador/dispositivo (localStorage), así que cada
  // persona ve únicamente los suyos y nadie más los ve desde otro equipo.
  const FAVORITES_KEY = "ov-favorites";
  const favoritesToggleBtn = document.getElementById("favoritesToggle");
  const favoritesCountEl = document.getElementById("favoritesCount");

  let favoritesList = [];
  try {
    const savedFav = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    if (Array.isArray(savedFav)) favoritesList = savedFav.filter(id => CAREERS.some(c => c.id === id));
  } catch (e) { /* modo privado: se ignora */ }

  function isFavorite(id) { return favoritesList.includes(id); }

  function saveFavoritesList() {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoritesList)); } catch (e) { /* modo privado */ }
    document.dispatchEvent(new CustomEvent("ov:favorites-changed"));
  }

  function syncFavoriteButtons() {
    document.querySelectorAll(".card-fav-btn").forEach((btn) => {
      const active = isFavorite(btn.dataset.id);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.setAttribute("aria-label", active ? "Quitar de favoritos" : "Agregar a favoritos");
      const svg = btn.querySelector("svg");
      if (svg) svg.setAttribute("fill", active ? "currentColor" : "none");
    });
  }

  function updateFavoritesToggleUI() {
    favoritesCountEl.textContent = favoritesList.length;
    favoritesCountEl.hidden = favoritesList.length === 0;
    favoritesToggleBtn.classList.toggle("active", showOnlyFavorites);
    favoritesToggleBtn.setAttribute("aria-pressed", showOnlyFavorites ? "true" : "false");
    document.getElementById("shareFavoritesBtn").hidden = favoritesList.length === 0;
  }

  function toggleFavorite(id) {
    const idx = favoritesList.indexOf(id);
    if (idx > -1) favoritesList.splice(idx, 1);
    else favoritesList.push(id);
    saveFavoritesList();
    syncFavoriteButtons();
    updateFavoritesToggleUI();

    // Si estábamos viendo "solo favoritos" y se vació la lista, volvemos a mostrar todas
    if (showOnlyFavorites && favoritesList.length === 0) {
      showOnlyFavorites = false;
      updateFavoritesToggleUI();
      showToast("Ya no tenés carreras marcadas como favoritas");
    }
    if (showOnlyFavorites) renderGrid();
  }

  favoritesToggleBtn.addEventListener("click", () => {
    if (!showOnlyFavorites && favoritesList.length === 0) {
      showToast("Todavía no marcaste ninguna carrera como favorita. Tocá el ❤️ en las tarjetas que te interesen.");
      return;
    }
    showOnlyFavorites = !showOnlyFavorites;
    updateFavoritesToggleUI();
    renderGrid();
    if (showOnlyFavorites) document.getElementById("carreras").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  updateFavoritesToggleUI();

  /* ---------------------- Compartir por WhatsApp ---------------------- */
  function shareCareerOnWhatsapp(c) {
    const url = location.origin + location.pathname + "#" + c.id;
    const texto = `Mirá esta carrera: *${c.nombre}* 🎓\n${c.descripcionBreve}\n\n${url}`;
    window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
  }

  function shareFavoritesOnWhatsapp() {
    const favs = favoritesList.map(id => CAREERS.find(c => c.id === id)).filter(Boolean);
    if (favs.length === 0) return;
    const url = location.origin + location.pathname;
    const listado = favs.map(c => `• ${c.nombre}`).join("\n");
    const texto = `Estas son las carreras que estoy considerando 🎓:\n\n${listado}\n\nLas encontré acá: ${url}`;
    window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
  }

  const shareFavoritesBtn = document.getElementById("shareFavoritesBtn");
  shareFavoritesBtn.addEventListener("click", shareFavoritesOnWhatsapp);

  /* ---------------------- Comparador de carreras ---------------------- */
  const MAX_COMPARE = 3;
  const COMPARE_KEY = "ov-compare";

  const compareBar = document.getElementById("compareBar");
  const compareBarList = document.getElementById("compareBarList");
  const compareBarCount = document.getElementById("compareBarCount");
  const compareBarOpenBtn = document.getElementById("compareBarOpen");
  const compareBarClearBtn = document.getElementById("compareBarClear");
  const compareOverlay = document.getElementById("compareOverlay");
  const compareContent = document.getElementById("compareContent");
  const closeCompareBtn = document.getElementById("closeCompare");

  let compareList = [];
  try {
    const saved = JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]");
    if (Array.isArray(saved)) compareList = saved.filter(id => CAREERS.some(c => c.id === id)).slice(0, MAX_COMPARE);
  } catch (e) { /* modo privado: se ignora */ }

  function isInCompare(id) { return compareList.includes(id); }

  function saveCompareList() {
    try { localStorage.setItem(COMPARE_KEY, JSON.stringify(compareList)); } catch (e) { /* modo privado */ }
    document.dispatchEvent(new CustomEvent("ov:compare-changed"));
  }

  function syncCompareButtons() {
    document.querySelectorAll(".compare-toggle-btn").forEach((btn) => {
      const active = isInCompare(btn.dataset.id);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      const label = btn.querySelector(".compare-toggle-label");
      if (label) label.textContent = active ? "En comparación" : "Comparar";
    });
  }

  function toggleCompare(id) {
    const idx = compareList.indexOf(id);
    if (idx > -1) {
      compareList.splice(idx, 1);
    } else {
      if (compareList.length >= MAX_COMPARE) {
        showToast(`Podés comparar hasta ${MAX_COMPARE} carreras a la vez. Sacá una para agregar otra.`);
        return;
      }
      compareList.push(id);
    }
    saveCompareList();
    syncCompareButtons();
    renderCompareBar();
    if (compareOverlay.classList.contains("open")) renderCompareContent();
  }

  function renderCompareBar() {
    const careers = compareList.map(id => CAREERS.find(c => c.id === id)).filter(Boolean);
    clear(compareBarList);
    careers.forEach(c => {
      compareBarList.appendChild(h("div", { class: "compare-chip", "data-id": c.id }, [
        h("span", { class: "compare-chip-icon", "aria-hidden": "true" }, c.icono),
        h("span", { class: "compare-chip-name" }, c.nombre),
        h("button", { type: "button", class: "compare-chip-remove", "data-id": c.id, "aria-label": "Quitar " + c.nombre + " de la comparación" }, "✕")
      ]));
    });
    compareBarCount.textContent = `(${careers.length})`;
    compareBarOpenBtn.disabled = careers.length < 2;
    const visible = careers.length > 0;
    compareBar.classList.toggle("visible", visible);
    compareBar.setAttribute("aria-hidden", visible ? "false" : "true");
    compareBar.toggleAttribute("inert", !visible); // oculta también del foco con teclado
    document.body.classList.toggle("has-compare-bar", visible);
  }

  compareBarList.addEventListener("click", (e) => {
    const btn = e.target.closest(".compare-chip-remove");
    if (btn) toggleCompare(btn.dataset.id);
  });

  compareBarClearBtn.addEventListener("click", () => {
    compareList = [];
    saveCompareList();
    syncCompareButtons();
    renderCompareBar();
    if (compareOverlay.classList.contains("open")) renderCompareContent();
  });

  compareBarOpenBtn.addEventListener("click", () => openCompare());

  function truncateText(text, n) {
    if (!text || !text.trim()) return "Información no disponible";
    return text.length > n ? text.slice(0, n).trim() + "…" : text;
  }

  function compactListText(items, limit) {
    limit = limit || 4;
    if (!items || items.length === 0) return "Información no disponible";
    const shown = items.slice(0, limit).join(" · ");
    const rest = items.length - limit;
    return rest > 0 ? shown + ` (+${rest} más)` : shown;
  }

  /* ---------------------- Gráfico visual de sueldos ---------------------- */
  function parseAvgARS(str) {
    if (!str) return null;
    const tokens = str.match(/\d{1,3}(?:\.\d{3})+/g);
    if (!tokens) return null;
    const nums = tokens.map(t => Number(t.replace(/\./g, "")));
    return nums.reduce((a, b) => a + b, 0) / nums.length;
  }

  function buildSalaryChartNode(c) {
    const niveles = [
      { label: "Junior", valor: parseAvgARS(c.salario.junior), usd: c.salario.juniorUSD },
      { label: "Semi senior", valor: parseAvgARS(c.salario.semiSenior), usd: c.salario.semiSeniorUSD },
      { label: "Senior", valor: parseAvgARS(c.salario.senior), usd: c.salario.seniorUSD }
    ];
    const valoresValidos = niveles.map(n => n.valor).filter(v => v !== null);
    if (valoresValidos.length === 0) return null;
    const max = Math.max(...valoresValidos);

    return h("div", { class: "salary-chart", role: "img", "aria-label": "Gráfico de barras comparando el sueldo aproximado junior, semi senior y senior" },
      niveles.filter(n => n.valor !== null).map(n => {
        const pct = Math.max(10, Math.round((n.valor / max) * 100));
        return h("div", { class: "salary-bar-row" }, [
          h("span", { class: "salary-bar-label" }, n.label),
          h("div", { class: "salary-bar-track" }, [
            h("div", { class: "salary-bar-fill", style: "width:" + pct + "%" }, [
              h("span", { class: "salary-bar-value" }, n.usd || "")
            ])
          ])
        ]);
      })
    );
  }

  /* ---------------------- Línea de tiempo visual por carrera ---------------------- */
  function buildTimelineNode(c) {
    if (!c.duracionAnios) return null;
    const steps = Math.max(1, Math.round(c.duracionAnios));
    const items = [];
    for (let i = 1; i <= steps; i++) {
      let texto;
      if (steps === 1) {
        texto = "Formación intensiva, prácticas y trabajo final.";
      } else if (i === 1) {
        texto = "Materias introductorias y fundamentos generales de la carrera.";
      } else if (i === steps) {
        texto = "Prácticas profesionales, trabajo final o tesina, y egreso.";
      } else if (i === steps - 1 && steps > 2) {
        texto = "Especialización en contenidos específicos y primeras prácticas.";
      } else {
        texto = "Profundización en contenidos específicos de la carrera.";
      }
      items.push({ year: i, texto });
    }

    return h("div", { class: "detail-section" }, [
      h("h3", null, "🗓️ Recorrido orientativo de la carrera"),
      h("div", { class: "career-timeline" }, items.map((it, idx) =>
        h("div", { class: "timeline-step" }, [
          h("div", { class: "timeline-dot-col" }, [
            h("span", { class: "timeline-dot" }, String(it.year)),
            idx < items.length - 1 ? h("span", { class: "timeline-line" }) : null
          ]),
          h("div", { class: "timeline-content" }, [
            h("span", { class: "timeline-year-label" }, "Año " + it.year),
            h("p", null, it.texto)
          ])
        ])
      )),
      h("p", { class: "timeline-disclaimer" }, "Estructura orientativa según la duración informada; el detalle exacto por año puede variar según la institución — consultá el plan de estudios oficial para precisión.")
    ]);
  }

  function modalidadTexto(c) {
    if (c.modalidadInstituciones) return c.modalidadInstituciones;
    const virtual = esVirtual(c), presencial = esPresencial(c);
    if (virtual && presencial) return "Presencial y virtual";
    if (virtual) return "Virtual";
    if (presencial) return "Presencial";
    return "No disponible";
  }

  /* ---------------------- Carreras relacionadas ---------------------- */
  function relatedCareers(c, limit) {
    limit = limit || 3;
    const myInst = institucionIds(c);
    return CAREERS
      .filter(o => o.id !== c.id)
      .map(o => {
        let score = 0;
        if (o.categoria === c.categoria) score += 2;
        if (institucionIds(o).some(id => myInst.includes(id))) score += 1;
        return { o, score };
      })
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(x => x.o);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ---------------------- Comparador visual: helpers ---------------------- */
  function parseYearsFromDuration(c) {
    if (typeof c.duracionAnios === "number") return c.duracionAnios;
    if (c.duracionInstituciones) {
      const m = c.duracionInstituciones.replace(",", ".").match(/(\d+(?:\.\d+)?)/);
      if (m) return parseFloat(m[1]);
    }
    return null;
  }

  // c.dificultad es un párrafo largo que arranca con un nivel ("Alta: ...",
  // "Media-alta: ...", etc). Lo convertimos en un puntito visual (●●●○○) +
  // la palabra del nivel, y dejamos el texto completo en el title (tooltip)
  // para quien quiera leerlo entero.
  const DIFFICULTY_LEVELS = [
    { re: /^muy alta/i, n: 5, label: "Muy alta" },
    { re: /^media-alta/i, n: 4, label: "Media-alta" },
    { re: /^alta/i, n: 5, label: "Alta" },
    { re: /^baja a media/i, n: 2, label: "Baja a media" },
    { re: /^media/i, n: 3, label: "Media" },
    { re: /^baja/i, n: 1, label: "Baja" }
  ];
  function difficultyMeter(text) {
    if (!text || !text.trim()) return "No disponible";
    const found = DIFFICULTY_LEVELS.find(l => l.re.test(text.trim()));
    if (!found) return truncateText(text, 90);
    const dots = Array.from({ length: 5 }, (_, i) => h("span", { class: "diff-dot" + (i < found.n ? " filled" : "") }));
    return h("div", { class: "diff-meter", title: text }, [
      h("span", { class: "diff-dots" }, dots),
      h("span", { class: "diff-label" }, found.label)
    ]);
  }

  // Lee el resultado guardado del test vocacional (vocational-test.js), si
  // el estudiante ya lo hizo, para poder mostrar "qué tan afín" es cada
  // carrera comparada a su perfil.
  function getSavedVocTestScores() {
    try {
      const key = window.OV_TEST_STORAGE_KEY || "ov_test_vocacional_v3";
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.scores ? parsed.scores : null;
    } catch (e) { return null; }
  }

  // % de afinidad entre el perfil RIASEC típico de una categoría y el
  // perfil RIASEC del estudiante: promedio ponderado (ponderado por cuánto
  // le importa cada dimensión a la categoría) de qué tan alto puntuó el
  // estudiante en esas dimensiones.
  function riasecMatchPercent(categoria, scores) {
    const profile = window.CATEGORY_RIASEC && window.CATEGORY_RIASEC[categoria];
    if (!profile || !scores) return null;
    let weightedSum = 0, weightTotal = 0;
    Object.keys(profile).forEach(d => {
      const w = profile[d];
      const frac = Math.min(1, (scores[d] || 0) / 9);
      weightedSum += w * frac;
      weightTotal += w;
    });
    if (weightTotal === 0) return null;
    return Math.round((weightedSum / weightTotal) * 100);
  }

  const COMPARE_RADAR_COLORS = ["var(--accent)", "var(--link)", "var(--success)"];

  function buildCompareRadarNode(careers, scores) {
    const size = 280;
    const center = size / 2;
    const maxRadius = center - 46;
    const order = ["R", "I", "A", "S", "E", "C"];
    const angleFor = i => (Math.PI * 2 * i) / order.length - Math.PI / 2;
    function pointAt(i, fraction) {
      const a = angleFor(i);
      return { x: center + Math.cos(a) * maxRadius * fraction, y: center + Math.sin(a) * maxRadius * fraction };
    }
    const ptsStr = pts => pts.map(p => p.x.toFixed(1) + "," + p.y.toFixed(1)).join(" ");
    const rings = [0.25, 0.5, 0.75, 1].map(frac =>
      svg("polygon", { points: ptsStr(order.map((_, i) => pointAt(i, frac))), fill: "none", stroke: "var(--card-border)", "stroke-width": 1 })
    );
    const spokes = order.map((_, i) => {
      const p = pointAt(i, 1);
      return svg("line", { x1: center, y1: center, x2: p.x.toFixed(1), y2: p.y.toFixed(1), stroke: "var(--card-border)", "stroke-width": 1 });
    });

    const polygons = [];
    const legendItems = [];
    careers.forEach((c, idx) => {
      const profile = window.CATEGORY_RIASEC && window.CATEGORY_RIASEC[c.categoria];
      const color = COMPARE_RADAR_COLORS[idx % COMPARE_RADAR_COLORS.length];
      if (profile) {
        const pts = order.map((d, i) => pointAt(i, Math.max(0.04, (profile[d] || 0) / 3)));
        polygons.push(svg("polygon", { points: ptsStr(pts), fill: color, "fill-opacity": "0.16", stroke: color, "stroke-width": 2 }));
      }
      const match = scores ? riasecMatchPercent(c.categoria, scores) : null;
      legendItems.push(h("span", { class: "compare-radar-legend-item" }, [
        h("i", { class: "compare-radar-dot", style: "background:" + (profile ? color : "transparent") + ";border-color:" + color }),
        c.nombre,
        match !== null ? [" · ", h("strong", null, match + "% afín a vos")] : null
      ]));
    });

    let studentPolygon = null;
    if (scores) {
      const pts = order.map((d, i) => pointAt(i, Math.max(0.04, (scores[d] || 0) / 9)));
      studentPolygon = svg("polygon", { points: ptsStr(pts), fill: "none", stroke: "var(--text)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      legendItems.unshift(h("span", { class: "compare-radar-legend-item" }, [
        h("i", { class: "compare-radar-dot compare-radar-dot--student" }),
        "Vos (tu test)"
      ]));
    }

    const labels = order.map((d, i) => {
      const p = pointAt(i, 1.24);
      return svg("text", { x: p.x.toFixed(1), y: p.y.toFixed(1), "text-anchor": "middle", "dominant-baseline": "middle", class: "compare-radar-label" }, d);
    });

    return h("div", { class: "compare-radar-block" }, [
      svg("svg", { class: "compare-radar-svg", viewBox: "0 0 " + size + " " + size, role: "img", "aria-label": "Gráfico comparando el perfil RIASEC de las carreras seleccionadas" + (scores ? ", superpuesto con tu perfil del test vocacional" : "") }, [
        rings, spokes, polygons, studentPolygon, labels
      ]),
      h("div", { class: "compare-radar-legend" }, legendItems)
    ]);
  }

  // Fila de tabla con barras horizontales comparables entre columnas (en vez
  // de solo texto), con una insignia en la mejor de cada fila cuando tiene
  // sentido resaltarla (más corta, mejor sueldo, etc).
  function buildCompareBarRowNode(label, careers, getValue, formatValue, opts) {
    opts = opts || {};
    const values = careers.map(getValue);
    const validValues = values.filter(v => typeof v === "number" && !isNaN(v));
    if (validValues.length === 0) return null;
    const max = Math.max(...validValues);
    const bestValue = opts.bestIsMin ? Math.min(...validValues) : max;
    const tie = validValues.filter(v => v === bestValue).length === validValues.length;
    const cells = careers.map((c, idx) => {
      const v = values[idx];
      if (typeof v !== "number" || isNaN(v)) return h("td", null, "No disponible");
      const pct = max > 0 ? Math.max(8, Math.round((v / max) * 100)) : 8;
      const isBest = !tie && v === bestValue;
      return h("td", null, [
        h("div", { class: "compare-bar-cell" }, [
          h("div", { class: "compare-bar-track" }, [h("div", { class: "compare-bar-fill", style: "width:" + pct + "%" })]),
          h("span", { class: "compare-bar-value" }, [
            formatValue(v, c),
            isBest ? [" ", h("span", { class: "compare-bar-badge" }, opts.badgeText || "★")] : null
          ])
        ])
      ]);
    });
    return h("tr", null, [h("td", { class: "compare-row-label" }, label)].concat(cells));
  }

  // Resumen de ingreso/costo por institución, a partir de INSTITUCIONES[id].ingresoBecas.
  // Si la institución no tiene el dato cargado se dice explícitamente.
  function compareInstText(c, campo, limite) {
    const ids = institucionIds(c);
    if (!ids.length) return "Información no disponible";
    const partes = ids.map(id => {
      const inst = INSTITUCIONES[id];
      const txt = inst && inst.ingresoBecas && inst.ingresoBecas[campo];
      const nombre = inst ? (inst.nombre.match(/\(([^)]+)\)/) || [, inst.nombre])[1] : id;
      return ids.length > 1 ? nombre + ": " + (txt ? truncateText(txt, limite) : "sin dato cargado") : (txt ? truncateText(txt, limite) : "Sin dato cargado: consultalo en la institución");
    });
    return partes.join(" · ");
  }
  function compareLinksNode(c) {
    const links = institucionIds(c).map(id => INSTITUCIONES[id]).filter(i => i && safeUrl(i.web));
    if (!links.length) return "Información no disponible";
    const out = [];
    links.forEach((i, idx) => {
      if (idx > 0) out.push(h("br"));
      const label = i.nombre.length > 38 ? (i.nombre.match(/\(([^)]+)\)/) || [, i.nombre])[1] : i.nombre;
      out.push(h("a", { href: safeUrl(i.web), target: "_blank", rel: "noopener noreferrer" }, label));
    });
    return out;
  }

  const COMPARE_ROWS = [
    { label: "Requisitos de ingreso", get: c => compareInstText(c, "ingreso", 150) },
    { label: "Costo (arancel)", get: c => compareInstText(c, "arancel", 110) },
    { label: "Ventajas a considerar", get: c => compactListText(c.ventajas, 3) },
    { label: "Dificultades a considerar", get: c => compactListText(c.desafios, 3) },
    { label: "Sitio oficial", get: compareLinksNode },
    { label: "Institución", get: c => institucionNombres(c.institucion).join(" · ") || "No disponible" },
    { label: "Modalidad", get: modalidadTexto },
    { label: "Dónde se cursa", get: c => ubicacionTextoCompleto(c) || "No disponible" },
    { label: "Tipo de título", get: c => tipoTitulo(c.nombre) },
    { label: "Carga horaria", get: c => c.cargaHoraria || "No disponible" },
    { label: "Dificultad", get: c => difficultyMeter(c.dificultad) },
    { label: "Perfil recomendado", get: c => truncateText(c.perfilRecomendado, 140) },
    { label: "Habilidades clave", get: c => compactListText(c.habilidades) },
    { label: "Salidas laborales", get: c => compactListText(c.salidasLaborales) },
    { label: "Trabajo remoto", get: c => truncateText(c.trabajoRemoto, 100) },
    { label: "Demanda actual", get: c => truncateText(c.demandaActual, 120) }
  ];

  function buildCompareNodes(careers) {
    const savedScores = getSavedVocTestScores();

    const theadCols = careers.map(c => h("th", null, [
      h("div", { class: "compare-col-head" }, [
        h("div", { class: "compare-col-head-top" }, [
          h("span", { class: "compare-col-icon", "aria-hidden": "true" }, c.icono),
          h("button", { type: "button", class: "compare-remove-btn", "data-id": c.id, "aria-label": "Quitar " + c.nombre + " de la comparación" }, "✕")
        ]),
        h("strong", null, c.nombre),
        h("span", { class: "compare-col-category" }, c.categoria)
      ])
    ]));

    const rowsByLabel = {};
    COMPARE_ROWS.forEach(row => {
      rowsByLabel[row.label] = h("tr", null, [
        h("td", { class: "compare-row-label" }, row.label)
      ].concat(careers.map(c => h("td", null, row.get(c)))));
    });

    const durationRow = buildCompareBarRowNode(
      "Duración", careers,
      c => parseYearsFromDuration(c),
      (v) => (Number.isInteger(v) ? v : v.toFixed(1)) + " años",
      { bestIsMin: true, badgeText: "Más corta" }
    );
    const salaryJuniorRow = buildCompareBarRowNode(
      "Sueldo junior", careers,
      c => parseAvgARS(c.salario && c.salario.junior),
      (v, c) => c.salario.junior + (c.salario.juniorUSD ? " (" + c.salario.juniorUSD + ")" : ""),
      { bestIsMin: false, badgeText: "Más alto" }
    );
    const salarySemiRow = buildCompareBarRowNode(
      "Sueldo semi senior", careers,
      c => parseAvgARS(c.salario && c.salario.semiSenior),
      (v, c) => c.salario.semiSenior + (c.salario.semiSeniorUSD ? " (" + c.salario.semiSeniorUSD + ")" : ""),
      { bestIsMin: false, badgeText: "Más alto" }
    );
    const salarySeniorRow = buildCompareBarRowNode(
      "Sueldo senior", careers,
      c => parseAvgARS(c.salario && c.salario.senior),
      (v, c) => c.salario.senior + (c.salario.seniorUSD ? " (" + c.salario.seniorUSD + ")" : ""),
      { bestIsMin: false, badgeText: "Más alto" }
    );

    const rows = [
      durationRow,
      rowsByLabel["Institución"],
      rowsByLabel["Modalidad"],
      rowsByLabel["Tipo de título"],
      rowsByLabel["Carga horaria"],
      rowsByLabel["Dificultad"],
      salaryJuniorRow,
      salarySemiRow,
      salarySeniorRow,
      rowsByLabel["Perfil recomendado"],
      rowsByLabel["Habilidades clave"],
      rowsByLabel["Salidas laborales"],
      rowsByLabel["Requisitos de ingreso"],
      rowsByLabel["Costo (arancel)"],
      rowsByLabel["Trabajo remoto"],
      rowsByLabel["Demanda actual"],
      rowsByLabel["Ventajas a considerar"],
      rowsByLabel["Dificultades a considerar"],
      rowsByLabel["Sitio oficial"]
    ].filter(Boolean);

    const footerRow = h("tr", { class: "compare-footer-row" }, [
      h("td", { class: "compare-row-label" })
    ].concat(careers.map(c => h("td", null, [
      h("button", { type: "button", class: "compare-view-btn", "data-id": c.id }, "Ver ficha completa →")
    ]))));

    // "Lo esencial de un vistazo": 2-3 datos concretos antes de la tabla,
    // para el que no quiere leer fila por fila.
    const highlights = [];
    const durationCandidates = careers.map(c => ({ c, v: parseYearsFromDuration(c) })).filter(x => typeof x.v === "number");
    if (durationCandidates.length > 1) {
      const shortest = durationCandidates.reduce((a, b) => (b.v < a.v ? b : a));
      highlights.push(h("span", { class: "compare-highlight" }, ["⏱️ La más corta: ", h("strong", null, shortest.c.nombre), " (" + shortest.v + " años)"]));
    }
    const juniorCandidates = careers.map(c => ({ c, v: parseAvgARS(c.salario && c.salario.junior) })).filter(x => typeof x.v === "number" && !isNaN(x.v));
    if (juniorCandidates.length > 1) {
      const best = juniorCandidates.reduce((a, b) => (b.v > a.v ? b : a));
      highlights.push(h("span", { class: "compare-highlight" }, ["💰 Mejor sueldo inicial: ", h("strong", null, best.c.nombre)]));
    }
    if (savedScores) {
      const matchCandidates = careers.map(c => ({ c, v: riasecMatchPercent(c.categoria, savedScores) })).filter(x => x.v !== null);
      if (matchCandidates.length > 1) {
        const best = matchCandidates.reduce((a, b) => (b.v > a.v ? b : a));
        highlights.push(h("span", { class: "compare-highlight" }, ["🎯 Más afín a tu perfil: ", h("strong", null, best.c.nombre), " (" + best.v + "%)"]));
      }
    }

    const testHint = !savedScores
      ? h("div", { class: "compare-test-hint" }, [
          h("span", null, "💡 Hacé el test vocacional para ver qué tan afín es cada carrera a tu perfil."),
          h("button", { type: "button", class: "compare-test-hint-btn", id: "compareTestHintBtn" }, "Hacer el test →")
        ])
      : null;

    const fechasRef = careers.map(c => (c.salario && c.salario.fechaReferencia) ? c.salario.fechaReferencia.split(" (")[0] : null).filter((v, i, a) => v && a.indexOf(v) === i).join(" / ") || "no informada";

    return [
      h("div", { class: "compare-header" }, [
        h("p", { class: "compare-eyebrow" }, "Comparador de carreras"),
        h("h2", null, "Comparando " + careers.length + " carreras"),
        h("p", { class: "compare-scroll-hint" }, "Deslizá hacia los costados para ver todas las columnas →")
      ]),
      buildCompareRadarNode(careers, savedScores),
      testHint,
      highlights.length ? h("div", { class: "compare-highlights" }, highlights) : null,
      h("label", { class: "compare-diff-toggle" }, [h("input", { type: "checkbox", id: "compareOnlyDiff" }), " Mostrar solo las filas que difieren"]),
      h("div", { class: "compare-table-wrap" }, [
        h("table", { class: "compare-table", id: "compareTable" }, [
          h("thead", null, [h("tr", null, [h("th", { class: "compare-row-label" })].concat(theadCols))]),
          h("tbody", null, rows.concat([footerRow]))
        ])
      ]),
      h("p", { class: "compare-note" }, "Los sueldos son valores de referencia aproximados (ARS brutos por mes) y cambian seguido; fecha de referencia: " + fechasRef + ". Los datos de ingreso y costo provienen de la ficha de cada institución: confirmalos siempre en su sitio oficial. Esta comparación no indica cuál carrera es mejor: depende de tus prioridades."),
      h("div", { class: "compare-actions-bottom" }, [
        h("button", { type: "button", class: "compare-clear-all-btn", id: "compareClearAllBtn" }, "Vaciar comparación")
      ])
    ].filter(Boolean);
  }

  function renderCompareContent() {
    const careers = compareList.map(id => CAREERS.find(c => c.id === id)).filter(Boolean);
    clear(compareContent);

    if (careers.length < 2) {
      compareContent.appendChild(h("div", { class: "compare-empty" }, [
        h("img", { src: "img/empty-plan.svg", alt: "", class: "empty-illustration", width: 130, height: 100, loading: "lazy" }),
        h("h2", null, "Elegí al menos 2 carreras para comparar"),
        h("p", null, ["Volvé al listado y tocá el botón ", h("strong", null, '"Comparar"'), " en las carreras que te interesan (hasta " + MAX_COMPARE + " a la vez)."]),
        h("button", { type: "button", class: "compare-empty-back-btn", id: "compareEmptyBack" }, "Ver carreras")
      ]));
      document.getElementById("compareEmptyBack").addEventListener("click", closeCompare);
      return;
    }

    buildCompareNodes(careers).forEach(n => compareContent.appendChild(n));

    // Marca qué filas son iguales entre todas las carreras y cuáles difieren.
    const cmpTable = document.getElementById("compareTable");
    if (cmpTable) {
      cmpTable.querySelectorAll("tbody tr:not(.compare-footer-row)").forEach((tr) => {
        const cells = Array.from(tr.children).slice(1).map(td => td.textContent.replace(/\s+/g, " ").trim());
        if (cells.length > 1 && cells.every(t => t === cells[0])) tr.classList.add("compare-same");
        else if (cells.length > 1) {
          tr.classList.add("compare-diff");
          const lab = tr.querySelector(".compare-row-label");
          if (lab && !lab.querySelector(".compare-diff-badge")) {
            lab.appendChild(document.createTextNode(" "));
            lab.appendChild(h("span", { class: "compare-diff-badge" }, "difiere"));
          }
        }
      });
      const onlyDiff = document.getElementById("compareOnlyDiff");
      if (onlyDiff) onlyDiff.addEventListener("change", () => cmpTable.classList.toggle("hide-same", onlyDiff.checked));
    }

    compareContent.querySelectorAll(".compare-remove-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleCompare(btn.dataset.id);
        renderCompareContent();
      });
    });
    compareContent.querySelectorAll(".compare-view-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        closeCompare();
        setTimeout(() => openDetail(id), 300);
      });
    });
    const clearAllBtn = document.getElementById("compareClearAllBtn");
    if (clearAllBtn) {
      clearAllBtn.addEventListener("click", () => {
        compareList = [];
        saveCompareList();
        syncCompareButtons();
        renderCompareBar();
        renderCompareContent();
      });
    }
    const testHintBtn = document.getElementById("compareTestHintBtn");
    if (testHintBtn) {
      testHintBtn.addEventListener("click", () => {
        closeCompare();
        setTimeout(() => {
          const section = document.getElementById("test-vocacional");
          if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 300);
      });
    }
  }

  function openCompare() {
    renderCompareContent();
    compareOverlay.classList.add("open");
    compareOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    compareOverlay.scrollTop = 0;
  }

  function closeCompare() {
    compareOverlay.classList.remove("open");
    compareOverlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  // Permite que otro archivo (vocational-test.js) precargue el comparador
  // con un set de carreras (p. ej. las recomendadas por el test) y lo abra
  // directamente, sin que el estudiante tenga que volver a buscarlas.
  function compareCareersFromOutside(ids) {
    const validIds = (ids || []).filter(id => CAREERS.some(c => c.id === id)).slice(0, MAX_COMPARE);
    if (validIds.length < 2) {
      showToast("Necesitás al menos 2 carreras válidas para comparar.");
      return;
    }
    compareList = validIds;
    saveCompareList();
    syncCompareButtons();
    renderCompareBar();
    const carrerasSection = document.getElementById("carreras");
    if (carrerasSection) carrerasSection.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => openCompare(), 350);
  }
  window.compareCareersFromOutside = compareCareersFromOutside;

  closeCompareBtn.addEventListener("click", closeCompare);
  compareOverlay.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCompare(); });

  renderCompareBar();

  /* ---------------------- Tema claro/oscuro ---------------------- */
  const themeToggle = document.getElementById("themeToggle");
  const iconMoon = document.getElementById("iconMoon");
  const iconSun = document.getElementById("iconSun");
  const root = document.documentElement;

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    iconMoon.style.display = theme === "dark" ? "none" : "block";
    iconSun.style.display = theme === "dark" ? "block" : "none";
    try { localStorage.setItem("ov-theme", theme); } catch (e) { /* modo privado: se ignora */ }
  }

  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem("ov-theme"); } catch (e) {}
    if (saved) { applyTheme(saved); return; }
    const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    applyTheme(prefersLight ? "light" : "dark");
  })();

  themeToggle.addEventListener("click", () => {
    const current = root.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  /* ---------------------- Modo lectura simple ---------------------- */
  const readingModeToggle = document.getElementById("readingModeToggle");
  const READING_MODE_KEY = "ov-reading-mode";

  function applyReadingMode(on) {
    root.classList.toggle("reading-mode", on);
    readingModeToggle.classList.toggle("active", on);
    readingModeToggle.setAttribute("aria-pressed", on ? "true" : "false");
  }

  let readingModeOn = false;
  try { readingModeOn = localStorage.getItem(READING_MODE_KEY) === "on"; } catch (e) { /* modo privado */ }
  applyReadingMode(readingModeOn);

  readingModeToggle.addEventListener("click", () => {
    readingModeOn = !readingModeOn;
    applyReadingMode(readingModeOn);
    try { localStorage.setItem(READING_MODE_KEY, readingModeOn ? "on" : "off"); } catch (e) { /* modo privado */ }
    showToast(readingModeOn ? "Modo lectura simple activado ✓" : "Modo lectura simple desactivado");
  });

  /* ---------------------- Búsqueda por voz ---------------------- */
  const voiceSearchBtn = document.getElementById("voiceSearchBtn");
  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (SpeechRecognitionCtor) {
    voiceSearchBtn.hidden = false;
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "es-AR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    let listening = false;

    recognition.addEventListener("result", (e) => {
      const transcript = e.results[0][0].transcript;
      searchInput.value = transcript;
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      searchInput.focus();
    });
    recognition.addEventListener("end", () => {
      listening = false;
      voiceSearchBtn.classList.remove("listening");
    });
    recognition.addEventListener("error", () => {
      listening = false;
      voiceSearchBtn.classList.remove("listening");
      showToast("No se pudo escuchar. Revisá el permiso del micrófono en tu navegador.");
    });

    voiceSearchBtn.addEventListener("click", () => {
      if (listening) { recognition.stop(); return; }
      try {
        recognition.start();
        listening = true;
        voiceSearchBtn.classList.add("listening");
      } catch (e) { /* ya estaba escuchando */ }
    });
  }

  /* ---------------------- Compartir ---------------------- */
  const shareBtn = document.getElementById("shareBtn");
  const toast = document.getElementById("toast");

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2600);
  }

  shareBtn.addEventListener("click", async () => {
    const shareData = {
      title: document.title,
      text: "Guía de orientación vocacional: carreras, salidas laborales y sueldos en Argentina.",
      url: location.href
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch (e) { /* usuario canceló */ }
    } else {
      try {
        await navigator.clipboard.writeText(location.href);
        showToast("Enlace copiado al portapapeles ✓");
      } catch (e) {
        showToast("No se pudo copiar el enlace");
      }
    }
  });

  /* ---------------------- Sorprendeme ---------------------- */
  const surpriseBtn = document.getElementById("surpriseBtn");
  let lastSurpriseId = null;

  surpriseBtn.addEventListener("click", () => {
    const pool = CAREERS.length > 1 ? CAREERS.filter(c => c.id !== lastSurpriseId) : CAREERS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    lastSurpriseId = pick.id;
    openDetail(pick.id);
  });

  /* ---------------------- Volver arriba ---------------------- */
  const backToTop = document.getElementById("backToTop");
  window.addEventListener("scroll", () => {
    backToTop.classList.toggle("visible", window.scrollY > 480);
  });
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* ---------------------- Primer render ---------------------- */
  renderGrid();

  /* ---------------------- Exponer para vocational-test.js ---------------------- */
  window.openDetail = openDetail;
  // API para assistant.js / plan.js (no se accede al estado interno directamente)
  window.OV = {
    isFavorite, toggleFavorite, getFavorites: () => favoritesList.slice(),
    isInCompare, toggleCompare, getCompare: () => compareList.slice(),
    openCompare: () => { renderCompareContent(); openCompare(); },
    openDetail
  };
  window.exportTestResultPdf = exportTestResultPdf;
  window.showToast = showToast;
  window.aplicarGlosario = aplicarGlosario;

  // Aplica un filtro de categoría (mismo comportamiento que tocar un chip) y
  // lleva al usuario a la grilla de carreras. Lo usa el resultado del test
  // vocacional para el link "Ver todas las carreras de esta área".
  window.filterByCategory = function (cat) {
    const chip = Array.from(chipsWrap.querySelectorAll(".chip")).find(b => b.textContent === cat);
    if (chip) chip.click();
    const carrerasSection = document.getElementById("carreras");
    if (carrerasSection) carrerasSection.scrollIntoView({ behavior: "smooth", block: "start" });
  };

})();
