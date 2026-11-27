import { runIntegrationTest } from './chunk-E56VZ34Q.js';
import { executeExplorerOperation, ExplorerError, getExplorerSpec } from './chunk-2ZGRC37M.js';
import { listIntegrations, getIntegrationDetail, updateIntegration, IntegrationUpdateError, listIntegrationLogs, INTEGRATION_AUDIT_ENTITY } from './chunk-OIBOZQOC.js';
import { OpenApiSpecError } from './chunk-NI2G532Q.js';
import { isDomainError } from './chunk-2LBP6FIX.js';
import { buildIntegrationUpdateSchema } from './chunk-UJLNOKYF.js';
import { getDefinition } from './chunk-UXG6YCBH.js';
import { runtime } from './chunk-2TOXMUPB.js';
import { z } from 'zod';

var DEFAULT_MOUNT = "integrations";
function json(body, status = 200) {
  return Response.json(body, { status });
}
var ok = (data, extra = {}) => json({ success: true, data, ...extra });
var fail = (error, status = 400, extra = {}) => json({ success: false, error, ...extra }, status);
var notFound = () => fail("Integra\xE7\xE3o n\xE3o encontrada", 404);
function logRouteError(route, method, error) {
  runtime().logger.error({ err: error, route, method }, "[integrations] Erro na rota");
}
async function resolveOwner(entry, params) {
  if (entry.owner) return entry.owner;
  if (params.id) return await getDefinition(params.id) ?? void 0;
  return null;
}
var stringMap = z.record(z.string().max(200), z.string().max(4e3));
var executeSchema = z.object({
  operation: z.string().min(1, "Informe a opera\xE7\xE3o").max(2100),
  path: stringMap.optional(),
  query: z.record(z.string().max(200), z.union([z.string().max(4e3), z.array(z.string().max(4e3)).max(50)])).optional(),
  headers: stringMap.optional(),
  body: z.string().max(1024 * 1024, "O corpo excede o limite de 1 MB").optional()
}).strict();
var BUILTIN_ROUTES = [
  {
    method: "GET",
    path: "",
    action: "view",
    async handler() {
      try {
        return ok(await listIntegrations());
      } catch (error) {
        logRouteError("/api/integrations", "GET", error);
        return fail("Erro ao listar integra\xE7\xF5es", 500);
      }
    }
  },
  {
    method: "GET",
    path: ":id",
    action: "view",
    async handler({ params }) {
      try {
        return ok(await getIntegrationDetail(params.id));
      } catch (error) {
        logRouteError("/api/integrations/[id]", "GET", error);
        return fail("Erro ao carregar a integra\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "PATCH",
    path: ":id",
    action: "edit",
    async handler({ params, request, actor }) {
      try {
        const def = await getDefinition(params.id);
        const body = await request.json().catch(() => null);
        const parsed = buildIntegrationUpdateSchema(def).safeParse(body);
        if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Dados inv\xE1lidos", 400, { code: "VALIDATION_ERROR", details: parsed.error.issues });
        const data = await updateIntegration(def.id, parsed.data, actor.id);
        return json({ success: true, data, message: "Integra\xE7\xE3o salva" });
      } catch (error) {
        if (error instanceof IntegrationUpdateError) return fail(error.message, error.status);
        logRouteError("/api/integrations/[id]", "PATCH", error);
        return fail("Erro ao salvar a integra\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "POST",
    path: ":id/test",
    action: "test",
    handler({ params, request }) {
      const id = params.id;
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          let open = true;
          const write = (event) => {
            if (!open) return;
            try {
              controller.enqueue(encoder.encode(`${JSON.stringify(event)}
`));
            } catch {
              open = false;
            }
          };
          const result = await runIntegrationTest(id, {
            source: "manual",
            signal: request.signal,
            emit: (level, message) => write({ type: "log", level, message, ts: (/* @__PURE__ */ new Date()).toISOString() })
          });
          write({ type: "result", ...result, ts: (/* @__PURE__ */ new Date()).toISOString() });
          if (open) controller.close();
        }
      });
      return new Response(stream, {
        headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" }
      });
    }
  },
  {
    method: "GET",
    path: ":id/logs",
    action: "logs",
    async handler({ params, request }) {
      try {
        const search = new URL(request.url).searchParams;
        const after = search.get("after");
        const limit = Number(search.get("limit") ?? "500");
        const afterDate = after ? new Date(after) : void 0;
        const scope = search.get("scope")?.trim().slice(0, 100) || void 0;
        const data = await listIntegrationLogs(params.id, {
          scope,
          after: afterDate && !Number.isNaN(afterDate.getTime()) ? afterDate : void 0,
          limit: Number.isFinite(limit) ? limit : 500
        });
        return ok(data);
      } catch (error) {
        logRouteError("/api/integrations/[id]/logs", "GET", error);
        return fail("Erro ao carregar os logs", 500);
      }
    }
  },
  {
    method: "POST",
    path: ":id/explore",
    action: "explore",
    async handler({ params, request, actor }) {
      try {
        const parsed = executeSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Dados inv\xE1lidos", 400, { code: "VALIDATION_ERROR" });
        return ok(await executeExplorerOperation(params.id, parsed.data, actor.id, request.signal));
      } catch (error) {
        if (error instanceof ExplorerError) return fail(error.message, error.status);
        if (error instanceof OpenApiSpecError) return fail(error.message, 422, { code: "INVALID_SPEC" });
        logRouteError("/api/integrations/[id]/explore", "POST", error);
        return fail("Erro ao executar a opera\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "GET",
    path: ":id/openapi",
    action: "explore",
    async handler({ params, request }) {
      try {
        const refresh = new URL(request.url).searchParams.get("refresh") === "1";
        return ok(await getExplorerSpec(params.id, { refresh }));
      } catch (error) {
        if (error instanceof ExplorerError) return fail(error.message, error.status);
        if (error instanceof OpenApiSpecError) return fail(error.message, 422, { code: "INVALID_SPEC" });
        logRouteError("/api/integrations/[id]/openapi", "GET", error);
        return fail("Erro ao carregar a documenta\xE7\xE3o da integra\xE7\xE3o", 500);
      }
    }
  },
  {
    method: "POST",
    path: ":id/jobs/:jobId/run",
    action: "run",
    async handler({ params, actor }) {
      const def = await getDefinition(params.id);
      if (!def?.publicFields.some((field) => field.kind === "cron-jobs")) return fail("Integra\xE7\xE3o sem rotinas", 404);
      const { CronJobRunError, runJobNow } = await import('./modules/server/scheduler.js');
      try {
        const jobId = params.jobId;
        const result = await runJobNow(jobId);
        await runtime().audit({
          userId: actor.id,
          entidade: INTEGRATION_AUDIT_ENTITY,
          entidadeId: def.id,
          acao: "ATUALIZAR",
          depois: { execucaoManual: jobId, resultado: result.ok ? "ok" : "erro", mensagem: result.message.slice(0, 500), duracaoMs: result.durationMs }
        });
        runtime().logger.info({ jobId, ok: result.ok, durationMs: result.durationMs }, "[scheduler] Rotina executada manualmente");
        return ok(result);
      } catch (error) {
        if (error instanceof CronJobRunError) return fail(error.message, error.status);
        logRouteError("/api/integrations/[id]/jobs/[jobId]/run", "POST", error);
        return fail("Erro ao executar a rotina", 500);
      }
    }
  }
];
function splitPath(path) {
  return path.split("/").filter(Boolean);
}
function matchPath(pattern, segments) {
  if (pattern.length !== segments.length) return null;
  const params = {};
  for (let index = 0; index < pattern.length; index++) {
    const part = pattern[index];
    const value = segments[index];
    if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(value);
    else if (part !== value) return null;
  }
  return params;
}
function specificity(path) {
  return splitPath(path).map((part) => part.startsWith(":") ? 0 : 1);
}
function compareSpecificity(a, b) {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const diff = (b[index] ?? 0) - (a[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
function routeEntries(mount) {
  const deps = runtime();
  const entries = [];
  for (const adapter of deps.adapters) {
    const owner = adapter.id ? deps.registry.get(adapter.id) ?? null : null;
    for (const route of adapter.routes ?? []) if ((route.mount ?? DEFAULT_MOUNT) === mount) entries.push({ route, owner });
  }
  if (mount === DEFAULT_MOUNT) for (const route of BUILTIN_ROUTES) entries.push({ route, owner: null });
  return entries.sort((a, b) => compareSpecificity(specificity(a.route.path), specificity(b.route.path)));
}
async function handleIntegrationsRequest(request, options = {}) {
  const mount = options.mount ?? DEFAULT_MOUNT;
  const segments = [...options.segments ?? []].filter(Boolean);
  const method = request.method.toUpperCase();
  let methodMismatch = false;
  for (const entry of routeEntries(mount)) {
    const params = matchPath(splitPath(entry.route.path), segments);
    if (!params) continue;
    if (entry.route.method !== method) {
      methodMismatch = true;
      continue;
    }
    const owner = await resolveOwner(entry, params);
    if (owner === void 0) return notFound();
    let context;
    if (entry.route.public) {
      context = { params, actor: { id: "anonymous" }, request };
    } else {
      const action = entry.route.action ?? (method === "GET" ? "view" : "edit");
      const actor = await runtime().authorize(request, action, owner);
      if (actor instanceof Response) return actor;
      context = { params, actor, request };
    }
    try {
      return await entry.route.handler(context);
    } catch (error) {
      if (isDomainError(error)) return json({ success: false, error: error.message, ...error.code ? { code: error.code } : {}, ...error.details !== void 0 ? { details: error.details } : {} }, error.status);
      logRouteError(`/${mount}/${segments.join("/")}`, method, error);
      return fail("Erro interno. Tente novamente.", 500);
    }
  }
  return methodMismatch ? fail("M\xE9todo n\xE3o permitido", 405) : fail("Rota n\xE3o encontrada", 404);
}
function nextIntegrationsHandlers(mount = DEFAULT_MOUNT) {
  const handle = async (request, context) => {
    const { path } = await context.params;
    return handleIntegrationsRequest(request, { mount, segments: path ?? [] });
  };
  return { GET: handle, POST: handle, PATCH: handle, PUT: handle, DELETE: handle };
}

export { DEFAULT_MOUNT, fail, handleIntegrationsRequest, json, nextIntegrationsHandlers, ok };
