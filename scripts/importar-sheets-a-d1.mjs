/* global process, console */
// Convierte las hojas exportadas de Google Sheets (CSV) en un archivo SQL para D1.
//
// Uso:
//   node scripts/importar-sheets-a-d1.mjs \
//     --bitacora "2026Q4=ruta/2026Q4.csv" --bitacora "2026Q3=ruta/2026Q3.csv" \
//     --sugerencias ruta/sugerencias.csv \
//     --observaciones ruta/observaciones.csv \
//     --salida tmp/importacion.sql
//
// Opciones:
//   --formato-fecha dmy|mdy   Cómo leer fechas tipo 5/8/2026 (por defecto dmy).
//   --zona -06:00             Zona horaria de las marcas temporales sin zona.
//   --antes-de 2026-12-08T00:00:00Z  Importa solo registros anteriores a ese momento.
//
// Luego:
//   npx wrangler d1 execute bitacora-biomedica --remote --file tmp/importacion.sql
//
// Cada fila recibe un id derivado de su contenido e INSERT OR IGNORE, así que
// volver a importar el mismo CSV no duplica registros.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  campo, extraerInventario, idDeterministico, insertar, leerCsvComoObjetos,
  parseFecha, parseHora, parseMarcaTemporal, separarEquipos,
} from "./importacion-comun.mjs";

// ------------------------------------------------------------- Argumentos

function leerArgumentos(argv) {
  const opciones = { bitacora: [], sugerencias: [], observaciones: [], formatoFecha: "dmy", zona: "-06:00", antesDe: "", salida: "" };
  for (let i = 0; i < argv.length; i++) {
    const clave = argv[i];
    const valor = argv[i + 1];
    if (valor === undefined) throw new Error(`Falta el valor de ${clave}`);
    i++;
    if (clave === "--bitacora") {
      const [hoja, ...ruta] = valor.includes("=") ? valor.split("=") : ["", valor];
      opciones.bitacora.push({ hoja, ruta: ruta.join("=") });
    } else if (clave === "--sugerencias") opciones.sugerencias.push(valor);
    else if (clave === "--observaciones") opciones.observaciones.push(valor);
    else if (clave === "--formato-fecha") opciones.formatoFecha = valor;
    else if (clave === "--zona") opciones.zona = valor;
    else if (clave === "--antes-de") opciones.antesDe = valor;
    else if (clave === "--salida") opciones.salida = valor;
    else throw new Error(`Opción desconocida: ${clave}`);
  }
  if (!opciones.salida) throw new Error("Indica --salida archivo.sql");
  if (!["dmy", "mdy"].includes(opciones.formatoFecha)) throw new Error("--formato-fecha debe ser dmy o mdy");
  if (!/^[+-]\d{2}:\d{2}$/.test(opciones.zona)) throw new Error("--zona debe tener formato -06:00");
  return opciones;
}

// ------------------------------------------------------------ Conversión

function convertirBitacora({ hoja, ruta }, opciones, avisos) {
  const sentencias = [];
  let total = 0;
  for (const fila of leerCsvComoObjetos(ruta)) {
    const nombre = campo(fila, "Nombre completo");
    if (!nombre) continue;
    const donde = `${ruta} fila ${fila.__fila}`;

    const fecha = parseFecha(campo(fila, "Fecha"), opciones.formatoFecha);
    if (!fecha) { avisos.push(`${donde}: fecha inválida "${campo(fila, "Fecha")}", se omite.`); continue; }

    const marcaOriginal = campo(fila, "Marca temporal");
    const marca = parseMarcaTemporal(marcaOriginal, opciones.formatoFecha, opciones.zona) || `${fecha}T12:00:00.000Z`;
    if (!parseMarcaTemporal(marcaOriginal, opciones.formatoFecha, opciones.zona)) avisos.push(`${donde}: marca temporal "${marcaOriginal}" no reconocida, se usa la fecha.`);
    if (opciones.antesDe && marca >= new Date(opciones.antesDe).toISOString()) continue;

    const revision = n => {
      const prefijo = n === 1 ? "Primera revisión" : "Segunda revisión";
      const encargado = campo(fila, `${prefijo} - Encargado`);
      const fechaRev = campo(fila, `${prefijo} - Fecha`);
      const obs = campo(fila, `${prefijo} - Observaciones`);
      const marcaRev = campo(fila, `${prefijo} - Marca temporal`);
      if (!encargado && !fechaRev && !obs && !marcaRev) return { encargado: null, fecha: null, obs: null, marca: null };
      const fechaRevIso = parseFecha(fechaRev, opciones.formatoFecha);
      return {
        encargado,
        fecha: fechaRev,
        obs,
        marca: parseMarcaTemporal(marcaRev, opciones.formatoFecha, opciones.zona)
          || (fechaRevIso ? `${fechaRevIso}T12:00:00.000Z` : marca),
      };
    };
    let r1 = revision(1);
    const r2 = revision(2);
    // La hoja antigua usaba "Validado por Pasante" en lugar de primera revisión.
    if (!r1.marca && campo(fila, "Validado por Pasante")) {
      r1 = { encargado: campo(fila, "Validado por Pasante"), fecha: "", obs: "", marca };
    }
    if (r2.marca && !r1.marca) avisos.push(`${donde}: tiene segunda revisión sin primera; se ignora la segunda.`);

    const cuenta = campo(fila, "Número de cuenta | TH");
    const equipo = campo(fila, "Equipo");
    const horaInicio = parseHora(campo(fila, "Hora de inicio"));
    const id = idDeterministico(hoja, marcaOriginal, cuenta, fecha, horaInicio, equipo);

    sentencias.push(insertar("bitacora", {
      id,
      marca_temporal: marca,
      nombre,
      cuenta,
      fecha,
      correo: campo(fila, "Correo institucional"),
      hora_inicio: horaInicio,
      hora_fin: parseHora(campo(fila, "Hora de fin")),
      tipo_actividad: campo(fila, "Tipo de actividad"),
      equipo,
      accesorios: campo(fila, "Accesorios"),
      insumos: campo(fila, "Insumos"),
      observaciones: campo(fila, "Observaciones"),
      rev1_encargado: r1.encargado,
      rev1_fecha: r1.fecha,
      rev1_observaciones: r1.obs,
      rev1_marca_temporal: r1.marca,
      rev2_encargado: r2.encargado,
      rev2_fecha: r2.fecha,
      rev2_observaciones: r2.obs,
      rev2_marca_temporal: r1.marca ? r2.marca : null,
      origen: "sheets",
      hoja_origen: hoja || null,
    }));
    separarEquipos(equipo).forEach((nombreEquipo, posicion) => {
      sentencias.push(insertar("bitacora_equipos", {
        bitacora_id: id, posicion, equipo: nombreEquipo, inventario: extraerInventario(nombreEquipo),
      }));
    });
    total++;
  }
  return { sentencias, total };
}

