// Funciones compartidas por los scripts que importan CSV a Cloudflare D1.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// -------------------------------------------------------------------- CSV

export function parseCsv(texto) {
  const filas = [];
  let fila = [];
  let campo = "";
  let enComillas = false;
  const t = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (enComillas) {
      if (c === "\"") {
        if (t[i + 1] === "\"") { campo += "\""; i++; } else enComillas = false;
      } else campo += c;
    } else if (c === "\"") enComillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(campo); filas.push(fila); fila = []; campo = "";
    } else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter(f => f.some(v => v.trim() !== ""));
}

export function normalizarEncabezado(texto) {
  return String(texto || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Lee un CSV y devuelve objetos con claves normalizadas (sin tildes, minúsculas). */
export function leerCsvComoObjetos(ruta) {
  const [encabezados, ...filas] = parseCsv(readFileSync(ruta, "utf8"));
  if (!encabezados) return [];
  const claves = encabezados.map(normalizarEncabezado);
  return filas.map((fila, indice) => {
    const objeto = { __fila: indice + 2 };
    claves.forEach((clave, i) => { if (clave && !(clave in objeto)) objeto[clave] = (fila[i] ?? "").trim(); });
    return objeto;
  });
}

/** Primer valor no vacío entre los encabezados indicados. */
export function campo(fila, ...nombres) {
  for (const nombre of nombres) {
    const valor = fila[normalizarEncabezado(nombre)];
    if (valor !== undefined && valor !== "") return String(valor).replace(/^'/, "").trim();
  }
  return "";
}

/** Igual que campo(), pero trata "N/A" como vacío. */
export function campoUtil(fila, ...nombres) {
  const valor = campo(fila, ...nombres);
  return /^n\/?a$/i.test(valor) ? "" : valor;
}

// ---------------------------------------------------------------- Fechas

function pad2(n) { return String(n).padStart(2, "0"); }

function crearFecha(anio, mes, dia) {
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  if (d.getUTCFullYear() !== anio || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return `${anio}-${pad2(mes)}-${pad2(dia)}`;
}

/** Devuelve YYYY-MM-DD o null. Acepta YYYY-MM-DD y d/m/yyyy (o m/d/yyyy con formato "mdy"). */
export function parseFecha(texto, formato = "dmy") {
  const s = String(texto || "").trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return crearFecha(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
  if (m) return formato === "mdy" ? crearFecha(+m[3], +m[1], +m[2]) : crearFecha(+m[3], +m[2], +m[1]);
  return null;
}

/**
 * Devuelve una marca temporal ISO (UTC) o null. Las fechas sin zona se leen en
 * `zona`; si solo hay fecha, se usa el mediodía para no cambiar de día.
 */
export function parseMarcaTemporal(texto, formato = "dmy", zona = "-06:00") {
  const s = String(texto || "").trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const fecha = parseFecha(s, formato);
  if (!fecha) return null;
  const resto = s.includes(" ") ? s.slice(s.indexOf(" ") + 1) : "";
  const hora = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap])?/i.exec(resto);
  let h = 12, min = 0, seg = 0;
  if (hora) {
    h = +hora[1]; min = +hora[2]; seg = +(hora[3] || 0);
    if (hora[4]?.toLowerCase() === "p" && h < 12) h += 12;
    if (hora[4]?.toLowerCase() === "a" && h === 12) h = 0;
  }
  const d = new Date(`${fecha}T${pad2(h)}:${pad2(min)}:${pad2(seg)}${zona}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** "9:05:00", "09:05", "9:05 p. m." → "HH:mm". Si no se reconoce, se deja igual. */
export function parseHora(texto) {
  const s = String(texto || "").trim();
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(?:([ap])\.?\s*m\.?)?$/i.exec(s);
  if (!m) return s;
  let h = +m[1];
  if (m[3]?.toLowerCase() === "p" && h < 12) h += 12;
  if (m[3]?.toLowerCase() === "a" && h === 12) h = 0;
  return `${pad2(h)}:${m[2]}`;
}

// ---------------------------------------------------------------- Equipos

export function separarEquipos(valor) {
  return String(valor || "")
    .split(/[|;\n]/)
    .map(v => v.trim())
    .filter(v => v && v.toUpperCase() !== "N/A");
}

/** Código FUNDAEMPRESA sin espacios ni ceros a la izquierda (igual que worker/formato.ts). */
export function normalizarInventario(codigo) {
  const texto = String(codigo ?? "").trim().replace(/^0+(?=\d)/, "");
  return texto && !/^n\/?a$/i.test(texto) ? texto : null;
}

export function extraerInventario(equipo) {
  const m = /\binv\.\s*([^,)]+)/i.exec(equipo);
  return m ? normalizarInventario(m[1]) : null;
}

// -------------------------------------------------------------------- SQL

export function sql(valor) {
  if (valor === null || valor === undefined) return "NULL";
  if (typeof valor === "number") return String(valor);
  return `'${String(valor).replace(/'/g, "''")}'`;
}

export function insertar(tabla, objeto, modo = "INSERT OR IGNORE") {
  const columnas = Object.keys(objeto);
  return `${modo} INTO ${tabla} (${columnas.join(", ")}) VALUES (${columnas.map(c => sql(objeto[c])).join(", ")});`;
}

/** Id estable derivado del contenido: reimportar no duplica filas. */
export function idDeterministico(...partes) {
  const h = createHash("sha256").update(partes.join("␟")).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}
