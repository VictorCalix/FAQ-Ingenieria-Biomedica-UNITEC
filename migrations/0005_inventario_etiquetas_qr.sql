-- Inventario alineado con las etiquetas QR impresas (101 unidades, una etiqueta
-- por unidad física con su número). Las etiquetas mandan sobre qué unidades
-- existen y qué número lleva cada una.

-- Simulador de Paciente PS-2220 #1 (inv. 18023): tiene etiqueta impresa
-- («Simulador de Paciente 1») pero no aparece en la hoja INV_BMD_EQUIPOS Q4.
-- Datos de la hoja 2026 Q3 (data/equipment-2026-q3.csv). Mismo id que daría
-- importar-migracion-inicial.mjs, para que una reimportación no lo duplique.
INSERT OR IGNORE INTO equipos (id, inventario, equipo, marca, modelo, serie, ubicacion, estado,
  manual_fisico, tiene_accesorios, accesorios, imagen_url, observaciones,
  registrado_por, correo_registro, fecha_registro, actualizado, origen, unidad)
VALUES ('06a553b0-a7dd-8e68-f04d-b852b2568ed2', '18023', 'SIMULADOR DE PACIENTE', 'BC BIOMEDICAL', 'PS-2220', '634510',
  'ARMARIO B', 'Buen estado', 1, 1,
  'Cable de alimentación, Fuente de poder, Módulo cardiaco MC-2100 (73431661), Módulo de SpO2 MSP-2100 (73422531), Finger sim (80%, 90% y 97%)',
  'https://mega.nz/file/s2Qz3CLI#ei-mioXOfO2HVkNJiYZsmYrHa6vec4wvptLT0-zZoTI',
  'Falta manual, equipo funcional', 'VICTOR MANUEL CALIX SALGADO', 'victor_calix@unitec.edu',
  '2026-07-29', '2026-12-08T00:00:00.000Z', 'sheets-q3', 1);

-- Sus usos (Simulador de Paciente #1 de la página de Cesia) ya tienen el código.
UPDATE bitacora_equipos SET equipo_id = '06a553b0-a7dd-8e68-f04d-b852b2568ed2' WHERE inventario = '18023' AND equipo_id IS NULL;

-- Registros de la hoja 2026Q3 que nombran un tipo de equipo con una sola etiqueta.
UPDATE bitacora_equipos SET equipo_id = 'dfd1513a-243c-f663-1c67-a1eb2bd3613a', inventario = '36369' WHERE bitacora_id = '9d67ac1a-63a1-a7d9-71ab-3212e4df11fa' AND posicion = 1 AND equipo = 'Analizador hematológico';
UPDATE bitacora_equipos SET equipo_id = '9b51cbe3-43c7-6e12-68a9-c6383835935c', inventario = '31654' WHERE bitacora_id = '22aff795-ae0e-efca-33b1-999289f175b2' AND posicion = 0 AND equipo = 'US Mindray';
UPDATE bitacora_equipos SET equipo_id = '5083ae0b-316b-dc10-56c2-787a0f157fc0', inventario = '31936' WHERE bitacora_id = '95f6e467-dc3f-1598-1c69-709e36a18a11' AND posicion = 0 AND equipo = 'Maquina de anestesia';
