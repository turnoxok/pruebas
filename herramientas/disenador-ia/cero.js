/* Diseño DE CERO: el diseñador (OpenAI) conoce todo el editor, imagina la escena y después la arma él mismo.
   Conversación aparte (no se mezcla con el plano de piezas). La maneja Claude (máster) con window.__cero. */
const MANUAL_EDITOR = `Sos el diseñador 3D de tuweeb: webs para salones de fiestas infantiles donde la escena 3D se recorre haciendo scroll (la cámara viaja por la escena de pose en pose). Diseñás y después construís vos mismo la escena en nuestro editor 3D (three.js). Esto es TODO lo que el editor sabe hacer; usalo con libertad y creatividad.

MUNDO: medidas en metros. Piso en y=0, +x derecha, +y arriba, +z hacia la cámara inicial. Los chicos miden 1,8 m. La escena NO se limita a lo que entra en la pantalla: se recorre. La primera vista (cámara inicial, sirve tanto para PC como para celular vertical) muestra la bienvenida; atrás y a los costados sigue el parque, con zonas para ir descubriendo en profundidad (hasta 30-40 m hacia atrás y 10-15 m a cada lado).

AMBIENTE (no se construye con piezas: es una pestaña del editor):
- Cielo: degradado de dos colores (arriba y abajo del horizonte). Nunca pongas una placa o pared de fondo: el cielo es esto.
- Niebla opcional (color y distancia) para que lo lejano se funda con el cielo.
- Sol (luz direccional con sombras): intensidad, altura (grados), dirección (grados).
- Luz de cielo/suelo (hemisférica): color del cielo, color que rebota del piso, intensidad. Luz ambiente: intensidad.
- Exposición general (1 = normal; el blanco se quema por encima de ~1.3).
- Sombras de contacto suaves bajo los objetos, oclusión (sombra en rincones), reflejo del piso, brillo (bloom) suave.
- Spots: luces puntuales con dirección, color, intensidad y ángulo, para destacar el cartel, los chicos o un juego.

PERSONAJES: la nena y el nene (modelos 3D ya hechos, con esqueleto). Se ubican, se giran y se ponen en pose. Están en pose de bienvenida con los brazos abiertos.

LOGO: el logo del salón (SVG) se pone como relieve, normalmente sobre un cartel. En las demos se cambia solo por el logo de cada salón: tiene que verse bien cualquier logo (cartel claro y lugar amplio).

PIEZAS (todas se pueden AGRUPAR: cada juego es un grupo con su propio centro, y sus piezas se ubican relativas a ese centro; así se mueve o gira el juego entero):
1) "svg": vos dibujás un SVG (un solo color de relleno, formas cerradas, sin trazos ni degradados ni textos) y el editor le da volumen:
   - volumen "extruir": el dibujo se ve de frente (mirando hacia -z) con "profundidad" hacia atrás y cantos redondeados ("bisel" 0 a 1). Arcos, carteles, nubes, barandas, toboganes de perfil, rampas, paredes, banderines.
   - volumen "girar": el dibujo es MEDIO perfil; el eje de giro es el borde izquierdo del viewBox (x=0). Esferas, medias esferas, cilindros, conos, cúpulas, torres redondas, columnas, copas, piletas, bases redondas.
   - "arco" (solo con girar): en vez de dar la vuelta entera gira solo esos grados. Si el dibujo está CORRIDO del eje (por ejemplo un círculo dibujado a 3 m del borde izquierdo), girar con arco 90 da un TUBO CURVO de un cuarto de vuelta, de una sola pieza; con arco 180 un medio aro; con 360 un anillo/salvavidas. Así se hacen los tubos y túneles curvos: 2 o 3 tramos encadenados, nunca muchos pedacitos.
   - "alto": la altura real de la pieza (el dibujo se escala a ese alto). x,y,z = centro de la pieza. "giro" [x,y,z] en grados. Para algo plano en el piso dibujalo visto desde arriba con giro [-90,0,0].
   - "material": "mate", "brillo" (plástico brillante), "vidrio" (transparente, para cúpulas y paneles).
2) "bloques": bloques encastrables tipo juguete gigante, ideales para torres, pilares, muros, escaleras, almenas, castillos. Cada bloque [pieza, x, y, z, giro, color]; x y z en encastres (1 encastre = 0,42 m), y en placas (1 placa = 0,23 m), giro 0..3 (cuartos de vuelta). Toda pieza se apoya en el piso o encima de otra (y = y de abajo + alto de abajo) y no se superponen.
   Piezas (ancho×fondo en encastres, alto en placas): b24 4×2 h2 · b22 2×2 h2 · b12 2×1 h2 · b14 4×1 h2 · p28 8×2 h1 · p24 4×2 h1 · p12 2×1 h1 · t22 2×2 h1 (tapa lisa) · t12 2×1 h1 · cil 1×1 h3 (cilindro) · cub 1×1 h2 · cun 2×2 h2 (cuña) · tej 4×2 h1 (teja) · mte 2×2 h1 · cab 4×2 h2 (cumbrera) · ven 2×1 h6 (ventana) · pue 2×1 h8 (puerta) · bar 2×1 h6 (baranda) · rue 3×1 h5 (rueda) · arc6 6×2 h10 (arco chico) · arc8 8×2 h12 (arco grande) · tun 4×2 h8 (túnel) · tbc 6×4 h9 (tobogán chico) · tbg 12×4 h17 (tobogán grande) · esc 6×4 h10 (escalera) · pis 6×6 h1 (cuarto de círculo).
3) "pelotas": relleno de pelotitas de pelotero, ya listo: una caja de pelotas apiladas (ancho, fondo, capas, radio de cada pelota, colores). Se pone adentro de la pileta del pelotero.
4) "globos": racimo de globos con hilos que se mueven (cantidad, colores, largo de los hilos).
5) "plano": superficie plana grande y liviana (piso, caminos, alfombras): ancho, largo, color, segundo color para degradado, esquinas redondeadas, reflejo.
6) "confeti": lluvia de papelitos de colores (para festejo).

CALIDAD: estética de juguete premium (plástico liso, cantos redondeados, colores alegres, nada gris ni vacío). Cada juego bien terminado: apoyado en su base, conectado (el tobogán sale de una plataforma y termina en el piso o en una bandeja; el tubo termina sobre la pileta de pelotas), recto donde tiene que ser recto, simétrico donde corresponde. Que pese poco en el celular: lo que se repite (arbustos, nubes, pelotas, discos) va con "copias", y en total no más de unas 60 piezas distintas.`;

