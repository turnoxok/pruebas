'use strict';
const API = window.ARVET_API || 'https://script.google.com/macros/s/AKfycbzdtNmdbLYjYTPDfJSE4dUNT7tnWCEODVZFi6JeDV9V7NseBAkp0UIntDOPNeflLtWr/exec';
const NUBE = 'https://api.cloudinary.com/v1_1/dy9zeeo5g/image/upload', PRESET = 'arvet_upload';
const $ = i => document.getElementById(i), app = $('app'), P = new URLSearchParams(location.search);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pesos = n => '$\u00a0' + Math.round(n).toLocaleString('es-AR');
const url = u => /^https:\/\/[^\s"'<>()]+$/.test(u || '') ? u : '';
// Pide a Cloudinary la foto ya achicada y liviana, del tamaño en que se muestra
const mini = (u, w, cara) => // cara: alto respecto del ancho
  h(url(u).replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d)/, `$1${cara ? `c_fill,g_auto,h_${Math.round(w * cara)},` : 'c_limit,'}w_${w},f_auto,q_auto/`));
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && /\/c_(fill|limit),/.test(i.src)) i.src = i.src.replace(/\/c_(fill|limit),[^/]+/, ''); }, true);
const dia = (f, largo) => new Date(f + 'T12:00').toLocaleDateString('es-AR', largo ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' });
const cuando = e => { const t = dia(e.fecha, 1); return t[0].toUpperCase() + t.slice(1) + (e.hora ? ', ' + e.hora + ' h' : ''); };
const guarda = (k, v) => { try { if (v === null) localStorage.removeItem(k); else if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) || ''; } catch { return ''; } };
const base = location.href.replace(/[^/]*(\?.*)?(#.*)?$/, '');
// Dos links distintos: el de jugadores lo da cada equipo; la invitación es para responsables
const linkJug = s => base + 'encuentro.html?e=' + encodeURIComponent(s), linkInv = s => base + 'invitacion.html?i=' + encodeURIComponent(s), linkPla = s => base + 'plantel.html?e=' + encodeURIComponent(s), linkEq = s => base + 'equipo.html?slug=' + encodeURIComponent(s);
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
  const t = btn && btn.innerHTML; $('msg').textContent = ''; if (btn) { btn.disabled = true; btn.textContent = 'Un momento...'; }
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
/* ---------- fondo del escudo: si es liso, se saca solo ---------- */
// Entra desde los bordes y borra lo que es del color del fondo. Lo de adentro del escudo no se toca
function sinFondo(o) {
  const W = o.width, H = o.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(o, 0, 0);
  const im = x.getImageData(0, 0, W, H), p = im.data, N = W * H, borde = []; for (let i = 0; i < W; i++) borde.push(i, N - W + i); for (let j = 1; j < H - 1; j++) borde.push(j * W, j * W + W - 1);
  const vec = i => { const u = i % W; return [u ? i - 1 : -1, u < W - 1 ? i + 1 : -1, i - W, i + W]; };
  // puntitos sueltos afuera
  const motas = () => { const v = new Uint8Array(N), q = new Int32Array(N); for (let i = 0; i < N; i++) { if (v[i] || p[i * 4 + 3] < 25) continue; let n = 0, k = 0; v[i] = 1; q[n++] = i; for (; k < n; k++) for (const j of vec(q[k])) if (j >= 0 && j < N && !v[j] && p[j * 4 + 3] > 24) { v[j] = 1; q[n++] = j; } if (n < N * .0006) for (k = 0; k < n; k++) p[q[k] * 4 + 3] = 0; } x.putImageData(im, 0, 0); };
  const recorte = () => { motas(); let a = W, b = H, d = -1, e = -1; for (let i = 0; i < N; i++) if (p[i * 4 + 3] > 24) { const u = i % W, v = i / W | 0; if (u < a) a = u; if (u > d) d = u; if (v < b) b = v; if (v > e) e = v; } if (d < 0) return null; const m = Math.round(Math.max(W, H) * .012), k = document.createElement('canvas'); a = Math.max(0, a - m); b = Math.max(0, b - m); d = Math.min(W - 1, d + m); e = Math.min(H - 1, e + m); k.width = d - a + 1; k.height = e - b + 1; k.getContext('2d').drawImage(c, -a, -b); return k; };
  if (borde.filter(i => p[i * 4 + 3] < 40).length > borde.length * .5) return { ya: true, c: recorte() };
  // el color que más se repite en el borde
  const cu = new Map(); for (const i of borde) { const k = (p[i * 4] >> 4) << 8 | (p[i * 4 + 1] >> 4) << 4 | p[i * 4 + 2] >> 4; cu.set(k, (cu.get(k) || 0) + 1); }
  const top = [...cu].sort((a, b) => b[1] - a[1])[0][0], T = [top >> 8, top >> 4 & 15, top & 15].map(v => v * 16 + 8), cerca = borde.filter(i => Math.hypot(p[i * 4] - T[0], p[i * 4 + 1] - T[1], p[i * 4 + 2] - T[2]) < 34); if (!cerca.length) return null;
  const F = [0, 1, 2].map(k => { const l = cerca.map(i => p[i * 4 + k]).sort((a, b) => a - b); return l[l.length >> 1]; }), dist = i => Math.hypot(p[i * 4] - F[0], p[i * 4 + 1] - F[1], p[i * 4 + 2] - F[2]);
  if (borde.filter(i => dist(i) < 42).length < borde.length * .8) return null; // no es liso: una foto, una textura
  const fuera = new Uint8Array(N), q = new Int32Array(N); let n = 0; for (const i of borde) if (!fuera[i] && dist(i) < 42) { fuera[i] = 1; q[n++] = i; }
  for (let h = 0; h < n; h++) { const i = q[h], u = i % W; for (const j of [u ? i - 1 : -1, u < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !fuera[j] && dist(j) < 42) { fuera[j] = 1; q[n++] = j; } }
  if (n < N * .03 || n > N * .985) return null;
  // sobre fondo claro, la sombra del escudo pasa a ser una sombra de verdad: negro transparente
  const nf = n, luz = i => (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3, L0 = (F[0] + F[1] + F[2]) / 3; if (L0 > 170) { const gris = i => { const k = luz(i) / L0; return k > .3 && k < 1.02 && Math.max(...[0, 1, 2].map(c => Math.abs(p[i * 4 + c] - F[c] * k))) < 11; }; for (let h = 0; h < n; h++) { const i = q[h]; for (const j of vec(i)) if (j >= 0 && j < N && !fuera[j] && gris(j) && Math.abs(luz(j) - luz(i)) < 11) { fuera[j] = 3; q[n++] = j; } } }
  // el filo queda suave y sin el halo del color de fondo
  let filo = q.slice(0, n); for (let v = 1; v <= 2; v++) { const s = []; for (const i of filo) { const u = i % W; for (const j of [u ? i - 1 : -1, u < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !fuera[j]) { fuera[j] = 2; s.push(j); } } for (const j of s) { const a = Math.min(1, dist(j) / (v === 1 ? 170 : 100)); if (a < 1) { for (let k = 0; k < 3; k++) p[j * 4 + k] = Math.max(0, Math.min(255, (p[j * 4 + k] - (1 - a) * F[k]) / Math.max(a, .2))); p[j * 4 + 3] = Math.round(a * 255); } } filo = s; }
  for (let h = 0; h < n; h++) { const i = q[h], a = h < nf ? 0 : Math.max(0, 1 - luz(i) / L0 - .06); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 0; p[i * 4 + 3] = Math.round(a * 255); }
  return { c: recorte() };
}
// Muestra las dos versiones sobre el color del equipo para elegir
async function elegirEscudo(f, color) {
  const o = await lienzo(f, 900), r = sinFondo(o);
  if (!r || !r.c) { di('Ese fondo no es liso y no lo pudimos sacar. El escudo queda como está.'); return o; }
  if (r.ya) return r.c;
  return new Promise(ok => { const d = document.createElement('dialog'); let cual = null; d.className = 'escudos'; d.innerHTML = `<div><h2>Le sacamos el fondo</h2><p>Tocá el que quieras usar.</p><div class="dos"><button type="button"><i style="background:${h(color || '#0f2f63')}"><img alt="" src="${r.c.toDataURL()}"></i>Sin fondo</button><button type="button"><i style="background:${h(color || '#0f2f63')}"><img alt="" src="${o.toDataURL()}"></i>Como estaba</button></div><button type="button" class="b o">Cancelar</button></div>`; document.body.append(d); d.showModal(); const [a, b2, x] = d.querySelectorAll('button'); a.onclick = () => { cual = r.c; d.close(); }; b2.onclick = () => { cual = o; d.close(); }; x.onclick = () => d.close(); d.onclose = () => { d.remove(); ok(cual); }; });
}
async function subirFoto(f, escudo) {
  const c = f instanceof HTMLCanvasElement ? f : await lienzo(f, escudo ? 600 : 1600, !escudo), t = await new Promise(ok => c.toBlob(ok, escudo ? 'image/webp' : 'image/jpeg', escudo ? .9 : .78));
  const d = new FormData(); d.append('file', t, 'foto.' + t.type.split('/')[1]); d.append('upload_preset', PRESET);
  const r = await (await fetch(NUBE, { method: 'POST', body: d })).json(); if (!r.secure_url) throw new Error('No se pudo subir la foto'); return r.secure_url;
}
const elegir = (acepta, varias) => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = acepta; i.multiple = !!varias; i.onchange = () => ok(varias ? i.files : i.files[0]); i.click(); });
const datos = f => Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v.trim()]));
const campo = (id, t, x = '', v = '') => `<label for="${id}">${t}<input id="${id}" name="${id}" value="${h(v)}" ${x}></label>`;
const NAC = 'type="date" required min="1920-01-01" max="' + new Date().toISOString().slice(0, 10) + '"', DOC = 'required minlength="6" maxlength="20"';
function preguntar(t, si, fn, no = 'No, volver') { const d = document.createElement('dialog'); d.innerHTML = `<div><h2>${h(t)}</h2><button class="b">${h(si)}</button><button class="b o">${h(no)}</button></div>`; document.body.append(d); d.showModal(); d.onclose = () => d.remove(); const [x, y] = d.querySelectorAll('button'); y.onclick = () => d.close(); x.onclick = async () => { await con(x, fn); d.close(); }; }
const pelota = `<g transform="rotate(-24 236 92)"><ellipse cx="236" cy="92" rx="74" ry="46" fill="#b5532a"/><path d="M164 100Q236 150 308 100Q290 138 236 138Q182 138 164 100z" fill="#8a3a1b"/><path d="M162 92Q236 66 310 92" fill="none" stroke="#6b2a10" stroke-width="2.5"/></g>`;
const flyer = e => url(e.flyer) ? `<img class="fl" src="${mini(e.flyer, 1080)}" alt="Flyer de ${h(e.nombre)}">` : `<div class="box" style="background:var(--navy);color:#fff"><svg viewBox="150 30 172 124" width="150" aria-hidden="true">${pelota}</svg><h2>${h(e.nombre)}</h2></div>`;
// Una estrella por cada encuentro nacional jugado
const UNA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>';
const estrellas = l => l && l.length ? `<span class="estre" role="img" aria-label="${l.length === 1 ? '1 encuentro nacional' : l.length + ' encuentros nacionales'}" title="${h(l.join(' · '))}">${l.length > 5 ? UNA + '<b>' + l.length + '</b>' : UNA.repeat(l.length)}</span>` : '';
const escudo = e => `<a href="${h(linkEq(e.slug))}"><i style="color:${h(e.color)}"><svg aria-hidden="true"><use href="#camiseta"/></svg>${estrellas(e.estrellas)}${url(e.logo) ? `<img src="${mini(e.logo, 300)}" alt="" loading="lazy" decoding="async">` : ''}</i><b>${h(e.nombre)}</b><small>${h([e.ciudad, e.provincia].filter(Boolean).join(', '))}</small></a>`;

