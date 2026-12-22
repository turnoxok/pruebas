'use strict';
const API = window.ARVET_API || 'https://script.google.com/macros/s/AKfycbzdtNmdbLYjYTPDfJSE4dUNT7tnWCEODVZFi6JeDV9V7NseBAkp0UIntDOPNeflLtWr/exec';
const NUBE = 'https://api.cloudinary.com/v1_1/dy9zeeo5g/image/upload', PRESET = 'arvet_upload';
const $ = i => document.getElementById(i), app = $('app'), P = new URLSearchParams(location.search);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pesos = n => '$\u00a0' + Math.round(n).toLocaleString('es-AR');
const url = u => /^https:\/\/[^\s"'<>()]+$/.test(u || '') ? u : '';
// Pide a Cloudinary la foto ya achicada y liviana, del tamaño en que se muestra
const mini = (u, w, cara) => h(url(u).replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d)/, `$1${cara ? `c_fill,g_auto,h_${w},` : 'c_limit,'}w_${w},f_auto,q_auto/`));
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && /\/c_(fill|limit),/.test(i.src)) i.src = i.src.replace(/\/c_(fill|limit),[^/]+/, ''); }, true);
const dia = (f, largo) => new Date(f + 'T12:00').toLocaleDateString('es-AR', largo ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' });
const cuando = e => { const t = dia(e.fecha, 1); return t[0].toUpperCase() + t.slice(1) + (e.hora ? ', ' + e.hora + ' h' : ''); };
const guarda = (k, v) => { try { if (v === null) localStorage.removeItem(k); else if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) || ''; } catch { return ''; } };
const base = location.href.replace(/[^/]*(\?.*)?(#.*)?$/, '');
const linkEnc = s => base + 'encuentro.html?e=' + encodeURIComponent(s), linkEq = s => base + 'equipo.html?slug=' + encodeURIComponent(s);
function tel(c) { let d = String(c || '').replace(/\D/g, ''); if (String(c).trim()[0] !== '+') { d = d.replace(/^0/, ''); if (d.length === 10) d = '549' + d; } if (/^54[1-8]/.test(d)) d = '549' + d.slice(2); return d; }
const wa = (texto, cel) => 'https://wa.me/' + (cel ? tel(cel) : '') + '?text=' + encodeURIComponent(texto);
const waBtn = (t, texto, cel, k = '') => `<a class="b ${k}" target="_blank" rel="noopener" href="${h(wa(texto, cel))}">${t}</a>`;
const b = (t, a, k = '') => `<button type="button" class="b ${k}" data-a="${h(a)}">${t}</button>`;
let tm; function di(t, mal) { $('msg').textContent = t; $('msg').className = mal ? 'mal' : ''; clearTimeout(tm); tm = setTimeout(() => $('msg').textContent = '', mal ? 6000 : 3500); }

async function api(a, datos = {}) {
  let r;
  try { r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ a, ...datos }) })).json(); }
  catch { throw new Error('No hay conexión. Probá de nuevo.'); }
  if (!r.ok) { if (r.code === 'ENTRAR') guarda('arvet_pase', null); const e = new Error(r.error || 'Algo falló'); e.code = r.code; throw e; }
  return r;
}
// Muestra "un momento" en el boton mientras trabaja
async function con(btn, fn) {
  const t = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.textContent = 'Un momento...'; }
  try { return await fn(); } catch (e) { di(e.message, true); if (e.code === 'ENTRAR') location.reload(); }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = t; } }
}
const leer = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('No se pudo leer el archivo')); r.readAsDataURL(f); });
async function lienzo(f, max, fondo) {
  const i = new Image(), u = URL.createObjectURL(f); i.src = u;
  try { await i.decode(); } catch { throw new Error('Ese archivo no es una foto'); } finally { URL.revokeObjectURL(u); }
  const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (fondo) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(i, 0, 0, c.width, c.height); return c;
}
async function achicar(f) {
  if (f.type === 'application/pdf') { if (f.size > 4e6) throw new Error('El PDF es muy pesado. Mandá una captura.'); return leer(f); }
  return (await lienzo(f, 1400, true)).toDataURL('image/jpeg', .75);
}
async function subirFoto(f, escudo) {
  const c = await lienzo(f, escudo ? 600 : 1600, !escudo), t = await new Promise(ok => c.toBlob(ok, escudo ? 'image/webp' : 'image/jpeg', escudo ? .9 : .78));
  const d = new FormData(); d.append('file', t, 'foto.' + t.type.split('/')[1]); d.append('upload_preset', PRESET);
  const r = await (await fetch(NUBE, { method: 'POST', body: d })).json(); if (!r.secure_url) throw new Error('No se pudo subir la foto'); return r.secure_url;
}
const elegir = acepta => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = acepta; i.onchange = () => ok(i.files[0]); i.click(); });
const datos = f => Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v.trim()]));
const campo = (id, t, x = '', v = '') => `<label for="${id}">${t}<input id="${id}" name="${id}" value="${h(v)}" ${x}></label>`;
const NAC = 'type="date" required min="1920-01-01" max="' + new Date().toISOString().slice(0, 10) + '"', DOC = 'required minlength="6" maxlength="20"';
function preguntar(t, si, fn, no = 'No, volver') { const d = document.createElement('dialog'); d.innerHTML = `<div><h2>${h(t)}</h2><button class="b">${h(si)}</button><button class="b o">${h(no)}</button></div>`; document.body.append(d); d.showModal(); d.onclose = () => d.remove(); const [x, y] = d.querySelectorAll('button'); y.onclick = () => d.close(); x.onclick = async () => { await con(x, fn); d.close(); }; }
const pelota = `<g transform="rotate(-24 236 92)"><ellipse cx="236" cy="92" rx="74" ry="46" fill="#b5532a"/><path d="M164 100Q236 150 308 100Q290 138 236 138Q182 138 164 100z" fill="#8a3a1b"/><path d="M162 92Q236 66 310 92" fill="none" stroke="#f6e7d8" stroke-width="4"/><path d="M212 72v16M228 69v16M244 69v16M260 72v16" stroke="#f6e7d8" stroke-width="4"/></g>`;
const flyer = e => url(e.flyer) ? `<img class="fl" src="${mini(e.flyer, 1080)}" alt="Flyer de ${h(e.nombre)}">` : `<div class="box" style="background:var(--navy);color:#fff"><svg viewBox="150 30 172 124" width="150" aria-hidden="true">${pelota}</svg><h2>${h(e.nombre)}</h2></div>`;
const escudo = e => `<a href="${h(linkEq(e.slug))}"><i style="color:${h(e.color)}"><svg aria-hidden="true"><use href="#camiseta"/></svg>${url(e.logo) ? `<img src="${mini(e.logo, 300)}" alt="" loading="lazy" decoding="async">` : ''}</i><b>${h(e.nombre)}</b><small>${h([e.ciudad, e.provincia].filter(Boolean).join(', '))}</small></a>`;
const tarjeta = e => `<a href="${h(linkEnc(e.slug))}">${url(e.flyer) ? `<img src="${mini(e.flyer, 720)}" alt="" loading="lazy" decoding="async">` : ''}<span><b>${h(e.nombre)}</b>${h(cuando(e))}<br>${h(e.lugar)}<small class="nota">Organiza ${h(e.organiza)}</small></span></a>`;

