-- Enlace de cada equipo de la bitácora con su ficha en `equipos`.
-- El texto de `bitacora_equipos.equipo` no se toca: los registros se siguen
-- viendo como se escribieron. `equipo_id` da acceso al código FUNDAEMPRESA,
-- la serie, la unidad y el resto de datos del equipo.
-- Sin REFERENCES: importar-migracion-inicial.mjs borra y reinserta `equipos`
-- con los mismos ids, y una llave foránea impediría ese borrado.
ALTER TABLE bitacora_equipos ADD COLUMN equipo_id TEXT;
CREATE INDEX idx_bitacora_equipos_equipo_id ON bitacora_equipos (equipo_id);

-- Registros anteriores: 116 filas enlazadas a partir del texto guardado
-- (formato actual, página de Cesia traducida por la hoja Q3, nombres de la hoja
-- 2026Q3, única unidad del modelo y accesorios del registro). La condición sobre
-- `equipo` evita enlazar una fila distinta de la revisada.
UPDATE bitacora_equipos SET equipo_id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035' WHERE bitacora_id = 'a68f09a0-6fa1-cba9-20f7-84004fd54266' AND posicion = 0 AND equipo = 'Analizador de Desfibrilador — BC Biomedical DA-2006P:'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850' WHERE bitacora_id = 'a68f09a0-6fa1-cba9-20f7-84004fd54266' AND posicion = 2 AND equipo = 'Desfibrilador - #2 — Mindray Beneheart D30:'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '9cc7bfed-2896-e311-6941-445f03ff7192' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV: Electrodos de EEG (1), Electrodos de copa (2), Headband(1)'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = 'd0264f76-ee51-a376-d592-67f3522e0512' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = 'f32894ac-6495-414e-b14d-c5c783da6dfa' WHERE bitacora_id = '50261e59-9f1d-9605-4a16-971d66266cda' AND posicion = 0 AND equipo = 'Ventilador Mecánico - #1 — Comen V3/V3A:'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '43bfa29a-aecb-afd2-1746-482d46b302fa' WHERE bitacora_id = 'b1f146da-06ce-7484-7fb4-b003a6c35c6c' AND posicion = 0 AND equipo = 'Bomba de Infusión - #10 — Mindray BeneFusion uSP:'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '8ae3a8e8-f9e5-c6a6-bc15-998aeaeb2aaf' WHERE bitacora_id = 'b1f146da-06ce-7484-7fb4-b003a6c35c6c' AND posicion = 2 AND equipo = 'Bomba de Infusión - #2 — Mindray BeneFusion uVP:'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '1017cd7d-f300-bb3a-e462-34f6a8fac16a' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = '43bfa29a-aecb-afd2-1746-482d46b302fa' WHERE bitacora_id = '70ddd406-5b2e-69b8-4ffe-30e42c642fd4' AND posicion = 0 AND equipo = 'Bomba de Infusión - #10 — Mindray BeneFusion uSP'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'f32894ac-6495-414e-b14d-c5c783da6dfa' WHERE bitacora_id = 'e45587c0-a462-b2cf-67a9-dee9b41cffa1' AND posicion = 0 AND equipo = 'Ventilador Mecánico - #1 — Comen V3/V3A'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '8ae3a8e8-f9e5-c6a6-bc15-998aeaeb2aaf' WHERE bitacora_id = '70ddd406-5b2e-69b8-4ffe-30e42c642fd4' AND posicion = 1 AND equipo = 'Bomba de Infusión - #2 — Mindray BeneFusion uVP'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '2a3dcfa1-1b78-787f-bcec-fd36a247db01' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850' WHERE bitacora_id = '4d6c6ab3-4c71-4f7a-c633-5ecb01e2bfe5' AND posicion = 0 AND equipo = 'Desfibrilador - #2 — Mindray Beneheart D30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'd3ef0eca-c1e8-c8ee-b118-bd574d366711' WHERE bitacora_id = '4d6c6ab3-4c71-4f7a-c633-5ecb01e2bfe5' AND posicion = 1 AND equipo = 'Electrocardiógrafo - #3 — ECG Digital 3 Channels Electrocardiograph'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '4d6c6ab3-4c71-4f7a-c633-5ecb01e2bfe5' AND posicion = 2 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9d1fa7b9-eae3-47c7-74f2-8309b4ee5cab' WHERE bitacora_id = '4d6c6ab3-4c71-4f7a-c633-5ecb01e2bfe5' AND posicion = 3 AND equipo = 'Monitor de Signos Vitales - #2 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '2ad7c537-96ff-f6cf-b736-4508bbc275ff' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = 'be63715f-b6da-61ae-6b08-ef663b6129ae' WHERE bitacora_id = 'b17ad108-ae58-4839-bba9-a17dc43b7ad2' AND posicion = 0 AND equipo = 'Unidad de Electrocirugía — Valleylab ForceFX'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = 'eab7db85-d175-1c55-ee4b-7c5c3cd3f366' AND posicion = 0 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = 'f2e95fa4-b319-967b-e74e-12b2c2853615' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '0b75db38-7349-bfcd-1494-0a7518cb3143' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = 'be63715f-b6da-61ae-6b08-ef663b6129ae' WHERE bitacora_id = 'bc25de62-d602-1929-d81c-7c4a88254f23' AND posicion = 0 AND equipo = 'Unidad de Electrocirugía — Valleylab ForceFX'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '67c262eb-0506-06bb-9e28-38d14c18e2a5' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '17a4a8cb-ff65-2152-dacb-f5230be7edf6' AND posicion = 0 AND equipo = 'Electroencefalógrafo — Openbci MARK IV'; -- única unidad del modelo
UPDATE bitacora_equipos SET equipo_id = '6e5cbfb2-f2c6-0247-ff44-4f3a1a03c64b' WHERE bitacora_id = '45d89e3d-57b9-7302-4ec4-20be1d52088c' AND posicion = 0 AND equipo = 'Autoclave — Sturdy SA-232'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035' WHERE bitacora_id = '91c226ba-e8bc-9d92-2e7d-687caf4c0a56' AND posicion = 0 AND equipo = 'Analizador de Desfibrilador — BC Biomedical DA-2006P'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850' WHERE bitacora_id = '91c226ba-e8bc-9d92-2e7d-687caf4c0a56' AND posicion = 1 AND equipo = 'Desfibrilador - #2 — Mindray Beneheart D30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035' WHERE bitacora_id = 'fd44e3a0-0748-6bc2-cb06-9e1a23127a95' AND posicion = 0 AND equipo = 'Analizador de Desfibrilador — BC Biomedical DA-2006P'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850' WHERE bitacora_id = 'fd44e3a0-0748-6bc2-cb06-9e1a23127a95' AND posicion = 1 AND equipo = 'Desfibrilador - #2 — Mindray Beneheart D30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850' WHERE bitacora_id = '7c66a4a7-3918-2981-b867-1b06e6c21989' AND posicion = 0 AND equipo = 'Desfibrilador 1'; -- accesorios del registro
UPDATE bitacora_equipos SET equipo_id = '8b29ca16-d6e4-b8f4-6912-99a484218812' WHERE bitacora_id = 'ca55b762-1dde-3155-18ef-e39f4704a7d0' AND posicion = 0 AND equipo = 'Medidor de Potencia — Ophir STARLITE'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850' WHERE bitacora_id = 'd34f4085-869a-d67f-27ff-592dca6a4aa8' AND posicion = 0 AND equipo = 'Desfibrilador 1'; -- accesorios del registro
UPDATE bitacora_equipos SET equipo_id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035' WHERE bitacora_id = '4c4b326e-df09-5df5-6ec9-5af2d023e985' AND posicion = 1 AND equipo = 'Analizador DE Desfibrilador 1'; -- q3
UPDATE bitacora_equipos SET equipo_id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035' WHERE bitacora_id = 'd34f4085-869a-d67f-27ff-592dca6a4aa8' AND posicion = 1 AND equipo = 'Analizador DE Desfibrilador 1'; -- q3
UPDATE bitacora_equipos SET equipo_id = '628ea1b0-4155-bf48-b16a-c8058bdce12f' WHERE bitacora_id = 'd34f4085-869a-d67f-27ff-592dca6a4aa8' AND posicion = 2 AND equipo = 'BOMBA DE Infusión 3'; -- q3
UPDATE bitacora_equipos SET equipo_id = '8b29ca16-d6e4-b8f4-6912-99a484218812' WHERE bitacora_id = '0276c9a4-140b-b588-872f-fcecd66ba837' AND posicion = 0 AND equipo = 'Medidor de Potencia — Ophir STARLITE'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = '081017bf-4a59-1b68-029c-d8d6617d990d' AND posicion = 0 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '8b29ca16-d6e4-b8f4-6912-99a484218812' WHERE bitacora_id = '2b2fbcd8-8cd7-b8df-1a3b-a5ac163bbb30' AND posicion = 0 AND equipo = 'Medidor de Potencia — Ophir STARLITE'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '5e0d3db1-dd86-54f9-e11c-8fdd4117a680' WHERE bitacora_id = '2c4fdc6b-4d16-97da-a4dc-07e0a7cbdbf7' AND posicion = 0 AND equipo = 'AMBP - ABPM50 (#2, inv. 36162)'; -- actual
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = '37e0921d-1d4f-eb81-6e59-a4a373243b95' AND posicion = 0 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'e69146cd-197a-e2b6-4b9c-61b29e151c81' WHERE bitacora_id = '2c4fdc6b-4d16-97da-a4dc-07e0a7cbdbf7' AND posicion = 1 AND equipo = 'Analizador de Flujo de Gas - VT650 (#1, inv. 39423)'; -- actual
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = '72c7965a-3b98-3ee2-dda6-f4fd6970c8ed' AND posicion = 0 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = 'a38158c1-50bb-30a0-3d76-d94aa18a493e' AND posicion = 0 AND equipo = 'Ultracortex - #1 — Openbci MARK IV'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = '1071e7b9-c47b-9adf-415c-69d952cd4944' AND posicion = 0 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '980975c6-e5a3-dd72-a5bf-4eee37a2dd28' AND posicion = 0 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '33be1143-51d1-232c-c19c-865c9066abf3' WHERE bitacora_id = 'b778e55d-2874-3f86-a829-f3bbfcdbfafa' AND posicion = 0 AND equipo = 'Analizador de Calidad del Aire Interior — TSI 7545'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9f29e7c2-7906-80d6-60cf-6e4745aae68b' WHERE bitacora_id = 'b778e55d-2874-3f86-a829-f3bbfcdbfafa' AND posicion = 1 AND equipo = 'Balómetro — TSI ALNOR'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'be63715f-b6da-61ae-6b08-ef663b6129ae' WHERE bitacora_id = '60d985ad-5b26-a4db-76e1-098fe6854983' AND posicion = 0 AND equipo = 'Unidad de Electrocirugía — Valleylab ForceFX'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '6dfdc0c9-8609-932e-c57e-7515c3822b87' AND posicion = 0 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'f32894ac-6495-414e-b14d-c5c783da6dfa' WHERE bitacora_id = 'adf4b935-18ba-6e1b-1b19-2c024bf2b7ba' AND posicion = 0 AND equipo = 'Ventilador Mecánico - #1 — Comen V3/V3A'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '01a614ab-48aa-bd0f-cf39-a3477a619846' AND posicion = 0 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9d1fa7b9-eae3-47c7-74f2-8309b4ee5cab' WHERE bitacora_id = '01a614ab-48aa-bd0f-cf39-a3477a619846' AND posicion = 1 AND equipo = 'Monitor de Signos Vitales - #2 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0d9c2a61-1ad5-a847-e3e5-20c9ba037818' WHERE bitacora_id = '01a614ab-48aa-bd0f-cf39-a3477a619846' AND posicion = 2 AND equipo = 'Monitor de Signos Vitales - #3 — Comen C50'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0eb5b70e-7c25-5b50-57a7-7a2e9b67dd48' WHERE bitacora_id = '35b5bf78-adb7-282c-516b-6d70414679bb' AND posicion = 0 AND equipo = 'Analizador de Seguridad Eléctrica - #1 — BC Biomedical SA-2010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9b51cbe3-43c7-6e12-68a9-c6383835935c' WHERE bitacora_id = 'b5a58374-db13-468d-f52d-e5cf8d35b53d' AND posicion = 0 AND equipo = 'Ultrasonido - #1 — Mindray DP-30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '35b5bf78-adb7-282c-516b-6d70414679bb' AND posicion = 1 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '89ae1afa-8538-1a2b-e07f-c52534f2a04b' WHERE bitacora_id = 'b5a58374-db13-468d-f52d-e5cf8d35b53d' AND posicion = 1 AND equipo = 'Ultrasonido - #2 — General Electric 517700'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'e39bf17d-86f6-7f60-f4b4-0e8c9ae63779' WHERE bitacora_id = '35b5bf78-adb7-282c-516b-6d70414679bb' AND posicion = 2 AND equipo = 'Simulador de NIBP — BC Biomedical NIBP-1010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '5e0d3db1-dd86-54f9-e11c-8fdd4117a680' WHERE bitacora_id = '0bb58110-3dc4-c7cd-10de-209cc1c3d76f' AND posicion = 0 AND equipo = 'AMBP - ABPM50 (#2, inv. 36162)'; -- actual
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = '424bdf89-a720-18a0-0785-835e63949359' AND posicion = 0 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9b51cbe3-43c7-6e12-68a9-c6383835935c' WHERE bitacora_id = 'c2ac9e40-e4e1-0b86-8dcc-fd60ad8a0057' AND posicion = 0 AND equipo = 'Ultrasonido - #1 — Mindray DP-30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'a8976056-0171-716e-6882-9396f33da548' WHERE bitacora_id = 'c4f7acdb-8fcb-5125-ef75-66caec0271f3' AND posicion = 0 AND equipo = 'Electrocardiógrafo - #2 — Contec ECG 100G'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0d1fc38f-37ad-4f68-99d2-2c27cb7b4581' WHERE bitacora_id = 'c5f86dfc-5685-8048-2b19-c9d3723b556e' AND posicion = 0 AND equipo = 'Analizador de Agente Anestésico - AA-8000 (#1, inv. 18018)'; -- actual
UPDATE bitacora_equipos SET equipo_id = '89ae1afa-8538-1a2b-e07f-c52534f2a04b' WHERE bitacora_id = 'c2ac9e40-e4e1-0b86-8dcc-fd60ad8a0057' AND posicion = 1 AND equipo = 'Ultrasonido - #2 — General Electric 517700'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'd3ef0eca-c1e8-c8ee-b118-bd574d366711' WHERE bitacora_id = 'c4f7acdb-8fcb-5125-ef75-66caec0271f3' AND posicion = 1 AND equipo = 'Electrocardiógrafo - #3 — ECG Digital 3 Channels Electrocardiograph'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '146ef4f2-f841-159e-6a3b-b63e99614ca1' WHERE bitacora_id = 'c5f86dfc-5685-8048-2b19-c9d3723b556e' AND posicion = 1 AND equipo = 'AMBP - ABPM50 (#1, inv. 36163)'; -- actual
UPDATE bitacora_equipos SET equipo_id = '6af11163-7578-645a-6aa0-8913ec3ca32f' WHERE bitacora_id = '4f160501-ff9d-a051-3812-da2faa1aa2bb' AND posicion = 0 AND equipo = 'Electrocardiógrafo - #1 — Contec ECG 100G'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6af11163-7578-645a-6aa0-8913ec3ca32f' WHERE bitacora_id = '54ffebbc-41ed-beca-4577-32dacf291d82' AND posicion = 0 AND equipo = 'Electrocardiógrafo - #1 — Contec ECG 100G'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0eb5b70e-7c25-5b50-57a7-7a2e9b67dd48' WHERE bitacora_id = '1be932a7-e5e3-2663-b9bc-d02af9ad6e5c' AND posicion = 0 AND equipo = 'Analizador de Seguridad Eléctrica - #1 — BC Biomedical SA-2010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0eb5b70e-7c25-5b50-57a7-7a2e9b67dd48' WHERE bitacora_id = '401aca6d-bff0-c164-2691-0f080f8f6e7b' AND posicion = 0 AND equipo = 'Analizador de Seguridad Eléctrica - #1 — BC Biomedical SA-2010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '4b084107-3b14-b1af-f182-5b54d79fe5b1' AND posicion = 0 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '146ef4f2-f841-159e-6a3b-b63e99614ca1' WHERE bitacora_id = 'b5995b84-f200-d0ef-9f48-c75f34797bc2' AND posicion = 0 AND equipo = 'AMBP - #1 — Contec ABPM50'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6af11163-7578-645a-6aa0-8913ec3ca32f' WHERE bitacora_id = 'fbb5bd79-5658-3d34-e721-423e33cce7d3' AND posicion = 0 AND equipo = 'Electrocardiógrafo - #1 — Contec ECG 100G'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '1be932a7-e5e3-2663-b9bc-d02af9ad6e5c' AND posicion = 1 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '1335afc8-34e5-83a6-5895-d601eed15215' WHERE bitacora_id = '401aca6d-bff0-c164-2691-0f080f8f6e7b' AND posicion = 1 AND equipo = 'Phantom Ultrasonido — Cirs 054GS'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'e39bf17d-86f6-7f60-f4b4-0e8c9ae63779' WHERE bitacora_id = '1be932a7-e5e3-2663-b9bc-d02af9ad6e5c' AND posicion = 2 AND equipo = 'Simulador de NIBP — BC Biomedical NIBP-1010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9b51cbe3-43c7-6e12-68a9-c6383835935c' WHERE bitacora_id = '401aca6d-bff0-c164-2691-0f080f8f6e7b' AND posicion = 2 AND equipo = 'Ultrasonido - #1 — Mindray DP-30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'e69146cd-197a-e2b6-4b9c-61b29e151c81' WHERE bitacora_id = '610053b2-ebe1-55eb-06d1-308e5b87cf60' AND posicion = 0 AND equipo = 'Analizador de Flujo de Gas — Fluke Biomedical VT650'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0eb5b70e-7c25-5b50-57a7-7a2e9b67dd48' WHERE bitacora_id = '610053b2-ebe1-55eb-06d1-308e5b87cf60' AND posicion = 1 AND equipo = 'Analizador de Seguridad Eléctrica - #1 — BC Biomedical SA-2010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'f32894ac-6495-414e-b14d-c5c783da6dfa' WHERE bitacora_id = '610053b2-ebe1-55eb-06d1-308e5b87cf60' AND posicion = 2 AND equipo = 'Ventilador Mecánico - #1 — Comen V3/V3A'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '665f7112-9533-959b-2428-eca28ccc4a32' AND posicion = 0 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '343e97b8-d7cd-2435-dec9-29d9cfe4bbe7' WHERE bitacora_id = '6889460e-7ba3-0d7e-6bca-4fdc557e6540' AND posicion = 0 AND equipo = 'Monitor de Signos Vitales - #1 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9d1fa7b9-eae3-47c7-74f2-8309b4ee5cab' WHERE bitacora_id = '3d606c8b-0f2a-725c-6e8d-5cb94ff1bf78' AND posicion = 0 AND equipo = 'Monitor de Signos Vitales - #2 — Edan X12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'a32bf6ff-7641-3779-4837-1eabee3c2d67' WHERE bitacora_id = '4b98e6f3-3c13-844b-6bc8-1d962ae14b89' AND posicion = 0 AND equipo = 'Analizador de Seguridad Eléctrica - #2 — BC Biomedical SA-2010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'e69146cd-197a-e2b6-4b9c-61b29e151c81' WHERE bitacora_id = 'f24d19f4-4f3c-9d4c-d45f-9ad63bc0894e' AND posicion = 0 AND equipo = 'Analizador de Flujo de Gas — Fluke Biomedical VT650'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '1335afc8-34e5-83a6-5895-d601eed15215' WHERE bitacora_id = '4b98e6f3-3c13-844b-6bc8-1d962ae14b89' AND posicion = 1 AND equipo = 'Phantom Ultrasonido — Cirs 054GS'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'a32bf6ff-7641-3779-4837-1eabee3c2d67' WHERE bitacora_id = 'f24d19f4-4f3c-9d4c-d45f-9ad63bc0894e' AND posicion = 1 AND equipo = 'Analizador de Seguridad Eléctrica - #2 — BC Biomedical SA-2010'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'f32894ac-6495-414e-b14d-c5c783da6dfa' WHERE bitacora_id = 'f24d19f4-4f3c-9d4c-d45f-9ad63bc0894e' AND posicion = 2 AND equipo = 'Ventilador Mecánico - #1 — Comen V3/V3A'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0d1fc38f-37ad-4f68-99d2-2c27cb7b4581' WHERE bitacora_id = '68bc3917-5315-1fc8-d0d5-783d59159d4f' AND posicion = 0 AND equipo = 'Analizador de Agente Anestésico — BC Biomedical AA-8000'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '5083ae0b-316b-dc10-56c2-787a0f157fc0' WHERE bitacora_id = '68bc3917-5315-1fc8-d0d5-783d59159d4f' AND posicion = 1 AND equipo = 'Máquina de Anestesia — Nanjing Superstar S6100'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '0d1fc38f-37ad-4f68-99d2-2c27cb7b4581' WHERE bitacora_id = 'd3023d17-7c05-018a-4d89-419ae37241db' AND posicion = 0 AND equipo = 'Analizador de Agente Anestésico — BC Biomedical AA-8000'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '5083ae0b-316b-dc10-56c2-787a0f157fc0' WHERE bitacora_id = 'd3023d17-7c05-018a-4d89-419ae37241db' AND posicion = 1 AND equipo = 'Máquina de Anestesia — Nanjing Superstar S6100'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '5e0d3db1-dd86-54f9-e11c-8fdd4117a680' WHERE bitacora_id = 'a24ded71-a2b6-3af3-13a3-ece2933a253e' AND posicion = 0 AND equipo = 'AMBP - #2 — Contec ABPM50'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '692996a3-e592-2ba6-2522-5bca9c3a2067' WHERE bitacora_id = 'a24ded71-a2b6-3af3-13a3-ece2933a253e' AND posicion = 1 AND equipo = 'Analizador de Unidad Electroquirúrgica — BC Biomedical ESU-2300'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'a0c084f9-4cc3-0905-20be-289a80e940ca' WHERE bitacora_id = 'a24ded71-a2b6-3af3-13a3-ece2933a253e' AND posicion = 2 AND equipo = 'Holter ECG - #1 — Contec TLC 5007'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'be63715f-b6da-61ae-6b08-ef663b6129ae' WHERE bitacora_id = 'a24ded71-a2b6-3af3-13a3-ece2933a253e' AND posicion = 3 AND equipo = 'Unidad de Electrocirugía — Valleylab ForceFX'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'c2838eb7-5886-3b08-9560-95e2bcafb615' WHERE bitacora_id = '067f542e-a18e-3f0b-ecbf-9824b61a44ed' AND posicion = 0 AND equipo = 'Ultracortex - #1 — Openbci MARK IV'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '5e0d3db1-dd86-54f9-e11c-8fdd4117a680' WHERE bitacora_id = '7f94ac54-f247-0ff0-a6f5-c035a4375713' AND posicion = 0 AND equipo = 'AMBP - #2 — Contec ABPM50'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'a0c084f9-4cc3-0905-20be-289a80e940ca' WHERE bitacora_id = '7f94ac54-f247-0ff0-a6f5-c035a4375713' AND posicion = 1 AND equipo = 'Holter ECG - #1 — Contec TLC 5007'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '5e0d3db1-dd86-54f9-e11c-8fdd4117a680' WHERE bitacora_id = '0310568c-7b85-6a4f-53e6-1c6c7c70a9f7' AND posicion = 0 AND equipo = 'AMBP - #2 — Contec ABPM50'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '9b51cbe3-43c7-6e12-68a9-c6383835935c' WHERE bitacora_id = 'e64f3a58-3891-cffd-a5fd-0dd3dfd115b1' AND posicion = 0 AND equipo = 'Ultrasonido - #1 — Mindray DP-30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'a0c084f9-4cc3-0905-20be-289a80e940ca' WHERE bitacora_id = '0310568c-7b85-6a4f-53e6-1c6c7c70a9f7' AND posicion = 1 AND equipo = 'Holter ECG - #1 — Contec TLC 5007'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035' WHERE bitacora_id = '0028adf3-7b86-870c-5ec2-a80b4d8dfb9c' AND posicion = 0 AND equipo = 'Analizador de Desfibrilador — BC Biomedical DA-2006P'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'f29c3870-2362-f40d-6bcc-275a661da9a5' WHERE bitacora_id = '0028adf3-7b86-870c-5ec2-a80b4d8dfb9c' AND posicion = 1 AND equipo = 'Desfibrilador - #1 — Medtronic Lifepack12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '6ac959d6-49ef-2273-3d5a-0d98ceaab850' WHERE bitacora_id = '0028adf3-7b86-870c-5ec2-a80b4d8dfb9c' AND posicion = 2 AND equipo = 'Desfibrilador - #2 — Mindray Beneheart D30'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '2e14b11c-3fc2-adea-4f7c-70ebe080521c' WHERE bitacora_id = '77f875ef-0516-792d-3a82-a92b5e2ad4aa' AND posicion = 0 AND equipo = 'Monitor Fetal — Contec CMS800G'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '1bffdf8b-9215-b6e8-6b3b-e5877c288035' WHERE bitacora_id = '96cd879a-d4c9-6b1e-b4fc-a688512e4c5d' AND posicion = 0 AND equipo = 'Analizador de Desfibrilador — BC Biomedical DA-2006P'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'f29c3870-2362-f40d-6bcc-275a661da9a5' WHERE bitacora_id = '96cd879a-d4c9-6b1e-b4fc-a688512e4c5d' AND posicion = 1 AND equipo = 'Desfibrilador - #1 — Medtronic Lifepack12'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '3164e564-c878-ee5b-20b4-0e14f17d7409' WHERE bitacora_id = '4846a276-8340-75a3-3b0e-59eeeced84bd' AND posicion = 0 AND equipo = 'Analizador de Bomba de Infusión — BC Biomedical IPA-3400'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'b3119b92-a0a5-f41d-5914-f19b1e2c8c0b' WHERE bitacora_id = '4846a276-8340-75a3-3b0e-59eeeced84bd' AND posicion = 1 AND equipo = 'Analizador de Incubadora — Fluke Biomedical INCU II'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '43bfa29a-aecb-afd2-1746-482d46b302fa' WHERE bitacora_id = '4846a276-8340-75a3-3b0e-59eeeced84bd' AND posicion = 2 AND equipo = 'Bomba de Infusión - #10 — Mindray BeneFusion uSP'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = '4846a276-8340-75a3-3b0e-59eeeced84bd' AND posicion = 3 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '3164e564-c878-ee5b-20b4-0e14f17d7409' WHERE bitacora_id = 'fed1613f-45e9-180b-b034-3d3d7ce999c7' AND posicion = 0 AND equipo = 'Analizador de Bomba de Infusión — BC Biomedical IPA-3400'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'b3119b92-a0a5-f41d-5914-f19b1e2c8c0b' WHERE bitacora_id = 'fed1613f-45e9-180b-b034-3d3d7ce999c7' AND posicion = 1 AND equipo = 'Analizador de Incubadora — Fluke Biomedical INCU II'; -- cesia
UPDATE bitacora_equipos SET equipo_id = '8ae3a8e8-f9e5-c6a6-bc15-998aeaeb2aaf' WHERE bitacora_id = 'fed1613f-45e9-180b-b034-3d3d7ce999c7' AND posicion = 2 AND equipo = 'Bomba de Infusión - #2 — Mindray BeneFusion uVP'; -- cesia
UPDATE bitacora_equipos SET equipo_id = 'd44bf7c3-5dd8-3c2f-0621-846c4da3476b' WHERE bitacora_id = 'fed1613f-45e9-180b-b034-3d3d7ce999c7' AND posicion = 3 AND equipo = 'Incubadora — Ari AI - 1B'; -- cesia