// Lo que ve cualquiera de un encuentro: nunca jugadores, cuentas, contactos ni links
const oblea = e => `<p><b>Oblea ${pesos(e.precio)}</b></p>${e.incluye.length ? `<div class="chips">${e.incluye.map(t => `<span>${h(t)}</span>`).join('')}</div>` : ''}`;
const tarjeta = e => `<a${e.nacional ? ' class="nac"' : ''} href="ficha.html?e=${h(encodeURIComponent(e.slug))}">${url(e.flyer) ? `<img src="${mini(e.flyer, 720)}" alt="" loading="lazy" decoding="async">` : ''}<span>${e.nacional ? '<em>Encuentro nacional de ARVET</em>' : ''}<b>${h(e.nombre)}</b>${h(cuando(e))}<br>${h(e.lugar)}<small class="nota">Organiza ${h(e.organiza)}</small><i class="ob">Oblea ${pesos(e.precio)}</i>${e.incluye.length ? `<small>Incluye ${h(e.incluye.join(', ').toLowerCase())}</small>` : ''}</span></a>`;
async function pagFicha() {
  const e = await api('ficha', { slug: P.get('e') || '' }); document.title = e.nombre + ' en ARVET';
  app.innerHTML = `<div class="col">${flyer(e)}<div>${e.nacional ? '<p class="para">Encuentro nacional de ARVET</p>' : ''}<h1>${h(e.nombre)}</h1><p>${h(cuando(e))}<br>${h(e.lugar)}<br>Organiza ${h(e.organiza)}</p></div>
  ${e.paso ? '<p><b>Este encuentro ya se jugó.</b></p>' : `<a class="b o s" target="_blank" rel="noopener" href="${h(mapaDe(e))}">Cómo llegar</a>`}
  <div class="box">${oblea(e)}${e.deslinde ? '<p>Cada jugador firma un deslinde.</p>' : ''}</div>${verInfo(e.info)}
  ${e.paso ? '' : `<a class="b si" href="panel.html">Quiero participar con mi equipo</a><p class="nota">Entra el responsable del equipo y habla con el que organiza. Si sos jugador, pedile el link al encargado del tuyo.</p>`}</div>`;
}

/* ===================== PORTADA ===================== */
let D = null, pais = '', V = {}, F = {};
// Muestra al instante lo último que se vio y lo actualiza apenas contesta el servidor
async function conMemoria(a, datos, pinta) {
  const k = 'arvet_v_' + a + '_' + (datos.slug || ''), v = guarda(k); let ya = false;
  if (v) try { pinta(JSON.parse(v)); ya = true; abrir(); } catch { }
  try { const r = await api(a, datos), t = JSON.stringify(r); if (!ya || t !== v) pinta(r); guarda(k, t); }
  catch (e) { if (!/conexión/.test(e.message)) guarda(k, null); if (!ya || !/conexión/.test(e.message)) throw e; }
}
const portada = () => conMemoria('inicio', {}, verPortada);
function verPortada(r) {
  D = r;
  const paises = [...new Set(D.equipos.map(e => e.pais).filter(Boolean))];
  $('nums').innerHTML = `<div><b>${D.equipos.length}</b>equipos</div><div><b>${D.equipos.reduce((s, e) => s + e.jugadores, 0)}</b>jugadores</div><div><b>${paises.length}</b>${paises.length === 1 ? 'país' : 'países'}</div>`;
  const L = [...(D.encuentros || [])].sort((a, b) => (b.nacional ? 1 : 0) - (a.nacional ? 1 : 0)), A = D.arvet && D.arvet.ultimo; $('nacional').hidden = !A; $('leyenda').hidden = !D.equipos.some(e => e.estrellas && e.estrellas.length);
  if (A) $('nacional').innerHTML = `${url(A.foto) ? `<img src="${mini(A.foto, 900)}" alt="${h(A.nombre)} de ARVET" loading="lazy" decoding="async">` : ''}<div><h2>${h(A.nombre)}</h2><p>${h(dia(A.fecha))}, ${h(A.lugar)}.${A.equipos ? ` Jugaron ${A.equipos} equipos.` : ''} Lo organizó ARVET, la agrupación que junta a los veteranos de todo el país.</p><a class="b o" href="${h(linkEq('argentino-arvet'))}">Ver los nacionales</a></div>`;
  $('encs').innerHTML = L.map(tarjeta).join(''); $('prox').querySelector('h2').textContent = L.length ? 'Próximos encuentros' : '¿Buscás un encuentro?';
  const pinta = () => {
    const q = $('q').value.trim().toLowerCase(), l = D.equipos.filter(e => (!pais || e.pais === pais) && (e.nombre + ' ' + e.ciudad + ' ' + e.provincia).toLowerCase().includes(q));
    $('paises').innerHTML = ['', ...paises].map(p => `<button type="button" data-a="pais:${h(p)}" aria-pressed="${p === pais}">${h(p || 'Todos')}</button>`).join('');
    $('eqs').innerHTML = l.map(escudo).join('') || '<p>No encontramos ese equipo.</p>';
  };
  $('q').oninput = pinta; F.pais = p => { pais = p; pinta(); }; pinta();
}

/* ===================== PAGINA DEL EQUIPO ===================== */
const pagEquipo = () => conMemoria('equipo', { slug: P.get('slug') || '' }, verEquipo);
const iniciales = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
// Del color del equipo salen los demás: uno más oscuro y el de las letras que se lee encima
function paleta(c) {
  const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), lin = v.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4), l = .2126 * lin[0] + .7152 * lin[1] + .0722 * lin[2], claro = l > .3, f = k => 'rgb(' + v.map(x => Math.round(x * k)).join() + ')';
  const o = document.documentElement.style, k = l > .16 ? .62 : 1; o.setProperty('--eq', c); o.setProperty('--fondo', claro ? '#152a52' : f(k)); o.setProperty('--hondo', claro ? '#0a1630' : f(k * .5)); o.setProperty('--vivo', l < .03 ? '#7fd6ff' : l > .3 ? c : 'rgb(' + v.map(x => Math.round(x + (255 - x) * .55)).join() + ')');
}
const ficha = (g, eq) => `<li class="fi${g.avatar ? ' con' : ''}">${g.avatar ? `<img src="${mini(g.avatar, 420, 1.25)}" alt="${h(g.nombre)}" loading="lazy" decoding="async">` : `<svg aria-hidden="true"><use href="#camiseta"/></svg><i aria-hidden="true">${h(iniciales(g.nombre))}</i>`}${g.rol !== 'Jugador' ? `<em>${h(g.rol)}</em>` : ''}<b>${h(g.nombre)}</b></li>`;
// ARVET no es un equipo: es la agrupación. Su página cuenta quiénes la llevan y el encuentro nacional
function verArvet(e) {
  const N = e.nacionales || [], todas = N.flatMap(x => x.fotos); e.fotos = todas; document.title = 'ARVET, la agrupación'; app.className = 'equipo arvet'; paleta('#0f2f63'); const ig = (e.instagram.match(/^@?([\w.]{2,30})$/) || [])[1];
  app.innerHTML = `<section class="tapa-eq foto">${e.fotos[0] ? `<img class="fdo" src="${mini(e.fotos[0], 1400)}" alt="">` : ''}<div><div class="tx"><img class="esc" src="images/ARVET.webp" width="120" height="120" alt=""><h1>Agrupación de Rugby de Veteranos</h1><p class="de">Los que organizan los encuentros nacionales.</p></div></div></section>
  ${e.historia ? `<section class="sec histo"><h2>Qué es ARVET</h2><div><p>${h(e.historia)}</p>${e.fundacion ? `<p><b>Desde:</b> ${h(e.fundacion)}</p>` : ''}</div></section>` : ''}
  ${N.map(x => `<section class="sec nacio"><div><h2>${h(x.nombre)}</h2><p>${h(dia(x.fecha))}, ${h(x.lugar)}</p></div>${x.equipos.length + x.otros.length ? `<div><h3>Los ${x.equipos.length + x.otros.length} equipos que jugaron</h3><ul class="jug">${x.equipos.map(q => `<li><a href="${h(linkEq(q.slug))}">${q.logo ? `<img src="${mini(q.logo, 160)}" alt="" loading="lazy" decoding="async">` : `<i>${h(iniciales(q.nombre))}</i>`}<b>${h(q.nombre)}</b></a></li>`).join('')}${x.otros.map(q => `<li><span><i>${h(iniciales(q))}</i><b>${h(q)}</b></span></li>`).join('')}</ul></div>` : ''}${x.fotos.length ? mosaico({ nombre: x.nombre, fotos: x.fotos }, todas.indexOf(x.fotos[0])) : ''}</section>`).join('')}
  ${e.gente.length ? `<section class="sec llevan"><h2>Quiénes la llevan adelante</h2><ul>${e.gente.map(g => `<li><i>${g.avatar ? `<img src="${mini(g.avatar, 200, 1)}" alt="" loading="lazy" decoding="async">` : h(iniciales(g.nombre))}</i><b>${h(g.nombre)}</b></li>`).join('')}</ul></section>` : ''}
  ${ig ? `<section class="sec cierre"><h2>Seguinos</h2><div class="bs"><a class="b" target="_blank" rel="noopener" href="https://instagram.com/${h(ig)}">Instagram de ARVET</a></div></section>` : ''}`; visor(e);
}
function visor(e) {
  F.foto = i => { i = +i; const d = document.createElement('dialog'), n = e.fotos.length, pone = k => { i = (k + n) % n; d.querySelector('img').src = url(e.fotos[i]).replace('/upload/v', '/upload/c_limit,w_1600,f_auto,q_auto/v'); d.querySelector('span').textContent = (i + 1) + ' de ' + n; }; d.className = 'visor'; d.innerHTML = `<div><img alt="Foto de ${h(e.nombre)}"><p>${n > 1 ? '<button type="button" class="b o s">Anterior</button>' : ''}<span></span>${n > 1 ? '<button type="button" class="b o s">Siguiente</button>' : ''}<button type="button" class="b s">Cerrar</button></p></div>`; document.body.append(d); pone(i); d.showModal(); const B = [...d.querySelectorAll('button')]; B.at(-1).onclick = () => d.close(); if (n > 1) { B[0].onclick = () => pone(i - 1); B[1].onclick = () => pone(i + 1); } d.onclick = x => { if (x.target === d) d.close(); }; d.onkeydown = x => { if (x.key === 'ArrowLeft') pone(i - 1); if (x.key === 'ArrowRight') pone(i + 1); }; d.onclose = () => d.remove(); };
}
const mosaico = (e, desde = 0) => `<div class="mosaico n${Math.min(e.fotos.length, 8)}">${e.fotos.map((f, i) => `<button type="button" data-a="foto:${desde + i}" aria-label="Agrandar foto ${i + 1}"><img src="${mini(f, 900)}" alt="Foto de ${h(e.nombre)}" loading="lazy" decoding="async"></button>`).join('')}</div>`;
function verEquipo(e) {
  if (e.arvet) return verArvet(e);
  const ig = (e.instagram.match(/^@?([\w.]{2,30})$/) || e.instagram.match(/instagram\.com\/([\w.]{2,30})/) || [])[1], anio = (e.fundacion.match(/(19|20)\d\d/) || [])[0];
  document.title = e.nombre + ' en ARVET'; paleta(e.color);
  const guian = e.gente.filter(g => g.rol !== 'Jugador'), juegan = e.gente.filter(g => g.rol === 'Jugador'), TOPE = 12, grupo = (t, l) => l.length ? `<div class="gr"><h3>${t}</h3><ul class="plantel">${l.map(g => ficha(g)).join('')}</ul>${l.length > TOPE ? b('Ver los ' + l.length, 'todos', 'o') : ''}</div>` : '';
  const datos = [[e.gente.length, e.gente.length === 1 ? 'jugador' : 'jugadores'], e.jugados ? [e.jugados, e.jugados === 1 ? 'encuentro' : 'encuentros'] : 0, anio ? [anio, 'desde'] : 0].filter(Boolean);
  app.className = 'equipo';
  app.innerHTML = `<section class="tapa-eq${e.fotos.length ? ' foto' : ''}">${e.fotos.length ? `<img class="fdo" src="${mini(e.fotos[e.fotos.length - 1], 1400)}" alt="">` : ''}<div>
    <div class="percha" aria-hidden="true"><svg><use href="#camiseta"/></svg>${estrellas(e.estrellas)}${url(e.logo) ? `<img src="${mini(e.logo, 420)}" alt="">` : `<i>${h(iniciales(e.nombre))}</i>`}</div>
    <div class="tx"><p class="lu">${h([e.ciudad, e.provincia, e.pais].filter(Boolean).join(', '))}</p><h1>${h(e.nombre)}</h1>${e.descripcion ? `<p class="de">${h(e.descripcion)}</p>` : ''}${e.estrellas && e.estrellas.length ? `<p class="nal">${estrellas(e.estrellas)}<span>${h(e.estrellas.join(' · '))}</span></p>` : ''}<dl>${datos.map(([n, t]) => `<div><dt>${h(t)}</dt><dd>${h(n)}</dd></div>`).join('')}</dl></div></div></section>
  ${e.gente.length ? `<section class="sec oscura"><h2>El plantel</h2>${grupo('Los que lo llevan adelante', guian)}${grupo(guian.length ? 'Jugadores' : '', juegan)}</section>` : ''}
  ${e.fotos.length ? `<section class="sec"><h2>En la cancha y en la mesa</h2>${mosaico(e)}</section>` : ''}
  ${e.historia ? `<section class="sec histo"><h2>Quiénes somos</h2><div><p>${h(e.historia)}</p>${e.fundacion ? `<p><b>Desde:</b> ${h(e.fundacion)}</p>` : ''}</div></section>` : ''}
  ${e.pasados.length ? `<section class="sec"><h2>Dónde estuvimos</h2><ul class="li">${e.pasados.map(x => `<li><span><b>${h(x.nombre)}</b><small>${h(dia(x.fecha))}, ${h(x.lugar)}</small></span></li>`).join('')}</ul></section>` : ''}
  <section class="sec cierre"><h2>${e.gente.length > 1 ? 'Pasala en el grupo' : 'Sumá a los tuyos'}</h2><p>${e.gente.length > 1 ? 'Que todos vean al equipo.' : 'El encargado les manda el link del plantel y cada uno se suma con su foto.'}</p><div class="bs">${waBtn('Compartir por WhatsApp', 'Mirá la página de ' + e.nombre + ' en ARVET: ' + linkEq(e.slug), '')}${ig ? `<a class="b o" target="_blank" rel="noopener" href="https://instagram.com/${h(ig)}">Ver Instagram</a>` : ''}</div></section>`;
  F.todos = () => V.btn.closest('.gr').classList.add('todos');
  visor(e);
  // la camiseta de la tapa se hamaca apenas con el scroll
  const per = app.querySelector('.percha'); let uy = scrollY, a = 4, v = 0, anda = false; const q = () => { v += (-a * .02) - v * .035; a = Math.max(-9, Math.min(9, a + v)); per.style.transform = `rotate(${a.toFixed(2)}deg)`; if (Math.abs(a) + Math.abs(v) > .03) requestAnimationFrame(q); else anda = false; }, dale = () => { if (!anda) { anda = true; requestAnimationFrame(q); } };
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { dale(); onscroll = () => { const d = scrollY - uy; uy = scrollY; if (scrollY < innerHeight) { v += Math.max(-1.2, Math.min(1.2, d * .012)); dale(); } }; }
}

