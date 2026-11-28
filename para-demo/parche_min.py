import sys
f=sys.argv[1]; s=open(f,encoding='utf8').read()
def rep(old,new,n=1):
    global s
    c=s.count(old)
    if c!=n: raise SystemExit(f'esperaba {n} encontré {c}: {old[:60]}')
    s=s.replace(old,new)
rep('fetch("./bk-"+t+".bin.gz").then(r=>{if(!r.ok)throw new Error("sin bk");return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();})',
    'fetch("./bk-"+t+".bin.gz").then(r=>{if(!r.ok)throw new Error("sin bk");const B=window.__bk={got:0,tot:+(r.headers.get("content-length")||0),fin:0};const cuenta=new TransformStream({transform(c,k){B.got+=c.byteLength;k.enqueue(c);}});return new Response(r.body.pipeThrough(cuenta).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();})')
rep(']).then(a=>({man:a[0],buf:a[1]})).catch(()=>null);}',
    ']).then(a=>{if(window.__bk)window.__bk.fin=1;return{man:a[0],buf:a[1]};}).catch(()=>{window.__bk={got:0,tot:0,fin:1};return null;});}')
rep('const IS_PHONE=IS_TOUCH_DEVICE||IS_MOBILE_VIEW;',
    'const IS_PHONE=IS_TOUCH_DEVICE||IS_MOBILE_VIEW;try{if(typeof OBJECTS!=="undefined"&&!/[?&]q=/.test(window.location.search))bakedSvgGeo("",IS_PHONE);}catch(e){}')
rep('const sg=(L.progress|0)+"|"+(window.__wbPend||0)+"|"+(window.__wbStarted||0)+"|"+Math.round((window.__wbWarmP||0)*20);',
    'const BK=window.__bk;const sg=(L.progress|0)+"|"+(window.__wbPend||0)+"|"+(window.__wbStarted||0)+"|"+Math.round((window.__wbWarmP||0)*20)+"|"+(BK?Math.round(BK.got/65536)+"/"+BK.fin:"-");')
rep('target=target*0.6+40*Math.min(1,bf);',
    'if(BK&&!BK.fin)target=target*0.5+50*(BK.tot>0?Math.min(1,BK.got/BK.tot):0);target=target*0.6+40*Math.min(1,bf);')
open(f,'w',encoding='utf8').write(s);print('ok',f)
