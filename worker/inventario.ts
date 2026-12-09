// Inventario de equipos servido desde la tabla `equipos` de D1.
// Cada elemento tiene la misma forma que tenía `equipmentData.equipment` en
// equipment-data.js, para que bitacora.html arme exactamente las mismas
// etiquetas (p. ej. "AMBP - ABPM50 (#1, inv. 36163)").

import { extraerInventario, normalizarInventario } from "./formato";
import type { Env } from "./tipos";

interface FilaEquipo {
  id: string;
  inventario: string | null;
  equipo: string;
  marca: string;
  modelo: string;
  serie: string;
  ubicacion: string;
  estado: string;
  accesorios: string;
  imagen_url: string;
  observaciones: string;
  unidad: number | null;
}

export interface EquipoInventario {
  /** id de la tabla equipos; el formulario lo devuelve al guardar (equipo_ids). */
  id: string;
  name: string;
  baseName: string;
  brand: string;
  model: string;
  serialNumber: string;
  inventory: string;
  repositoryName: string;
  location: string;
  accessories: string[];
  status: string;
  imageUrl: string;
  observations: string;
}

const PALABRAS_MENORES = new Set(["de", "del", "la", "las", "el", "los", "y", "con"]);
const SIGLAS = new Set(["AMBP", "APAP", "CPAP", "ECG", "EEG", "EMG", "NIBP", "TENS", "VPAP", "X"]);

/** Igual que titleCase de scripts/generate-equipment-guides.mjs. */
function titleCase(value: string): string {
  return value
    .split(/(\s+|\/|-)/)
    .map((part, index) => {
      if (/^\s+$|^\/$|^-$/.test(part)) return part;
      const lower = part.toLocaleLowerCase("es");
      if (index > 0 && PALABRAS_MENORES.has(lower)) return lower;
      const upper = part.toLocaleUpperCase("es");
      if (SIGLAS.has(upper)) return upper;
      return lower.replace(/^[a-záéíóúñü]/, char => char.toLocaleUpperCase("es"));
    })
    .join("");
}

function limpio(value: unknown): string {
  const texto = String(value ?? "").replace(/\s+/g, " ").trim();
  return /^n\/?a$/i.test(texto) ? "" : texto;
}

function separarAccesorios(value: string): string[] {
  const texto = limpio(value);
  if (!texto || /^(ninguno|ninguna|no tiene)$/i.test(texto)) return [];
  return texto.split(",").map(limpio).filter(Boolean);
}

function aEquipo(fila: FilaEquipo): EquipoInventario {
  const baseName = titleCase(limpio(fila.equipo));
  const model = limpio(fila.modelo);
  return {
    id: fila.id,
    name: fila.unidad ? `${baseName} ${fila.unidad}` : baseName,
    baseName,
    brand: limpio(fila.marca),
    model,
    serialNumber: limpio(fila.serie),
    inventory: normalizarInventario(fila.inventario) || "",
    repositoryName: model ? `${baseName} - ${model}` : baseName,
    location: limpio(fila.ubicacion),
    accessories: separarAccesorios(fila.accesorios),
    status: limpio(fila.estado),
    imageUrl: limpio(fila.imagen_url),
    observations: limpio(fila.observaciones),
  };
}

/** GET /api/inventario: lista pública (sin datos de quién registró cada equipo). */
export async function listarInventario(env: Env): Promise<{ ok: true; equipos: EquipoInventario[] }> {
  const { results } = await env.DB.prepare(`
    SELECT id, inventario, equipo, marca, modelo, serie, ubicacion, estado, accesorios,
      imagen_url, observaciones, unidad
    FROM equipos
  `).all<FilaEquipo>();

  const equipos = results
    .map(fila => ({ equipo: aEquipo(fila), unidad: fila.unidad ?? Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => a.equipo.repositoryName.localeCompare(b.equipo.repositoryName, "es") || a.unidad - b.unidad)
    .map(({ equipo }) => equipo);

  return { ok: true, equipos };
}

export interface EnlaceEquipo {
  equipo_id: string | null;
  inventario: string | null;
}

/**
 * Enlaza cada equipo de un registro nuevo con su fila de `equipos`: primero por
 * el id que envía el formulario (`equipo_ids`, en el mismo orden que las
 * etiquetas) y, si falta, por el código "inv. XXXX" de la etiqueta. El código
 * guardado sale de la tabla equipos cuando hay enlace.
 */
export async function enlazarEquipos(env: Env, etiquetas: string[], ids: unknown): Promise<EnlaceEquipo[]> {
  const { results } = await env.DB.prepare("SELECT id, inventario FROM equipos").all<{ id: string; inventario: string | null }>();
  const porId = new Map(results.map(fila => [fila.id, fila]));
  const porInventario = new Map(results.filter(fila => fila.inventario).map(fila => [normalizarInventario(fila.inventario), fila]));
  const listaIds = Array.isArray(ids) ? ids : [];

  return etiquetas.map((etiqueta, posicion) => {
    const codigo = extraerInventario(etiqueta);
    const id = listaIds[posicion];
    const fila = (typeof id === "string" ? porId.get(id) : undefined) || (codigo ? porInventario.get(codigo) : undefined);
    return {
      equipo_id: fila?.id ?? null,
      inventario: normalizarInventario(fila?.inventario) ?? codigo,
    };
  });
}
