/* global process, console */
// Corrige faltas de ortografía en los textos de la bitácora y en el listado de
// accesorios del inventario (de ahí salen los accesorios de los registros
// nuevos). Lee la base D1 remota y escribe dos archivos SQL en
// NO_SUBIR_A_GITHUB/: las correcciones y un respaldo con los valores
// originales. No cambia nombres de personas ni marcas o modelos.
//
// Uso:
//   node scripts/corregir-ortografia-d1.mjs
//   npx wrangler d1 execute bitacora-biomedica --remote --file NO_SUBIR_A_GITHUB/ortografia-<marca>.sql
//
// Para deshacer: ejecutar el archivo ortografia-<marca>-respaldo.sql. Si no
// hay nada que corregir no escribe archivos.

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sql } from "./importacion-comun.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");

// [incorrecto, correcto]. Se reemplaza la palabra o frase completa (no dentro
// de otra palabra), respetando mayúsculas: "Bateria" → "Batería".
const REGLAS = [
  ["alimenación", "alimentación"], ["alimentacion", "alimentación"],
  ["bateria", "batería"], ["baterias", "baterías"],
  ["oxigeno", "oxígeno"], ["Oximetro", "Oxímetro"],
  ["medico", "médico"], ["Maquina", "Máquina"], ["Modulo", "Módulo"],
  ["Maletin", "Maletín"], ["Lampara", "Lámpara"], ["Multimetro", "Multímetro"],
  ["Pulmon", "Pulmón"], ["succion", "succión"], ["Solucion", "Solución"],
  ["impresion", "impresión"], ["jabon", "jabón"], ["volumetrica", "volumétrica"],
  ["Capacitacion", "Capacitación"], ["calibracion", "calibración"],
  ["colocacion", "colocación"], ["granulacion", "granulación"],
  ["observacion", "observación"], ["prestamo", "préstamo"],
  ["pediatrica", "pediátrica"], ["pediatrico", "pediátrico"],
  ["metalico", "metálico"], ["lapices", "lápices"], ["Tripodes", "Trípodes"],
  ["tenia", "tenía"], ["armadio", "armario"], ["laborario", "laboratorio"],
  ["Rebastecer", "Reabastecer"], ["ensrosca", "enrosca"], ["progando", "probando"],
  ["deasague", "desagüe"], ["terminico", "térmico"],
  ["Guia rapida", "Guía rápida"],
  ["El lavamos", "El lavamanos"],
  ["transmisionde", "transmisión de"],
  ["parcial mente", "parcialmente"],
  ["Sé abrió", "Se abrió"],
  ["Si, previso a su uso", "Sí, previo a su uso"],
  ["accesorio esta fisurado", "accesorio está fisurado"],
  ["Bio instrumentación", "Bioinstrumentación"],
  ["Proyecto de class", "Proyecto de clase"],
  ["Cable HD mi televisor", "Cable HDMI televisor"],
  ["Ultracortex mark IV", "Ultracortex MARK IV"],
  ["Tubo Extension", "Tubo Extensión"], ["Cable microusb", "Cable micro USB"],
  ["Esu", "ESU"], ["Tv", "TV"],
];

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** "bateria" también corrige "Bateria" y "BATERIA". */
function variantes(mal, bien) {
  const capital = s => s.charAt(0).toLocaleUpperCase("es") + s.slice(1);
  const lista = [[mal, bien]];
  if (mal === mal.toLocaleLowerCase("es")) {
    lista.push([capital(mal), capital(bien)], [mal.toLocaleUpperCase("es"), bien.toLocaleUpperCase("es")]);
  }
  return lista;
}

const REEMPLAZOS = REGLAS.flatMap(([mal, bien]) => variantes(mal, bien))
  .map(([mal, bien]) => [new RegExp(`(?<![\\p{L}\\p{N}])${escaparRegex(mal)}(?![\\p{L}\\p{N}])`, "gu"), bien]);

export function corregirOrtografia(texto) {
  if (typeof texto !== "string" || !texto) return texto;
  return REEMPLAZOS.reduce((t, [re, bien]) => t.replace(re, bien), texto);
}

function consultar(consulta) {
  const salida = execFileSync(process.execPath, [join(REPO, "node_modules/wrangler/bin/wrangler.js"),
    "d1", "execute", "bitacora-biomedica", "--remote", "--json", "--command", consulta], {
    cwd: REPO, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(salida.replace(/^﻿/, ""))[0].results;
}

const TABLAS = [
  { tabla: "bitacora", clave: ["id"], columnas: ["tipo_actividad", "equipo", "accesorios", "insumos", "observaciones"] },
  { tabla: "bitacora_equipos", clave: ["bitacora_id", "posicion"], columnas: ["equipo"] },
  { tabla: "equipos", clave: ["id"], columnas: ["accesorios", "observaciones"] },
];

function main() {
  const cambios = [];
  const respaldo = [];
  const resumen = [];
  for (const { tabla, clave, columnas } of TABLAS) {
    let filas = 0;
    for (const fila of consultar(`SELECT ${[...clave, ...columnas].join(", ")} FROM ${tabla}`)) {
      const nuevos = columnas.filter(c => corregirOrtografia(fila[c]) !== fila[c]);
      if (!nuevos.length) continue;
      filas++;
      const donde = clave.map(c => `${c} = ${sql(fila[c])}`).join(" AND ");
      cambios.push(`UPDATE ${tabla} SET ${nuevos.map(c => `${c} = ${sql(corregirOrtografia(fila[c]))}`).join(", ")} WHERE ${donde};`);
      respaldo.push(`UPDATE ${tabla} SET ${nuevos.map(c => `${c} = ${sql(fila[c])}`).join(", ")} WHERE ${donde};`);
    }
    resumen.push(`${tabla}: ${filas} filas`);
  }

  console.log(resumen.join("\n"));
  if (!cambios.length) {
    console.log("No hay nada que corregir; no se escribe ningún archivo.");
    return;
  }

  // Un archivo por ejecución: nunca se pisa un respaldo anterior.
  const marca = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const salida = join(REPO, "NO_SUBIR_A_GITHUB", `ortografia-${marca}.sql`);
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, `${cambios.join("\n")}\n`, "utf8");
  writeFileSync(salida.replace(/\.sql$/, "-respaldo.sql"), `${respaldo.join("\n")}\n`, "utf8");
  console.log(`${cambios.length} sentencias en ${salida}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
