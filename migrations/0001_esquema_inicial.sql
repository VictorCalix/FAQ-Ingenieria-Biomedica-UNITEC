-- Esquema inicial de la bitácora en Cloudflare D1.
-- Fechas: `fecha` en formato YYYY-MM-DD; marcas temporales en ISO 8601 (UTC).

CREATE TABLE bitacora (
  id                       TEXT PRIMARY KEY,
  marca_temporal           TEXT NOT NULL,
  nombre                   TEXT NOT NULL,
  cuenta                   TEXT NOT NULL,
  fecha                    TEXT NOT NULL,
  correo                   TEXT NOT NULL,
  hora_inicio              TEXT NOT NULL DEFAULT '',
  hora_fin                 TEXT NOT NULL DEFAULT '',
  tipo_actividad           TEXT NOT NULL DEFAULT '',
  equipo                   TEXT NOT NULL DEFAULT '',
  accesorios               TEXT NOT NULL DEFAULT '',
  insumos                  TEXT NOT NULL DEFAULT '',
  observaciones            TEXT NOT NULL DEFAULT '',
  rev1_encargado           TEXT,
  rev1_fecha               TEXT,
  rev1_observaciones       TEXT,
  rev1_marca_temporal      TEXT,
  rev2_encargado           TEXT,
  rev2_fecha               TEXT,
  rev2_observaciones       TEXT,
  rev2_marca_temporal      TEXT,
  origen                   TEXT NOT NULL DEFAULT 'web',
  hoja_origen              TEXT
);

CREATE INDEX idx_bitacora_fecha ON bitacora (fecha);
CREATE INDEX idx_bitacora_revisadas ON bitacora (fecha) WHERE rev1_marca_temporal IS NOT NULL;
CREATE INDEX idx_bitacora_pendientes ON bitacora (marca_temporal) WHERE rev2_marca_temporal IS NULL;

-- Un registro por cada equipo usado. `inventario` es el código FUNDAEMPRESA
-- extraído de la opción del formulario ("... (inv. 36163)").
CREATE TABLE bitacora_equipos (
  bitacora_id  TEXT NOT NULL REFERENCES bitacora (id) ON DELETE CASCADE,
  posicion     INTEGER NOT NULL,
  equipo       TEXT NOT NULL,
  inventario   TEXT,
  PRIMARY KEY (bitacora_id, posicion)
);

CREATE INDEX idx_bitacora_equipos_equipo ON bitacora_equipos (equipo);
CREATE INDEX idx_bitacora_equipos_inventario ON bitacora_equipos (inventario);

CREATE TABLE sugerencias (
  id              TEXT PRIMARY KEY,
  marca_temporal  TEXT NOT NULL,
  nombre          TEXT NOT NULL,
  cuenta          TEXT NOT NULL,
  telefono        TEXT NOT NULL DEFAULT '',
  correo          TEXT NOT NULL,
  pregunta        TEXT NOT NULL DEFAULT '',
  origen          TEXT NOT NULL DEFAULT 'web'
);

CREATE INDEX idx_sugerencias_marca ON sugerencias (marca_temporal);

CREATE TABLE observaciones_generales (
  id              TEXT PRIMARY KEY,
  marca_temporal  TEXT NOT NULL,
  semana          TEXT NOT NULL,
  encargado       TEXT NOT NULL,
  observacion     TEXT NOT NULL,
  origen          TEXT NOT NULL DEFAULT 'web'
);