/* ===================== PORTADA ===================== */
let D = null, pais = '', V = {}, F = {};
// Muestra al instante lo último que se vio y lo actualiza apenas contesta el servidor
async function conMemoria(a, datos, pinta) {
  const k = 'arvet_v_' + a + '_' + (datos.slug || ''), v = guarda(k); let ya = false;
  if (v) try { pinta(JSON.parse(v)); ya = true; } catch { }
  try { const r = await api(a, datos), t = JSON.stringify(r); if (!ya || t !== v) pinta(r); guarda(k, t); }
  catch (e) { if (!/conexión/.test(e.message)) guarda(k, null); if (!ya || !/conexión/.test(e.message)) throw e; }
}
const portada = () => conMemoria('inicio', {}, verPortada);
function verPortada(r) {
  D = r;
  const paises = [...new Set(D.equipos.map(e => e.pais).filter(Boolean))];
  $('nums').innerHTML = `<div><b>${D.equipos.length}</b>equipos</div><div><b>${D.equipos.reduce((s, e) => s + e.jugadores, 0)}</b>jugadores</div><div><b>${paises.length}</b>${paises.length === 1 ? 'país' : 'países'}</div>`;
  $('prox').hidden = !D.encuentros.length; if (D.encuentros.length) { $('encs').innerHTML = D.encuentros.map(tarjeta).join(''); }
  const pinta = () => {
    const q = $('q').value.trim().toLowerCase(), l = D.equipos.filter(e => (!pais || e.pais === pais) && (e.nombre + ' ' + e.ciudad + ' ' + e.provincia).toLowerCase().includes(q));
    $('paises').innerHTML = ['', ...paises].map(p => `<button type="button" data-a="pais:${h(p)}" aria-pressed="${p === pais}">${h(p || 'Todos')}</button>`).join('');
    $('eqs').innerHTML = l.map(escudo).join('') || '<p>No encontramos ese equipo.</p>';
  };
  $('q').oninput = pinta; F.pais = p => { pais = p; pinta(); }; pinta();
}

/* ===================== PAGINA DEL EQUIPO ===================== */
const pagEquipo = () => conMemoria('equipo', { slug: P.get('slug') || '' }, verEquipo);
function verEquipo(e) {
  const ig = (e.instagram.match(/^@?([\w.]{2,30})$/) || e.instagram.match(/instagram\.com\/([\w.]{2,30})/) || [])[1];
  document.title = e.nombre + ' en ARVET'; document.documentElement.style.setProperty('--eq', e.color);
  const mapa = e.lat && e.lng && !isNaN(e.lat) && !isNaN(e.lng);
  app.innerHTML = `<div class="cab"><div>${url(e.logo) ? `<img src="${mini(e.logo, 300)}" alt="Escudo de ${h(e.nombre)}">` : ''}<span><h1>${h(e.nombre)}</h1><p>${h([e.ciudad, e.provincia, e.pais].filter(Boolean).join(', '))}</p>${e.descripcion ? `<p style="margin-top:8px">${h(e.descripcion)}</p>` : ''}</span></div></div>
  ${e.proximos.length ? `<section class="ancho"><h2>${e.proximos.length > 1 ? 'Próximos encuentros' : 'Próximo encuentro'}</h2><div class="enc">${e.proximos.map(tarjeta).join('')}</div></section>` : ''}
  ${e.fotos.length ? `<section class="ancho"><h2>Fotos</h2><div class="fotos">${e.fotos.map(f => `<img src="${mini(f, 720)}" alt="Foto de ${h(e.nombre)}" loading="lazy">`).join('')}</div></section>` : ''}
  ${e.historia || e.fundacion ? `<section class="ancho"><h2>Quiénes somos</h2>${e.historia ? `<p style="max-width:68ch;white-space:pre-line">${h(e.historia)}</p>` : ''}${e.fundacion ? `<p><b>Desde</b> ${h(e.fundacion)}</p>` : ''}</section>` : ''}
  ${e.gente.length ? `<section class="ancho"><div><h2>Nuestra gente</h2><p class="nota">${e.gente.length === 1 ? "1 jugador pasó" : e.gente.length + " jugadores pasaron"} por este equipo en ARVET</p></div><div class="gente">${e.gente.map(g => `<div><i>${url(g.avatar) ? `<img src="${mini(g.avatar, 160, 1)}" alt="" loading="lazy">` : h(g.nombre[0] || '')}</i>${h(g.nombre)}${g.rol !== 'Jugador' ? `<small>${h(g.rol)}</small>` : ''}</div>`).join('')}</div></section>` : ''}
  ${e.pasados.length ? `<section class="ancho"><h2>Dónde estuvimos</h2><ul class="li">${e.pasados.map(x => `<li><span><b>${h(x.nombre)}</b><small>${h(dia(x.fecha))}, ${h(x.lugar)}</small></span></li>`).join('')}</ul></section>` : ''}
  <section class="ancho" style="max-width:520px">${ig ? `<a class="b o" target="_blank" rel="noopener" href="https://instagram.com/${h(ig)}">Ver Instagram</a>` : ''}${mapa ? `<a class="b o" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.lat + ',' + e.lng)}">Cómo llegar</a>` : ''}${waBtn('Compartir esta página', 'Mirá la página de ' + e.nombre + ' en ARVET: ' + linkEq(e.slug), '', 'o')}</section>`;
}

