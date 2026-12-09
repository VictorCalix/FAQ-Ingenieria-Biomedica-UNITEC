import { accionReporte, accionRevision, ErrorDeUsuario, guardarBitacora, guardarSugerencia } from "./bitacora";
import { listarInventario } from "./inventario";
import type { Env, ExecutionContext } from "./tipos";

type Json = Record<string, unknown>;
type Handler = (body: Json, env: Env, ctx: ExecutionContext) => Promise<Json>;
type HandlerGet = (env: Env) => Promise<Json>;

const RUTAS = new Map<string, Handler>([
  ["/api/bitacora", guardarBitacora],
  ["/api/sugerencia", guardarSugerencia],
  ["/api/bitacora/reporte", (body, env) => accionReporte(body, env)],
  ["/api/bitacora/revision", (body, env) => accionRevision(body, env)],
]);

const RUTAS_GET = new Map<string, HandlerGet>([
  ["/api/inventario", listarInventario],
]);

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET") {
      const handlerGet = RUTAS_GET.get(url.pathname);
      if (handlerGet) return ejecutar(url.pathname, () => handlerGet(env));
    }

    const handler = request.method === "POST" ? RUTAS.get(url.pathname) : undefined;
    if (!handler) return env.ASSETS.fetch(request);

    let body: Json;
    try {
      body = await request.json() as Json;
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("JSON no es un objeto");
    } catch {
      return jsonResponse({ ok: false, error: "El cuerpo de la solicitud no es JSON válido." }, 400);
    }

    return ejecutar(url.pathname, () => handler(body, env, ctx));
  },
};

export default worker;

async function ejecutar(ruta: string, accion: () => Promise<Json>): Promise<Response> {
  try {
    return jsonResponse(await accion());
  } catch (error) {
    if (error instanceof ErrorDeUsuario) {
      return jsonResponse({ ok: false, error: error.message }, error.status);
    }
    console.error(`Error en ${ruta}:`, error);
    return jsonResponse({ ok: false, error: "Error interno del servidor. Inténtalo de nuevo." }, 500);
  }
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