/* ===================== ENCUENTRO (jugador) ===================== */
const textoLista = (e, eq, l, link) => `${e.nombre}, ${cuando(e)}\n${eq}, ya somos ${l.length}:\n${l.map((n, i) => i + 1 + '. ' + n).join('\n')}\n\n¿Quién más viene? Anotate acá: ${linkJug(link)}`;
const textoJug = (e, eq, link) => `${eq}: ${e.nombre}\n${cuando(e)}\n${e.lugar}\nOblea ${pesos(e.precio)}\n\nAnotate y subí el comprobante acá: ${linkJug(link)}`;
const mapaDe = e => url(e.mapa) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.lugar);
const verInfo = l => l && l.length ? `<div class="info"><h2>Información</h2>${l.map((x, i) => x.d ? `<details${l.length < 3 ? ' open' : ''}><summary>${h(x.t || 'Para tener en cuenta')}</summary><p>${h(x.d)}</p></details>` : `<p class="solo"><b>${h(x.t)}</b></p>`).join('')}</div>` : '';
const bajarArchivo = async (dato, nombre) => { const f = await (await fetch(dato)).blob(), ext = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/msword': '.doc' }[f.type] || '.docx', a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nombre.replace(/\.[a-z]{3,4}$/i, '') + ext; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
function verEncuentro() {
  const e = D, n = e.lista.length;
  app.innerHTML = `<div class="col">${flyer(e)}<div><h1>${h(e.nombre)}</h1><p>${h(cuando(e))}<br>${h(e.lugar)}<br>Organiza ${h(e.organiza)}</p><p><b>Jugás con ${h(e.equipo)}</b></p></div>
  ${e.paso ? '' : `<a class="b o s" target="_blank" rel="noopener" href="${h(mapaDe(e))}">Cómo llegar</a>`}
  <div class="box"><p><b>Oblea ${pesos(e.precio)}</b></p>${e.incluye.length ? `<div class="chips">${e.incluye.map(t => `<span>${h(t)}</span>`).join('')}</div>` : ''}</div>
  ${e.paso ? '<p><b>Este encuentro ya se jugó.</b></p>' : `<form data-f="mail"><div><h2>¿Vas? Poné tu mail</h2><p>Si ya te anotaste, ponelo igual: ves tu lugar y podés subir el comprobante.</p></div>${campo('mail', 'Tu mail', 'type="email" required autocomplete="email"', guarda('arvet_mail'))}<button class="b si">Seguir</button></form>`}
  ${verInfo(e.info)}
  ${e.deslinde && !e.paso ? `<div class="box"><h2>Hay que firmar un deslinde</h2><p>Lo pide el organizador. Primero anotate y después lo bajás, lo firmás y le subís una foto desde acá mismo.</p>${b('Ver el deslinde', 'deslinde', 'o s')}</div>` : ''}
  <div><h2>${n ? 'Ya ' + (n > 1 ? 'se anotaron ' : 'se anotó ') + n + ' de ' + h(e.equipo) : 'Todavía no se anotó nadie'}</h2>${n ? `<ul class="li">${e.lista.map((g, i) => `<li><span>${i + 1}. ${h(g)}</span></li>`).join('')}</ul>` : ''}</div>
  ${waBtn('Pasarlo en el grupo del equipo', textoJug(e, e.equipo, slugE()), '', 'o')}</div>`;
}
const slugE = () => P.get('e') || '';
function verDatos(r) {
  const f = r.falta, C = { nombre: campo('nombre', 'Nombre completo', 'required autocomplete="name"'), nac: campo('nac', 'Fecha de nacimiento', NAC), dni: campo('dni', 'DNI o documento', DOC), cel: campo('cel', 'Celular', 'type="tel" required minlength="8" autocomplete="tel" placeholder="Con característica"') };
  app.innerHTML = `<div class="col"><div><button class="lk" data-a="volver">Volver</button><h1>${r.nombre ? 'Hola, ' + h(r.nombre.split(' ')[0]) : 'Es tu primera vez'}</h1><p>${r.nombre ? (f.length ? 'Nos falta un dato tuyo:' : 'Ya tenemos tus datos.') : 'Lo cargás ahora y nunca más.'}</p></div>
  <form data-f="anotar">${f.map(k => C[k]).join('')}<div id="soyde"></div><button class="b si">Me anoto</button></form>
  <p class="nota">Tus datos son para el seguro. En la lista se ve solo tu nombre, y tu foto en la página del equipo.</p></div>`;
  primera(r);
}
// La primera vez con un equipo: ¿es del plantel o va de invitado? Si es del plantel, le pedimos la foto
let fotoMia = '';
function primera(r) {
  const c = $('soyde'), n = D.equipo; if (r.delEquipo) { c.hidden = true; return; }
  c.innerHTML = `<fieldset class="op"><legend>Es tu primera vez con ${h(n)}</legend><label><input type="radio" name="delEquipo" value="si" required><span>Soy del equipo</span></label><label><input type="radio" name="delEquipo" value="no" required><span>Voy de invitado</span></label></fieldset><div class="box perfil" hidden><i>${fotoMia ? `<img src="${mini(fotoMia, 200, 1)}" alt="">` : ''}</i><div><p><b>Subí tu foto de perfil</b></p><p class="nota">Cuando el encargado te apruebe, aparecés en el plantel de ${h(n)}. Mejor de frente y con buena luz.</p></div>${b(fotoMia ? 'Cambiar la foto' : 'Elegir foto', 'miperfil', 'o s')}<p class="nota">¿No tenés una a mano? Anotate igual y la subís después.</p></div>`;
  c.onchange = x => { if (x.target.name === 'delEquipo') c.querySelector('.perfil').hidden = x.target.value !== 'si' || r.tieneFoto; };
}
function verLugar(r) {
  const e = D, llave = guarda('arvet_llave_' + slugE()), p = r.pago;
  app.innerHTML = `<div class="col"><div><h1>${p === '2' ? '¡Listo, nos vemos!' : 'Ya estás anotado'}</h1><p>${h(r.nombre)}, con <b>${h(r.equipo)}</b><br>${h(e.nombre)}, ${h(cuando(e))}</p></div>
  ${r.pideFirma && !r.firmo ? `<p class="nota">${p === '0' ? 'Te quedan dos cosas: el pago y el deslinde.' : 'Te queda firmar el deslinde.'}</p>` : ''}
  ${p === '2' ? `<div class="box"><p><b>Tu pago ${r.efectivo ? 'en efectivo ' : ''}está confirmado.</b></p></div>` : p === '1' ? `<div class="box"><p><b>Tu comprobante ya llegó.</b> Lo confirma el dueño de la cuenta, no hace falta mandarlo al grupo.</p>${b('Cambiar el comprobante', 'sube', 'o s')}</div>` : p === '3' ? `<div class="box"><p>Avisaste que pagás en efectivo. Dale <b>${pesos(r.precio)}</b> a ${h(r.cobro.titular)} y él lo confirma.</p>${b('Mejor transfiero', 'tipo:transferencia', 'o s')}</div>`
      : `<div class="box"><p>Transferí <b>${pesos(r.precio)}</b> a:</p><p><b style="font-size:22px;overflow-wrap:anywhere">${h(r.cobro.alias)}</b><br>${h(r.cobro.titular)}</p>${b('Copiar alias', 'copiar:' + r.cobro.alias, 'o s')}${b('Subir comprobante', 'sube', 'si')}${b('Pago en efectivo', 'tipo:efectivo', 'o')}<p class="nota">¿Lo hacés después? Volvé a tocar el link, poné tu mail y seguís desde acá.</p></div>`}
  ${r.pideFirma ? r.firmo ? `<div class="box"><p><b>Tu deslinde firmado ya llegó.</b></p>${b('Cambiarlo', 'firma', 'o s')}</div>` : `<div class="box"><h2>El deslinde</h2><ol class="pas"><li>Bajalo${b('Bajar el deslinde', 'deslinde', 'o s')}</li><li>Imprimilo, completalo y firmalo</li><li>Sacale una foto y subila${b('Subir firmado', 'firma', 'si s')}</li></ol></div>` : ''}
  ${llave && r.delPlantel ? r.foto ? `<div class="box perfil"><i><img src="${mini(r.foto, 200, 1)}" alt="Tu foto"></i><div><p><b>${r.espera ? 'Tu foto está lista' : 'Así te ven en ' + h(r.equipo)}</b></p>${r.espera ? `<p class="nota">Aparecés en el plantel cuando te apruebe el encargado.</p>` : ''}</div>${b('Cambiar mi foto', 'mifoto', 'o s')}</div>` : `<div class="box perfil"><i></i><div><p><b>Te falta la foto</b></p><p class="nota">Es para el plantel de ${h(r.equipo)}.</p></div>${b('Subir mi foto', 'mifoto', 'o s')}</div>` : ''}
  <div><h2>${h(r.equipo)}: van ${r.lista.length}</h2><ul class="li">${r.lista.map((n, i) => `<li><span>${i + 1}. ${h(n)}</span></li>`).join('')}</ul></div>
  ${waBtn('Compartir la lista en el grupo', textoLista(e, r.equipo, r.lista, slugE()), '', 'o')}${b('Ver el encuentro', 'volver', 'o')}${llave && (p === '0' || p === '3') ? b('Me bajo', 'bajo', 'o') : ''}</div>`;
}
async function pagEncuentro() {
  const slug = slugE(), traer = async () => { D = await api('encuentro', { slug }); };
  let mail = ''; await traer(); document.title = D.nombre + ' en ARVET'; verEncuentro();
  F.volver = async () => { verEncuentro(); await traer(); verEncuentro(); };
  F.copiar = async (...a) => { try { await navigator.clipboard.writeText(a.join(':')); di('Alias copiado'); } catch { di('Copialo a mano: ' + a.join(':')); } };
  F.tipo = t => con(V.btn, async () => verLugar(await api('pagoJugador', { slug, mail, tipo: t })));
  F.sube = async () => { const btn = V.btn, f = await elegir('image/*,application/pdf'); if (f) await con(btn, async () => { const r = await api('pagoJugador', { slug, mail, archivo: await achicar(f) }); verLugar(r); di('Comprobante enviado'); }); };
  F.deslinde = () => con(V.btn, async () => { const r = await api('deslinde', { slug }); await bajarArchivo(r.archivo, r.nombre); di('Deslinde bajado. Buscalo en Descargas.'); });
  F.firma = async () => { const btn = V.btn, f = await elegir('image/*,application/pdf'); if (f) await con(btn, async () => { verLugar(await api('firmarDeslinde', { slug, mail, archivo: await achicar(f) })); di('Deslinde enviado'); }); };
  F.mifoto = async () => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { verLugar(await api('miFoto', { llave: guarda('arvet_llave_' + slug), avatar: await subirFoto(f) })); di('Foto guardada'); }); };
  F.miperfil = async () => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { fotoMia = await subirFoto(f); setTimeout(() => btn.textContent = 'Cambiar la foto'); btn.closest('.perfil').querySelector('i').innerHTML = `<img src="${mini(fotoMia, 200, 1)}" alt="Tu foto">`; di('Foto lista'); }); };
  F.bajo = () => preguntar('¿Te bajás del encuentro?', 'Sí, me bajo', async () => { await api('meBajo', { llave: guarda('arvet_llave_' + slug) }); guarda('arvet_llave_' + slug, null); await F.volver(); di('Ya no estás en la lista'); });
  V.mail = async f => { mail = datos(f).mail; const r = await api('buscarMail', { slug, mail }); guarda('arvet_mail', mail); r.anotado ? verLugar(r) : verDatos(r); scrollTo(0, 0); };
  V.anotar = async f => { const d = datos(f), r = await api('anotarme', { ...d, slug, mail, avatar: d.delEquipo === 'si' ? fotoMia : '' }); if (r.llave) guarda('arvet_llave_' + slug, r.llave); verLugar(r); scrollTo(0, 0); };
}

