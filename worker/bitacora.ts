// Lógica de la bitácora sobre Cloudflare D1.
// Las respuestas mantienen el mismo formato que devolvía el Apps Script para
// que bitacora.html no tenga que cambiar.

import {
  escapeHtml,
  extractAdditionalObservations,
  extractEquipmentProblems,
  fechaHaceDias,
  formatFecha,
  formatMarcaTemporal,
  hoyHonduras,
  limpiar,
  normalizeMultilineValue,
  PRIMERA_SEMANA_POR_DEFECTO,
  rangoDeSemana,
  semanaDeFecha,
  separarEquipos,
} from "./formato";
import { enlazarEquipos } from "./inventario";
import type { Env, ExecutionContext, FilaBitacora } from "./tipos";

const ALL_TRIMESTER_REPORT_VALUE = "__TODO_EL_TRIMESTRE__";
const ALL_TRIMESTER_REPORT_LABEL = "Todo el trimestre";
const ALL_YEAR_REPORT_VALUE = "__TODO_EL_ANO__";
const ALL_YEARS_VALUE = "__TODOS_LOS_ANOS__";
const QUARTER_PATTERN = /^__TRIMESTRE__:(\d{4}):([1-4])$/;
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

function primeraSemana(env: Env): string {
  return env.BITACORA_PRIMERA_SEMANA_FECHA || PRIMERA_SEMANA_POR_DEFECTO;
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

const COLUMNAS_REPORTE = "marca_temporal, nombre, fecha, correo, hora_inicio, hora_fin, equipo, accesorios, insumos, observaciones";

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
}

async function fechasRevisadas(env: Env): Promise<string[]> {
  const { results } = await env.DB.prepare(
    "SELECT DISTINCT fecha FROM bitacora WHERE rev1_marca_temporal IS NOT NULL",
  ).all<{ fecha: string }>();
  return results.map(row => row.fecha).filter(Boolean);
}

async function listarSemanas(env: Env): Promise<string[]> {
  const semanas = new Map<string, string>();
  for (const fecha of await fechasRevisadas(env)) {
    const semana = semanaDeFecha(fecha, primeraSemana(env));
    if (semana) semanas.set(semana.value, semana.inicio);
  }
  return [...semanas].sort((a, b) => a[1].localeCompare(b[1])).map(([value]) => value);
}

async function listarAnios(env: Env): Promise<string[]> {
  const { results } = await env.DB.prepare(`
    SELECT DISTINCT substr(fecha, 1, 4) AS anio FROM bitacora
    WHERE rev1_marca_temporal IS NOT NULL ORDER BY anio DESC
  `).all<{ anio: string }>();
  return results.map(row => row.anio).filter(anio => /^\d{4}$/.test(anio));
}

async function listarTrimestres(env: Env): Promise<Json[]> {
  const trimestres = new Map<string, Json>();
  for (const fecha of await fechasRevisadas(env)) {
    const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(fecha);
    if (!match) continue;
    const quarter = Math.floor((Number(match[2]) - 1) / 3) + 1;
    const value = `__TRIMESTRE__:${match[1]}:${quarter}`;
    trimestres.set(value, { value, label: `Trimestre ${quarter} (${match[1]})`, year: match[1], quarter });
  }
  return [...trimestres.values()].sort((a, b) => String(a.value).localeCompare(String(b.value)));
}

/** Registros con primera revisión dentro del período elegido (semana, trimestre o año). */
async function consultarPeriodo(env: Env, semana: string, anio: string): Promise<FilaBitacora[]> {
  const where = ["rev1_marca_temporal IS NOT NULL"];
  const params: string[] = [];

  if (anio && anio !== ALL_YEARS_VALUE) {
    if (!/^\d{4}$/.test(anio)) return [];
    where.push("fecha BETWEEN ? AND ?");
    params.push(`${anio}-01-01`, `${anio}-12-31`);
  }

  const quarter = QUARTER_PATTERN.exec(semana);
  if (semana === ALL_TRIMESTER_REPORT_VALUE || semana === ALL_YEAR_REPORT_VALUE) {
    // Sin filtro adicional.
  } else if (quarter) {
    const primerMes = (Number(quarter[2]) - 1) * 3 + 1;
    where.push("fecha BETWEEN ? AND ?");
    params.push(`${quarter[1]}-${String(primerMes).padStart(2, "0")}-01`, `${quarter[1]}-${String(primerMes + 2).padStart(2, "0")}-31`);
  } else {
    const rango = rangoDeSemana(semana);
    if (!rango) return [];
    where.push("fecha BETWEEN ? AND ?");
    params.push(rango.desde, rango.hasta);
  }

  const { results } = await env.DB.prepare(`
    SELECT ${COLUMNAS_REPORTE} FROM bitacora
    WHERE ${where.join(" AND ")}
    ORDER BY fecha, hora_inicio, marca_temporal
  `).bind(...params).all<FilaBitacora>();
  return results;
}

