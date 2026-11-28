# Para el chat demo: qué pasar desde pruebas

Ronaldo lo aprobó en pruebas. Pasarlo a `turnoxok/demo` tal cual, sin agregar nada más.
Leer los archivos de esta carpeta desde el repo `turnoxok/pruebas` (es público: se puede clonar sin permisos).

1. **Hoja nueva:** reemplazar `CLAUDE.md` de demo por `para-demo/CLAUDE.md`.
2. **Contador que se clavaba en 59.** NO copiar `editor.html` ni `index.html` de pruebas (apuntan a la fábrica de pruebas). Aplicar los parches sobre los de demo, desde la raíz de demo:
   - `python3 <pruebas>/para-demo/parche_bk.py editor.html`
   - `python3 <pruebas>/para-demo/parche_logo.py editor.html`
   - `python3 <pruebas>/para-demo/parche_min.py index.html`
   - `python3 <pruebas>/para-demo/parche_logo.py index.html`
   Cada parche verifica que encuentra exactamente lo que espera; si alguno falla, frenar y avisarle a Ronaldo (quiere decir que demo cambió desde el 28/11).
3. **Piezas 3D:** copiar de pruebas `herramientas/separar_logo.py`, `herramientas/empaquetar.mjs` y `herramientas/README.md`, y correr `python3 herramientas/separar_logo.py` en la raíz de demo (separa el logo de la plantilla en `bk-*-logo.*`).
4. Revisar que en demo no quedó ninguna dirección de pruebas: buscar `turnoxok.github.io/pruebas` y `AKfycbzN2ssh` → tiene que dar cero. Nunca copiar `CNAME`, configs, `admin/`, `crear/`, `404.html` ni `planes-datos.json` de pruebas.
5. Publicar, esperar uno o dos minutos y abrir `https://demo.tuweeb.com/?d=elgalponkids` (que cargue, que el contador suba parejo y se vea el logo del salón) y `https://demo.tuweeb.com/` (que se vea el logo de Planeta Niños).
6. Avisarle a Ronaldo en una línea.

Comprobado en el máster: aplicando estos parches sobre los archivos de demo del 28/11 queda exactamente igual a lo probado en pruebas.