/* ===================== INVITACION (responsable del equipo) ===================== */
// Entrar con el código del mail. pinta(mail) dibuja el paso y listo() sigue cuando entró
function ingreso(pinta, listo) {
  Object.assign(V, {
    pedir: async f => { const m = datos(f).mail; await api('pedirCodigo', { mail: m }); guarda('arvet_mail', m); V.mailCod = m; pinta(m); },
    codigo: async f => { const r = await api('entrar', { mail: V.mailCod, codigo: datos(f).codigo }); guarda('arvet_pase', r.pase); await listo(); }
  }); F.otromail = () => pinta('');
}
const formMail = t => `<form data-f="pedir">${campo('mail', 'Tu mail', 'type="email" required autocomplete="email"', guarda('arvet_mail'))}<button class="b si">${t}</button></form>`;
const formCodigo = () => `<form data-f="codigo">${campo('codigo', 'Código de 6 números', 'inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9 ]{6,7}" title="6 números" style="font-size:32px;letter-spacing:.2em"')}<button class="b si">Entrar</button></form>`;
const mandaLink = (e, eq, link) => `<div class="box av"><h2>El link para tus jugadores</h2><p>Este sí va al grupo de ${h(eq)}. Ahí se anotan y le pagan a tu equipo.</p>${waBtn('Mandarlo al grupo', textoJug(e, eq, link), '', 'si')}${b('Copiar el link', 'copialink:' + link, 'o s')}</div>`;
F.copialink = async l => { try { await navigator.clipboard.writeText(linkJug(l)); di('Link copiado'); } catch { di('No se pudo copiar. Mandalo con el botón de WhatsApp.', true); } };
async function pagInvitacion() {
  const invita = P.get('i') || '', traer = async () => { D = await api('invitacion', { invita, pase: guarda('arvet_pase') }); if (!D.entro) guarda('arvet_pase', null); };
  let cual = '', poniendo = false;
  const pinta = mail => {
    const e = D, q = D.entro && (D.equipos.find(x => x.id === cual) || D.equipos[0]), arriba = `<div><p class="para">Invitación para el responsable del equipo</p><h1>${h(e.nombre)}</h1><p>${h(cuando(e))}<br>${h(e.lugar)}<br>Organiza ${h(e.organiza)}</p></div>`;
    let paso;
    if (e.paso) paso = '<p><b>Este encuentro ya se jugó.</b></p>';
    else if (!D.entro) paso = mail ? `<div><button class="lk" data-a="otromail">Volver</button><h2>Poné el código</h2><p>Si <b>${h(mail)}</b> es de un responsable, le llega en un minuto. Mirá también en correo no deseado.</p></div>${formCodigo()}<p class="nota">¿No llega? Pedile al que maneja tu equipo en ARVET que te sume en Responsables.</p>`
      : `<div class="box"><h2>Cómo sigue</h2><ol class="pas"><li>Entrás con tu mail y aceptás o rechazás</li><li>Ponés el alias donde te pagan tus jugadores</li><li>Te damos otro link, el que va al grupo de tu equipo</li></ol></div><div><h2>Soy responsable del equipo</h2><p>Manager, capitán o tesorero. Sin clave: te mandamos un código.</p></div>${formMail('Entrar para responder')}<a class="b o" href="sumar.html?i=${h(encodeURIComponent(invita))}">Mi equipo todavía no está en ARVET</a>`;
    else if (!q) paso = D.enVerificacion.length ? `<div class="box"><p><b>${h(D.enVerificacion[0])}</b> está en verificación. Apenas esté activo te avisamos por mail y respondés la invitación.</p></div>` : `<div class="box"><p>Tu mail no es responsable de ningún equipo, así que no podés responder. Pedile al que maneja tu equipo en ARVET que te sume.</p></div><a class="b o" href="sumar.html?i=${h(encodeURIComponent(invita))}">Mi equipo todavía no está</a>${b('Entrar con otro mail', 'salirinv', 'o')}`;
    else if (q.estado === 'acepto') paso = `<div><h2>${h(q.nombre)} va</h2><p>Tus jugadores le pagan a <b>${h(q.alias)}</b>, ${h(q.titular)}.</p></div>${mandaLink(e, q.nombre, q.link)}<a class="b o" href="panel.html?par=${h(q.participaId)}">Ver quién se anotó y quién pagó</a>`;
    else if (poniendo) paso = `<div><button class="lk" data-a="noaun">Volver</button><h2>¿Dónde te pagan tus jugadores?</h2><p>La plata de ${h(q.nombre)} la juntan ustedes. Puede ser tu cuenta o la del tesorero.</p></div><form data-f="acepta">${campo('alias', 'Alias o CBU', 'required maxlength="60"', q.alias)}${campo('titular', 'Dueño de la cuenta', 'required maxlength="80"', q.titular)}<button class="b si">Aceptar y ver mi link</button></form>`;
    else paso = `<div><h2>${q.estado === 'rechazo' ? 'Dijiste que ' + h(q.nombre) + ' no va' : '¿Va ' + h(q.nombre) + '?'}</h2>${q.organiza ? '<p>Lo organiza tu club. Igual hay que aceptar, para poner la cuenta donde pagan tus jugadores.</p>' : ''}</div>${q.estado === 'rechazo' ? b('Cambié de idea, vamos', 'vamos', 'si') : `<div class="dos">${b('Sí, vamos', 'vamos', 'si')}${b('No podemos', 'novamos', 'o')}</div>`}`;
    app.innerHTML = `<div class="col">${arriba}${D.entro && D.equipos.length > 1 && !e.paso ? `<div class="chips">${D.equipos.map(x => `<button type="button" data-a="cualinv:${h(x.id)}" aria-pressed="${x === q}">${h(x.nombre)}</button>`).join('')}</div>` : ''}${paso}
    ${D.entro && q && q.estado === 'acepto' ? '' : `<p class="ojo"><b>¿Sos jugador?</b> Este link no es para vos. Pedile el tuyo al encargado de tu equipo.</p>`}
    ${url(e.flyer) ? `<img class="fl" src="${mini(e.flyer, 1080)}" alt="Flyer de ${h(e.nombre)}">` : ''}<div class="box"><p><b>Oblea ${pesos(e.precio)}</b></p>${e.incluye.length ? `<div class="chips">${e.incluye.map(t => `<span>${h(t)}</span>`).join('')}</div>` : ''}${e.deslinde ? '<p>Cada jugador tiene que firmar un deslinde. Lo baja y lo sube desde su link.</p>' : ''}</div>${verInfo(e.info)}</div>`;
  };
  ingreso(m => { pinta(m); scrollTo(0, 0); }, async () => { await traer(); pinta(); scrollTo(0, 0); });
  const mio = () => (D.equipos.find(x => x.id === cual) || D.equipos[0]).id;
  Object.assign(F, {
    cualinv: id => { cual = id; poniendo = false; pinta(); }, vamos: () => { poniendo = true; pinta(); $('alias').focus(); }, noaun: () => { poniendo = false; pinta(); }, salirinv: async () => { guarda('arvet_pase', null); await traer(); pinta(); },
    novamos: () => preguntar('¿Le avisamos al organizador que no van?', 'Sí, no vamos', async () => { await api('responder', { invita, equipoId: mio(), va: false, pase: guarda('arvet_pase') }); await traer(); pinta(); })
  });
  V.acepta = async f => { await api('responder', { ...datos(f), invita, equipoId: mio(), va: true, pase: guarda('arvet_pase') }); poniendo = false; await traer(); pinta(); scrollTo(0, 0); };
  await traer(); document.title = 'Invitación: ' + D.nombre; pinta();
}

/* ===================== LINK DE PLANTEL ===================== */
const CAMPOS = () => ({ nombre: campo('nombre', 'Nombre completo', 'required autocomplete="name"'), nac: campo('nac', 'Fecha de nacimiento', NAC), dni: campo('dni', 'DNI o documento', DOC), cel: campo('cel', 'Celular', 'type="tel" required minlength="8" autocomplete="tel" placeholder="Con característica"') });
async function pagPlantel() {
  const slug = slugE(), e = await api('verPlantel', { slug }); let mail = ''; document.title = 'Sumate a ' + e.nombre;
  const cab = t => `<div class="cabpla">${url(e.logo) ? `<img src="${mini(e.logo, 300)}" alt="">` : ''}<h1>${t}</h1></div>`, fin = esta => { app.innerHTML = `<div class="col">${cab(esta === 'si' ? 'Ya estás en el plantel' : '¡Listo!')}<p>${esta === 'si' ? `Ya sos parte de <b>${h(e.nombre)}</b>. Si algún dato está mal, avisale al encargado.` : `Tu pedido le llegó al encargado de <b>${h(e.nombre)}</b>. Cuando te apruebe, aparecés en la página del equipo.`}</p><a class="b" href="${h(linkEq(e.slug))}">Ver la página del equipo</a></div>`; scrollTo(0, 0); };
  const ini = () => app.innerHTML = `<div class="col">${cab('Sumate al plantel de ' + h(e.nombre))}<p>Vas a aparecer en la página del equipo y tus datos quedan listos para los encuentros.</p><form data-f="mail">${campo('mail', 'Tu mail', 'type="email" required autocomplete="email"', guarda('arvet_mail'))}<button class="b si">Seguir</button></form></div>`;
  F.volver = ini; ini();
  F.miperfil = async () => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { fotoMia = await subirFoto(f); setTimeout(() => btn.textContent = 'Cambiar la foto'); btn.closest('.perfil').querySelector('i').innerHTML = `<img src="${mini(fotoMia, 200, 1)}" alt="Tu foto">`; di('Foto lista'); }); };
  V.mail = async f => { mail = datos(f).mail; const r = await api('buscarPlantel', { slug, mail }); guarda('arvet_mail', mail); if (r.esta) return fin(r.esta); const C = CAMPOS();
    app.innerHTML = `<div class="col"><div><button class="lk" data-a="volver">Volver</button><h1>${r.nombre ? 'Hola, ' + h(r.nombre.split(' ')[0]) : 'Tus datos'}</h1><p>${r.nombre ? (r.falta.length ? 'Nos falta un dato tuyo:' : 'Ya tenemos tus datos.') : 'Los cargás ahora y nunca más.'}</p></div><form data-f="sumarme">${r.falta.map(k => C[k]).join('')}${r.tieneFoto ? '' : `<div class="box perfil"><i>${fotoMia ? `<img src="${mini(fotoMia, 200, 1)}" alt="">` : ''}</i><div><p><b>Subí tu foto de perfil</b></p><p class="nota">Mejor de frente y con buena luz. Si no tenés una a mano, seguí igual.</p></div>${b(fotoMia ? 'Cambiar la foto' : 'Elegir foto', 'miperfil', 'o s')}</div>`}<button class="b si">Sumarme a ${h(e.nombre)}</button></form><p class="nota">En la página se ven tu nombre y tu foto. El resto lo ven solo los encargados.</p></div>`; scrollTo(0, 0); };
  V.sumarme = async f => fin((await api('sumarmePlantel', { ...datos(f), slug, mail, avatar: fotoMia })).esta);
}

