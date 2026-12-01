/* Pruebas unitarias sin dependencias: `node --test tests/` (Node 18+). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ROOT, loadData, loadBrowserFile } = require("../tools/lib-load");
const Core = require("../ov-core.js");

const { CAREERS, INSTITUCIONES, BECAS_GENERALES } = loadData();
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const exists = f => fs.existsSync(path.join(ROOT, f));

/* ---------------- Datos ---------------- */
test("no hay ids de carreras duplicados", () => {
  const ids = CAREERS.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
});
test("campos esenciales presentes en todas las carreras", () => {
  const faltan = [];
  CAREERS.forEach(c => ["id", "nombre", "categoria", "institucion", "descripcionBreve", "salidasLaborales", "salario"]
    .forEach(k => { const v = c[k]; if (v == null || v === "" || (Array.isArray(v) && !v.length)) faltan.push(c.id + "." + k); }));
  assert.deepEqual(faltan, []);
});
test("toda carrera referencia instituciones que existen", () => {
  const rotas = [];
  CAREERS.forEach(c => Core.institucionIds(c).forEach(i => { if (!INSTITUCIONES[i]) rotas.push(c.id + " -> " + i); }));
  assert.deepEqual(rotas, []);
});
test("los ids de carrera son seguros para usar en URL/hash", () => {
  assert.ok(CAREERS.every(c => /^[a-z0-9-]+$/.test(c.id)));
});
test("las URLs de instituciones y becas son http(s)", () => {
  Object.values(INSTITUCIONES).forEach(i => { if (i.web) assert.ok(Core.esUrlHttp(i.web), i.nombre); });
  BECAS_GENERALES.forEach(b => { if (b.fuente && /^\w+:/.test(b.fuente)) assert.ok(/^https?:/.test(b.fuente), b.nombre); });
});

