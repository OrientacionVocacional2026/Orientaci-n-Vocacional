/* Carga los archivos de datos del navegador (careers-data.js) en Node sin
   dependencias: los evalúa en una función aislada y devuelve las constantes. */
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");

function loadBrowserFile(file, names) {
  const src = fs.readFileSync(path.join(ROOT, file), "utf8");
  const body = src + "\n; return {" + names.map(n => `${n}: typeof ${n} !== "undefined" ? ${n} : undefined`).join(",") + "};";
  return new Function("window", body)({});
}

function loadData() {
  return loadBrowserFile("careers-data.js", ["CAREERS", "INSTITUCIONES", "BECAS_GENERALES"]);
}

module.exports = { ROOT, loadBrowserFile, loadData };