function convertirSugerencias(ruta, opciones, avisos) {
  const sentencias = [];
  for (const fila of leerCsvComoObjetos(ruta)) {
    const nombre = campo(fila, "Nombre completo");
    if (!nombre) continue;
    const marcaOriginal = campo(fila, "Marca temporal");
    const marca = parseMarcaTemporal(marcaOriginal, opciones.formatoFecha, opciones.zona);
    if (!marca) { avisos.push(`${ruta} fila ${fila.__fila}: marca temporal "${marcaOriginal}" no reconocida, se omite.`); continue; }
    if (opciones.antesDe && marca >= new Date(opciones.antesDe).toISOString()) continue;
    const cuenta = campo(fila, "Número de cuenta | TH");
    const pregunta = campo(fila, "Pregunta");
    sentencias.push(insertar("sugerencias", {
      id: idDeterministico("sugerencia", marcaOriginal, cuenta, pregunta),
      marca_temporal: marca,
      nombre,
      cuenta,
      telefono: campo(fila, "Número de teléfono", "Numero de Telefono", "Número de Telefono"),
      correo: campo(fila, "Correo institucional"),
      pregunta,
      origen: "sheets",
    }));
  }
  return sentencias;
}

function convertirObservaciones(ruta, opciones, avisos) {
  const sentencias = [];
  for (const fila of leerCsvComoObjetos(ruta)) {
    const texto = campo(fila, "Observación");
    if (!texto) continue;
    const marcaOriginal = campo(fila, "Marca temporal");
    const marca = parseMarcaTemporal(marcaOriginal, opciones.formatoFecha, opciones.zona);
    if (!marca) { avisos.push(`${ruta} fila ${fila.__fila}: marca temporal "${marcaOriginal}" no reconocida, se omite.`); continue; }
    if (opciones.antesDe && marca >= new Date(opciones.antesDe).toISOString()) continue;
    sentencias.push(insertar("observaciones_generales", {
      id: idDeterministico("observacion", marcaOriginal, campo(fila, "Semana"), texto),
      marca_temporal: marca,
      semana: campo(fila, "Semana"),
      encargado: campo(fila, "Encargado"),
      observacion: texto,
      origen: "sheets",
    }));
  }
  return sentencias;
}

// ----------------------------------------------------------------- Main

function main() {
  const opciones = leerArgumentos(process.argv.slice(2));
  const avisos = [];
  const sentencias = [];
  const resumen = [];

  for (const archivo of opciones.bitacora) {
    const { sentencias: s, total } = convertirBitacora(archivo, opciones, avisos);
    sentencias.push(...s);
    resumen.push(`bitácora ${archivo.hoja || archivo.ruta}: ${total} registros`);
  }
  for (const ruta of opciones.sugerencias) {
    const s = convertirSugerencias(ruta, opciones, avisos);
    sentencias.push(...s);
    resumen.push(`sugerencias ${ruta}: ${s.length}`);
  }
  for (const ruta of opciones.observaciones) {
    const s = convertirObservaciones(ruta, opciones, avisos);
    sentencias.push(...s);
    resumen.push(`observaciones generales ${ruta}: ${s.length}`);
  }

  mkdirSync(dirname(opciones.salida), { recursive: true });
  writeFileSync(opciones.salida, `${sentencias.join("\n")}\n`, "utf8");
  console.log(resumen.join("\n"));
  console.log(`SQL escrito en ${opciones.salida} (${sentencias.length} sentencias).`);
  if (avisos.length) {
    console.warn(`\n${avisos.length} aviso(s):`);
    avisos.forEach(aviso => console.warn(`- ${aviso}`));
  }
}

main();
