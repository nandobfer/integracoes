import { z } from "zod"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { getIntegrationConfig } from "../../server/config"
import { debugFetch, integrationDebug } from "../../server/debug"
import { fail, stepSignal, type IntegrationTester } from "../../server/tester"
import { EXA_BASE_URL, EXA_INTEGRATION_ID, type ExaOutcome, type ExaPage, type ExaResult, type ExaValues } from "./index"

/**
 * Cliente do Exa.ai (`https://api.exa.ai`): `fetch` direto, sem SDK, com a chave da integração no cabeçalho
 * `x-api-key`. A identidade enviada (`User-Agent`) é a do app (`exaServer({ userAgent })`), com um valor neutro por
 * padrão. Nunca lança: falha vira `{ ok: false }`.
 */

export const EXA_DEFAULT_USER_AGENT = "integracoes"
const TIMEOUT_MS = 30_000
const DEFAULT_MAX_CHARS = 4000

let userAgent = EXA_DEFAULT_USER_AGENT

/** Identidade enviada ao Exa.ai (`User-Agent`). */
export function configureExa(options: { userAgent?: string }): void {
    if (options.userAgent) userAgent = options.userAgent
}

const costSchema = z.object({ total: z.number().optional() }).partial().optional()
const resultSchema = z.object({ title: z.string().nullish(), url: z.string(), text: z.string().nullish(), publishedDate: z.string().nullish() })
const searchSchema = z.object({ results: z.array(resultSchema).default([]), costDollars: costSchema })
const contentsSchema = z.object({
    results: z.array(resultSchema).default([]),
    statuses: z.array(z.object({ id: z.string(), status: z.string(), error: z.object({ tag: z.string().optional() }).partial().nullish() })).optional(),
    costDollars: costSchema,
})

async function post<T>(path: string, body: unknown, schema: z.ZodType<T>, signal?: AbortSignal): Promise<ExaOutcome<T>> {
    const startedAt = Date.now()
    const { apiKey } = await getIntegrationConfig<ExaValues>(EXA_INTEGRATION_ID)
    if (!apiKey) return { ok: false, error: "Chave do Exa.ai não configurada", durationMs: 0 }
    try {
        const response = await debugFetch(integrationDebug(EXA_INTEGRATION_ID), `Exa ${path}`, `${EXA_BASE_URL}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-key": apiKey, "User-Agent": userAgent },
            body: JSON.stringify(body),
            cache: "no-store",
            signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) : AbortSignal.timeout(TIMEOUT_MS),
        })
        if (!response.ok) return { ok: false, error: `O Exa.ai respondeu HTTP ${response.status}`, durationMs: Date.now() - startedAt }
        const parsed = schema.safeParse(await response.json().catch(() => null))
        if (!parsed.success) return { ok: false, error: "Resposta do Exa.ai fora do formato esperado", durationMs: Date.now() - startedAt }
        return { ok: true, data: parsed.data, durationMs: Date.now() - startedAt }
    } catch (error) {
        const timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")
        return { ok: false, error: timeout ? "O Exa.ai não respondeu a tempo" : "Não foi possível falar com o Exa.ai", durationMs: Date.now() - startedAt }
    }
}

const toResult = (item: z.infer<typeof resultSchema>): ExaResult => ({
    title: item.title?.trim() || item.url,
    url: item.url,
    text: item.text?.trim() ?? "",
    ...(item.publishedDate ? { publishedDate: item.publishedDate } : {}),
})

/** Busca na web (`/search`, tipo `auto`), com o texto de cada resultado cortado em `maxCharacters`. */
export async function exaSearch(input: { query: string; numResults: number; maxCharacters?: number; signal?: AbortSignal }): Promise<ExaOutcome<ExaResult[]>> {
    const out = await post("/search", { query: input.query, numResults: input.numResults, type: "auto", contents: { text: { maxCharacters: input.maxCharacters ?? DEFAULT_MAX_CHARS } } }, searchSchema, input.signal)
    if (!out.ok) return out
    return { ok: true, data: out.data.results.map(toResult), costUsd: out.data.costDollars?.total, durationMs: out.durationMs }
}

/** Texto das páginas (`/contents`), na ordem pedida; página não lida vem com `error`. */
export async function exaContents(input: { urls: string[]; maxCharacters?: number; signal?: AbortSignal }): Promise<ExaOutcome<ExaPage[]>> {
    const out = await post("/contents", { urls: input.urls, text: { maxCharacters: input.maxCharacters ?? DEFAULT_MAX_CHARS } }, contentsSchema, input.signal)
    if (!out.ok) return out
    const byUrl = new Map(out.data.results.map((item) => [item.url, item]))
    const failed = new Map((out.data.statuses ?? []).filter((status) => status.status !== "success").map((status) => [status.id, status.error?.tag ?? status.status]))
    const pages = input.urls.map((url): ExaPage => {
        const item = byUrl.get(url)
        if (item) return { url, title: item.title?.trim() || url, text: item.text?.trim() ?? "" }
        return { url, title: url, text: "", error: failed.get(url) ?? "Página não lida" }
    })
    return { ok: true, data: pages, costUsd: out.data.costDollars?.total, durationMs: out.durationMs }
}

/** O Exa.ai tem a chave configurada (banco ou ambiente). */
export async function isExaConfigured(): Promise<boolean> {
    return Boolean((await getIntegrationConfig<ExaValues>(EXA_INTEGRATION_ID)).apiKey)
}

/** Teste de conexão: uma busca mínima. */
export const testExa: IntegrationTester = async ({ emit, signal }) => {
    if (!(await isExaConfigured())) fail("API key do Exa.ai não configurada: as buscas na web ficam indisponíveis")
    emit("step", `POST ${EXA_BASE_URL}/search (1 resultado de teste)`)
    const out = await exaSearch({ query: "empresas de software no Brasil", numResults: 1, maxCharacters: 200, signal: stepSignal(signal, 30_000) })
    if (!out.ok) fail(out.error)
    emit("success", `Busca respondeu em ${out.durationMs} ms com ${out.data.length} resultado(s)`)
    return "Exa.ai respondendo"
}

export function exaServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & { userAgent?: string } = {}): IntegrationServerAdapter {
    const { userAgent: agent, ...rest } = extension
    configureExa({ userAgent: agent })
    return defineIntegrationServer({ id: EXA_INTEGRATION_ID, tester: testExa, ...rest })
}
