# Planeta Niños — web del cliente (tuweeb)

Dominio: **planetaninos.tuweeb.com** · repo `turnoxok/planetaninos` · cliente `planetaninos` en la fábrica.
Salón en Oro Verde (Entre Ríos). Primer cliente de tuweeb.

## Qué tiene
- Web 3D con su marca (letrero con el marciano), combos, reservas online, panel, galería, invitación, mapa ("Cómo llegar" encima del sitio).
- Tipos de evento con color en reservas y panel: Cumpleaños y **Bautismos** (sección propia en planes).
- Botón **«Enviar contrato»** en el panel: abre WhatsApp con el texto listo; el Word lo adjunta Ronaldo.
- Vista previa al compartir con dirección e imagen propias.
- `README.md` es viejo (dice que las reservas guardan en el navegador y que falta el backend): no confiar en él; manda esta hoja.

## Cómo se trabaja acá
- Este repo es **solo de este cliente**. Se trabaja solo lo que el cliente (o Ronaldo para él) pidió. Nada de pruebas ni ideas nuevas acá: eso va al chat máster y al repo `turnoxok/pruebas`.
- Hablarle a Ronaldo simple, corto y con voseo. Nada técnico.
- Antes de hacer algo, decir en una línea qué se entendió y qué no se va a tocar. Si algo no está claro, una sola pregunta. Nunca suponer.
- Si se habla de "lo de otro chat" u "otro repo", preguntar cuál.
- Decir que no cuando algo es riesgoso. Lo que anda no se toca.
- Palabras fijas: **apagar** = no se ve pero queda guardado; **sacar/borrar** = se elimina; **probar** = aparte, sin publicar; **publicar** = en vivo.
- Al terminar algo, actualizar esta hoja (sección "Estado") y avisarle a Ronaldo en una línea.

## Dónde vive cada cosa (para Claude)
- Se publica con GitHub Pages desde `main`, con dominio propio (archivo `CNAME`). Todo lo que se sube a `main` queda en vivo para el cliente.
- `index.html` lo genera el editor: Ronaldo publica el 3D desde el admin de tuweeb → ficha del salón → editor → «Publicar en su web». **Eso reemplaza `index.html` entero.** Cualquier cambio hecho a mano en `index.html` se pierde en la próxima publicación (ya pasó: un botón de la barra se perdió así). Lo que tenga que quedar en la web va en el proyecto del editor o en archivos aparte (`tema.js`, páginas, `panel/`, `reservar/`), nunca solo a mano en `index.html`.
- El editor del cliente es `editor.html` de este repo; su 3D guardado va adentro (`embedded-project-b64`).
- Reservas y panel: usan la fábrica de tuweeb (`reservar/config.json` y `panel/config.json`, con `"cliente"`). Pagos, vencimientos y suspensión se manejan desde el admin de tuweeb (demo.tuweeb.com/admin).
- El arreglo del contador de carga (piezas `bk-*` contadas y logo en `bk-*-logo`) llega a esta web la próxima vez que se publique el 3D desde el editor. Si después de publicar el contador se clava, avisar al máster.

## Estado
(Completar al empezar: qué anda, qué pidió el cliente y qué falta. Fecha y una línea por cosa.)
