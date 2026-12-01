#!/usr/bin/env node
/* =====================================================================
   tools/sync-seo.js
   ---------------------------------------------------------------------
   Mantiene sincronizados con careers-data.js los datos que index.html
   guarda de forma estática (porque los buscadores no ejecutan el JS):

     - JSON-LD "ItemList" de carreras (numberOfItems + una entrada por carrera)
     - Número de carreras en #totalCarreras y #totalCarrerasContacto
     - sitemap.xml (lastmod, con --touch)

   USO
     node tools/sync-seo.js           -> reescribe index.html
     node tools/sync-seo.js --check   -> no escribe; sale con código 1 si hay diferencias
   ===================================================================== */
const fs = require("fs");
const path = require("path");
const { ROOT, loadData } = require("./lib-load");

const BASE_URL = "https://orientacionvocacional2026.github.io/Orientaci-n-Vocacional/";
const check = process.argv.includes("--check");

const { CAREERS, INSTITUCIONES } = loadData();

function providerOf(career) {
  const ids = Array.isArray(career.institucion) ? career.institucion : [career.institucion];
  const list = ids.map(id => INSTITUCIONES[id] && INSTITUCIONES[id].nombre).filter(Boolean)
    .map(name => ({ "@type": "EducationalOrganization", name }));
  return list.length === 1 ? list[0] : list;
}

function buildItemList(existing) {
  const sorted = [...CAREERS].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  return Object.assign({}, existing, {
    numberOfItems: sorted.length,
    itemListElement: sorted.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Course",
        name: c.nombre,
        description: c.descripcionBreve,
        url: BASE_URL + "#" + c.id,
        provider: providerOf(c)
      }
    }))
  });
}

const htmlPath = path.join(ROOT, "index.html");
let html = fs.readFileSync(htmlPath, "utf8");
const original = html;

html = html.replace(/<script type="application\/ld\+json">(.*?)<\/script>/gs, (whole, json) => {
  let data;
  try { data = JSON.parse(json); } catch (e) { return whole; }
  if (data["@type"] !== "ItemList" || !Array.isArray(data.itemListElement) ||
      !String(data.itemListElement[0] && data.itemListElement[0].item && data.itemListElement[0].item["@type"]) === "Course") return whole;
  if (!(data.itemListElement[0] && data.itemListElement[0].item && data.itemListElement[0].item["@type"] === "Course")) return whole;
  // JSON.stringify no escapa "</script"; ninguna descripción lo contiene (lo verifica tests/).
  return '<script type="application/ld+json">' + JSON.stringify(buildItemList(data)) + "</script>";
});

html = html.replace(/(<strong id="totalCarreras">)\d+(<\/strong>)/, `$1${CAREERS.length}$2`);
html = html.replace(/(<span id="totalCarrerasContacto">)\d+(<\/span>)/, `$1${CAREERS.length}$2`);

if (html === original) {
  console.log(`sync-seo: sin cambios (${CAREERS.length} carreras).`);
  process.exit(0);
}
if (check) {
  console.error(`sync-seo: index.html está desactualizado respecto de careers-data.js (${CAREERS.length} carreras). Ejecutá: node tools/sync-seo.js`);
  process.exit(1);
}
fs.writeFileSync(htmlPath, html);
console.log(`sync-seo: index.html actualizado (${CAREERS.length} carreras).`);
