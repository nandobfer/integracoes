import type { GatewayProvider } from "@ai-sdk/gateway"
import type { LanguageModel } from "ai"
import { debugFetch, integrationDebug } from "../../../server/debug"
import { aiProviderSettingsLabel } from "../constants"
import { createKeyFailoverFetch, fetchWithKeyFailover, requireAiProviderKeyOrder, type AiProviderKey } from "./api-keys"
import { AiProviderError } from "./errors"
import type { AiModelDto } from "./providers"
import { toVercelGatewayCredits, toVercelGatewayDecisionModels, toVercelGatewayModels, VERCEL_GATEWAY_CREDITS_URL, VERCEL_GATEWAY_MODELS_URL, vercelGatewayStatusMessage, type VercelGatewayCreditsDto, type VercelGatewayRawModel } from "./vercel-gateway-models"

/**
 * Vercel AI Gateway — SOMENTE servidor (OPE-230, portado do Zaturno sem `env`). Modelos de vários provedores
 * (`provedor/modelo`) pelas chaves em uso do chaveiro (rodízio com troca em falha), pelo `@ai-sdk/gateway`. O custo
 * cobrado vem em cada resposta (`vercel-gateway-models.ts`); o saldo, de `GET /v1/credits` por chave, somado entre
 * todas as chaves cadastradas.
 */

const LABEL = "Vercel AI Gateway"
const INTEGRATION_ID = "ai_vercel_gateway"

function networkError(error: unknown): AiProviderError {
    if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) return new AiProviderError("A consulta ao Vercel AI Gateway foi interrompida ou excedeu o tempo limite")
    return new AiProviderError(`Não foi possível conectar ao Vercel AI Gateway: ${error instanceof Error ? error.message : String(error)}`)
}

/** `fetch` das SDKs com debug sem o corpo (prompts). A chave entra pelo rodízio. */
function gatewayFetch(): typeof fetch {
    const debug = integrationDebug(INTEGRATION_ID)
    return async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
        const request: Omit<RequestInit, "next"> & { next?: unknown } = { ...init }
        delete request.next
        return debugFetch(debug, LABEL, url, request as Omit<RequestInit, "next">, { body: "(corpo omitido)" })
    }
}

/** GET com a chave dada (`key`) ou com o rodízio (troca em falha). */
async function gatewayGet(url: string, signal?: AbortSignal, key?: AiProviderKey): Promise<Response> {
    try {
        const call = (attempt: AiProviderKey) =>
            debugFetch(integrationDebug(INTEGRATION_ID), LABEL, url, { headers: { Authorization: `Bearer ${attempt.apiKey}`, Accept: "application/json" }, cache: "no-store", signal })
        return (await fetchWithKeyFailover(INTEGRATION_ID, LABEL, call, { keys: key ? [key] : undefined })).response
    } catch (error) {
        if (error instanceof AiProviderError) throw error
        throw networkError(error)
    }
}

/** Catálogo do Gateway (só modelos de linguagem). A lista é pública: a chave vai junto, mas não prova nada. */
export async function listVercelGatewayModels(signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]> {
    const res = await gatewayGet(VERCEL_GATEWAY_MODELS_URL, signal, key)
    const known = vercelGatewayStatusMessage(res.status)
    if (known) throw new AiProviderError(known)
    if (!res.ok) throw new AiProviderError(`O Vercel AI Gateway respondeu HTTP ${res.status} ao listar os modelos`)
    const body = (await res.json()) as { data?: VercelGatewayRawModel[] }
    return toVercelGatewayModels(Array.isArray(body.data) ? body.data : [])
}

/** Modelos de decisão do Gateway (`type: "evaluation"`, OPE-268), com limites e preço da lista. */
export async function listVercelGatewayDecisionModels(signal?: AbortSignal): Promise<AiModelDto[]> {
    const res = await gatewayGet(VERCEL_GATEWAY_MODELS_URL, signal)
    const known = vercelGatewayStatusMessage(res.status)
    if (known) throw new AiProviderError(known)
    if (!res.ok) throw new AiProviderError(`O Vercel AI Gateway respondeu HTTP ${res.status} ao listar os modelos`)
    const body = (await res.json()) as { data?: VercelGatewayRawModel[] }
    return toVercelGatewayDecisionModels(Array.isArray(body.data) ? body.data : [])
}

