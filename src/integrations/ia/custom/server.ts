import { iaModels } from "../models"
import type { LanguageModel } from "ai"
import { persistence } from "../../../server/persistence"
import { debugFetch, integrationDebug } from "../../../server/debug"
import { invalidateDynamicIntegrations } from "../../../server/registry-runtime"
import { AcaoAuditoria, DomainError, dbConnect, loggerFor, publishAppEvent, recordAudit } from "../../../server/services"
import { invalidateStoredIntegrations } from "../../../server/store"
import { describeFetchError, fail, stepSignal, warnResult, type IntegrationTester } from "../../../server/tester"
import { createKeyFailoverFetch, fetchWithKeyFailover, getAiProviderKeyPool, type AiProviderKey } from "../ai/api-keys"
import { AiProviderError } from "../ai/errors"
import { AI_REASONING_LEVELS, customAiIntegrationId, customAiProviderId, customSlugOf, customSlugOfIntegration, setKnownCustomAiProviders, type AiCustomProviderId, type AiModelDto } from "../ai/providers"
import type { IAiCustomProvider } from "./model"
import {
    AI_CUSTOM_PROVIDER_AUDIT_ENTITY,
    AI_CUSTOM_PROVIDERS_UPDATED_EVENT,
    createAiCustomProviderSchema,
    customModelCostUsd,
    customProviderDefinition,
    slugifyCustomProviderName,
    uniqueCustomSlug,
    updateAiCustomProviderSchema,
    type AiCustomModel,
    type AiCustomProviderDto,
} from "./pure"

/**
 * Provedores customizados OpenAI compatible — SOMENTE servidor: cadastro (criar, editar, excluir),
 * lista de modelos (`GET {baseUrl}/models` + os manuais), geração pelo `@ai-sdk/openai-compatible`
 * com o chaveiro (opcional: sem chave, chama sem `Authorization`) e o custo pelo preço manual.
 */

const log = loggerFor({ module: "ai-custom-providers" })
const CACHE_TTL_MS = 10_000

let cache: { at: number; list: AiCustomProviderDto[] } | null = null
let inflight: Promise<AiCustomProviderDto[]> | null = null

function toDto(doc: Pick<IAiCustomProvider, "slug" | "name" | "baseUrl" | "manualModels" | "createdAt" | "updatedAt">): AiCustomProviderDto {
    return {
        slug: doc.slug,
        providerId: customAiProviderId(doc.slug),
        integrationId: customAiIntegrationId(doc.slug),
        name: doc.name,
        baseUrl: doc.baseUrl,
        manualModels: (doc.manualModels ?? []).map((model) => ({
            id: model.id,
            ...(model.label ? { label: model.label } : {}),
            ...(typeof model.inputUsdPerM === "number" ? { inputUsdPerM: model.inputUsdPerM } : {}),
            ...(typeof model.outputUsdPerM === "number" ? { outputUsdPerM: model.outputUsdPerM } : {}),
        })),
        createdAt: new Date(doc.createdAt).toISOString(),
        updatedAt: new Date(doc.updatedAt).toISOString(),
    }
}

export function invalidateCustomProviders(): void {
    cache = null
    invalidateDynamicIntegrations()
}

/** Provedores customizados (cache curto); também atualiza os nomes conhecidos de `getAiProvider`. */
export async function listCustomProviders(): Promise<AiCustomProviderDto[]> {
    if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.list
    if (!inflight) {
        inflight = (async () => {
            await dbConnect()
            const docs = (await iaModels().AiCustomProvider.find({}).sort({ createdAt: 1 }).lean()) as IAiCustomProvider[]
            const list = docs.map(toDto)
            setKnownCustomAiProviders(list)
            cache = { at: Date.now(), list }
            return list
        })().finally(() => {
            inflight = null
        })
    }
    return inflight
}

export async function getCustomProvider(slug: string): Promise<AiCustomProviderDto | null> {
    return (await listCustomProviders()).find((item) => item.slug === slug) ?? null
}

/** Definições das integrações-filhas (`dynamicChildren` do hub de IA). */
export async function customProviderDefinitions() {
    return (await listCustomProviders()).map(customProviderDefinition)
}

function auditView(dto: Pick<AiCustomProviderDto, "name" | "baseUrl" | "manualModels">) {
    return { name: dto.name, baseUrl: dto.baseUrl, modelos: dto.manualModels.map((model) => model.id) }
}

async function changed(slug: string, action: "created" | "updated" | "deleted"): Promise<void> {
    invalidateCustomProviders()
    invalidateStoredIntegrations()
    await publishAppEvent(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, { slug, action })
}

/** Tentativas de reservar um slug livre quando outra criação simultânea leva o mesmo (índice único em `slug`). */
const SLUG_ATTEMPTS = 5

