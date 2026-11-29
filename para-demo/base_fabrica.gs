
/* ───────────── 3D de las demos (la base que usan todas) ─────────────
   Guardar base: queda en Drive (tuweeb-proyectos3d/_base-demos.json, con la anterior). No cambia nada público.
   Publicar en las demos: sube index.html y la base dentro de editor.html al sitio de las demos, dejando un respaldo (etiqueta base-antes-…).
   Volver a la anterior: vuelve index.html y editor.html al último respaldo. */
var BASE_ARCH = '_base-demos';
function baseRepo_() { var m = /github\.io\/([^\/]+)\//.exec(SITIO); return m ? m[1] : 'demo'; }
function baseControl_(texto) {
  var j; try { j = JSON.parse(String(texto || '')); } catch (e) { return 'Ese archivo no es un proyecto del editor.'; }
  if (!j || j.kind !== 'weeb-scroll-project') return 'Ese archivo no es un proyecto del editor.';
  if (!(j.objects || []).some(function (o) { return o && /logo-slogan[.]svg/.test(String(o.url || '')); })) return 'Falta el logo de la plantilla (logo-slogan.svg): es el lugar donde va el logo de cada salón.';
  if (String(texto).length > MAX_P3D) return 'El 3D es muy pesado (máximo 9 MB).';
  return '';
}
function baseLeer_() {
  var it = carp_(CARP_P3D).getFilesByName(BASE_ARCH + '.json'); if (!it.hasNext()) return { ok: true, data: { existe: false } };
  var f = it.next(), pub = PropertiesService.getScriptProperties().getProperty('basePublicada') || '';
  return { ok: true, data: { existe: true, texto: f.getBlob().getDataAsString(), fecha: f.getLastUpdated().toISOString(), publicada: pub === f.getId() } };
}
function baseGuardar_(texto) {
  var err = baseControl_(texto); if (err) return { ok: false, mensaje: err };
  var lock = LockService.getScriptLock(); lock.waitLock(20000); var nf;
  try {
    var d = carp_(CARP_P3D), it = d.getFilesByName(BASE_ARCH + '.json'), pv = d.getFilesByName(BASE_ARCH + '.anterior.json');
    if (it.hasNext()) { var f = it.next(); while (pv.hasNext()) pv.next().setTrashed(true); f.setName(BASE_ARCH + '.anterior.json'); }
    nf = d.createFile(BASE_ARCH + '.json', String(texto), MimeType.PLAIN_TEXT);
  } finally { lock.releaseLock(); }
  return { ok: true, data: { id: nf.getId() } };
}
function baseGh_() {
  var gp = PropertiesService.getScriptProperties(), dueno = gp.getProperty('ghUser');
  if (!gp.getProperty('ghToken') || !dueno) throw new Error('Primero conectá GitHub en Ajustes.');
  return '/repos/' + dueno + '/' + baseRepo_();
}
function baseLeerArchivo_(R, treeSha, path) {
  var tr = gh_('GET', R + '/git/trees/' + treeSha + '?recursive=1'); if (tr.code !== 200 || !tr.json || tr.json.truncated) throw new Error('No pude leer los archivos del sitio de las demos.');
  var it = tr.json.tree.filter(function (x) { return x.path === path && x.type === 'blob'; })[0]; if (!it) throw new Error('Al sitio de las demos le falta ' + path + '.');
  var g = gh_('GET', R + '/git/blobs/' + it.sha); if (g.code !== 200) throw new Error('No pude leer ' + path + '.');
  return { sha: it.sha, texto: Utilities.newBlob(Utilities.base64Decode(g.json.content.replace(/\n/g, ''))).getDataAsString() };
}
function baseCommit_(R, sha0, tree0, cambios, mensaje) {
  var tn = gh_('POST', R + '/git/trees', { base_tree: tree0, tree: cambios }); if (tn.code !== 201) throw new Error('No pude armar la publicación (' + tn.code + ').');
  var cm = gh_('POST', R + '/git/commits', { message: mensaje, tree: tn.json.sha, parents: [sha0] }); if (cm.code !== 201) throw new Error('No pude guardar la publicación.');
  var up = gh_('PATCH', R + '/git/refs/heads/main', { sha: cm.json.sha, force: false }); if (up.code !== 200) throw new Error('No pude publicar (' + up.code + ').');
}
function basePublicar_(b) {
  var idx = String(b.index || ''), proy = String(b.proyecto || '');
  var err = baseControl_(proy); if (err) return { ok: false, mensaje: err + ' No se publicó nada.' };
  if (idx.length < 20000 || idx.length > 20 * 1024 * 1024 || !/^\s*<!doctype html/i.test(idx) || !/<\/html>\s*$/i.test(idx)) return { ok: false, mensaje: 'El sitio generado no es válido. No se publicó nada.' };
  if (idx.indexOf('tema.js') < 0) return { ok: false, mensaje: 'Al sitio generado le falta tema.js (lo que pone el logo y los colores de cada salón). No se publicó nada.' };
  if (idx.indexOf('og-demo.jpg') < 0) return { ok: false, mensaje: 'La vista previa para WhatsApp no es la de tuweeb. No se publicó nada.' };
  if (/Planeta Ni[ñn]os[^<"]{0,40}<\/title>/i.test(idx)) return { ok: false, mensaje: 'El título del sitio dice Planeta Niños. No se publicó nada.' };
  var R = baseGh_();
  var ref = gh_('GET', R + '/git/ref/heads/main'); if (ref.code !== 200) return { ok: false, mensaje: 'No encuentro el sitio de las demos (' + ref.code + ').' };
  var sha0 = ref.json.object.sha, cm0 = gh_('GET', R + '/git/commits/' + sha0), tree0 = cm0.json.tree.sha;
  var ed = baseLeerArchivo_(R, tree0, 'editor.html'), rx = /(<script id="embedded-project-b64" type="text\/plain">)[^<]*(<\/script>)/;
  if (!rx.test(ed.texto)) return { ok: false, mensaje: 'El editor del sitio de las demos no tiene la forma esperada. No se publicó nada.' };
  var edNuevo = ed.texto.replace(rx, function (m, a1, c1) { return a1 + Utilities.base64Encode(Utilities.newBlob(proy).getBytes()) + c1; });
  var gd = baseGuardar_(proy); if (!gd.ok) return gd;
  var nb = function (txt) { var r = gh_('POST', R + '/git/blobs', { content: Utilities.base64Encode(Utilities.newBlob(txt).getBytes()), encoding: 'base64' }); if (r.code !== 201) throw new Error('No pude subir un archivo (' + r.code + ').'); return r.json.sha; };
  var cambios = [{ path: 'index.html', mode: '100644', type: 'blob', sha: nb(idx) }, { path: 'editor.html', mode: '100644', type: 'blob', sha: nb(edNuevo) }];
  var marca = 'base-antes-' + Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyyMMdd-HHmmss');
  var tg = gh_('POST', R + '/git/refs', { ref: 'refs/tags/' + marca, sha: sha0 }); if (tg.code !== 201) return { ok: false, mensaje: 'No pude dejar el respaldo (' + tg.code + '). No se publicó nada.' };
  baseCommit_(R, sha0, tree0, cambios, 'Nuevo 3D de las demos (desde el editor)');
  PropertiesService.getScriptProperties().setProperty('basePublicada', gd.data.id);
  return { ok: true, data: { respaldo: marca } };
}
function baseVolver_() {
  var R = baseGh_();
  var tags = gh_('GET', R + '/git/matching-refs/tags/base-antes-'); if (tags.code !== 200 || !tags.json || !tags.json.length) return { ok: false, mensaje: 'No hay una versión anterior guardada.' };
  var ult = tags.json.map(function (t) { return t.ref; }).sort().pop(), tsha = tags.json.filter(function (t) { return t.ref === ult; })[0].object.sha;
  var cmA = gh_('GET', R + '/git/commits/' + tsha); if (cmA.code !== 200) return { ok: false, mensaje: 'No pude leer la versión anterior.' };
  var ix = baseLeerArchivo_(R, cmA.json.tree.sha, 'index.html'), edA = baseLeerArchivo_(R, cmA.json.tree.sha, 'editor.html');
  var ref = gh_('GET', R + '/git/ref/heads/main'), sha0 = ref.json.object.sha, cm0 = gh_('GET', R + '/git/commits/' + sha0);
  /* del editor solo vuelve la base (lo que va adentro); el resto del editor queda como está hoy, con sus arreglos */
  var rx = /(<script id="embedded-project-b64" type="text\/plain">)([^<]*)(<\/script>)/, mA = rx.exec(edA.texto), edH = baseLeerArchivo_(R, cm0.json.tree.sha, 'editor.html');
  if (!mA || !rx.test(edH.texto)) return { ok: false, mensaje: 'El editor no tiene la forma esperada. No se cambió nada.' };
  var edNuevo = edH.texto.replace(rx, function (m, a1, c1, d1) { return a1 + mA[2] + d1; });
  var nbE = gh_('POST', R + '/git/blobs', { content: Utilities.base64Encode(Utilities.newBlob(edNuevo).getBytes()), encoding: 'base64' }); if (nbE.code !== 201) return { ok: false, mensaje: 'No pude preparar el editor (' + nbE.code + '). No se cambió nada.' };
  gh_('POST', R + '/git/refs', { ref: 'refs/tags/base-deshecho-' + Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyyMMdd-HHmmss'), sha: sha0 });
  baseCommit_(R, sha0, cm0.json.tree.sha, [{ path: 'index.html', mode: '100644', type: 'blob', sha: ix.sha }, { path: 'editor.html', mode: '100644', type: 'blob', sha: nbE.json.sha }], 'Las demos vuelven a la versión anterior');
  gh_('DELETE', R + '/git/' + ult);
  PropertiesService.getScriptProperties().deleteProperty('basePublicada');
  var m = /(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/.exec(ult);
  return { ok: true, data: { fecha: m ? m[3] + '/' + m[2] + ' ' + m[4] + ':' + m[5] : '' } };
}
