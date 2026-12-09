-- Inventario servido desde D1 y códigos FUNDAEMPRESA normalizados.

-- Número de unidad dentro de cada equipo/modelo: es el "#1", "#2" de las
-- etiquetas del formulario de bitácora, p. ej. "AMBP - ABPM50 (#1, inv. 36163)".
ALTER TABLE equipos ADD COLUMN unidad INTEGER;

-- Códigos FUNDAEMPRESA sin ceros a la izquierda ("0000018054" -> "18054"),
-- para que coincidan en equipos y bitacora_equipos.
UPDATE equipos SET inventario = ltrim(inventario, '0')
WHERE inventario GLOB '0*' AND ltrim(inventario, '0') <> '';
UPDATE bitacora_equipos SET inventario = ltrim(inventario, '0')
WHERE inventario GLOB '0*' AND ltrim(inventario, '0') <> '';

-- La hoja INV_BMD_EQUIPOS 2026 Q4 tiene la lista de accesorios en la columna
-- MODELO del analizador de biomecánica; el modelo correcto (hoja Q3) es Xsens Awinda.
UPDATE equipos SET modelo = 'Xsens Awinda'
WHERE inventario = '35971' AND modelo LIKE 'Sensores inersiales%';

-- Números de unidad iguales a los que tenía equipment-data.js (hoja 2026 Q3),
-- para no cambiar las etiquetas que ya existen en la bitácora. Los equipos
-- nuevos de la hoja Q4 toman el siguiente número libre de su grupo.
UPDATE equipos SET unidad = 1 WHERE id = '89ae1afa-8538-1a2b-e07f-c52534f2a04b';
UPDATE equipos SET unidad = 1 WHERE id = 'd516db39-23af-131d-3363-d8cab2744834';
UPDATE equipos SET unidad = 2 WHERE id = '7469f08f-71be-4ccd-b54a-69852a429394';
UPDATE equipos SET unidad = 1 WHERE id = '667c1b1b-d764-06dc-3dc6-7a8b07d6c069';
UPDATE equipos SET unidad = 1 WHERE id = '3ce6672f-582e-db3d-cd10-254b22417716';
UPDATE equipos SET unidad = 2 WHERE id = 'a2a1953e-af73-0bee-8ca5-8c64de470779';
UPDATE equipos SET unidad = 1 WHERE id = 'e39bf17d-86f6-7f60-f4b4-0e8c9ae63779';
UPDATE equipos SET unidad = 1 WHERE id = '8b29ca16-d6e4-b8f4-6912-99a484218812';
UPDATE equipos SET unidad = 1 WHERE id = '2f34f871-186c-6ca9-222d-10b6694bf45d';
UPDATE equipos SET unidad = 1 WHERE id = 'e69146cd-197a-e2b6-4b9c-61b29e151c81';
UPDATE equipos SET unidad = 1 WHERE id = '0ca016a8-5284-fb59-b83e-79731838b5ee';
UPDATE equipos SET unidad = 1 WHERE id = '5a1a1679-aad1-b822-fb4b-17ea85c19783';
UPDATE equipos SET unidad = 1 WHERE id = 'f29c3870-2362-f40d-6bcc-275a661da9a5';
UPDATE equipos SET unidad = 1 WHERE id = 'b3119b92-a0a5-f41d-5914-f19b1e2c8c0b';
UPDATE equipos SET unidad = 1 WHERE id = '62a866f2-ebf1-45a3-2791-9fda5810d1da';
UPDATE equipos SET unidad = 1 WHERE id = '3164e564-c878-ee5b-20b4-0e14f17d7409';
UPDATE equipos SET unidad = 1 WHERE id = '0d1fc38f-37ad-4f68-99d2-2c27cb7b4581';
UPDATE equipos SET unidad = 1 WHERE id = '692996a3-e592-2ba6-2522-5bca9c3a2067';
UPDATE equipos SET unidad = 1 WHERE id = '1335afc8-34e5-83a6-5895-d601eed15215';
UPDATE equipos SET unidad = 1 WHERE id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b';
UPDATE equipos SET unidad = 1 WHERE id = '6af11163-7578-645a-6aa0-8913ec3ca32f';
UPDATE equipos SET unidad = 2 WHERE id = 'a8976056-0171-716e-6882-9396f33da548';
UPDATE equipos SET unidad = 1 WHERE id = 'de7eb3dd-5adf-2a62-0e0d-ae2f56e2d140';
UPDATE equipos SET unidad = 1 WHERE id = 'd582a5f0-e9a0-f04b-74b1-073e8af89d3f';
UPDATE equipos SET unidad = 1 WHERE id = 'a0c084f9-4cc3-0905-20be-289a80e940ca';
UPDATE equipos SET unidad = 1 WHERE id = 'ba4ad7a4-add5-648e-5e9d-572110e5ad6f';
UPDATE equipos SET unidad = 2 WHERE id = '5e0d3db1-dd86-54f9-e11c-8fdd4117a680';
UPDATE equipos SET unidad = 1 WHERE id = '146ef4f2-f841-159e-6a3b-b63e99614ca1';
UPDATE equipos SET unidad = 1 WHERE id = '2e14b11c-3fc2-adea-4f7c-70ebe080521c';
UPDATE equipos SET unidad = 1 WHERE id = '9a942fa9-3dea-19e6-7283-d558c04e0bea';
UPDATE equipos SET unidad = 1 WHERE id = '45c66de8-fb9b-9ceb-32e6-5d4c05469965';
UPDATE equipos SET unidad = 1 WHERE id = 'e2083f07-b982-865b-371c-4a8262003197';
UPDATE equipos SET unidad = 1 WHERE id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035';
UPDATE equipos SET unidad = 1 WHERE id = '8f78e4e6-9013-1195-3371-1fe5a94c5642';
UPDATE equipos SET unidad = 1 WHERE id = 'd44149cf-8c5f-8e7b-f94a-0c2f05d15785';
UPDATE equipos SET unidad = 1 WHERE id = 'df57a7c4-a2f6-b7ff-dd51-b1d327352868';
UPDATE equipos SET unidad = 2 WHERE id = 'f7b823bc-c60a-c401-8cdc-da9338ce1dba';
UPDATE equipos SET unidad = 1 WHERE id = 'b3d6011a-38cb-44bc-b14a-5c144248600a';
UPDATE equipos SET unidad = 2 WHERE id = '03b8821e-85d9-2aa5-fc66-0972b11746fa';
UPDATE equipos SET unidad = 2 WHERE id = '8beb589c-2071-7a47-35f2-2733475905fe';
UPDATE equipos SET unidad = 1 WHERE id = '4e8bae2b-3661-e0f8-b217-4afd54e866dc';
UPDATE equipos SET unidad = 1 WHERE id = '48116049-1007-e31e-a135-8f4d3aea9005';
UPDATE equipos SET unidad = 1 WHERE id = '6505cc99-87bb-f99f-1724-92342a17a673';
UPDATE equipos SET unidad = 2 WHERE id = '52f8a70a-e84b-7300-ee5f-c21dcaa116a9';
UPDATE equipos SET unidad = 1 WHERE id = '72b013bf-f09d-d1b7-af88-b7ade4edc93d';
UPDATE equipos SET unidad = 2 WHERE id = '3147e248-ac8f-27fd-8b3c-564ed0078ee9';
UPDATE equipos SET unidad = 1 WHERE id = '83efe9a9-cf4d-e628-b5ce-ed83196580de';
UPDATE equipos SET unidad = 2 WHERE id = 'b9f13aef-5ee7-0035-3b27-aec025991a10';
UPDATE equipos SET unidad = 2 WHERE id = 'c511d465-8c0d-53e6-fced-60cc7cc2c6c5';
UPDATE equipos SET unidad = 2 WHERE id = 'f12dd30c-e599-4e47-b50f-704d12c626a0';
UPDATE equipos SET unidad = 1 WHERE id = '5f225d02-32af-7d53-1405-1326f97bac62';
UPDATE equipos SET unidad = 1 WHERE id = 'ff752344-a986-6678-6a80-69950c46f210';
UPDATE equipos SET unidad = 2 WHERE id = '10937605-2df1-a801-b7c9-a9c802e7b13e';
UPDATE equipos SET unidad = 1 WHERE id = 'b50df0cf-5954-c2c8-adb7-2f6f9e9cf01c';
UPDATE equipos SET unidad = 2 WHERE id = '2626d349-be79-55af-125c-488b0841a1df';
UPDATE equipos SET unidad = 2 WHERE id = 'e9cec831-42cb-9360-8274-157b33a80112';
UPDATE equipos SET unidad = 1 WHERE id = '28aab3af-8f0d-a0dc-2971-d5e484849236';
UPDATE equipos SET unidad = 3 WHERE id = 'db687ac1-a83e-a02d-bbef-77986f6bd36f';
UPDATE equipos SET unidad = 1 WHERE id = '6e5cbfb2-f2c6-0247-ff44-4f3a1a03c64b';
UPDATE equipos SET unidad = 2 WHERE id = '9d1fa7b9-eae3-47c7-74f2-8309b4ee5cab';
UPDATE equipos SET unidad = 1 WHERE id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7';
UPDATE equipos SET unidad = 1 WHERE id = 'f322257b-16bf-cbcd-dfa5-9eda580117c0';
UPDATE equipos SET unidad = 1 WHERE id = 'dc0e8fd2-4bd1-1b21-e9a2-c57035301eed';
UPDATE equipos SET unidad = 2 WHERE id = 'a32bf6ff-7641-3779-4837-1eabee3c2d67';
UPDATE equipos SET unidad = 1 WHERE id = '0eb5b70e-7c25-5b50-57a7-7a2e9b67dd48';
UPDATE equipos SET unidad = 3 WHERE id = '628ea1b0-4155-bf48-b16a-c8058bdce12f';
UPDATE equipos SET unidad = 2 WHERE id = '53cc436f-bdd9-a160-c4a3-6ff83a1c847c';
UPDATE equipos SET unidad = 1 WHERE id = 'd9528ab2-9a9f-e863-4930-88c71ca3ab1d';
UPDATE equipos SET unidad = 1 WHERE id = '94347a4b-0805-99d4-2dbc-14620c5913d9';
UPDATE equipos SET unidad = 1 WHERE id = '0876be33-edc5-3897-30fa-2f4c53482cc5';
UPDATE equipos SET unidad = 1 WHERE id = '242409b6-f2bb-9325-0bd4-8d57f3c0f7a1';
UPDATE equipos SET unidad = 1 WHERE id = 'c8f78290-557e-bd31-7e0f-704d9c61f141';
UPDATE equipos SET unidad = 1 WHERE id = 'be63715f-b6da-61ae-6b08-ef663b6129ae';
UPDATE equipos SET unidad = 1 WHERE id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850';
UPDATE equipos SET unidad = 1 WHERE id = '1bfe45ae-dedf-046d-fc49-b05f0b19a3a2';
UPDATE equipos SET unidad = 1 WHERE id = 'e43736e0-d65e-ddcc-a3e5-9d9f2ec9687e';
UPDATE equipos SET unidad = 1 WHERE id = 'dfd1513a-243c-f663-1c67-a1eb2bd3613a';
UPDATE equipos SET unidad = 1 WHERE id = 'ace31bac-b8e5-b9b4-4755-1f5ce084295c';
UPDATE equipos SET unidad = 1 WHERE id = '0d9c2a61-1ad5-a847-e3e5-20c9ba037818';
UPDATE equipos SET unidad = 1 WHERE id = '66fae517-31ab-38d6-c0b8-8316c0f0c50b';
UPDATE equipos SET unidad = 1 WHERE id = '9b51cbe3-43c7-6e12-68a9-c6383835935c';
UPDATE equipos SET unidad = 1 WHERE id = 'a33507ed-e480-b7e0-bc6c-822103d983bc';
UPDATE equipos SET unidad = 1 WHERE id = 'dd67fc42-4968-debd-8f09-921ddbc190e4';
UPDATE equipos SET unidad = 1 WHERE id = '5083ae0b-316b-dc10-56c2-787a0f157fc0';
UPDATE equipos SET unidad = 2 WHERE id = '0d40d14b-bfd2-3f3d-5148-0cc88bd3f159';
UPDATE equipos SET unidad = 1 WHERE id = 'd908f7e8-255e-1594-b6fa-13c301108abc';
UPDATE equipos SET unidad = 4 WHERE id = 'e4698e7d-9abb-71b6-c7c8-0e11796e0069';
UPDATE equipos SET unidad = 2 WHERE id = 'ede71b5e-8180-a0a5-fec9-1c04486a4cf4';
UPDATE equipos SET unidad = 1 WHERE id = '4cdd7da4-b6b4-2f36-6680-9a471a20af02';
UPDATE equipos SET unidad = 1 WHERE id = '9f29e7c2-7906-80d6-60cf-6e4745aae68b';
UPDATE equipos SET unidad = 1 WHERE id = 'fe5120ec-1598-82ab-3fdc-02bbcdc8152b';
UPDATE equipos SET unidad = 2 WHERE id = '1ffbd7d2-b190-87cd-8429-47c9c9471bee';
UPDATE equipos SET unidad = 1 WHERE id = 'd3ef0eca-c1e8-c8ee-b118-bd574d366711';
UPDATE equipos SET unidad = 1 WHERE id = 'c2838eb7-5886-3b08-9560-95e2bcafb615';
UPDATE equipos SET unidad = 1 WHERE id = 'c445deb3-07e5-a931-cf80-d5179cbf1f25';
UPDATE equipos SET unidad = 1 WHERE id = '9a2d1aa2-cec0-2567-d10f-dda937e97440';
UPDATE equipos SET unidad = 2 WHERE id = '0a2c9027-7354-209d-d96d-22f569b2e6eb';
UPDATE equipos SET unidad = 1 WHERE id = '8ae3a8e8-f9e5-c6a6-bc15-998aeaeb2aaf';
UPDATE equipos SET unidad = 2 WHERE id = '2a155304-1e5a-8955-1f22-9516aea7f887';
UPDATE equipos SET unidad = 1 WHERE id = '43bfa29a-aecb-afd2-1746-482d46b302fa';
UPDATE equipos SET unidad = 1 WHERE id = '33be1143-51d1-232c-c19c-865c9066abf3';
UPDATE equipos SET unidad = 1 WHERE id = 'f32894ac-6495-414e-b14d-c5c783da6dfa';
