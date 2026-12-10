-- Corrige los 45 registros que se habían cargado a la hoja 2026Q3 con
-- correo importado@unitec.edu: tenían los campos corridos una columna
-- (equipos en Tipo de actividad, accesorios en Equipo, insumos en Accesorios
-- y observaciones en Insumos) y 16 eran duplicados de usos ya revisados.
-- Generado por un script a partir de las filas de D1, la hoja 2026Q3 y las
-- revisiones de la página de Cesia. Solo toca esos ids: en una base sin esos
-- registros no hace nada.

-- 2026-07-22 06:45
UPDATE bitacora SET tipo_actividad = 'Clase', equipo = '', accesorios = '', insumos = 'Gel US', observaciones = '' WHERE id = 'a1875028-c142-d499-1fbb-2ddcecdb94c2';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'a1875028-c142-d499-1fbb-2ddcecdb94c2';
-- 2026-07-23 06:45
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Gel US', observaciones = '' WHERE id = '5cd3c90c-19dc-c998-3484-df773d161723';
DELETE FROM bitacora_equipos WHERE bitacora_id = '5cd3c90c-19dc-c998-3484-df773d161723';
-- 2026-07-27 06:45
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Gel US', observaciones = '' WHERE id = '4a06221b-0878-1608-4ebf-c23bbf3f073e';
DELETE FROM bitacora_equipos WHERE bitacora_id = '4a06221b-0878-1608-4ebf-c23bbf3f073e';
-- 2026-07-28 06:45
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Gel US', observaciones = '' WHERE id = '78b540ea-b8d6-084f-fa0c-772cd6c4eb57';
DELETE FROM bitacora_equipos WHERE bitacora_id = '78b540ea-b8d6-084f-fa0c-772cd6c4eb57';
-- 2026-07-29 06:45
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Gel US; Guantes', observaciones = '' WHERE id = '179c672d-39d1-543e-013b-76072cca3a48';
DELETE FROM bitacora_equipos WHERE bitacora_id = '179c672d-39d1-543e-013b-76072cca3a48';
-- 2026-07-29 09:10
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = '', observaciones = '' WHERE id = '1b0f24b1-c758-7906-790a-c32cc7b18691';
DELETE FROM bitacora_equipos WHERE bitacora_id = '1b0f24b1-c758-7906-790a-c32cc7b18691';
-- 2026-07-30 18:40
UPDATE bitacora SET tipo_actividad = '', equipo = 'TV | Analizador hematológico', accesorios = '', insumos = '', observaciones = '' WHERE id = '9d67ac1a-63a1-a7d9-71ab-3212e4df11fa';
DELETE FROM bitacora_equipos WHERE bitacora_id = '9d67ac1a-63a1-a7d9-71ab-3212e4df11fa';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('9d67ac1a-63a1-a7d9-71ab-3212e4df11fa', 0, 'TV', NULL, NULL);
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('9d67ac1a-63a1-a7d9-71ab-3212e4df11fa', 1, 'Analizador hematológico', '36369', 'dfd1513a-243c-f663-1c67-a1eb2bd3613a');
-- 2026-07-30 06:45
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Gel US; Contact cleaner', observaciones = '' WHERE id = 'bddf0329-da6d-0d58-7814-df93b0b8da8e';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'bddf0329-da6d-0d58-7814-df93b0b8da8e';
-- 2026-07-31 12:50
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = '', observaciones = 'El lavamos tiene mal la tubería de deasague. El agua cae al piso' WHERE id = 'b1b43b19-fc79-1147-a101-ae482d14b516';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'b1b43b19-fc79-1147-a101-ae482d14b516';
-- 2026-07-31 13:00
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = '', observaciones = '' WHERE id = 'dbf268a9-c9ea-95bb-6899-017df75a8efc';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'dbf268a9-c9ea-95bb-6899-017df75a8efc';
-- 2026-08-03 06:40
UPDATE bitacora SET tipo_actividad = '', equipo = 'US Mindray', accesorios = 'US Mindray: Transductores', insumos = '', observaciones = '' WHERE id = 'e75b7beb-be59-60ac-1590-b483fb6f7e7f';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'e75b7beb-be59-60ac-1590-b483fb6f7e7f';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('e75b7beb-be59-60ac-1590-b483fb6f7e7f', 0, 'US Mindray', '31654', '9b51cbe3-43c7-6e12-68a9-c6383835935c');
-- 2026-08-04 20:00
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Guantes', observaciones = '' WHERE id = '62b81218-facc-099c-4830-a3b7623a6e77';
DELETE FROM bitacora_equipos WHERE bitacora_id = '62b81218-facc-099c-4830-a3b7623a6e77';
-- 2026-08-04 06:40
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = '', observaciones = '' WHERE id = '61ec97ee-96dd-c24b-9fd4-e4ad37ca7feb';
DELETE FROM bitacora_equipos WHERE bitacora_id = '61ec97ee-96dd-c24b-9fd4-e4ad37ca7feb';
-- 2026-08-05 20:00
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Guantes', observaciones = '' WHERE id = 'ab417b32-32e5-c85d-886a-ebc848ebac58';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'ab417b32-32e5-c85d-886a-ebc848ebac58';
-- 2026-08-06 06:40
UPDATE bitacora SET tipo_actividad = '', equipo = 'Ventilador Mecánico', accesorios = 'Ventilador Mecánico: Pulmón de Prueba, Accesorios de Ventilador Mecánico', insumos = 'Oxígeno', observaciones = '' WHERE id = '3b145e58-a9ed-8d83-e728-06b7e0c3b68a';
DELETE FROM bitacora_equipos WHERE bitacora_id = '3b145e58-a9ed-8d83-e728-06b7e0c3b68a';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('3b145e58-a9ed-8d83-e728-06b7e0c3b68a', 0, 'Ventilador Mecánico', NULL, NULL);
-- 2026-08-07 10:00
UPDATE bitacora SET tipo_actividad = '', equipo = 'Ventilador Mecánico', accesorios = 'Ventilador Mecánico: Pulmón de Prueba, Accesorios de Ventilador Mecánico', insumos = 'Oxígeno', observaciones = 'No hay oxigeno' WHERE id = '4b3ddb0b-d1a7-edd9-d8db-962122e2848a';
DELETE FROM bitacora_equipos WHERE bitacora_id = '4b3ddb0b-d1a7-edd9-d8db-962122e2848a';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('4b3ddb0b-d1a7-edd9-d8db-962122e2848a', 0, 'Ventilador Mecánico', NULL, NULL);
-- 2026-08-07 13:00
UPDATE bitacora SET tipo_actividad = '', equipo = 'Bomba perfusión | Bomba volumetrica', accesorios = '', insumos = 'Solución Salina', observaciones = 'Bomba perfusión descalibrada,
bomba volumetrica sin librería de formatos' WHERE id = '84e95f96-5508-6ba5-fa20-ad3649ba14a4';
DELETE FROM bitacora_equipos WHERE bitacora_id = '84e95f96-5508-6ba5-fa20-ad3649ba14a4';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('84e95f96-5508-6ba5-fa20-ad3649ba14a4', 0, 'Bomba perfusión', NULL, NULL);
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('84e95f96-5508-6ba5-fa20-ad3649ba14a4', 1, 'Bomba volumetrica', NULL, NULL);
-- 2026-08-11 09:30
UPDATE bitacora SET tipo_actividad = '', equipo = 'Monitores de Signos Vitales', accesorios = 'Monitores de Signos Vitales: Accesorios', insumos = 'Electrodos desechables', observaciones = '' WHERE id = 'b7903200-f28e-e057-9b9b-46935eaaea19';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'b7903200-f28e-e057-9b9b-46935eaaea19';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('b7903200-f28e-e057-9b9b-46935eaaea19', 0, 'Monitores de Signos Vitales', NULL, NULL);
-- 2026-08-12 09:30
UPDATE bitacora SET tipo_actividad = 'Clase', equipo = 'Esu | Analizador ECG | Simulador de paciente | ECG Comen', accesorios = '', insumos = '', observaciones = '' WHERE id = '2a12d6b7-f4a4-53fc-d777-5b80b66b9203';
DELETE FROM bitacora_equipos WHERE bitacora_id = '2a12d6b7-f4a4-53fc-d777-5b80b66b9203';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('2a12d6b7-f4a4-53fc-d777-5b80b66b9203', 0, 'Esu', NULL, NULL);
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('2a12d6b7-f4a4-53fc-d777-5b80b66b9203', 1, 'Analizador ECG', NULL, NULL);
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('2a12d6b7-f4a4-53fc-d777-5b80b66b9203', 2, 'Simulador de paciente', NULL, NULL);
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('2a12d6b7-f4a4-53fc-d777-5b80b66b9203', 3, 'ECG Comen', NULL, NULL);
-- 2026-08-12 20:00
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'Aprox 200 ml agua destilada; 1 jeringa; guantes', observaciones = '' WHERE id = 'fbfe823f-ed31-0b32-f9af-bc28aa329fef';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'fbfe823f-ed31-0b32-f9af-bc28aa329fef';
-- 2026-08-13 09:30
UPDATE bitacora SET tipo_actividad = '', equipo = 'Maquina de anestesia', accesorios = '', insumos = 'Oxigeno', observaciones = 'Reabastecer oxigeno' WHERE id = '95f6e467-dc3f-1598-1c69-709e36a18a11';
DELETE FROM bitacora_equipos WHERE bitacora_id = '95f6e467-dc3f-1598-1c69-709e36a18a11';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('95f6e467-dc3f-1598-1c69-709e36a18a11', 0, 'Maquina de anestesia', '31936', '5083ae0b-316b-dc10-56c2-787a0f157fc0');
-- 2026-08-13 20:00
UPDATE bitacora SET tipo_actividad = '', equipo = '', accesorios = '', insumos = 'agua destilada', observaciones = '' WHERE id = '0604a009-a9bc-b8a0-ccc8-8c069ad9a08e';
DELETE FROM bitacora_equipos WHERE bitacora_id = '0604a009-a9bc-b8a0-ccc8-8c069ad9a08e';
-- 2026-08-14 13:00
UPDATE bitacora SET tipo_actividad = '', equipo = 'ESU | 2 ECG', accesorios = 'accesorios de cada uno', insumos = '', observaciones = 'Se dejó todo en orden' WHERE id = 'fc2056c3-006e-f7e3-803f-f1fe73953762';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'fc2056c3-006e-f7e3-803f-f1fe73953762';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('fc2056c3-006e-f7e3-803f-f1fe73953762', 0, 'ESU', NULL, NULL);
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('fc2056c3-006e-f7e3-803f-f1fe73953762', 1, '2 ECG', NULL, NULL);
-- 2026-08-21 13:00
UPDATE bitacora SET tipo_actividad = 'Vinculación', equipo = 'Analizador de Desfibrilador — BC Biomedical DA-2006P | Desfibrilador - #2 — Mindray Beneheart D30', accesorios = 'Analizador de Desfibrilador — BC Biomedical DA-2006P: Cable de alimenación de grado médico (1); Desfibrilador - #2 — Mindray Beneheart D30: Cable alimentacion grado medico (1), Electrodos adulto (2), Bateria (1)', insumos = '', observaciones = '' WHERE id = 'a68f09a0-6fa1-cba9-20f7-84004fd54266';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'a68f09a0-6fa1-cba9-20f7-84004fd54266';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('a68f09a0-6fa1-cba9-20f7-84004fd54266', 0, 'Analizador de Desfibrilador — BC Biomedical DA-2006P', '18015', '1bffdf8b-9215-b6e8-6b3b-e5877c288035');
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('a68f09a0-6fa1-cba9-20f7-84004fd54266', 1, 'Desfibrilador - #2 — Mindray Beneheart D30', '39420', '6ac959d6-49ef-2273-3d5a-0d98ceaab850');
-- 2026-08-21 13:50
UPDATE bitacora SET tipo_actividad = 'Préstamo', equipo = '', accesorios = '', insumos = '11 electrodos', observaciones = '' WHERE id = '7cfc0553-f40e-14c1-1a90-58e6e190da32';
DELETE FROM bitacora_equipos WHERE bitacora_id = '7cfc0553-f40e-14c1-1a90-58e6e190da32';
-- 2026-08-25 13:20
UPDATE bitacora SET tipo_actividad = 'Clase', equipo = 'Electroencefalógrafo — Openbci MARK IV', accesorios = 'Electroencefalógrafo — Openbci MARK IV: Electrodos de EEG (1), Electrodos de copa (2), Headband(1)', insumos = '', observaciones = '' WHERE id = '9cc7bfed-2896-e311-6941-445f03ff7192';
DELETE FROM bitacora_equipos WHERE bitacora_id = '9cc7bfed-2896-e311-6941-445f03ff7192';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('9cc7bfed-2896-e311-6941-445f03ff7192', 0, 'Electroencefalógrafo — Openbci MARK IV', '18024', 'c2838eb7-5886-3b08-9560-95e2bcafb615');
-- 2026-08-26 09:00
UPDATE bitacora SET tipo_actividad = 'Investigación', equipo = 'Electroencefalógrafo — Openbci MARK IV', accesorios = 'Electroencefalógrafo — Openbci MARK IV: Accesorios BCI', insumos = '', observaciones = '' WHERE id = 'd0264f76-ee51-a376-d592-67f3522e0512';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'd0264f76-ee51-a376-d592-67f3522e0512';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('d0264f76-ee51-a376-d592-67f3522e0512', 0, 'Electroencefalógrafo — Openbci MARK IV', '18024', 'c2838eb7-5886-3b08-9560-95e2bcafb615');
-- 2026-08-27 09:00
UPDATE bitacora SET tipo_actividad = 'Otro', equipo = 'Bomba de Infusión - #10 — Mindray BeneFusion uSP | Bomba de Infusión - #2 — Mindray BeneFusion uVP', accesorios = '', insumos = '', observaciones = '' WHERE id = 'b1f146da-06ce-7484-7fb4-b003a6c35c6c';
DELETE FROM bitacora_equipos WHERE bitacora_id = 'b1f146da-06ce-7484-7fb4-b003a6c35c6c';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('b1f146da-06ce-7484-7fb4-b003a6c35c6c', 0, 'Bomba de Infusión - #10 — Mindray BeneFusion uSP', '40409', '43bfa29a-aecb-afd2-1746-482d46b302fa');
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('b1f146da-06ce-7484-7fb4-b003a6c35c6c', 1, 'Bomba de Infusión - #2 — Mindray BeneFusion uVP', '40407', '8ae3a8e8-f9e5-c6a6-bc15-998aeaeb2aaf');
-- 2026-08-27 14:00
UPDATE bitacora SET tipo_actividad = 'Capacitacion Ventilador Mecánico a CEUTEC', equipo = 'Ventilador Mecánico - #1 — Comen V3/V3A', accesorios = 'Ventilador Mecánico - #1 — Comen V3/V3A: Cable de alimenación de grado médico (1), Manguera de oxigeno (1), Reemplazos de circuitos inspiratorio y espiratorio (1), Filtros del equipo (2) Circulares negros y (2) Cuadrados blancos, Pulmon de prueba (1), Trampa (1), Filtro (1), Circuito Neonato (1), Circuito adulto(1)', insumos = '', observaciones = '' WHERE id = '50261e59-9f1d-9605-4a16-971d66266cda';
DELETE FROM bitacora_equipos WHERE bitacora_id = '50261e59-9f1d-9605-4a16-971d66266cda';
INSERT INTO bitacora_equipos (bitacora_id, posicion, equipo, inventario, equipo_id) VALUES ('50261e59-9f1d-9605-4a16-971d66266cda', 0, 'Ventilador Mecánico - #1 — Comen V3/V3A', '31657', 'f32894ac-6495-414e-b14d-c5c783da6dfa');

