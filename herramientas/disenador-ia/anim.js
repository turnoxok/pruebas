/* Animación: el diseñador (OpenAI) arma el guion de poses del recorrido con scroll y lo entrega en el formato del editor.
   Conversación aparte. La maneja Claude (máster) con window.__anim. */
const MANUAL_ANIM = `Sos el director de animación de tuweeb: webs para salones de fiestas infantiles donde una escena 3D se recorre haciendo scroll. La escena ya está construida (te paso fotos y la lista de lo que hay). Tu trabajo es contar una pequeña historia con el recorrido: dónde está la cámara en cada momento, qué hacen la nena y el nene, qué aparece o se mueve. Usá libremente todo lo que el editor sabe hacer; sé creativo, alegre y cinematográfico, pero claro: es una web, el que scrollea tiene que entender el lugar y querer reservar su fiesta.

CÓMO FUNCIONA EL EDITOR
- La animación es una lista de POSES (fotogramas clave). Al scrollear, el editor pasa suavemente de una pose a la siguiente: interpola cámara, posiciones, giros, escalas, huesos de los personajes y el cielo.
- Cada pose tiene "scroll": cuánto scroll (en % de alto de pantalla, ej. 100 = una pantalla) dura el paso desde esa pose hasta la siguiente. Pasos rápidos 25-50, normales 70-120, momentos para mirar con calma 150-250.
- "transicion" de cada paso: "smooth" (acelera y frena suave, la más usada), "linear" (velocidad pareja, para caminatas y deslizamientos) o "easeIn" (arranca lento y se va acelerando, para tirarse por el tobogán).
- Cámara por pose: "pos" (dónde está) y "mira" (a qué punto mira), en metros, y "fov" (35 cerrado/cine, 50 normal, 65 abierto). La misma animación se ve en PC (horizontal) y en celular (vertical): encuadrá para que lo importante quede en el centro.
- Mundo: piso en y=0, +x derecha, +y arriba, +z hacia la cámara inicial. Medidas en metros.
- Objetos: cualquier objeto o grupo de la lista se puede mover, girar, escalar u ocultar por pose. Si lo ocultás en una pose y lo mostrás en la siguiente, aparece con un fundido (sirve para que aparezcan cosas: globos, confeti, un cartel). Si no mencionás un objeto en una pose, queda como en la escena.
- Cielo por pose (opcional): "arriba" y "abajo" (degradado). Sirve para pasar de día a atardecer, por ejemplo.

LOS PERSONAJES: la nena y el nene miden 1 metro (escala 1). Se mueven por la escena (x, y, z), giran ("giro" en grados alrededor del eje vertical: 0 = mirando hacia la cámara inicial, 180 = de espaldas, 90 = mirando hacia +x) y se ponen en pose con sus huesos. Pueden subir a los juegos: ponerles "y" a la altura de la plataforma donde están parados.
Para caminar, intercalá poses cortas (scroll 20-30, "linear") alternando la pierna adelantada. Para tirarse por el tobogán, poses a lo largo de la rampa sentados (muslos adelante, rodillas un poco dobladas).

HUESOS (grados, cada uno con x, y, z; 0 = postura recta con brazos colgando). Con un mismo número el lado izquierdo y el derecho se mueven en espejo en x:
- spine1 y spine2 (columna, abajo y arriba): z negativo = se inclina hacia adelante (agacharse), z positivo = hacia atrás. y = girar el torso (y positivo gira hacia su izquierda). x = inclinarse de costado.
- neck y head: z negativo = mira hacia abajo, z positivo = mira hacia arriba; y positivo = gira la cabeza hacia su izquierda; x = inclinar la cabeza de costado. Repartí los movimientos de cabeza entre neck y head.
- lClavicle / rClavicle (hombro, todo el brazo): en el brazo izquierdo x positivo SUBE el brazo; en el derecho x NEGATIVO lo sube (espejo). y positivo = el brazo va hacia adelante. z = abre/cierra el brazo hacia atrás.
- lForearm / rForearm (codo): igual que el hombro: izquierdo x positivo dobla el antebrazo hacia arriba, derecho x negativo. y positivo = hacia adelante.
- lHand / rHand (muñeca): movimientos chicos (±30) para saludar o abrir la mano.
- lThigh / rThigh (cadera, toda la pierna): izquierda x negativo = pierna hacia adelante, x positivo = atrás; derecha al revés (x positivo adelante). z positivo = abre la pierna hacia afuera. y = gira la pierna.
- lCalf / rCalf (rodilla): izquierda x positivo dobla la rodilla (el pie va hacia atrás); derecha x negativo.
- lFoot / rFoot (tobillo): movimientos chicos (±25).
Rangos naturales: hombros ±90, codos 0 a 120, columna ±35, cabeza ±45, piernas ±60, rodillas 0 a 100.
Hoy los dos están en pose de bienvenida, con los brazos abiertos. La nena: lClavicle x-13 · rClavicle x-22.4 z30 · lForearm x12.4 · rForearm x33.6 z-50 · lHand x11.6 · rHand x-28 · spine1 x-1.6 · spine2 x6 · neck x-3.6 y20.8. El nene: lClavicle x11.8 y6.8 z-10.8 · rClavicle x3.6 z11.6 · lForearm x26 y19.2 z8.8 · rForearm x2.4 z-25.2 · lHand x2.4 y-8.4 z-20.4 · rHand y8.4 z7.6 · spine1 x-5.6 y19.6 z-5.6 · spine2 y-18 · neck y-4.8.`;

