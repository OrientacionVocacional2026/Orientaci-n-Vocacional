#!/usr/bin/env python3
"""Pruebas de interacción (navegador real) de los flujos principales.

Requisitos:  pip install playwright && playwright install chromium
Uso:         python3 tests/e2e/smoke.py            (levanta su propio servidor en
             el subdirectorio /Orientaci-n-Vocacional/, igual que GitHub Pages)
Código de salida: 0 si todo pasó, 1 si algo falló.
"""
import http.server, os, socketserver, sys, tempfile, threading, shutil
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SUB = "Orientaci-n-Vocacional"
PORT = int(os.environ.get("E2E_PORT", "8791"))
BASE = f"http://localhost:{PORT}/{SUB}/"

tmp = tempfile.mkdtemp()
os.symlink(ROOT, os.path.join(tmp, SUB))

class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=tmp, **k)
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("", PORT), Quiet)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if (extra and not cond) else ""))

IGNORAR = ("fonts.googleapis", "fonts.gstatic", "ERR_NAME_NOT_RESOLVED", "ERR_INTERNET_DISCONNECTED", "net::ERR_FAILED")

def run():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 800}, service_workers="block")
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and not any(x in m.text for x in IGNORAR) else None)
        pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
        bad = []
        pg.on("response", lambda r: bad.append(f"{r.status} {r.url}") if r.status >= 400 else None)

        pg.goto(BASE); pg.wait_for_timeout(1200)

        # --- catálogo y coherencia
        total = pg.evaluate("CAREERS.length")
        n_total = int(pg.get_attribute("#careersGrid", "data-total-filtered") or "0")
        n_vis = pg.locator(".career-card").count()
        check("catálogo carga primera página y registra todas las carreras", n_total == total and n_vis == min(24, total), (n_vis, n_total, total))
        pg.click("#showAllCareersBtn"); pg.wait_for_timeout(300)
        check("«Mostrar todas» despliega todas las carreras", pg.locator(".career-card").count() == total, pg.locator(".career-card").count())
        check("hero muestra la misma cantidad", pg.inner_text("#totalCarreras") == str(total))
        check("JSON-LD coincide con el catálogo", pg.evaluate("""() => {
            const l=[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>JSON.parse(s.textContent)).find(d=>d.numberOfItems);
            return l.numberOfItems===CAREERS.length && l.itemListElement.length===CAREERS.length }"""))

        # --- búsqueda
        pg.fill("#searchInput", "kinesiologia"); pg.wait_for_timeout(300)
        a = pg.locator(".career-card").count()
        pg.fill("#searchInput", "KINESIOLOGÍA"); pg.wait_for_timeout(300)
        check("búsqueda sin tildes = con tildes y mayúsculas", a >= 1 and a == pg.locator(".career-card").count(), a)
        pg.fill("#searchInput", "  inge   sist "); pg.wait_for_timeout(300)
        check("búsqueda parcial con espacios", pg.locator(".career-card").count() >= 1)
        pg.fill("#searchInput", ""); pg.wait_for_timeout(300)

        # --- tarjetas del catálogo: un solo control principal, sin botones anidados
        pg.set_viewport_size({"width": 1280, "height": 900}); pg.wait_for_timeout(300)
        card = pg.locator(".career-card").first; card.scroll_into_view_if_needed(); pg.wait_for_timeout(400)
        check("tarjeta sin role=button anidando otros botones", pg.evaluate("!document.querySelector('.career-card[role=button]')"))
        def centro(sel):
            r = card.locator(sel).bounding_box(); return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2
        abierta = lambda: pg.evaluate("(()=>{const o=document.getElementById('detailOverlay');return o.classList.contains('open')||o.getAttribute('aria-hidden')==='false'})()")
        pg.mouse.click(*centro(".card-desc")); pg.wait_for_timeout(400)
        check("clic en la tarjeta abre la ficha", abierta()); pg.click("#closeDetail"); pg.wait_for_timeout(250)
        pg.mouse.click(*centro(".card-fav-btn")); pg.wait_for_timeout(250)
        check("favorito de la tarjeta no abre la ficha y guarda", (not abierta()) and pg.evaluate("OV.getFavorites().length") == 1)
        pg.mouse.click(*centro(".compare-toggle-btn")); pg.wait_for_timeout(250)
        check("«Comparar» de la tarjeta no abre la ficha y agrega", (not abierta()) and pg.evaluate("OV.getCompare().length") == 1)
        card.locator(".card-open-btn").focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(350)
        check("teclado: Enter en el título abre la ficha", abierta()); pg.click("#closeDetail"); pg.wait_for_timeout(250)
        check("barra de comparación oculta no es enfocable (inert)", pg.evaluate("(()=>{const b=document.getElementById('compareBar');return b.hasAttribute('inert')===(b.getAttribute('aria-hidden')==='true')})()"))
        pg.evaluate("localStorage.removeItem('ov-favorites'); localStorage.removeItem('ov-compare')"); pg.reload(); pg.wait_for_timeout(800)

        # --- filtros combinados y limpieza
        pg.click("#categoryChips .chip:text-is('Salud')")
        solo_cat = pg.locator(".career-card").count()
        esperado_cat = pg.evaluate("CAREERS.filter(c=>c.categoria==='Salud').length")
        check("filtro por categoría", solo_cat == esperado_cat, (solo_cat, esperado_cat))
        if pg.locator("#filtersPanel").is_hidden(): pg.click("#filtersToggle")
        pg.click("#locationChips .chip:text-is('Chaco')"); pg.wait_for_timeout(250)
        comb = pg.locator(".career-card").count()
        esperado = pg.evaluate("CAREERS.filter(c=>c.categoria==='Salud' && OVCore.ubicacionesDe(c,INSTITUCIONES).some(u=>u.provincia==='Chaco')).length")
        check("filtros combinados (categoría + provincia) dan la intersección correcta", comb == esperado and 0 < comb <= solo_cat, (comb, esperado, solo_cat))
        pg.fill("#searchInput", "enfermeria"); pg.wait_for_timeout(300)
        check("filtros + búsqueda siguen combinándose", pg.locator(".career-card").count() <= comb)
        pg.click("#clearFilters"); pg.wait_for_timeout(300)
        check("«Limpiar filtros» restablece todo", int(pg.get_attribute("#careersGrid", "data-total-filtered") or "0") == pg.evaluate("CAREERS.length") and pg.locator(".career-card").count() == min(24, pg.evaluate("CAREERS.length")) and pg.input_value("#searchInput") == "")

        # --- asistente: flujo completo
        pg.click("#ovAssistant >> text=Empezar")
        pg.check("input[value=tecnologia]"); pg.check("input[value=ayudar]", force=True) if False else None
        check("asistente muestra pregunta 1", "Pregunta 1 de" in pg.inner_text("#ovAssistant"))
        pg.click("#ovAssistant >> text=Siguiente")
        check("asistente avanza a pregunta 2", "Pregunta 2 de" in pg.inner_text("#ovAssistant"))
        pg.click("#ovAssistant >> text=← Atrás")
        check("asistente retrocede y conserva la respuesta", pg.locator("input[value=tecnologia]").is_checked())
        pg.click("#ovAssistant >> text=Omitir")
        check("omitir borra la respuesta de esa pregunta", pg.evaluate("OVAssistant.getAnswers().intereses===undefined"))
        pg.click("#ovAssistant >> text=← Atrás")
        pg.check("input[value=tecnologia]")
        for _ in range(12):
            if pg.locator("#ovAssistant >> text=Ver mis recomendaciones").count(): break
            pg.click("#ovAssistant >> text=Siguiente")
        pg.click("#ovAssistant >> text=Ver mis recomendaciones")
        pg.wait_for_selector(".ov-result")
        cards = pg.locator(".ov-result").count()
        check("asistente da entre 1 y 5 recomendaciones", 1 <= cards <= 5, cards)
        check("cada recomendación explica el motivo", pg.locator(".ov-result h4", has_text="Por qué te la sugerimos").count() == cards)
        first_id = pg.evaluate("document.querySelector('.ov-result h3').id.replace('ovr-','')")
        pg.click(".ov-result >> nth=0 >> text=Guardar en favoritos")
        check("favorito desde el asistente actualiza el estado", pg.evaluate(f"OV.isFavorite('{first_id}')"))
        pg.click(".ov-result >> nth=0 >> text=Agregar al comparador")
        check("comparador desde el asistente", pg.evaluate(f"OV.isInCompare('{first_id}')"))
        pg.click(".ov-result >> nth=0 >> text=Agregar a mi plan")
        check("plan recibe la carrera", pg.evaluate(f"OVPlan.getPlan().carreras.includes('{first_id}')"))
        pg.click(".ov-result >> nth=0 >> text=Ver ficha completa"); pg.wait_for_timeout(500)
        check("ficha existente se abre desde el asistente", pg.locator("#detailOverlay.open, #detailOverlay[aria-hidden=false]").count() >= 1 or pg.locator("#detailContent h2, #detailContent h1").count() >= 1)
        pg.click("#closeDetail"); pg.wait_for_timeout(300)

        # --- persistencia de respuestas
        pg.reload(); pg.wait_for_timeout(900)
        check("las respuestas del asistente sobreviven a recargar", pg.evaluate("OVAssistant.getAnswers().intereses?.includes('tecnologia')"))
        check("favoritos sobreviven a recargar", pg.evaluate(f"OV.isFavorite('{first_id}')"))

        # --- perfil sin respuestas útiles
        pg.evaluate("localStorage.removeItem('ov-asistente-v1')"); pg.reload(); pg.wait_for_timeout(700)
        pg.click("#ovAssistant >> text=Empezar")
        for _ in range(12):
            if pg.locator("#ovAssistant >> text=Ver mis recomendaciones").count(): break
            pg.click("#ovAssistant >> text=Omitir")
        pg.click("#ovAssistant >> text=Ver mis recomendaciones")
        check("sin respuestas: avisa que faltan datos y no inventa", pg.locator(".ov-result").count() == 0 and "no hay información suficiente" in pg.inner_text("#ovAssistant").lower())

        # --- test vocacional existente: cálculo RIASEC (R=3 en sus 4 preguntas, resto 0)
        pg.evaluate("localStorage.removeItem(OV_TEST_STORAGE_KEY)"); pg.reload(); pg.wait_for_timeout(700)
        pg.click("#vtStartBtn")
        for i in range(24):
            pg.click(f".vt-option-btn[data-value='{3 if i % 6 == 0 else 0}']"); pg.wait_for_timeout(300)  # avanza solo tras ~220 ms
        pg.click("#vtSeeResultBtn"); pg.wait_for_selector(".vt-career-card")
        guardado = pg.evaluate("JSON.parse(localStorage.getItem(OV_TEST_STORAGE_KEY))")
        check("RIASEC: puntajes calculados correctamente", guardado["scores"] == {"R": 12, "I": 0, "A": 0, "S": 0, "E": 0, "C": 0}, guardado["scores"])
        check("RIASEC: la dimensión principal es R", guardado["topDims"][0] in ("R", {"dim": "R"}) or "R" in str(guardado["topDims"][0]))
        check("RIASEC: el resultado se guarda con recomendaciones", len(guardado["recommendedIds"]) >= 1)
        pg.reload(); pg.wait_for_timeout(700)
        check("RIASEC: «Ver mi último resultado» disponible tras recargar", pg.locator("#vtViewLastBtn").count() == 1)

        # --- comparador mejorado
        pg.evaluate("localStorage.removeItem('ov-compare')"); pg.reload(); pg.wait_for_timeout(700)
        ids = pg.evaluate("['licenciatura-en-psicologia','contador-publico','ingenieria-en-sistemas-de-informacion'].filter(i=>CAREERS.some(c=>c.id===i))")
        for i in ids: pg.evaluate(f"OV.toggleCompare('{i}')")
        check("comparador: agregar 3 carreras", pg.evaluate("OV.getCompare().length") == len(ids))
        pg.evaluate("OV.toggleCompare('abogacia')")
        check("comparador: límite de 3", pg.evaluate("OV.getCompare().length") == 3)
        pg.evaluate("OV.openCompare()"); pg.wait_for_selector("#compareTable")
        txt = pg.inner_text("#compareTable")
        for fila in ["Requisitos de ingreso", "Costo (arancel)", "Ventajas a considerar", "Dificultades a considerar", "Sitio oficial"]:
            check(f"comparador muestra «{fila}»", fila in txt)
        check("comparador marca filas que difieren", pg.locator(".compare-diff-badge").count() > 0)
        pg.check("#compareOnlyDiff")
        check("«solo diferencias» oculta filas iguales", pg.locator("#compareTable.hide-same").count() == 1)
        check("enlaces oficiales seguros", pg.evaluate("[...document.querySelectorAll('#compareTable a')].every(a=>a.rel.includes('noopener')&&a.target==='_blank')"))
        pg.click(".compare-remove-btn >> nth=0"); pg.wait_for_timeout(200)
        check("comparador: quitar una carrera", pg.evaluate("OV.getCompare().length") == 2)
        pg.keyboard.press("Escape")
        # sin desborde horizontal en móvil
        check("sin scroll horizontal en móvil", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), pg.evaluate("document.documentElement.scrollWidth"))

        # --- plan
        pg.evaluate("localStorage.removeItem('ov-plan-v1')"); pg.reload(); pg.wait_for_timeout(800)
        pg.fill("#ovPlanCareerInput", "Carrera que no existe"); pg.click("#ovPlan >> text=Agregar >> nth=0")
        check("plan valida carrera inexistente", "No encontramos" in pg.inner_text("#ovPlanCareerErr"))
        pg.fill("#ovPlanCareerInput", "Farmacia"); pg.click("#ovPlan >> button:has-text('Agregar') >> nth=0")
        check("plan agrega carrera por nombre", pg.evaluate("OVPlan.getPlan().carreras.includes('farmacia')"))
        check("plan lista institución con enlace oficial", pg.locator("#ovPlan a[href^='http']").count() >= 1)
        check("plan advierte que no hay fechas inventadas", "No cargamos fechas" in pg.inner_text("#ovPlan"))
        pg.evaluate("document.querySelectorAll('#ovPlan input[id^=ovB-]').forEach((c,i)=>{ if(i<2 && !c.checked) c.click(); })"); pg.wait_for_timeout(200)
        check("plan: las becas elegidas muestran su enlace oficial", pg.locator("#ovPlan a[href*='argentina.gob.ar'], #ovPlan a[href*='iccti.chaco.gob.ar']").count() >= 1)
        pg.check("#ovT-base-confirmar-fechas")
        check("tarea se puede marcar", pg.evaluate("OVPlan.getPlan().hechas['base-confirmar-fechas']===true"))
        pg.fill("#ovTaskInput", "Pedir turno en secretaría"); pg.keyboard.press("Enter")
        check("tarea propia se agrega", "Pedir turno en secretaría" in pg.inner_text("#ovPlan"))
        pg.fill("#ovTaskInput", "pedir turno en secretaria"); pg.keyboard.press("Enter")
        check("tarea duplicada se rechaza", "ya está en tu lista" in pg.inner_text("#ovPlan"))
        pg.fill("#ovPlanNotes", "Llamar el lunes"); pg.locator("#ovPlanNotes").blur(); pg.wait_for_timeout(200)
        pg.reload(); pg.wait_for_timeout(800)
        check("plan se recupera al recargar", pg.evaluate("OVPlan.getPlan().carreras.includes('farmacia') && OVPlan.getPlan().notas==='Llamar el lunes' && OVPlan.getPlan().hechas['base-confirmar-fechas']===true"))
        check("aviso de límites del almacenamiento local", "se pierde" in pg.inner_text("#ovPlan"))
        # impresión
        pg.emulate_media(media="print"); pg.evaluate("document.body.classList.add('print-plan')")
        vis = pg.evaluate("[...document.querySelectorAll('main > section')].filter(s=>getComputedStyle(s).display!=='none').map(s=>s.id)")
        check("impresión muestra solo el plan", vis == ["mi-plan"], vis)
        check("impresión oculta botones", pg.evaluate("[...document.querySelectorAll('#mi-plan .ov-no-print')].every(e=>getComputedStyle(e).display==='none')"))
        pg.evaluate("document.body.classList.remove('print-plan')"); pg.emulate_media(media="screen")
        # datos corruptos en localStorage no rompen la página
        pg.evaluate("localStorage.setItem('ov-plan-v1','{rota'); localStorage.setItem('ov-asistente-v1','[1,2')"); pg.reload(); pg.wait_for_timeout(800)
        check("datos locales corruptos no rompen el plan ni el asistente", pg.locator("#ovPlan .ov-plan-grid").count() == 1 and pg.locator("#ovAssistant .ov-card").count() == 1)

        # --- robustez y seguridad: datos locales hostiles o corruptos no rompen ni ejecutan código
        XSS = '<img src=x onerror="window.__xss=1">'
        pg.evaluate("""p=>{
          localStorage.setItem('ov-favorites',JSON.stringify([p,'abogacia']));
          localStorage.setItem('ov-compare',JSON.stringify([p,'abogacia']));
          localStorage.setItem('ov_test_vocacional_v4',JSON.stringify({scores:{R:p},topDims:[p],recommendedIds:[p]}));
          localStorage.setItem('ov-asistente-v1',JSON.stringify({answers:{intereses:[p],provincia:p},usarRiasec:p}));
        }""", XSS)
        errs_antes = len(errs)
        pg.goto(BASE + "#" + XSS); pg.reload(); pg.wait_for_timeout(1000)
        pg.fill("#searchInput", XSS); pg.wait_for_timeout(400); pg.fill("#searchInput", "")
        check("XSS: payloads en localStorage, hash y buscador no se ejecutan", pg.evaluate("window.__xss!==1 && document.querySelectorAll('img[onerror]').length===0"))
        check("resultado de test guardado con formato inválido se descarta sin romper", pg.locator("#vtViewLastBtn").count() == 0 and len(errs) == errs_antes, errs[errs_antes:])
        pg.evaluate("['ov-favorites','ov-compare','ov_test_vocacional_v4','ov-asistente-v1'].forEach(k=>localStorage.removeItem(k))")

        # --- CSP: un script/handler inyectado en el DOM no se ejecuta; filtros y enlaces de instituciones
        n_err = len(errs)
        pg.evaluate("""window.__csp=0; const d=document.createElement('div'); const im=document.createElement('img'); im.setAttribute('onerror','window.__csp=1'); im.src='data:image/gif;base64,AAAA'; d.appendChild(im); document.body.appendChild(d)""")
        pg.wait_for_timeout(300)
        check("CSP bloquea manejadores en línea inyectados", pg.evaluate("window.__csp") == 0)
        check("el navegador informó la violación de CSP (la protección está activa)", any("Content Security Policy" in e for e in errs[n_err:]))
        del errs[n_err:]  # esa violación es esperada: no cuenta como error de la página
        pg.goto(BASE); pg.wait_for_timeout(900)
        total_inst = pg.locator(".institucion-card").count()
        check("instituciones: se listan todas", total_inst == pg.evaluate("Object.keys(INSTITUCIONES).length"), total_inst)
        pg.select_option("#instGestionSelect", "Privada")
        priv = pg.locator(".institucion-card").count()
        check("instituciones: filtro de gestión privada", 0 < priv < total_inst, priv)
        pg.select_option("#instTipoSelect", "Fuerzas de seguridad y armadas")
        check("instituciones: filtros combinados (tipo + gestión)", pg.locator(".institucion-card").count() == 0)
        pg.select_option("#instTipoSelect", "Todos"); pg.select_option("#instGestionSelect", "Todas")
        pg.select_option("#instCiudadSelect", "Resistencia")
        check("instituciones: filtro por ciudad", 0 < pg.locator(".institucion-card").count() < total_inst)
        check("instituciones: enlace a Maps seguro y con la dirección", pg.evaluate("[...document.querySelectorAll('.institucion-maps')].every(a=>a.href.startsWith('https://www.google.com/maps/search/?api=1&query=')&&a.rel.includes('noopener')&&a.target==='_blank')"))
        pg.select_option("#instCiudadSelect", "Todas")
        # --- la ciudad depende de la provincia (no se pisan) y el control se oculta si hay una sola
        ciudad_visible = lambda: pg.evaluate("!document.querySelector('#instCiudadSelect').closest('.inst-select-wrap').hidden")
        pg.click("#institucionesProvinceChips .chip:text-is('Chaco')"); pg.wait_for_timeout(150)
        check("instituciones: con Chaco, la ciudad solo ofrece ciudades del Chaco",
              pg.eval_on_selector_all("#instCiudadSelect option", "e=>e.map(x=>x.value)") == ["Todas", "Barranqueras", "Presidencia Roque Sáenz Peña", "Resistencia"])
        pg.click("#institucionesProvinceChips .chip:text-is('Formosa')"); pg.wait_for_timeout(150)
        check("instituciones: con una provincia de una sola ciudad, el filtro de ciudad se oculta", not ciudad_visible())
        pg.click("#institucionesProvinceChips .chip:text-is('Todas')"); pg.wait_for_timeout(150)
        check("instituciones: con «Todas» las provincias, el filtro de ciudad vuelve", ciudad_visible())
        check("instituciones: los filtros extra están en fila y alineados a la izquierda",
              pg.evaluate("(()=>{const w=[...document.querySelectorAll('.inst-extra-filters .inst-select-wrap')].filter(e=>!e.hidden);const r=w.map(e=>e.getBoundingClientRect());return r.length>=2 && Math.abs(r[0].top-r[1].top)<4 && r[0].left<400})()"))
        # --- becas: campos nuevos visibles
        bt = pg.inner_text("#becasGrid")
        for etiqueta in ["Organismo responsable", "Fecha límite", "Enlace oficial", "Última verificación"]:
            check(f"becas muestran «{etiqueta}»", etiqueta in bt)
        check("becas no inventan fecha límite", "no confirmada" in bt)
        check("becas muestran el estado de las que no tienen convocatoria", bt.count("Estado:") >= 3)
        check("Manuel Belgrano muestra el monto actualizado", "187.495" in bt)

        # --- carreras de la UNaF agregadas (v1.13.3): las fichas abren sin errores ni datos rotos
        for cid in ["tecnicatura-universitaria-en-analisis-y-diseno-de-software-unaf", "tecnicatura-en-agronegocios-unaf",
                    "licenciatura-en-comercio-exterior-unne", "ingenieria-forestal-unse", "ingenieria-zootecnista"]:
            pg.goto(BASE); pg.wait_for_timeout(700)
            pg.evaluate(f"OV.openDetail('{cid}')"); pg.wait_for_timeout(500)
            tx = pg.inner_text("#detailContent")
            check(f"ficha UNaF «{cid[:40]}» muestra Formosa y no tiene datos rotos", "Formosa" in tx and not any(w in tx for w in ["undefined", "null", "NaN"]))
        pg.goto(BASE); pg.wait_for_timeout(700)
        pg.fill("#searchInput", "agronegocios"); pg.wait_for_timeout(300)
        check("la búsqueda encuentra la Tecnicatura en Agronegocios", pg.locator(".career-card").count() >= 1)
        pg.fill("#searchInput", "")

        # --- sugerencias
        pg.click("#ovSuggest >> text=Copiar reporte")
        check("formulario valida campos vacíos", "Indicá a qué carrera" in pg.inner_text("#ovSuggest") and pg.locator("#ovS-sobre[aria-invalid=true]").count() == 1)
        pg.fill("#ovS-sobre", "Farmacia"); pg.fill("#ovS-dato", "La duración figura mal"); pg.fill("#ovS-correccion", "Son 5 años"); pg.fill("#ovS-fuente", "no es url")
        pg.click("#ovSuggest >> text=Descargar")
        check("formulario valida el enlace de fuente", "http" in pg.inner_text("#ovS-fuente-err"))
        pg.fill("#ovS-fuente", "https://uncaus.edu.ar")
        with pg.expect_download() as dl:
            pg.click("#ovSuggest >> text=Descargar")
        path = dl.value.path()
        body = open(path, encoding="utf-8").read()
        check("descarga contiene el reporte", "Farmacia" in body and "Son 5 años" in body)
        st = pg.inner_text(".ov-status").lower()
        check("nunca afirma que se envió", "todavía no se envió" in st and "enviado correctamente" not in st)

        # --- teclado: la navegación llega a los enlaces principales
        pg.goto(BASE); pg.wait_for_timeout(800)
        pg.keyboard.press("Tab")
        check("primer Tab enfoca un elemento interactivo", pg.evaluate("document.activeElement && document.activeElement !== document.body"))

        # --- escritorio
        pg.set_viewport_size({"width": 1280, "height": 900}); pg.goto(BASE); pg.wait_for_timeout(800)
        check("sin scroll horizontal en escritorio", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))

        # --- PWA
        ctx2 = b.new_context(viewport={"width": 390, "height": 800})
        pg2 = ctx2.new_page(); pg2.goto(BASE); pg2.wait_for_timeout(2500)
        sw = pg2.evaluate("navigator.serviceWorker.getRegistration().then(r=>r?r.scope:null)")
        check("service worker registrado en el subdirectorio", sw == BASE, sw)
        files = pg2.evaluate("caches.keys().then(async ks=>{const c=await caches.open(ks[0]);return (await c.keys()).map(r=>new URL(r.url).pathname)})")
        for must in ["ov-core.js", "assistant.js", "plan.js", "suggest.js", "ov-tools.css", "index.html"]:
            check(f"PWA precachea {must}", any(f.endswith("/" + must) for f in files), files)
        ctx2.set_offline(True); pg2.reload(); pg2.wait_for_timeout(1500)
        check("funciona sin conexión (catálogo y asistente)", int(pg2.get_attribute("#careersGrid", "data-total-filtered") or "0") > 100 and pg2.locator(".career-card").count() >= 24 and pg2.locator("#ovAssistant .ov-card").count() == 1)

        check("sin errores de consola/JS", not errs, errs[:5])
        check("sin recursos locales rotos (404)", not [x for x in bad if "localhost" in x], bad[:5])
        b.close()

try:
    run()
finally:
    httpd.shutdown(); shutil.rmtree(tmp, ignore_errors=True)

fallos = [r for r in results if not r[1]]
print(f"\n{len(results)-len(fallos)}/{len(results)} comprobaciones aprobadas")
sys.exit(1 if fallos else 0)
