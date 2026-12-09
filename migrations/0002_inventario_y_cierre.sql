-- Inventario de equipos y cierre de revisiones importadas.

-- 1 = el registro no necesita más revisiones aunque no tenga segunda revisión
-- (por ejemplo, registros importados de la página de Cesia, que tenía una sola
-- etapa de revisión).
ALTER TABLE bitacora ADD COLUMN revision_cerrada INTEGER NOT NULL DEFAULT 0;

-- Inventario de equipos. `inventario` es el código FUNDAEMPRESA y enlaza con
-- bitacora_equipos.inventario.
CREATE TABLE equipos (
  id                       TEXT PRIMARY KEY,
  inventario               TEXT UNIQUE,
  equipo                   TEXT NOT NULL,
  marca                    TEXT NOT NULL DEFAULT '',
  modelo                   TEXT NOT NULL DEFAULT '',
  serie                    TEXT NOT NULL DEFAULT '',
  ubicacion                TEXT NOT NULL DEFAULT '',
  estado                   TEXT NOT NULL DEFAULT '',
  manual_fisico            INTEGER,
  manual_digital           INTEGER,
  certificados_digitales   INTEGER,
  tiene_accesorios         INTEGER,
  accesorios               TEXT NOT NULL DEFAULT '',
  imagen_url               TEXT NOT NULL DEFAULT '',
  observaciones            TEXT NOT NULL DEFAULT '',
  registrado_por           TEXT NOT NULL DEFAULT '',
  correo_registro          TEXT NOT NULL DEFAULT '',
  fecha_registro           TEXT,
  actualizado              TEXT NOT NULL,
  origen                   TEXT NOT NULL DEFAULT 'web'
);

CREATE INDEX idx_equipos_equipo ON equipos (equipo);
CREATE INDEX idx_equipos_serie ON equipos (serie);
