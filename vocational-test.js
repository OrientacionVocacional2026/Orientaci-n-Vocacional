/* =====================================================================
   vocational-test.js — Test vocacional interactivo (modelo RIASEC/Holland)
   ---------------------------------------------------------------------
   Módulo independiente, no toca script.js ni careers-data.js.
   Requiere que CAREERS (careers-data.js) y window.openDetail (expuesto
   al final de script.js) ya estén cargados.

   CÓMO FUNCIONA, EN CRIOLLO:
   1) 24 preguntas, 4 por cada una de las 6 dimensiones RIASEC
      (Realista, Investigativo, Artístico, Social, Emprendedor,
      Convencional). El estudiante responde en una escala de 4 puntos.
   2) Se suman los puntos de cada dimensión → "perfil" del estudiante.
   3) Cada categoría de carrera de la página tiene un perfil RIASEC
      típico (CATEGORY_RIASEC, definido a mano más abajo). Se compara
      el perfil del estudiante contra el de cada categoría con
      similitud de producto punto → ranking de áreas afines.
   4) Dentro de las categorías mejor rankeadas, se buscan las carreras
      concretas de CAREERS cuyas habilidades/perfil recomendado tengan
      más coincidencia de palabras clave con las dimensiones más
      fuertes del estudiante → 6 a 8 carreras recomendadas puntuales.
   5) El resultado se guarda en localStorage para no perderlo al
      recargar la página.

   CAMBIOS v10.0:
   - "Posgrado" y las fichas que exigen título previo (CCC, doctorados,
     maestrías, especializaciones sueltas) quedan afuera de las
     recomendaciones del test: no tiene sentido sugerirle un doctorado
     a alguien que recién termina el secundario.
   - Nuevo botón para compartir el resultado por WhatsApp.
   - Nuevo link "Ver todas las carreras de [categoría]" en el resultado,
     que lleva a la grilla filtrada por esa categoría.
   - Se bumpeó el STORAGE_KEY a v2 para que a nadie le quede guardado
     un resultado viejo con recomendaciones de antes de este cambio.

   CAMBIOS v10.2:
   - Nuevo paso "Para afinar el resultado" después de las 18 preguntas
     RIASEC: 3 preguntas rápidas de opción única (modalidad, prioridad
     vocación/sueldo, duración preferida) que ajustan el orden final de
     las carreras recomendadas usando datos reales de cada ficha
     (institución, salario.junior, duracionAnios). Son opcionales: si
     el estudiante no tiene preferencia, elige "Me da igual" y no
     afectan el ranking.
   - Nuevo gráfico de radar (SVG, sin librerías) que muestra el
     hexágono RIASEC del estudiante de forma visual, además de las
     barras numéricas que ya existían (se mantienen para quien
     prefiera los números exactos).
   - Cada carrera recomendada ahora muestra un motivo corto y concreto
     ("Coincide en Investigativo y Realista", "Es una carrera corta",
     etc.) en vez de aparecer sin explicación.
   - El radar ahora superpone, además del perfil del estudiante, el
     perfil típico de la categoría mejor rankeada (línea punteada
     azul) para que se vea de un vistazo "por qué" esa área encaja.
   - Si las dos categorías mejor rankeadas quedan muy parejas, el
     resultado lo dice explícitamente en vez de forzar una única
     respuesta ("tu perfil quedó parejo entre X e Y, está bien
     explorar los dos").
   - Nuevo botón "Descargar en PDF": genera un documento con el mismo
     estilo visual que las fichas de carrera (mismas tipografías,
     colores y logo), para que el estudiante se lo guarde o se lo
     muestre a un adulto/orientador. Reutiliza el motor de PDF que ya
     existía en script.js (se agregó exportTestResultPdf, expuesta en
     window junto con showToast).
   - Se bumpeó el STORAGE_KEY a v3 (el resultado guardado ahora incluye
     las respuestas de contexto).
   CAMBIOS v10.3:
   - De 18 a 24 preguntas RIASEC (4 por dimensión en vez de 3), para un
     perfil más preciso. El puntaje máximo por dimensión ahora se calcula
     solo (QUESTIONS_PER_DIM * 3) en vez de estar hardcodeado en 9, así
     que agregar o sacar preguntas no rompe el gráfico de radar ni las
     barras.
   - Dos preguntas de contexto nuevas (ahora son 5, no 3): "¿Dónde te
     gustaría cursar?" (usa el dato real de ubicaciones de cada carrera,
     ya cargado para las 283 fichas de las 6 provincias que cubre el
     sitio) y "¿Te imaginás trabajando por tu cuenta o en relación de
     dependencia?" (usa el campo trabajoIndependiente de cada ficha).
   - DIM_KEYWORDS más grande, con más términos por dimensión, aprovechando
     que casi todas las fichas ya tienen queHace/habilidades/materias
     completos (antes muchas estaban "en construcción" y el matching por
     palabras clave tenía poco texto real para buscar).
   - El pool de carreras candidatas ahora sale de las 4 categorías mejor
     rankeadas en vez de 3, para no repetir siempre las mismas 3 áreas
     ahora que el catálogo creció a más de 280 carreras en 12 categorías.
   - Se bumpeó el STORAGE_KEY a v4 (cambia la forma del contexto
     guardado).
   ===================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "ov_test_vocacional_v4";

  /* ---------------------------------------------------------------------
     1) PREGUNTAS
     Cada pregunta tiene una dimensión RIASEC asociada. El orden de las
     preguntas está mezclado a propósito para que no sea obvio qué mide
     cada una (si fueran todas seguidas de la misma dimensión, el
     estudiante tiende a contestar "en piloto automático").
     --------------------------------------------------------------------- */
  const QUESTIONS = [
    { dim: "R", text: "Armar, desarmar o reparar cosas con las manos (motores, muebles, aparatos electrónicos)." },
    { dim: "I", text: "Investigar por qué pasan las cosas, hacer experimentos o resolver problemas complejos." },
    { dim: "A", text: "Dibujar, escribir, tocar un instrumento, actuar o crear contenido visual/audiovisual." },
    { dim: "S", text: "Escuchar los problemas de otras personas y ayudarlas a resolverlos." },
    { dim: "E", text: "Convencer a otros de una idea, liderar un grupo o negociar algo." },
    { dim: "C", text: "Organizar información en tablas, planillas o sistemas ordenados." },
    { dim: "R", text: "Trabajar al aire libre, con animales, plantas o maquinaria." },
    { dim: "I", text: "Leer o mirar contenido de ciencia, tecnología o cómo funciona el universo." },
    { dim: "A", text: "Diseñar algo desde cero: un logo, una app, una publicación, un espacio." },
    { dim: "S", text: "Enseñarle algo a alguien y ver cómo lo va entendiendo." },
    { dim: "E", text: "Empezar un emprendimiento propio o un proyecto sin que nadie te lo pida." },
    { dim: "C", text: "Seguir procedimientos claros, paso a paso, sin demasiada improvisación." },
    { dim: "R", text: "Usar herramientas, construir, instalar o hacer trabajo físico concreto." },
    { dim: "I", text: "Analizar datos, estadísticas o números para sacar una conclusión." },
    { dim: "A", text: "Que tu trabajo final sea algo original, distinto a lo que hace todo el mundo." },
    { dim: "S", text: "Trabajar en equipo, en contacto directo con personas todo el día." },
    { dim: "E", text: "Tomar decisiones bajo presión y hacerte cargo de los resultados." },
    { dim: "C", text: "Llevar el control de gastos, horarios o inventarios con precisión." },
    { dim: "R", text: "Pasar la mayor parte del día en movimiento o haciendo algo físico, en vez de sentado frente a una pantalla." },
    { dim: "I", text: "Que te den un problema sin solución obvia y te lo dejen resolver a tu manera, aunque tarde." },
    { dim: "A", text: "Que te elogien por lo original o lo distinto de algo que hiciste, más que por lo prolijo." },
    { dim: "S", text: "Que alguien te cuente que le fue mejor gracias a algo que vos hiciste por esa persona." },
    { dim: "E", text: "Juntar gente y ponerla de acuerdo para llevar adelante una idea tuya." },
    { dim: "C", text: "Que las cosas tengan un lugar fijo y un procedimiento claro, sin sorpresas de un día para el otro." }
  ];

  const DIMENSIONS = ["R", "I", "A", "S", "E", "C"];

  // Cuántas preguntas hay de cada dimensión (antes eran siempre 3; se calcula
  // en vez de asumirlo, para que agregar o sacar preguntas no rompa nada).
  const QUESTIONS_PER_DIM = QUESTIONS.length / DIMENSIONS.length;
  const MAX_SCORE_PER_DIM = QUESTIONS_PER_DIM * 3; // 3 = puntaje máximo por pregunta ("Me encanta")


  const DIM_INFO = {
    R: { name: "Realista",      desc: "te gusta lo concreto, lo técnico y lo manual." },
    I: { name: "Investigativo", desc: "te gusta entender, analizar e investigar." },
    A: { name: "Artístico",     desc: "te gusta crear, expresarte e innovar." },
    S: { name: "Social",        desc: "te gusta ayudar, enseñar y trabajar con gente." },
    E: { name: "Emprendedor",   desc: "te gusta liderar, decidir y convencer." },
    C: { name: "Convencional",  desc: "te gusta el orden, la precisión y la organización." }
  };

  const SCALE = [
    { value: 0, label: "No me gusta" },
    { value: 1, label: "Un poco" },
    { value: 2, label: "Bastante" },
    { value: 3, label: "Me encanta" }
  ];

  /* ---------------------------------------------------------------------
     1-B) PREGUNTAS DE CONTEXTO (opcionales, después del RIASEC)
     No miden gusto sino preferencias prácticas. Sirven para reordenar
     las carreras recomendadas dentro de las categorías afines, usando
     datos reales que ya existen en careers-data.js (institución,
     duración, salario). Todas tienen una opción neutra ("me da igual")
     que no afecta el resultado, así nadie se siente forzado a elegir.
     --------------------------------------------------------------------- */
  const CONTEXT_QUESTIONS = [
    {
      key: "modalidad",
      text: "¿Cómo preferís cursar?",
      options: [
        { value: "presencial", label: "Presencial" },
        { value: "virtual", label: "Virtual / a distancia" },
        { value: "cualquiera", label: "Me da igual" }
      ]
    },
    {
      key: "prioridad",
      text: "Si tuvieras que elegir, ¿qué pesa más para vos?",
      options: [
        { value: "vocacion", label: "Que me apasione, aunque gane menos al principio" },
        { value: "equilibrio", label: "Un equilibrio entre ambas cosas" },
        { value: "sueldo", label: "Buena salida laboral y buen sueldo" }
      ]
    },
    {
      key: "duracion",
      text: "¿Te importa cuánto dura la carrera?",
      options: [
        { value: "corta", label: "Prefiero algo corto (2-3 años)" },
        { value: "larga", label: "No me importa que sea larga" },
        { value: "cualquiera", label: "Me da igual" }
      ]
    },
    {
      key: "ubicacion",
      text: "¿Dónde te gustaría cursar?",
      options: [
        { value: "Chaco", label: "En el Chaco" },
        { value: "Corrientes", label: "En Corrientes" },
        { value: "Formosa", label: "En Formosa" },
        { value: "Santiago del Estero", label: "En Santiago del Estero" },
        { value: "Santa Fe", label: "En Santa Fe" },
        { value: "Salta", label: "En Salta" },
        { value: "cualquiera", label: "Me da igual / puedo mudarme" }
      ]
    },
    {
      key: "modoTrabajo",
      text: "De grande, ¿te imaginás más...?",
      options: [
        { value: "independiente", label: "Trabajando por mi cuenta (consultorio, estudio, emprendimiento)" },
        { value: "dependencia", label: "En relación de dependencia (una empresa, el Estado)" },
        { value: "cualquiera", label: "Me da igual" }
      ]
    }
  ];

  /* ---------------------------------------------------------------------
     2) PERFIL RIASEC APROXIMADO DE CADA CATEGORÍA DEL SITIO.
     Números del 0 (nada que ver) al 3 (muy afín). Son aproximaciones
     razonables para orientar, no una medición científica exacta.
     --------------------------------------------------------------------- */
  const CATEGORY_RIASEC = {
    "Ingeniería":                       { R: 3, I: 3, A: 0, S: 0, E: 1, C: 1 },
    "Salud":                            { R: 1, I: 3, A: 0, S: 3, E: 0, C: 1 },
    "Humanidades y Ciencias Sociales":  { R: 0, I: 2, A: 2, S: 3, E: 1, C: 0 },
    "Ciencias Económicas":              { R: 0, I: 2, A: 0, S: 1, E: 3, C: 2 },
    "Educación":                        { R: 0, I: 1, A: 1, S: 3, E: 1, C: 1 },
    "Tecnicaturas":                     { R: 2, I: 1, A: 0, S: 1, E: 1, C: 2 },
    "Derecho y Seguridad":              { R: 1, I: 1, A: 0, S: 2, E: 2, C: 2 },
    "Sustentabilidad y Turismo":        { R: 2, I: 1, A: 1, S: 2, E: 2, C: 0 },
    "Tecnología":                       { R: 1, I: 3, A: 1, S: 0, E: 1, C: 1 },
    "Diseño y Comunicación":            { R: 0, I: 0, A: 3, S: 1, E: 1, C: 0 },
    "Ciencias Exactas y Naturales":     { R: 1, I: 3, A: 0, S: 1, E: 0, C: 1 }
  };

  /* "Posgrado" queda afuera de CATEGORY_RIASEC a propósito: son carreras
     (doctorados, maestrías, especializaciones) que exigen tener ya un
     título universitario previo, así que no tiene sentido que el test
     se las sugiera a alguien que recién termina el secundario. Sigue
     existiendo como categoría filtrable en el catálogo general. */

  /* Además, dentro de las categorías que sí se recomiendan, se descartan
     fichas puntuales que también requieren un título previo (Ciclos de
     Complementación Curricular, posgrados sueltos, etc.), aunque su
     categoría "madre" sea apta para alguien que recién egresa. */
  const NOT_ENTRY_LEVEL_RE = /\(CCC\)|Ciclo de Complementaci[oó]n|Posgrado|Maestr[ií]a|Doctorado|^Especializaci[oó]n en|para Abogados/i;
  function isEntryLevelCareer(c) {
    return !NOT_ENTRY_LEVEL_RE.test(c.nombre || "");
  }

  /* Palabras clave por dimensión, para afinar qué carrera puntual
     recomendar dentro de una categoría (se buscan en habilidades,
     perfilRecomendado, queHace y materiasPrincipales de cada carrera). */
  const DIM_KEYWORDS = {
    R: ["manual", "técnic", "campo", "maquinaria", "construc", "mantenimiento", "instalaci", "mecánic", "reparaci", "operari", "planta", "terreno", "obra", "herramienta", "física", "físico", "perforaci", "agropecuari", "rural", "montaje"],
    I: ["análisis", "analític", "investigaci", "científic", "datos", "laboratorio", "lógic", "matemátic", "diagnóstic", "estadístic", "tecnológic", "algoritm", "modelado", "hipótesis", "biológic", "químic", "programa"],
    A: ["creativ", "diseñ", "artístic", "innovaci", "comunicaci", "estétic", "narrativ", "visual", "contenido", "producción", "música", "escritura", "redacción", "estilo", "expresión", "imagen"],
    S: ["ayudar", "acompañ", "enseñ", "salud", "cuidado", "social", "personas", "comunidad", "educaci", "escuch", "paciente", "vínculo", "familia", "bienestar", "atención al"],
    E: ["liderar", "gestion", "negoci", "empren", "estrateg", "comercial", "venta", "dirigir", "decisión", "negocios", "proyecto", "cliente", "mercado", "equipo de trabajo", "inversión"],
    C: ["organiz", "administra", "control", "planilla", "procedimiento", "normativ", "registro", "auditor", "orden", "gestión administrativa", "legislaci", "trámite", "impositiv", "contable", "documentaci"]
  };

  /* ---------------------------------------------------------------------
     ESTADO
     --------------------------------------------------------------------- */
  let current = 0;
  let answers = new Array(QUESTIONS.length).fill(null);
  let contextAnswers = { modalidad: "cualquiera", prioridad: "equilibrio", duracion: "cualquiera", ubicacion: "cualquiera", modoTrabajo: "cualquiera" };

  const root = document.getElementById("testVocacionalContent");
  if (!root) return; // si el HTML no tiene el contenedor, no hacemos nada

  /* Réplica liviana de las funciones de institución que ya existen en
     script.js (viven dentro de su propia clausura y no están expuestas
     a window, así que las repetimos acá en chico). */
  function institucionIds(career) {
    return Array.isArray(career.institucion) ? career.institucion : (career.institucion ? [career.institucion] : []);
  }
  function esVirtual(c) { return institucionIds(c).includes("siglo21"); }
  // Réplica liviana de ubicacionesDe() de script.js: si la carrera no trae
  // su propio campo "ubicaciones", se usa el de sus instituciones.
  function ubicacionesDe(c) {
    if (Array.isArray(c.ubicaciones) && c.ubicaciones.length) return c.ubicaciones;
    const out = [];
    const vistos = {};
    institucionIds(c).forEach(id => {
      const inst = typeof INSTITUCIONES === "object" ? INSTITUCIONES[id] : null;
      ((inst && inst.ubicaciones) || []).forEach(u => {
        const k = u.ciudad + "|" + u.provincia;
        if (!vistos[k]) { vistos[k] = true; out.push(u); }
      });
    });
    return out;
  }
  function seCursaEnProvincia(c, provincia) {
    return ubicacionesDe(c).some(u => u.provincia === provincia);
  }
  function esPresencial(c) { return institucionIds(c).some(id => id !== "siglo21"); }
  function sueldoJuniorNumero(c) {
    const j = c.salario && c.salario.junior;
    if (!j) return -1;
    const digits = String(j).replace(/\./g, "").match(/\d+/);
    return digits ? parseInt(digits[0], 10) : -1;
  }

  function saveResult(scores, topDims, topCategories, recommended, context) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        scores, topDims, topCategories, context,
        recommendedIds: recommended.map(c => c.id),
        date: new Date().toISOString()
      }));
    } catch (e) { /* localStorage no disponible, seguimos sin guardar */ }
  }

  /* Lo guardado en localStorage no es de fiar (puede estar incompleto, viejo o alterado):
     si no tiene la forma esperada se descarta en vez de romper la pantalla. */
  function validSavedResult(o) {
    const D = ["R", "I", "A", "S", "E", "C"];
    const strs = v => Array.isArray(v) && v.every(x => typeof x === "string");
    if (!o || typeof o !== "object" || !o.scores || typeof o.scores !== "object") return null;
    if (!D.every(d => Number.isFinite(o.scores[d]))) return null;
    if (!strs(o.topDims) || !o.topDims.every(d => D.includes(d))) return null;
    if (!strs(o.topCategories) || !strs(o.recommendedIds)) return null;
    if (o.context != null && typeof o.context !== "object") return null;
    return o;
  }

  function loadSavedResult() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? validSavedResult(JSON.parse(raw)) : null;
    } catch (e) { return null; }
  }

  /* ---------------------------------------------------------------------
     RENDER: PANTALLA DE INICIO
     --------------------------------------------------------------------- */
  function renderIntro() {
    const saved = loadSavedResult();
    root.innerHTML = `
      <div class="vt-intro">
        <p class="vt-intro-text">Son ${QUESTIONS.length} frases sobre cosas que te pueden gustar hacer, más ${CONTEXT_QUESTIONS.length} preguntas rápidas al final para afinar el resultado. No hay respuestas correctas ni incorrectas: contestá lo más sincero posible, pensando en qué te gusta a vos, no en qué "conviene" o qué esperan tus papás. Tarda unos 5 minutos.</p>
        <button type="button" class="vt-start-btn" id="vtStartBtn">Empezar el test →</button>
        ${saved ? `<button type="button" class="vt-secondary-btn" id="vtViewLastBtn">Ver mi último resultado</button>` : ""}
      </div>
    `;
    document.getElementById("vtStartBtn").addEventListener("click", () => {
      current = 0;
      answers = new Array(QUESTIONS.length).fill(null);
      contextAnswers = { modalidad: "cualquiera", prioridad: "equilibrio", duracion: "cualquiera", ubicacion: "cualquiera", modoTrabajo: "cualquiera" };
      renderQuestion();
    });
    const viewLastBtn = document.getElementById("vtViewLastBtn");
    if (viewLastBtn) {
      viewLastBtn.addEventListener("click", () => {
        renderResultFromSaved(saved);
      });
    }
  }

  /* ---------------------------------------------------------------------
     RENDER: PREGUNTA ACTUAL
     --------------------------------------------------------------------- */
  function renderQuestion() {
    const q = QUESTIONS[current];
    const progressPct = Math.round((current / QUESTIONS.length) * 100);

    root.innerHTML = `
      <div class="vt-quiz">
        <div class="vt-progress-track" role="progressbar" aria-valuenow="${current}" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}">
          <div class="vt-progress-fill" style="width:${progressPct}%"></div>
        </div>
        <p class="vt-progress-label">Pregunta ${current + 1} de ${QUESTIONS.length}</p>

        <h3 class="vt-question">${q.text}</h3>

        <div class="vt-options" role="radiogroup" aria-label="Nivel de acuerdo">
          ${SCALE.map(opt => `
            <button type="button" class="vt-option-btn${answers[current] === opt.value ? " selected" : ""}" data-value="${opt.value}" role="radio" aria-checked="${answers[current] === opt.value}">
              ${opt.label}
            </button>
          `).join("")}
        </div>

        <div class="vt-nav">
          <button type="button" class="vt-secondary-btn" id="vtBackBtn" ${current === 0 ? "disabled" : ""}>← Anterior</button>
          <button type="button" class="vt-start-btn" id="vtNextBtn" ${answers[current] === null ? "disabled" : ""}>Siguiente →</button>
        </div>
      </div>
    `;

    root.querySelectorAll(".vt-option-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        answers[current] = Number(btn.dataset.value);
        // avance automático breve para que se sienta ágil, pero dejando ver la selección
        renderQuestion();
        setTimeout(() => {
          if (current < QUESTIONS.length - 1) {
            current++;
            renderQuestion();
          } else {
            renderContextQuestions();
          }
        }, 220);
      });
    });

    document.getElementById("vtBackBtn").addEventListener("click", () => {
      if (current > 0) { current--; renderQuestion(); }
    });
    document.getElementById("vtNextBtn").addEventListener("click", () => {
      if (answers[current] === null) return;
      if (current < QUESTIONS.length - 1) { current++; renderQuestion(); }
      else { renderContextQuestions(); }
    });
  }

  /* ---------------------------------------------------------------------
     RENDER: PREGUNTAS DE CONTEXTO (paso extra antes del resultado)
     Van todas en una sola pantalla porque son de elección única y
     rápidas de contestar; ya vienen precargadas en "Me da igual" /
     valor neutro, así que el botón para ver el resultado siempre está
     habilitado y nadie queda trabado si no tiene preferencia.
     --------------------------------------------------------------------- */
  function renderContextQuestions() {
    const groupsHTML = CONTEXT_QUESTIONS.map(q => `
      <div class="vt-context-group">
        <p class="vt-context-question">${q.text}</p>
        <div class="vt-context-options" role="radiogroup" aria-label="${q.text}">
          ${q.options.map(opt => `
            <button type="button" class="vt-context-btn${contextAnswers[q.key] === opt.value ? " selected" : ""}" data-key="${q.key}" data-value="${opt.value}" role="radio" aria-checked="${contextAnswers[q.key] === opt.value}">
              ${opt.label}
            </button>
          `).join("")}
        </div>
      </div>
    `).join("");

    root.innerHTML = `
      <div class="vt-quiz">
        <div class="vt-progress-track" role="progressbar" aria-valuenow="${QUESTIONS.length}" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}">
          <div class="vt-progress-fill" style="width:100%"></div>
        </div>
        <p class="vt-progress-label">Para afinar el resultado</p>
        <h3 class="vt-question">Ya casi. ${CONTEXT_QUESTIONS.length} preguntas rápidas más, solo para ordenar mejor las carreras que te vamos a mostrar.</h3>

        <div class="vt-context-groups">${groupsHTML}</div>

        <div class="vt-nav">
          <button type="button" class="vt-secondary-btn" id="vtBackBtn">← Anterior</button>
          <button type="button" class="vt-start-btn" id="vtSeeResultBtn">Ver mi resultado →</button>
        </div>
      </div>
    `;

    root.querySelectorAll(".vt-context-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        contextAnswers[btn.dataset.key] = btn.dataset.value;
        renderContextQuestions();
      });
    });
    document.getElementById("vtBackBtn").addEventListener("click", () => {
      current = QUESTIONS.length - 1;
      renderQuestion();
    });
    document.getElementById("vtSeeResultBtn").addEventListener("click", () => {
      computeAndRenderResult();
    });
  }

  /* ---------------------------------------------------------------------
     CÁLCULO DE RESULTADOS
     --------------------------------------------------------------------- */
  function computeScores() {
    const scores = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    const maxPerDim = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    QUESTIONS.forEach((q, i) => {
      scores[q.dim] += answers[i] || 0;
      maxPerDim[q.dim] += 3;
    });
    return { scores, maxPerDim };
  }

  function rankCategories(scores) {
    const entries = Object.keys(CATEGORY_RIASEC).map(cat => {
      const profile = CATEGORY_RIASEC[cat];
      let dot = 0;
      DIMENSIONS.forEach(d => { dot += (scores[d] || 0) * profile[d]; });
      return { cat, score: dot };
    });
    entries.sort((a, b) => b.score - a.score);
    return entries;
  }

  function careerText(c) {
    return [
      (c.habilidades || []).join(" "),
      c.perfilRecomendado || "",
      c.queHace || "",
      (c.materiasPrincipales || []).join(" ")
    ].join(" ").toLowerCase();
  }

  function careerAffinityScore(c, topDims, context) {
    const text = careerText(c);
    let score = 0;
    let bestDim = null, bestDimHits = 0;
    topDims.forEach((dim, idx) => {
      const weight = topDims.length - idx; // la 1ra dimensión pesa más que la 2da, etc.
      let hits = 0;
      (DIM_KEYWORDS[dim] || []).forEach(kw => {
        if (text.indexOf(kw) !== -1) { score += weight; hits++; }
      });
      if (hits > bestDimHits) { bestDimHits = hits; bestDim = dim; }
    });
    if (c.investigado) score += 0.5; // leve preferencia por fichas con datos verificados

    const reasons = [];
    if (bestDim) reasons.push(`Coincide con tu perfil ${DIM_INFO[bestDim].name.toLowerCase()}`);

    if (context) {
      if (context.modalidad === "presencial" && esPresencial(c)) { score += 1.5; }
      else if (context.modalidad === "virtual" && esVirtual(c)) { score += 1.5; reasons.push("Se cursa en modalidad virtual"); }

      if (context.duracion === "corta" && typeof c.duracionAnios === "number" && c.duracionAnios <= 3) {
        score += 1.5;
        reasons.push("Es una carrera corta");
      }

      if (context.prioridad === "sueldo") {
        const s = sueldoJuniorNumero(c);
        if (s > 0) score += Math.min(2, s / 500000); // boost proporcional, con techo
      }

      if (context.ubicacion && context.ubicacion !== "cualquiera" && seCursaEnProvincia(c, context.ubicacion)) {
        score += 2; // pesa fuerte: es un dato práctico, no de gusto
        reasons.push(`Se cursa en ${context.ubicacion}`);
      }

      if (context.modoTrabajo && context.modoTrabajo !== "cualquiera") {
        const texto = (c.trabajoIndependiente || "").toLowerCase();
        const esIndepFrecuente = /muy frecuente|frecuente/.test(texto) && !/poco frecuente|no aplica/.test(texto);
        if (context.modoTrabajo === "independiente" && esIndepFrecuente) {
          score += 1;
          reasons.push("Buena chance de ejercer por tu cuenta");
        } else if (context.modoTrabajo === "dependencia" && !esIndepFrecuente) {
          score += 1;
        }
      }
    }

    return { score, reason: reasons[0] || null };
  }

  function recommendCareers(topCategoriesList, topDims, context) {
    const topCatNames = topCategoriesList.slice(0, 4).map(e => e.cat);
    const pool = CAREERS.filter(c => topCatNames.includes(c.categoria) && isEntryLevelCareer(c));
    const scored = pool.map(c => {
      const { score, reason } = careerAffinityScore(c, topDims, context);
      return { c, s: score, reason };
    });
    scored.sort((a, b) => b.s - a.s);
    // Nos aseguramos de traer variedad: no más de 3 de la misma categoría entre las primeras 8
    const picked = [];
    const reasonById = {};
    const perCategoryCount = {};
    for (const item of scored) {
      const cat = item.c.categoria;
      perCategoryCount[cat] = perCategoryCount[cat] || 0;
      if (perCategoryCount[cat] >= 3) continue;
      picked.push(item.c);
      reasonById[item.c.id] = item.reason;
      perCategoryCount[cat]++;
      if (picked.length >= 8) break;
    }
    // Si no llegamos a 6 (categorías con pocas carreras), completamos con el resto del pool
    if (picked.length < 6) {
      for (const item of scored) {
        if (picked.length >= 6) break;
        if (!picked.includes(item.c)) { picked.push(item.c); reasonById[item.c.id] = item.reason; }
      }
    }
    picked.reasonById = reasonById;
    return picked;
  }

  function computeAndRenderResult() {
    const { scores } = computeScores();
    const ranked = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
    const topDims = ranked.slice(0, 3);
    const topCategories = rankCategories(scores);
    const recommended = recommendCareers(topCategories, topDims, contextAnswers);

    saveResult(scores, topDims, topCategories.slice(0, 3).map(e => e.cat), recommended, contextAnswers);
    renderResult(scores, topDims, topCategories, recommended);
  }

  function renderResultFromSaved(saved) {
    const savedContext = saved.context || { modalidad: "cualquiera", prioridad: "equilibrio", duracion: "cualquiera", ubicacion: "cualquiera", modoTrabajo: "cualquiera" };
    contextAnswers = savedContext;
    // Recalculamos las carreras recomendadas con la lógica actual (por si
    // el estudiante quedó con un resultado guardado de antes de agregar
    // los motivos/contexto); los ids guardados definen el pool, el orden
    // y los motivos se recalculan.
    const recommended = saved.recommendedIds
      .map(id => CAREERS.find(c => c.id === id))
      .filter(Boolean);
    recommended.reasonById = {};
    recommended.forEach(c => {
      recommended.reasonById[c.id] = careerAffinityScore(c, saved.topDims, savedContext).reason;
    });
    const topCategories = saved.topCategories.map(cat => ({ cat, score: 0 }))
      .concat(rankCategories(saved.scores).filter(e => !saved.topCategories.includes(e.cat)));
    renderResult(saved.scores, saved.topDims, topCategories, recommended);
  }

  function contextAnswerLabel(key, value) {
    const q = CONTEXT_QUESTIONS.find(q => q.key === key);
    if (!q) return value;
    const opt = q.options.find(o => o.value === value);
    return opt ? opt.label : value;
  }

  /* ---------------------------------------------------------------------
     GRÁFICO DE RADAR (SVG puro, sin librerías externas)
     Dibuja un hexágono con un punto por cada dimensión RIASEC, en el
     orden fijo R-I-A-S-E-C para que sea siempre comparable de un test
     a otro. El radio de cada punto es proporcional al puntaje.
     --------------------------------------------------------------------- */
  function buildRadarSVG(scores, compareProfile, compareLabel) {
    const maxScore = MAX_SCORE_PER_DIM;
    const size = 260;
    const center = size / 2;
    const maxRadius = center - 46; // deja lugar para las etiquetas
    const order = ["R", "I", "A", "S", "E", "C"];
    const angleFor = i => (Math.PI * 2 * i) / order.length - Math.PI / 2;

    function pointAt(i, fraction) {
      const a = angleFor(i);
      return {
        x: center + Math.cos(a) * maxRadius * fraction,
        y: center + Math.sin(a) * maxRadius * fraction
      };
    }

    // Anillos de referencia (25/50/75/100%)
    const rings = [0.25, 0.5, 0.75, 1].map(frac => {
      const pts = order.map((_, i) => pointAt(i, frac));
      return `<polygon points="${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="none" stroke="var(--card-border)" stroke-width="1"/>`;
    }).join("");

    // Líneas desde el centro a cada vértice
    const spokes = order.map((_, i) => {
      const p = pointAt(i, 1);
      return `<line x1="${center}" y1="${center}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--card-border)" stroke-width="1"/>`;
    }).join("");

    // Polígono de comparación (perfil típico de la categoría mejor rankeada),
    // se dibuja primero para que el del estudiante quede siempre arriba.
    let comparePolygon = "";
    if (compareProfile) {
      const comparePts = order.map((d, i) => pointAt(i, Math.max(0.04, (compareProfile[d] || 0) / 3)));
      comparePolygon = `<polygon points="${comparePts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="none" stroke="var(--link)" stroke-width="2" stroke-dasharray="4 3"/>`;
    }

    // Polígono del estudiante
    const dataPts = order.map((d, i) => pointAt(i, Math.max(0.04, (scores[d] || 0) / maxScore)));
    const dataPolygon = `<polygon points="${dataPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="var(--accent)" fill-opacity="0.28" stroke="var(--accent)" stroke-width="2"/>`;
    const dataDots = dataPts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="var(--accent)"/>`).join("");

    // Etiquetas
    const labels = order.map((d, i) => {
      const p = pointAt(i, 1.24);
      return `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" class="vt-radar-label">${d}</text>`;
    }).join("");

    const legend = compareProfile ? `
      <div class="vt-radar-legend">
        <span class="vt-radar-legend-item"><i class="vt-radar-dot vt-radar-dot--student"></i>Vos</span>
        <span class="vt-radar-legend-item"><i class="vt-radar-dot vt-radar-dot--category"></i>${compareLabel || "Categoría"}</span>
      </div>` : "";

    return `
      <svg class="vt-radar-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Gráfico de tu perfil vocacional en las seis dimensiones RIASEC${compareProfile ? ", comparado con el perfil típico de " + compareLabel : ""}">
        ${rings}${spokes}${comparePolygon}${dataPolygon}${dataDots}${labels}
      </svg>
      ${legend}
    `;
  }

  /* ---------------------------------------------------------------------
     RENDER: RESULTADO
     --------------------------------------------------------------------- */
  /* ---------------------------------------------------------------------
     Imagen para compartir (v12.9.14): una tarjeta 1080x1350 con el perfil
     RIASEC, pensada para WhatsApp Estado / historia de Instagram. Se dibuja
     siempre con la paleta oscura del sitio (queda bien en cualquier feed,
     sin importar qué tema tenga activo quien la genera) y sin nombres
     propios, solo el logo-brújula y la URL del sitio.
     --------------------------------------------------------------------- */
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(" ");
    let line = "";
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i] + " ";
      if (ctx.measureText(test).width > maxWidth && line !== "") {
        ctx.fillText(line.trim(), x, y);
        line = words[i] + " ";
        y += lineHeight;
        lines++;
        if (maxLines && lines >= maxLines - 1) {
          const resto = words.slice(i + 1).join(" ");
          ctx.fillText((line + resto).trim().length > 0 ? (line.trim() + (resto ? "…" : "")) : "", x, y);
          return y + lineHeight;
        }
      } else {
        line = test;
      }
    }
    ctx.fillText(line.trim(), x, y);
    return y + lineHeight;
  }

  function fillRoundedRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      return;
    }
    const rad = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();
  }

  function drawCanvasRadar(ctx, cx, cy, radius, scores) {
    if (!scores) return;
    const order = ["R", "I", "A", "S", "E", "C"];
    const angleFor = i => (Math.PI * 2 * i) / order.length - Math.PI / 2;
    const pt = (i, frac) => ({
      x: cx + Math.cos(angleFor(i)) * radius * frac,
      y: cy + Math.sin(angleFor(i)) * radius * frac
    });

    // Anillos y radios
    [0.33, 0.66, 1].forEach(frac => {
      ctx.beginPath();
      order.forEach((_, i) => {
        const p = pt(i, frac);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.strokeStyle = "rgba(160,168,186,0.22)";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    order.forEach((_, i) => {
      const p = pt(i, 1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = "rgba(160,168,186,0.18)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Polígono del perfil
    ctx.beginPath();
    order.forEach((d, i) => {
      const frac = Math.max(0.12, (scores[d] || 0) / MAX_SCORE_PER_DIM);
      const p = pt(i, frac);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(227,167,91,0.26)";
    ctx.fill();
    ctx.strokeStyle = "#E3A75B";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Etiquetas
    ctx.font = "700 28px sans-serif";
    ctx.fillStyle = "#EAEDF4";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    order.forEach((d, i) => {
      const p = pt(i, 1.24);
      ctx.fillText(d, p.x, p.y);
    });
    ctx.textBaseline = "alphabetic";
  }

  function buildResultImageBlob({ codeLetters, codeLabel, scores, topCategories, recommended, format }) {
    return new Promise((resolve, reject) => {
      try {
        const isStory = format === "story";
        const W = 1080, H = isStory ? 1920 : 1350;
        const canvas = document.createElement("canvas");
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext("2d");

        // Fondo con degradé + brillos suaves estilo "brújula".
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, "#0E1420");
        grad.addColorStop(1, "#161E2E");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        ctx.beginPath();
        ctx.arc(W - 60, 120, 290, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(227,167,91,0.11)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(100, H - 180, 260, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(124,147,255,0.09)";
        ctx.fill();

        ctx.textBaseline = "alphabetic";
        const topOffset = isStory ? 90 : 0;

        // Encabezado
        ctx.textAlign = "left";
        ctx.font = "600 32px sans-serif";
        ctx.fillStyle = "#A0A8BA";
        ctx.fillText("ORIENTACIÓN VOCACIONAL · CHACO", 90, 118 + topOffset);

        // Eyebrow
        ctx.font = "600 32px sans-serif";
        ctx.fillStyle = "#E3A75B";
        ctx.textAlign = "center";
        ctx.fillText("MI PERFIL VOCACIONAL", W / 2, 235 + topOffset);

        // Código grande (RIASEC)
        ctx.font = "800 210px sans-serif";
        ctx.fillStyle = "#EAEDF4";
        ctx.fillText(codeLetters, W / 2, 425 + topOffset);

        // Descripción del código
        ctx.font = "38px sans-serif";
        ctx.fillStyle = "#A0A8BA";
        wrapCanvasText(ctx, codeLabel, W / 2, 500 + topOffset, W - 180, 48, 2);

        let yCursor = 610 + topOffset;

        // En formato historia (9:16), sumamos el gráfico radar RIASEC
        if (isStory && scores) {
          drawCanvasRadar(ctx, W / 2, yCursor + 175, 145, scores);
          yCursor += 395;
        }

        // Divisor
        ctx.strokeStyle = "#262F42";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(90, yCursor);
        ctx.lineTo(W - 90, yCursor);
        ctx.stroke();

        // Barras de las áreas más afines (hasta 3)
        ctx.textAlign = "left";
        ctx.font = "600 34px sans-serif";
        ctx.fillStyle = "#EAEDF4";
        ctx.fillText("Tus áreas más afines", 90, yCursor + 66);

        const maxScore = (topCategories[0] && topCategories[0].score) || 1;
        let barY = yCursor + 114;
        topCategories.slice(0, 3).forEach((e) => {
          ctx.font = "32px sans-serif";
          ctx.fillStyle = "#EAEDF4";
          ctx.fillText(e.cat, 90, barY);
          const trackY = barY + 16;
          const trackW = W - 180;
          ctx.fillStyle = "#1D2440";
          fillRoundedRect(ctx, 90, trackY, trackW, 22, 11);
          const pct = Math.max(0.08, e.score / maxScore);
          ctx.fillStyle = "#E3A75B";
          fillRoundedRect(ctx, 90, trackY, trackW * pct, 22, 11);
          barY += 88;
        });

        // Carreras recomendadas (hasta 3)
        let careerY = barY + 26;
        ctx.font = "600 34px sans-serif";
        ctx.fillStyle = "#EAEDF4";
        ctx.fillText("Carreras que podrían interesarte", 90, careerY);
        careerY += 54;
        recommended.slice(0, 3).forEach((c) => {
          ctx.font = "34px sans-serif";
          ctx.fillStyle = "#E3A75B";
          ctx.fillText("✦", 90, careerY);
          ctx.fillStyle = "#EAEDF4";
          ctx.font = "31px sans-serif";
          careerY = wrapCanvasTextLeft(ctx, c.nombre, 130, careerY, W - 220, 42, 2);
          careerY += 14;
        });

        // Pie: URL del sitio
        ctx.textAlign = "center";
        ctx.font = "500 26px sans-serif";
        ctx.fillStyle = "#A0A8BA";
        ctx.fillText("Hacé el test gratis en:", W / 2, H - 108);
        ctx.font = "600 30px sans-serif";
        ctx.fillStyle = "#7C93FF";
        const url = location.host + location.pathname.replace(/\/index\.html$/, "");
        ctx.fillText(url, W / 2, H - 62);

        canvas.toBlob((blob) => {
          if (blob) resolve(blob); else reject(new Error("No se pudo crear la imagen"));
        }, "image/png");
      } catch (err) {
        reject(err);
      }
    });
  }

  // Igual que wrapCanvasText pero alineado a la izquierda (para la lista de
  // carreras, que arranca después del ícono ✦).
  function wrapCanvasTextLeft(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const prevAlign = ctx.textAlign;
    ctx.textAlign = "left";
    const result = wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines);
    ctx.textAlign = prevAlign;
    return result;
  }

  function renderResult(scores, topDims, topCategories, recommended) {
    const maxScore = MAX_SCORE_PER_DIM; // = QUESTIONS_PER_DIM x 3 puntos máx cada una
    const codeLabel = topDims.map(d => DIM_INFO[d].name).join(" – ");
    const codeLetters = topDims.join("");

    // Si las dos primeras categorías están muy cerca en puntaje, se lo
    // decimos tal cual: no tiene sentido fingir una certeza que el
    // resultado no tiene, y es más tranquilizador que confuso.
    let tieNote = "";
    if (topCategories.length > 1 && topCategories[0].score > 0) {
      const gap = (topCategories[0].score - topCategories[1].score) / topCategories[0].score;
      if (gap <= 0.15) {
        tieNote = `<p class="vt-result-note vt-tie-note">Tu perfil quedó bastante parejo entre <strong>${topCategories[0].cat}</strong> y <strong>${topCategories[1].cat}</strong>. No es que no sepas qué te gusta: te atraen cosas de los dos mundos, y está bien explorar ambos antes de decidir.</p>`;
      }
    }

    const dimBarsHTML = DIMENSIONS
      .slice()
      .sort((a, b) => scores[b] - scores[a])
      .map(d => `
        <div class="vt-dim-row">
          <span class="vt-dim-label">${DIM_INFO[d].name}</span>
          <div class="vt-dim-track"><div class="vt-dim-fill" style="width:${Math.round((scores[d] / maxScore) * 100)}%"></div></div>
          <span class="vt-dim-value">${scores[d]}/${maxScore}</span>
        </div>
      `).join("");

    const catBarsHTML = topCategories.slice(0, 4).map((e, idx) => {
      const maxCatScore = topCategories[0].score || 1;
      const pct = Math.max(6, Math.round((e.score / maxCatScore) * 100));
      return `
        <div class="vt-cat-row">
          <span class="vt-cat-label">${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : "•"} ${e.cat}</span>
          <div class="vt-cat-track"><div class="vt-cat-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join("");

    const reasonById = recommended.reasonById || {};
    const careersHTML = recommended.map(c => `
      <button type="button" class="vt-career-card" data-id="${c.id}">
        <span class="vt-career-icon" aria-hidden="true">${c.icono}</span>
        <span class="vt-career-info">
          <strong>${c.nombre}</strong>
          <span class="vt-career-cat">${c.categoria}</span>
          <span class="vt-career-desc">${c.descripcionBreve || ""}</span>
          ${reasonById[c.id] ? `<span class="vt-career-reason">✦ ${reasonById[c.id]}</span>` : ""}
        </span>
      </button>
    `).join("");

    root.innerHTML = `
      <div class="vt-result">
        <p class="vt-result-eyebrow">Tu perfil vocacional</p>
        <h3 class="vt-result-title">${codeLabel}</h3>
        <p class="vt-result-code">Código Holland: <strong>${codeLetters}</strong></p>
        <p class="vt-result-explain">Sos alguien a quien ${topDims.map(d => DIM_INFO[d].desc).join(" ")}</p>

        <div class="vt-result-block">
          <h4>Tu perfil completo</h4>
          <div class="vt-radar-wrap">${buildRadarSVG(scores, topCategories[0] ? CATEGORY_RIASEC[topCategories[0].cat] : null, topCategories[0] ? topCategories[0].cat : null)}</div>
          <div class="vt-dim-bars">${dimBarsHTML}</div>
        </div>

        <div class="vt-result-block">
          <h4>Tus áreas más afines</h4>
          <div class="vt-cat-bars">${catBarsHTML}</div>
          ${tieNote}
        </div>

        <div class="vt-result-block">
          <h4>Carreras que podrían interesarte</h4>
          <p class="vt-result-note">Elegidas de nuestra base de ${CAREERS.length} carreras según tu perfil. Tocá cualquiera para ver la ficha completa.</p>
          <div class="vt-careers-grid">${careersHTML}</div>
          ${topCategories[0] ? `<button type="button" class="vt-secondary-btn" id="vtSeeCategoryBtn">Ver todas las carreras de ${topCategories[0].cat} →</button>` : ""}
        </div>

        <div class="vt-result-actions">
          <button type="button" class="vt-secondary-btn" id="vtCompareBtn">⚖️ Comparar mis carreras recomendadas</button>
          <button type="button" class="vt-secondary-btn" id="vtDownloadPdfBtn"><span id="vtDownloadPdfLabel">📄 Descargar en PDF</span></button>
          <button type="button" class="vt-secondary-btn" id="vtShareBtn">📤 Compartir mi resultado</button>
          <button type="button" class="vt-secondary-btn" id="vtShareStoryBtn"><span id="vtShareStoryLabel">📱 Tarjeta para historias (9:16)</span></button>
          <button type="button" class="vt-secondary-btn" id="vtShareImageBtn"><span id="vtShareImageLabel">🖼️ Tarjeta para compartir (4:5)</span></button>
          <button type="button" class="vt-secondary-btn" id="vtRetakeBtn">↻ Volver a hacer el test</button>
        </div>
      </div>
    `;

    root.querySelectorAll(".vt-career-card").forEach(btn => {
      btn.addEventListener("click", () => {
        if (typeof window.openDetail === "function") window.openDetail(btn.dataset.id);
      });
    });
    if (typeof window.aplicarGlosario === "function") window.aplicarGlosario(root);
    document.getElementById("vtRetakeBtn").addEventListener("click", () => {
      current = 0;
      answers = new Array(QUESTIONS.length).fill(null);
      contextAnswers = { modalidad: "cualquiera", prioridad: "equilibrio", duracion: "cualquiera", ubicacion: "cualquiera", modoTrabajo: "cualquiera" };
      renderQuestion();
    });
    const seeCategoryBtn = document.getElementById("vtSeeCategoryBtn");
    if (seeCategoryBtn) {
      seeCategoryBtn.addEventListener("click", () => {
        if (typeof window.filterByCategory === "function") window.filterByCategory(topCategories[0].cat);
      });
    }
    document.getElementById("vtCompareBtn").addEventListener("click", () => {
      const ids = recommended.slice(0, 3).map(c => c.id);
      if (typeof window.compareCareersFromOutside === "function") {
        window.compareCareersFromOutside(ids);
      }
    });

    document.getElementById("vtShareBtn").addEventListener("click", () => {
      const nombresRecomendados = recommended.slice(0, 3).map(c => c.nombre).join(", ");
      const texto = `Hice el test vocacional de Orientación Vocacional y mi perfil es ${codeLabel} (${codeLetters}). Me recomendó carreras como ${nombresRecomendados}. Probalo vos también 👉 ${location.origin}${location.pathname}#test-vocacional`;
      window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
    });

    function handleShareImage(labelId, format, filename) {
      const labelEl = document.getElementById(labelId);
      const original = labelEl.textContent;
      labelEl.textContent = "Preparando imagen…";
      buildResultImageBlob({ codeLetters, codeLabel, scores, topCategories, recommended, format })
        .then(async (blob) => {
          const url = location.origin + location.pathname + "#test-vocacional";
          const file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: "Mi perfil vocacional",
              text: `Mi perfil es ${codeLabel} (${codeLetters}). Hacé vos también el test 👉 ${url}`,
            }).catch(() => {});
          } else {
            const objUrl = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = objUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(objUrl), 60000);
            if (typeof window.showToast === "function") window.showToast("Se descargó la imagen. Ya la podés compartir en historias o WhatsApp.");
          }
        })
        .catch(() => {
          if (typeof window.showToast === "function") window.showToast("No se pudo generar la imagen.");
        })
        .finally(() => { labelEl.textContent = original; });
    }
    document.getElementById("vtShareStoryBtn").addEventListener("click", () => handleShareImage("vtShareStoryLabel", "story", "mi-perfil-vocacional-historia.png"));
    document.getElementById("vtShareImageBtn").addEventListener("click", () => handleShareImage("vtShareImageLabel", "feed", "mi-perfil-vocacional.png"));

    document.getElementById("vtDownloadPdfBtn").addEventListener("click", () => {
      const labelEl = document.getElementById("vtDownloadPdfLabel");
      const original = labelEl.textContent;
      if (typeof window.exportTestResultPdf !== "function") {
        if (typeof window.showToast === "function") window.showToast("No se pudo preparar el generador de PDF.");
        return;
      }
      labelEl.textContent = "Generando PDF…";
      const dimRowsSorted = DIMENSIONS.slice().sort((a, b) => scores[b] - scores[a]);
      const payload = {
        codeLabel,
        codeLetters,
        date: new Date().toLocaleDateString("es-AR", { year: "numeric", month: "long", day: "numeric" }),
        explainText: `Sos alguien a quien ${topDims.map(d => DIM_INFO[d].desc).join(" ")}`,
        dimRows: dimRowsSorted.map(d => `${DIM_INFO[d].name}: ${scores[d]}/${maxScore}`),
        categoryRows: topCategories.slice(0, 4).map((e, idx) => `${idx + 1}. ${e.cat}`),
        contextRows: [
          `Modalidad: ${contextAnswerLabel("modalidad", contextAnswers.modalidad)}`,
          `Prioridad: ${contextAnswerLabel("prioridad", contextAnswers.prioridad)}`,
          `Duración: ${contextAnswerLabel("duracion", contextAnswers.duracion)}`
        ],
        careers: recommended.map(c => ({ nombre: c.nombre, categoria: c.categoria, reason: reasonById[c.id] }))
      };
      window.exportTestResultPdf(payload)
        .catch(err => {
          if (typeof window.showToast === "function") window.showToast(err && err.message ? err.message : "No se pudo generar el PDF.");
        })
        .finally(() => { labelEl.textContent = original; });
    });
  }

  /* ---------------------------------------------------------------------
     ARRANQUE
     --------------------------------------------------------------------- */
  renderIntro();

  /* Exponer para el comparador de carreras (script.js), que muestra qué
     tan afín es cada carrera al perfil RIASEC del estudiante si ya hizo
     el test. */
  window.CATEGORY_RIASEC = CATEGORY_RIASEC;
  window.OV_TEST_STORAGE_KEY = STORAGE_KEY;

})();