/* ===================== ENCUENTRO (jugador) ===================== */
const textoLista = (e, eq, l) => `${e.nombre}, ${cuando(e)}\n${eq}, ya somos ${l.length}:\n${l.map((n, i) => i + 1 + '. ' + n).join('\n')}\n\n¿Quién más viene? Anotate acá: ${linkEnc(e.slug)}`;
function verEncuentro() {
  const e = D, n = e.equipos.reduce((s, x) => s + x.gente.length, 0);
  app.innerHTML = `<div class="col">${flyer(e)}<div><h1>${h(e.nombre)}</h1><p>${h(cuando(e))}<br>${h(e.lugar)}<br>Organiza ${h(e.organiza)}</p></div>
  <div class="box"><p><b>Oblea ${pesos(e.precio)}</b></p>${e.incluye.length ? `<div class="chips">${e.incluye.map(t => `<span>${h(t)}</span>`).join('')}</div>` : ''}</div>
  ${e.paso ? '<p><b>Este encuentro ya se jugó.</b></p>' : `<form data-f="mail"><div><h2>¿Vas? Poné tu mail</h2><p>Si ya te anotaste, ponelo igual: ves tu lugar y podés subir el comprobante.</p></div>${campo('mail', 'Tu mail', 'type="email" required autocomplete="email"', guarda('arvet_mail'))}<button class="b si">Seguir</button></form>`}
  <div><h2>${n ? 'Ya se anotaron ' + n : 'Todavía no se anotó nadie'}</h2>${e.equipos.map(x => `<details><summary>${h(x.nombre)} (${x.gente.length})</summary><ol>${x.gente.map(g => `<li>${h(g)}</li>`).join('')}</ol></details>`).join('')}</div>
  ${waBtn('Compartir por WhatsApp', e.nombre + '\n' + cuando(e) + '\n' + e.lugar + '\nOblea ' + pesos(e.precio) + '\n\nAnotate y subí el comprobante acá: ' + linkEnc(e.slug), '', 'o')}</div>`;
}
function verDatos(r) {
  const f = r.falta, C = { nombre: campo('nombre', 'Nombre completo', 'required autocomplete="name"'), nac: campo('nac', 'Fecha de nacimiento', NAC), dni: campo('dni', 'DNI o documento', DOC), cel: campo('cel', 'Celular', 'type="tel" required minlength="8" autocomplete="tel" placeholder="Con característica"') };
  app.innerHTML = `<div class="col"><div><button class="lk" data-a="volver">Volver</button><h1>${r.nombre ? 'Hola, ' + h(r.nombre.split(' ')[0]) : 'Es tu primera vez'}</h1><p>${r.nombre ? (f.length ? 'Nos falta un dato tuyo:' : 'Ya tenemos tus datos.') : 'Lo cargás ahora y nunca más.'}</p></div>
  <form data-f="anotar">${f.map(k => C[k]).join('')}<label for="equipoId">¿Con qué equipo jugás esta vez?<select id="equipoId" name="equipoId" required><option value="">Elegí tu equipo</option>${D.elegir.map(x => `<option value="${h(x.id)}">${h(x.nombre)}${x.ciudad ? ', ' + h(x.ciudad) : ''}</option>`).join('')}<option value="otro">Mi equipo no está</option></select></label><div id="otro" hidden>${campo('equipoNombre', 'Nombre de tu equipo', 'maxlength="60"')}</div><button class="b si">Me anoto</button></form>
  <p class="nota">Tus datos son para el seguro. En la lista se ve solo tu nombre.</p></div>`;
  $('equipoId').onchange = x => { const o = x.target.value === 'otro'; $('otro').hidden = !o; $('equipoNombre').required = o; };
}
function verLugar(r) {
  const e = D, llave = guarda('arvet_llave_' + e.slug), p = r.pago;
  app.innerHTML = `<div class="col"><div><h1>${p === '2' ? '¡Listo, nos vemos!' : 'Ya estás anotado'}</h1><p>${h(r.nombre)}, con <b>${h(r.equipo)}</b><br>${h(e.nombre)}, ${h(cuando(e))}</p></div>
  ${p === '2' ? `<div class="box"><p><b>Tu pago ${r.efectivo ? 'en efectivo ' : ''}está confirmado.</b></p></div>` : p === '1' ? `<div class="box"><p><b>Tu comprobante ya llegó.</b> Lo confirma el dueño de la cuenta, no hace falta mandarlo al grupo.</p>${b('Cambiar el comprobante', 'sube', 'o s')}</div>` : p === '3' ? `<div class="box"><p>Avisaste que pagás en efectivo. Dale <b>${pesos(r.precio)}</b> a ${h(r.cobro.titular)} y él lo confirma.</p>${b('Mejor transfiero', 'tipo:transferencia', 'o s')}</div>`
      : `<div class="box"><p>Transferí <b>${pesos(r.precio)}</b> a:</p><p><b style="font-size:22px;overflow-wrap:anywhere">${h(r.cobro.alias)}</b><br>${h(r.cobro.titular)}</p>${b('Copiar alias', 'copiar:' + r.cobro.alias, 'o s')}${b('Subir comprobante', 'sube', 'si')}${b('Pago en efectivo', 'tipo:efectivo', 'o')}<p class="nota">¿Lo hacés después? Volvé a tocar el link, poné tu mail y seguís desde acá.</p></div>`}
  <div><h2>${h(r.equipo)}: van ${r.lista.length}</h2><ul class="li">${r.lista.map((n, i) => `<li><span>${i + 1}. ${h(n)}</span></li>`).join('')}</ul></div>
  ${waBtn('Compartir la lista en el grupo', textoLista(e, r.equipo, r.lista), '', 'o')}${b('Ver el encuentro', 'volver', 'o')}${llave && (p === '0' || p === '3') ? b('Me bajo', 'bajo', 'o') : ''}</div>`;
}
async function pagEncuentro() {
  const slug = P.get('e') || '', traer = async () => { D = await api('encuentro', { slug }); };
  let mail = ''; await traer(); document.title = D.nombre + ' en ARVET'; verEncuentro();
  F.volver = async () => { verEncuentro(); await traer(); verEncuentro(); };
  F.copiar = async (...a) => { try { await navigator.clipboard.writeText(a.join(':')); di('Alias copiado'); } catch { di('Copialo a mano: ' + a.join(':')); } };
  F.tipo = t => con(V.btn, async () => verLugar(await api('pagoJugador', { slug, mail, tipo: t })));
  F.sube = async () => { const btn = V.btn, f = await elegir('image/*,application/pdf'); if (f) await con(btn, async () => { const r = await api('pagoJugador', { slug, mail, archivo: await achicar(f) }); verLugar(r); di('Comprobante enviado'); }); };
  F.bajo = () => preguntar('¿Te bajás del encuentro?', 'Sí, me bajo', async () => { await api('meBajo', { llave: guarda('arvet_llave_' + slug) }); guarda('arvet_llave_' + slug, null); await F.volver(); di('Ya no estás en la lista'); });
  V.mail = async f => { mail = datos(f).mail; const r = await api('buscarMail', { slug, mail }); guarda('arvet_mail', mail); r.anotado ? verLugar(r) : verDatos(r); scrollTo(0, 0); };
  V.anotar = async f => { const d = datos(f); if (d.equipoId === 'otro') d.equipoId = ''; const r = await api('anotarme', { ...d, slug, mail }); if (r.llave) guarda('arvet_llave_' + slug, r.llave); verLugar(r); scrollTo(0, 0); };
}

