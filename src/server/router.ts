import { z } from "zod"
import type { IntegrationDefinition } from "../core/definition"
import { buildIntegrationUpdateSchema, type IntegrationUpdateInput } from "../core/schemas"
import type { IntegrationTestEvent } from "../core/dto"
import type { HttpMethod, IntegrationRoute, IntegrationRouteContext } from "./adapter"
import { getDefinition } from "./registry-runtime"
import { runtime, type IntegrationAction } from "./runtime"
import { getIntegrationDetail, IntegrationUpdateError, INTEGRATION_AUDIT_ENTITY, listIntegrationLogs, listIntegrations, revealIntegrationSecret, updateIntegration } from "./service"
import { runIntegrationTest } from "./test-runner"
import { isDomainError } from "./services"
import { ExplorerError, executeExplorerOperation, getExplorerSpec } from "./openapi/explorer-service"
import { OpenApiSpecError } from "./openapi/parser"

/**
 * Roteador HTTP da central (Request/Response Web). O app monta um catch-all por ponto de montagem
 * (no Next: `src/app/api/integrations/[[...path]]/route.ts`, catch-all OPCIONAL porque a raiz é a lista →
 * `handleIntegrationsRequest(req, { mount: "integrations", segments })`; pontos de montagem sem rota na raiz usam
 * `[...path]`). Rotas genéricas e rotas próprias dos adaptadores são DADOS: nenhuma
 * pasta fixa do Next é exigida.
 */

export const DEFAULT_MOUNT = "integrations"

export function json(body: unknown, status = 200): Response {
    return Response.json(body, { status })
}

export const ok = (data: unknown, extra: Record<string, unknown> = {}) => json({ success: true, data, ...extra })
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) => json({ success: false, error, ...extra }, status)

const notFound = () => fail("Integração não encontrada", 404)

/** Verificador do app para a requisição (`permissions`); sem ele, tudo liberado. */
async function permissionCheck(request: Request) {
    return runtime().permissions?.(request)
}

function logRouteError(route: string, method: string, error: unknown) {
    runtime().logger.error({ err: error, route, method }, "[integrations] Erro na rota")
}

interface RouteEntry {
    route: IntegrationRoute
    /** Definição dona da rota (rotas de adaptador por `id`); `null` nas genéricas e nas por `kind`. */
    owner: IntegrationDefinition | null
}

/** `:id` resolve a definição da própria URL (rotas genéricas e por `kind`). */
async function resolveOwner(entry: RouteEntry, params: Record<string, string>): Promise<IntegrationDefinition | null | undefined> {
    if (entry.owner) return entry.owner
    if (params.id) return (await getDefinition(params.id)) ?? undefined
    return null
}

const stringMap = z.record(z.string().max(200), z.string().max(4000))
const executeSchema = z
    .object({
        operation: z.string().min(1, "Informe a operação").max(2100),
        path: stringMap.optional(),
        query: z.record(z.string().max(200), z.union([z.string().max(4000), z.array(z.string().max(4000)).max(50)])).optional(),
        headers: stringMap.optional(),
        body: z.string().max(1024 * 1024, "O corpo excede o limite de 1 MB").optional(),
    })
    .strict()

