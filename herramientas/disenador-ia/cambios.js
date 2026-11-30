/* Modificar una escena existente: se carga un proyecto del editor (.json), se le piden cambios a OpenAI en palabras
   y la página aplica la respuesta y deja bajar el proyecto modificado. Conversación aparte. */
(function () {
  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = `<h2>Modificar una escena</h2>
<p class="note">Cargá la escena del editor (.json) y pedí cambios en palabras. OpenAI la modifica (no arma de cero) y bajás el .json para abrirlo en el editor. Si querés que vea algo, agregá una captura en «Referencias de estilo».</p>
<div class="row"><button class="sec" id="cbBase">Cargar la escena actual</button><label class="sec" style="cursor:pointer">Cargar otro .json<input type="file" id="cbFile" accept=".json,application/json" hidden></label></div>
<div class="status" id="cbInfo">Sin escena cargada.</div>
<div class="chat" id="cbChat"></div>
<div class="composer"><textarea id="cbMsg" placeholder="Ej.: cambiá las sombrillas a naranja y agregá dos arbustos al lado del metegol…"></textarea><button id="cbSend">Pedir cambios</button></div>
<div class="row"><button class="sec" id="cbDown">Bajar escena modificada</button><button class="sec" id="cbNuevo">Empezar charla nueva</button></div>`;
  const ancla = document.getElementById('chat').closest('.panel');
  ancla.parentNode.insertBefore(panel, ancla.nextSibling);

  const FORMATO_CAMBIOS = `Respondé SOLO con un JSON válido, sin texto antes ni después:
{
 "explicacion": "en 1 a 3 líneas, qué cambiaste",
 "cambios": [ {"id":"obj-…","x":..,"y":..,"z":..,"giro":..,"escala":..,"color":"#..","oculto":false,"borrar":false} ],
 "agregar": [ piezas nuevas con el mismo formato de construcción (tipo svg, bloques, pelotas, globos, plano, confeti); si va dentro de un grupo poné "grupo":"id del grupo" y las posiciones son relativas a ese grupo ],
 "ambiente": { mismo formato de ambiente que conocés, solo lo que cambie },
 "luces": [ spots nuevos, si hacen falta ]
}
En "cambios" poné solo lo que cambia de cada objeto. Las posiciones de un objeto que está dentro de un grupo (tiene "padre") son relativas al grupo. "escala" es el valor final (la escala actual figura en la lista). "color" cambia el color del objeto. "borrar": true lo saca junto con todo lo que tenga adentro. No toques lo que no te pidieron.`;

  let base = null, cbId = null, cbMod = null;
  const S = () => base.stages[0].id;
  function info() {
    $('cbInfo').textContent = base ? `Escena cargada: ${base.objects.length} objetos.${cbMod ? ' Hay cambios aplicados para bajar.' : ''}` : 'Sin escena cargada.';
  }
  function decir(t, who) { const d = document.createElement('div'); d.className = 'msg ' + who; d.textContent = t; $('cbChat').appendChild(d); $('cbChat').scrollTop = $('cbChat').scrollHeight }
  function cargar(j) { base = j; cbMod = null; cbId = null; $('cbChat').innerHTML = ''; info(); decir('Escena lista. Decime qué querés cambiar.', 'ai') }
  $('cbBase').onclick = async () => { try { cargar(await fetch('./archivos/escena-base.json?v=' + Date.now()).then(r => r.json())) } catch (e) { decir('No pude cargar la escena: ' + e.message, 'ai') } };
  $('cbFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { cargar(JSON.parse(await f.text())) } catch (err) { decir('Ese archivo no es una escena del editor.', 'ai') } e.target.value = '' };
  $('cbNuevo').onclick = () => { cbId = null; $('cbChat').innerHTML = ''; decir('Charla nueva. La escena sigue cargada' + (cbMod ? ' con los cambios hechos.' : '.'), 'ai') };

  function r1(v) { return Math.round(v * 100) / 100 }
  function resumen(q) {
    const s = q.stages[0].id, T = q.objectTransformsByKf, L = [];
    for (const o of q.objects) {
      const t = (T[o.id] || {})[s] || {}; const p = t.position || [0, 0, 0];
      let col = o.matColor || (t.sh && t.sh.fillColor) || o.lightColor || '';
      if (o.type === 'balloons') col = (o.bColors || []).join(' ');
      L.push(`${o.id} | ${o.label || ''} | ${o.type}${o.rev ? ' girado' : ''}${o.parent ? ' | padre ' + o.parent : ''} | x${r1(p[0])} y${r1(p[1])} z${r1(p[2])} | giro ${r1(t.rotationY || 0)} | escala ${r1(t.scale || 1)}${t.hidden ? ' | oculto' : ''}${col ? ' | color ' + col : ''}`);
    }
    const pf = q.postFx || {}, bg = ((q.fxByKf || {})[s] || {}).background || {};
    return `AMBIENTE ACTUAL: cielo ${bg.from}→${bg.to} · sol ${pf.dirIntensity} (altura ${pf.dirElevation}, dirección ${pf.dirAzimuth}) · luz de cielo ${pf.hemiIntensity} · ambiente ${pf.ambIntensity} · exposición ${pf.exposure}\nOBJETOS (id | nombre | tipo | padre | posición | giro | escala | color):\n` + L.join('\n');
  }

  /* ---- aplicar la respuesta ---- */
  const MAT = { mate: 'matte', brillo: 'plastic', vidrio: 'clearplastic' };
  const CAT = { b24: [4, 2], b22: [2, 2], b12: [2, 1], b14: [4, 1], p28: [8, 2], p24: [4, 2], p12: [2, 1], t22: [2, 2], t12: [2, 1], cil: [1, 1], cub: [1, 1], cun: [2, 2], tej: [4, 2], mte: [2, 2], cab: [4, 2], ven: [2, 1], pue: [2, 1], bar: [2, 1], rue: [3, 1], arc6: [6, 2], arc8: [8, 2], tun: [4, 2], tbc: [6, 4], tbg: [12, 4], esc: [6, 4], pis: [6, 6] };
  let n = 0; const nid = p => `obj-${p}-${Date.now().toString(36)}-${++n}`;
  const tfm = (pos, sc = 1, ry = 0, rx = 0, rz = 0, extra = {}) => Object.assign({ position: [+pos[0] || 0, +pos[1] || 0, +pos[2] || 0], scale: sc, rotationY: ry, hidden: false, fadeDir: 'ltr', rx, rz, sx: 1, sy: 1 }, extra);
  const giro3 = g => Array.isArray(g) ? [g[0] || 0, g[1] || 0, g[2] || 0] : [0, g || 0, 0];
  function poner(q, o, t, parent, folder) { o.previewUrl = null; o.billboard = false; o.visible = true; o.folder = folder || o.folder || null; if (parent) o.parent = parent; q.objects.push(o); q.objectTransformsByKf[o.id] = { [q.stages[0].id]: t } }
  function pieza(q, pz, parent, folder) {
    const t = pz.tipo || 'svg', nom = pz.nombre || t;
    if (t === 'svg') {
      if (!/<svg/.test(pz.svg || '')) return;
      const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(pz.svg))); const alto = +pz.alto || 1, rev = pz.volumen === 'girar', g = giro3(pz.giro);
      const lug = pz.copias || [[pz.x || 0, pz.y || 0, pz.z || 0, g[1]]];
      lug.forEach((L, j) => poner(q, { id: nid('svg'), label: nom + (lug.length > 1 ? ' ' + (j + 1) : ''), type: 'image', url, color: '#ffffff', ext: rev ? 0.01 : Math.max(0.002, (+pz.profundidad || 0.2) / alto), bev: pz.bisel != null ? +pz.bisel : 0.4, seg: 0, rev, revArc: rev ? ((+pz.arco || 360) % 360) : 0, mat: MAT[pz.material] || 'matte', matColor: '', matRough: null, shadows: true, shCast: true, shRecv: true, lit: true, litBase: 0.2 },
        tfm(L, alto * (L[4] || 1), L[3] != null ? L[3] : g[1], g[0], g[2]), parent, folder));
    } else if (t === 'bloques') {
      const L = (pz.bloques || []).filter(b => b && CAT[b[0]]).map(b => [b[0], b[1], b[2], b[3], b[4] || 0, b[5] || '#ffffff']); if (!L.length) return;
      const xs = [], zs = []; L.forEach(b => { let [w, d] = CAT[b[0]]; if (b[4] % 2) [w, d] = [d, w]; xs.push(b[1], b[1] + w); zs.push(b[3], b[3] + d) });
      poner(q, { id: nid('blq'), label: nom, type: 'bricks', url: '', color: L[0][5], brForm: 'libre', brList: L, brSel: 'b22', brCol: L[0][5], brCx: 0, brCz: 0, brR: 0, brDy: 0, brN: 1, brAfter: 'stay', brGhostOn: false, brUnit: 0.18, brDetail: 70, brFrom: '', brTo: '', brC1: '#ffffff', brC2: '#5BD0E7', brC3: '#9977B7', brC4: '#E8693A', brPx: (Math.min(...xs) + Math.max(...xs)) / 2, brPz: (Math.min(...zs) + Math.max(...zs)) / 2, fixed: true },
        tfm([pz.x, pz.y, pz.z], 0.42 / 0.18, giro3(pz.giro)[1]), parent, folder);
    } else if (t === 'pelotas') {
      poner(q, { id: nid('pel'), label: nom, type: 'image', url: 'balls:fill', color: '#d68cff', shadows: true, ballW: pz.ancho || 2, ballD: pz.fondo || 2, ballL: pz.capas || 2, ballR: pz.radio || 0.11, ballJit: 1, ballDark: 0.3, ballSeed: 17, ballRough: 0.3, ballCols: pz.colores || ['#7343C4', '#F79A2E', '#3FB9EA', '#E9468F', '#5FAA2E'], ballShape: 'round', matRough: 0.3 }, tfm([pz.x, pz.y, pz.z]), parent, folder);
    } else if (t === 'globos') {
      poner(q, { id: nid('glo'), label: nom, type: 'balloons', url: '', color: '#f6e05e', bCount: pz.cantidad || 7, bSize: pz.tamano || 0.32, bLen: pz.largo || 1.6, bSpread: 20, bSway: 0.4, bTail: 0.6, bColors: pz.colores || ['#7343C4', '#3FB9EA', '#F79A2E', '#E9468F'], fixed: false }, tfm([pz.x, pz.y, pz.z]), parent, folder);
    } else if (t === 'plano') {
      const c = pz.color || '#ffffff';
      poner(q, { id: nid('pla'), label: nom, type: 'shape', url: '', color: '#ffffff', shapeKind: 'rect', shapeCap: 'round', shapeCols: 8, shapeRows: 4, phys: true, reflect: +pz.reflejo || 0, shapeGrad: pz.color2 ? 'linear' : 'none', rough: 0.85, metal: 0, litBase: 0.19, shRecv: true, shCast: true },
        tfm([pz.x, pz.y, pz.z], 1, giro3(pz.giro)[1], 0, 0, { sh: { w: pz.ancho || 10, h: pz.largo || 10, radius: pz.redondeo != null ? pz.redondeo : 0.5, fillColor: c, fillAlpha: 1, strokeColor: '#ffffff', strokeAlpha: 0, strokeW: 0.012, dash: 0, gap: 0, shift: 0, dotSize: 0.5, rot: 0, fill2Color: pz.color2 || c, fill2Alpha: 1, gradAmt: pz.color2 ? 1 : 0, gradAngle: 90, tilt: -90 } }), parent, folder);
    } else if (t === 'confeti') {
      poner(q, { id: nid('cnf'), type: 'confetti', label: nom, cfFrom: q.stages[0].id, cfTo: '', cfCount: 200, cfSize: 0.2, cfPos: [pz.x || 0, pz.y || 4, pz.z || 0], cfRotY: 0, cfW: pz.ancho || 8, cfH: pz.alto || 4, cfFloor: 0, cfColors: pz.colores || ['#7343C4', '#3FB9EA', '#F79A2E', '#E9468F'] }, tfm([0, 0, 0]), null, folder);
    }
  }
  function aplicar(q0, R) {
    const q = JSON.parse(JSON.stringify(q0)), s = q.stages[0].id, T = q.objectTransformsByKf;
    const hijos = {}; q.objects.forEach(o => { if (o.parent) (hijos[o.parent] = hijos[o.parent] || []).push(o.id) });
    const familia = i => [i].concat(...(hijos[i] || []).map(familia));
    let hechos = 0, borrar = new Set();
    for (const c of (R.cambios || [])) {
      const o = q.objects.find(x => x.id === c.id); if (!o) continue; hechos++;
      if (c.borrar) { familia(o.id).forEach(i => borrar.add(i)); continue }
      const t = (T[o.id] = T[o.id] || {})[s] = (T[o.id][s] || tfm([0, 0, 0]));
      if (['x', 'y', 'z'].some(k => c[k] != null)) t.position = [c.x != null ? +c.x : t.position[0], c.y != null ? +c.y : t.position[1], c.z != null ? +c.z : t.position[2]];
      if (c.giro != null) t.rotationY = +c.giro;
      if (c.escala != null) t.scale = +c.escala;
      if (c.oculto != null) t.hidden = !!c.oculto;
      if (c.color) { if (o.type === 'shape' && t.sh) t.sh.fillColor = c.color; else if (o.type === 'light') o.lightColor = c.color; else if (o.type === 'bricks') { o.brList = (o.brList || []).map(b => (b[5] = c.color, b)); o.brCol = c.color } else if (o.type === 'balloons') o.bColors = [c.color]; else o.matColor = c.color }
    }
    if (borrar.size) { q.objects = q.objects.filter(o => !borrar.has(o.id)); borrar.forEach(i => delete T[i]) }
    if (!q.folders.find(f => f.id === 'fld-cambios')) q.folders.push({ id: 'fld-cambios', name: 'Agregado por el diseñador', parent: null });
    for (const pz of (R.agregar || [])) { const g = pz.grupo && q.objects.find(o => o.id === pz.grupo); pieza(q, pz, g ? g.id : null, g ? g.folder : 'fld-cambios'); hechos++ }
    const am = R.ambiente;
    if (am) {
      const bg = q.fxByKf[s].background; if (am.cielo_arriba) bg.from = am.cielo_arriba; if (am.cielo_abajo) bg.to = am.cielo_abajo;
      const pf = q.postFx, sol = am.sol || {};
      const map = { dirIntensity: sol.intensidad, dirElevation: sol.altura, dirAzimuth: sol.direccion, hemiSky: am.luz_cielo, hemiGround: am.luz_suelo, hemiIntensity: am.intensidad_cielo, ambIntensity: am.ambiente, exposure: am.exposicion };
      for (const k in map) if (map[k] != null) pf[k] = map[k];
      if (am.sombras_contacto != null) pf.contactShadow = !!am.sombras_contacto;
      if (am.oclusion != null) pf.aoEnabled = !!am.oclusion;
      if (am.reflejo_piso != null) { pf.floorReflect = +am.reflejo_piso > 0; pf.floorReflectStrength = +am.reflejo_piso || pf.floorReflectStrength }
      if (am.brillo != null) pf.bloomEnabled = !!am.brillo;
      hechos++;
    }
    for (const L of (R.luces || [])) { poner(q, { id: nid('luz'), label: 'Spot', type: 'light', url: '', color: '#ffffff', lightKind: 'spot', lightColor: L.color || '#fff4e0', lightIntensity: L.intensidad || 200, lightAngle: L.angulo || 35, lightPenumbra: 0.45, lightDistance: 0, lightDecay: 2, lightShadow: true }, tfm([L.x || 0, L.y || 5, L.z || 8], 1, 0, 0, 0, { lt: L.mira || [0, 1, 0], li: 1 }), null, 'fld-cambios'); hechos++ }
    q.savedAt = new Date().toISOString();
    return { q, hechos };
  }

  $('cbSend').onclick = async () => {
    const t = $('cbMsg').value.trim(); if (!t) return;
    if (!base) { decir('Primero cargá una escena.', 'ai'); return }
    decir(t, 'user'); $('cbMsg').value = ''; $('cbSend').disabled = true; st('Pidiendo los cambios…');
    try {
      const actual = cbMod || base;
      const c = [{ type: 'input_text', text: (cbId ? 'La escena quedó así después de tus cambios:\n' : 'Vamos a MODIFICAR esta escena que ya existe (no la armes de cero).\n') + resumen(actual) }];
      if (typeof refs !== 'undefined') refs.forEach(u => c.push({ type: 'input_image', image_url: u }));
      c.push({ type: 'input_text', text: 'PEDIDO: ' + t + '\n\n' + FORMATO_CAMBIOS });
      const body = { model: $('mTxt').value.trim(), input: cbId ? [{ role: 'user', content: c }] : [{ role: 'developer', content: MANUAL_EDITOR }, { role: 'user', content: c }], store: true };
      if (cbId) body.previous_response_id = cbId;
      const d = await openai(body); cbId = d.id || cbId; cuenta(d, false);
      const tx = []; for (const it of (d.output || [])) if (it.type === 'message') for (const x of (it.content || [])) if (x.type === 'output_text') tx.push(x.text);
      const R = JSON.parse(sacarJSON(tx.join('\n')));
      const r = aplicar(actual, R); cbMod = r.q; window.__cbUltimo = { pedido: t, respuesta: R };
      decir((R.explicacion || 'Listo.') + ` (${r.hechos} cambios aplicados). Bajá la escena para verla en el editor.`, 'ai'); info(); st('');
    } catch (e) { decir('No pude: ' + e.message, 'ai'); st('') } finally { $('cbSend').disabled = false }
  };
  $('cbDown').onclick = () => {
    const q = cbMod || base; if (!q) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(q, null, 1)], { type: 'application/json' })); a.download = 'escena-modificada.json'; a.click();
  };
  window.__cambios = { cargar, base: () => base, mod: () => cbMod, aplicar };
})();
