
/* ───────────── Bocetos con IA (OpenAI) ─────────────
   La clave queda guardada solo en la fábrica (nunca se devuelve). Los pedidos van en segundo plano (background) y se consultan hasta que terminan,
   así no corta por tiempo. Cada imagen terminada queda guardada en Drive (carpeta tuweeb-bocetos). */
var IA_CARP = (String(CARPETA).indexOf('PRUEBA') === 0 ? 'PRUEBA - ' : '') + 'tuweeb-bocetos';
function iaKey_() { var k = PropertiesService.getScriptProperties().getProperty('openaiKey'); if (!k) throw new Error('Falta la clave de OpenAI: pegala una vez en Bocetos.'); return k; }
function iaClave_(b) {
  var k = String(b.clave || '').trim();
  if (!/^sk-[A-Za-z0-9_\-]{20,300}$/.test(k)) return { ok: false, mensaje: 'Esa clave no parece de OpenAI (empieza con sk-).' };
  var r = UrlFetchApp.fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + k }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, mensaje: 'OpenAI no aceptó esa clave (' + r.getResponseCode() + ').' };
  PropertiesService.getScriptProperties().setProperty('openaiKey', k); return { ok: true, data: { configurada: true } };
}
function iaPedir_(b) {
  var body; try { body = JSON.parse(String(b.body || '')); } catch (e) { return { ok: false, mensaje: 'Pedido inválido.' }; }
  body.background = true; body.store = true;
  var r = UrlFetchApp.fetch('https://api.openai.com/v1/responses', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + iaKey_() }, payload: JSON.stringify(body), muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (r.getResponseCode() >= 300) return { ok: false, mensaje: (j.error && j.error.message) || ('OpenAI ' + r.getResponseCode()) };
  return { ok: true, data: { id: j.id, status: j.status } };
}
function iaVer_(b) {
  var id = String(b.id || ''); if (!/^resp_[A-Za-z0-9]+$/.test(id)) return { ok: false, mensaje: 'Pedido inválido.' };
  var r = UrlFetchApp.fetch('https://api.openai.com/v1/responses/' + id, { headers: { Authorization: 'Bearer ' + iaKey_() }, muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (r.getResponseCode() >= 300) return { ok: false, mensaje: (j.error && j.error.message) || ('OpenAI ' + r.getResponseCode()) };
  if (j.status === 'queued' || j.status === 'in_progress') return { ok: true, data: { id: id, status: j.status } };
  if (j.status !== 'completed') return { ok: false, mensaje: 'OpenAI no pudo terminar (' + j.status + (j.error && j.error.message ? ': ' + j.error.message : '') + ').' };
  var out = [], arch = null;
  (j.output || []).forEach(function (it) {
    if (it.type === 'message') out.push(it);
    if (it.type === 'image_generation_call' && it.result) {
      var nom = 'boceto-' + Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyyMMdd-HHmmss') + '.png';
      try { var f = carp_(IA_CARP).createFile(Utilities.newBlob(Utilities.base64Decode(it.result), 'image/png', nom)); arch = { id: f.getId(), nombre: nom }; } catch (e) {}
      out.push({ type: 'image_generation_call', result: it.result });
    }
  });
  return { ok: true, data: { id: id, status: 'completed', output: out, usage: j.usage || null, archivo: arch } };
}