const BUILTIN_ROUTES: IntegrationRoute[] = [
    {
        method: "GET",
        path: "",
        action: "view",
        async handler({ request }) {
            try {
                return ok(await listIntegrations(await permissionCheck(request)))
            } catch (error) {
                logRouteError("/api/integrations", "GET", error)
                return fail("Erro ao listar integrações", 500)
            }
        },
    },
    {
        method: "GET",
        path: ":id",
        action: "view",
        async handler({ params, request }) {
            try {
                return ok(await getIntegrationDetail(params.id!, await permissionCheck(request)))
            } catch (error) {
                logRouteError("/api/integrations/[id]", "GET", error)
                return fail("Erro ao carregar a integração", 500)
            }
        },
    },
    {
        method: "PATCH",
        path: ":id",
        action: "edit",
        async handler({ params, request, actor }) {
            try {
                const def = (await getDefinition(params.id!))!
                const body = await request.json().catch(() => null)
                const parsed = buildIntegrationUpdateSchema(def).safeParse(body)
                if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Dados inválidos", 400, { code: "VALIDATION_ERROR", details: parsed.error.issues })
                const data = await updateIntegration(def.id, parsed.data as IntegrationUpdateInput, actor.id, await permissionCheck(request))
                return json({ success: true, data, message: "Integração salva" })
            } catch (error) {
                if (error instanceof IntegrationUpdateError) return fail(error.message, error.status)
                logRouteError("/api/integrations/[id]", "PATCH", error)
                return fail("Erro ao salvar a integração", 500)
            }
        },
    },
    {
        method: "POST",
        path: ":id/secrets/:key/reveal",
        action: "reveal",
        async handler({ params, actor }) {
            try {
                const data = await revealIntegrationSecret(params.id!, params.key!, actor.id)
                // O valor revelado nunca fica em cache de navegador ou proxy.
                return Response.json({ success: true, data }, { headers: { "Cache-Control": "no-store, max-age=0", Pragma: "no-cache" } })
            } catch (error) {
                if (error instanceof IntegrationUpdateError) return fail(error.message, error.status)
                logRouteError("/api/integrations/[id]/secrets/[key]/reveal", "POST", error)
                return fail("Erro ao exibir o campo privado", 500)
            }
        },
    },
    {
        method: "POST",
        path: ":id/test",
        action: "test",
        handler({ params, request }) {
            const id = params.id!
            const encoder = new TextEncoder()
            const stream = new ReadableStream<Uint8Array>({
                async start(controller) {
                    let open = true
                    const write = (event: IntegrationTestEvent) => {
                        if (!open) return
                        try {
                            controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
                        } catch {
                            open = false
                        }
                    }
                    const result = await runIntegrationTest(id, {
                        source: "manual",
                        signal: request.signal,
                        emit: (level, message) => write({ type: "log", level, message, ts: new Date().toISOString() }),
                    })
                    write({ type: "result", ...result, ts: new Date().toISOString() })
                    if (open) controller.close()
                },
            })
            return new Response(stream, {
                headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
            })
        },
    },
    {
        method: "GET",
        path: ":id/logs",
        action: "logs",
        async handler({ params, request }) {
            try {
                const search = new URL(request.url).searchParams
                const after = search.get("after")
                const limit = Number(search.get("limit") ?? "500")
                const afterDate = after ? new Date(after) : undefined
                const scope = search.get("scope")?.trim().slice(0, 100) || undefined
                const data = await listIntegrationLogs(params.id!, {
                    scope,
                    after: afterDate && !Number.isNaN(afterDate.getTime()) ? afterDate : undefined,
                    limit: Number.isFinite(limit) ? limit : 500,
                })
                return ok(data)
            } catch (error) {
                logRouteError("/api/integrations/[id]/logs", "GET", error)
                return fail("Erro ao carregar os logs", 500)
            }
        },
    },
    {
        method: "POST",
        path: ":id/explore",
        action: "explore",
        async handler({ params, request, actor }) {
            try {
                const parsed = executeSchema.safeParse(await request.json().catch(() => null))
                if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Dados inválidos", 400, { code: "VALIDATION_ERROR" })
                return ok(await executeExplorerOperation(params.id!, parsed.data, actor.id, request.signal))
            } catch (error) {
                if (error instanceof ExplorerError) return fail(error.message, error.status)
                if (error instanceof OpenApiSpecError) return fail(error.message, 422, { code: "INVALID_SPEC" })
                logRouteError("/api/integrations/[id]/explore", "POST", error)
                return fail("Erro ao executar a operação", 500)
            }
        },
    },
    {
        method: "GET",
        path: ":id/openapi",
        action: "explore",
        async handler({ params, request }) {
            try {
                const refresh = new URL(request.url).searchParams.get("refresh") === "1"
                return ok(await getExplorerSpec(params.id!, { refresh }))
            } catch (error) {
                if (error instanceof ExplorerError) return fail(error.message, error.status)
                if (error instanceof OpenApiSpecError) return fail(error.message, 422, { code: "INVALID_SPEC" })
                logRouteError("/api/integrations/[id]/openapi", "GET", error)
                return fail("Erro ao carregar a documentação da integração", 500)
            }
        },
    },
    {
        method: "POST",
        path: ":id/jobs/:jobId/run",
        action: "run",
        async handler({ params, actor }) {
            const def = await getDefinition(params.id!)
            if (!def?.publicFields.some((field) => field.kind === "cron-jobs")) return fail("Integração sem rotinas", 404)
            const { CronJobRunError, runJobNow } = await import("./scheduler")
            try {
                const jobId = params.jobId!
                const result = await runJobNow(jobId)
                await runtime().audit({
                    userId: actor.id,
                    entidade: INTEGRATION_AUDIT_ENTITY,
                    entidadeId: def.id,
                    acao: "ATUALIZAR",
                    depois: { execucaoManual: jobId, resultado: result.ok ? "ok" : "erro", mensagem: result.message.slice(0, 500), duracaoMs: result.durationMs },
                })
                runtime().logger.info({ jobId, ok: result.ok, durationMs: result.durationMs }, "[scheduler] Rotina executada manualmente")
                return ok(result)
            } catch (error) {
                if (error instanceof CronJobRunError) return fail(error.message, error.status)
                logRouteError("/api/integrations/[id]/jobs/[jobId]/run", "POST", error)
                return fail("Erro ao executar a rotina", 500)
            }
        },
    },
]

