# DOCVEX Web 1.1
Aplicación web progresiva (PWA) para trabajar con PDFs. Desarrollador: Francisco Villa. La interfaz funciona en móviles, tabletas y escritorio.

## Ejecutar en Windows sin Node.js
1. Extrae el ZIP y abre la carpeta DOCVEX_WEB_SIN_CARPETAS en Visual Studio Code.
2. Abre la terminal y ejecuta:
   ```
   python -m http.server 8000
   ```
3. Abre http://localhost:8000 en Chrome o Edge.

No abras index.html con doble clic para probar la PWA: necesita HTTP en localhost o HTTPS en un servidor. No requiere backend; el servidor local solo entrega archivos estáticos.

## Publicar e instalar
Sube **todo** el contenido de DOCVEX_WEB_SIN_CARPETAS a un alojamiento estático HTTPS (por ejemplo, GitHub Pages). Conserva los nombres exactos de todos los archivos; están directamente en la raíz, sin subcarpetas. Publica index.html desde la raíz de esa carpeta. No subas los PDFs que proceses.
- Android y escritorio: abre la URL publicada en un navegador compatible. Usa «Instalar aplicación» si aparece o el menú del navegador para instalarla.
- iPhone: abre la URL en Safari, toca Compartir y Añadir a pantalla de inicio (si está disponible).
- Para usarla sin internet: abre la web una primera vez con conexión, espera a que termine de cargar y permite que el navegador conserve el almacenamiento de la PWA. Si borras los datos, vuelve a cargarla online. Los documentos no se almacenan en el caché.

## Herramientas
- Unión: hasta 16 PDFs, reordenamiento y exclusión.
- División: un PDF por página o grupos como 1-3;4-6, descarga ZIP.
- Eliminación y rotación de páginas: rangos como 1,3,5-7.
- Compresión: optimización sin pérdida, devuelve el original si no reduce el tamaño.
- Conversión: PNG y JPEG; WebP y GIF mediante Canvas (los GIF se convierten a una imagen estática).
- Protección: contraseña de apertura con AES-256.

## Notas
No se procesan PDFs ya protegidos. Revisa los resultados de documentos especiales (formularios, firmas electrónicas, marcadores y anotaciones), ya que las operaciones de copia o edición pueden cambiar su estructura o invalidar firmas. Archivos muy grandes pueden exceder la memoria del teléfono. La instalación de la PWA depende del navegador. El botón de YouTube abre una web externa y requiere internet.

## Archivos
index.html, styles.css, app.js, manifest.webmanifest, sw.js, qpdf-worker.js, logo.png, iconos de instalación y dependencias locales en la raíz. No es necesario instalar paquetes para ejecutar la web. Licencias de pdf-lib (MIT), fflate (MIT) y @jspawn/qpdf-wasm (Apache-2.0) incluidas en la raíz. No elimines esas licencias al distribuir el proyecto.
