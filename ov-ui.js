/* =====================================================================
   ov-ui.js — Utilidades mínimas de DOM para script.js, assistant.js,
   plan.js y suggest.js. Todo el texto se inserta con textContent (nunca
   con innerHTML), así que ningún dato del catálogo ni del usuario puede
   inyectar HTML.
   ===================================================================== */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function appendChildren(el, children) {
    (function add(list) {
      (Array.isArray(list) ? list : [list]).forEach(c => {
        if (c == null || c === false) return;
        if (Array.isArray(c)) { add(c); return; }
        el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
      });
    })(children);
  }

  /* h("div", { class: "x", onclick: fn }, ["texto", otroNodo]) */
  function h(tag, attrs, children) {
    const el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(k => {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, String(v));
    });
    appendChildren(el, children);
    return el;
  }

  /* svg("svg", { width: 18, height: 18, viewBox: "0 0 24 24" }, [...]) */
  function svg(tag, attrs, children) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(k => {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === "text") el.textContent = String(v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, String(v));
    });
    appendChildren(el, children);
    return el;
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  function toast(msg) {
    if (typeof window.showToast === "function") window.showToast(msg);
  }

  function safeUrl(u) { return typeof u === "string" && /^https?:\/\//i.test(u) ? u : null; }

  /* localStorage con manejo de errores (modo privado, cuota llena, JSON roto). */
  const store = {
    get(key) { try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } },
    remove(key) { try { localStorage.removeItem(key); return true; } catch (e) { return false; } }
  };

  window.OVUI = { h, svg, clear, toast, safeUrl, store };
})();
