// Lógica de la bitácora sobre Cloudflare D1.
// Las respuestas mantienen el mismo formato que devolvía el Apps Script para
// que bitacora.html no tenga que cambiar.

import {
  esObservacionGeneral,
  escapeHtml,
  extractAdditionalObservations,
  extractEquipmentProblems,
  fechaCorta,
  fechaHaceDias,
  formatFecha,
  formatMarcaTemporal,
  hoyHonduras,
  hoyHondurasIso,
  leerNotasRevision,
  leerTrimestres,
  limpiar,
  lunesDe,
  normalizeMultilineValue,
  SEMANAS_POR_TRIMESTRE,
  separarEquipos,
  sumarDias,
  textoNota,
  tieneNovedad,
  ubicarEnTrimestre,
} from "./formato";
import { enlazarEquipos } from "./inventario";
import type { Env, ExecutionContext, FilaBitacora } from "./tipos";

/** Período de un reporte: "YYYY-MM-DD|YYYY-MM-DD" (desde|hasta, inclusive). */
const PERIODO_PATTERN = /^(\d{4}-\d{2}-\d{2})\|(\d{4}-\d{2}-\d{2})$/;
/** Días hacia atrás que se usan para los historiales de uso e incidentes. */
const DIAS_HISTORIAL = 365;

type Json = Record<string, unknown>;

export class ErrorDeUsuario extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

// ------------------------------------------------------------- Validación

function isValidInstitutionalEmail(value: unknown): boolean {
  return /^[^\s@]+@unitec\.edu(\.hn)?$/i.test(String(value || "").trim());
}

function isValidPhone(value: unknown): boolean {
  return /^[1-9]\d{3}-?\d{4}$/.test(String(value || "").trim());
}

function isValidCuenta(value: unknown): boolean {
  return /^[1-9]\d{5,7}$/.test(String(value || "").trim());
}

function validarIdentidad(cuenta: string, correo: string): void {
  if (!isValidCuenta(cuenta)) throw new ErrorDeUsuario("Ingresa un número de cuenta válido.");
  if (!isValidInstitutionalEmail(correo)) throw new ErrorDeUsuario("Ingresa un correo institucional válido.");
}

// ------------------------------------------------------ Respaldo en Sheets

function reenviarASheets(env: Env, ctx: ExecutionContext, formType: "bitacora" | "sugerencia", fields: Json, submittedAt: string): void {
  if (env.SHEETS_MIRROR !== "on" || !env.BITACORA_WEBHOOK_URL) return;

  const payload = {
    formType,
    sheetName: formType === "sugerencia"
      ? env.SUGERENCIAS_SHEET_NAME || "Sugerencias"
      : env.BITACORA_SHEET_NAME || "Bitacora",
    spreadsheetId: env.BITACORA_SPREADSHEET_ID || "",
    submittedAt,
    token: env.BITACORA_WEBHOOK_TOKEN || "",
    fields,
  };

  const headers = new Headers({ "content-type": "application/json; charset=utf-8" });
  if (env.BITACORA_WEBHOOK_TOKEN) headers.set("authorization", `Bearer ${env.BITACORA_WEBHOOK_TOKEN}`);

  ctx.waitUntil(
    fetch(env.BITACORA_WEBHOOK_URL, { method: "POST", headers, body: JSON.stringify(payload) })
      .then(async response => {
        if (!response.ok) console.error("Respaldo en Sheets falló:", response.status, await response.text());
      })
      .catch(error => console.error("Respaldo en Sheets falló:", error)),
  );
}

// ------------------------------------------------------- Guardar registros

