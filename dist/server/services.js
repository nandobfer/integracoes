import { DomainError } from "../core/errors.js";
import { runtime } from "./runtime.js";
/**
 * Serviços centrais injetados pelo app, com a forma que o código da central usa: banco (`dbConnect`),
 * auditoria (`recordAudit`), logger estruturado (`logger`/`loggerFor`), eventos de tela
 * (`publishAppEvent`) e o ator de sistema. Tudo delega às dependências de `createIntegrationsServer`.
 */
export const dbConnect = () => runtime().connect();
export const AcaoAuditoria = {
    CRIAR: "CRIAR",
    ATUALIZAR: "ATUALIZAR",
    EXCLUIR: "EXCLUIR",
    IMPORTAR: "IMPORTAR",
    EXECUTAR: "EXECUTAR",
};
/** Registra um evento de auditoria. Nunca lança: falha de auditoria é logada e não derruba a operação. */
export async function recordAudit(input) {
    try {
        await runtime().audit(input);
    }
    catch (error) {
        runtime().logger.error({ err: error, userId: input.userId, entidade: input.entidade, entidadeId: input.entidadeId, acao: input.acao }, "Falha ao gravar auditoria");
    }
}
function withBindings(bindings, fn) {
    return (obj, msg) => {
        const merged = obj && typeof obj === "object" && !(obj instanceof Error) ? { ...bindings, ...obj } : { ...bindings, msg: obj };
        fn(runtime().logger)(merged, msg);
    };
}
/** Logger filho com contexto (ex.: `userId`, `integrationId`). */
export function loggerFor(bindings) {
    const clean = Object.fromEntries(Object.entries(bindings).filter(([, value]) => value !== undefined));
    return {
        info: withBindings(clean, (l) => l.info.bind(l)),
        warn: withBindings(clean, (l) => l.warn.bind(l)),
        error: withBindings(clean, (l) => l.error.bind(l)),
        debug: withBindings(clean, (l) => (l.debug ?? l.info).bind(l)),
    };
}
/** Logger do app (o injetado). */
export const logger = loggerFor({});
/** Publica um evento de tela (canal geral do app). Nunca lança. */
export async function publishAppEvent(event, payload) {
    try {
        await runtime().realtime?.publishAppEvent?.(event, payload);
    }
    catch (error) {
        runtime().logger.warn({ err: error, event }, "[integrations] Falha ao publicar evento");
    }
}
/** Executa `task` depois de a resposta sair (`afterResponse` do app); erros só vão para o log. */
export function runAfterResponse(label, task) {
    const safe = async () => {
        try {
            await task();
        }
        catch (error) {
            runtime().logger.error({ err: error, task: label }, "[after-response] Falha na tarefa em segundo plano");
        }
    };
    const schedule = runtime().afterResponse;
    if (schedule) {
        try {
            schedule(safe);
            return;
        }
        catch {
            // Fora do escopo de uma requisição: roda na hora.
        }
    }
    void safe();
}
/** Ator das gravações feitas pelo próprio sistema (rotinas, registros automáticos). */
export function systemActorId() {
    return runtime().systemActorId ?? "system";
}
// ---------------------------------------------------------------------------
// Rotas dos adaptadores
// ---------------------------------------------------------------------------
export { DomainError } from "../core/errors.js";
/** `DomainError` desta biblioteca ou de mesmo formato vindo do app (`name` + `status` numérico). */
export function isDomainError(error) {
    if (error instanceof DomainError)
        return true;
    const candidate = error;
    return Boolean(candidate) && candidate.name === "DomainError" && typeof candidate.status === "number" && typeof candidate.message === "string";
}
export function okResponse(data, init) {
    return Response.json({ success: true, data }, init);
}
export function failResponse(status, error, code, details) {
    return Response.json({ success: false, error, ...(code ? { code } : {}), ...(details !== undefined ? { details } : {}) }, { status });
}
export function validationErrorResponse(error) {
    return failResponse(400, "Dados inválidos", "VALIDATION_ERROR", error.issues);
}
/** Lê e valida o corpo JSON com o schema Zod; devolve a resposta 400 pronta em caso de erro. */
export async function parseBody(req, schema) {
    let raw;
    try {
        raw = await req.json();
    }
    catch {
        return { ok: false, response: failResponse(400, "Corpo da requisição inválido", "INVALID_JSON") };
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success)
        return { ok: false, response: validationErrorResponse(parsed.error) };
    return { ok: true, data: parsed.data };
}
/**
 * Rota de adaptador com o mesmo tratamento das rotas do app: `DomainError` vira a resposta
 * padronizada; qualquer outro erro é logado e vira 500.
 */
export function route(method, path, handler, options = {}) {
    return {
        ...options,
        method,
        path,
        async handler(context) {
            try {
                return await handler(context);
            }
            catch (error) {
                if (isDomainError(error))
                    return failResponse(error.status, error.message, error.code, error.details);
                runtime().logger.error({ err: error, route: new URL(context.request.url).pathname, method }, "[integrations] Erro na rota");
                return failResponse(500, "Erro interno. Tente novamente.");
            }
        },
    };
}
