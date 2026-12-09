/* global process, console */
// Migración inicial a D1 (diciembre 2026): une la bitácora de Google Sheets,
// las revisiones de la página de Cesia, sus observaciones generales y el
// inventario de equipos, y genera un archivo SQL.
//
// Uso:
//   node scripts/importar-migracion-inicial.mjs \
//     --bitacora "2026Q3=ruta/Bitácora _ QR - 2026Q3.csv" \
//     --revisiones-cesia "ruta/inventario - Revisiones PAG-CESIA.csv" \
//     --observaciones-cesia "ruta/inventario - ObservacionesGenerales PAG-CESIA.csv" \
//     --inventario "ruta/INV_BMD_EQUIPOS - 2026 Q4.csv" \
//     --salida tmp/migracion-inicial.sql [--reemplazar]
//
//   npx wrangler d1 execute bitacora-biomedica --remote --file tmp/migracion-inicial.sql
//
// --reemplazar borra antes lo importado por este script (no lo creado desde la
// web). Úsalo solo antes de empezar a revisar en D1: borra esas revisiones.
//
// Reglas de normalización:
// - Revisiones de Cesia: varias filas con el mismo ID son una sola reserva (una
//   fila por equipo). Cada reserva se convierte en un registro de bitácora con
//   su primera revisión y queda con revision_cerrada = 1, porque esa página
//   tenía una sola etapa de revisión.
// - Si una reserva coincide con un registro de la bitácora (mismo nombre, fecha
//   y hora de inicio), se completa ese registro en vez de duplicarlo.
// - Las respuestas "- Pregunta: Sí" / "(!) Pregunta: Sí" pasan al formato
//   "Detalles del uso:" que entiende el historial de incidentes.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  campo, campoUtil, extraerInventario, idDeterministico, insertar, leerCsvComoObjetos,
  normalizarInventario, parseFecha, parseHora, parseMarcaTemporal, separarEquipos,
} from "./importacion-comun.mjs";

const ahora = new Date().toISOString();

function leerArgumentos(argv) {
  const o = { bitacora: [], revisionesCesia: "", observacionesCesia: "", inventario: "", salida: "", reemplazar: false };
  for (let i = 0; i < argv.length; i++) {
    const clave = argv[i];
    if (clave === "--reemplazar") { o.reemplazar = true; continue; }
    const valor = argv[++i];
    if (valor === undefined) throw new Error(`Falta el valor de ${clave}`);
    if (clave === "--bitacora") {
      const [hoja, ...ruta] = valor.split("=");
      o.bitacora.push({ hoja, ruta: ruta.join("=") });
    } else if (clave === "--revisiones-cesia") o.revisionesCesia = valor;
    else if (clave === "--observaciones-cesia") o.observacionesCesia = valor;
    else if (clave === "--inventario") o.inventario = valor;
    else if (clave === "--salida") o.salida = valor;
    else throw new Error(`Opción desconocida: ${clave}`);
  }
  if (!o.salida) throw new Error("Indica --salida archivo.sql");
  return o;
}

