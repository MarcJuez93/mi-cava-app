# Mi Cava

Inventario personal de vinos, como web en GitHub Pages. No requiere suscripción ni cuenta para alta, consumo, catas, recomendaciones, exportación o importación local.

- **Fotos:** el lector Tesseract procesa la imagen en el navegador. La primera lectura puede necesitar internet para descargar software e idioma desde jsDelivr. No llama a Gemini ni sube la foto. Si no reconoce la etiqueta, completá los datos a mano o pegá Texto en vivo de Fotos. Verificá la añada y la cepa o el corte antes de guardar. «Guardar vino nuevo» crea una ficha separada; elegí una ficha existente para sumarle stock.
- **Filtros:** combiná disponibilidad, cepa o corte y texto. La búsqueda no distingue tildes.
- **Próximos a abrir:** «Qué abro hoy» prioriza las fechas planificadas alcanzadas y luego las ventanas completas que cargaste. Las sugerencias basadas en tus catas siguen en su sección. La app no estima madurez ni recomienda abrir vinos reservados para más adelante.
- **Precios:** el buscador abre una consulta por nombre y añada. Registrá manualmente el precio, comercio y fecha que verifiques; la app no promete cotizaciones en vivo.
- **Datos:** exportá JSON antes de cambiar de navegador, dispositivo o instalar desde Safari. La cuenta y sincronización de Supabase preexistentes siguen siendo opcionales. No borres datos de Safari ni reinstales la app sin un respaldo. El ZIP antiguo del repositorio no es la versión publicada.
- **Verificación:** `node tests/variantes.cjs`, `node tests/filtros.cjs` y `node tests/aperturas.cjs` prueban la lógica con datos ficticios. Para los flujos de navegador, ejecutá `node tests/mobile-341.cjs` y `node tests/smoke.cjs` con Playwright y Chromium instalados; podés indicar un binario con `CHROMIUM_PATH`. Los tests de navegador bloquean conexiones externas.
