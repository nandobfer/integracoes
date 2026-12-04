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

/**
 * Identificador do usuário final no corpo das gerações (OPE-251): ligado, toda chamada leva `[field]: sha256(id)`, com o
 * id cru informado pelo app (`endUser` da chamada ou o gancho `endUserId` de `configureIaServer`) ou, sem ele, o id do
 * próprio provedor.
 */
export interface AiCustomEndUserId {
    enabled: boolean
    /** Nome do campo no corpo (padrão `safety_identifier`). */
    field: string
}

export interface AiCustomProviderDto {
    slug: string
    providerId: `custom-${string}`
    integrationId: string
    name: string
    baseUrl: string
    manualModels: AiCustomModel[]
    /** JSON mesclado no corpo de toda geração; `null` = nenhum. */
    extraBody: Record<string, unknown> | null
    endUserId: AiCustomEndUserId
    createdAt: string
    updatedAt: string
}

export const AI_CUSTOM_END_USER_FIELD_DEFAULT = "safety_identifier"
export const AI_CUSTOM_EXTRA_BODY_MAX_BYTES = 8 * 1024
/** Chaves do corpo que os parâmetros extras não podem trazer (o SDK é quem monta). */
export const AI_CUSTOM_RESERVED_BODY_KEYS = ["model", "messages", "stream", "stream_options", "tools", "tool_choice"] as const
export const AI_CUSTOM_END_USER_FIELD_PATTERN = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/

export const DEFAULT_AI_CUSTOM_END_USER_ID: AiCustomEndUserId = { enabled: false, field: AI_CUSTOM_END_USER_FIELD_DEFAULT }

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)

/**
 * Valida e normaliza os parâmetros extras: objeto JSON (sem array nem valor solto), até 8 KB serializado; `{}` e
 * vazio viram `null`. Devolve a mensagem pt-BR do problema.
 */
export function normalizeExtraBody(value: unknown): { ok: true; value: Record<string, unknown> | null } | { ok: false; message: string } {
    if (value === null || value === undefined) return { ok: true, value: null }
    if (!isPlainObject(value)) return { ok: false, message: 'Os parâmetros extras precisam ser um objeto JSON (ex.: { "metadata": { "app": "x" } })' }
    const json = JSON.stringify(value)
    if (new TextEncoder().encode(json).length > AI_CUSTOM_EXTRA_BODY_MAX_BYTES) return { ok: false, message: `Os parâmetros extras passam de ${AI_CUSTOM_EXTRA_BODY_MAX_BYTES / 1024} KB` }
    const parsed = JSON.parse(json) as Record<string, unknown>
    return { ok: true, value: Object.keys(parsed).length ? parsed : null }
}

/** Texto do campo JSON do formulário → parâmetros extras (vazio = nenhum). */
export function parseExtraBodyText(text: string): { ok: true; value: Record<string, unknown> | null } | { ok: false; message: string } {
    if (!text.trim()) return { ok: true, value: null }
    let parsed: unknown
    try {
        parsed = JSON.parse(text)
    } catch {
        return { ok: false, message: "JSON inválido: confira aspas, vírgulas e chaves" }
    }
    return normalizeExtraBody(parsed)
}

/** Chave dos parâmetros extras que conflita com o corpo do SDK ou com o campo do identificador; `null` sem conflito. */
export function extraBodyConflict(extraBody: Record<string, unknown> | null | undefined, endUserId: AiCustomEndUserId | null | undefined): string | null {
    if (!extraBody) return null
    for (const key of Object.keys(extraBody)) {
        if ((AI_CUSTOM_RESERVED_BODY_KEYS as readonly string[]).includes(key)) return `Os parâmetros extras não podem trazer “${key}”: esse campo é montado pela geração`
        if (endUserId?.enabled && key === endUserId.field) return `Os parâmetros extras não podem trazer “${key}”: é o campo do identificador do usuário final`
    }
    return null
}

export const AI_CUSTOM_REDACTED = "[valor oculto]"

/**
 * Valores do corpo que não podem sair em erro nem log: o identificador (hash) e os textos dos parâmetros extras (folhas
 * de texto com 4+ caracteres, para não apagar palavras comuns de uma mensagem). Do maior para o menor.
 */
