// Tipos mínimos del runtime de Cloudflare Workers usados por este proyecto.

export interface AssetFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface D1Meta {
  changes: number;
  rows_read?: number;
  rows_written?: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: D1Meta;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export interface Env {
  ASSETS: AssetFetcher;
  DB: D1Database;
  /** Inicio de cada trimestre (10 semanas): "2026-Q3=2026-07-20, 2026-Q4=2026-10-12". */
  BITACORA_TRIMESTRES?: string;
  /** Números de cuenta o TH separados por coma que no pueden enviar sugerencias. */
  SUGERENCIAS_BLACKLIST_CUENTAS?: string;
  BITACORA_REVISION_PASSWORD_HASH?: string;
  /** "on" para copiar cada registro nuevo a Google Sheets como respaldo. */
  SHEETS_MIRROR?: string;
  BITACORA_WEBHOOK_URL?: string;
  BITACORA_WEBHOOK_TOKEN?: string;
  BITACORA_SHEET_NAME?: string;
  SUGERENCIAS_SHEET_NAME?: string;
  BITACORA_SPREADSHEET_ID?: string;
}

export interface FilaBitacora {
  id: string;
  marca_temporal: string;
  nombre: string;
  cuenta: string;
  fecha: string;
  correo: string;
  hora_inicio: string;
  hora_fin: string;
  tipo_actividad: string;
  equipo: string;
  accesorios: string;
  insumos: string;
  observaciones: string;
  rev1_encargado: string | null;
  rev1_fecha: string | null;
  rev1_observaciones: string | null;
  rev1_marca_temporal: string | null;
  rev2_encargado: string | null;
  rev2_fecha: string | null;
  rev2_observaciones: string | null;
  rev2_marca_temporal: string | null;
  revision_cerrada: number;
}
