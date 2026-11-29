"""Editor: modo "3D de las demos" (?base=1). Guardar la base (no cambia nada público), publicarla en todas las demos con controles, y volver a la anterior.
uso: python3 parche_base_editor.py editor.html"""
import sys, re
f = sys.argv[1]; s = open(f, encoding='utf8').read()
if 'BASE_CTX' in s: raise SystemExit('ya estaba aplicado')
a = s.find('<textarea id="tpl-source"'); b = s.find('</textarea>', a)
pre, tpl, post = s[:a], s[a:b], s[b:]
def rep(txt, old, new, nombre):
    c = txt.count(old)
    if c != 1: raise SystemExit(f'{nombre}: esperaba 1 y encontré {c}')
    return txt.replace(old, new)
api = re.search(r'return t \? \{ id: d, api: "([^"]+)" \} : null;', post).group(1)
# 1) contexto del modo base
old = 'const AUTO_KEY = FICHA_CTX ? "weeb-autosave:" + FICHA_CTX.id : "weeb-autosave";'
new = '''/* Modo "3D de las demos" (editor.html?base=1, se entra desde el admin): se edita la base que usan todas las demos.
   "Guardar base" no cambia nada de lo que ven los salones. "Publicar en las demos" actualiza todas, con controles y respaldo para volver atrás. */
const BASE_CTX = (() => {
  try {
    if (FICHA_CTX || !/[?&]base=1(&|$)/.test(location.search)) return null;
    let t = ""; const m = /[#&]t=([^&]+)/.exec(location.hash);
    if (m) { t = decodeURIComponent(m[1]); try { sessionStorage.setItem("tuweeb_admin_token", t); } catch (e) {} history.replaceState(null, "", location.pathname + location.search); }
    else { try { t = sessionStorage.getItem("tuweeb_admin_token") || ""; } catch (e) {} }
    if (!t) { location.replace("admin/?ed=__base"); return null; }
    return { api: "%s" };
  } catch (e) { return null; }
})();
const baseLlamar = (accion, datos) => fetch(BASE_CTX.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action: accion, token: sessionStorage.getItem("tuweeb_admin_token") || "" }, datos || {})) })
  .then((r) => r.json()).then((j) => { if (j && j.sesion) throw new Error("Tu sesión del admin venció. Entrá de nuevo al admin y volvé a abrir el editor."); if (!j || !j.ok) throw new Error((j && j.mensaje) || "No se pudo."); return j.data; });
/* Lo que se ve al compartir una demo por WhatsApp: siempre el de tuweeb, nunca el de un salón. */
const SEO_DEMOS = { title: "tuweeb — Mirá cómo quedaría la web de tu salón en 3D", description: "Demo de web 3D con reservas online e invitaciones para salones de fiestas. Tocá el link y recorré el salón desde tu celular.", url: "https://demo.tuweeb.com/", image: "https://demo.tuweeb.com/assets/og-demo.jpg", imageW: "1200", imageH: "630", imageAlt: "", siteName: "tuweeb", jsonld: false };
const AUTO_KEY = FICHA_CTX ? "weeb-autosave:" + FICHA_CTX.id : BASE_CTX ? "weeb-autosave:_base" : "weeb-autosave";''' % api
post = rep(post, old, new, 'contexto')
# 2) carga de la base guardada + acciones
old = '  const [fichaGuardando, setFichaGuardando] = useState(false);'
new = '''  /* Modo base: si hay una base guardada (aunque todavía no esté publicada), se abre esa. */
  useEffect(() => {
    if (!BASE_CTX) return;
    baseLlamar("adminBaseLeer").then((d) => {
      if (d && d.existe && d.texto) { restoreProjectState(JSON.parse(d.texto)); setProjectLoaded(true); setTimeout(() => setProjectLoaded(false), 2500); showMsg("Se abrió la base guardada de las demos" + (d.publicada ? "" : " (todavía sin publicar)")); }
      else showMsg("Es el 3D que hoy tienen las demos. «Guardar» no cambia nada; «Publicar» actualiza todas las demos; «Volver» las deja como estaban antes de la última publicación.");
    }).catch((e) => showMsg(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [baseOcupado, setBaseOcupado] = useState("");
  const baseControlar = (snap) => {
    if (window.TEMA && window.TEMA.demo) return "El editor quedó con el logo y los colores de una demo («" + (window.TEMA.nombre || window.TEMA.demo.nombre || "un salón") + "»). Cerrá esta pestaña y entrá de nuevo desde el admin con «3D de las demos».";
    if (!(snap.objects || []).some((o) => o && /logo-slogan[.]svg/.test(o.url || ""))) return "Falta el logo de la plantilla (logo-slogan.svg): es el lugar donde va el logo de cada salón. Volvé a ponerlo antes de guardar.";
    return "";
  };
  const baseGuardar = () => {
    if (baseOcupado) return;
    const snap = buildProjectSnapshot(), err = baseControlar(snap); if (err) { showMsg(err); return; }
    setBaseOcupado("guardar");
    baseLlamar("adminBaseGuardar", { texto: JSON.stringify(snap) })
      .then(() => showMsg("Base guardada. Las demos todavía no cambian: cuando quieras, «Publicar»."))
      .catch((e) => showMsg(e.message)).then(() => setBaseOcupado(""));
  };
  const basePublicar = () => {
    if (baseOcupado) return;
    const snap = buildProjectSnapshot(), err = baseControlar(snap); if (err) { showMsg(err); return; }
    if (!window.confirm("¿Publicar este 3D en TODAS las demos?\\n\\nLas que los salones ya tienen abiertas cambian en uno o dos minutos. Queda la versión anterior para volver atrás.")) return;
    let index;
    try { index = temaPostExport(buildFullHtml(boneCode, scenesCode, movementCode, scrollLengthCode, objectsCode, modelUrlCode, postFxCode, charTransformCode, trailCode, reflectionCode, loaderCode, loaderCss, extrasCode, generateSeoPack({ ...seo, ...SEO_DEMOS }, dock, objects, sections, menu, fab), sectionsCode)); }
    catch (e) { showMsg("No pude armar el sitio: " + e.message); return; }
    setBaseOcupado("publicar"); showMsg("Publicando en las demos… puede tardar un minuto");
    baseLlamar("adminBasePublicar", { index, proyecto: JSON.stringify(snap) })
      .then(() => showMsg("Publicado. En uno o dos minutos se ve en todas las demos."))
      .catch((e) => showMsg(e.message)).then(() => setBaseOcupado(""));
  };
  const baseVolver = () => {
    if (baseOcupado) return;
    if (!window.confirm("¿Volver las demos a la versión publicada anterior?")) return;
    setBaseOcupado("volver");
    baseLlamar("adminBaseVolver")
      .then((d) => showMsg("Listo: las demos vuelven a la versión del " + ((d && d.fecha) || "respaldo anterior") + ". En uno o dos minutos se ve."))
      .catch((e) => showMsg(e.message)).then(() => setBaseOcupado(""));
  };
  const [fichaGuardando, setFichaGuardando] = useState(false);'''
