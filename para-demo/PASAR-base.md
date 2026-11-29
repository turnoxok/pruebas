# Para el chat demo: "3D de las demos" (editar, guardar y publicar la base)

Ronaldo lo probó y aprobó en pruebas el 29/11. Pasarlo a `turnoxok/demo` tal cual, sin agregar nada más.
Leer los archivos desde el repo `turnoxok/pruebas` (público: se puede clonar sin permisos). `<pruebas>` = esa copia.

1. **Editor:** desde la raíz de demo, `python3 <pruebas>/para-demo/parche_base_editor.py editor.html`.
   NO copiar `editor.html` de pruebas (apunta a la fábrica de pruebas y tiene otra base adentro).
2. **Admin:** `python3 <pruebas>/para-demo/parche_base_admin.py admin/index.html`.
   Si algún parche falla, frenar y avisarle a Ronaldo (quiere decir que demo cambió).
3. **Fábrica (código en el repo):** en `fabrica/Codigo.gs`, después de la línea `if (a === 'adminP3dLeer') return p3dLeer_(b.id);` agregar las 4 líneas `adminBase…` (copiarlas de `<pruebas>/fabrica/Codigo.gs`) y al final del archivo pegar `<pruebas>/para-demo/base_fabrica.gs`.
4. **Fábrica real (Apps Script "Proyecto sin título", en el Chrome de Ronaldo):** hacer los mismos dos agregados en el código que está ahí (no reemplazar todo el archivo: el código vivo puede tener cosas que el repo no), guardar, y en Implementar → Administrar las implementaciones → editar → **Nueva versión** (así la dirección no cambia). No crear una implementación nueva.
5. Revisar que en demo no quedó ninguna dirección de pruebas: buscar `turnoxok.github.io/pruebas` y `AKfycbzN2ssh` → tiene que dar cero.
6. Publicar (commit a main de demo). Nada de esto cambia lo que ven los salones hasta que Ronaldo toque «Publicar en las demos».
7. Agregar a la hoja (`CLAUDE.md`), en "Dónde vive cada cosa": *El 3D base de las demos se edita desde el admin → «3D de las demos» (editor.html?base=1). «Guardar base» lo guarda en Drive (tuweeb-proyectos3d/_base-demos.json) sin cambiar nada público; «Publicar en las demos» sube index.html y la base dentro de editor.html, con respaldo (etiqueta base-antes-…); «Volver a la anterior» vuelve al último respaldo. No se publica si falta el logo de la plantilla, si la vista previa no es la de tuweeb o si el editor quedó con una demo cargada.*
8. Avisarle a Ronaldo en una línea. La fábrica real ya tiene GitHub conectado (el mismo permiso que usa «Pasar a cliente»); si al publicar dice que no tiene acceso al repo demo, avisarle.
