# Guía de mantenimiento

Esta guía explica cómo modificar el sitio de FAQ y la bitácora sin romper el
flujo de producción.

## Mapa rápido

- `index.html`: FAQ, filtros del repositorio y navegación pública.
- `script.js`: filtros, búsqueda, tarjetas de recursos y enlaces QR del FAQ.
- `styles.css`: estilos compartidos del sitio público.
- `bitacora.html`: formulario de bitácora y pantalla privada de Revisión. La
  lógica está dentro de un `<script>` al final del archivo.
- `equipment-data.js`: catálogo de modelos (`equipmentData.repository`) que
  usa el FAQ. Su lista `equipmentData.equipment` ya no la usa ninguna página:
  la bitácora carga el inventario desde D1.
- `manual-data.js`: índice generado de manuales y guías.
- `worker/index.ts`: rutas de la API del Cloudflare Worker.
- `worker/bitacora.ts`: lógica de bitácora, revisión y reportes sobre D1.
- `worker/inventario.ts`: `GET /api/inventario`, inventario de equipos desde D1.
- `worker/formato.ts`: fechas, semanas, códigos de inventario e interpretación
  de incidentes.
- `migrations/`: esquema de la base D1 `bitacora-biomedica`.
- `scripts/importar-sheets-a-d1.mjs`: importa a D1 hojas de bitácora exportadas en CSV.
- `scripts/importar-migracion-inicial.mjs`: migración única de diciembre 2026
  (bitácora 2026Q3, revisiones y observaciones de la página de Cesia e
  inventario). Los registros que vienen de la página de Cesia tienen
  `origen = 'pag-cesia'` y `revision_cerrada = 1` (esa página tenía una sola
  revisión), así que no aparecen como pendientes.
- `migrations/0006_corregir_importados_sheets.sql`: los 45 registros que ya
  estaban en la hoja 2026Q3 con correo `importado@unitec.edu` tenían los campos
  corridos una columna (equipos en Tipo de actividad, accesorios en Equipo,
  insumos en Accesorios y observaciones en Insumos). La migración pone cada dato
  en su campo y borra 16 duplicados de usos ya revisados (el mismo uso cargado
  el 25/08 y el 28/08, a veces con la hora corrida 12 h). El respaldo de los
  borrados está en `NO_SUBIR_A_GITHUB/respaldo-duplicados-0006.sql`.
- Tabla `equipos` en D1: inventario importado de `INV_BMD_EQUIPOS`, enlazado
  por código FUNDAEMPRESA con `bitacora_equipos.inventario`. Es la fuente del
  selector de equipos de la bitácora y de las fichas de inventario en Revisión
  (`GET /api/inventario`). La columna `unidad` da el `#1`, `#2` de cada
  etiqueta y coincide con las etiquetas QR impresas. Las etiquetas impresas
  (`NO_SUBIR_A_GITHUB/qr/enlaces.json`) son la referencia de qué unidades
  existen y qué número lleva cada una: por eso
  `migrations/0005_inventario_etiquetas_qr.sql` agrega el Simulador de Paciente
  #1 (inv. 18023), que tiene etiqueta pero falta en la hoja Q4. Todo equipo lleva número,
  aunque sea la única unidad (`Incubadora 1`), y los números existentes no se
  cambian. Si se agrega un equipo, ponerle el siguiente número libre de su
  equipo/modelo. Volver a correr `importar-migracion-inicial.mjs` borra y
  reinserta `equipos` sin `unidad`: después habría que reaplicar las
  asignaciones de `migrations/0003_inventario_unidades.sql`.
- La fuente de los datos del inventario es la hoja "2026 Q4" de
  `INV_BMD_EQUIPOS.xlsx`: al actualizar `equipos` se toman de ahí marca,
  modelo, serie, ubicación, estado y accesorios, sin cambiar `id` ni `unidad`.
