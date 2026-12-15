# Mi Cava

Inventario personal de vinos, como web en GitHub Pages. No requiere suscripción ni cuenta para alta, consumo, catas, recomendaciones, exportación o importación local.

- **Fotos:** el lector Tesseract procesa la imagen en el navegador. La primera lectura puede necesitar internet para descargar software e idioma desde jsDelivr. No llama a Gemini ni sube la foto. Si no reconoce la etiqueta, completá los datos a mano o pegá Texto en vivo de Fotos. Verificá la añada antes de guardar.
- **Próximos a abrir:** incluye aperturas planificadas y hasta tres sugerencias de stock basadas en catas propias. No estima ventanas de guarda ni recomienda abrir vinos reservados para más adelante.
- **Precios:** el buscador abre una consulta por nombre y añada. Registrá manualmente el precio, comercio y fecha que verifiques; la app no promete cotizaciones en vivo.
- **Datos:** exportá JSON antes de cambiar de navegador, dispositivo o instalar desde Safari. La cuenta y sincronización de Supabase preexistentes siguen siendo opcionales. No borres datos de Safari ni reinstales la app sin un respaldo. El ZIP antiguo del repositorio no es la versión publicada.
- **Verificación:** `node tests/smoke.cjs` con Playwright y Chromium instalados; podés indicar un binario con `CHROMIUM_PATH`. El test usa datos ficticios y bloquea conexiones externas.