async function obtenerFilas(env: Env, semana: string, anio: string): Promise<FilaReporte[]> {
  return (await consultarPeriodo(env, semana, anio)).map(row => ({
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
  }));
}

interface FilaIncidente {
  fecha: string;
  horaInicio: string;
  horaFin: string;
  equipo: string;
  problema: string;
  nombre: string;
  correo: string;
}

/**
 * Una fila por problema reportado (no por uso): respuestas de "Detalles del uso"
 * que indican falla, daño, faltante, etc., y el hallazgo o incidente descrito.
 */
async function obtenerIncidentes(env: Env, semana: string, anio: string): Promise<FilaIncidente[]> {
  const filas: FilaIncidente[] = [];
  for (const row of await consultarPeriodo(env, semana, anio)) {
    const equipos = separarEquipos(row.equipo);
    for (const problema of extractEquipmentProblems(row.observaciones)) {
      // El hallazgo general no pertenece a un equipo; si la reserva tuvo uno solo, es de ese.
      const equipo = problema.equipment || (equipos.length === 1 ? equipos[0] : "General");
      filas.push({
        fecha: formatFecha(row.fecha),
        horaInicio: row.hora_inicio,
        horaFin: row.hora_fin,
        equipo,
        problema: problema.text,
        nombre: row.nombre,
        correo: row.correo,
      });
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
        <th>Responsable</th>
        <th>Correo institucional</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

function etiquetaReporte(semana: string, anio: string): string {
  const quarter = QUARTER_PATTERN.exec(semana);
  const anioTexto = anio && anio !== ALL_YEARS_VALUE ? ` ${anio}` : "";
  if (quarter) return `Trimestre ${quarter[2]} (${quarter[1]})`;
  if (semana === ALL_YEAR_REPORT_VALUE) return `Todo el año${anioTexto}`;
  if (semana === ALL_TRIMESTER_REPORT_VALUE) return `${ALL_TRIMESTER_REPORT_LABEL}${anioTexto}`;
  return semana;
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
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

const ACCIONES_REPORTE = new Set(["listarSemanas", "listarAnios", "listarTrimestres", "obtenerFilas", "generarPdf"]);

/** Los reportes muestran nombres y correos: exigen la contraseña de Revisión. */
export async function accionReporte(body: Json, env: Env): Promise<Json> {
  const action = String(body.action || "");
  const semana = String(body.semana || "");
  const anio = String(body.anio || "");
  const incidentes = body.tipo === "incidentes";
  if (!ACCIONES_REPORTE.has(action)) throw new ErrorDeUsuario("Acción de reporte inválida.");
  await verificarContrasena(String(body.password || "").trim(), env);

  if (incidentes && action === "obtenerFilas") {
    return { ok: true, filas: await obtenerIncidentes(env, semana, anio) };
  }
  if (incidentes && action === "generarPdf") {
    if (!semana) throw new ErrorDeUsuario("Selecciona un periodo.");
    const filas = await obtenerIncidentes(env, semana, anio);
    if (!filas.length) throw new ErrorDeUsuario("No hay incidentes reportados en ese periodo.");
    return { ok: true, result: "ok", totalFilas: filas.length, html: construirIncidentesHtml(etiquetaReporte(semana, anio), filas) };
  }

  switch (action) {
    case "listarSemanas":
      return { ok: true, semanas: await listarSemanas(env) };
    case "listarAnios":
      return { ok: true, anios: await listarAnios(env) };
    case "listarTrimestres":
      return { ok: true, trimestres: await listarTrimestres(env) };
    case "obtenerFilas":
      return { ok: true, filas: await obtenerFilas(env, semana, anio) };
    case "generarPdf": {
      if (!semana) throw new ErrorDeUsuario("Selecciona un periodo.");
      const filas = await obtenerFilas(env, semana, anio);
      if (!filas.length) throw new ErrorDeUsuario("No hay filas con primera revisión para ese periodo.");
      return { ok: true, result: "ok", totalFilas: filas.length, html: construirReporteHtml(etiquetaReporte(semana, anio), filas) };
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
