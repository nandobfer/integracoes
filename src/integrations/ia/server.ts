import { z } from "zod"
import { defineIntegrationServer, extendIntegrationServer, type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter"
import { DomainError, okResponse, parseBody, route, validationErrorResponse } from "../../server/services"
import { AI_MODEL_KINDS, listAiAgents, listAiModels, listAiSkills, supportsDecisionModels, supportsEmbeddingModels, type AiModelKind } from "./ai/catalog"
import { AiProviderError } from "./ai/errors"
import { isAiProviderId } from "./ai/providers"
import { AI_CUSTOM_PROVIDER_KIND } from "./custom/pure"
import { createCustomProvider, customProviderDefinitions, deleteCustomProvider, listCustomProviders, testCustomProvider, updateCustomProvider } from "./custom/server"
import { aiApiKeySelectionSchema, createAiApiKeySchema, updateAiApiKeySchema } from "./features/ai/api-keys"
import { aiKeyBillingSchema } from "./features/ai-billing/schemas"
import { jevUsageQuerySchema } from "./features/ai/jev-usage"
import { modelFavoriteSchema } from "./features/ai/model-favorites/schemas"
import { opencodeUsageQuerySchema } from "./features/ai/opencode-usage"
import { isUsageProviderId, usageQuerySchema } from "./features/ai/provider-usage"
import { testAiHub, testAnthropic, testCommandCode, testDeepseek, testGemini, testJev, testOpencode, testOpencodeGo, testOpenai, testVercelGateway } from "./features/ai/server/testers"
import "./features/ai-billing/server/fx"
import { fxPtaxServer } from "../fx-ptax/server"
import { modelsDevServer } from "../models-dev/server"
import { AI_HUB_ID, AI_PROVIDERS_HUB_ID, AI_SUBSCRIPTION_DAYS_JOB_ID, COMMAND_CODE_USAGE_JOB_ID, FX_PTAX_JOB_ID, OPENCODE_GO_USAGE_JOB_ID } from "./index"
import { customAiProviderId } from "./ai/providers"
import { iaServerHooks } from "./server-config"
import type { IntegrationTester } from "../../server/tester"

/**
 * IA — parte de SERVIDOR (OPE-230): o hub "Provedores de IA" (testadores dos provedores, rotinas do custo e das
 * assinaturas, provedores customizados como filhos dinâmicos e as rotas da camada de IA) e o hub "Agentes" (o
 * teste e as rotas vêm do app).
 *
 * Pontos de montagem (o app cria um catch-all para cada um):
 * - `ai` → `/api/ai/...`: modelos, agentes e skills, chaves de API, consumo, favoritos e provedores customizados;
 * - `opencode` → `/api/opencode/quota/go`: assinatura OpenCode Go (Console);
 * - `command-code` → `/api/command-code/usage`: assinatura Command Code (API da CLI).
 */

const AI = "ai"
const searchParams = (request: Request) => Object.fromEntries(new URL(request.url).searchParams)
const isKind = (value: string): value is AiModelKind => (AI_MODEL_KINDS as readonly string[]).includes(value)

function asDomain(error: unknown): never {
    if (error instanceof AiProviderError) throw new DomainError(502, error.message, "AI_PROVIDER_ERROR")
    throw error
}

async function keys() {
    return import("./features/ai/server/api-keys")
}

const keyRoutes: IntegrationRoute[] = [
    route("GET", "providers/:provider/keys", async ({ params }) => {
        const service = await keys()
        return okResponse(await service.listAiApiKeys(service.keyRingProvider(params.provider!)))
    }, { mount: AI }),
    route("POST", "providers/:provider/keys", async ({ params, request, actor }) => {
        const service = await keys()
        const provider = service.keyRingProvider(params.provider!)
        const body = await parseBody(request, createAiApiKeySchema)
        if (!body.ok) return body.response
        return okResponse(await service.createAiApiKey(provider, body.data, actor.id))
    }, { mount: AI }),
    route("PATCH", "providers/:provider/keys/:keyId", async ({ params, request, actor }) => {
        const service = await keys()
        const provider = service.keyRingProvider(params.provider!)
        const body = await parseBody(request, updateAiApiKeySchema)
        if (!body.ok) return body.response
        return okResponse(await service.updateAiApiKey(provider, params.keyId!, body.data, actor.id))
    }, { mount: AI }),
    route("DELETE", "providers/:provider/keys/:keyId", async ({ params, actor }) => {
        const service = await keys()
        return okResponse(await service.removeAiApiKey(service.keyRingProvider(params.provider!), params.keyId!, actor.id))
    }, { mount: AI }),
    route("PATCH", "providers/:provider/keys/:keyId/billing", async ({ params, request, actor }) => {
        const service = await keys()
        const provider = service.keyRingProvider(params.provider!)
        const body = await parseBody(request, aiKeyBillingSchema)
        if (!body.ok) return body.response
        return okResponse(await service.updateAiKeyBilling(provider, params.keyId!, body.data, actor.id))
    }, { mount: AI }),
    route("POST", "providers/:provider/keys/:keyId/primary", async ({ params, actor }) => {
        const service = await keys()
        return okResponse(await service.makePrimaryAiApiKey(service.keyRingProvider(params.provider!), params.keyId!, actor.id))
    }, { mount: AI }),
    route("PATCH", "providers/:provider/keys/:keyId/selection", async ({ params, request, actor }) => {
        const service = await keys()
        const provider = service.keyRingProvider(params.provider!)
        const body = await parseBody(request, aiApiKeySelectionSchema)
        if (!body.ok) return body.response
        return okResponse(await service.setAiApiKeySelected(provider, params.keyId!, body.data, actor.id))
    }, { mount: AI }),
]

const catalogRoutes: IntegrationRoute[] = [
    /** Modelos do provedor (`?refresh=1` ignora o cache; `?kind=embedding` só no Gemini e na OpenAI; `?kind=decision` no Gemini, OpenAI, Vercel AI Gateway e JEV). */
    route("GET", "providers/:provider/models", async ({ params, request }) => {
        const provider = params.provider!
        if (!isAiProviderId(provider)) throw new DomainError(404, "Provedor de IA não encontrado", "AI_PROVIDER_NOT_FOUND")
        const query = new URL(request.url).searchParams
        const kind = query.get("kind") ?? "chat"
        if (!isKind(kind)) throw new DomainError(422, "Tipo de modelo inválido (use chat, embedding ou decision)", "AI_MODEL_KIND_INVALID")
        if (kind === "embedding" && !supportsEmbeddingModels(provider)) throw new DomainError(422, "Este provedor não lista modelos de embedding", "AI_EMBEDDING_UNSUPPORTED")
        if (kind === "decision" && !supportsDecisionModels(provider)) throw new DomainError(422, "Este provedor não lista modelos de decisão", "AI_DECISION_UNSUPPORTED")
        try {
            return okResponse(await listAiModels(provider, { fresh: query.get("refresh") === "1", signal: request.signal, kind }))
        } catch (error) {
            return asDomain(error)
        }
    }, { mount: AI }),
    route("GET", "agents", async ({ request }) => {
        try {
            return okResponse(await listAiAgents({ fresh: new URL(request.url).searchParams.get("refresh") === "1", signal: request.signal }))
        } catch (error) {
            return asDomain(error)
        }
    }, { mount: AI }),
    route("GET", "skills", async ({ request }) => {
        try {
            return okResponse(await listAiSkills({ fresh: new URL(request.url).searchParams.get("refresh") === "1", signal: request.signal }))
        } catch (error) {
            return asDomain(error)
        }
    }, { mount: AI }),
]

const usageRoutes: IntegrationRoute[] = [
    route("GET", "providers/jev/usage", async ({ request }) => {
        const parsed = jevUsageQuerySchema.safeParse(searchParams(request))
        if (!parsed.success) return validationErrorResponse(parsed.error)
        const { getJevUsage } = await import("./features/ai/server/jev-usage")
        return okResponse(await getJevUsage(parsed.data))
    }, { mount: AI }),
    route("GET", "providers/opencode/usage", async ({ request }) => {
        const parsed = opencodeUsageQuerySchema.safeParse(searchParams(request))
        if (!parsed.success) return validationErrorResponse(parsed.error)
        const { getOpencodeUsage } = await import("./features/ai/server/opencode-usage")
        return okResponse(await getOpencodeUsage(parsed.data))
    }, { mount: AI }),
    /** Consumo medido dos provedores diretos (e dos customizados) por recurso, com `from`/`to` ISO opcionais. */
    route("GET", "providers/:provider/usage", async ({ params, request }) => {
        if (!isUsageProviderId(params.provider!)) throw new DomainError(404, "Este provedor não tem painel de consumo por esta rota", "AI_PROVIDER_NOT_FOUND")
        const parsed = usageQuerySchema.safeParse(searchParams(request))
        if (!parsed.success) return validationErrorResponse(parsed.error)
        const { getProviderUsage } = await import("./features/ai/server/provider-usage")
        return okResponse(await getProviderUsage(params.provider!, parsed.data))
    }, { mount: AI }),
    route("GET", "quota/go", async ({ request }) => {
        const parsed = usageQuerySchema.safeParse(searchParams(request))
        if (!parsed.success) return validationErrorResponse(parsed.error)
        const { getOpencodeGoUsage } = await import("./features/opencode-quota/server/go-usage")
        return okResponse(await getOpencodeGoUsage(parsed.data))
    }, { mount: "opencode" }),
    route("POST", "quota/go/refresh", async ({ request }) => {
        const parsed = usageQuerySchema.safeParse(searchParams(request))
        if (!parsed.success) return validationErrorResponse(parsed.error)
        const { refreshOpencodeGoUsage } = await import("./features/opencode-quota/server/go-usage")
        return okResponse(await refreshOpencodeGoUsage(parsed.data))
    }, { mount: "opencode" }),
    route("GET", "usage", async ({ request }) => {
        const parsed = usageQuerySchema.safeParse(searchParams(request))
        if (!parsed.success) return validationErrorResponse(parsed.error)
        const { getCommandCodeUsage } = await import("./features/command-code-usage/server/usage")
        return okResponse(await getCommandCodeUsage(parsed.data))
    }, { mount: "command-code" }),
    route("POST", "usage/refresh", async ({ request }) => {
        const parsed = usageQuerySchema.safeParse(searchParams(request))
        if (!parsed.success) return validationErrorResponse(parsed.error)
        const { refreshCommandCodeUsage } = await import("./features/command-code-usage/server/usage")
        return okResponse(await refreshCommandCodeUsage(parsed.data))
    }, { mount: "command-code" }),
]

const favoriteRoutes: IntegrationRoute[] = [
    route("GET", "model-favorites", async ({ actor }) => {
        const { listModelFavorites } = await import("./features/ai/model-favorites/server/service")
        return okResponse(await listModelFavorites(actor.id))
    }, { mount: AI }),
    route("POST", "model-favorites", async ({ request, actor }) => {
        const body = await parseBody(request, modelFavoriteSchema)
        if (!body.ok) return body.response
        const { addModelFavorite } = await import("./features/ai/model-favorites/server/service")
        return okResponse(await addModelFavorite(body.data, actor.id))
    }, { mount: AI }),
    route("DELETE", "model-favorites", async ({ request, actor }) => {
        const body = await parseBody(request, modelFavoriteSchema)
        if (!body.ok) return body.response
        const { removeModelFavorite } = await import("./features/ai/model-favorites/server/service")
        return okResponse(await removeModelFavorite(body.data, actor.id))
    }, { mount: AI }),
]

const slugParam = z.string().regex(/^[a-z0-9-]{1,40}$/)

const customRoutes: IntegrationRoute[] = [
    route("GET", "custom-providers", async () => okResponse(await listCustomProviders()), { mount: AI }),
    route("POST", "custom-providers", async ({ request, actor }) => okResponse(await createCustomProvider(await request.json().catch(() => null), actor.id), { status: 201 }), { mount: AI }),
    route("PATCH", "custom-providers/:slug", async ({ params, request, actor }) => {
        if (!slugParam.safeParse(params.slug).success) throw new DomainError(404, "Provedor customizado não encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND")
        return okResponse(await updateCustomProvider(params.slug!, await request.json().catch(() => null), actor.id))
    }, { mount: AI }),
    /** Onde o provedor customizado é usado (decisão D4 da OPE-230: a exclusão avisa e permite). Vem do app (`customProviderUsages`). */
    route("GET", "custom-providers/:slug/usages", async ({ params }) => {
        if (!slugParam.safeParse(params.slug).success) throw new DomainError(404, "Provedor customizado não encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND")
        const lookup = iaServerHooks().customProviderUsages
        return okResponse(lookup ? await lookup(customAiProviderId(params.slug!)) : [])
    }, { mount: AI }),
    route("DELETE", "custom-providers/:slug", async ({ params, actor }) => {
        if (!slugParam.safeParse(params.slug).success) throw new DomainError(404, "Provedor customizado não encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND")
        await deleteCustomProvider(params.slug!, actor.id)
        return okResponse({ slug: params.slug })
    }, { mount: AI }),
]

const gatewayRoutes: IntegrationRoute[] = [
    /** Saldo e total usado do Vercel AI Gateway, somados entre as chaves cadastradas (aba Consumo). */
    route("GET", "providers/vercel-gateway/credits", async ({ request }) => {
        const { getVercelGatewayCreditsTotal } = await import("./ai/vercel-gateway")
        try {
            return okResponse(await getVercelGatewayCreditsTotal(request.signal))
        } catch (error) {
            return asDomain(error)
        }
    }, { mount: AI }),
]

/** Rotas da camada de IA (todas no hub "Provedores de IA"; o ponto de montagem continua `ai`, em `/api/ai/...`). */
export const AI_ROUTES: readonly IntegrationRoute[] = [...keyRoutes, ...catalogRoutes, ...usageRoutes, ...favoriteRoutes, ...customRoutes, ...gatewayRoutes]

export interface AiServerOptions {
    /** Rotas, rotinas e ganchos extras do hub "Agentes" (ex.: as features e os agentes do app). */
    hub?: Omit<IntegrationServerAdapter, "id" | "kind">
    /** Teste do hub "Agentes" (ex.: disponibilidade dos agentes ligados; `aiAgentsTester`). Sem ele, o hub não tem teste. */
    agentsTester?: IntegrationTester
    /** Rotas, rotinas e ganchos extras do hub "Provedores de IA". */
    providersHub?: Omit<IntegrationServerAdapter, "id" | "kind">
    /** Extensões por provedor (ex.: rotas e testes extras do OpenCode no Opex). */
    providers?: Partial<Record<string, Omit<IntegrationServerAdapter, "id" | "kind">>>
}

const provider = (id: string, tester: IntegrationServerAdapter["tester"], options: AiServerOptions) => {
    const base = defineIntegrationServer({ id, tester })
    const extension = options.providers?.[id]
    return extension ? extendIntegrationServer(base, extension) : base
}

/** Adaptadores de servidor dos dois hubs, dos provedores fixos e dos customizados. */
export function aiServerAdapters(options: AiServerOptions = {}): IntegrationServerAdapter[] {
    const providersHub = defineIntegrationServer({
        id: AI_PROVIDERS_HUB_ID,
        tester: testAiHub,
        routes: AI_ROUTES,
        dynamicChildren: customProviderDefinitions,
        dynamicIdPattern: /^ai_custom_/,
        jobs: {
            [OPENCODE_GO_USAGE_JOB_ID]: async () => (await import("./features/opencode-quota/server/go-usage")).runOpencodeGoUsageRefresh(),
            [COMMAND_CODE_USAGE_JOB_ID]: async () => (await import("./features/command-code-usage/server/usage")).runCommandCodeUsageRefresh(),
            [FX_PTAX_JOB_ID]: async () => (await import("./features/ai-billing/server/fx")).runFxPtaxRoutine(),
            [AI_SUBSCRIPTION_DAYS_JOB_ID]: async () => (await import("./features/ai-billing/server/subscription-days")).runSubscriptionDaysRoutine(),
        },
    })
    const agentsHub = defineIntegrationServer({ id: AI_HUB_ID, ...(options.agentsTester ? { tester: options.agentsTester } : {}) })
    return [
        options.providersHub ? extendIntegrationServer(providersHub, options.providersHub) : providersHub,
        options.hub ? extendIntegrationServer(agentsHub, options.hub) : agentsHub,
        provider("ai_opencode", testOpencode, options),
        provider("ai_gemini", testGemini, options),
        provider("ai_anthropic", testAnthropic, options),
        provider("ai_openai", testOpenai, options),
        provider("ai_deepseek", testDeepseek, options),
        provider("ai_opencode_go", testOpencodeGo, options),
        provider("ai_command_code", testCommandCode, options),
        provider("ai_jev", testJev, options),
        provider("ai_vercel_gateway", testVercelGateway, options),
        defineIntegrationServer({ kind: AI_CUSTOM_PROVIDER_KIND, tester: testCustomProvider }),
    ]
}

export function aiCostServerAdapters(): IntegrationServerAdapter[] {
    return [fxPtaxServer(), modelsDevServer()]
}

export { streamAi, prepareModel, samplingOptions, describeAiError, type AiStreamFile, type AiStreamRequest, type AiUsage, type AiStreamEvent, type PreparedModel } from "./ai/stream"
export { configureIaServer, type IaServerHooks } from "./server-config"
export { nativeWebTools, nativeWebFamily, nativeReadEvidence, type NativeWebTools, type NativeWebFamily, type NativeReadEvidence } from "./ai/native-web"
