"""Admin: botón «3D de las demos» que abre el editor en modo base. uso: python3 parche_base_admin.py admin/index.html"""
import sys
f = sys.argv[1]; s = open(f, encoding='utf8').read()
if 'editor.html?base=1' in s: raise SystemExit('ya estaba aplicado')
def rep(old, new):
    global s
    c = s.count(old)
    if c != 1: raise SystemExit(f'esperaba 1 y encontré {c}: {old[:70]}')
    s = s.replace(old, new)
rep("h('button',{class:'btn sm line',onclick:ajustes},'Ajustes')",
    "h('a',{class:'btn sm line',href:'../editor.html?base=1&tema=borrar#t='+encodeURIComponent(token),title:'Editar el 3D que usan todas las demos'},'3D de las demos'),h('button',{class:'btn sm line',onclick:ajustes},'Ajustes')")
rep("var EDQ='';try{var _e=new URLSearchParams(location.search).get('ed')||'';if(/^[a-z0-9][a-z0-9-]{2,29}$/.test(_e.toLowerCase()))",
    "var EDQ='';try{var _e=new URLSearchParams(location.search).get('ed')||'';if(_e==='__base'||/^[a-z0-9][a-z0-9-]{2,29}$/.test(_e.toLowerCase()))")
rep("function irEditor(){if(!EDQ||!token)return false;try{sessionStorage.removeItem('tw-ed')}catch(e){}location.replace(",
    "function irEditor(){if(!EDQ||!token)return false;try{sessionStorage.removeItem('tw-ed')}catch(e){}if(EDQ==='__base'){location.replace('../editor.html?base=1&tema=borrar#t='+encodeURIComponent(token));return true}location.replace(")
open(f, 'w', encoding='utf8').write(s); print('ok', f)