const isDuplicateKey = (error: unknown): boolean => Boolean(error && typeof error === "object" && (error as { code?: unknown }).code === 11000)

/**
 * Próximo slug livre: sem cadastro **e sem configuração** com o id dele. Uma configuração sem cadastro (órfã de uma
 * exclusão que falhou duas vezes) guarda as chaves de outro endpoint: um cadastro novo nunca a adota pela coincidência
 * do slug e fica com o próximo sufixo.
 */
async function freeSlug(name: string, taken: Set<string>): Promise<string> {
    const store = await persistence()
    for (;;) {
        const slug = uniqueCustomSlug(slugifyCustomProviderName(name), taken)
        if (!(await store.configs.exists(customAiIntegrationId(slug)))) return slug
        taken.add(slug)
    }
}

/**
 * Insere o cadastro com o próximo slug livre. Duas criações simultâneas com o mesmo nome calculam o mesmo slug: o
 * índice único recusa a segunda (E11000), que relê os slugs e tenta o próximo sufixo, até `SLUG_ATTEMPTS` vezes.
 */
async function insertWithFreeSlug(data: { name: string; baseUrl: string; manualModels: AiCustomProviderDto["manualModels"] }, actorId: string) {
    for (let attempt = 1; ; attempt++) {
        const taken = new Set(((await iaModels().AiCustomProvider.find({}, { slug: 1 }).lean()) as Pick<IAiCustomProvider, "slug">[]).map((doc) => doc.slug))
        const slug = await freeSlug(data.name, taken)
        try {
            return await iaModels().AiCustomProvider.create({ slug, name: data.name, baseUrl: data.baseUrl, manualModels: data.manualModels, createdBy: actorId, updatedBy: actorId })
        } catch (error) {
            if (!isDuplicateKey(error)) throw error
            if (attempt >= SLUG_ATTEMPTS) throw new DomainError(409, "Não foi possível reservar um identificador para o provedor. Tente de novo.", "AI_CUSTOM_PROVIDER_SLUG_CONFLICT")
        }
    }
}

export async function createCustomProvider(raw: unknown, actorId: string): Promise<AiCustomProviderDto> {
    const parsed = createAiCustomProviderSchema.safeParse(raw)
    if (!parsed.success) throw new DomainError(400, parsed.error.issues[0]?.message ?? "Dados inválidos", "VALIDATION_ERROR", parsed.error.issues)
    await dbConnect()
    const doc = await insertWithFreeSlug(parsed.data, actorId)
    const slug = doc.slug
    const integrationId = customAiIntegrationId(slug)
    const store = await persistence()
    if (await store.configs.exists(integrationId)) {
        // Uma configuração apareceu para o slug entre a escolha e a gravação: não é deste cadastro, então não é adotada.
        await iaModels().AiCustomProvider.deleteOne({ slug })
        throw new DomainError(409, "Não foi possível reservar um identificador para o provedor. Tente de novo.", "AI_CUSTOM_PROVIDER_SLUG_CONFLICT")
    }
    await store.configs.create(integrationId, actorId)
    const dto = toDto(doc.toObject())
    await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.CRIAR, depois: auditView(dto) })
    log.info({ slug }, "[ai] provedor customizado criado")
    await changed(slug, "created")
    return dto
}

export async function updateCustomProvider(slug: string, raw: unknown, actorId: string): Promise<AiCustomProviderDto> {
    const parsed = updateAiCustomProviderSchema.safeParse(raw)
    if (!parsed.success) throw new DomainError(400, parsed.error.issues[0]?.message ?? "Dados inválidos", "VALIDATION_ERROR", parsed.error.issues)
    await dbConnect()
    const before = await iaModels().AiCustomProvider.findOne({ slug }).lean<IAiCustomProvider>()
    if (!before) throw new DomainError(404, "Provedor customizado não encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND")
    const update = { ...parsed.data, updatedBy: actorId }
    const after = await iaModels().AiCustomProvider.findOneAndUpdate({ slug }, { $set: update }, { new: true }).lean<IAiCustomProvider>()
    const dto = toDto(after!)
    await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.ATUALIZAR, antes: auditView(toDto(before)), depois: auditView(dto) })
    await changed(slug, "updated")
    return dto
}

/**
 * Exclui o cadastro, a configuração e o chaveiro; o histórico de consumo é mantido. Nenhuma falha perde as chaves nem
 * deixa segredo sem tela:
 * - o cadastro sai primeiro; se isso falhar, nada mudou;
 * - depois sai a configuração (chaves cifradas); se isso falhar, o cadastro é reinserido igual (compensação) e o
 *   provedor volta à lista com as chaves, pronto para excluir de novo;
 * - se até a compensação falhar, a configuração fica guardada (as chaves não se perdem) e o slug fica reservado: um
 *   provedor novo com o mesmo nome ganha outro slug e nunca adota essas chaves (podem ser de outro endpoint).
 */