const normalizarNombre = s => String(s || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
const claveReserva = (nombre, fecha, hora) => `${normalizarNombre(nombre)}|${fecha}|${parseHora(hora)}`;
const unicos = valores => [...new Set(valores.filter(Boolean))];
const sinNA = s => (/^n\/?a$/i.test(String(s || "").trim()) ? "" : String(s || "").trim());
/** dd/MM/yyyy con ceros. */
const fechaDisplay = s => { const iso = parseFecha(s); return iso ? `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : s; };

// ------------------------------------------------------- Bitácora (Sheets)

function registrosDeSheets({ hoja, ruta }, avisos) {
  const registros = [];
  for (const fila of leerCsvComoObjetos(ruta)) {
    const nombre = campo(fila, "Nombre completo");
    if (!nombre) continue;
    const fecha = parseFecha(campo(fila, "Fecha"));
    if (!fecha) { avisos.push(`${hoja} fila ${fila.__fila}: fecha inválida, se omite.`); continue; }
    const marcaOriginal = campo(fila, "Marca temporal");
    const cuenta = campo(fila, "Número de cuenta | TH");
    const equipo = campo(fila, "Equipo");
    const horaInicio = parseHora(campo(fila, "Hora de inicio"));
    const marca = parseMarcaTemporal(marcaOriginal) || parseMarcaTemporal(fecha);

    const revisiones = [];
    for (const [n, prefijo] of [[1, "Primera revisión"], [2, "Segunda revisión"]]) {
      const encargado = campo(fila, `${prefijo} - Encargado`);
      const fechaRev = campo(fila, `${prefijo} - Fecha`);
      const obs = campo(fila, `${prefijo} - Observaciones`);
      const marcaRev = campo(fila, `${prefijo} - Marca temporal`);
      if (!encargado && !fechaRev && !obs && !marcaRev) continue;
      revisiones.push({
        n,
        encargado,
        fecha: fechaRev,
        observaciones: obs,
        marca: parseMarcaTemporal(marcaRev) || parseMarcaTemporal(fechaRev) || marca,
      });
    }

    registros.push({
      id: idDeterministico(hoja, marcaOriginal, cuenta, fecha, horaInicio, equipo),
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
      revisiones,
      revision_cerrada: 0,
      origen: "sheets",
      hoja_origen: hoja,
    });
  }
  return registros;
}

// --------------------------------------------------- Revisiones de Cesia

/** "Equipo:\nlinea1\nlinea2" → "Equipo: linea1, linea2". */
function bloqueEnUnaLinea(texto) {
  const lineas = String(texto || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lineas.length) return "";
  if (lineas.length > 1 && lineas[0].endsWith(":")) return `${lineas[0]} ${lineas.slice(1).join(", ")}`;
  return lineas.join(", ");
}

/** Quita la línea "Equipo:" del inicio si coincide con el encabezado esperado. */
function cuerpoSinEncabezado(texto) {
  const lineas = String(texto || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lineas.length > 1 && lineas[0].endsWith(":")) return lineas.slice(1).join("\n");
  return lineas.join("\n");
}

/** Convierte las observaciones de la página de Cesia al formato "Detalles del uso:". */
function convertirObservacionesCesia(bloques) {
  const libres = [];
  const detalles = [];
  const incidentes = [];
  for (const bloque of bloques) {
    const lineas = String(bloque || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lineas.length) continue;
    const estructurado = lineas.some(l => /^(-|\(!\))\s/.test(l));
    if (!estructurado) { libres.push(lineas.join("\n")); continue; }
    const encabezado = lineas[0].endsWith(":") && !/^(-|\(!\))\s/.test(lineas[0]) ? lineas.shift() : "General:";
    detalles.push(encabezado);
    let alerta = "";
    let notas = "";
    for (const linea of lineas) {
      const limpia = linea.replace(/^(-|\(!\))\s*/, "");
      const m = /^(.+?):\s*(.*)$/.exec(limpia);
      detalles.push(m ? `  ${m[1]}: ${m[2]}` : `  Nota: ${limpia}`);
      if (linea.startsWith("(!)") && !alerta) alerta = limpia;
      if (m && /^notas$/i.test(m[1].trim()) && !/^(ninguna|sin observaciones|n\/?a)?$/i.test(m[2].trim())) notas = m[2].trim();
    }
    // Un incidente del bloque Laboratorio/General no pertenece a un equipo:
    // se guarda como "Hallazgo o incidente", igual que en el formulario actual.
    if (alerta && /^(laboratorio|general)/i.test(encabezado)) incidentes.push(notas || alerta);
  }
  if (incidentes.length) detalles.push(`Hallazgo o incidente: ${incidentes.join(" / ")}`);
  return [libres.join("\n\n"), detalles.length ? `Detalles del uso:\n${detalles.join("\n")}` : ""]
    .filter(Boolean).join("\n\n");
}

function reservasDeCesia(ruta, avisos) {
  const grupos = new Map();
  for (const fila of leerCsvComoObjetos(ruta)) {
    const id = campo(fila, "ID");
    if (!id) continue;
    if (!grupos.has(id)) grupos.set(id, []);
    grupos.get(id).push(fila);
  }

  const reservas = [];
  for (const [idCesia, filas] of grupos) {
    const f0 = filas[0];
    const fecha = parseFecha(campo(f0, "Fecha"));
    if (!fecha) { avisos.push(`Cesia ${idCesia}: fecha inválida, se omite.`); continue; }
    const marca = parseMarcaTemporal(campoUtil(f0, "Marca temporal reserva")) || parseMarcaTemporal(fecha);

    const equipos = unicos(filas.flatMap(f => String(sinNA(campo(f, "Equipo")))
      .split(/\r?\n|\|/)
      .map(e => e.trim().replace(/,$/, "").trim())))
      .filter(e => e && !/^general\s*\/\s*laboratorio$/i.test(e));

    const accesorios = unicos([
      ...filas.map(f => bloqueEnUnaLinea(sinNA(campo(f, "Accesorios utilizados")))),
      ...unicos(filas.map(f => sinNA(campo(f, "Otros accesorios")))).map(o => `Otros: ${o}`),
    ]);
    const insumos = unicos([
      ...filas.map(f => bloqueEnUnaLinea(sinNA(campo(f, "Insumos utilizados")))),
      ...unicos(filas.map(f => sinNA(campo(f, "Cantidad de insumos")))).map(c => `Cantidad: ${c}`),
    ]);

    const textoRevision = unicos(filas.map(f => {
      const clasificacion = cuerpoSinEncabezado(campo(f, "Clasificación de la revisión"));
      const obs = cuerpoSinEncabezado(campo(f, "Observaciones de la revisión"));
      if (!clasificacion && !obs) return "";
      const etiqueta = sinNA(campo(f, "Equipo"))
        .split(/\r?\n/).map(e => e.trim().replace(/,$/, "").trim()).filter(Boolean).join(", ") || "General";
      return [`${etiqueta}:`, clasificacion && `Clasificación: ${clasificacion}`, obs && `Observaciones: ${obs}`]
        .filter(Boolean).join("\n");
    }));
    const revisionInsumos = unicos(filas.map(f => campo(f, "Revisión de insumos")));
    if (revisionInsumos.length) textoRevision.push(`Insumos:\n${revisionInsumos.join("\n")}`);

    const encargados = unicos(filas.map(f => campo(f, "Encargado de revisión")));
    const fechaRev = campo(f0, "Fecha de revisión");
    const cuenta = sinNA(campo(f0, "Número de cuenta"));

    reservas.push({
      idCesia,
      clave: claveReserva(campo(f0, "Nombre del responsable"), fecha, campo(f0, "Hora inicio")),
      registro: {
        id: idDeterministico("pag-cesia", idCesia),
        marca_temporal: marca,
        nombre: campo(f0, "Nombre del responsable") || "Sin nombre",
        cuenta: cuenta === "0" ? "" : cuenta,
        fecha,
        correo: "",
        hora_inicio: parseHora(campo(f0, "Hora inicio")),
        hora_fin: parseHora(campo(f0, "Hora fin")),
        tipo_actividad: sinNA(campo(f0, "Actividad")),
        equipo: equipos.join(" | "),
        accesorios: accesorios.join("; "),
        insumos: insumos.join("\n"),
        observaciones: convertirObservacionesCesia(filas.map(f => sinNA(campo(f, "Observaciones de reserva")))),
        revisiones: encargados.length || fechaRev ? [{
          encargado: encargados.join(" / "),
          fecha: fechaRev ? fechaDisplay(fechaRev) : "",
          observaciones: textoRevision.join("\n\n"),
          marca: parseMarcaTemporal(campo(f0, "Marca temporal revisión")) || parseMarcaTemporal(fechaRev) || marca,
        }] : [],
        revision_cerrada: 1,
        origen: "pag-cesia",
        hoja_origen: `PAG-CESIA ${idCesia}`,
      },
    });
  }
  return reservas;
}

/** Completa un registro de la bitácora con los datos de una reserva de Cesia. */
function fusionar(destino, reserva) {
  const r = reserva.registro;
  const vacio = v => !v || /^n\/?a$/i.test(v);
  for (const campoTexto of ["equipo", "accesorios", "insumos", "tipo_actividad", "observaciones", "cuenta", "hora_fin"]) {
    if (vacio(destino[campoTexto]) && !vacio(r[campoTexto])) destino[campoTexto] = r[campoTexto];
  }
  destino.revisiones.push(...r.revisiones);
  destino.revision_cerrada = 1;
  destino.hoja_origen = `${destino.hoja_origen} + PAG-CESIA ${reserva.idCesia}`;
}

// ------------------------------------------------------------- SQL final

function sentenciasDeRegistro(reg) {
  // Revisiones en orden cronológico, sin repetir la misma persona en la misma fecha.
  const vistas = new Set();
  const revisiones = reg.revisiones
    .sort((a, b) => String(a.marca).localeCompare(String(b.marca)))
    .filter(r => {
      const k = `${normalizarNombre(r.encargado)}|${parseFecha(r.fecha) || r.fecha}`;
      if (vistas.has(k)) return false;
      vistas.add(k);
      return true;
    });
  const [r1, r2, ...extra] = revisiones;
  if (r2 && extra.length) {
    r2.observaciones = [r2.observaciones, ...extra.map(e => `Revisión adicional (${e.encargado}, ${e.fecha}):\n${e.observaciones}`)]
      .filter(Boolean).join("\n\n");
  }

  const fila = {
    id: reg.id,
    marca_temporal: reg.marca_temporal,
    nombre: reg.nombre,
    cuenta: reg.cuenta,
    fecha: reg.fecha,
    correo: reg.correo,
    hora_inicio: reg.hora_inicio,
    hora_fin: reg.hora_fin,
    tipo_actividad: reg.tipo_actividad,
    equipo: reg.equipo,
    accesorios: reg.accesorios,
    insumos: reg.insumos,
    observaciones: reg.observaciones,
    rev1_encargado: r1?.encargado ?? null,
    rev1_fecha: r1?.fecha ?? null,
    rev1_observaciones: r1?.observaciones ?? null,
    rev1_marca_temporal: r1?.marca ?? null,
    rev2_encargado: r2?.encargado ?? null,
    rev2_fecha: r2?.fecha ?? null,
    rev2_observaciones: r2?.observaciones ?? null,
    rev2_marca_temporal: r2?.marca ?? null,
    revision_cerrada: reg.revision_cerrada,
    origen: reg.origen,
    hoja_origen: reg.hoja_origen,
  };
  return [
    insertar("bitacora", fila),
    ...separarEquipos(reg.equipo).map((equipo, posicion) => insertar("bitacora_equipos", {
      bitacora_id: reg.id, posicion, equipo, inventario: extraerInventario(equipo),
    })),
  ];
}

// ------------------------------------------- Observaciones generales Cesia

function observacionesDeCesia(ruta) {
  return leerCsvComoObjetos(ruta).map(fila => {
    const texto = campo(fila, "Observación");
    if (!texto) return null;
    const numero = campo(fila, "Semana de revisión");
    const periodo = campo(fila, "Periodo");
    const anio = campo(fila, "Año");
    const semana = [`Semana ${numero || "?"}`, periodo && `Periodo ${periodo}${anio ? ` ${anio}` : ""}`].filter(Boolean).join(" · ");
    const fecha = campo(fila, "Fecha");
    return insertar("observaciones_generales", {
      id: idDeterministico("observacion-cesia", fecha, numero, campo(fila, "Encargado"), texto),
      marca_temporal: parseMarcaTemporal(fecha) || ahora,
      semana,
      encargado: campo(fila, "Encargado"),
      observacion: texto,
      origen: "pag-cesia",
    });
  }).filter(Boolean);
}

// ------------------------------------------------------------- Inventario

function booleano(valor) {
  const v = normalizarNombre(valor);
  if (["si", "true", "verdadero"].includes(v)) return 1;
  if (["no", "false", "falso"].includes(v)) return 0;
  return null;
}

function equiposDeInventario(ruta, avisos) {
  const vistos = new Set();
  return leerCsvComoObjetos(ruta).map(fila => {
    const equipo = campo(fila, "EQUIPO");
    if (!equipo) return null;
    const inventario = normalizarInventario(sinNA(campo(fila, "INVENTARIO FUNDAEMPRESA")));
    if (inventario && vistos.has(inventario)) {
      avisos.push(`Inventario fila ${fila.__fila}: código ${inventario} repetido, se omite.`);
      return null;
    }
    if (inventario) vistos.add(inventario);
    const fecha = parseFecha(campo(fila, "FECHA"));
    const serie = sinNA(campo(fila, "N° SERIE"));
    const modelo = sinNA(campo(fila, "MODELO"));
    return insertar("equipos", {
      id: idDeterministico("equipo", inventario || `${equipo}|${modelo}|${serie}|${fila.__fila}`),
      inventario,
      equipo,
      marca: sinNA(campo(fila, "MARCA")),
      modelo,
      serie,
      ubicacion: sinNA(campo(fila, "Ubicación")),
      estado: campo(fila, "Estado"),
      manual_fisico: booleano(campo(fila, "¿CUENA CON MANUAL EN FISICO?", "¿CUENTA CON MANUAL EN FISICO?")),
      manual_digital: booleano(campo(fila, "¿CUENTA CON MANUAL DIGITALIZADO?")),
      certificados_digitales: booleano(campo(fila, "¿CUENTA CON SUS CERTIFICADOS DIGITALES?")),
      tiene_accesorios: booleano(campo(fila, "¿Cuenta con Accesorios?")),
      accesorios: sinNA(campo(fila, "Listado de Accesorios")),
      imagen_url: sinNA(campo(fila, "URL DE LA IMAGEN")),
      observaciones: sinNA(campo(fila, "OBSERVACIONES")),
      registrado_por: campo(fila, "Columna 1", "ENCARGADO"),
      correo_registro: campo(fila, "CORREO INSTITUCIONAL"),
      fecha_registro: fecha && fecha >= "2000-01-01" ? fecha : null,
      actualizado: ahora,
      origen: "sheets",
    });
  }).filter(Boolean);
}

// ----------------------------------------------------------------- Main

function main() {
  const o = leerArgumentos(process.argv.slice(2));
  const avisos = [];
  const sentencias = [];
  const resumen = [];

  if (o.reemplazar) {
    sentencias.push(
      "DELETE FROM bitacora_equipos WHERE bitacora_id IN (SELECT id FROM bitacora WHERE origen IN ('sheets', 'pag-cesia'));",
      "DELETE FROM bitacora WHERE origen IN ('sheets', 'pag-cesia');",
      "DELETE FROM observaciones_generales WHERE origen = 'pag-cesia';",
      "DELETE FROM equipos WHERE origen = 'sheets';",
    );
  }

  const registros = o.bitacora.flatMap(archivo => registrosDeSheets(archivo, avisos));
  resumen.push(`Bitácora (Sheets): ${registros.length} registros`);

  if (o.revisionesCesia) {
    const porClave = new Map();
    registros.forEach(r => {
      const k = claveReserva(r.nombre, r.fecha, r.hora_inicio);
      if (!porClave.has(k)) porClave.set(k, r);
    });
    const reservas = reservasDeCesia(o.revisionesCesia, avisos);
    let fusionadas = 0;
    const registrosFusionados = new Set();
    for (const reserva of reservas) {
      const destino = porClave.get(reserva.clave);
      if (destino) {
        fusionar(destino, reserva);
        fusionadas++;
        registrosFusionados.add(destino.id);
      } else {
        registros.push(reserva.registro);
      }
    }
    resumen.push(`Revisiones de Cesia: ${reservas.length} reservas → ${fusionadas} completan ${registrosFusionados.size} registros de la bitácora, ${reservas.length - fusionadas} registros nuevos`);
  }

  registros.forEach(r => sentencias.push(...sentenciasDeRegistro(r)));
  const pendientes1 = registros.filter(r => !r.revisiones.length && !r.revision_cerrada).length;
  resumen.push(`Total bitácora: ${registros.length} (sin ninguna revisión y abiertos: ${pendientes1})`);

  if (o.observacionesCesia) {
    const obs = observacionesDeCesia(o.observacionesCesia);
    sentencias.push(...obs);
    resumen.push(`Observaciones generales: ${obs.length}`);
  }
  if (o.inventario) {
    const equipos = equiposDeInventario(o.inventario, avisos);
    sentencias.push(...equipos);
    resumen.push(`Inventario: ${equipos.length} equipos`);
  }

  mkdirSync(dirname(o.salida), { recursive: true });
  writeFileSync(o.salida, `${sentencias.join("\n")}\n`, "utf8");
  console.log(resumen.join("\n"));
  console.log(`SQL escrito en ${o.salida} (${sentencias.length} sentencias).`);
  if (avisos.length) {
    console.warn(`\n${avisos.length} aviso(s):`);
    avisos.forEach(a => console.warn(`- ${a}`));
  }
}

main();