/* ===================== SUMAR EQUIPO ===================== */
async function pagSumar() {
  let escudoListo = null; const vista = document.createElement('div'); vista.className = 'escudos'; $('logo').closest('label').after(vista);
  $('logo').onchange = x => con(null, async () => { const f = x.target.files[0]; escudoListo = null; vista.innerHTML = ''; if (!f) return; try { escudoListo = await elegirEscudo(f); } finally { if (!escudoListo) x.target.value = ''; } if (escudoListo) vista.innerHTML = `<i style="background:#0f2f63"><img alt="Tu escudo" src="${escudoListo.toDataURL()}"></i>`; });
  V.sumar = async f => {
    const d = datos(f); if (escudoListo) d.logo = await subirFoto(escudoListo, true);
    if (P.get('i')) d.invita = P.get('i');
    await api('pedirEquipo', d);
    app.innerHTML = `<div class="col"><h1>¡Gracias, ${h(d.tuNombre.split(' ')[0])}!</h1><div class="box"><p>Recibimos los datos de <b>${h(d.nombre)}</b>.</p><p><b>Nos vamos a poner en contacto con vos por WhatsApp</b> para confirmar que el equipo es tuyo. Es una charla corta: así cuidamos que en ARVET todos los equipos sean de verdad.</p></div><p>Te escribimos al <b>${h(d.cel)}</b>. Cuando esté verificado te avisamos por mail${d.invita ? ' y ahí mismo respondés la invitación' : ' y ya podés armar tu página y tus encuentros'}.</p><a class="b" href="index.html">Volver al inicio</a></div>`; scrollTo(0, 0);
  };
}