const FORMATO_CERO = `Ahora CONSTRUÍ en el editor la escena de tu imagen de referencia aprobada (adjunta), igual a ella. Respondé SOLO con un JSON válido, sin texto antes ni después:
{
 "ambiente": {"cielo_arriba":"#..","cielo_abajo":"#..","niebla":{"color":"#..","lejos":60}|null,
   "sol":{"intensidad":3,"altura":60,"direccion":330},"luz_cielo":"#..","luz_suelo":"#..","intensidad_cielo":1.2,"ambiente":0.5,
   "exposicion":1.1,"sombras_contacto":true,"oclusion":true,"reflejo_piso":0.3,"brillo":false},
 "camara": {"pos":[x,y,z],"mira":[x,y,z],"fov":50},
 "personajes": {"nena":{"x":..,"z":..,"giro":0},"nene":{"x":..,"z":..,"giro":0}},
 "logo": {"x":..,"y":..,"z":..,"alto":1.2},
 "luces": [{"x":..,"y":..,"z":..,"mira":[x,y,z],"color":"#fff4e0","intensidad":200,"angulo":35}],
 "grupos": [
  {"nombre":"Tobogán","x":..,"y":0,"z":..,"giro":0,"piezas":[ ...piezas con posiciones RELATIVAS al centro del grupo... ]}
 ],
 "piezas": [ ...piezas sueltas con posiciones del mundo... ]
}
Tipos de pieza:
 {"tipo":"svg","nombre":"..","svg":"<svg xmlns='http://www.w3.org/2000/svg' viewBox='..'>..</svg>","volumen":"extruir|girar","arco":360,"alto":1,"profundidad":0.3,"bisel":0.4,"material":"mate|brillo|vidrio","x":0,"y":0,"z":0,"giro":[0,0,0],"copias":[[x,y,z,giro_y,escala],...]}
 {"tipo":"bloques","nombre":"..","x":0,"y":0,"z":0,"giro":0,"bloques":[["b22",0,0,0,0,"#.."],...]}   (x,z = centro de la construcción)
 {"tipo":"pelotas","x":..,"y":..,"z":..,"ancho":2,"fondo":2,"capas":2,"radio":0.11,"colores":["#..",...]}
 {"tipo":"globos","x":..,"y":..,"z":..,"cantidad":7,"largo":1.6,"colores":["#..",...]}
 {"tipo":"plano","x":..,"y":0,"z":..,"ancho":40,"largo":60,"color":"#..","color2":"#..","redondeo":1,"reflejo":0.2,"giro":0}
 {"tipo":"confeti","x":..,"y":..,"z":..,"ancho":8,"alto":4,"colores":["#..",...]}
Con "copias" (en svg) la pieza se repite en cada lugar; si hay copias, x,y,z se ignoran.
Armá TODO lo que se ve en tu imagen, con sus formas, colores, tamaños y lugares, y seguí el parque hacia atrás y a los costados para el recorrido.`;