/* ---------------- Cantidad de carreras / SEO ---------------- */
test("JSON-LD tiene una entrada por carrera y numberOfItems correcto", () => {
  const list = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
    .map(m => JSON.parse(m[1])).find(d => d["@type"] === "ItemList" && d.numberOfItems);
  assert.equal(list.numberOfItems, CAREERS.length);
  assert.equal(list.itemListElement.length, CAREERS.length);
  const ids = new Set(list.itemListElement.map(e => e.item.url.split("#")[1]));
  CAREERS.forEach(c => assert.ok(ids.has(c.id), "falta en JSON-LD: " + c.id));
});
test("el número escrito en el HTML coincide con el catálogo", () => {
  assert.equal(html.match(/<strong id="totalCarreras">(\d+)</)[1], String(CAREERS.length));
  assert.equal(html.match(/<span id="totalCarrerasContacto">(\d+)</)[1], String(CAREERS.length));
});
test("las meta descripciones no contienen una cantidad distinta de carreras", () => {
  const metas = [...html.matchAll(/<meta[^>]+(?:description|og:description|twitter:description)[^>]*>/g)].map(m => m[0]);
  metas.forEach(m => { const n = m.match(/\b(\d{3})\s+carreras/); if (n) assert.equal(n[1], String(CAREERS.length), m); });
});
test("el HTML declara idioma español, viewport, canonical y Open Graph", () => {
  assert.match(html, /<html[^>]+lang="es/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /rel="canonical"/);
  assert.match(html, /property="og:title"/);
});

/* ---------------- Búsqueda / normalización ---------------- */
test("normalize ignora tildes, mayúsculas y espacios", () => {
  assert.equal(Core.normalize("  INGENIERÍA   en   Sistemas "), "ingenieria en sistemas");
  assert.equal(Core.normalize("Kinesiología"), Core.normalize("kinesiologia"));
  assert.equal(Core.normalize(null), "");
});
test("búsqueda parcial normalizada encuentra carreras", () => {
  const q = Core.normalize("kinesio");
  assert.ok(CAREERS.some(c => Core.normalize(c.nombre).includes(q)));
});

/* ---------------- Modalidad / gestión ---------------- */
test("modalidad: dato explícito > texto de la ficha > Siglo 21 > no confiable", () => {
  assert.deepEqual(Core.modalidadInfo({ institucion: ["ucp"], modalidadTipo: ["virtual"] }), { valores: ["virtual"], confiable: true });
  assert.equal(Core.modalidadInfo({ institucion: ["ucp"], modalidadInstituciones: "Presencial en UCP" }).confiable, true);
  assert.deepEqual(Core.modalidadInfo({ institucion: ["siglo21"] }).valores, ["virtual"]);
  assert.equal(Core.modalidadInfo({ institucion: ["ucp"] }).confiable, false);
});
test("gestión pública/privada se deduce del tipo de institución", () => {
  assert.equal(Core.gestionDe({ tipo: "Universidad privada" }), "privada");
  assert.equal(Core.gestionDe({ tipo: "Universidad pública nacional" }), "publica");
  assert.equal(Core.gestionDe({ tipo: "" }), null);
});

/* ---------------- Recomendador ---------------- */
const rec = (a, o) => Core.recomendar(a, CAREERS, INSTITUCIONES, o);

test("sin respuestas útiles no recomienda nada", () => {
  assert.equal(rec({}).estado, "faltan-respuestas");
  assert.equal(rec({ provincia: "Chaco" }).resultados.length, 0);
});
test("devuelve como máximo 5 y todos existen en el catálogo", () => {
  const r = rec({ intereses: ["tecnologia", "negocios"], actividades: ["analizar"] });
  assert.ok(r.resultados.length >= 1 && r.resultados.length <= 5);
  r.resultados.forEach(x => assert.ok(CAREERS.some(c => c.id === x.id)));
});
test("no recomienda carreras que exigen título previo", () => {
  const r = rec({ intereses: ["educacion", "negocios", "salud"] });
  r.resultados.forEach(x => assert.ok(!Core.requiereTituloPrevio(CAREERS.find(c => c.id === x.id)), x.nombre));
});
test("cada recomendación trae motivos y puntaje entre 0 y 100", () => {
  rec({ intereses: ["salud"], actividades: ["ayudar"] }).resultados.forEach(x => {
    assert.ok(x.score >= 0 && x.score <= 100);
    assert.ok(x.coincidencias.length + x.razones.length > 0);
  });
});
test("el resultado es determinista y ordenado por puntaje", () => {
  const a = { intereses: ["arte"], duracion: "media" };
  const r1 = rec(a), r2 = rec(a);
  assert.deepEqual(r1.resultados.map(x => x.id), r2.resultados.map(x => x.id));
  for (let i = 1; i < r1.resultados.length; i++) assert.ok(r1.resultados[i - 1].score >= r1.resultados[i].score);
});
test("tema de interés influye: salud no devuelve lo mismo que tecnología", () => {
  const s = rec({ intereses: ["salud"] }).resultados.map(x => x.id);
  const t = rec({ intereses: ["tecnologia"] }).resultados.map(x => x.id);
  assert.notDeepEqual(s, t);
  assert.ok(rec({ intereses: ["salud"] }).resultados.some(x => CAREERS.find(c => c.id === x.id).categoria === "Salud"));
});
test("'no puedo mudarme' excluye carreras sin sede en la provincia (salvo virtuales confirmadas)", () => {
  const r = rec({ intereses: ["salud"], provincia: "Formosa", moverse: "no" });
  r.resultados.forEach(x => {
    const c = CAREERS.find(k => k.id === x.id);
    const enProv = Core.ubicacionesDe(c, INSTITUCIONES).some(u => u.provincia === "Formosa");
    const virtual = Core.modalidadInfo(c).confiable && Core.modalidadInfo(c).valores.includes("virtual");
    assert.ok(enProv || virtual, x.nombre);
  });
  assert.ok(r.excluidas > 0);
});
test("preferencias que no se cumplen se informan y bajan la confianza", () => {
  const r = rec({ intereses: ["arte"], titulo: ["Ingeniería"], duracion: "corta", gestion: "publica" });
  assert.ok(r.resultados.some(x => x.noCoincide.length >= 2 && x.confianza !== "alta"));
});
test("la modalidad no confirmada no se usa para premiar ni descartar", () => {
  const c = CAREERS.find(k => !Core.modalidadInfo(k).confiable && !Core.requiereTituloPrevio(k));
  assert.ok(c, "debe existir al menos una carrera con modalidad no confirmada");
  const r = Core.recomendar({ intereses: ["sociedad", "salud", "negocios", "tecnologia"], modalidad: "virtual" }, [c], INSTITUCIONES);
  r.resultados.forEach(x => assert.ok(x.aInvestigar.some(t => /modalidad/i.test(t))));
});
test("el test RIASEC guardado se integra en el puntaje", () => {
  // perfil sintético: vocational-test.js necesita DOM, su cobertura se prueba más abajo
  const per = { Salud: { S: 3, I: 2 }, Tecnología: { I: 3, R: 2 } };
  const base = { intereses: ["salud", "tecnologia"] };
  const con = Core.recomendar(base, CAREERS, INSTITUCIONES, { riasec: { scores: { S: 9, I: 0, R: 0 }, perfiles: per } });
  const sin = Core.recomendar(base, CAREERS, INSTITUCIONES);
  assert.ok(con.resultados.length > 0 && sin.resultados.length > 0);
  const top = con.resultados[0];
  assert.equal(CAREERS.find(c => c.id === top.id).categoria, "Salud");
  assert.ok(top.coincidencias.some(t => /test vocacional/.test(t)));
  assert.ok(!sin.resultados.some(x => x.coincidencias.some(t => /test vocacional/.test(t))), "sin test no debe mencionarse");
});

/* ---------------- RIASEC: cobertura de categorías ---------------- */
test("todas las categorías del catálogo tienen perfil RIASEC definido", () => {
  const src = fs.readFileSync(path.join(ROOT, "vocational-test.js"), "utf8");
  const bloque = src.match(/const CATEGORY_RIASEC = \{([\s\S]*?)\n  \};/);
  assert.ok(bloque, "no se encontró CATEGORY_RIASEC");
  [...new Set(CAREERS.map(c => c.categoria))].filter(c => c !== "Posgrado").forEach(cat =>
    assert.ok(bloque[1].includes(cat), "sin perfil RIASEC: " + cat));
});

/* ---------------- Plan ---------------- */
const ctx = { careerIds: new Set(CAREERS.map(c => c.id)), instIds: new Set(Object.keys(INSTITUCIONES)), nBecas: BECAS_GENERALES.length };
test("normalizarPlan descarta basura y tipos incorrectos", () => {
  const p = Core.normalizarPlan({ carreras: ["farmacia", "no-existe", 5, "farmacia"], instituciones: ["ucp", "x"], becas: ["0", "99", "a"],
    tareas: [{ id: "a", texto: "ok" }, { texto: "" }, "x"], hechas: { a: true, b: "si" }, notas: 123 }, ctx);
  assert.deepEqual(p.carreras, ["farmacia"]);
  assert.deepEqual(p.instituciones, ["ucp"]);
  assert.deepEqual(p.becas, ["0"]);
  assert.equal(p.tareas.length, 1);
  assert.deepEqual(p.hechas, { a: true });
  assert.equal(p.notas, "");
  assert.equal(Core.normalizarPlan("roto", ctx).carreras.length, 0);
});
test("agregarTarea valida vacío, duplicado y largo", () => {
  const p = Core.defaultPlan();
  assert.equal(Core.agregarTarea(p, "   ").ok, false);
  assert.equal(Core.agregarTarea(p, "Pedir turno").ok, true);
  assert.equal(Core.agregarTarea(p, "pedir  TURNO").ok, false);
  assert.equal(Core.agregarTarea(p, "x".repeat(201)).ok, false);
});
test("armarPlan usa datos reales y no inventa fechas", () => {
  const p = Core.defaultPlan(); p.carreras = ["farmacia"]; p.becas = ["0"];
  const a = Core.armarPlan(p, CAREERS, INSTITUCIONES, BECAS_GENERALES);
  assert.equal(a.carreras[0].nombre, CAREERS.find(c => c.id === "farmacia").nombre);
  assert.ok(a.instituciones.length >= 1 && a.instituciones.every(i => INSTITUCIONES[i.id]));
  assert.equal(a.becas[0].nombre, BECAS_GENERALES[0].nombre);
  assert.match(a.avisoFechas, /sitio oficial/);
  assert.ok(!/\b(20\d\d)\b/.test(JSON.stringify([a.tareasBase, a.documentacion])), "las tareas base no deben contener fechas");
  assert.match(Core.planATexto(p, a), /MI PLAN PARA EMPEZAR A ESTUDIAR/);
});

/* ---------------- Sugerencias ---------------- */
test("validarSugerencia exige campos y valida el enlace", () => {
  assert.equal(Core.validarSugerencia({}).ok, false);
  const ok = { sobre: "Farmacia", dato: "Dato mal cargado", correccion: "Son 5 años" };
  assert.equal(Core.validarSugerencia(ok).ok, true);
  assert.ok(Core.validarSugerencia(Object.assign({}, ok, { fuente: "javascript:alert(1)" })).errores.fuente);
  assert.ok(Core.validarSugerencia(Object.assign({}, ok, { fuente: "ftp://x.org" })).errores.fuente);
  assert.equal(Core.validarSugerencia(Object.assign({}, ok, { fuente: "https://uncaus.edu.ar" })).ok, true);
  assert.ok(Core.validarSugerencia(Object.assign({}, ok, { dato: "x".repeat(601) })).errores.dato);
});
test("armarMailto codifica el contenido", () => {
  const u = Core.armarMailto("a@b.com", "Hola & chau", "línea 1\nlínea 2");
  assert.match(u, /^mailto:a@b\.com\?subject=Hola%20%26%20chau&body=l%C3%ADnea%201%0Al%C3%ADnea%202$/);
});
test("existe una dirección de contacto real en la página (no inventada por el formulario)", () => {
  assert.match(html, /href="mailto:[^"?]+@[^"?]+\.[a-z]+/);
});

/* ---------------- PWA ---------------- */
test("manifest: íconos y start_url existen", () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
  m.icons.forEach(i => assert.ok(exists(i.src), i.src));
  assert.ok(exists(m.start_url.replace(/^\.\//, "")));
  assert.equal(m.scope, "./");
});
test("service worker: todo lo precacheado existe y cubre lo que carga index.html", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const arr = sw.match(/PRECACHE[A-Z_]*\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(arr, "no se encontró la lista de precaché");
  const files = [...arr[1].matchAll(/"([^"]+)"/g)].map(m => m[1].replace(/^\.\//, "")).filter(f => f && f !== "./");
  files.forEach(f => assert.ok(exists(f), "no existe: " + f));
  const usados = [...html.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css|json|png))"/g)].map(m => m[1]).filter(f => !/^https?:/.test(f));
  usados.forEach(f => assert.ok(files.includes(f), "index.html usa " + f + " pero el service worker no lo precachea"));
});
test("la versión de la caché del service worker corresponde al contenido (tools/sw-version.js)", () => {
  const { execFileSync } = require("child_process");
  execFileSync("node", [path.join(ROOT, "tools/sw-version.js"), "--check"], { stdio: "pipe" });
});
test("no quedan referencias a recursos locales inexistentes en index.html", () => {
  [...html.matchAll(/(?:src|href)="([^"#:?]+)"/g)].map(m => m[1]).filter(f => !/^(https?:|mailto:)/.test(f) && /\.[a-z0-9]+$/i.test(f))
    .forEach(f => assert.ok(exists(f), "falta " + f));
});
test("los enlaces internos (#ancla) apuntan a secciones que existen", () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]).forEach(a => assert.ok(ids.has(a), "ancla rota #" + a));
});

/* ---------------- Seguridad ---------------- */
test("los módulos nuevos no usan innerHTML/outerHTML/document.write/eval", () => {
  ["ov-core.js", "ov-ui.js", "assistant.js", "plan.js", "suggest.js", "script.js"].forEach(f => {
    const src = fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/.test(src), f);
  });
});
test("los enlaces target=_blank de los módulos nuevos llevan rel=noopener", () => {
  ["plan.js", "suggest.js", "assistant.js"].forEach(f => {
    const src = fs.readFileSync(path.join(ROOT, f), "utf8");
    (src.match(/target:\s*"_blank"[^}]*/g) || []).forEach(t => assert.match(t, /noopener/, f));
  });
});

