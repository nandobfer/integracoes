import { DomainError } from './chunk-N7TAZHQI.js';
import { runtime } from './chunk-2TOXMUPB.js';

// src/server/services.ts
var dbConnect = () => runtime().connect();
var AcaoAuditoria = {
  CRIAR: "CRIAR",
  ATUALIZAR: "ATUALIZAR",
  EXCLUIR: "EXCLUIR",
  IMPORTAR: "IMPORTAR",
  EXECUTAR: "EXECUTAR"
};
async function recordAudit(input) {
  try {
    await runtime().audit(input);
  } catch (error) {
    runtime().logger.error({ err: error, userId: input.userId, entidade: input.entidade, entidadeId: input.entidadeId, acao: input.acao }, "Falha ao gravar auditoria");
  }
}
function withBindings(bindings, fn) {
  return (obj, msg) => {
    const merged = obj && typeof obj === "object" && !(obj instanceof Error) ? { ...bindings, ...obj } : { ...bindings, msg: obj };
    fn(runtime().logger)(merged, msg);
  };
}
function loggerFor(bindings) {
  const clean = Object.fromEntries(Object.entries(bindings).filter(([, value]) => value !== void 0));
  return {
    info: withBindings(clean, (l) => l.info.bind(l)),
    warn: withBindings(clean, (l) => l.warn.bind(l)),
    error: withBindings(clean, (l) => l.error.bind(l)),
    debug: withBindings(clean, (l) => (l.debug ?? l.info).bind(l))
  };
}
var logger = loggerFor({});
async function publishAppEvent(event, payload) {
  try {
    await runtime().realtime?.publishAppEvent?.(event, payload);
  } catch (error) {
    runtime().logger.warn({ err: error, event }, "[integrations] Falha ao publicar evento");
  }
}
function runAfterResponse(label, task) {
  const safe = async () => {
    try {
      await task();
    } catch (error) {
      runtime().logger.error({ err: error, task: label }, "[after-response] Falha na tarefa em segundo plano");
    }
  };
  const schedule = runtime().afterResponse;
  if (schedule) {
    try {
      schedule(safe);
      return;
    } catch {
    }
  }
  void safe();
}
function systemActorId() {
  return runtime().systemActorId ?? "system";
}
function isDomainError(error) {
  if (error instanceof DomainError) return true;
  const candidate = error;
  return Boolean(candidate) && candidate.name === "DomainError" && typeof candidate.status === "number" && typeof candidate.message === "string";
}
function okResponse(data, init) {
  return Response.json({ success: true, data }, init);
}
function failResponse(status, error, code, details) {
  return Response.json({ success: false, error, ...code ? { code } : {}, ...details !== void 0 ? { details } : {} }, { status });
}
function validationErrorResponse(error) {
  return failResponse(400, "Dados inv\xE1lidos", "VALIDATION_ERROR", error.issues);
}
async function parseBody(req, schema) {
  let raw;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, response: failResponse(400, "Corpo da requisi\xE7\xE3o inv\xE1lido", "INVALID_JSON") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, response: validationErrorResponse(parsed.error) };
  return { ok: true, data: parsed.data };
}
function route(method, path, handler, options = {}) {
  return {
    ...options,
    method,
    path,
    async handler(context) {
      try {
        return await handler(context);
      } catch (error) {
        if (isDomainError(error)) return failResponse(error.status, error.message, error.code, error.details);
        runtime().logger.error({ err: error, route: new URL(context.request.url).pathname, method }, "[integrations] Erro na rota");
        return failResponse(500, "Erro interno. Tente novamente.");
      }
    }
  };
}

export { AcaoAuditoria, dbConnect, failResponse, isDomainError, logger, loggerFor, okResponse, parseBody, publishAppEvent, recordAudit, route, runAfterResponse, systemActorId, validationErrorResponse };
