// Formato de textos, fechas, semanas e interpretación de incidentes.
// La lógica de incidentes es la misma que usaba el Apps Script: si se cambia el
// texto de una respuesta en bitacora.html, actualizar también isProblemAnswer.

const DIA_MS = 86_400_000;
const ZONA_HORARIA = "America/Tegucigalpa";
export const PRIMERA_SEMANA_POR_DEFECTO = "2026-07-20";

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

export interface Semana {
  value: string;
  inicio: string;
  fin: string;
}

export function semanaDeFecha(fecha: string, primeraSemana: string): Semana | null {
  const date = parseIsoDate(fecha);
  const primera = parseIsoDate(primeraSemana) || parseIsoDate(PRIMERA_SEMANA_POR_DEFECTO);
  if (!date || !primera) return null;

  const inicioPrimera = inicioDeSemana(primera);
  const inicio = inicioDeSemana(date);
  const fin = new Date(inicio.getTime() + 6 * DIA_MS);
  const numero = Math.round((inicio.getTime() - inicioPrimera.getTime()) / (7 * DIA_MS)) + 1;
  if (numero < 1) return null;

  return {
    value: `Semana ${numero} (${formatUtcDate(inicio)} - ${formatUtcDate(fin)})`,
    inicio: toIsoDate(inicio),
    fin: toIsoDate(fin),
  };
}

/** "Semana 4 (10/08/2026 - 16/08/2026)" → rango ISO de esa semana. */
export function rangoDeSemana(etiqueta: string): { desde: string; hasta: string } | null {
  const match = /^Semana \d+ \((\d{2})\/(\d{2})\/(\d{4}) - (\d{2})\/(\d{2})\/(\d{4})\)$/.exec(String(etiqueta || ""));
  if (!match) return null;
  return {
    desde: `${match[3]}-${match[2]}-${match[1]}`,
    hasta: `${match[6]}-${match[5]}-${match[4]}`,
  };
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