post = rep(post, old, new, 'acciones')
# 3) botones
old = '            {FICHA_CTX && <button className="ibtn acc"'
new = '''            {BASE_CTX && <button className="ibtn acc" style={{ width: "auto", padding: "0 8px", fontSize: 12, fontWeight: 600 }} title="Guardar base: guarda este 3D como base de las demos (no cambia nada de lo que ven los salones)" disabled={!!baseOcupado} onClick={baseGuardar}>{baseOcupado === "guardar" ? "…" : "Guardar"}</button>}
            {BASE_CTX && <button className="ibtn acc" style={{ width: "auto", padding: "0 8px", fontSize: 12, fontWeight: 600 }} title="Publicar en las demos: actualiza todas las demos con este 3D" disabled={!!baseOcupado} onClick={basePublicar}>{baseOcupado === "publicar" ? "…" : "Publicar"}</button>}
            {BASE_CTX && <button className="ibtn" style={{ width: "auto", padding: "0 8px", fontSize: 12 }} title="Volver a la anterior: vuelve las demos a la versión publicada anterior" disabled={!!baseOcupado} onClick={baseVolver}>{baseOcupado === "volver" ? "…" : "Volver"}</button>}
            {FICHA_CTX && <button className="ibtn acc"'''
c = post.count(old)
if c < 1: raise SystemExit('botones: no encontré el lugar')
post = post.replace(old, new, 1)
# 4) si los botones no entran en el ancho, pasan a una segunda fila (nunca quedan cortados)
old = '          <div className="topbar">\n            <span className="brand">WEEB<b>/</b>SCENE</span>'
new = '          <div className="topbar" style={BASE_CTX || FICHA_CTX ? { flexWrap: "wrap", rowGap: 6 } : undefined}>\n            <span className="brand">WEEB<b>/</b>SCENE</span>'
post = rep(post, old, new, 'barra')
open(f, 'w', encoding='utf8').write(pre + tpl + post); print('ok', f)