/* ===================== PANEL ===================== */
const INC = ['Ambulancia', 'Seguro', 'Tercer tiempo', 'Médico', 'Árbitros', 'Camiseta', 'Alojamiento'];
const estado = g => g.pago === '2' ? `<span class="tag si">Pagó${g.efectivo ? ' en efectivo' : ''}</span>` : g.pago === '1' ? '<span class="tag am">A revisar</span>' : g.pago === '3' ? '<span class="tag am">Paga en efectivo</span>' : '<span class="tag">Falta pagar</span>';
let manda = null, S = null, I = 0, vista = ['inicio'], incluye = [], flyerUrl = '', papel = {};
function verEntrar(mail) {
  app.innerHTML = mail ? `<div class="col"><div><button class="lk" data-a="otromail">Volver</button><h1>Poné el código</h1><p>Si <b>${h(mail)}</b> es de un responsable, le llega en un minuto. Mirá también en correo no deseado.</p></div>${formCodigo()}</div>`
    : `<div class="col"><div><h1>Entrar a mi equipo</h1><p>Sin clave: te mandamos un código al mail.</p></div>${formMail('Mandame el código')}<p class="nota">Es solo para responsables. Si sos jugador, usá el link que te pasó el encargado de tu equipo.</p><a class="b o" href="sumar.html">Mi equipo todavía no está</a></div>`;
}
// Quién firmó el deslinde
function bloqueFirma(l, e) {
  if (!e.deslinde || !l.gente.length) return ''; const si = l.gente.filter(x => x.firmo).length, ms = x => `Hola ${x.nombre.split(' ')[0]}, te falta el deslinde firmado para ${e.nombre}. Lo bajás, lo firmás y le subís una foto acá, con tu mail: ${linkJug(l.link)}`;
  return `<details><summary>Deslinde: firmaron ${si} de ${l.gente.length}</summary><div><ul class="li">${[...l.gente].sort((a, c) => a.firmo - c.firmo).map(x => `<li><span><b>${h(x.nombre)}</b></span>${x.firmo ? '<span class="tag si">Firmado</span>' : '<span class="tag">Falta</span>'}<div class="dos">${x.firmo ? b('Ver', 'firma:' + x.id, 'o s') + b('Pedir de nuevo', 'refirma:' + x.id, 'o s') : (x.cel ? waBtn('Recordarle', ms(x), x.cel, 'si s') : '<span class="nota">Sin celular</span>') + b('Subirlo por él', 'subefirma:' + x.id, 'o s')}</div></li>`).join('')}</ul></div></details>`;
}
// Lista de un equipo para cobrarle a su gente
function bloqueCobro(l, e) {
  const g = l.gente, rev = g.find(x => x.pago === '1'), ef = g.filter(x => x.pago === '3'), no = g.filter(x => x.pago === '0'), rec = x => `Hola ${x.nombre.split(' ')[0]}, te falta pagar la oblea de ${e.nombre} (${pesos(e.precio)}). Pagás y subís el comprobante acá: ${linkJug(l.link)}`;
  const acc = (x, t) => `<div class="dos">${b(t, 'pago:' + x.id + ':efectivo', 's ' + (x.pago === '3' ? 'si' : 'o'))}${x.cel ? waBtn('Recordarle', rec(x), x.cel, 's ' + (x.pago === '3' ? 'o' : 'si')) : '<span class="nota">Sin celular</span>'}</div>`;
  return `<div class="nums"><div><b>${g.length}</b>anotados</div><div><b>${g.filter(x => x.pago === '2').length}</b>pagaron</div><div><b>${g.filter(x => x.pago !== '2').length}</b>faltan</div></div>
  ${rev ? `<div class="box av"><h2>¿Entró esta plata?</h2><p><b>${h(rev.nombre)}</b>, ${pesos(e.precio)}</p>${b('Ver comprobante', 'ver:anotadoId:' + rev.id, 'o s')}<div class="dos">${b('Sí', 'pago:' + rev.id + ':si', 'si')}${b('No', 'pago:' + rev.id + ':no', 'o')}</div></div>` : ''}
  ${ef.length ? `<div class="box av"><h2>Avisaron que pagan en efectivo</h2>${ef.map(x => `<div><p style="margin-bottom:8px"><b>${h(x.nombre)}</b></p>${acc(x, 'Ya me pagó')}</div>`).join('')}</div>` : ''}
  ${no.length ? `<div><h2>Faltan pagar</h2><ul class="li">${no.map(x => `<li><span style="flex-basis:100%"><b>${h(x.nombre)}</b></span>${acc(x, 'Me dio efectivo')}</li>`).join('')}</ul></div>${waBtn('Recordar a todos en el grupo', 'Muchachos, faltan pagar: ' + no.map(x => x.nombre).join(', ') + '.\nEl comprobante se sube acá: ' + linkJug(l.link), '', 'o')}` : ''}
  <details><summary>La lista completa (${g.length})</summary><div><ul class="li">${g.map(x => `<li><span><b>${h(x.nombre)}</b></span>${estado(x)}<button class="lk" data-a="quitar:${x.id}:${h(x.nombre)}">Sacar</button></li>`).join('')}</ul></div></details>
  ${g.length ? waBtn('Compartir la lista en el grupo', textoLista(e, l.nombre, g.map(x => x.nombre), l.link), '', 'o') : ''}${b('Anotar a otro', 'ir:otro:' + l.id, 'o')}`;
}
const eq = () => S.equipos[I], volver = (t, a = 'ir:inicio') => `<div><button class="lk" data-a="${a}">Volver</button><h1>${t}</h1></div>`;
function pintar() {
  const [v, id] = vista, E = eq();
  const org = E && E.organiza.find(x => x.id === id), par = E && E.participa.find(x => x.lista.id === id);
  if (v === 'inicio') return inicioPanel();
  if (v === 'org' && org) { const va = org.equipos.filter(x => x.estado === 'acepto'), no = org.equipos.filter(x => x.estado === 'rechazo'), sin = org.equipos.filter(x => x.estado === 'invitado' && !x.propio), mio = org.equipos.find(x => x.propio), afuera = va.filter(x => !x.directo), pr = afuera.find(x => x.aviso), tot = va.reduce((s, x) => s + x.total, 0), rec = va.reduce((s, x) => s + x.recibido, 0), n = va.reduce((s, x) => s + x.gente.length, 0);
    app.innerHTML = `<div class="col">${volver(h(org.nombre))}<div class="nums"><div><b>${va.length}</b>${va.length === 1 ? 'equipo' : 'equipos'}</div><div><b>${n}</b>jugadores</div><div><b style="font-size:21px;padding:4px 0">${pesos(rec)}</b>de ${pesos(tot)}</div></div>
    ${mio && mio.estado === 'invitado' ? `<div class="box av"><h2>¿Juega ${h(mio.nombre)}?</h2><p>Tu equipo también tiene que aceptar. Si la plata la junta otro, mandale la invitación a él. Si no, respondé vos.</p><a class="b" href="${h(linkInv(org.invita))}">Responder por mi equipo</a></div>` : ''}
    ${pr ? `<div class="box av"><h2>¿Te llegó este pago?</h2><p><b>${h(pr.nombre)}</b> mandó <b>${pesos(pr.aviso)}</b></p>${b('Ver comprobante', 'ver:participaId:' + pr.id, 'o s')}<div class="dos">${b('Sí', 'equipo:' + pr.id + ':1', 'si')}${b('No', 'equipo:' + pr.id + ':', 'o')}</div></div>` : ''}
    ${b('Invitar equipos', 'ir:hecho:' + org.id, 'si')}
    ${n && org.deslinde ? `<p><b>Deslindes firmados: ${va.reduce((s, x) => s + x.gente.filter(g => g.firmo).length, 0)} de ${n}</b><br><span class="nota">Abrí cada equipo para ver quién falta.</span></p>` : ''}
    ${n ? b('Lista para el seguro (PDF)', 'pdf:' + org.id) : ''}
    <div><h2>Equipos que van</h2>${va.length ? va.map(x => `<details><summary>${h(x.nombre)}: ${x.gente.length}${!x.gente.length ? '' : x.directo ? ', cobra en tu cuenta' : ', ' + (x.recibido >= x.total ? 'pagó todo' : 'debe ' + pesos(x.total - x.recibido))}</summary><div>${x.gente.length ? `<p>Total ${pesos(x.total)}, recibiste ${pesos(x.recibido)}.</p><ul class="li">${x.gente.map(g => `<li><span><b>${h(g.nombre)}</b></span>${estado(g)}${g.comprobante ? `<button class="lk" data-a="ver:anotadoId:${g.id}">Ver comprobante</button>` : ''}</li>`).join('')}</ul><p class="nota">Los pagos de los jugadores los confirma el encargado de ${h(x.nombre)}.</p>` : '<p class="nota">Aceptó. Todavía no se anotó ningún jugador.</p>'}${bloqueFirma(x, org)}</div></details>`).join('') : '<p class="nota">Aparecen acá cuando el responsable acepta la invitación.</p>'}${sin.length ? `<p class="nota" style="margin-top:12px">Todavía no contestaron: ${sin.map(x => h(x.nombre)).join(', ')}</p>` : ''}${no.length ? `<p class="nota" style="margin-top:12px">No van: ${no.map(x => h(x.nombre)).join(', ')}</p>` : ''}</div>
    ${b('Editar encuentro', 'ir:editar:' + org.id, 'o')}${b('Cancelar encuentro', 'cancelar:' + org.id, 'o')}</div>`; return; }
  if (v === 'par' && par) { const l = par.lista, debe = l.total - l.recibido;
    app.innerHTML = `<div class="col">${volver(h(par.nombre))}<p>${h(cuando(par))}, ${h(par.lugar)}<br><b>${h(E.nombre)}</b></p>
    ${mandaLink(par, E.nombre, l.link)}${bloqueCobro(l, par)}<div class="box"><p>Te pagan a <b>${h(l.alias)}</b><br>${h(l.titular)}</p>${b('Cambiar', 'ir:cobro:' + l.id, 'o s')}</div>
    ${l.directo ? '' : `<div class="box"><h2>Para el organizador</h2>${l.aviso ? `<p>Le mandaste ${pesos(l.aviso)}. Falta que lo confirme.</p>` : debe > 0 ? `<p>${l.gente.length} obleas: <b>${pesos(debe)}</b>${l.recibido ? ' más' : ''} a <b>${h(par.pagarA.alias)}</b>, ${h(par.pagarA.titular)}</p>${b('Ya transferí, subir comprobante', 'pagar:' + l.id)}<p class="nota">La lista con DNI ya la tiene. No hay que mandarle nada más.</p>` : l.total ? '<p><b>Todo pagado y confirmado.</b></p>' : `<p>Cuando se anoten tus jugadores, acá ves cuánto transferirle.</p>`}</div>`}${bloqueFirma(l, par)}${par.contacto.cel && !l.propio ? waBtn('Escribirle al organizador', 'Hola' + (par.contacto.nombre ? ' ' + par.contacto.nombre.split(' ')[0] : '') + ', soy de ' + E.nombre + '. Te escribo por ' + par.nombre + '.', par.contacto.cel, 'o') : ''}</div>`; return; }
  if (v === 'editar') { const w = org || { nombre: '', fecha: '', hora: '10:00', lugar: '', precio: '', alias: E.alias, titular: E.titular, incluye: ['Ambulancia', 'Seguro', 'Tercer tiempo'], flyer: '', mapa: '', info: [], deslinde: '', contacto: S.cel }; papel = { hay: w.deslinde }; incluye = [...w.incluye]; flyerUrl = url(w.flyer);
    app.innerHTML = `<div class="col">${volver(org ? 'Editar encuentro' : 'Nuevo encuentro', org ? 'ir:org:' + org.id : 'ir:inicio')}<form data-f="encuentro"><label for="fly">Flyer<input id="fly" type="file" accept="image/*"></label><div id="pv">${flyerUrl ? `<img class="fl" src="${mini(flyerUrl, 1080)}" alt="Flyer">` : ''}</div>${campo('nombre', 'Nombre', 'required maxlength="80"', w.nombre)}<div class="dos">${campo('fecha', 'Fecha', 'type="date" required', w.fecha)}${campo('hora', 'Hora', 'type="time"', w.hora)}</div>${campo('lugar', 'Lugar', 'required placeholder="Cancha, dirección y ciudad"', w.lugar)}${campo('mapa', 'Cómo llegar: link de Google Maps (si lo tenés)', 'inputmode="url" autocomplete="off" placeholder="Pegalo acá"', w.mapa)}<p class="nota" style="margin-top:-8px">En Google Maps: Compartir, Copiar enlace. Si lo dejás vacío, buscamos el lugar que escribiste.</p>${campo('precio', 'Precio de la oblea', 'type="number" min="0" required inputmode="numeric"', w.precio)}<div><p style="font-weight:600;margin-bottom:8px">¿Qué incluye?</p><div class="chips" id="inc"></div></div><div class="grupo"><p style="font-weight:600">Información para los que van</p><p class="nota">Cronograma, reglamento, alojamiento, qué llevar...</p><div id="infos"></div><button type="button" class="b o s" data-a="infomas">+ Agregar información</button></div><div class="grupo"><p style="font-weight:600">¿Piden un deslinde firmado?</p><p class="nota">Subí el papel en PDF, Word o foto. Cada jugador lo baja, lo firma y lo sube, y vos ves quién falta.</p><div id="papel"></div></div><div class="grupo"><p style="font-weight:600">¿Dónde te pagan los equipos?</p><p class="nota">Esta cuenta la ven solo los responsables. Los jugadores le pagan a su propio equipo.</p></div>${campo('alias', 'Alias o CBU', 'required maxlength="60"', w.alias)}${campo('titular', 'Dueño de la cuenta', 'required maxlength="80"', w.titular)}${campo('contacto', 'Tu WhatsApp, para que te escriban los equipos', 'type="tel" required minlength="8" autocomplete="tel"', w.contacto || S.cel)}<button class="b si">${org ? 'Guardar' : 'Listo, elegir a quién invito'}</button></form></div>`;
    const pi = () => $('inc').innerHTML = [...new Set([...INC, ...incluye])].map(t => `<button type="button" data-a="inc:${h(t)}" aria-pressed="${incluye.includes(t)}">${h(t)}</button>`).join('') + '<button type="button" data-a="incmas">+ Otro</button>'; F.inc = t => { incluye = incluye.includes(t) ? incluye.filter(x => x !== t) : [...incluye, t]; pi(); };
    F.incmas = () => { const d = document.createElement('dialog'); d.innerHTML = `<form method="dialog">${campo('masinc', '¿Qué más incluye?', 'required maxlength="30"')}<button class="b" value="si">Agregar</button><button type="button" class="b o">Cancelar</button></form>`; document.body.append(d); d.showModal(); d.querySelector('[type=button]').onclick = () => d.close(''); d.onclick = x => { if (x.target === d) d.close(''); }; d.onclose = () => { const t = d.returnValue === 'si' ? d.querySelector('input').value.trim() : ''; if (t && !incluye.includes(t)) incluye.push(t); d.remove(); pi(); }; }; pi();
    $('fly').onchange = x => con(null, async () => { const f = x.target.files[0]; if (!f) return; di('Subiendo el flyer...'); flyerUrl = await subirFoto(f); $('pv').innerHTML = `<img class="fl" src="${mini(flyerUrl, 1080)}" alt="Flyer">`; di('Flyer listo'); }); 
    const PI = ['Cronograma', 'Reglamento', 'Alojamiento', 'Qué llevar', 'Tercer tiempo'], cta = () => { const n = $('infos').children.length; document.querySelector('[data-a=infomas]').hidden = n >= 15; [...$('infos').children].forEach((x, i) => x.querySelector('.nota').textContent = (i + 1) + ' de 15'); };
    const fila = (x = { t: '', d: '' }) => { const c = document.createElement('div'); c.className = 'box'; const n = $('infos').children.length; c.innerHTML = `<div class="ti"><span class="nota"></span><button type="button" class="lk" data-a="infosaca">Sacar</button></div><label>Título<input maxlength="60" value="${h(x.t)}" placeholder="${PI[n % PI.length]}"></label><label>Descripción<textarea maxlength="800">${h(x.d)}</textarea></label>`; $('infos').append(c); cta(); return c; };
    w.info.forEach(fila); F.infomas = () => fila().querySelector('input').focus(); F.infosaca = () => { V.btn.closest('.box').remove(); cta(); };
    const vp = () => { const n = papel.nombre || (papel.sacar ? '' : papel.hay); $('papel').innerHTML = n ? `<div class="box"><p><b>${h(n)}</b></p>${papel.hay && !papel.nombre ? '<p class="nota">Si lo cambiás, los que ya firmaron tienen que firmar el nuevo.</p>' : ''}<div class="dos">${b('Cambiar', 'papel', 'o s')}${b('Sacar', 'papelno', 'o s')}</div></div>` : b('Subir el deslinde', 'papel', 'o s'); }; vp();
    F.papel = async () => { const btn = V.btn, f = await elegir('application/pdf,image/*,.doc,.docx'); if (f) await con(btn, async () => { if (/\.docx?$/i.test(f.name) && !/word/.test(f.type)) throw new Error('No pudimos leer ese Word. Guardalo como PDF y probá de nuevo.'); if (/word/.test(f.type) && f.size > 4e6) throw new Error('El archivo es muy pesado. Guardalo como PDF.'); papel = { hay: papel.hay, nombre: f.name.replace(/\.[^.]+$/, '').slice(0, 80), archivo: /word/.test(f.type) ? await leer(f) : await achicar(f) }; }); vp(); }; F.papelno = () => { papel = { hay: papel.hay, sacar: true }; vp(); };
    return; }
  if (v === 'plantel') { const W = E.espera; app.innerHTML = `<div class="col">${volver(E.arvet ? 'Quiénes llevan ARVET' : 'Plantel')}
    ${E.arvet ? '' : `<div class="box"><h2>Link del plantel</h2><p>Mandalo al grupo. Cada uno carga sus datos y su foto, y vos los aprobás.</p>${waBtn('Mandarlo al grupo', 'Sumate al plantel de ' + E.nombre + ' en ARVET. Cargás tus datos una sola vez: ' + linkPla(E.link), '', 'si')}</div>`}
    ${W.length ? `<div class="box av"><h2>Esperan que los apruebes (${W.length})</h2><ul class="li pl">${W.map(g => `<li><i>${g.avatar ? `<img src="${mini(g.avatar, 160, 1)}" alt="" loading="lazy">` : h(iniciales(g.nombre))}</i><span><b>${h(g.nombre)}</b><small>${h(g.cel)}</small></span><div class="dos">${b('Aprobar', 'plasi:' + g.id, 'si s')}${b('No es del equipo', 'plano:' + g.id + ':' + g.nombre, 'o s')}</div></li>`).join('')}</ul>${W.length > 1 ? b('Aprobar a los ' + W.length, 'platodos', 'o') : ''}</div>` : ''}
    <div><h2>${E.arvet ? '' : 'En el plantel (' + E.plantel.length + ')'}</h2><ul class="li pl">${E.plantel.map(g => `<li><i>${g.avatar ? `<img src="${mini(g.avatar, 160, 1)}" alt="" loading="lazy">` : h(iniciales(g.nombre))}</i><span><b>${h(g.nombre)}</b><small>${h(g.rol)}${g.nac && g.dni ? '' : ', le faltan datos'}</small></span><button class="lk" data-a="ir:jugador:${g.id}">Editar</button></li>`).join('')}</ul></div></div>`; return; }
  const ju = v === 'jugador' && E.plantel.find(x => x.id === id);
  if (ju) { app.innerHTML = `<div class="col">${volver(h(ju.nombre), 'ir:plantel')}<div class="box perfil"><i>${ju.avatar ? `<img src="${mini(ju.avatar, 200, 1)}" alt="">` : ''}</i><div><p><b>${h(ju.rol)}</b></p></div>${b(ju.avatar ? 'Cambiar foto' : 'Poner foto', 'ponefoto:' + ju.id, 'o s')}</div><form data-f="jugador">${campo('nombre', 'Nombre completo', 'required maxlength="80"', ju.nombre)}${campo('nac', 'Fecha de nacimiento', NAC.replace(' required', ''), ju.nac)}${campo('dni', 'DNI o documento', 'maxlength="20"', ju.dni)}${campo('cel', 'Celular', 'type="tel"', ju.cel)}${campo('mail', 'Mail', 'type="email"' + (ju.fijo ? ' readonly' : ''), ju.mail)}${ju.fijo ? '<p class="nota">Es responsable: entra con este mail, así que no se cambia acá.</p>' : ''}<button class="b si">Guardar</button></form>${ju.rol === 'Jugador' ? b('Sacar del plantel', 'saca:' + ju.id + ':' + ju.nombre, 'o') : ''}</div>`; return; }
  if (v === 'hecho' && org) { app.innerHTML = `<div class="col"><h1>¿A quién invitás?</h1>${porMail(org)}<div><h2>Por WhatsApp</h2><p>Mandale esto al <b>manager o capitán</b>, no al grupo de jugadores: cada equipo recibe su propio link cuando acepta.</p></div><div class="box"><p class="msj">${h(textoInv(org))}</p></div>${waBtn('Invitar por WhatsApp', textoInv(org), '', 'si')}${E.arvet ? '' : `<div class="box"><h2>¿Y ${h(E.nombre)}?</h2><p>Tu equipo acepta igual que los demás. Si la plata la junta otro, mandale la invitación a él. Si no, respondé vos.</p><a class="b o s" href="${h(linkInv(org.invita))}">Responder por mi equipo</a></div>`}${b('Ir a mi encuentro', 'ir:org:' + org.id, 'o')}</div>`; return; }
  if (v === 'nacionales' && E.arvet) { app.innerHTML = `<div class="col">${volver('Encuentros nacionales')}<p>Cada equipo que tildes recibe una estrella en su camiseta. El próximo nacional se arma con "Organizar un encuentro" y, cuando se juega, aparece acá solo con los equipos que aceptaron.</p>${E.nacionales.map(x => `<div class="box"><h3>${h(x.nombre)}</h3><p>${h(dia(x.fecha))}, ${h(x.lugar)}<br><b>${x.equipos.length + x.otros.length} equipos, ${x.fotos.length} fotos</b></p>${b('Editar', 'ir:nacional:' + x.id)}</div>`).join('')}</div>`; return; }
  const na = v === 'nacional' && E.arvet && E.nacionales.find(x => x.id === id);
  if (na) { let fotos = [...na.fotos]; app.innerHTML = `<div class="col">${volver('Editar', 'ir:nacionales')}<form data-f="nacional">${campo('nombre', 'Nombre', 'required maxlength="80"', na.nombre)}${campo('fecha', 'Fecha', 'type="date" required', na.fecha)}${campo('lugar', 'Lugar', 'required maxlength="120"', na.lugar)}<div class="grupo"><p style="font-weight:600">¿Qué equipos jugaron?</p><div class="tilde">${S.otros.map(x => `<label><input type="checkbox" name="eq" value="${h(x.id)}"${na.equipos.includes(x.id) ? ' checked' : ''}><span><b>${h(x.nombre)}</b><small>${h(x.lugar)}</small></span></label>`).join('')}</div><label for="otros">Otros que jugaron y no están en ARVET, uno por renglón<textarea id="otros" name="otros">${h(na.otros.join('\n'))}</textarea></label></div><div class="grupo"><p style="font-weight:600">Fotos</p><p class="nota">La primera es la que se ve en el inicio.</p><div class="fotos" id="nfotos"></div><button type="button" class="b o s" data-a="nmas">+ Subir fotos</button></div><button class="b si">Guardar</button></form></div>`;
    const pf = () => { $('nfotos').innerHTML = fotos.map((f, i) => `<div><img src="${mini(f, 720)}" alt="Foto ${i + 1}">${i ? `<button type="button" class="lk" data-a="nprim:${i}">Poner primera</button> ` : ''}<button type="button" class="lk" data-a="nsaca:${i}">Sacar</button></div>`).join(''); document.querySelector('[data-a=nmas]').hidden = fotos.length >= 24; }; pf(); F.nsaca = i => { fotos.splice(+i, 1); pf(); }; F.nprim = i => { fotos.unshift(...fotos.splice(+i, 1)); pf(); };
    F.nmas = async () => { const btn = V.btn, l = await elegir('image/*', true); if (l && l.length) await con(btn, async () => { for (const f of [...l].slice(0, 24 - fotos.length)) fotos.push(await subirFoto(f)); pf(); di('Fotos listas. Falta guardar.'); }); };
    V.nacional = f => manda('guardarNacional', { ...datos(f), id: na.id, equipos: new FormData(f).getAll('eq'), otros: $('otros').value.split('\n'), fotos }, ['nacionales'], 'Guardado'); return; }
  if (v === 'elegir' && org) { const l = invitables(org); app.innerHTML = `<div class="col">${volver('Elegí los equipos', 'ir:org:' + org.id)}<form data-f="invitar"><div class="tilde">${l.map(x => `<label><input type="checkbox" name="eq" value="${h(x.id)}"${x.tiene ? '' : ' disabled'}><span><b>${h(x.nombre)}</b><small>${h(x.tiene ? x.lugar : 'Sin mail cargado: invitalo por WhatsApp')}</small></span></label>`).join('')}</div><button class="b si">Mandarles la invitación</button></form></div>`; return; }
  if (v === 'otro') { app.innerHTML = `<div class="col">${volver('Anotar a otro', 'atras')}<form data-f="otro">${campo('nombre', 'Nombre completo', 'required')}${campo('nac', 'Fecha de nacimiento', NAC)}${campo('dni', 'DNI o documento', DOC)}${campo('cel', 'Celular, si tiene', 'type="tel"')}<button class="b si">Anotarlo</button></form><p class="nota">Para el que no se lleva con el teléfono.</p></div>`; return; }
  if (v === 'cobro' && par) { app.innerHTML = `<div class="col">${volver('¿Dónde te pagan?', 'atras')}<form data-f="cobro">${campo('alias', 'Alias o CBU', 'required', par.lista.alias || E.alias)}${campo('titular', 'Dueño de la cuenta', 'required', par.lista.titular || E.titular)}<button class="b si">Guardar</button></form><p class="nota">Es lo que ven tus jugadores al anotarse.</p></div>`; return; }
  if (v === 'pagina') { app.innerHTML = `<div class="col">${volver('Mi página')}<a class="b o" target="_blank" href="${h(linkEq(E.slug))}">Ver mi página</a><div class="box">${url(E.logo) ? `<img src="${mini(E.logo, 300)}" alt="Escudo" style="width:120px;height:120px;object-fit:contain;margin:auto">` : ''}${b('Cambiar escudo', 'logo', 'o s')}</div><form data-f="pagina">${campo('color', 'Color del equipo', 'type="color"', E.color || '#0f2f63')}${campo('descripcion', 'Una frase que los presente', 'maxlength="300"', E.descripcion)}<label for="historia">Historia<textarea id="historia" name="historia" maxlength="3000">${h(E.historia)}</textarea></label>${campo('fundacion', 'Desde cuándo', 'maxlength="60"', E.fundacion)}${campo('instagram', 'Instagram', 'maxlength="60"', E.instagram)}<button class="b si">Guardar</button></form>${E.arvet ? '<p class="nota">Las fotos se cambian en Encuentros nacionales.</p>' : `<div><h2>Fotos (${E.fotos.length} de 8)</h2><div class="fotos" style="margin:12px 0">${E.fotos.map((f, i) => `<div><img src="${mini(f, 720)}" alt="Foto ${i + 1}"><button class="lk" data-a="sacafoto:${i}">Sacar</button></div>`).join('')}</div>${E.fotos.length < 8 ? b('Subir una foto', 'foto', 'o') : ''}</div>`}</div>`; return; }
  if (v === 'gente') { app.innerHTML = `<div class="col">${volver('Responsables')}<p>Pueden organizar, revisar pagos y ver los datos del equipo.</p><ul class="li">${E.responsables.map(r => `<li><span><b>${h(r.nombre)}${r.yo ? ' (vos)' : ''}</b><small>${h(r.rol)}, ${h(r.mail)}</small></span><button class="lk" data-a="quitaresp:${r.id}:${h(r.nombre)}">Sacar</button></li>`).join('')}</ul><h2>Sumar a alguien</h2><form data-f="resp">${campo('nombre', 'Nombre completo', 'required')}${campo('mail', 'Su mail', 'type="email" required')}<label for="rol">Qué hace<select id="rol" name="rol">${['Manager', 'Capitán', 'Tesorero', 'Sub Capitán', 'Sub Manager', 'Admin'].map(r => `<option>${r}</option>`).join('')}</select></label><button class="b si">Sumar</button></form></div>`; return; }
  if (v === 'jugador') { vista = ['plantel']; return pintar(); }
  vista = ['inicio']; inicioPanel();
}
// Equipos que todavía no están en el encuentro
const invitables = o => S.otros.filter(x => x.id !== eq().id && !o.equipos.some(y => y.equipoId === x.id));
const porMail = o => { const l = invitables(o), n = l.filter(x => x.tiene).length; return n ? `<div class="box"><h2>Por mail, desde ARVET</h2><p>Le llega a los responsables de cada equipo con el botón para responder.</p>${b('A todos los equipos (' + n + ')', 'invtodos:' + o.id)}${b('Elegir equipos', 'ir:elegir:' + o.id, 'o')}<p class="nota">Si no querés mandar mails, usá solo el link de WhatsApp.</p></div>` : ''; };
const contarInv = r => { const m = [r.equipos ? `Le llegó a ${r.equipos} ${r.equipos === 1 ? 'equipo' : 'equipos'}.` : 'No salió ningún mail.']; if (r.ya.length) m.push(`Ya estaban invitados: ${r.ya.join(', ')}.`); if (r.sinMail.length) m.push(`Sin mail cargado: ${r.sinMail.join(', ')}. Invitalos por WhatsApp.`); if (r.faltan.length) m.push(`Hoy no alcanzaron los mails para: ${r.faltan.join(', ')}. Invitalos por WhatsApp o probá mañana.`); const d = document.createElement('dialog'); d.innerHTML = `<div><h2>${r.equipos ? 'Invitaciones enviadas' : 'Invitaciones'}</h2>${m.map(t => `<p>${h(t)}</p>`).join('')}<button class="b">Listo</button></div>`; document.body.append(d); d.showModal(); d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove(); };
const textoInv = e => `*Invitación para el responsable del equipo*\n\n${e.nombre}\n${cuando(e)}\n${e.lugar}\nOblea ${pesos(e.precio)}${e.incluye.length ? ': ' + e.incluye.join(', ').toLowerCase() : ''}\n\n1. Abrí el link y aceptá o rechazá.\n2. Poné el alias donde te pagan tus jugadores.\n3. Te damos otro link: ese es el que va al grupo de tu equipo.\n\nEste link es solo para vos, no lo pases a los jugadores:\n${linkInv(e.invita)}`;
function inicioPanel() {
  const E = eq(), pend = S.pendientes.map(p => `<div class="box av"><h3>${h(p.nombre)}</h3><p>${h(p.lugar)}<br>Lo pide <b>${h(p.pide)}</b><br>${h(p.cel)}, ${h(p.mail)}</p>${waBtn('Escribirle por WhatsApp', `Hola ${p.pide.split(' ')[0]}, te escribo de ARVET. Recibimos el pedido para sumar a ${p.nombre}. ¿Me contás un poco del equipo así lo verificamos y queda activo?`, p.cel, 'o s')}<div class="dos">${b('Aprobar', 'aprobar:' + p.id + ':1', 'si s')}${b('Rechazar', 'aprobar:' + p.id + ':', 'o s')}</div></div>`).join('');
  app.innerHTML = `<div class="col"><h1>Hola${S.nombre ? ', ' + h(S.nombre.split(' ')[0]) : ''}</h1>${S.admin ? `<h2>Equipos para verificar</h2>${pend || '<p class="nota">No hay ninguno esperando.</p>'}` : ''}
  ${S.enVerificacion.map(n => `<div class="box"><p><b>${h(n)}</b> está en verificación. Nos ponemos en contacto con vos por WhatsApp y te avisamos por mail cuando esté activo.</p></div>`).join('')}
  ${S.equipos.length > 1 ? `<div class="chips">${S.equipos.map((x, i) => `<button data-a="cual:${i}" aria-pressed="${i === I}">${h(x.nombre)}</button>`).join('')}</div>` : ''}
  ${E ? `<h2>${h(E.nombre)}</h2>${E.participa.filter(x => x.estado === 'invitado').map(x => `<div class="box av"><p class="nota">${x.lista.propio ? '¿Juega tu equipo?' : 'Los invita ' + h(x.organiza)}</p><h3>${h(x.nombre)}</h3><p>${h(cuando(x))}<br>${h(x.lugar)}</p><a class="b" href="${h(linkInv(x.invita))}">Responder si van</a></div>`).join('')}
  ${E.espera.length ? `<div class="box av"><h3>${E.espera.length === 1 ? h(E.espera[0].nombre) + ' quiere sumarse al plantel' : E.espera.length + ' jugadores quieren sumarse al plantel'}</h3>${b('Ver y aprobar', 'ir:plantel')}</div>` : ''}
  ${E.organiza.map(x => { const va = x.equipos.filter(y => y.estado === 'acepto'), n = va.reduce((s, y) => s + y.gente.length, 0); return `<div class="box"><p class="nota">Lo organiza tu club</p><h3>${h(x.nombre)}</h3><p>${h(cuando(x))}</p><p><b>${va.length} ${va.length === 1 ? 'equipo' : 'equipos'}, ${n} jugadores</b>${va.some(y => y.aviso) ? '<br><b>Tenés pagos de equipos para revisar</b>' : ''}</p>${b('Ver todos los equipos', 'ir:org:' + x.id)}</div>`; }).join('')}
  ${E.participa.filter(x => x.estado === 'acepto').map(x => { const g = x.lista.gente, r = g.filter(y => y.pago === '1' || y.pago === '3').length; return `<div class="box"><p class="nota">Tu equipo en</p><h3>${h(x.nombre)}</h3><p>${h(cuando(x))}</p><p><b>Van ${g.length}</b>${r ? `<br><b>${r === 1 ? '1 pago para revisar' : r + ' pagos para revisar'}</b>` : ''}</p>${b('Ver mi equipo', 'ir:par:' + x.lista.id)}</div>`; }).join('')}
  ${E.organiza.length + E.participa.length ? '' : '<p>No tenés encuentros por ahora.</p>'}
  ${S.abiertos.length ? `<div><h2>Quiero participar con mi equipo</h2><p class="nota">Escribile al que organiza. Si hay lugar, te manda la invitación.</p>${S.abiertos.map(x => `<details><summary>${h(x.nombre)}</summary><div><p>${h(cuando(x))}<br>${h(x.lugar)}<br>Organiza ${h(x.organiza)}</p>${x.contacto.cel ? waBtn('Escribirle' + (x.contacto.nombre ? ' a ' + x.contacto.nombre.split(' ')[0] : ''), `Hola${x.contacto.nombre ? ' ' + x.contacto.nombre.split(' ')[0] : ''}, soy de ${E.nombre}. Queremos participar en ${x.nombre}, el ${dia(x.fecha, 1)}. ¿Hay lugar? Si hay, mandame la invitación desde ARVET.`, x.contacto.cel, 'si s') : '<p class="nota">Todavía no dejó un contacto.</p>'}</div></details>`).join('')}</div>` : ''}
  ${b('Organizar un encuentro', 'ir:editar', E.organiza.length ? 'o' : 'si')}${E.arvet ? b('Encuentros nacionales', 'ir:nacionales', 'o') : ''}${b('Mi página', 'ir:pagina', 'o')}${b(E.arvet ? 'Quiénes llevan ARVET' : 'Plantel (' + E.plantel.length + ')', 'ir:plantel', 'o')}${b('Responsables', 'ir:gente', 'o')}` : S.admin || S.enVerificacion.length ? '' : '<p>Este mail no es responsable de ningún equipo.</p><a class="b" href="sumar.html">Sumar mi equipo</a>'}<button class="lk" data-a="salir">Salir</button></div>`;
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
  const mostrar = async r => { const d = document.createElement('dialog'), pdfs = r.archivo.startsWith('data:application/pdf'), u = pdfs ? URL.createObjectURL(await (await fetch(r.archivo)).blob()) : ''; d.innerHTML = `<div>${pdfs ? `<a class="b" target="_blank" href="${u}">Abrir el PDF</a>` : `<img class="ver" alt="Archivo" src="${h(r.archivo)}">`}<button class="b o">Cerrar</button></div>`; document.body.append(d); d.showModal(); d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove(); };
  Object.assign(F, {
    invtodos: id => preguntar('¿Les mandamos la invitación a todos los equipos?', 'Sí, a todos', async () => { const r = await api('invitarEquipos', { id, todos: true, pase: pase() }); await traer(); vista = ['org', id]; pintar(); scrollTo(0, 0); contarInv(r); }),
    firma: id => con(V.btn, async () => mostrar(await api('verFirma', { id, pase: pase() }))), refirma: id => preguntar('¿Le pedís que lo firme de nuevo?', 'Sí', () => hace('pedirFirma', { id })),
    subefirma: async id => { const btn = V.btn, f = await elegir('image/*,application/pdf'); if (f) { V.btn = btn; const a = await achicar(f).catch(e => di(e.message, true)); if (a) await hace('subirFirma', { id, archivo: a }, 'Deslinde guardado'); } },
    ponefoto: async id => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { await api('fotoPlantel', { id, avatar: await subirFoto(f), pase: pase() }); await traer(); pintar(); di('Foto guardada'); }); }, saca: (id, n) => preguntar('¿Sacás a ' + n + ' del plantel?', 'Sí, sacarlo', () => hace('quitarPlantel', { id })), plasi: id => hace('aprobarPlantel', { equipoId: eq().id, id, si: true }, 'Ya está en el plantel'), platodos: () => preguntar('¿Son todos del equipo?', 'Sí, aprobar a los ' + eq().espera.length, () => hace('aprobarPlantel', { equipoId: eq().id, todos: true, si: true }, 'Listo, están en el plantel')), plano: (id, n) => preguntar('¿' + n + ' no es del equipo?', 'No, sacarlo de la espera', () => hace('aprobarPlantel', { equipoId: eq().id, id, si: false })),
    ir: (...v) => { if (v[0] === 'otro' || v[0] === 'cobro') previa = vista; vista = v; pintar(); scrollTo(0, 0); }, atras: () => { vista = previa; pintar(); scrollTo(0, 0); }, cual: i => { I = +i; pintar(); }, salir: () => { guarda('arvet_pase', null); verEntrar(); },
    pago: (id, como) => hace('confirmarJugador', { id, como }, como === 'no' ? 'Le vuelve a figurar como falta pagar' : 'Pago confirmado'), equipo: (participaId, si) => hace('confirmarEquipo', { participaId, si: !!si }, si ? 'Pago confirmado' : 'Listo, sigue como pendiente'),
    quitar: (id, n) => preguntar('¿Sacás a ' + n + ' de la lista?', 'Sí, sacarlo', () => hace('quitarJugador', { id })), quitaresp: (id, n) => preguntar('¿Le sacás el acceso a ' + n + '?', 'Sí, sacarlo', () => hace('quitarResponsable', { id })), cancelar: id => preguntar('¿Cancelás el encuentro? Los links dejan de funcionar.', 'Sí, cancelarlo', async () => { vista = ['inicio']; await hace('cancelarEncuentro', { id }, 'Encuentro cancelado'); }),
    aprobar: (id, si) => si ? hace('resolverEquipo', { id, aprobar: true }, 'Equipo activo. Le avisamos por mail.') : preguntar('¿Rechazás este equipo?', 'Sí, rechazar', () => hace('resolverEquipo', { id, aprobar: false })),
    ver: (k, id) => con(V.btn, async () => mostrar(await api('verComprobante', { [k]: id, pase: pase() }))),
    pagar: async participaId => { const btn = V.btn, f = await elegir('image/*,application/pdf'); if (f) { V.btn = btn; await con(btn, async () => { await api('pagarOrganizador', { participaId, archivo: await achicar(f), pase: pase() }); await traer(); pintar(); di('Le llegó al organizador'); }); } },
    pdf: id => con(V.btn, () => pdf(eq().organiza.find(x => x.id === id))),
    logo: async () => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { const l = await elegirEscudo(f, eq().color); if (!l) return; await api('guardarEquipo', { id: eq().id, logo: await subirFoto(l, true), pase: pase() }); await traer(); pintar(); }); },
    foto: async () => { const btn = V.btn, f = await elegir('image/*'); if (f) await con(btn, async () => { await api('guardarEquipo', { id: eq().id, fotos: [...eq().fotos, await subirFoto(f)], pase: pase() }); await traer(); pintar(); }); }, sacafoto: i => preguntar('¿Sacás esta foto?', 'Sí, sacarla', () => hace('guardarEquipo', { id: eq().id, fotos: eq().fotos.filter((_, k) => k !== +i) }))
  });
  manda = async (a, d, sig, t) => { const r = await api(a, { ...d, pase: pase() }); await traer(); if (sig) vista = typeof sig === 'function' ? sig(r) : sig; pintar(); scrollTo(0, 0); if (t) di(t); };
  Object.assign(V, {
    encuentro: f => { const id = vista[1]; return manda('guardarEncuentro', { ...datos(f), id, equipoId: eq().id, incluye, flyer: flyerUrl, info: [...$('infos').children].map(c => ({ t: c.querySelector('input').value, d: c.querySelector('textarea').value })), deslindeArchivo: papel.archivo, deslindeNombre: papel.nombre, sacarDeslinde: !!papel.sacar }, r => { const x = eq().organiza.find(y => y.slug === r.slug); return [id ? 'org' : 'hecho', x && x.id]; }); },
    invitar: async f => { const id = vista[1], equipos = new FormData(f).getAll('eq'); if (!equipos.length) throw new Error('Elegí al menos un equipo'); const r = await api('invitarEquipos', { id, equipos, pase: pase() }); await traer(); vista = ['org', id]; pintar(); scrollTo(0, 0); contarInv(r); },
    jugador: f => manda('editarJugador', { ...datos(f), id: vista[1] }, ['plantel'], 'Datos guardados'),
    otro: f => manda('anotarOtro', { ...datos(f), participaId: vista[1] }, previa, 'Anotado'), cobro: f => manda('ponerCobro', { ...datos(f), participaId: vista[1] }, previa, 'Guardado'), pagina: f => manda('guardarEquipo', { ...datos(f), id: eq().id }, null, 'Guardado'), resp: f => manda('ponerResponsable', { ...datos(f), equipoId: eq().id }, null, 'Listo, le avisamos por mail')
  });
  // "Ver quién se anotó" desde la invitación abre directo la lista de ese equipo
  const directo = () => { const id = P.get('par'), k = id ? S.equipos.findIndex(x => x.participa.some(y => y.lista.id === id && y.estado === 'acepto')) : -1; if (k >= 0) { I = k; vista = ['par', id]; } pintar(); };
  ingreso(verEntrar, async () => { await traer(); directo(); });
  if (!pase()) return verEntrar();
  try { await traer(); directo(); } catch (e) { if (e.code === 'ENTRAR') verEntrar(); else throw e; }
}