const PEDIDO_IMAGEN = `Imaginá y dibujá la imagen de referencia de la escena 3D de bienvenida para la web de tuweeb (nosotros mismos, la marca, como demo para mostrar a los salones).
Partí de la imagen de inspiración adjunta (le gustó mucho al dueño): misma onda, misma calidad, misma alegría. Pero tiene que poder CONSTRUIRSE en nuestro editor con lo que sabe hacer (te lo expliqué arriba): pensá cada cosa como piezas SVG con volumen, bloques, pelotas, globos, planos y el ambiente.
- Colores de tuweeb: violeta #9977B7, verde #7EE787, celeste #5BD0E7, naranja #E8693A, con blanco. Cielo celeste.
- El logo de tuweeb adjunto, tal cual, en un cartel grande y claro arriba de la entrada (en las demos se cambia por el de cada salón, así que el cartel tiene que servir para cualquier logo).
- La nena y el nene adjuntos, tal cual, adelante, recibiendo con los brazos abiertos.
- Juegos estándar de salón infantil (pelotero, tobogán, tubos, torre, hamacas, mesitas de cumpleaños, globos), bien terminados, en zonas que se van descubriendo hacia atrás: es una escena para recorrer, no un cuadro.
- Render 3D de juguete premium, plástico liso, cantos redondeados, luz de día suave, sin textos inventados, sin marcas de agua, sin interfaz.`;

