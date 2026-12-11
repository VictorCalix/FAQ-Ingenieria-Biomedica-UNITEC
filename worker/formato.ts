// Formato de textos, fechas, semanas e interpretación de incidentes.
// La lógica de incidentes es la misma que usaba el Apps Script: si se cambia el
// texto de una respuesta en bitacora.html, actualizar también isProblemAnswer.

const DIA_MS = 86_400_000;
const ZONA_HORARIA = "America/Tegucigalpa";

export function limpiar(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatUtcDate(date: Date): string {
  return `${pad2(date.getUTCDate())}/${pad2(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** YYYY-MM-DD → dd/MM/yyyy. Si no tiene ese formato, lo devuelve igual. */
export function formatFecha(value: string | null | undefined): string {
  const date = parseIsoDate(String(value || ""));
  return date ? formatUtcDate(date) : String(value || "");
}

/** Marca temporal ISO → dd/MM/yyyy HH:mm en hora de Honduras. */
export function formatMarcaTemporal(value: string | null | undefined): string {
  const date = new Date(String(value || ""));
  if (!value || Number.isNaN(date.getTime())) return String(value || "");
  const parts = Object.fromEntries(new Intl.DateTimeFormat("es-HN", {
    timeZone: ZONA_HORARIA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

/** Fecha de hoy en Honduras, dd/MM/yyyy. */
export function hoyHonduras(): string {
  return formatMarcaTemporal(new Date().toISOString()).slice(0, 10);
}

/** Fecha ISO (YYYY-MM-DD) de hace `dias` días. */
export function fechaHaceDias(dias: number): string {
  return toIsoDate(new Date(Date.now() - dias * DIA_MS));
}

export function normalizeMultilineValue(value: unknown): string {
  return String(value ?? "")
    .replace(/^'/, "")
    .split(/[|;]/)
    .map(part => part.trim())
    .filter(Boolean)
    .join("\n");
}

/** Separa el campo Equipo ("A | B") en una lista de equipos. */
export function separarEquipos(value: unknown): string[] {
  return normalizeMultilineValue(value)
    .split(/\n|\|/)
    .map(item => item.trim())
    .filter(item => item && item.toUpperCase() !== "N/A");
}

/** Código FUNDAEMPRESA sin espacios ni ceros a la izquierda ("0000018054" -> "18054"). */
export function normalizarInventario(codigo: unknown): string | null {
  const texto = String(codigo ?? "").trim().replace(/^0+(?=\d)/, "");
  return texto && !/^n\/?a$/i.test(texto) ? texto : null;
}

/** Extrae el código FUNDAEMPRESA de "Equipo (#2, inv. 36163)". */
export function extraerInventario(equipo: string): string | null {
  const match = /\binv\.\s*([^,)]+)/i.exec(equipo);
  return match ? normalizarInventario(match[1]) : null;
}

// ---------------------------------------------------------------- Semanas

function inicioDeSemana(date: Date): Date {
  const day = date.getUTCDay();
  const offset = day === 0 ? -6 : 1 - day;
  return new Date(date.getTime() + offset * DIA_MS);
}

/** Lunes (YYYY-MM-DD) de la semana de una fecha ISO. */
export function lunesDe(fecha: string): string | null {
  const date = parseIsoDate(fecha);
  return date ? toIsoDate(inicioDeSemana(date)) : null;
}

/** Suma días a una fecha ISO (YYYY-MM-DD). */
export function sumarDias(fecha: string, dias: number): string {
  const date = parseIsoDate(fecha);
  return date ? toIsoDate(new Date(date.getTime() + dias * DIA_MS)) : fecha;
}

/** Días entre dos fechas ISO (hasta - desde). */
export function diasEntre(desde: string, hasta: string): number {
  const a = parseIsoDate(desde);
  const b = parseIsoDate(hasta);
  return a && b ? Math.round((b.getTime() - a.getTime()) / DIA_MS) : NaN;
}

/** Fecha de hoy en Honduras, YYYY-MM-DD. */
export function hoyHondurasIso(): string {
  const [dia, mes, anio] = hoyHonduras().split("/");
  return `${anio}-${mes}-${dia}`;
}

// ------------------------------------------------------------- Trimestres

/** Semanas de clase de cada trimestre académico. */
export const SEMANAS_POR_TRIMESTRE = 10;

/**
 * Inicio de cada trimestre: "2026-Q3=2026-07-20, 2026-Q4=2026-10-12".
 * Cada trimestre dura SEMANAS_POR_TRIMESTRE semanas desde el lunes de esa fecha;
 * lo que quede entre un trimestre y otro son vacaciones.
 */
export const TRIMESTRES_POR_DEFECTO = "2026-Q3=2026-07-20, 2026-Q4=2026-10-12";

export interface Trimestre {
  anio: string;
  numero: number;
  /** Lunes de la Semana 1. */
  inicio: string;
  /** Domingo de la última semana. */
  fin: string;
}

export function leerTrimestres(texto: string | undefined): Trimestre[] {
  const trimestres: Trimestre[] = [];
  for (const parte of String(texto || TRIMESTRES_POR_DEFECTO).split(/[,;\n]/)) {
    const match = /^\s*(\d{4})-Q([1-4])\s*=\s*(\d{4}-\d{2}-\d{2})\s*$/i.exec(parte);
    const inicio = match ? lunesDe(match[3]) : null;
    if (!match || !inicio) continue;
    trimestres.push({
      anio: match[1],
      numero: Number(match[2]),
      inicio,
      fin: sumarDias(inicio, SEMANAS_POR_TRIMESTRE * 7 - 1),
    });
  }
  return trimestres.sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/** Trimestre y número de semana (1-10) de una fecha, o null si cae en vacaciones. */
export function ubicarEnTrimestre(fecha: string, trimestres: Trimestre[]): { trimestre: Trimestre; semana: number } | null {
  const trimestre = trimestres.find(item => fecha >= item.inicio && fecha <= item.fin);
  if (!trimestre) return null;
  return { trimestre, semana: Math.floor(diasEntre(trimestre.inicio, fecha) / 7) + 1 };
}

/** "dd/MM" de una fecha ISO. */
export function fechaCorta(fecha: string): string {
  return formatFecha(fecha).slice(0, 5);
}

// --------------------------------------------------------------- Incidentes

/** Respuestas que equivalen a "no hubo nada" ("n/a", "ninguno", "sin observaciones"). */
const SIN_VALOR = /^(n\/?a|ningun[oa]s?|sin observaciones|no aplica|-+)\.?$/i;

export interface Problema {
  equipment: string;
  text: string;
}

export function extractEquipmentProblems(value: unknown): Problema[] {
  const text = normalizeMultilineValue(value);
  if (!text) return [];
  const lines = text.split(/\r?\n/).map(line => line.trimEnd()).filter(Boolean);
  const problems: Problema[] = [];
  let equipment = "";
  let incident = "";

  lines.forEach(line => {
    if (line.startsWith("Hallazgo o incidente:")) {
      incident = line.slice("Hallazgo o incidente:".length).trim();
      return;
    }
    const answer = /^\s{2}(.+?):\s*(.*)$/.exec(line);
    if (answer) {
      if (isProblemAnswer(answer[1], answer[2])) {
        problems.push({ equipment, text: `${answer[1]}: ${answer[2]}` });
      }
      return;
    }
    equipment = line.replace(/:\s*$/, "").trim();
  });

  if (incident && !SIN_VALOR.test(incident)) problems.push({ equipment: "", text: `Hallazgo o incidente: ${incident}` });
  return problems;
}

function isProblemAnswer(label: string, value: string): boolean {
  const question = String(label || "").toLocaleLowerCase("es");
  const answer = String(value || "").toLocaleLowerCase("es");
  if (!answer) return false;
  if (answer.includes("descargada") || answer.includes("ocurrió durante") || answer.includes("ya estaba antes")) return true;
  if (answer.startsWith("no funcion")) return true;
  if (question.includes("falla") || question.includes("alarma") || question.includes("incidente") || question.includes("daño")) {
    return answer.startsWith("sí") || answer.startsWith("si");
  }
  if (question.includes("funcionó") || question.includes("completos") || question.includes("devolvió") || question.includes("limpio") || question.includes("orden")) {
    return answer === "no" || answer.startsWith("no funcion");
  }
  return false;
}

// ------------------------------------------------------ Notas de revisión

/** Notas de revisión que equivalen a "no hay novedad". */
const SIN_NOVEDAD = /^(n\/?a|ningun[oa]s?|sin observaci[oó]n(es)?|sin novedad(es)?|sin comentarios|no aplica|en orden|todo en orden|todo bien|ok|-+)\.?$/i;
const CAMPO_CLASIFICACION = /^clasificaci[oó]n:\s*(.*)$/i;
const CAMPO_OBSERVACIONES = /^observaciones?:\s*(.*)$/i;

export interface NotaRevision {
  /** Equipo, "General / Laboratorio", "Insumos" u "Observación general". */
  titulo: string;
  clasificacion: string;
  texto: string;
}

/**
 * Separa las observaciones de una revisión en bloques "Título:" + su nota.
 * Acepta los formatos guardados hasta ahora:
 *   "Equipo:\nClasificación: Falla de usuario\nObservaciones: texto"
 *   "General:\nObservaciones: texto"
 *   "Observación general:\ntexto\n\nEquipo:\ntexto" (formulario actual)
 */
export function leerNotasRevision(value: unknown): NotaRevision[] {
  const bloques: { titulo: string; lineas: string[] }[] = [];
  let actual: { titulo: string; lineas: string[] } | null = null;

  for (const raw of String(value ?? "").replace(/^'/, "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const header = /^(.+?):$/.exec(line);
    if (header && !/^(clasificaci[oó]n|observaciones?)$/i.test(header[1])) {
      actual = { titulo: header[1].trim(), lineas: [] };
      bloques.push(actual);
      continue;
    }
    if (!actual) {
      actual = { titulo: "General", lineas: [] };
      bloques.push(actual);
    }
    actual.lineas.push(line);
  }

  return bloques.map(({ titulo, lineas }) => {
    let clasificacion = "";
    const texto: string[] = [];
    for (const line of lineas) {
      const clas = CAMPO_CLASIFICACION.exec(line);
      const obs = CAMPO_OBSERVACIONES.exec(line);
      if (clas) clasificacion = clas[1].trim();
      else if (obs) texto.push(obs[1].trim());
      else texto.push(line);
    }
    return { titulo, clasificacion, texto: texto.filter(Boolean).join("\n") };
  });
}

export function esObservacionGeneral(nota: NotaRevision): boolean {
  return /^observaci[oó]n general$/i.test(nota.titulo);
}

/** La nota dice algo más que "Sin novedad" / "Sin observaciones". */
export function tieneNovedad(nota: NotaRevision): boolean {
  const clasificacion = nota.clasificacion && !/^sin novedad/i.test(nota.clasificacion);
  const texto = nota.texto && !SIN_NOVEDAD.test(nota.texto.trim());
  return Boolean(clasificacion || texto);
}

/** "Falla de usuario: el cable no estaba", sin las partes vacías. */
export function textoNota(nota: NotaRevision): string {
  const clasificacion = nota.clasificacion && !/^sin novedad/i.test(nota.clasificacion) ? nota.clasificacion : "";
  const texto = nota.texto && !SIN_NOVEDAD.test(nota.texto.trim()) ? nota.texto : "";
  return [clasificacion, texto].filter(Boolean).join(": ");
}

export function extractAdditionalObservations(value: unknown): string {
  return normalizeMultilineValue(value)
    // "Detalles del uso:" (actual) o "Detalles rápidos del uso:" (versión anterior).
    .replace(/\n*Detalles (?:r[aá]pidos )?del uso:[\s\S]*$/i, "")
    .trim();
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;",
  }[char] as string));
}