/* ===================== SUMAR EQUIPO ===================== */
async function pagSumar() {
  V.sumar = async f => {
    const d = datos(f), l = $('logo').files[0]; if (l) d.logo = await subirFoto(l, true);
    await api('pedirEquipo', d);
    app.innerHTML = `<div class="col"><h1>¡Gracias, ${h(d.tuNombre.split(' ')[0])}!</h1><div class="box"><p>Recibimos los datos de <b>${h(d.nombre)}</b>.</p><p><b>Nos vamos a poner en contacto con vos por WhatsApp</b> para confirmar que el equipo es tuyo. Es una charla corta: así cuidamos que en ARVET todos los equipos sean de verdad.</p></div><p>Te escribimos al <b>${h(d.cel)}</b>. Cuando esté verificado te avisamos por mail y ya podés armar tu página y tus encuentros.</p><a class="b" href="index.html">Volver al inicio</a></div>`; scrollTo(0, 0);
  };
}

/* ===================== PANEL ===================== */
const INC = ['Ambulancia', 'Seguro', 'Tercer tiempo', 'Médico', 'Árbitros', 'Camiseta', 'Alojamiento'];
const estado = g => g.pago === '2' ? `<span class="tag si">Pagó${g.efectivo ? ' en efectivo' : ''}</span>` : g.pago === '1' ? '<span class="tag am">A revisar</span>' : g.pago === '3' ? '<span class="tag am">Paga en efectivo</span>' : '<span class="tag">Falta pagar</span>';
let S = null, I = 0, vista = ['inicio'], incluye = [], flyerUrl = '';
function verEntrar(mail) {
  app.innerHTML = mail ? `<div class="col"><div><button class="lk" data-a="otromail">Volver</button><h1>Poné el código</h1><p>Si <b>${h(mail)}</b> es de un responsable, le llega en un minuto. Mirá también en correo no deseado.</p></div><form data-f="codigo">${campo('codigo', 'Código de 6 números', 'inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9 ]{6,7}" title="6 números" style="font-size:32px;letter-spacing:.2em"')}<button class="b">Entrar</button></form></div>`
    : `<div class="col"><div><h1>Entrar a mi equipo</h1><p>Sin clave: te mandamos un código al mail.</p></div><form data-f="pedir">${campo('mail', 'Tu mail', 'type="email" required autocomplete="email"', guarda('arvet_mail'))}<button class="b">Mandame el código</button></form><p class="nota">Es solo para responsables. Si sos jugador, usá el link del encuentro que te pasaron por WhatsApp.</p><a class="b o" href="sumar.html">Mi equipo todavía no está</a></div>`;
  V.mailCod = mail;
}
const filaPago = g => `<li><span><b>${h(g.nombre)}</b></span>${estado(g)}</li>`;
// Lista de un equipo para cobrarle a su gente
function bloqueCobro(l, e, dueno) {
  const g = l.gente, rev = g.find(x => x.pago === '1'), ef = g.filter(x => x.pago === '3'), no = g.filter(x => x.pago === '0'), rec = x => `Hola ${x.nombre.split(' ')[0]}, te falta pagar la oblea de ${e.nombre} (${pesos(e.precio)}). Pagás y subís el comprobante acá: ${linkEnc(e.slug)}`;
  const acc = (x, t) => `<div class="dos">${b(t, 'pago:' + x.id + ':efectivo', 's ' + (x.pago === '3' ? 'si' : 'o'))}${x.cel ? waBtn('Recordarle', rec(x), x.cel, 's ' + (x.pago === '3' ? 'o' : 'si')) : '<span class="nota">Sin celular</span>'}</div>`;
  return `<div class="nums"><div><b>${g.length}</b>anotados</div><div><b>${g.filter(x => x.pago === '2').length}</b>pagaron</div><div><b>${g.filter(x => x.pago !== '2').length}</b>faltan</div></div>
  ${rev ? `<div class="box av"><h2>¿Entró esta plata?</h2><p><b>${h(rev.nombre)}</b>, ${pesos(e.precio)}</p>${b('Ver comprobante', 'ver:anotadoId:' + rev.id, 'o s')}<div class="dos">${b('Sí', 'pago:' + rev.id + ':si', 'si')}${b('No', 'pago:' + rev.id + ':no', 'o')}</div></div>` : ''}
  ${ef.length ? `<div class="box av"><h2>Avisaron que pagan en efectivo</h2>${ef.map(x => `<div><p style="margin-bottom:8px"><b>${h(x.nombre)}</b></p>${acc(x, 'Ya me pagó')}</div>`).join('')}</div>` : ''}
  ${no.length ? `<div><h2>Faltan pagar</h2><ul class="li">${no.map(x => `<li><span style="flex-basis:100%"><b>${h(x.nombre)}</b></span>${acc(x, 'Me dio efectivo')}</li>`).join('')}</ul></div>${waBtn('Recordar a todos en el grupo', 'Muchachos, faltan pagar: ' + no.map(x => x.nombre).join(', ') + '.\nEl comprobante se sube acá: ' + linkEnc(e.slug), '', 'o')}` : ''}
  <details><summary>La lista completa (${g.length})</summary><div><ul class="li">${g.map(x => `<li><span><b>${h(x.nombre)}</b></span>${estado(x)}<button class="lk" data-a="quitar:${x.id}:${h(x.nombre)}">Sacar</button></li>`).join('')}</ul></div></details>
  ${g.length ? waBtn('Compartir la lista en el grupo', textoLista(e, l.nombre, g.map(x => x.nombre)), '', 'o') : ''}${b('Anotar a otro', 'ir:otro:' + l.id, 'o')}`;
}
const eq = () => S.equipos[I], volver = (t, a = 'ir:inicio') => `<div><button class="lk" data-a="${a}">Volver</button><h1>${t}</h1></div>`;
function pintar() {
  const [v, id] = vista, E = eq();
  const org = E && E.organiza.find(x => x.id === id), par = E && E.participa.find(x => x.lista.id === id);
  if (v === 'inicio') return inicioPanel();
  if (v === 'org' && org) { const R = org.equipos, afuera = R.filter(x => !x.propio), pr = afuera.find(x => x.aviso), tot = afuera.reduce((s, x) => s + x.total, 0), rec = afuera.reduce((s, x) => s + x.recibido, 0), n = R.reduce((s, x) => s + x.gente.length, 0);
    app.innerHTML = `<div class="col">${volver(h(org.nombre))}<div class="nums"><div><b>${n}</b>jugadores</div><div style="grid-column:span 2"><b>${pesos(rec)}</b>recibido de ${pesos(tot)}</div></div>
    ${pr ? `<div class="box av"><h2>¿Te llegó este pago?</h2><p><b>${h(pr.nombre)}</b> mandó <b>${pesos(pr.aviso)}</b></p>${b('Ver comprobante', 'ver:participaId:' + pr.id, 'o s')}<div class="dos">${b('Sí', 'equipo:' + pr.id + ':1', 'si')}${b('No', 'equipo:' + pr.id + ':', 'o')}</div></div>` : ''}
    ${n ? b('Lista para el seguro (PDF)', 'pdf:' + org.id) : ''}${waBtn('Mandar la invitación por WhatsApp', textoInv(org), '', 'si')}
    <div><h2>Equipos</h2>${R.length ? R.map(x => `<details><summary>${h(x.nombre)}: ${x.gente.length}${x.propio ? ', tu equipo' : ', ' + (x.recibido >= x.total ? 'pagó todo' : 'debe ' + pesos(x.total - x.recibido))}</summary><div>${x.directo ? `${x.propio ? '' : '<p class="nota">Este equipo no tiene cuenta propia: sus jugadores te pagan a vos.</p>'}${bloqueCobro(x, org)}` : `<p>${x.gente.length} anotados, total ${pesos(x.total)}, recibido ${pesos(x.recibido)}.</p><ul class="li">${x.gente.map(g => `<li><span>${h(g.nombre)}</span></li>`).join('')}</ul>`}</div></details>`).join('') : '<p class="nota">Van apareciendo solos cuando se anota el primer jugador.</p>'}</div>
    ${b('Editar encuentro', 'ir:editar:' + org.id, 'o')}${b('Cancelar encuentro', 'cancelar:' + org.id, 'o')}</div>`; return; }
  if (v === 'par' && par) { const l = par.lista, debe = l.total - l.recibido;
    app.innerHTML = `<div class="col">${volver(h(par.nombre))}<p>${h(cuando(par))}, ${h(par.lugar)}</p>
    ${l.alias ? '' : `<div class="box av"><h2>¿Dónde te pagan tus jugadores?</h2><p>Poné el alias de tu equipo. Mientras no lo pongas, le pagan directo al organizador.</p>${b('Poner alias', 'ir:cobro:' + l.id)}</div>`}
    ${l.alias ? `${bloqueCobro(l, par)}<div class="box"><p>Te pagan a <b>${h(l.alias)}</b><br>${h(l.titular)}</p>${b('Cambiar', 'ir:cobro:' + l.id, 'o s')}</div><div class="box"><h2>Para el organizador</h2>${l.aviso ? `<p>Le mandaste ${pesos(l.aviso)}. Falta que lo confirme.</p>` : debe > 0 ? `<p>${l.gente.length} obleas: <b>${pesos(debe)}</b>${l.recibido ? ' más' : ''} a <b>${h(par.pagarA.alias)}</b>, ${h(par.pagarA.titular)}</p>${b('Ya transferí, subir comprobante', 'pagar:' + l.id)}<p class="nota">La lista con DNI ya la tiene. No hay que mandarle nada más.</p>` : '<p><b>Todo pagado y confirmado.</b></p>'}</div>` : `<ul class="li">${l.gente.map(filaPago).join('')}</ul>`}</div>`; return; }
  if (v === 'editar') { const w = org || { nombre: '', fecha: '', hora: '10:00', lugar: '', precio: '', alias: E.alias, titular: E.titular, incluye: ['Ambulancia', 'Seguro', 'Tercer tiempo'], flyer: '' }; incluye = [...w.incluye]; flyerUrl = url(w.flyer);
    app.innerHTML = `<div class="col">${volver(org ? 'Editar encuentro' : 'Nuevo encuentro', org ? 'ir:org:' + org.id : 'ir:inicio')}<form data-f="encuentro"><label for="fly">Flyer<input id="fly" type="file" accept="image/*"></label><div id="pv">${flyerUrl ? `<img class="fl" src="${mini(flyerUrl, 1080)}" alt="Flyer">` : ''}</div>${campo('nombre', 'Nombre', 'required maxlength="80"', w.nombre)}<div class="dos">${campo('fecha', 'Fecha', 'type="date" required', w.fecha)}${campo('hora', 'Hora', 'type="time"', w.hora)}</div>${campo('lugar', 'Lugar', 'required', w.lugar)}${campo('precio', 'Precio de la oblea', 'type="number" min="0" required inputmode="numeric"', w.precio)}<div><p style="font-weight:600;margin-bottom:8px">¿Qué incluye?</p><div class="chips" id="inc"></div></div>${campo('alias', 'Alias donde te pagan', 'required', w.alias)}${campo('titular', 'Dueño de la cuenta', 'required', w.titular)}<button class="b si">${org ? 'Guardar' : 'Listo, dame el link'}</button></form></div>`;
    const pi = () => $('inc').innerHTML = [...new Set([...INC, ...incluye])].map(t => `<button type="button" data-a="inc:${h(t)}" aria-pressed="${incluye.includes(t)}">${h(t)}</button>`).join('') + '<button type="button" data-a="incmas">+ Otro</button>'; F.inc = t => { incluye = incluye.includes(t) ? incluye.filter(x => x !== t) : [...incluye, t]; pi(); };
    F.incmas = () => { const d = document.createElement('dialog'); d.innerHTML = `<form method="dialog">${campo('masinc', '¿Qué más incluye?', 'required maxlength="30"')}<button class="b" value="si">Agregar</button><button type="button" class="b o">Cancelar</button></form>`; document.body.append(d); d.showModal(); d.querySelector('[type=button]').onclick = () => d.close(''); d.onclick = x => { if (x.target === d) d.close(''); }; d.onclose = () => { const t = d.returnValue === 'si' ? d.querySelector('input').value.trim() : ''; if (t && !incluye.includes(t)) incluye.push(t); d.remove(); pi(); }; }; pi();
    $('fly').onchange = x => con(null, async () => { const f = x.target.files[0]; if (!f) return; di('Subiendo el flyer...'); flyerUrl = await subirFoto(f); $('pv').innerHTML = `<img class="fl" src="${mini(flyerUrl, 1080)}" alt="Flyer">`; di('Flyer listo'); }); return; }
  if (v === 'hecho' && org) { app.innerHTML = `<div class="col"><h1>Ya podés mandarlo</h1><p>Reenvialo a cada manager o capitán, como hacés con el flyer. Ellos lo pasan a su grupo y la lista se arma sola.</p><div class="box"><p class="msj">${h(textoInv(org))}</p></div>${waBtn('Mandar por WhatsApp', textoInv(org), '', 'si')}${b('Ir a mi encuentro', 'ir:org:' + org.id, 'o')}</div>`; return; }
  if (v === 'otro') { app.innerHTML = `<div class="col">${volver('Anotar a otro', 'atras')}<form data-f="otro">${campo('nombre', 'Nombre completo', 'required')}${campo('nac', 'Fecha de nacimiento', NAC)}${campo('dni', 'DNI o documento', DOC)}${campo('cel', 'Celular, si tiene', 'type="tel"')}<button class="b si">Anotarlo</button></form><p class="nota">Para el que no se lleva con el teléfono.</p></div>`; return; }
  if (v === 'cobro' && par) { app.innerHTML = `<div class="col">${volver('¿Dónde te pagan?', 'atras')}<form data-f="cobro">${campo('alias', 'Alias o CBU', 'required', par.lista.alias || E.alias)}${campo('titular', 'Dueño de la cuenta', 'required', par.lista.titular || E.titular)}<button class="b si">Guardar</button></form><p class="nota">Es lo que ven tus jugadores al anotarse.</p></div>`; return; }
  if (v === 'pagina') { app.innerHTML = `<div class="col">${volver('Mi página')}<a class="b o" target="_blank" href="${h(linkEq(E.slug))}">Ver mi página</a><div class="box">${url(E.logo) ? `<img src="${mini(E.logo, 300)}" alt="Escudo" style="width:120px;height:120px;object-fit:contain;margin:auto">` : ''}${b('Cambiar escudo', 'logo', 'o s')}</div><form data-f="pagina">${campo('color', 'Color del equipo', 'type="color"', E.color || '#0f2f63')}${campo('descripcion', 'Una frase que los presente', 'maxlength="300"', E.descripcion)}<label for="historia">Historia<textarea id="historia" name="historia" maxlength="3000">${h(E.historia)}</textarea></label>${campo('fundacion', 'Desde cuándo', 'maxlength="60"', E.fundacion)}${campo('instagram', 'Instagram', 'maxlength="60"', E.instagram)}<button class="b si">Guardar</button></form><div><h2>Fotos (${E.fotos.length} de 8)</h2><div class="fotos" style="margin:12px 0">${E.fotos.map((f, i) => `<div><img src="${mini(f, 720)}" alt="Foto ${i + 1}"><button class="lk" data-a="sacafoto:${i}">Sacar</button></div>`).join('')}</div>${E.fotos.length < 8 ? b('Subir una foto', 'foto', 'o') : ''}</div></div>`; return; }
  if (v === 'gente') { app.innerHTML = `<div class="col">${volver('Responsables')}<p>Pueden organizar, revisar pagos y ver los datos del equipo.</p><ul class="li">${E.responsables.map(r => `<li><span><b>${h(r.nombre)}${r.yo ? ' (vos)' : ''}</b><small>${h(r.rol)}, ${h(r.mail)}</small></span><button class="lk" data-a="quitaresp:${r.id}:${h(r.nombre)}">Sacar</button></li>`).join('')}</ul><h2>Sumar a alguien</h2><form data-f="resp">${campo('nombre', 'Nombre completo', 'required')}${campo('mail', 'Su mail', 'type="email" required')}<label for="rol">Qué hace<select id="rol" name="rol">${['Manager', 'Capitán', 'Tesorero', 'Sub Capitán', 'Sub Manager', 'Admin'].map(r => `<option>${r}</option>`).join('')}</select></label><button class="b si">Sumar</button></form></div>`; return; }
  vista = ['inicio']; inicioPanel();
}
const textoInv = e => `${e.nombre}\n${cuando(e)}\n${e.lugar}\nOblea ${pesos(e.precio)}${e.incluye.length ? ': ' + e.incluye.join(', ').toLowerCase() : ''}\n\nPasalo a tu grupo. Cada uno se anota y sube el comprobante acá: ${linkEnc(e.slug)}`;
function inicioPanel() {
  const E = eq(), pend = S.pendientes.map(p => `<div class="box av"><h3>${h(p.nombre)}</h3><p>${h(p.lugar)}<br>Lo pide <b>${h(p.pide)}</b><br>${h(p.cel)}, ${h(p.mail)}</p>${waBtn('Escribirle por WhatsApp', `Hola ${p.pide.split(' ')[0]}, te escribo de ARVET. Recibimos el pedido para sumar a ${p.nombre}. ¿Me contás un poco del equipo así lo verificamos y queda activo?`, p.cel, 'o s')}<div class="dos">${b('Aprobar', 'aprobar:' + p.id + ':1', 'si s')}${b('Rechazar', 'aprobar:' + p.id + ':', 'o s')}</div></div>`).join('');
  app.innerHTML = `<div class="col"><h1>Hola${S.nombre ? ', ' + h(S.nombre.split(' ')[0]) : ''}</h1>${S.admin ? `<h2>Equipos para verificar</h2>${pend || '<p class="nota">No hay ninguno esperando.</p>'}` : ''}
  ${S.enVerificacion.map(n => `<div class="box"><p><b>${h(n)}</b> está en verificación. Nos ponemos en contacto con vos por WhatsApp y te avisamos por mail cuando esté activo.</p></div>`).join('')}
  ${S.equipos.length > 1 ? `<div class="chips">${S.equipos.map((x, i) => `<button data-a="cual:${i}" aria-pressed="${i === I}">${h(x.nombre)}</button>`).join('')}</div>` : ''}
  ${E ? `<h2>${h(E.nombre)}</h2>${E.organiza.map(x => { const n = x.equipos.reduce((s, y) => s + y.gente.length, 0), av = x.equipos.some(y => y.aviso || y.directo && y.gente.some(g => g.pago === '1' || g.pago === '3')); return `<div class="box"><p class="nota">Lo organizás vos</p><h3>${h(x.nombre)}</h3><p>${h(cuando(x))}</p><p><b>${n} jugadores</b>, ${x.equipos.length} equipos${av ? '<br><b>Tenés pagos para revisar</b>' : ''}</p>${b('Abrir', 'ir:org:' + x.id)}</div>`; }).join('')}
  ${E.participa.map(x => { const g = x.lista.gente, r = g.filter(y => y.pago === '1' || y.pago === '3').length; return `<div class="box"><p class="nota">Los invita ${h(x.organiza)}</p><h3>${h(x.nombre)}</h3><p>${h(cuando(x))}</p><p><b>Van ${g.length}</b>${r && x.lista.alias ? `<br><b>${r === 1 ? '1 pago para revisar' : r + ' pagos para revisar'}</b>` : ''}</p>${b('Abrir', 'ir:par:' + x.lista.id)}</div>`; }).join('')}
  ${E.organiza.length + E.participa.length ? '' : '<p>No tenés encuentros por ahora. Cuando un jugador de tu equipo se anote en uno, aparece acá.</p>'}
  ${b('Organizar un encuentro', 'ir:editar', E.organiza.length ? 'o' : 'si')}${b('Mi página', 'ir:pagina', 'o')}${b('Responsables', 'ir:gente', 'o')}` : S.admin || S.enVerificacion.length ? '' : '<p>Este mail no es responsable de ningún equipo.</p><a class="b" href="sumar.html">Sumar mi equipo</a>'}<button class="lk" data-a="salir">Salir</button></div>`;
}
async function pdf(e) {
  if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => no(new Error('No se pudo armar el PDF. Probá de nuevo.')); document.head.append(s); });
  const d = new window.jspdf.jsPDF(), l = (t, x, y, neg, max) => { d.setFont('helvetica', neg ? 'bold' : 'normal'); d.text(max ? d.splitTextToSize(String(t || ''), max)[0] || '' : String(t || ''), x, y); };
  let y = 20, n = 0; const total = e.equipos.reduce((s, x) => s + x.gente.length, 0), salto = k => { if (y + k > 282) { d.addPage(); y = 20; } };
  d.setFontSize(16); l(e.nombre, 15, y, 1, 180); d.setFontSize(11); l(`${cuando(e)}. ${e.lugar}`, 15, y += 7, 0, 180); l(`Organiza ${e.organiza}. ${total} jugadores`, 15, y += 6, 0, 180); y += 10;
  for (const q of e.equipos) { salto(22); d.setFillColor(227, 242, 252); d.rect(15, y - 5, 180, 7.5, 'F'); l(`${q.nombre} (${q.gente.length})`, 17, y, 1, 170); y += 8; d.setFontSize(9); l('Nombre completo', 25, y, 1); l('Nacimiento', 120, y, 1); l('DNI', 155, y, 1); y += 6; d.setFontSize(11);
    for (const g of q.gente) { salto(6); l(++n, 17, y); l(g.nombre, 25, y, 0, 92); l(g.nac ? g.nac.split('-').reverse().join('/') : 'Falta', 120, y); l(g.dni || 'Falta', 155, y); y += 6; } y += 5; }
  d.save('lista-seguro-' + e.slug + '.pdf');
}
async function pagPanel() {
  const pase = () => guarda('arvet_pase'), traer = async () => { S = await api('panel', { pase: pase() }); if (I >= S.equipos.length) I = 0; };
  const hace = (a, d, t) => con(V.btn, async () => { await api(a, { ...d, pase: pase() }); await traer(); pintar(); if (t) di(t); });
  let previa = ['inicio'];
  Object.assign(F, {
    ir: (...v) => { if (v[0] === 'otro' || v[0] === 'cobro') previa = vista; vista = v; pintar(); scrollTo(0, 0); }, atras: () => { vista = previa; pintar(); scrollTo(0, 0); }, cual: i => { I = +i; pintar(); }, otromail: () => verEntrar(), salir: () => { guarda('arvet_pase', null); verEntrar(); },
    pago: (id, como) => hace('confirmarJugador', { id, como }, como === 'no' ? 'Le vuelve a figurar como falta pagar' : 'Pago confirmado'), equipo: (participaId, si) => hace('confirmarEquipo', { participaId, si: !!si }, si ? 'Pago confirmado' : 'Listo, sigue como pendiente'),
    quitar: (id, n) => preguntar('¿Sacás a ' + n + ' de la lista?', 'Sí, sacarlo', () => hace('quitarJugador', { id })), quitaresp: (id, n) => preguntar('¿Le sacás el acceso a ' + n + '?', 'Sí, sacarlo', () => hace('quitarResponsable', { id })), cancelar: id => preguntar('¿Cancelás el encuentro? El link deja de funcionar.', 'Sí, cancelarlo', async () => { vista = ['inicio']; await hace('cancelarEncuentro', { id }, 'Encuentro cancelado'); }),
    aprobar: (id, si) => si ? hace('resolverEquipo', { id, aprobar: true }, 'Equipo activo. Le avisamos por mail.') : preguntar('¿Rechazás este equipo?', 'Sí, rechazar', () => hace('resolverEquipo', { id, aprobar: false })),
    ver: (k, id) => con(V.btn, async () => { const r = await api('verComprobante', { [k]: id, pase: pase() }), d = document.createElement('dialog'), pdfs = r.archivo.startsWith('data:application/pdf'); const u = pdfs ? URL.createObjectURL(await (await fetch(r.archivo)).blob()) : ''; d.innerHTML = `<div>${pdfs ? `<a class="b" target="_blank" href="${u}">Abrir el PDF</a>` : `<img class="ver" alt="Comprobante" src="${h(r.archivo)}">`}<button class="b o">Cerrar</button></div>`; document.body.append(d); d.showModal(); d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove(); }),
    pagar: async participaId => { const btn = V.btn, f = await elegir('image/*,application/pdf'); if (f) { V.btn = btn; await con(btn, async () => { await api('pagarOrganizador', { participaId, archivo: await achicar(f), pase: pase() }); await traer(); pintar(); di('Le llegó al organizador'); }); } },
    pdf: id => con(V.btn, () => pdf(eq().organiza.find(x => x.id === id))),
    logo: async () => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { await api('guardarEquipo', { id: eq().id, logo: await subirFoto(f, true), pase: pase() }); await traer(); pintar(); }); },
    foto: async () => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { await api('guardarEquipo', { id: eq().id, fotos: [...eq().fotos, await subirFoto(f)], pase: pase() }); await traer(); pintar(); }); }, sacafoto: i => preguntar('¿Sacás esta foto?', 'Sí, sacarla', () => hace('guardarEquipo', { id: eq().id, fotos: eq().fotos.filter((_, k) => k !== +i) }))
  });
  const manda = async (a, d, sig, t) => { const r = await api(a, { ...d, pase: pase() }); await traer(); if (sig) vista = typeof sig === 'function' ? sig(r) : sig; pintar(); scrollTo(0, 0); if (t) di(t); };
  Object.assign(V, {
    pedir: async f => { const m = datos(f).mail; await api('pedirCodigo', { mail: m }); guarda('arvet_mail', m); verEntrar(m); }, codigo: async f => { const r = await api('entrar', { mail: V.mailCod, codigo: datos(f).codigo }); guarda('arvet_pase', r.pase); await traer(); pintar(); },
    encuentro: f => { const id = vista[1]; return manda('guardarEncuentro', { ...datos(f), id, equipoId: eq().id, incluye, flyer: flyerUrl }, r => { const x = eq().organiza.find(y => y.slug === r.slug); return [id ? 'org' : 'hecho', x && x.id]; }); },
    otro: f => manda('anotarOtro', { ...datos(f), participaId: vista[1] }, previa, 'Anotado'), cobro: f => manda('ponerCobro', { ...datos(f), participaId: vista[1] }, previa, 'Guardado'), pagina: f => manda('guardarEquipo', { ...datos(f), id: eq().id }, null, 'Guardado'), resp: f => manda('ponerResponsable', { ...datos(f), equipoId: eq().id }, null, 'Listo, le avisamos por mail')
  });
  if (!pase()) return verEntrar();
  try { await traer(); pintar(); } catch (e) { if (e.code === 'ENTRAR') verEntrar(); else throw e; }
}

/* ===================== ARRANQUE ===================== */
addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (!t) return; const [f, ...a] = t.dataset.a.split(':'); V.btn = t; if (F[f]) F[f](...a); });
addEventListener('submit', e => { const f = e.target, k = f.dataset.f; if (!k) return; e.preventDefault(); con(f.querySelector('button:not([type=button])'), () => V[k](f)); });
({ portada, equipo: pagEquipo, encuentro: pagEncuentro, sumar: pagSumar, panel: pagPanel })[document.body.dataset.p]().catch(e => { (app || $('eqs')).innerHTML = `<div class="col"><h2>${h(e.message)}</h2><a class="b" href="index.html">Ir al inicio</a></div>`; });
// Saca la app vieja guardada en los telefonos
if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(l => l.forEach(r => r.unregister())).catch(() => {});