export async function guardarBitacora(body: Json, env: Env, ctx: ExecutionContext): Promise<Json> {
  const campos = {
    nombre: limpiar(body.nombre, 200),
    cuenta: limpiar(body.cuenta, 20),
    fecha: limpiar(body.fecha, 10),
    correo: limpiar(body.correo, 200),
    hora_inicio: limpiar(body.hora_inicio, 10),
    hora_fin: limpiar(body.hora_fin, 10),
    tipo_actividad: limpiar(body.tipo_actividad, 300),
    equipo: limpiar(body.equipo, 5000),
    accesorios: limpiar(body.accesorios, 5000),
    insumos: limpiar(body.insumos, 5000),
    observaciones: limpiar(body.observaciones, 20000),
  };

  validarIdentidad(campos.cuenta, campos.correo);
  if (!campos.nombre) throw new ErrorDeUsuario("Ingresa tu nombre completo.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(campos.fecha)) throw new ErrorDeUsuario("Ingresa una fecha válida.");
  const equipos = separarEquipos(campos.equipo);
  if (!equipos.length) throw new ErrorDeUsuario("Selecciona al menos un equipo.");

  const enlaces = await enlazarEquipos(env, equipos, body.equipo_ids);
  const id = crypto.randomUUID();
  const marcaTemporal = new Date().toISOString();
  const statements = [
    env.DB.prepare(`
      INSERT INTO bitacora (id, marca_temporal, nombre, cuenta, fecha, correo, hora_inicio, hora_fin,
        tipo_actividad, equipo, accesorios, insumos, observaciones)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(id, marcaTemporal, campos.nombre, campos.cuenta, campos.fecha, campos.correo, campos.hora_inicio,
      campos.hora_fin, campos.tipo_actividad, campos.equipo, campos.accesorios, campos.insumos, campos.observaciones),
    ...equipos.map((equipo, posicion) => env.DB.prepare(
      "INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES (?, ?, ?, ?, ?)",
    ).bind(id, posicion, equipo, enlaces[posicion].inventario, enlaces[posicion].equipo_id)),
  ];

  // batch() se ejecuta como una sola transacción: o se guarda todo o nada.
  await env.DB.batch(statements);
  reenviarASheets(env, ctx, "bitacora", campos, marcaTemporal);
  return { ok: true, id };
}

export async function guardarSugerencia(body: Json, env: Env, ctx: ExecutionContext): Promise<Json> {
  const campos = {
    nombre: limpiar(body.nombre, 200),
    cuenta: limpiar(body.cuenta, 20),
    correo: limpiar(body.correo, 200),
    telefono: limpiar(body.telefono, 20),
    pregunta: limpiar(body.pregunta, 5000),
  };

  validarIdentidad(campos.cuenta, campos.correo);
  if (!isValidPhone(campos.telefono)) throw new ErrorDeUsuario("Ingresa un número de teléfono válido.");

  const bloqueadas = String(env.SUGERENCIAS_BLACKLIST_CUENTAS || "")
    .split(",")
    .map(cuenta => cuenta.replace(/\D/g, ""))
    .filter(Boolean);
  if (bloqueadas.includes(campos.cuenta.replace(/\D/g, ""))) {
    throw new ErrorDeUsuario("Este número de cuenta no puede enviar sugerencias.", 403);
  }

  const marcaTemporal = new Date().toISOString();
  await env.DB.prepare(`
    INSERT INTO sugerencias (id, marca_temporal, nombre, cuenta, telefono, correo, pregunta)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(crypto.randomUUID(), marcaTemporal, campos.nombre, campos.cuenta, campos.telefono, campos.correo, campos.pregunta).run();

  // El Apps Script antiguo espera teléfono y pregunta también en fecha/hora_inicio.
  reenviarASheets(env, ctx, "sugerencia", { ...campos, fecha: campos.telefono, hora_inicio: campos.pregunta }, marcaTemporal);
  return { ok: true };
}

// ---------------------------------------------------------------- Reportes

const COLUMNAS_REPORTE = `marca_temporal, nombre, fecha, correo, hora_inicio, hora_fin, equipo, accesorios, insumos, observaciones,
  rev1_encargado, rev1_observaciones, rev2_encargado, rev2_observaciones`;

interface FilaReporte {
  marcaTemporal: string;
  nombre: string;
  fecha: string;
  correo: string;
  horaInicio: string;
  horaFin: string;
  equipo: string;
  accesorios: string;
  insumos: string;
  observaciones: string;
  notasRevision: string;
}

type FilaPeriodo = Pick<FilaBitacora, "marca_temporal" | "nombre" | "fecha" | "correo" | "hora_inicio" | "hora_fin" | "equipo"
  | "accesorios" | "insumos" | "observaciones" | "rev1_encargado" | "rev1_observaciones" | "rev2_encargado" | "rev2_observaciones">;

// ------------------------------------------------- Períodos de los reportes

interface OpcionPeriodo {
  /** "desde|hasta"; vacío en los títulos que no se pueden elegir. */
  value: string;
  /** Texto corto que se ve en la lista ("Semana 3 (03/08 - 09/08)"). */
  nombre: string;
  /** Texto completo del período; va en el título del PDF. */
  etiqueta: string;
  /** 0 = año, 1 = trimestre, 2 = semana. */
  nivel: number;
  registros: number;
  incidentes: number;
}

/** Notas de la primera y segunda revisión que dicen algo más que "Sin novedad". */
function notasConNovedad(row: Pick<FilaBitacora, "rev1_encargado" | "rev1_observaciones" | "rev2_encargado" | "rev2_observaciones">) {
  return ([[1, row.rev1_encargado, row.rev1_observaciones], [2, row.rev2_encargado, row.rev2_observaciones]] as const)
    .flatMap(([numero, encargado, observaciones]) => leerNotasRevision(observaciones)
      .filter(tieneNovedad)
      .map(nota => ({ numero, encargado: encargado || "", nota })));
}

function fuenteRevision(numero: number, encargado: string): string {
  return `${numero === 1 ? "1ª" : "2ª"} revisión${encargado ? ` (${encargado})` : ""}`;
}

/**
 * La revisión marcó el registro como "Reporte inválido" (p. ej. era una prueba):
 * no cuenta para incidentes.
 */
function esReporteInvalido(row: FilaPeriodo): boolean {
  return notasConNovedad(row).some(({ nota }) => /^reporte inv[aá]lido/i.test(nota.clasificacion));
}

/** Cuántos incidentes da un registro (lo que reportó el estudiante y las notas de revisión por equipo). */
function contarIncidentes(row: FilaPeriodo): number {
  if (esReporteInvalido(row)) return 0;
  return extractEquipmentProblems(row.observaciones).length
    + notasConNovedad(row).filter(({ nota }) => !esObservacionGeneral(nota)).length;
}

/**
 * Lista de períodos para los reportes, en el orden en que se muestran:
 *   2026
 *     Q3 2026
 *       Semana 1 … Semana 10
 *     Q4 2026 …
 * Los trimestres salen de BITACORA_TRIMESTRES (10 semanas cada uno). Registros
 * en fechas fuera de todo trimestre (vacaciones) van en "Fuera de trimestre".
 */
async function listarPeriodos(env: Env): Promise<OpcionPeriodo[]> {
  const { results } = await env.DB.prepare(`
    SELECT ${COLUMNAS_REPORTE} FROM bitacora WHERE rev1_marca_temporal IS NOT NULL
  `).all<FilaPeriodo>();
  const trimestres = leerTrimestres(env.BITACORA_TRIMESTRES);
  const hoy = hoyHondurasIso();

  // Conteos por clave: "anio", "anio|trimestre" y "anio|trimestre|semana".
  const conteos = new Map<string, { registros: number; incidentes: number }>();
  const sumar = (clave: string, incidentes: number) => {
    const actual = conteos.get(clave) || { registros: 0, incidentes: 0 };
    actual.registros += 1;
    actual.incidentes += incidentes;
    conteos.set(clave, actual);
  };
  // Semanas (lunes) con registros fuera de trimestre, por año.
  const fuera = new Map<string, Set<string>>();

  for (const row of results) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.fecha || "")) continue;
    const incidentes = contarIncidentes(row);
    const ubicacion = ubicarEnTrimestre(row.fecha, trimestres);
    const anio = ubicacion ? ubicacion.trimestre.anio : row.fecha.slice(0, 4);
    sumar(anio, incidentes);
    if (ubicacion) {
      const q = `${anio}|Q${ubicacion.trimestre.numero}`;
      sumar(q, incidentes);
      sumar(`${q}|${ubicacion.semana}`, incidentes);
    } else {
      const lunes = lunesDe(row.fecha)!;
      sumar(`${anio}|fuera`, incidentes);
      sumar(`${anio}|fuera|${lunes}`, incidentes);
      if (!fuera.has(anio)) fuera.set(anio, new Set());
      fuera.get(anio)!.add(lunes);
    }
  }

  const opcion = (value: string, nombre: string, etiqueta: string, nivel: number, clave: string): OpcionPeriodo => ({
    value, nombre, etiqueta, nivel, ...(conteos.get(clave) || { registros: 0, incidentes: 0 }),
  });

  const anios = [...new Set([...conteos.keys()].filter(clave => !clave.includes("|")))].sort();
  const opciones: OpcionPeriodo[] = [];
  for (const anio of anios) {
    opciones.push(opcion(`${anio}-01-01|${anio}-12-31`, anio, `Año ${anio}`, 0, anio));

    for (const trimestre of trimestres.filter(item => item.anio === anio)) {
      const q = `${anio}|Q${trimestre.numero}`;
      // Un trimestre aparece si tiene registros o si ya empezó.
      if (!conteos.has(q) && trimestre.inicio > hoy) continue;
      opciones.push(opcion(`${trimestre.inicio}|${trimestre.fin}`, `Q${trimestre.numero} ${anio}`, `Q${trimestre.numero} ${anio} (${fechaCorta(trimestre.inicio)} - ${fechaCorta(trimestre.fin)})`, 1, q));
      for (let semana = 1; semana <= SEMANAS_POR_TRIMESTRE; semana++) {
        const inicio = sumarDias(trimestre.inicio, (semana - 1) * 7);
        if (inicio > hoy && !conteos.has(`${q}|${semana}`)) break;
        const fin = sumarDias(inicio, 6);
        opciones.push(opcion(`${inicio}|${fin}`, `Semana ${semana} (${fechaCorta(inicio)} - ${fechaCorta(fin)})`, `Semana ${semana} Q${trimestre.numero} ${anio} (${fechaCorta(inicio)} - ${fechaCorta(fin)})`, 2, `${q}|${semana}`));
      }
    }

    const semanasFuera = [...(fuera.get(anio) || [])].sort();
    if (semanasFuera.length) {
      opciones.push({ ...opcion("", `Fuera de trimestre ${anio}`, `Fuera de trimestre ${anio}`, 1, `${anio}|fuera`), value: "" });
      for (const lunes of semanasFuera) {
        const fin = sumarDias(lunes, 6);
        opciones.push(opcion(`${lunes}|${fin}`, `Semana del ${fechaCorta(lunes)} al ${fechaCorta(fin)}`, `Semana del ${fechaCorta(lunes)} al ${fechaCorta(fin)} de ${anio} (fuera de trimestre)`, 2, `${anio}|fuera|${lunes}`));
      }
    }
  }
  return opciones;
}