/** Saldo e total usado da conta (USD) de uma chave (ou do rodízio). Exige chave válida e não consome crédito. */
export async function getVercelGatewayCredits(signal?: AbortSignal, key?: AiProviderKey): Promise<{ balance: number | null; totalUsed: number | null }> {
    const res = await gatewayGet(VERCEL_GATEWAY_CREDITS_URL, signal, key)
    const known = vercelGatewayStatusMessage(res.status)
    if (known) throw new AiProviderError(known)
    if (!res.ok) throw new AiProviderError(`O Vercel AI Gateway respondeu HTTP ${res.status} ao consultar os créditos`)
    return toVercelGatewayCredits(await res.json())
}

const sumOf = (values: readonly (number | null)[]): number | null => (values.some((value) => value !== null) ? values.reduce<number>((total, value) => total + (value ?? 0), 0) : null)

/**
 * Saldo e total usado somando TODAS as chaves cadastradas (em uso ou não). A chave que falha fica fora da soma e
 * aparece em `keys.failures`; todas falhando → erro. Duas chaves do mesmo time devolvem o mesmo saldo e são somadas
 * em dobro (a resposta não permite distinguir).
 */
export async function getVercelGatewayCreditsTotal(signal?: AbortSignal): Promise<VercelGatewayCreditsDto> {
    const { allAiProviderKeys } = await import("./api-keys")
    const keys = await allAiProviderKeys(INTEGRATION_ID)
    if (keys.length === 0) throw new AiProviderError(`Vercel AI Gateway sem chave de API: cadastre uma chave em ${aiProviderSettingsLabel(LABEL)}`)
    const results = await Promise.allSettled(keys.map((key) => getVercelGatewayCredits(signal, key)))
    const ok: { balance: number | null; totalUsed: number | null }[] = []
    const failures: { name: string; message: string }[] = []
    results.forEach((result, index) => {
        if (result.status === "fulfilled") ok.push(result.value)
        else failures.push({ name: keys[index]!.name, message: result.reason instanceof AiProviderError ? result.reason.message : "falha ao consultar" })
    })
    if (ok.length === 0) throw new AiProviderError(failures.length === 1 ? failures[0]!.message : `Nenhuma chave do Vercel AI Gateway respondeu: ${failures.map((failure) => `“${failure.name}” (${failure.message})`).join(", ")}`)
    return { balance: sumOf(ok.map((item) => item.balance)), totalUsed: sumOf(ok.map((item) => item.totalUsed)), keys: { total: keys.length, ok: ok.length, failures } }
}

/** Confere a chave pelos créditos: a lista de modelos é pública e não prova nada. `key` confere só aquela chave. */
export async function verifyVercelGatewayKey(signal?: AbortSignal, key?: AiProviderKey): Promise<void> {
    await getVercelGatewayCredits(signal, key)
}

/** Modelo pronto para a AI SDK, com o rodízio das chaves em uso; `currentKeyId` é a chave que respondeu (consumo). */
export async function createVercelGatewayModel(modelId: string): Promise<{ model: LanguageModel; currentKeyId: () => string }> {
    const keys = createKeyFailoverFetch({ order: await requireAiProviderKeyOrder(INTEGRATION_ID, LABEL), label: LABEL, baseFetch: gatewayFetch() })
    const { createGateway } = await import("@ai-sdk/gateway")
    const provider = createGateway({ apiKey: keys.initialApiKey, fetch: keys.fetch })
    return { model: provider(modelId), currentKeyId: () => keys.current().id }
}

/** Modelo de decisão (OPE-268) com o rodízio das chaves em uso. */
export async function createVercelGatewayDecisionModel(modelId: string): Promise<{ model: ReturnType<GatewayProvider["decisionModel"]>; currentKeyId: () => string }> {
    const keys = createKeyFailoverFetch({ order: await requireAiProviderKeyOrder(INTEGRATION_ID, LABEL), label: LABEL, baseFetch: gatewayFetch() })
    const { createGateway } = await import("@ai-sdk/gateway")
    const provider = createGateway({ apiKey: keys.initialApiKey, fetch: keys.fetch })
    return { model: provider.decisionModel(modelId), currentKeyId: () => keys.current().id }
}