- Etiquetas antiguas de la bitácora: el formulario de Google (agosto y
  septiembre, `BOMBA DE Infusión 3`, `Desfibrilador 1`) y la página de Cesia
  (`Bomba de Infusión - #10 — …`) numeraban por tipo de equipo, sin importar
  la marca ni el modelo (Bomba de Infusión 1 a 11). Esa numeración está en la
  hoja oculta "Numeracion de equipos en prototipo" del mismo Excel y es la que
  se usa para enlazar esos registros. La columna `unidad` y las etiquetas QR
  numeran por equipo y modelo (Bomba de Infusión 550T2 #1 a #3), en el mismo
  orden.
- Los códigos FUNDAEMPRESA se guardan sin ceros a la izquierda (`18054`, no
  `0000018054`), tanto en `equipos` como en `bitacora_equipos`.
- `bitacora_equipos.equipo_id` enlaza cada equipo usado con su ficha en
  `equipos` (código FUNDAEMPRESA, serie, unidad, ubicación…). El texto de
  `bitacora_equipos.equipo` y `bitacora.equipo` se guarda tal como se escribió
  y es lo que se muestra; para gestión (usos por equipo, por código) usar
  `equipo_id`. Los registros antiguos se enlazaron en
  `migrations/0004_bitacora_equipo_id.sql`; los que no son equipos del
  inventario (accesorios, insumos, televisores, lámparas, texto libre) quedan
  sin enlace. `importar-sheets-a-d1.mjs` no llena `equipo_id`.

Consulta de usos por equipo:

```sql
SELECT e.inventario, e.equipo, e.modelo, e.unidad, COUNT(*) AS usos
FROM bitacora_equipos be JOIN equipos e ON e.id = be.equipo_id
GROUP BY e.id ORDER BY usos DESC;
```
- `google-apps-script-bitacora.js`: antiguo webhook de Google Sheets.
  Retirado desde la migración a D1; se conserva solo como referencia.
- `data/equipment-2026-q3.csv`: fuente de datos usada por algunos scripts de
  generación. No editar `equipment-data.js` sin comprobar primero su origen.
- `assets/documentos/`: manuales, guías, imágenes y PDFs publicados.

## Flujo de bitácora

1. El navegador arma los campos del formulario en `bitacora.html`.
2. `POST /api/bitacora` llega a `worker/index.ts`.
3. El Worker guarda el registro en la base D1 `bitacora-biomedica` (cuenta
   de Cloudflare de Bionova): una fila en `bitacora` y una por equipo en
   `bitacora_equipos`. El formulario envía `equipo_ids` (id de cada equipo en
   `equipos`, en el mismo orden que `equipo`); el Worker guarda ese enlace en
   `equipo_id` y el código FUNDAEMPRESA de la ficha. Si falta el id, enlaza por
   el `inv. XXXX` de la etiqueta.
4. Ya no se copia nada a Google Sheets (`SHEETS_MIRROR=off`; ver
   `BITACORA_SYNC.md`). Para ver o respaldar los datos, usar D1.
5. Revisión usa `POST /api/bitacora/revision` para listar pendientes, guardar
   revisiones y obtener los historiales de incidentes y usos por equipo
   (últimos 365 días).
6. Los reportes solo se abren desde Revisión ("Generar reporte", visible tras
   ingresar la contraseña) y `/api/bitacora/reporte` exige la misma
   contraseña, porque incluyen nombres y correos.
7. El reporte se genera como HTML; el encargado lo abre y usa
   "Imprimir / Guardar como PDF".

Consultas útiles:

```bash
npx wrangler d1 execute bitacora-biomedica --remote --command "SELECT COUNT(*) FROM bitacora"
npx wrangler d1 export bitacora-biomedica --remote --output respaldo.sql
```

Respaldo: D1 permite volver a cualquier punto de los últimos 7 días
(`wrangler d1 time-travel`). Para algo más antiguo, exportar periódicamente
con `wrangler d1 export`.

Cambios de esquema: crear un archivo nuevo en `migrations/` y aplicarlo con
`npx wrangler d1 migrations apply bitacora-biomedica --remote` antes de
publicar el Worker.

Rutas actuales:

- `GET /api/inventario`: equipos de la tabla `equipos` (sin datos de quién
  los registró).
- `POST /api/bitacora`: guardar uso.
- `POST /api/sugerencia`: guardar sugerencia.
- `POST /api/bitacora/reporte`: períodos (año → trimestre → semana, según `BITACORA_TRIMESTRES`), filas y PDF. Con `tipo: "incidentes"` devuelve una fila por problema: lo reportado por el estudiante y las notas de 1ª/2ª revisión con novedad (los registros marcados "Reporte inválido" no cuentan).
- `POST /api/bitacora/revision`: pendientes, historial, revisiones y
  observaciones generales.

## Reglas importantes de la bitácora

- El campo `Equipo` guarda uno o varios equipos separados por ` | `. No
  cambiar ese separador sin actualizar `worker/formato.ts` y la pantalla de
  Revisión.
- Las respuestas de uso se almacenan dentro de `Observaciones`, bajo
  `Detalles del uso:`: un bloque por equipo (`Equipo:` y sus respuestas con
  dos espacios) y un solo bloque `Laboratorio:` con las preguntas del
  laboratorio, del incidente y de los sobrantes de insumos. La revisión
  interpreta ese formato para resaltar incidentes y construir el historial.
- `Accesorios` se guarda como `Equipo: a, b; Equipo 2: c` con el mismo texto
  de equipo que el campo `Equipo`. Así la Revisión muestra cada accesorio en
  la tarjeta de su equipo; lo que no empieza con un equipo del registro se
  muestra en "Otros accesorios". `Insumos` usa `; ` entre insumos.
- `No lo encendí` significa demostración voluntaria: no es un incidente y no
  debe activar preguntas de batería, alarmas, agua o transductor.
- `No funcionó` sí es una incidencia y debe conservar las preguntas de
  operación que correspondan.
- Las preguntas de accesorios solo aparecen si el usuario marca al menos un
  accesorio para ese equipo.
- Si se cambia el texto de una respuesta, actualizar también las funciones
  `isReviewAlert` de `bitacora.html` e `isProblemAnswer` de
  `worker/formato.ts`.

## Revisión e historiales

`listarPendientesRevision` devuelve tres grupos:

- `pendientes`: filas que aún necesitan primera o segunda revisión. Cada una
  trae `equiposInventario`: la ficha de `equipos` de cada equipo usado,
  obtenida por `bitacora_equipos.equipo_id`.
- `historialIncidentes`: incidentes extraídos de las observaciones históricas.
- `historialUsos`: todas las filas donde aparece cada equipo, con fecha,
  responsable, actividad y horario.

Ambos historiales traen `equipmentId`. La ficha de inventario de la Revisión
(código FUNDAEMPRESA, serie, ubicación y estado) y los historiales se cruzan
por `equipo_id`, no por el texto: los registros antiguos usan etiquetas con
otro formato (`Desfibrilador 1`, `BOMBA DE Infusión 3`) que no coinciden con
el selector actual. Solo si el registro no tiene enlace se busca el texto
exacto en el selector (`buildEquipmentOptions`); si tampoco aparece, la
tarjeta dice "Sin ficha de inventario". Eso pasa con los equipos ambiguos
(`BOMBA DE Infusión 1`: hay unidad #1 de cinco modelos) o que no están en el
inventario (televisor, lámpara, texto libre). Para enlazar uno, poner su
`equipo_id` en `bitacora_equipos`.

## Ortografía de los registros

`scripts/corregir-ortografia-d1.mjs` corrige errores frecuentes (tildes,
letras cambiadas) en `bitacora`, `bitacora_equipos` y en accesorios y
observaciones de `equipos`. No cambia la base: escribe
`NO_SUBIR_A_GITHUB/ortografia-<marca>.sql` (las correcciones, que se aplican
con `wrangler d1 execute bitacora-biomedica --remote --file …`) y
`ortografia-<marca>-respaldo.sql` (los valores originales, para deshacer). Si
no hay nada que corregir no escribe archivos. Para agregar una corrección,
sumar una regla a `REGLAS`; no incluir nombres de personas.

## Cambios seguros

Antes de modificar:

1. Revisar `git status` y no incluir cambios ajenos.
2. Si se agrega o cambia un campo, crear una migración en `migrations/` y
   actualizar `worker/bitacora.ts` (inserción, mapeos y reportes).
3. Si se cambia un valor de un `<select>`, buscar ese texto en ambos lados:
   frontend y `worker/formato.ts`.
4. Ejecutar `npm run build` y `npx tsc --noEmit`.
5. Probar localmente con `npx wrangler dev` (usa una copia local de D1).
6. Revisar manualmente Bitácora, Revisión y el tooltip del inventario.
7. Publicar el Worker con `npm run deploy` cuando cambie `worker/`.

## Seguridad y secretos

- Nunca poner contraseñas, hashes, tokens o credenciales nuevas en HTML,
  JavaScript público, GitHub, README o `wrangler.jsonc`.
- La contraseña de Revisión se valida mediante el secreto
  `BITACORA_REVISION_PASSWORD_HASH` en Cloudflare.
- Para cambiarla: `npx wrangler secret put BITACORA_REVISION_PASSWORD_HASH`
  con el SHA-256 de la nueva contraseña (ver `BITACORA_SYNC.md`).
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

