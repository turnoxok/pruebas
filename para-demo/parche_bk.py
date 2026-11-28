# Arreglo "se clava en 59": la descarga de las piezas armadas (bk-*.bin.gz) cuenta en el contador,
# arranca desde el primer momento y no se toma como "carga estancada" mientras avanza.
import sys, re
def esc(x, html):  # el template del editor está escapado como HTML
    return x.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;') if html else x
def rep(s, old, new, n_esperado, nombre):
    c = s.count(old)
    if c != n_esperado: raise SystemExit(f'{nombre}: esperaba {n_esperado} y encontré {c}')
    return s.replace(old, new)

def legible(s, html):
    # 1) descarga con contador de bytes
    old = 'fetch("./bk-" + t + ".bin.gz").then((r) => { if (!r.ok) throw new Error("sin bk"); return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }),'
    new = ('fetch("./bk-" + t + ".bin.gz").then((r) => { if (!r.ok) throw new Error("sin bk"); const B = (window.__bk = { got: 0, tot: +(r.headers.get("content-length") || 0), fin: 0 }); '
           'const cuenta = new TransformStream({ transform(c, k) { B.got += c.byteLength; k.enqueue(c); } }); '
           'return new Response(r.body.pipeThrough(cuenta).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }),')
    s = rep(s, esc(old,html), esc(new,html), 1, 'fetch bk')
    old = ']).then((a) => ({ man: a[0], buf: a[1] })).catch(() => null);'
    new = ']).then((a) => { if (window.__bk) window.__bk.fin = 1; return { man: a[0], buf: a[1] }; }).catch(() => { window.__bk = { got: 0, tot: 0, fin: 1 }; return null; });'
    s = rep(s, esc(old,html), esc(new,html), 1, 'fin bk')
    # 2) arranca la descarga apenas se sabe si es celular (no espera a que se monte la escena)
    old = 'const IS_PHONE = IS_TOUCH_DEVICE || IS_MOBILE_VIEW;'
    new = old + '\n/* Las piezas 3D ya armadas (bk-*) se empiezan a bajar ya, en paralelo con todo lo demás (antes esperaban a que se montara la escena y el contador se clavaba en 59). */\ntry { if (typeof OBJECTS !== "undefined" && !/[?&]q=/.test(window.location.search)) bakedSvgGeo("", IS_PHONE); } catch (e) {}'
    s = rep(s, esc(old,html), esc(new,html), 1 if html else None, 'prefetch') if html else s
    return s

def loader(s, html, n):
    old = 'const sg = (L.progress | 0) + "|" + (window.__wbPend || 0) + "|" + (window.__wbStarted || 0) + "|" + Math.round((window.__wbWarmP || 0) * 20);'
    new = 'const BK = window.__bk; const sg = (L.progress | 0) + "|" + (window.__wbPend || 0) + "|" + (window.__wbStarted || 0) + "|" + Math.round((window.__wbWarmP || 0) * 20) + "|" + (BK ? Math.round(BK.got / 65536) + "/" + BK.fin : "-");'
    s = rep(s, esc(old,html), esc(new,html), n, 'sig')
    old = 'target = target * 0.6 + 40 * Math.min(1, bf);'
    new = ('/* la descarga de las piezas 3D ya armadas también es descarga: mitad modelos, mitad piezas (con sus bytes reales) */\n'
           '        if (BK && !BK.fin) target = target * 0.5 + 50 * (BK.tot > 0 ? Math.min(1, BK.got / BK.tot) : 0);\n'
           '        target = target * 0.6 + 40 * Math.min(1, bf);')
    s = rep(s, esc(old,html), esc(new,html), n, 'target')
    return s

f = sys.argv[1]; s = open(f, encoding='utf8').read()
if f.endswith('editor.html'):
    a, b = s.find('<textarea id="tpl-source"'), s.find('</textarea>', s.find('<textarea id="tpl-source"'))
    tpl = s[a:b]
    tpl = legible(tpl, True); tpl = loader(tpl, True, 1)
    resto = loader(s[b:], False, 1)   # la copia que usa el editor para su vista previa
    s = s[:a] + tpl + resto
else:
    raise SystemExit('usar parche_min.py para index.html')
open(f, 'w', encoding='utf8').write(s); print('ok', f)