/** Registros con primera revisión dentro del período "desde|hasta". */
async function consultarPeriodo(env: Env, periodo: string): Promise<FilaPeriodo[]> {
  const rango = PERIODO_PATTERN.exec(periodo);
  if (!rango) throw new ErrorDeUsuario("Selecciona un periodo.");

  const { results } = await env.DB.prepare(`
    SELECT ${COLUMNAS_REPORTE} FROM bitacora
    WHERE rev1_marca_temporal IS NOT NULL AND fecha BETWEEN ? AND ?
    ORDER BY fecha, hora_inicio, marca_temporal
  `).bind(rango[1], rango[2]).all<FilaPeriodo>();
  return results;
}

/** Notas de revisión con novedad, agrupadas por revisión, para la columna del reporte. */
function resumenNotasRevision(row: FilaPeriodo): string {
  const grupos = new Map<string, string[]>();
  for (const { numero, encargado, nota } of notasConNovedad(row)) {
    const fuente = fuenteRevision(numero, encargado);
    if (!grupos.has(fuente)) grupos.set(fuente, []);
    // "Reporte inválido" se repite en todos los bloques: basta con una línea.
    const linea = /^reporte inv[aá]lido/i.test(nota.clasificacion) ? textoNota(nota) : `${nota.titulo}: ${textoNota(nota)}`;
    if (!grupos.get(fuente)!.includes(linea)) grupos.get(fuente)!.push(linea);
  }
  return grupos.size
    ? [...grupos].map(([fuente, notas]) => `${fuente}:\n${notas.join("\n")}`).join("\n\n")
    : "Sin novedades";
}