/* ---------------- Seguridad adicional (v1.13.2) ---------------- */
test("index.html declara una Content-Security-Policy sin 'unsafe-inline' para scripts", () => {
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, "falta la meta CSP");
  const script = (m[1].match(/script-src ([^;]+)/) || [])[1] || "";
  assert.ok(!/unsafe-inline|unsafe-eval/.test(script), "script-src no debe permitir inline/eval: " + script);
  assert.match(m[1], /object-src 'none'/);
  assert.match(m[1], /base-uri 'self'/);
});
test("index.html no tiene scripts en línea (salvo JSON-LD) ni manejadores onclick=", () => {
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>/g)];
  assert.equal(inline.length, 0, "scripts en línea: " + inline.length);
  assert.equal((html.match(/\son[a-z]+\s*=\s*["']/gi) || []).length, 0);
});
test("los datos del catálogo no contienen '<' (el texto se inserta en plantillas HTML)", () => {
  const malos = [];
  const walk = (o, p) => {
    if (typeof o === "string") { if (/</.test(o)) malos.push(p); }
    else if (Array.isArray(o)) o.forEach((x, i) => walk(x, p + "[" + i + "]"));
    else if (o && typeof o === "object") Object.keys(o).forEach(k => walk(o[k], p + "." + k));
  };
  walk(CAREERS, "CAREERS"); walk(INSTITUCIONES, "INSTITUCIONES"); walk(BECAS_GENERALES, "BECAS");
  assert.deepEqual(malos, []);
});

/* ---------------- Becas ---------------- */
test("cada beca tiene organismo, enlace oficial https, fecha de verificación y fecha límite explícita (null si no está confirmada)", () => {
  BECAS_GENERALES.forEach(b => {
    assert.ok(b.organismo && b.organismo.length > 3, b.nombre + ": organismo");
    assert.ok(/^https:\/\//.test(b.url), b.nombre + ": url");
    assert.match(b.verificado, /^[a-záéíóú]+ de 20\d\d$/i, b.nombre + ": verificado");
    assert.ok("fechaLimite" in b, b.nombre + ": fechaLimite debe estar declarada");
    assert.ok(b.fechaLimite === null || typeof b.fechaLimite === "string");
  });
});

/* ---------------- Instituciones ---------------- */
test("toda institución tiene tipo, dirección y al menos una ubicación (ciudad y provincia)", () => {
  Object.entries(INSTITUCIONES).forEach(([id, i]) => {
    assert.ok(i.tipo && i.direccion, id);
    assert.ok(i.ubicaciones && i.ubicaciones.length && i.ubicaciones[0].ciudad && i.ubicaciones[0].provincia, id);
  });
});
test("la service worker precachea el registro del SW", () => {
  assert.ok(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes('"./sw-register.js"'));
});

/* ---------------- UNaF (octubre de 2026) y enlace de becas en el plan ---------------- */
test("carreras que no se dictan en la UNaF ya no figuran en el catálogo", () => {
  ["licenciatura-en-radiologia-e-imagenes-unaf", "licenciatura-en-administracion-publica-unaf"].forEach(id =>
    assert.ok(!CAREERS.some(c => c.id === id), id));
});
test("la Facultad de Administración, Economía y Negocios de la UNaF solo figura con carreras confirmadas", () => {
  const nombres = CAREERS.filter(c => Core.institucionIds(c).includes("unaf-econ")).map(c => c.nombre);
  // Confirmadas por notas oficiales de la UNaF: Contador Público, Licenciatura en Comercio Exterior y la Tecnicatura en Análisis y Diseño de Software.
  assert.deepEqual(nombres.sort(), ["Contador Público", "Licenciatura en Comercio Exterior", "Tecnicatura Universitaria en Análisis y Diseño de Software"].sort());
});
test("Prótesis Dental sigue en el catálogo sin la nota URGENTE", () => {
  const c = CAREERS.find(x => x.id === "tecnicatura-en-protesis-dental-unaf");
  assert.ok(c);
  assert.ok(!(c.faltaInvestigar || []).some(t => /URGENTE/.test(t)));
});
test("armarPlan incluye el enlace oficial y el organismo de cada beca elegida", () => {
  const p = Core.defaultPlan(); p.becas = BECAS_GENERALES.map((_, i) => String(i));
  const a = Core.armarPlan(p, CAREERS, INSTITUCIONES, BECAS_GENERALES);
  assert.equal(a.becas.length, BECAS_GENERALES.length);
  a.becas.forEach(b => { assert.ok(/^https:\/\//.test(b.url), b.nombre); assert.ok(b.organismo, b.nombre); });
});

/* ---------------- Becas verificadas (octubre de 2026) ---------------- */
test("Manuel Belgrano muestra el monto vigente de la Resolución 544/2026", () => {
  const b = BECAS_GENERALES.find(x => /Belgrano/.test(x.nombre));
  assert.match(b.monto, /187\.495/);
  assert.ok(!/81\.685 mensuales/.test(b.monto.split("(antes")[0]), "no debe presentar el monto viejo como vigente");
  assert.ok(!/se cobra por ANSES/.test(b.descripcion + b.organismo), "el cobro no es por ANSES");
});
test("Enfoque: ambas líneas dependen del ICCTI y avisan que no hay convocatoria abierta", () => {
  BECAS_GENERALES.filter(x => /Enfoque/.test(x.nombre)).forEach(b => {
    assert.match(b.organismo, /ICCTI/);
    assert.match(b.url, /^https:\/\/iccti\.chaco\.gob\.ar\//);
    assert.ok(b.estado && /convocatoria/i.test(b.estado), b.nombre);
    assert.match(b.requisitos, /^SIN CONVOCATORIA ABIERTA/, "el aviso también debe verse en Mi plan (usa requisitos)");
  });
});
test("Construir Futuro figura como sin convocatoria vigente conocida (no como dada de baja)", () => {
  const b = BECAS_GENERALES.find(x => x.nombre === "Construir Futuro");
  assert.ok(b.estado && /Sin convocatoria vigente conocida/.test(b.estado));
  assert.ok(!/dad[ao]s? de baja/i.test(JSON.stringify(b)));
});
test("Chaco + i y Enfoque no comparten el mismo enlace (antes /becasdegrado/ estaba en ambas)", () => {
  const urls = BECAS_GENERALES.map(b => b.url);
  const chaco = BECAS_GENERALES.find(x => x.nombre === "Becas Chaco + i");
  assert.notEqual(chaco.url, BECAS_GENERALES.find(x => /Impulsando/.test(x.nombre)).url);
  assert.equal(new Set(BECAS_GENERALES.filter(x => !/Enfoque/.test(x.nombre)).map(x => x.url)).size, BECAS_GENERALES.filter(x => !/Enfoque/.test(x.nombre)).length);
  assert.ok(urls.every(u => /^https:\/\//.test(u)));
});
test("ninguna beca inventa una fecha límite", () => {
  BECAS_GENERALES.forEach(b => assert.equal(b.fechaLimite, null, b.nombre));
});
test("el orden de las becas no cambió (los planes guardados las identifican por posición)", () => {
  assert.deepEqual(BECAS_GENERALES.map(b => b.nombre), [
    "Beca Progresar", "Becas Chaco + i", "Programa Enfoque — línea Impulsando Talentos", "Construir Futuro",
    "Programa Enfoque — línea Potenciando Líderes", "Becas Estratégicas Manuel Belgrano", "Boleto Estudiantil Gratuito"]);
});

/* ---------------- Carreras agregadas de la UNaF (v1.13.3) ---------------- */
test("las 5 carreras de la UNaF están en el catálogo y apuntan a su facultad", () => {
  const por = id => CAREERS.find(c => c.id === id);
  assert.ok(Core.institucionIds(por("licenciatura-en-comercio-exterior-unne")).includes("unaf-econ"));
  assert.ok(Core.institucionIds(por("ingenieria-forestal-unse")).includes("unaf-recnat"));
  assert.ok(Core.institucionIds(por("ingenieria-zootecnista")).includes("unaf-recnat"));
  assert.deepEqual(Core.institucionIds(por("tecnicatura-en-agronegocios-unaf")), ["unaf-recnat"]);
  assert.deepEqual(Core.institucionIds(por("tecnicatura-universitaria-en-analisis-y-diseno-de-software-unaf")), ["unaf-econ"]);
});
test("las carreras con sede en Formosa tienen la ubicación cargada", () => {
  CAREERS.filter(c => Core.institucionIds(c).some(i => /^unaf/.test(i))).forEach(c =>
    assert.ok(Core.ubicacionesDe(c, INSTITUCIONES).some(u => u.provincia === "Formosa"), c.nombre));
});
test("las fichas nuevas de la UNaF: los sueldos son estimaciones rotuladas y lo no confirmado dice «tal vez»", () => {
  ["tecnicatura-en-agronegocios-unaf", "tecnicatura-universitaria-en-analisis-y-diseno-de-software-unaf"].forEach(id => {
    const c = CAREERS.find(x => x.id === id);
    assert.ok(c.salario.junior && c.salario.semiSenior && c.salario.senior, id + ": rangos de sueldo");
    // La convención del catálogo: una estimación propia empieza con «Estimación interna» y no cuenta como "sueldo de fuentes relevadas".
    assert.ok(/^Estimación interna/.test(c.salario.fuentes[0]), id + ": debe rotularse como estimación");
    assert.match(c.salario.nota, /tal vez/i);
    assert.ok(c.datosInteresantes.some(t => /tal vez/.test(t)), id + ": aviso general de «tal vez»");
    assert.ok(c.faltaInvestigar.some(t => /Salarios/.test(t)), id);
    assert.ok(c.duracionAnios > 0, id);
  });
});
test("el recomendador no se rompe con carreras sin sueldo ni materias", () => {
  const r = Core.recomendar({ intereses: ["tecnologia"], prioridad: ["laboral"], provincia: "Formosa" }, CAREERS, INSTITUCIONES);
  assert.ok(["ok", "coincidencia-baja", "sin-coincidencias"].includes(r.estado));
});

/* ---------------- Accesibilidad y correcciones (v1.13.6) ---------------- */
test("index.html incluye enlace para saltar al contenido principal", () => {
  assert.match(html, /<a href="#contenido-principal" class="skip-link">/);
  assert.match(html, /<main id="contenido-principal">/);
});
test("todos los paneles modales (.detail-overlay) tienen role=dialog y aria-modal=true", () => {
  const overlays = (html.match(/class="detail-overlay/g) || []).length;
  const dialogs = (html.match(/role="dialog" aria-modal="true"/g) || []).length;
  assert.equal(dialogs, overlays, "cada overlay debe tener su panel dialog modal");
});
test("la introducción del test vocacional indica 24 preguntas (coincide con vocational-test.js)", () => {
  assert.match(html, /24 preguntas rápidas/);
  assert.ok(!/18 preguntas rápidas/.test(html));
});

/* ---------------- Rendimiento y paginación (v1.13.6 - Bloque B) ---------------- */
test("la grilla de carreras incluye controles de paginación", () => {
  assert.match(html, /id="careersPagination"/);
  assert.match(html, /id="loadMoreCareersBtn"/);
});
test("no existen pdfs-data.js ni pdfs-index.js redundantes", () => {
  assert.equal(exists("pdfs-data.js"), false);
  assert.equal(exists("pdfs-index.js"), false);
});
test("todos los scripts locales de index.html usan defer", () => {
  const tags = [...html.matchAll(/<script\s+src="[^"]+"[^>]*>/g)].map(m => m[0]);
  assert.ok(tags.length >= 10);
  tags.forEach(tag => assert.match(tag, /\bdefer\b/, "falta defer en: " + tag));
});

/* ---------------- Diseño y UX (v1.13.6 - Bloque D: 11, 12, 13) ---------------- */
test("las ilustraciones SVG livianas en img/ existen y están precacheadas", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  ["img/hero-compass.svg", "img/empty-search.svg", "img/empty-plan.svg"].forEach(f => {
    assert.ok(exists(f), "falta ilustración: " + f);
    assert.ok(sw.includes('"./' + f + '"'), "sw.js debe precachear " + f);
  });
});
test("index.html incluye la barra de recorrido sugerido de 4 pasos", () => {
  assert.match(html, /class="journey-bar"/);
  const steps = (html.match(/class="journey-step"/g) || []).length;
  assert.equal(steps, 4);
});
test("la marca, CTAs del hero y pasos de la guía usan íconos SVG uniformes", () => {
  assert.ok((html.match(/class="ui-ico"/g) || []).length >= 12);
});

/* ---------------- Funciones de comunidad (v1.13.6 - Bloque E: 15, 16) ---------------- */
test("el test vocacional ofrece tarjeta para historias 9:16 con radar RIASEC en Canvas", () => {
  const vt = fs.readFileSync(path.join(ROOT, "vocational-test.js"), "utf8");
  assert.match(vt, /id="vtShareStoryBtn"/);
  assert.match(vt, /function drawCanvasRadar\(/);
  assert.match(vt, /H = isStory \? 1920 : 1350/);
});
test("el formulario de reportes ofrece alternativas sin depender de mailto (Gmail web y GitHub)", () => {
  const sg = fs.readFileSync(path.join(ROOT, "suggest.js"), "utf8");
  assert.match(sg, /mail\.google\.com\/mail/);
  assert.match(sg, /github\.com\/orientacionvocacional2026\/Orientaci-n-Vocacional\/issues\/new/);
});

/* ---------------- SEO individual por carrera (v1.13.6 - Bloque F: 18) ---------------- */
test("existe una página estática SEO en carreras/<id>/index.html para cada carrera", () => {
  const faltan = CAREERS.filter(c => !exists("carreras/" + c.id + "/index.html")).map(c => c.id);
  assert.deepEqual(faltan, []);
});
test("sitemap.xml incluye la portada y todas las páginas individuales de carreras", () => {
  const sm = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  const locs = (sm.match(/<loc>/g) || []).length;
  assert.equal(locs, CAREERS.length + 1);
});
