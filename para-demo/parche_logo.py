import sys,re
NUEVO_CARGA = '''/* Baja un paquete de piezas ya armadas. "cuenta": sus bytes se muestran en el contador de carga. */
function bkCargar(f, cuenta) {
  if (!BK_P[f]) {
    BK_P[f] = Promise.all([
      fetch("./bk-" + f + ".json").then((r) => { if (!r.ok) throw new Error("sin bk"); return r.json(); }),
      fetch("./bk-" + f + ".bin.gz").then((r) => { if (!r.ok) throw new Error("sin bk"); const B = { got: 0, tot: +(r.headers.get("content-length") || 0), fin: 0 }; if (cuenta) window.__bk = B; const cnt = new TransformStream({ transform(c, k) { B.got += c.byteLength; k.enqueue(c); } }); return new Response(r.body.pipeThrough(cnt).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }),
    ]).then((a) => { if (cuenta && window.__bk) window.__bk.fin = 1; return { man: a[0], buf: a[1] }; }).catch(() => { if (cuenta) window.__bk = { got: 0, tot: 0, fin: 1 }; return null; });
  }
  return BK_P[f];
}
function bakedSvgGeo(key, lite) {
  if (typeof OBJECTS === "undefined" || typeof DecompressionStream === "undefined" || !window.fetch) return Promise.resolve(null);
  const t = lite ? "lite" : "full";
  /* El logo de la plantilla va en un paquete aparte (bk-*-logo): en las demos se reemplaza por el logo del salón y no se baja.
     Sitios armados antes de este cambio no tienen ese paquete: ahí se busca en el general, como siempre. */
  const main = bkCargar(t, true);
  const fuente = /logo-slogan\\.svg/.test(key) ? bkCargar(t + "-logo", false).then((d) => (d && d.man[key] ? d : main)) : main;
  return fuente.then((d) => {'''
NUEVO_MIN = ('function bkCargar(f,cuenta){if(!BK_P[f]){BK_P[f]=Promise.all([fetch("./bk-"+f+".json").then(r=>{if(!r.ok)throw new Error("sin bk");return r.json();}),'
  'fetch("./bk-"+f+".bin.gz").then(r=>{if(!r.ok)throw new Error("sin bk");const B={got:0,tot:+(r.headers.get("content-length")||0),fin:0};if(cuenta)window.__bk=B;const cnt=new TransformStream({transform(c,k){B.got+=c.byteLength;k.enqueue(c);}});return new Response(r.body.pipeThrough(cnt).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();})])'
  '.then(a=>{if(cuenta&&window.__bk)window.__bk.fin=1;return{man:a[0],buf:a[1]};}).catch(()=>{if(cuenta)window.__bk={got:0,tot:0,fin:1};return null;});}return BK_P[f];}'
  'function bakedSvgGeo(key,lite){if(typeof OBJECTS==="undefined"||typeof DecompressionStream==="undefined"||!window.fetch)return Promise.resolve(null);const t=lite?"lite":"full";'
  'const main=bkCargar(t,true);const fuente=/logo-slogan\\.svg/.test(key)?bkCargar(t+"-logo",false).then(d=>d&&d.man[key]?d:main):main;return fuente.then(d=>{')
def esc(x): return x.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
f=sys.argv[1]; s=open(f,encoding='utf8').read()
if f.endswith('editor.html'):
    a=s.find('<textarea id="tpl-source"'); b=s.find('</textarea>',a); tpl=s[a:b]
    i=tpl.find('function bakedSvgGeo(key, lite) {'); j=tpl.find('  return BK_P[t].then((d) =&gt; {',i)
    assert i>0 and j>i, (i,j)
    j2=j+len('  return BK_P[t].then((d) =&gt; {')
    tpl=tpl[:i]+esc(NUEVO_CARGA)+tpl[j2:]
    s=s[:a]+tpl+s[b:]
else:
    i=s.find('function bakedSvgGeo(key,lite){'); j=s.find('return BK_P[t].then(d=>{',i)
    assert i>0 and j>i and j-i<1200,(i,j)
    s=s[:i]+NUEVO_MIN+s[j+len('return BK_P[t].then(d=>{'):]
open(f,'w',encoding='utf8').write(s);print('ok',f)