async function obtenerFilas(env: Env, periodo: string): Promise<FilaReporte[]> {
  return (await consultarPeriodo(env, periodo)).map(row => ({
    marcaTemporal: formatMarcaTemporal(row.marca_temporal),
    nombre: row.nombre,
    fecha: formatFecha(row.fecha),
    correo: row.correo,
    horaInicio: row.hora_inicio,
    horaFin: row.hora_fin,
    equipo: row.equipo,
    accesorios: row.accesorios,
    insumos: row.insumos,
    observaciones: row.observaciones,
    notasRevision: resumenNotasRevision(row),
  }));
}

interface FilaIncidente {
  fecha: string;
  horaInicio: string;
  horaFin: string;
  equipo: string;
  problema: string;
  /** Quién lo reportó: el estudiante en la bitácora o el encargado en una revisión. */
  fuente: string;
  nombre: string;
  correo: string;
}

/**
 * Una fila por problema (no por uso):
 *  - lo que reportó el estudiante en "Detalles del uso" (fallas, daños, faltantes…)
 *    y el hallazgo o incidente que describió;
 *  - cada nota de la 1ª o 2ª revisión sobre un equipo, el laboratorio o los insumos
 *    que no sea "Sin novedad" / "Sin observaciones".
 */
async function obtenerIncidentes(env: Env, periodo: string): Promise<FilaIncidente[]> {
  const filas: FilaIncidente[] = [];
  for (const row of await consultarPeriodo(env, periodo)) {
    if (esReporteInvalido(row)) continue;
    const base = {
      fecha: formatFecha(row.fecha),
      horaInicio: row.hora_inicio,
      horaFin: row.hora_fin,
      nombre: row.nombre,
      correo: row.correo,
    };
    const equipos = separarEquipos(row.equipo);
    for (const problema of extractEquipmentProblems(row.observaciones)) {
      // El hallazgo general no pertenece a un equipo; si la reserva tuvo uno solo, es de ese.
      const equipo = problema.equipment || (equipos.length === 1 ? equipos[0] : "General");
      filas.push({ ...base, equipo, problema: problema.text, fuente: "Bitácora (estudiante)" });
    }
    for (const { numero, encargado, nota } of notasConNovedad(row)) {
      if (esObservacionGeneral(nota)) continue;
      filas.push({ ...base, equipo: nota.titulo, problema: textoNota(nota), fuente: fuenteRevision(numero, encargado) });
    }
  }
  return filas;
}