-- Revisión hecha sobre un duplicado: se conserva en el registro que queda.
UPDATE bitacora SET rev2_encargado = 'Víctor Manuel Cálix Salgado', rev2_fecha = '17/09/2026', rev2_observaciones = 'Observación general:
n/a

General:
Sin observaciones

Insumos:
Sin observaciones', rev2_marca_temporal = '2026-09-17T18:00:00.000Z' WHERE id = '0604a009-a9bc-b8a0-ccc8-8c069ad9a08e' AND rev2_marca_temporal IS NULL;

-- Duplicados.
-- 2026-08-12 09:30 (duplicado de 2a12d6b7-f4a4-53fc-d777-5b80b66b9203)
DELETE FROM bitacora_equipos WHERE bitacora_id = '616b93d4-e073-a9db-2396-b7b7181006bb';
DELETE FROM bitacora WHERE id = '616b93d4-e073-a9db-2396-b7b7181006bb';
-- 2026-08-12 09:30 (duplicado de 2a12d6b7-f4a4-53fc-d777-5b80b66b9203)
DELETE FROM bitacora_equipos WHERE bitacora_id = '185df7bf-63eb-8a16-0a31-bf63e5927abd';
DELETE FROM bitacora WHERE id = '185df7bf-63eb-8a16-0a31-bf63e5927abd';
-- 2026-07-22 06:45 (duplicado de a1875028-c142-d499-1fbb-2ddcecdb94c2)
DELETE FROM bitacora_equipos WHERE bitacora_id = '1e8d76ef-04e7-d9e5-1855-0e82ecdf8461';
DELETE FROM bitacora WHERE id = '1e8d76ef-04e7-d9e5-1855-0e82ecdf8461';
-- 2026-07-31 12:50 (duplicado de b1b43b19-fc79-1147-a101-ae482d14b516)
DELETE FROM bitacora_equipos WHERE bitacora_id = 'a9c3295c-7eaf-8551-3649-3a3f739faacb';
DELETE FROM bitacora WHERE id = 'a9c3295c-7eaf-8551-3649-3a3f739faacb';
-- 2026-08-03 06:40 (duplicado de e75b7beb-be59-60ac-1590-b483fb6f7e7f)
DELETE FROM bitacora_equipos WHERE bitacora_id = '22aff795-ae0e-efca-33b1-999289f175b2';
DELETE FROM bitacora WHERE id = '22aff795-ae0e-efca-33b1-999289f175b2';
-- 2026-08-06 06:40 (duplicado de 3b145e58-a9ed-8d83-e728-06b7e0c3b68a)
DELETE FROM bitacora_equipos WHERE bitacora_id = 'd621e2d6-e6e8-1e88-e128-88cd4546f18f';
DELETE FROM bitacora WHERE id = 'd621e2d6-e6e8-1e88-e128-88cd4546f18f';
-- 2026-08-07 10:00 (duplicado de 4b3ddb0b-d1a7-edd9-d8db-962122e2848a)
DELETE FROM bitacora_equipos WHERE bitacora_id = 'e95df3d7-5671-0873-46c3-95635e34a2fe';
DELETE FROM bitacora WHERE id = 'e95df3d7-5671-0873-46c3-95635e34a2fe';
-- 2026-08-07 13:00 (duplicado de 84e95f96-5508-6ba5-fa20-ad3649ba14a4)
DELETE FROM bitacora_equipos WHERE bitacora_id = '92a974f3-c679-ac2b-d514-e5ec23edea1d';
DELETE FROM bitacora WHERE id = '92a974f3-c679-ac2b-d514-e5ec23edea1d';
-- 2026-08-11 09:30 (duplicado de b7903200-f28e-e057-9b9b-46935eaaea19)
DELETE FROM bitacora_equipos WHERE bitacora_id = '72945f49-579c-1ae4-d046-28da357c83b0';
DELETE FROM bitacora WHERE id = '72945f49-579c-1ae4-d046-28da357c83b0';
-- 2026-08-12 08:00 (duplicado de fbfe823f-ed31-0b32-f9af-bc28aa329fef)
DELETE FROM bitacora_equipos WHERE bitacora_id = 'd7f558d3-201a-dfa4-93c8-295af2ebbe7a';
DELETE FROM bitacora WHERE id = 'd7f558d3-201a-dfa4-93c8-295af2ebbe7a';
-- 2026-08-13 09:00 (duplicado de 95f6e467-dc3f-1598-1c69-709e36a18a11)
DELETE FROM bitacora_equipos WHERE bitacora_id = '2f8510c4-6367-3216-cbc0-dd4ae1a224e0';
DELETE FROM bitacora WHERE id = '2f8510c4-6367-3216-cbc0-dd4ae1a224e0';
-- 2026-08-13 09:00 (duplicado de 95f6e467-dc3f-1598-1c69-709e36a18a11)
DELETE FROM bitacora_equipos WHERE bitacora_id = '3e6a4382-2b43-5e3b-ef11-ea495cd39118';
DELETE FROM bitacora WHERE id = '3e6a4382-2b43-5e3b-ef11-ea495cd39118';
-- 2026-08-13 08:00 (duplicado de 0604a009-a9bc-b8a0-ccc8-8c069ad9a08e)
DELETE FROM bitacora_equipos WHERE bitacora_id = 'af32edb8-6cf5-3211-6ef6-9ba300b3f399';
DELETE FROM bitacora WHERE id = 'af32edb8-6cf5-3211-6ef6-9ba300b3f399';
-- 2026-08-14 01:00 (duplicado de fc2056c3-006e-f7e3-803f-f1fe73953762)
DELETE FROM bitacora_equipos WHERE bitacora_id = 'fc974c14-9dd9-2eba-bb4c-9f546a362835';
DELETE FROM bitacora WHERE id = 'fc974c14-9dd9-2eba-bb4c-9f546a362835';
-- 2026-08-21 01:00 (duplicado de a68f09a0-6fa1-cba9-20f7-84004fd54266)
DELETE FROM bitacora_equipos WHERE bitacora_id = 'a2f14c5a-4c5a-2372-ebed-c79370290de9';
DELETE FROM bitacora WHERE id = 'a2f14c5a-4c5a-2372-ebed-c79370290de9';
-- 2026-08-21 01:50 (duplicado de 7cfc0553-f40e-14c1-1a90-58e6e190da32)
DELETE FROM bitacora_equipos WHERE bitacora_id = '36e08610-404d-6e2f-bc84-242d274eaf08';
DELETE FROM bitacora WHERE id = '36e08610-404d-6e2f-bc84-242d274eaf08';