export async function deleteCustomProvider(slug: string, actorId: string): Promise<void> {
    await dbConnect()
    const before = await iaModels().AiCustomProvider.findOne({ slug }).lean<IAiCustomProvider>()
    if (!before) throw new DomainError(404, "Provedor customizado não encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND")
    await iaModels().AiCustomProvider.deleteOne({ slug })
    try {
        await (await persistence()).configs.remove(customAiIntegrationId(slug))
    } catch (error) {
        try {
            await iaModels().AiCustomProvider.create(before)
            invalidateCustomProviders()
        } catch (restoreError) {
            log.error({ slug, err: restoreError }, "[ai] provedor customizado: falha ao restaurar o cadastro; a configuração foi mantida e o slug fica reservado")
        }
        throw error
    }
    await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.EXCLUIR, antes: auditView(toDto(before)) })
    log.info({ slug }, "[ai] provedor customizado excluído")
    await changed(slug, "deleted")
}

// ---------------------------------------------------------------------------
// Modelos, geração e custo
// ---------------------------------------------------------------------------

function authHeaders(key: AiProviderKey | null): Record<string, string> {
    return key ? { Authorization: `Bearer ${key.apiKey}` } : {}
}

function manualModelDto(model: AiCustomModel): AiModelDto {
    return { id: model.id, name: model.label || model.id, variants: [], group: null, contextWindow: null, free: model.inputUsdPerM === 0 && model.outputUsdPerM === 0 }
}

/** `GET {baseUrl}/models`. 404 = o servidor não publica a lista (vale só a manual). */
async function fetchModels(provider: AiCustomProviderDto, signal?: AbortSignal, key?: AiProviderKey): Promise<{ status: number; ids: string[] }> {
    const integrationId = provider.integrationId
    const url = `${provider.baseUrl}/models`
    const call = (attempt: AiProviderKey | null) => debugFetch(integrationDebug(integrationId), provider.name, url, { headers: { Accept: "application/json", ...authHeaders(attempt) }, cache: "no-store", signal })
    let res: Response
    try {
        const pool = key ? [key] : await getAiProviderKeyPool(integrationId)
        res = pool.length ? (await fetchWithKeyFailover(integrationId, provider.name, call, { keys: pool })).response : await call(null)
    } catch (error) {
        if (error instanceof AiProviderError) throw error
        throw new AiProviderError(`Não foi possível conectar a ${provider.name}: ${describeFetchError(error)}`)
    }
    if (res.status === 404) return { status: 404, ids: [] }
    if (res.status === 401 || res.status === 403) throw new AiProviderError(`${provider.name} recusou a API key (HTTP ${res.status})`)
    if (!res.ok) throw new AiProviderError(`${provider.name} respondeu HTTP ${res.status} em /models`)
    const body = (await res.json().catch(() => null)) as { data?: { id?: unknown }[] } | null
    const ids = (body?.data ?? []).map((item) => item.id).filter((id): id is string => typeof id === "string" && id.length > 0)
    return { status: res.status, ids }
}

/** Modelos do provedor: os do endpoint mais os manuais (o manual vence pelo rótulo). */
export async function listCustomModels(providerId: AiCustomProviderId, signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]> {
    const provider = await getCustomProvider(customSlugOf(providerId))
    if (!provider) throw new AiProviderError("Provedor customizado não encontrado")
    const manual = new Map(provider.manualModels.map((model) => [model.id, model]))
    const { ids } = await fetchModels(provider, signal, key)
    const fromEndpoint = ids.filter((id) => !manual.has(id)).map((id) => ({ id, name: id, variants: [], group: null, contextWindow: null, free: false }) satisfies AiModelDto)
    return [...provider.manualModels.map(manualModelDto), ...fromEndpoint].sort((a, b) => a.name.localeCompare(b.name))
}

/** Modelo da AI SDK (Chat Completions) com o rodízio das chaves em uso, ou sem autenticação. */
export async function createCustomModel(providerId: AiCustomProviderId, modelId: string): Promise<{ model: LanguageModel; currentKeyId: () => string | null }> {
    const provider = await getCustomProvider(customSlugOf(providerId))
    if (!provider) throw new AiProviderError("Provedor customizado não encontrado: ele foi excluído?")
    const { createOpenAICompatible } = await import("@ai-sdk/openai-compatible")
    const pool = await getAiProviderKeyPool(provider.integrationId)
    if (pool.length === 0) {
        const client = createOpenAICompatible({ name: providerId, baseURL: provider.baseUrl, includeUsage: true })
        return { model: client.chatModel(modelId), currentKeyId: () => null }
    }
    const keys = createKeyFailoverFetch({ order: pool, label: provider.name })
    const client = createOpenAICompatible({ name: providerId, baseURL: provider.baseUrl, apiKey: keys.initialApiKey, fetch: keys.fetch, includeUsage: true })
    return { model: client.chatModel(modelId), currentKeyId: () => keys.current().id }
}