function construirIncidentesHtml(etiqueta: string, filas: FilaIncidente[]): string {
  const porEquipo = new Map<string, number>();
  for (const fila of filas) porEquipo.set(fila.equipo, (porEquipo.get(fila.equipo) || 0) + 1);
  const resumen = [...porEquipo]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .map(([equipo, total]) => `<tr><td>${escapeHtml(equipo)}</td><td>${total}</td></tr>`)
    .join("");

  const rows = filas.map(fila => `
    <tr>
      <td>${escapeHtml(fila.fecha)}</td>
      <td>${escapeHtml(`${fila.horaInicio} a ${fila.horaFin}`)}</td>
      <td>${escapeHtml(fila.equipo)}</td>
      <td>${escapeHtml(fila.problema)}</td>
      <td>${escapeHtml(fila.fuente)}</td>
      <td>${escapeHtml(fila.nombre)}</td>
      <td>${escapeHtml(fila.correo)}</td>
    </tr>`).join("");

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Reporte de incidentes ${escapeHtml(etiqueta)}</title>
  <style>
    @page { size: letter landscape; margin: 12mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #13243b; margin: 26px; }
    h1 { color: #173b72; font-size: 22px; margin: 0 0 6px; }
    h2 { color: #173b72; font-size: 14px; margin: 22px 0 8px; }
    .meta { color: #687789; font-size: 11px; margin-bottom: 18px; }
    .toolbar { margin-bottom: 18px; }
    .toolbar button { background: #173b72; color: #fff; border: 0; border-radius: 6px; padding: 10px 16px; font-size: 14px; cursor: pointer; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    table.resumen { width: auto; min-width: 360px; }
    th, td { border: 1px solid #d8e1e3; padding: 6px; text-align: left; vertical-align: top; white-space: pre-line; }
    th { background: #fdecec; color: #8a1f1f; font-size: 8px; text-transform: uppercase; }
    tr { break-inside: avoid; }
    @media print { body { margin: 0; } .toolbar { display: none; } }
  </style>
</head>
<body>
  <div class="toolbar"><button type="button" onclick="window.print()">Imprimir / Guardar como PDF</button></div>
  <h1>Reporte de Incidentes</h1>
  <div class="meta">${escapeHtml(etiqueta)} · ${filas.length} incidente${filas.length === 1 ? "" : "s"} en registros con primera revisión · Generado ${escapeHtml(hoyHonduras())}</div>
  <h2>Incidentes por equipo</h2>
  <table class="resumen">
    <thead><tr><th>Equipo</th><th>Incidentes</th></tr></thead>
    <tbody>${resumen}</tbody>
  </table>
  <h2>Detalle</h2>
  <table>
    <thead>
      <tr>
        <th>Fecha</th>
        <th>Horario</th>
        <th>Equipo</th>
        <th>Problema</th>
        <th>Reportado en</th>
        <th>Responsable de la reserva</th>
        <th>Correo institucional</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

/** Título del período para el PDF: la etiqueta elegida o, si no viene, las fechas. */
function etiquetaReporte(periodo: string, etiqueta: string): string {
  if (etiqueta) return etiqueta;
  const rango = PERIODO_PATTERN.exec(periodo);
  return rango ? `Del ${formatFecha(rango[1])} al ${formatFecha(rango[2])}` : periodo;
}

function construirReporteHtml(etiqueta: string, filas: FilaReporte[]): string {
  const rows = filas.map(fila => `
    <tr>
      <td>${escapeHtml(fila.marcaTemporal)}</td>
      <td>${escapeHtml(fila.nombre)}</td>
      <td>${escapeHtml(fila.fecha)}</td>
      <td>${escapeHtml(fila.correo)}</td>
      <td>${escapeHtml(fila.horaInicio)}</td>
      <td>${escapeHtml(fila.horaFin)}</td>
      <td>${escapeHtml(fila.equipo)}</td>
      <td>${escapeHtml(fila.accesorios)}</td>
      <td>${escapeHtml(fila.insumos)}</td>
      <td>${escapeHtml(fila.observaciones)}</td>
      <td>${escapeHtml(fila.notasRevision)}</td>
    </tr>`).join("");

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Reporte Bitácora ${escapeHtml(etiqueta)}</title>
  <style>
    @page { size: letter landscape; margin: 12mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #13243b; margin: 26px; }
    h1 { color: #173b72; font-size: 22px; margin: 0 0 6px; }
    .meta { color: #687789; font-size: 11px; margin-bottom: 18px; }
    .toolbar { margin-bottom: 18px; }
    .toolbar button { background: #173b72; color: #fff; border: 0; border-radius: 6px; padding: 10px 16px; font-size: 14px; cursor: pointer; }
    table { width: 100%; border-collapse: collapse; font-size: 9px; }
    th, td { border: 1px solid #d8e1e3; padding: 6px; text-align: left; vertical-align: top; white-space: pre-line; }
    th { background: #edf7f8; color: #173b72; font-size: 8px; text-transform: uppercase; }
    tr { break-inside: avoid; }
    @media print { body { margin: 0; } .toolbar { display: none; } }
  </style>
</head>
<body>
  <div class="toolbar"><button type="button" onclick="window.print()">Imprimir / Guardar como PDF</button></div>
  <h1>Reporte de Bitácora</h1>
  <div class="meta">${escapeHtml(etiqueta)} · ${filas.length} registro${filas.length === 1 ? "" : "s"} con primera revisión · Generado ${escapeHtml(hoyHonduras())}</div>
  <table>
    <thead>
      <tr>
        <th>Marca temporal</th>
        <th>Nombre completo</th>
        <th>Fecha</th>
        <th>Correo institucional</th>
        <th>Hora inicio</th>
        <th>Hora fin</th>
        <th>Equipo</th>
        <th>Accesorios</th>
        <th>Insumos</th>
        <th>Observaciones</th>
        <th>Notas de revisión</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

const ACCIONES_REPORTE = new Set(["listarPeriodos", "obtenerFilas", "generarPdf"]);

/**
 * Los reportes muestran nombres y correos: exigen la contraseña de Revisión.
 * tipo "incidentes": una fila por problema en vez de una por registro.
 */
export async function accionReporte(body: Json, env: Env): Promise<Json> {
  const action = String(body.action || "");
  const periodo = String(body.periodo || "");
  const etiqueta = etiquetaReporte(periodo, limpiar(body.etiqueta, 120));
  const incidentes = body.tipo === "incidentes";
  if (!ACCIONES_REPORTE.has(action)) throw new ErrorDeUsuario("Acción de reporte inválida.");
  await verificarContrasena(String(body.password || "").trim(), env);

  switch (action) {
    case "listarPeriodos":
      return { ok: true, periodos: await listarPeriodos(env) };
    case "obtenerFilas":
      return { ok: true, filas: incidentes ? await obtenerIncidentes(env, periodo) : await obtenerFilas(env, periodo) };
    case "generarPdf": {
      if (incidentes) {
        const filas = await obtenerIncidentes(env, periodo);
        if (!filas.length) throw new ErrorDeUsuario("No hay incidentes reportados en ese periodo.");
        return { ok: true, result: "ok", totalFilas: filas.length, html: construirIncidentesHtml(etiqueta, filas) };
      }
      const filas = await obtenerFilas(env, periodo);
      if (!filas.length) throw new ErrorDeUsuario("No hay filas con primera revisión para ese periodo.");
      return { ok: true, result: "ok", totalFilas: filas.length, html: construirReporteHtml(etiqueta, filas) };
    }
    default:
      throw new ErrorDeUsuario("Acción de reporte inválida.");
  }
}

// ---------------------------------------------------------------- Revisión

function siguienteRevision(row: Pick<FilaBitacora, "rev1_marca_temporal" | "rev2_marca_temporal">): 0 | 1 | 2 {
  if (!row.rev1_marca_temporal) return 1;
  if (!row.rev2_marca_temporal) return 2;
  return 0;
}

/** Ficha de inventario de un equipo usado (vacía si no está enlazado). */
interface FilaEquipoUsado {
  bitacora_id: string;
  posicion: number;
  equipo: string;
  equipo_id: string | null;
  inventario: string | null;
  inv_equipo: string | null;
  marca: string | null;
  modelo: string | null;
  serie: string | null;
  ubicacion: string | null;
  estado: string | null;
  unidad: number | null;
}

function mapearEquipoUsado(row: FilaEquipoUsado): Json {
  return {
    equipo: row.equipo,
    equipoId: row.equipo_id,
    inventario: row.equipo_id ? row.inventario || "" : "",
    nombre: row.inv_equipo || "",
    marca: row.marca || "",
    modelo: row.modelo || "",
    serie: row.serie || "",
    ubicacion: row.ubicacion || "",
    estado: row.estado || "",
    unidad: row.unidad,
  };
}

/** Clave que ordena los registros en el tiempo: fecha de reserva y luego marca temporal (ISO). */
function ordenRegistro(row: Pick<FilaBitacora, "fecha" | "marca_temporal">): string {
  return `${row.fecha || ""}|${row.marca_temporal || ""}`;
}

function mapearPendiente(row: FilaBitacora, equipos: Json[] = []): Json {
  const revisionNumber = siguienteRevision(row);
  return {
    ...mapearRegistro(row, equipos),
    revisionNumber,
    revisionLabel: revisionNumber === 1 ? "Primera revisión" : "Segunda revisión",
  };
}

/** Todos los datos de un registro de bitácora, tal como los muestra Revisión. */
function mapearRegistro(row: FilaBitacora, equipos: Json[] = []): Json {
  return {
    id: row.id,
    orden: ordenRegistro(row),
    marcaTemporal: formatMarcaTemporal(row.marca_temporal),
    nombreResponsable: row.nombre,
    numeroCuenta: row.cuenta,
    fechaReserva: formatFecha(row.fecha),
    correo: row.correo,
    horaInicio: row.hora_inicio,
    horaFin: row.hora_fin,
    actividad: row.tipo_actividad,
    equipo: normalizeMultilineValue(row.equipo),
    equiposInventario: equipos,
    accesorios: normalizeMultilineValue(row.accesorios),
    insumos: normalizeMultilineValue(row.insumos),
    cantidadInsumos: "",
    accesoriosOtros: "",
    observacionesReserva: extractAdditionalObservations(row.observaciones),
    observacionesUso: normalizeMultilineValue(row.observaciones),
    primeraRevisionEncargado: row.rev1_encargado || "",
    primeraRevisionFecha: row.rev1_fecha || "",
    primeraRevisionObservaciones: normalizeMultilineValue(row.rev1_observaciones),
    segundaRevisionEncargado: row.rev2_encargado || "",
    segundaRevisionFecha: row.rev2_fecha || "",
    segundaRevisionObservaciones: normalizeMultilineValue(row.rev2_observaciones),
  };
}

/** Un registro de bitácora unido a uno de sus equipos (bitacora_equipos). */
interface FilaHistorial extends FilaBitacora {
  equipo_usado: string;
  equipo_id: string | null;
}

async function listarPendientes(env: Env): Promise<Json> {
  const pendientesWhere = "rev2_marca_temporal IS NULL AND revision_cerrada = 0";
  const [pendientes, equiposUsados, historial] = await env.DB.batch([
    env.DB.prepare(`SELECT * FROM bitacora WHERE ${pendientesWhere} ORDER BY marca_temporal`),
    // Ficha de inventario de cada equipo de los pendientes, por el enlace equipo_id.
    env.DB.prepare(`
      SELECT be.bitacora_id, be.posicion, be.equipo, be.equipo_id, q.inventario, q.equipo AS inv_equipo,
        q.marca, q.modelo, q.serie, q.ubicacion, q.estado, q.unidad
      FROM bitacora_equipos be
      LEFT JOIN equipos q ON q.id = be.equipo_id
      WHERE be.bitacora_id IN (SELECT id FROM bitacora WHERE ${pendientesWhere})
      ORDER BY be.bitacora_id, be.posicion
    `),
    env.DB.prepare(`
      SELECT b.*, e.equipo AS equipo_usado, e.equipo_id
      FROM bitacora b
      JOIN bitacora_equipos e ON e.bitacora_id = b.id
      WHERE b.fecha >= ?
      ORDER BY b.fecha, b.marca_temporal, e.posicion
    `).bind(fechaHaceDias(DIAS_HISTORIAL)),
  ]);

  const equiposPorRegistro = new Map<string, Json[]>();
  for (const row of equiposUsados.results as unknown as FilaEquipoUsado[]) {
    if (!equiposPorRegistro.has(row.bitacora_id)) equiposPorRegistro.set(row.bitacora_id, []);
    equiposPorRegistro.get(row.bitacora_id)!.push(mapearEquipoUsado(row));
  }

  // Cada registro va una sola vez, completo, en historialRegistros; cada uso de
  // un equipo apunta a él por registroId y trae los incidentes de ese equipo.
  const historialRegistros: Record<string, Json> = {};
  const historialIncidentes: Json[] = [];
  const historialUsos: Json[] = [];
  const problemasPorRegistro = new Map<string, ReturnType<typeof extractEquipmentProblems>>();

  for (const row of historial.results as unknown as FilaHistorial[]) {
    const fecha = formatFecha(row.fecha);
    if (!historialRegistros[row.id]) historialRegistros[row.id] = mapearRegistro(row);
    if (!problemasPorRegistro.has(row.id)) problemasPorRegistro.set(row.id, extractEquipmentProblems(row.observaciones));
    const incidentes = (problemasPorRegistro.get(row.id) || [])
      .filter(problema => !problema.equipment || problema.equipment === row.equipo_usado)
      .map(problema => problema.text);

    historialUsos.push({
      registroId: row.id,
      orden: ordenRegistro(row),
      equipment: row.equipo_usado,
      equipmentId: row.equipo_id,
      fecha,
      responsable: row.nombre,
      actividad: row.tipo_actividad,
      horario: `${row.hora_inicio} a ${row.hora_fin}`,
      incidentes,
    });
    for (const problema of incidentes) {
      historialIncidentes.push({ registroId: row.id, equipment: row.equipo_usado, equipmentId: row.equipo_id, fecha, responsable: row.nombre, problema });
    }
  }

  return {
    ok: true,
    pendientes: (pendientes.results as unknown as FilaBitacora[]).map(row => mapearPendiente(row, equiposPorRegistro.get(row.id))),
    historialRegistros,
    historialIncidentes,
    historialUsos,
  };
}

async function guardarRevision(body: Json, env: Env): Promise<Json> {
  const id = limpiar(body.id, 100);
  const data = (body.revision || {}) as Json;
  const row = await env.DB.prepare(
    "SELECT id, rev1_marca_temporal, rev2_marca_temporal, revision_cerrada FROM bitacora WHERE id = ?",
  ).bind(id).first<FilaBitacora>();
  if (!row) throw new ErrorDeUsuario("Registro de revisión inválido.");
  if (row.revision_cerrada) throw new ErrorDeUsuario("Este registro ya tiene su revisión cerrada.");

  const reviewNumber = Number(data.revisionNumber || siguienteRevision(row));
  if (reviewNumber !== 1 && reviewNumber !== 2) throw new ErrorDeUsuario("Este registro ya tiene primera y segunda revisión.");
  if (reviewNumber === 1 && row.rev1_marca_temporal) throw new ErrorDeUsuario("Este registro ya tiene primera revisión.");
  if (reviewNumber === 2 && !row.rev1_marca_temporal) throw new ErrorDeUsuario("Primero guarda la primera revisión.");
  if (reviewNumber === 2 && row.rev2_marca_temporal) throw new ErrorDeUsuario("Este registro ya tiene segunda revisión.");

  const prefix = reviewNumber === 1 ? "rev1" : "rev2";
  const condicion = reviewNumber === 1
    ? "rev1_marca_temporal IS NULL"
    : "rev1_marca_temporal IS NOT NULL AND rev2_marca_temporal IS NULL";

  // La condición en el WHERE evita que dos encargados guarden la misma revisión.
  const result = await env.DB.prepare(`
    UPDATE bitacora
    SET ${prefix}_encargado = ?, ${prefix}_fecha = ?, ${prefix}_observaciones = ?, ${prefix}_marca_temporal = ?
    WHERE id = ? AND ${condicion}
  `).bind(
    limpiar(data.encargadoRevision, 200),
    limpiar(data.fechaRevision, 20) || hoyHonduras(),
    limpiar(data.observacionesRevision, 20000),
    new Date().toISOString(),
    id,
  ).run();

  if (!result.meta.changes) {
    throw new ErrorDeUsuario("Otra persona guardó esta revisión al mismo tiempo. Recarga la lista.", 409);
  }
  return { ok: true, result: "ok" };
}

async function guardarObservacionGeneral(body: Json, env: Env): Promise<Json> {
  const data = (body.observacion || {}) as Json;
  const semana = limpiar(data.semana, 200);
  const encargado = limpiar(data.encargado, 200);
  const texto = limpiar(data.texto, 20000);
  if (!semana || !encargado || !texto) throw new ErrorDeUsuario("Completa semana, encargado y observación.");

  await env.DB.prepare(`
    INSERT INTO observaciones_generales (id, marca_temporal, semana, encargado, observacion)
    VALUES (?, ?, ?, ?, ?)
  `).bind(crypto.randomUUID(), new Date().toISOString(), semana, encargado, texto).run();
  return { ok: true, result: "ok" };
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function verificarContrasena(password: string, env: Env): Promise<void> {
  const expected = String(env.BITACORA_REVISION_PASSWORD_HASH || "").trim().toLowerCase();
  if (!expected) throw new ErrorDeUsuario("BITACORA_REVISION_PASSWORD_HASH no está configurado.", 500);
  const accepted = new Set([
    await sha256Hex(password),
    await sha256Hex(`${password}\n`),
    await sha256Hex(`${password}\r\n`),
  ]);
  if (!accepted.has(expected)) throw new ErrorDeUsuario("Contraseña de revisión inválida.", 401);
}

export async function accionRevision(body: Json, env: Env): Promise<Json> {
  const action = String(body.action || "");
  const acciones = new Map<string, (body: Json, env: Env) => Promise<Json>>([
    ["listarPendientesRevision", (_body, env) => listarPendientes(env)],
    ["guardarRevision", guardarRevision],
    ["guardarObservacionGeneral", guardarObservacionGeneral],
  ]);
  const handler = acciones.get(action);
  if (!handler) throw new ErrorDeUsuario("Acción de revisión inválida.");

  await verificarContrasena(String(body.password || "").trim(), env);
  return handler(body, env);
}