-- El código guardado es el de la ficha enlazada.
UPDATE bitacora_equipos
SET inventario = (SELECT e.inventario FROM equipos e WHERE e.id = bitacora_equipos.equipo_id)
WHERE equipo_id IS NOT NULL;

-- Simulador de Paciente #1 (página de Cesia) = inv. 18023, que no está en la hoja
-- INV_BMD_EQUIPOS Q4: se guarda el código hasta que la unidad esté en `equipos`.
UPDATE bitacora_equipos SET inventario = '18023' WHERE bitacora_id = '980975c6-e5a3-dd72-a5bf-4eee37a2dd28' AND posicion = 1 AND equipo = 'Simulador de Paciente - #1 — BC Biomedical PS-2220';
UPDATE bitacora_equipos SET inventario = '18023' WHERE bitacora_id = '35b5bf78-adb7-282c-516b-6d70414679bb' AND posicion = 3 AND equipo = 'Simulador de Paciente - #1 — BC Biomedical PS-2220';
UPDATE bitacora_equipos SET inventario = '18023' WHERE bitacora_id = '1be932a7-e5e3-2663-b9bc-d02af9ad6e5c' AND posicion = 3 AND equipo = 'Simulador de Paciente - #1 — BC Biomedical PS-2220';
UPDATE bitacora_equipos SET inventario = '18023' WHERE bitacora_id = '665f7112-9533-959b-2428-eca28ccc4a32' AND posicion = 1 AND equipo = 'Simulador de Paciente - #1 — BC Biomedical PS-2220';
UPDATE bitacora_equipos SET inventario = '18023' WHERE bitacora_id = '3d606c8b-0f2a-725c-6e8d-5cb94ff1bf78' AND posicion = 1 AND equipo = 'Simulador de Paciente - #1 — BC Biomedical PS-2220';