let ceroId = null, ceroImg = null, ceroJSON = '';
async function ceroGuardar() { try { const db = await DB(); db.transaction('t', 'readwrite').objectStore('t').put({ ceroId, ceroImg, ceroJSON }, 'cero') } catch (e) { } }
(async () => { try { const db = await DB(); const r = db.transaction('t').objectStore('t').get('cero'); r.onsuccess = () => { const v = r.result; if (v) { ceroId = v.ceroId; ceroImg = v.ceroImg; ceroJSON = v.ceroJSON || '' } } } catch (e) { } })();
function aDataURL(url, max) {
  return new Promise((ok, mal) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const M = max || 1024, k = Math.min(1, M / Math.max(im.width || M, im.height || M)), c = document.createElement('canvas'); c.width = Math.round((im.width || M) * k); c.height = Math.round((im.height || M) * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.88)) }; im.onerror = () => mal(new Error('No pude abrir ' + url)); im.src = url });
}
async function ceroPedir(contenido, conImagen) {
  const body = { model: $('mTxt').value.trim(), input: ceroId ? [{ role: 'user', content: contenido }] : [{ role: 'developer', content: MANUAL_EDITOR }, { role: 'user', content: contenido }], store: true };
  if (conImagen) { body.tools = [{ type: 'image_generation', model: $('mImg').value.trim(), size: '1536x1024' }]; body.tool_choice = { type: 'image_generation' } }
  if (ceroId) body.previous_response_id = ceroId;
  const d = await openai(body); ceroId = d.id || ceroId; cuenta(d, !!conImagen);
  const tx = []; let img = null;
  for (const it of (d.output || [])) { if (it.type === 'message') for (const c of (it.content || [])) if (c.type === 'output_text') tx.push(c.text); if (it.type === 'image_generation_call' && it.result) img = it.result }
  ceroGuardar();
  return { texto: tx.join('\n'), img, archivo: d.archivo || window.__ultimoArchivo || null };
}
window.__cero = {
  nuevo() { ceroId = null; ceroImg = null; ceroJSON = ''; return true },
  async imaginar(extra) {
    const A = './archivos/';
    const c = [{ type: 'input_text', text: PEDIDO_IMAGEN + (extra ? '\n' + extra : '') },
      { type: 'input_text', text: 'INSPIRACIÓN:' }, { type: 'input_image', image_url: await aDataURL(A + 'inspiracion-2.jpg') },
      { type: 'input_text', text: 'LOGO DE TUWEEB (tal cual):' }, { type: 'input_image', image_url: await aDataURL(A + 'logo-tuweeb.svg', 800) },
      { type: 'input_text', text: 'LA NENA Y EL NENE (tal cual):' }, { type: 'input_image', image_url: await aDataURL(A + 'nena.png') }, { type: 'input_image', image_url: await aDataURL(A + 'nene.png') }];
    const o = await ceroPedir(c, true); if (!o.img) throw new Error('No vino imagen.');
    ceroImg = 'data:image/png;base64,' + o.img; ceroGuardar(); return { ok: true, archivo: o.archivo };
  },
  async corregirImagen(t) { const o = await ceroPedir([{ type: 'input_text', text: t }], true); if (!o.img) throw new Error('No vino imagen.'); ceroImg = 'data:image/png;base64,' + o.img; ceroGuardar(); return { ok: true, archivo: o.archivo } },
  async construir() {
    if (!ceroImg) throw new Error('Falta la imagen de referencia.');
    const o = await ceroPedir([{ type: 'input_text', text: FORMATO_CERO }, { type: 'input_image', image_url: ceroImg }], false);
    ceroJSON = sacarJSON(o.texto); ceroGuardar(); return ceroJSON.length;
  },
  async revisar(renderUrl, nota) {
    const o = await ceroPedir([{ type: 'input_text', text: 'Así quedó en el editor lo que armaste (primera imagen) y tu referencia (segunda). Compará con ojo de diseñador y corregí todo lo que no se parezca: formas, lugares, tamaños, colores, luz. ' + (nota || '') + ' Respondé SOLO con el JSON completo corregido, mismo formato.' }, { type: 'input_image', image_url: await aDataURL(renderUrl, 1200) }, { type: 'input_image', image_url: ceroImg }], false);
    ceroJSON = sacarJSON(o.texto); ceroGuardar(); return ceroJSON.length;
  },
  json() { return ceroJSON },
  verTexto() { document.querySelectorAll('body > *').forEach(e => { if (e.id !== 'ceroTxt' && e.tagName !== 'SCRIPT') e.style.display = 'none' }); let p = document.getElementById('ceroTxt'); if (!p) { p = document.createElement('pre'); p.id = 'ceroTxt'; p.style.whiteSpace = 'pre-wrap'; document.body.appendChild(p) } p.textContent = 'INICIO' + JSON.stringify(JSON.parse(ceroJSON)) + 'FIN'; return true },
  volver() { const p = document.getElementById('ceroTxt'); if (p) p.remove(); document.querySelectorAll('body > *').forEach(e => { e.style.display = '' }); return true },
  estado() { return { id: !!ceroId, img: !!ceroImg, json: ceroJSON.length, uso: USO } },
};