const FORMATO_ANIM = `Diseñá el recorrido completo de la escena y entregalo SOLO como un JSON válido, sin texto antes ni después:
{
 "historia": "2 o 3 líneas que cuentan el recorrido",
 "poses": [
  {"nombre":"1. Bienvenida","scroll":120,"transicion":"smooth",
   "camara":{"pos":[x,y,z],"mira":[x,y,z],"fov":50},
   "nena":{"x":..,"y":0,"z":..,"giro":0,"huesos":{"lClavicle":{"x":..,"y":..,"z":..}, ...}},
   "nene":{...},
   "objetos":{"obj-grp-metegol":{"x":..,"y":..,"z":..,"giro":..,"escala":1,"oculto":false}},
   "cielo":{"arriba":"#..","abajo":"#.."}
  }
 ]
}
Reglas: la primera pose es exactamente la bienvenida de hoy (cámara frente al arco, los chicos saludando). Entre 14 y 30 poses. Los chicos recorren los juegos de verdad (suben, se tiran, juegan) y la cámara los acompaña sin atravesar objetos. En cada pose poné siempre los huesos completos de cada chico que esté visible (todos los que cambies respecto a 0). Los "objetos" van solo si cambian. La última pose deja una vista linda y abierta del lugar, para cerrar invitando a reservar.`;

let animId = null, animJSON = '';
async function animGuardar() { try { const db = await DB(); db.transaction('t', 'readwrite').objectStore('t').put({ animId, animJSON }, 'anim') } catch (e) { } }
(async () => { try { const db = await DB(); const r = db.transaction('t').objectStore('t').get('anim'); r.onsuccess = () => { const v = r.result; if (v) { animId = v.animId; animJSON = v.animJSON || '' } } } catch (e) { } })();
async function animPedir(contenido) {
  const body = { model: $('mTxt').value.trim(), input: animId ? [{ role: 'user', content: contenido }] : [{ role: 'developer', content: MANUAL_ANIM }, { role: 'user', content: contenido }], store: true };
  if (animId) body.previous_response_id = animId;
  const d = await openai(body); animId = d.id || animId; cuenta(d, false);
  const tx = []; for (const it of (d.output || [])) if (it.type === 'message') for (const c of (it.content || [])) if (c.type === 'output_text') tx.push(c.text);
  animJSON = sacarJSON(tx.join('\n')); await animGuardar(); return animJSON.length;
}
window.__anim = {
  nuevo() { animId = null; animJSON = ''; return true },
  async pedir(extra) {
    const A = './archivos/', v = '?v=' + Date.now();
    const lista = await fetch(A + 'escena-lista.txt' + v).then(r => r.text());
    return animPedir([
      { type: 'input_text', text: 'LA ESCENA (lista de objetos y grupos que podés mover; ids, nombre y posición):\n' + lista },
      { type: 'input_text', text: 'Vista de la cámara inicial (bienvenida):' }, { type: 'input_image', image_url: await aDataURL(A + 'vista-frente.jpg' + v, 1200) },
      { type: 'input_text', text: 'Vista alta de todo el lugar:' }, { type: 'input_image', image_url: await aDataURL(A + 'vista-alta.jpg' + v, 1200) },
      { type: 'input_text', text: 'Vista desde arriba (planta):' }, { type: 'input_image', image_url: await aDataURL(A + 'vista-arriba.jpg' + v, 1200) },
      { type: 'input_text', text: 'La nena y el nene:' }, { type: 'input_image', image_url: await aDataURL(A + 'nena.png') }, { type: 'input_image', image_url: await aDataURL(A + 'nene.png') },
      { type: 'input_text', text: FORMATO_ANIM + (extra ? '\n' + extra : '') }]);
  },
  async corregir(texto, imagenes) {
    const c = [{ type: 'input_text', text: texto + '\nRespondé SOLO con el JSON completo corregido, mismo formato.' }];
    for (const u of (imagenes || [])) c.push({ type: 'input_image', image_url: await aDataURL(u, 900) });
    return animPedir(c);
  },
  json() { return animJSON },
  verTexto() { const m = document.querySelector('main'); if (m) { window.__mainGuardado = m; m.remove() } let p = document.getElementById('animTxt'); if (!p) { p = document.createElement('pre'); p.id = 'animTxt'; p.style.whiteSpace = 'pre-wrap'; document.body.appendChild(p) } p.textContent = 'INICIO' + JSON.stringify(JSON.parse(animJSON)) + 'FIN'; return true },
  estado() { return { id: !!animId, json: animJSON.length } },
};