/** Custo de tabela pelo preço manual do modelo; `null` sem preço. */
export async function customProviderCostUsd(providerId: AiCustomProviderId, modelId: string, inputTokens: number | null, outputTokens: number | null): Promise<number | null> {
    const provider = await getCustomProvider(customSlugOf(providerId))
    return customModelCostUsd(provider?.manualModels.find((model) => model.id === modelId), inputTokens, outputTokens)
}

/** Níveis de raciocínio aceitos (a AI SDK repassa `reasoning_effort` quando o servidor suporta). */
export const CUSTOM_REASONING_LEVELS = AI_REASONING_LEVELS

/** Teste de conexão: `GET /models` (404 aceita a lista manual) e a contagem de modelos. */
export const testCustomProvider: IntegrationTester = async ({ id, emit, signal }) => {
    const slug = customSlugOfIntegration(id)
    const provider = slug ? await getCustomProvider(slug) : null
    if (!provider) fail("Provedor customizado não encontrado")
    const pool = await getAiProviderKeyPool(provider.integrationId)
    emit("info", pool.length ? `${pool.length} chave(s) em uso` : "Sem chave de API: as chamadas vão sem autenticação")
    emit("step", `GET ${provider.baseUrl}/models`)
    let result: { status: number; ids: string[] }
    try {
        result = await fetchModels(provider, stepSignal(signal, 20_000))
    } catch (error) {
        fail(error instanceof AiProviderError ? error.message : describeFetchError(error))
    }
    if (result.status === 404) {
        if (provider.manualModels.length === 0) fail("O servidor não publica /models (HTTP 404) e nenhum modelo foi cadastrado à mão: cadastre os ids dos modelos")
        emit("warn", `O servidor não publica /models (HTTP 404): valem os ${provider.manualModels.length} modelo(s) cadastrado(s) à mão`)
        return warnResult(`O servidor não publica /models: ${provider.manualModels.length} modelo(s) manual(is)`)
    }
    emit("success", `${result.ids.length} modelo(s) em /models`)
    const total = new Set([...result.ids, ...provider.manualModels.map((model) => model.id)]).size
    if (total === 0) fail("Nenhum modelo disponível: o servidor não listou modelos e nenhum foi cadastrado à mão")
    return `${total} modelo(s) disponível(is)`
}

/**
 * Mede o custo de cada passo pelo preço manual: lê o `usage` do `finish` (stream) ou da resposta
 * (generate) e acumula até `take()`, como o medidor do OpenCode Go.
 */
export async function meterCustomModel(model: LanguageModel, model_: AiCustomModel | undefined): Promise<{ model: LanguageModel; take: () => AiStepCostLike | null }> {
    if (!model_ || (model_.inputUsdPerM === undefined && model_.outputUsdPerM === undefined) || typeof model === "string") return { model, take: () => null }
    const { wrapLanguageModel } = await import("ai")
    let pending: number | null = null
    const add = (usage: { inputTokens?: { total?: number }; outputTokens?: { total?: number } } | undefined) => {
        const cost = customModelCostUsd(model_, usage?.inputTokens?.total ?? null, usage?.outputTokens?.total ?? null)
        if (cost !== null) pending = (pending ?? 0) + cost
    }
    const wrapped = wrapLanguageModel({
        model: model as Parameters<typeof wrapLanguageModel>[0]["model"],
        middleware: {
            specificationVersion: "v4",
            async wrapGenerate({ doGenerate }) {
                const result = await doGenerate()
                add(result.usage)
                return result
            },
            async wrapStream({ doStream }) {
                const result = await doStream()
                const stream = result.stream.pipeThrough(
                    new TransformStream({
                        transform(chunk, controller) {
                            if (chunk.type === "finish") add(chunk.usage)
                            controller.enqueue(chunk)
                        },
                    }),
                )
                return { ...result, stream }
            },
        },
    })
    return {
        model: wrapped,
        take: () => {
            if (pending === null) return null
            const costUsd = pending
            pending = null
            return { costUsd, billing: null }
        },
    }
}

export interface AiStepCostLike {
    costUsd: number | null
    billing: null
}

/** Modelo manual cadastrado (preço) de um provedor customizado. */
export async function customManualModel(providerId: AiCustomProviderId, modelId: string): Promise<AiCustomModel | undefined> {
    return (await getCustomProvider(customSlugOf(providerId)))?.manualModels.find((model) => model.id === modelId)
}
