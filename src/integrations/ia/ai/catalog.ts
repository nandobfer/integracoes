import { dbConnect } from "../../../server/services"
import { persistence } from "../../../server/persistence"
import { requireDefinition } from "../../../server/registry-runtime"
import { getIntegration, isIntegrationConfigured } from "../../../server/config"
import { listAnthropicModels } from "./anthropic"
import { listCommandCodeModels } from "./command-code"
import { listDeepseekModels } from "./deepseek"
import { listGeminiDecisionModels, listGeminiEmbeddingModels, listGeminiModels } from "./gemini"
import { listJevModels } from "./jev"
import { listOpenaiDecisionModels, listOpenaiEmbeddingModels, listOpenaiModels } from "./openai"
import { listOpencodeGoModels } from "./opencode-go"
import { listVercelGatewayDecisionModels, listVercelGatewayModels } from "./vercel-gateway"
import { listOpencodeAgents, listOpencodeModels, listOpencodeSkills } from "./opencode"
import { getAiProvider, isCustomAiProviderId, listAiProviders, type AiBuiltinProviderId, type AiAgentDto, type AiModelDto, type AiSkillDto, type AiProviderId, type AiProviderStatusDto } from "./providers"

/**
 * Catálogo dos provedores de IA (SOMENTE servidor): situação de cada provedor e modelos/agentes
 * disponíveis, com cache curto por configuração (`version` da integração).
 */

const MODEL_LISTERS: Record<AiBuiltinProviderId, (signal?: AbortSignal) => Promise<AiModelDto[]>> = {
    opencode: listOpencodeModels,
    gemini: listGeminiModels,
    anthropic: listAnthropicModels,
    openai: listOpenaiModels,
    deepseek: listDeepseekModels,
    "opencode-go": listOpencodeGoModels,
    "command-code": listCommandCodeModels,
    jev: listJevModels,
    "vercel-gateway": listVercelGatewayModels,
}

/**
 * Tipo da lista: modelos de texto (padrão), de embedding (só Gemini e OpenAI listam) ou de decisão (OPE-268: Gemini,
 * OpenAI, Vercel AI Gateway e JEV; quem só tem saída estruturada, como a Anthropic, não lista).
 */
export type AiModelKind = "chat" | "embedding" | "decision"
export const AI_MODEL_KINDS = ["chat", "embedding", "decision"] as const

const EMBEDDING_MODEL_LISTERS: Partial<Record<AiProviderId, (signal?: AbortSignal) => Promise<AiModelDto[]>>> = {
    gemini: listGeminiEmbeddingModels,
    openai: listOpenaiEmbeddingModels,
}

/** O provedor lista modelos de embedding. */
export const supportsEmbeddingModels = (providerId: AiProviderId) => providerId in EMBEDDING_MODEL_LISTERS

const DECISION_MODEL_LISTERS: Partial<Record<AiProviderId, (signal?: AbortSignal) => Promise<AiModelDto[]>>> = {
    gemini: listGeminiDecisionModels,
    openai: listOpenaiDecisionModels,
    "vercel-gateway": listVercelGatewayDecisionModels,
    jev: listJevModels,
}

/** O provedor lista modelos de decisão. */
export const supportsDecisionModels = (providerId: AiProviderId) => providerId in DECISION_MODEL_LISTERS

const CACHE_MS = 2 * 60_000
const cache = new Map<string, { at: number; value: unknown }>()

async function cached<T>(key: string, load: () => Promise<T>, fresh: boolean): Promise<T> {
    const hit = cache.get(key)
    if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.value as T
    const value = await load()
    cache.set(key, { at: Date.now(), value })
    return value
}

export function clearAiCatalogCache(): void {
    cache.clear()
}

/** Situação dos provedores fixos e dos customizados. */
export async function getAiProviderStatuses(): Promise<AiProviderStatusDto[]> {
    await dbConnect()
    const { listCustomProviders } = await import("../custom/server")
    await listCustomProviders()
    const providers = listAiProviders()
    const statuses = await (await persistence()).statuses.list(providers.map((p) => p.integrationId))
    return Promise.all(
        providers.map(async (provider) => {
            const resolved = await getIntegration(provider.integrationId)
            const configured = isIntegrationConfigured(await requireDefinition(provider.integrationId), resolved)
            const status = statuses.find((item) => item.integrationId === provider.integrationId)?.status
            return {
                id: provider.id,
                integrationId: provider.integrationId,
                name: provider.name,
                configured,
                connected: configured && (status === "ok" || status === "warn"),
            }
        }),
    )
}

export async function listAiModels(providerId: AiProviderId, options: { fresh?: boolean; signal?: AbortSignal; kind?: AiModelKind } = {}): Promise<AiModelDto[]> {
    const { version } = await getIntegration(getAiProvider(providerId).integrationId)
    if (options.kind === "embedding") {
        const lister = EMBEDDING_MODEL_LISTERS[providerId]
        if (!lister) return []
        return cached(`models:embedding:${providerId}:${version}`, () => lister(options.signal), options.fresh === true)
    }
    if (options.kind === "decision") {
        const lister = DECISION_MODEL_LISTERS[providerId]
        if (!lister) return []
        return cached(`models:decision:${providerId}:${version}`, () => lister(options.signal), options.fresh === true)
    }
    if (isCustomAiProviderId(providerId)) {
        const { listCustomModels, getCustomProvider } = await import("../custom/server")
        const custom = await getCustomProvider(providerId.slice("custom-".length))
        return cached(`models:${providerId}:${version}:${custom?.updatedAt ?? ""}`, () => listCustomModels(providerId, options.signal), options.fresh === true)
    }
    return cached(`models:${providerId}:${version}`, () => MODEL_LISTERS[providerId](options.signal), options.fresh === true)
}

export async function listAiAgents(options: { fresh?: boolean; signal?: AbortSignal } = {}): Promise<AiAgentDto[]> {
    const { version } = await getIntegration("ai_opencode")
    return cached(`agents:${version}`, () => listOpencodeAgents(options.signal), options.fresh === true)
}

/** Skills instaladas no servidor OpenCode (cache curto, como os agentes). */
export async function listAiSkills(options: { fresh?: boolean; signal?: AbortSignal } = {}): Promise<AiSkillDto[]> {
    const { version } = await getIntegration("ai_opencode")
    return cached(`skills:${version}`, () => listOpencodeSkills(options.signal), options.fresh === true)
}
