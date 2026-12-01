#!/usr/bin/env node
/* =====================================================================
   tools/sw-version.js
   Calcula un hash del contenido de TODOS los archivos que sw.js precachea
   y lo escribe como versión de la caché (CACHE_NAME = "ov-cache-<hash>").
   Así, cada vez que cambia un archivo, la versión cambia sola y los
   visitantes reciben la actualización: no hay que acordarse de subir el
   número a mano.

     node tools/sw-version.js          -> actualiza sw.js
     node tools/sw-version.js --check  -> falla (exit 1) si está desactualizado
   ===================================================================== */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const swPath = path.join(ROOT, "sw.js");
let sw = fs.readFileSync(swPath, "utf8");

const list = sw.match(/PRECACHE_URLS\s*=\s*\[([\s\S]*?)\]/);
if (!list) { console.error("sw-version: no se encontró PRECACHE_URLS en sw.js"); process.exit(2); }
const files = [...list[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).filter(f => f !== "./" && f !== "");
const h = crypto.createHash("sha256");
files.sort().forEach(f => {
  const p = path.join(ROOT, f.replace(/^\.\//, ""));
  if (!fs.existsSync(p)) { console.error("sw-version: no existe " + f); process.exit(2); }
  h.update(f + "\0"); h.update(fs.readFileSync(p));
});
const version = "ov-cache-" + h.digest("hex").slice(0, 10);
const actual = (sw.match(/CACHE_NAME\s*=\s*"([^"]+)"/) || [])[1];

if (actual === version) { console.log("sw-version: al día (" + version + ")"); process.exit(0); }
if (process.argv.includes("--check")) {
  console.error(`sw-version: CACHE_NAME es "${actual}" pero el contenido corresponde a "${version}". Ejecutá: node tools/sw-version.js`);
  process.exit(1);
}
sw = sw.replace(/CACHE_NAME\s*=\s*"[^"]+"/, `CACHE_NAME = "${version}"`);
fs.writeFileSync(swPath, sw);
console.log("sw-version: actualizado a " + version);
