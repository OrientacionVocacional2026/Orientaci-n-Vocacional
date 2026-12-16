#!/usr/bin/env node
/* =====================================================================
   tools/generate-career-pages.js
   ---------------------------------------------------------------------
   Genera una página estática SEO por cada carrera en carreras/<id>/index.html
   y actualiza sitemap.xml con la portada + las 283 URLs individuales,
   SIN modificar la URL principal de GitHub Pages (los QR y enlaces
   existentes siguen funcionando intactos).

   Uso:
     node tools/generate-career-pages.js          -> genera páginas y sitemap
     node tools/generate-career-pages.js --check  -> verifica sin escribir
   ===================================================================== */
const fs = require("fs");
const path = require("path");
const { ROOT, loadData } = require("./lib-load");
const Core = require("../ov-core.js");

const CHECK = process.argv.includes("--check");
const { CAREERS, INSTITUCIONES } = loadData();

const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const canonicalMatch = indexHtml.match(/<link rel="canonical" href="([^"]+)">/);
const BASE_URL = (canonicalMatch ? canonicalMatch[1] : "https://orientacionvocacional2026.github.io/Orientaci-n-Vocacional/").replace(/\/?$/, "/");

function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function modalityLabel(c) {
  const m = Core.modalidadInfo(c);
  if (!m.confiable || !m.valores.length) return "A confirmar con la institución";
  const map = { presencial: "Presencial", virtual: "Virtual / a distancia", hibrida: "Híbrida" };
  return m.valores.map(v => map[v] || v).join(" y ");
}

function buildCareerPage(c) {
  const instObjs = Core.institucionIds(c).map(id => INSTITUCIONES[id]).filter(Boolean);
  const instNames = instObjs.map(i => i.nombre);
  const ubs = Core.ubicacionesDe(c, INSTITUCIONES).map(u => u.ciudad + ", " + u.provincia);
  const uniqUbs = [...new Set(ubs)];
  const url = BASE_URL + "carreras/" + c.id + "/";
  const desc = (c.descripcionBreve || ("Información sobre " + c.nombre + ": duración, salidas laborales e instituciones.")).slice(0, 158);
  const duracionTxt = c.duracionAnios ? (c.duracionAnios + " años") : "A confirmar";
  const modTxt = modalityLabel(c);

  const ld = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.nombre,
    description: c.descripcionBreve || desc,
    url,
    inLanguage: "es-AR",
    provider: instNames.map(name => ({ "@type": "EducationalOrganization", name }))
  };

  const salidas = (c.salidasLaborales || []).slice(0, 6);
  const materias = (c.materiasPrincipales || []).slice(0, 8);

  return `<!DOCTYPE html>
<html lang="es" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(c.nombre)} — Dónde estudiar, duración y salidas | Orientación Vocacional</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta name="robots" content="index, follow">
<meta property="og:title" content="${esc(c.nombre)} — Dónde estudiar en Chaco y NEA">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(BASE_URL + "icons/icon-512.png")}">
<meta property="og:locale" content="es_AR">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(c.nombre)} — Dónde estudiar en Chaco y NEA">
<meta name="twitter:description" content="${esc(desc)}">
<link rel="stylesheet" href="../../style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<main class="container" style="padding:48px 24px 72px;max-width:820px;">
  <p class="section-eyebrow"><a href="../../index.html" style="text-decoration:none;">← Volver a Orientación Vocacional</a></p>
  <h1 style="font-size:clamp(1.8rem,4vw,2.6rem);margin:8px 0 14px;">${esc(c.nombre)}</h1>
  <p style="color:var(--text-muted);font-size:1.05rem;margin:0 0 24px;">${esc(c.descripcionBreve || "")}</p>

  <div class="detail-stats" style="margin-bottom:26px;">
    <div class="stat-box"><div class="stat-label">Área</div><div class="stat-value">${esc(c.categoria || "—")}</div></div>
    <div class="stat-box"><div class="stat-label">Duración</div><div class="stat-value">${esc(duracionTxt)}</div></div>
    <div class="stat-box"><div class="stat-label">Modalidad</div><div class="stat-value">${esc(modTxt)}</div></div>
  </div>

  <p style="margin:0 0 28px;">
    <a class="hero-cta-btn" href="../../index.html#${esc(c.id)}">Abrir ficha completa interactiva (sueldos, plan y comparador) →</a>
  </p>

  ${instNames.length ? `<section class="detail-section"><h2>Dónde se estudia</h2><ul class="plain-list">${instNames.map(n => `<li>${esc(n)}</li>`).join("")}</ul>${uniqUbs.length ? `<p style="color:var(--text-muted);font-size:.92rem;">Ubicaciones: ${esc(uniqUbs.join(" · "))}</p>` : ""}</section>` : ""}
  ${c.queHace ? `<section class="detail-section"><h2>¿Qué hace este profesional?</h2><p>${esc(c.queHace)}</p></section>` : ""}
  ${salidas.length ? `<section class="detail-section"><h2>Salidas laborales</h2><ul class="plain-list">${salidas.map(s => `<li>${esc(s)}</li>`).join("")}</ul></section>` : ""}
  ${materias.length ? `<section class="detail-section"><h2>Materias principales</h2><ul class="tag-list">${materias.map(m => `<li>${esc(m)}</li>`).join("")}</ul></section>` : ""}

  <p style="margin-top:36px;color:var(--text-faint);font-size:.85rem;">Guía independiente y gratuita de Orientación Vocacional (Chaco y región). <a href="../../index.html#${esc(c.id)}">Ver ficha completa en la aplicación</a>.</p>
</main>
</body>
</html>
`;
}

function buildSitemap() {
  const today = "2026-12-15";
  const urls = [
    `  <url>\n    <loc>${BASE_URL}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>${BASE_URL}test-vocacional/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n  </url>`
  ].concat(
    CAREERS.slice()
      .sort((a, b) => a.id.localeCompare(b.id))
      .map(c => `  <url>\n    <loc>${BASE_URL}carreras/${c.id}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`)
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

const outRoot = path.join(ROOT, "carreras");
let changed = 0;

for (const c of CAREERS) {
  const dir = path.join(outRoot, c.id);
  const file = path.join(dir, "index.html");
  const next = buildCareerPage(c);
  const prev = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  if (prev !== next) {
    changed++;
    if (!CHECK) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, next, "utf8");
    }
  }
}

const sitemapPath = path.join(ROOT, "sitemap.xml");
const nextSitemap = buildSitemap();
const prevSitemap = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : null;
if (prevSitemap !== nextSitemap) {
  changed++;
  if (!CHECK) fs.writeFileSync(sitemapPath, nextSitemap, "utf8");
}

if (CHECK) {
  if (changed > 0) {
    console.error(`generate-career-pages: ${changed} archivo(s) desactualizado(s). Ejecutá: npm run build`);
    process.exit(1);
  }
  console.log(`generate-career-pages: al día (${CAREERS.length} páginas + sitemap.xml).`);
} else {
  console.log(`generate-career-pages: ${changed} archivo(s) actualizado(s) (${CAREERS.length} páginas + sitemap.xml).`);
}
