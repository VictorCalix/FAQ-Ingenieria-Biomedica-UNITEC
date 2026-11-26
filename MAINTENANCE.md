# Guía de mantenimiento

Esta guía explica cómo modificar el sitio de FAQ y la bitácora sin romper el
flujo de producción.

## Mapa rápido

- `index.html`: FAQ, filtros del repositorio y navegación pública.
- `script.js`: filtros, búsqueda, tarjetas de recursos y enlaces QR del FAQ.
- `styles.css`: estilos compartidos del sitio público.
- `bitacora.html`: formulario de bitácora y pantalla privada de Revisión. La
  lógica está dentro de un `<script>` al final del archivo.
- `equipment-data.js`: inventario cargado por el navegador. Cada elemento de
  `equipmentData.equipment` representa una unidad; `inventory` es el código
  FUNDAEMPRESA, `location` la ubicación y `serialNumber` la serie.
- `manual-data.js`: índice generado de manuales y guías.
- `worker/index.ts`: API de Cloudflare Worker y proxy seguro hacia Apps Script.
- `google-apps-script-bitacora.js`: webhook que lee y escribe Google Sheets.
- `data/equipment-2026-q3.csv`: fuente de datos usada por algunos scripts de
  generación. No editar `equipment-data.js` sin comprobar primero su origen.
- `assets/documentos/`: manuales, guías, imágenes y PDFs publicados.

## Flujo de bitácora

1. El navegador arma los campos del formulario en `bitacora.html`.
2. `POST /api/bitacora` llega a `worker/index.ts`.
3. El Worker reenvía la solicitud al webhook de Apps Script.
4. Apps Script guarda la fila en la hoja definida por `BITACORA_SHEET_NAME`.
5. Revisión usa `POST /api/bitacora/revision` para listar pendientes, guardar
   revisiones y obtener los historiales de incidentes y usos por equipo.

Rutas actuales:

- `POST /api/bitacora`: guardar uso.
- `POST /api/sugerencia`: guardar sugerencia.
- `POST /api/bitacora/reporte`: semanas, años, trimestres, filas y PDF.
- `POST /api/bitacora/revision`: pendientes, historial, revisiones y
  observaciones generales.

## Reglas importantes de la bitácora

- El campo `Equipo` guarda uno o varios equipos separados por ` | `. No
  cambiar ese separador sin actualizar Apps Script y la pantalla de Revisión.
- Las respuestas de uso se almacenan dentro de `Observaciones`, bajo
  `Detalles del uso:`. La revisión interpreta ese formato para resaltar
  incidentes y construir el historial.
- `No lo encendí` significa demostración voluntaria: no es un incidente y no
  debe activar preguntas de batería, alarmas, agua o transductor.
- `No funcionó` sí es una incidencia y debe conservar las preguntas de
  operación que correspondan.
- Las preguntas de accesorios solo aparecen si el usuario marca al menos un
  accesorio para ese equipo.
- Si se cambia el texto de una respuesta, actualizar también las funciones
  `isReviewAlert` de `bitacora.html` y `isProblemAnswer` de Apps Script.

## Revisión e historiales

`listarPendientesRevision` devuelve tres grupos:

- `pendientes`: filas que aún necesitan primera o segunda revisión.
- `historialIncidentes`: incidentes extraídos de las observaciones históricas.
- `historialUsos`: todas las filas donde aparece cada equipo, con fecha,
  responsable, actividad y horario.

La coincidencia se hace por el texto exacto de la opción guardada en `Equipo`.
Por eso el nombre, modelo, número de unidad e identificador de inventario no
deben formatearse de forma distinta entre el formulario y el inventario.

## Cambios seguros

Antes de modificar:

1. Revisar `git status` y no incluir cambios ajenos.
2. Si se cambia una columna de Google Sheets, actualizar
   `BITACORA_HEADERS`, los mapeos y las funciones de reporte.
3. Si se cambia un valor de un `<select>`, buscar ese texto en ambos lados:
   frontend y Apps Script.
4. Ejecutar `npm run build`.
5. Revisar manualmente Bitácora, Revisión y el tooltip del inventario.
6. Publicar Apps Script como nueva versión cuando se modifique su código.
7. Publicar el Worker con `npm run deploy` cuando cambie `worker/index.ts`.

## Seguridad y secretos

- Nunca poner contraseñas, hashes, tokens o credenciales nuevas en HTML,
  JavaScript público, GitHub, README o `wrangler.jsonc`.
- La contraseña de Revisión se valida mediante el secreto
  `BITACORA_REVISION_PASSWORD_HASH` en Cloudflare y la propiedad del mismo
  nombre en Apps Script.
- El secreto debe configurarse en ambos servicios antes de publicar cambios de
  autenticación. Consultar `BITACORA_SYNC.md` para el procedimiento.
- Si un secreto aparece en el historial de Git, se debe rotar; borrarlo del
  archivo actual no lo elimina de los commits antiguos.

## Validación mínima

```bash
npm run build
node --check google-apps-script-bitacora.js
```

La advertencia de Vite sobre scripts clásicos (`equipment-data.js`,
`manual-data.js` y `script.js`) es esperada: esas páginas los cargan como
scripts globales para que el HTML estático pueda usarlos directamente.