function splitPath(path: string): string[] {
    return path.split("/").filter(Boolean)
}

/**
 * `:nome` casa um segmento; `*` no FIM casa um ou mais segmentos restantes (em `params["*"]`, unidos por `/` e SEM
 * decodificar, para um proxy distinguir `%2F` de `/`) — ex.: `engramind/universo/*`.
 */
function matchPath(pattern: string[], segments: string[]): Record<string, string> | null {
    const splat = pattern[pattern.length - 1] === "*"
    const fixed = splat ? pattern.length - 1 : pattern.length
    if (splat ? segments.length <= fixed : pattern.length !== segments.length) return null
    const params: Record<string, string> = {}
    if (splat) params["*"] = segments.slice(fixed).join("/")
    for (let index = 0; index < fixed; index++) {
        const part = pattern[index]!
        const value = segments[index]!
        if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(value)
        else if (part !== value) return null
    }
    return params
}

/** Rotas estáticas antes das com parâmetro (`github/links` vence `:id/logs`). */
function specificity(path: string): number[] {
    return splitPath(path).map((part) => (part.startsWith(":") || part === "*" ? 0 : 1))
}

function compareSpecificity(a: number[], b: number[]): number {
    for (let index = 0; index < Math.max(a.length, b.length); index++) {
        const diff = (b[index] ?? 0) - (a[index] ?? 0)
        if (diff !== 0) return diff
    }
    return 0
}

function routeEntries(mount: string): RouteEntry[] {
    const deps = runtime()
    const entries: RouteEntry[] = []
    for (const adapter of deps.adapters) {
        const owner = adapter.id ? (deps.registry.get(adapter.id) ?? null) : null
        for (const route of adapter.routes ?? []) if ((route.mount ?? DEFAULT_MOUNT) === mount) entries.push({ route, owner })
    }
    if (mount === DEFAULT_MOUNT) for (const route of BUILTIN_ROUTES) entries.push({ route, owner: null })
    return entries.sort((a, b) => compareSpecificity(specificity(a.route.path), specificity(b.route.path)))
}

export interface HandleOptions {
    /** Ponto de montagem (padrão: `integrations`). */
    mount?: string
    /** Segmentos depois do ponto de montagem (`params.path` do catch-all). */
    segments?: readonly string[]
}

/** Atende uma requisição da central. Responde 404 quando nenhuma rota casa. */
export async function handleIntegrationsRequest(request: Request, options: HandleOptions = {}): Promise<Response> {
    const mount = options.mount ?? DEFAULT_MOUNT
    const segments = [...(options.segments ?? [])].filter(Boolean)
    const method = request.method.toUpperCase() as HttpMethod
    let methodMismatch = false
    for (const entry of routeEntries(mount)) {
        const params = matchPath(splitPath(entry.route.path), segments)
        if (!params) continue
        if (entry.route.method !== method) {
            methodMismatch = true
            continue
        }
        const owner = await resolveOwner(entry, params)
        if (owner === undefined) return notFound()
        let context: IntegrationRouteContext
        if (entry.route.public) {
            context = { params, actor: { id: "anonymous" }, request }
        } else {
            const action: IntegrationAction = entry.route.action ?? (method === "GET" ? "view" : "edit")
            const actor = await runtime().authorize(request, action, owner)
            if (actor instanceof Response) return actor
            context = { params, actor, request }
        }
        try {
            return await entry.route.handler(context)
        } catch (error) {
            if (isDomainError(error)) return json({ success: false, error: error.message, ...(error.code ? { code: error.code } : {}), ...(error.details !== undefined ? { details: error.details } : {}) }, error.status)
            logRouteError(`/${mount}/${segments.join("/")}`, method, error)
            return fail("Erro interno. Tente novamente.", 500)
        }
    }
    return methodMismatch ? fail("Método não permitido", 405) : fail("Rota não encontrada", 404)
}

/**
 * Handlers prontos para o catch-all do Next (`export const { GET, POST, PATCH, PUT, DELETE } =
 * nextIntegrationsHandlers("integrations")`).
 */
export function nextIntegrationsHandlers(mount: string = DEFAULT_MOUNT) {
    const handle = async (request: Request, context: { params: Promise<{ path?: string[] }> }) => {
        const { path } = await context.params
        return handleIntegrationsRequest(request, { mount, segments: path ?? [] })
    }
    return { GET: handle, POST: handle, PATCH: handle, PUT: handle, DELETE: handle }
}
