# Bitácora: almacenamiento y Google Sheets

Desde diciembre de 2026 la bitácora, las revisiones, las sugerencias, las
observaciones generales y el inventario se guardan en **Cloudflare D1**
(`bitacora-biomedica`, cuenta de Bionova). Ver `MAINTENANCE.md`.

## Google Apps Script (retirado)

`google-apps-script-bitacora.js` era el webhook que guardaba todo en Google
Sheets. Ya no se usa:

- El Worker no lo llama (`SHEETS_MIRROR=off` y sin URL ni token configurados).
- La implementación web del script debe estar **archivada** en Google
  (Extensiones → Apps Script → Implementar → Administrar implementaciones →
  Archivar), para que su URL `/exec` deje de responder.
- El token antiguo aparece en el historial de Git: no reutilizarlo.

El archivo se conserva solo como referencia de la lógica anterior.

### Volver a copiar registros a Sheets (no recomendado)

El Worker todavía sabe enviar una copia de cada registro nuevo (sin
revisiones). Para activarlo, crear una implementación nueva del script con un
token nuevo y configurar todo como secretos, nunca en `wrangler.jsonc`:

```bash
npx wrangler secret put BITACORA_WEBHOOK_URL
npx wrangler secret put BITACORA_WEBHOOK_TOKEN
npx wrangler secret put BITACORA_SHEET_NAME
npx wrangler secret put SUGERENCIAS_SHEET_NAME
```

y cambiar `SHEETS_MIRROR` a `"on"` en `wrangler.jsonc` antes de `npm run deploy`.

## Contraseña de Revisión

La contraseña no se guarda en el código ni en el navegador. El Worker compara
su SHA-256 con el secreto `BITACORA_REVISION_PASSWORD_HASH`. Para cambiarla:

```bash
printf '%s' 'NUEVA_CONTRASEÑA' | sha256sum
npx wrangler secret put BITACORA_REVISION_PASSWORD_HASH
```

## Otras variables (`wrangler.jsonc`)

- `BITACORA_TRIMESTRES`: inicio de cada trimestre, `AAAA-QN=AAAA-MM-DD`
  separados por coma (`2026-Q3=2026-07-20, 2026-Q4=2026-10-12`). Cada
  trimestre tiene 10 semanas desde el lunes de esa fecha; los reportes e
  incidentes se listan por año, trimestre y Semana 1-10. **Al empezar cada
  trimestre nuevo hay que agregar su fecha** y volver a publicar
  (`npm run deploy`). Lo que caiga fuera de todo trimestre aparece como
  "Fuera de trimestre".
- `SUGERENCIAS_BLACKLIST_CUENTAS`: números de cuenta o TH, separados por
  coma, que no pueden enviar sugerencias.

## Respaldos

```bash
# Copia completa en SQL
npx wrangler d1 export bitacora-biomedica --remote --output respaldo.sql

# Volver a un momento de los últimos 7 días
npx wrangler d1 time-travel info bitacora-biomedica
npx wrangler d1 time-travel restore bitacora-biomedica --timestamp=2026-12-07T12:00:00Z
```
