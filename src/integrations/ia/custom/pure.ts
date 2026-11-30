import { z } from "zod"
import { defineLibraryIntegration, type IntegrationDefinition } from "../../../core/definition"
import { AI_CUSTOM_SLUG_PATTERN, customAiIntegrationId, customAiProviderId } from "../ai/providers"
import { AI_PROVIDERS_HUB_ID, aiProviderPagePath } from "../constants"

/**
 * Provedores de IA customizados (OpenAI compatible), criados pela tela "Adicionar provedor
 * customizado" (módulo PURO). Cada um vira uma integração-filha de "Provedores de IA" com
 * id `ai_custom_<slug>`, página `/<base>/provedores-ia/custom-<slug>` (o antigo `ia/custom-<slug>` redireciona) e
 * provedor `custom-<slug>`. O cadastro
 * (nome, URL base e modelos manuais com preço opcional) fica em `ai_custom_providers`; a
 * configuração e o chaveiro ficam na mesma coleção das demais integrações.
 */

export const AI_CUSTOM_PROVIDER_KIND = "ai-custom-provider"
export const AI_CUSTOM_PROVIDERS_UPDATED_EVENT = "ai-custom-providers-updated"
export const AI_CUSTOM_PROVIDER_AUDIT_ENTITY = "ProvedorIACustomizado"
export const AI_CUSTOM_NAME_MAX = 60
export const AI_CUSTOM_MODELS_MAX = 100

export interface AiCustomModel {
    id: string
    label?: string
    /** US$ por 1M de tokens de entrada (opcional). */
    inputUsdPerM?: number
    /** US$ por 1M de tokens de saída (opcional). */
    outputUsdPerM?: number
}

/** Um lugar do app que usa o provedor customizado (feature, agente ou reserva), com o link da configuração. */
export interface AiCustomProviderUsage {
    label: string
    href: string | null
}

export interface AiCustomProviderDto {
    slug: string
    providerId: `custom-${string}`
    integrationId: string
    name: string
    baseUrl: string
    manualModels: AiCustomModel[]
    createdAt: string
    updatedAt: string
}

const price = z
    .number({ message: "Informe um número" })
    .min(0, "O preço não pode ser negativo")
    .max(100_000, "Preço alto demais")
    .optional()

export const aiCustomModelSchema = z.object({
    id: z.string().trim().min(1, "Informe o id do modelo").max(200, "Use no máximo 200 caracteres"),
    label: z.string().trim().max(120, "Use no máximo 120 caracteres").optional(),
    inputUsdPerM: price,
    outputUsdPerM: price,
})

const baseUrl = z
    .string()
    .trim()
    .min(1, "Informe a URL base")
    .refine((value) => {
        try {
            const url = new URL(value)
            return url.protocol === "http:" || url.protocol === "https:"
        } catch {
            return false
        }
    }, "Informe uma URL http(s) válida (ex.: https://api.exemplo.com/v1)")
    .transform((value) => value.replace(/\/+$/, ""))

const name = z.string().trim().min(1, "Informe um nome").max(AI_CUSTOM_NAME_MAX, `Use no máximo ${AI_CUSTOM_NAME_MAX} caracteres`)

const manualModels = z
    .array(aiCustomModelSchema)
    .max(AI_CUSTOM_MODELS_MAX, `No máximo ${AI_CUSTOM_MODELS_MAX} modelos`)
    .superRefine((models, ctx) => {
        const seen = new Set<string>()
        models.forEach((model, index) => {
            if (seen.has(model.id)) ctx.addIssue({ code: "custom", path: [index, "id"], message: "Modelo repetido" })
            seen.add(model.id)
        })
    })

export const createAiCustomProviderSchema = z.object({ name, baseUrl, manualModels: manualModels.default([]) })
export type CreateAiCustomProviderInput = z.input<typeof createAiCustomProviderSchema>

export const updateAiCustomProviderSchema = z.object({ name: name.optional(), baseUrl: baseUrl.optional(), manualModels: manualModels.optional() })
export type UpdateAiCustomProviderInput = z.input<typeof updateAiCustomProviderSchema>

/** Slug a partir do nome: minúsculas sem acento, só letras, números e hífen (até 40). */
export function slugifyCustomProviderName(value: string): string {
    const slug = value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40)
        .replace(/-+$/g, "")
    return AI_CUSTOM_SLUG_PATTERN.test(slug) ? slug : "provedor"
}

/** Slug único: acrescenta `-2`, `-3`... quando já existe. */
export function uniqueCustomSlug(base: string, taken: ReadonlySet<string>): string {
    if (!taken.has(base)) return base
    for (let n = 2; ; n += 1) {
        const suffix = `-${n}`
        const candidate = `${base.slice(0, 40 - suffix.length).replace(/-+$/g, "")}${suffix}`
        if (!taken.has(candidate)) return candidate
    }
}

/** Definição da integração-filha de um provedor customizado. */
export function customProviderDefinition(provider: Pick<AiCustomProviderDto, "slug" | "name" | "baseUrl">): IntegrationDefinition {
    return defineLibraryIntegration({
        id: customAiIntegrationId(provider.slug),
        kind: AI_CUSTOM_PROVIDER_KIND,
        name: provider.name,
        description: `Provedor OpenAI compatible em ${provider.baseUrl}`,
        parent: AI_PROVIDERS_HUB_ID,
        path: aiProviderPagePath(customAiProviderId(provider.slug)),
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [{ key: "apiKey", label: "API key", description: "Chave do provedor (Bearer); gerenciada na lista Chaves de API (várias em uso, uma principal). Opcional para servidores sem autenticação", keyRing: true }],
    })
}

/** Custo (US$) de uma geração pelo preço manual do modelo; `null` sem preço informado. */
export function customModelCostUsd(model: AiCustomModel | undefined, inputTokens: number | null, outputTokens: number | null): number | null {
    if (!model || (model.inputUsdPerM === undefined && model.outputUsdPerM === undefined)) return null
    const input = ((inputTokens ?? 0) * (model.inputUsdPerM ?? 0)) / 1_000_000
    const output = ((outputTokens ?? 0) * (model.outputUsdPerM ?? 0)) / 1_000_000
    return input + output
}