/* ===================== ARRANQUE ===================== */
// Pantalla de carga: se va cuando hay algo para ver. En la portada espera también a la animación
const desde = performance.now(), avance = v => { const c = $('carga'); if (c) c.style.setProperty('--carga', v); };
let puerta = null; function abrir() { puerta = puerta || (async () => {
  const c = $('carga'); if (!c) return; const R = document.documentElement;
  if (document.body.dataset.p === 'portada') { avance(.3); await new Promise(ok => { const m = () => { avance(Math.max(.3, +R.dataset.carga || 0)); if (R.classList.contains('cargada')) ok(); }; new MutationObserver(m).observe(R, { attributes: true }); m(); setTimeout(ok, 7000); }); }
  avance(1); await new Promise(ok => setTimeout(ok, Math.max(120, 500 - (performance.now() - desde)))); c.classList.add('fuera'); setTimeout(() => c.remove(), 600);
  if (location.hash === '#equipos' && $('equipos')) { const ir = () => $('equipos').scrollIntoView({ behavior: 'instant' }); ir(); requestAnimationFrame(ir); setTimeout(ir, 350); }
})(); return puerta; }
{ const br = document.querySelector('.barra'), m = () => br.classList.toggle('baja', scrollY > 30); addEventListener('scroll', m, { passive: true }); m(); }
avance(.15);
addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (!t) return; const [f, ...a] = t.dataset.a.split(':'); V.btn = t; if (F[f]) F[f](...a); });
addEventListener('submit', e => { const f = e.target, k = f.dataset.f; if (!k) return; e.preventDefault(); con(f.querySelector('button:not([type=button])'), () => V[k](f)); });
({ portada, equipo: pagEquipo, encuentro: pagEncuentro, invitacion: pagInvitacion, ficha: pagFicha, plantel: pagPlantel, sumar: pagSumar, panel: pagPanel })[document.body.dataset.p]().then(abrir, e => { abrir(); (app || $('eqs')).innerHTML = `<div class="col"><h2>${h(e.message)}</h2><a class="b" href="index.html">Ir al inicio</a></div>`; });
// Saca la app vieja guardada en los telefonos
if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(l => l.forEach(r => r.unregister())).catch(() => {});