export function customRequestSensitiveValues(extraBody: Record<string, unknown> | null, identifier: string | null): string[] {
    const values = new Set<string>()
    if (identifier) values.add(identifier)
    const visit = (node: unknown) => {
        if (typeof node === "string") {
            if (node.length >= 4) values.add(node)
        } else if (Array.isArray(node)) node.forEach(visit)
        else if (isPlainObject(node)) Object.values(node).forEach(visit)
    }
    visit(extraBody)
    return [...values].sort((a, b) => b.length - a.length)
}

/** Troca cada valor sensível do texto por `[valor oculto]`. */
export function redactCustomRequestValues(text: string, values: readonly string[]): string {
    return values.reduce((acc, value) => acc.split(value).join(AI_CUSTOM_REDACTED), text)
}

/**
 * Corpo final de uma geração: os parâmetros extras, por cima os campos do SDK com valor definido (um `undefined` do
 * SDK não apaga um extra) e, por último, o identificador do usuário final (já em hash).
 */
export function mergeCustomRequestBody(args: Record<string, unknown>, options: { extraBody: Record<string, unknown> | null; identifier: { field: string; value: string } | null }): Record<string, unknown> {
    const body: Record<string, unknown> = { ...(options.extraBody ?? {}) }
    for (const [key, value] of Object.entries(args)) if (value !== undefined) body[key] = value
    if (options.identifier) body[options.identifier.field] = options.identifier.value
    return body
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

const extraBody = z.unknown().transform((value, ctx) => {
    const result = normalizeExtraBody(value)
    if (!result.ok) {
        ctx.addIssue({ code: "custom", message: result.message })
        return z.NEVER
    }
    return result.value
})

export const aiCustomEndUserIdSchema = z.object({
    enabled: z.boolean(),
    field: z
        .string()
        .trim()
        .regex(AI_CUSTOM_END_USER_FIELD_PATTERN, "Use letras, números e _ (até 64 caracteres), começando por letra ou _")
        .default(AI_CUSTOM_END_USER_FIELD_DEFAULT),
})

function checkBodyConflict(data: { extraBody?: Record<string, unknown> | null; endUserId?: AiCustomEndUserId }, ctx: z.RefinementCtx): void {
    const conflict = extraBodyConflict(data.extraBody, data.endUserId)
    if (conflict) ctx.addIssue({ code: "custom", path: ["extraBody"], message: conflict })
}

export const createAiCustomProviderSchema = z
    .object({ name, baseUrl, manualModels: manualModels.default([]), extraBody: extraBody.optional(), endUserId: aiCustomEndUserIdSchema.optional() })
    .superRefine(checkBodyConflict)
export type CreateAiCustomProviderInput = z.input<typeof createAiCustomProviderSchema>

/** Na edição parcial, o conflito com o campo do identificador gravado é conferido de novo no servidor. */
export const updateAiCustomProviderSchema = z
    .object({ name: name.optional(), baseUrl: baseUrl.optional(), manualModels: manualModels.optional(), extraBody: extraBody.optional(), endUserId: aiCustomEndUserIdSchema.optional() })
    .superRefine(checkBodyConflict)
export type UpdateAiCustomProviderInput = z.input<typeof updateAiCustomProviderSchema>

/** Formulário do diálogo: o JSON entra como texto (`extraBodyText`) e vira o `extraBody` do mesmo schema da API. */
export const customProviderFormSchema = z
    .object({ name, baseUrl, manualModels: manualModels.default([]), endUserId: aiCustomEndUserIdSchema, extraBodyText: z.string() })
    .superRefine((data, ctx) => {
        const parsed = parseExtraBodyText(data.extraBodyText)
        if (!parsed.ok) {
            ctx.addIssue({ code: "custom", path: ["extraBodyText"], message: parsed.message })
            return
        }
        const conflict = extraBodyConflict(parsed.value, data.endUserId)
        if (conflict) ctx.addIssue({ code: "custom", path: ["extraBodyText"], message: conflict })
    })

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
