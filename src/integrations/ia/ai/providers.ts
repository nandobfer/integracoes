/**
 * Provedores de IA (módulo PURO, usado pela tela e pelo servidor). Cada provedor é uma
 * integração-filha de "Provedores de IA" (`ai_providers`) no catálogo de integrações.
 */

import type { IntegrationId } from "../../../core/definition"

export const AI_PROVIDER_IDS = ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev", "vercel-gateway"] as const
/** Provedores fixos da biblioteca. */
export type AiBuiltinProviderId = (typeof AI_PROVIDER_IDS)[number]
/** Provedor customizado (OpenAI compatible) criado pela tela: `custom-<slug>`. */
export type AiCustomProviderId = `custom-${string}`
export type AiProviderId = AiBuiltinProviderId | AiCustomProviderId

/** Provedores fixos que geram texto (ex.: "Resumos de tarefas" e "Tags de tarefas"); os customizados também geram. */
export const AI_TEXT_PROVIDER_IDS = ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "vercel-gateway"] as const
export type AiTextProviderId = (typeof AI_TEXT_PROVIDER_IDS)[number] | AiCustomProviderId

export const AI_CUSTOM_PROVIDER_PREFIX = "custom-"
export const AI_CUSTOM_INTEGRATION_PREFIX = "ai_custom_"
export const AI_CUSTOM_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/

export function isCustomAiProviderId(value: string): value is AiCustomProviderId {
    return value.startsWith(AI_CUSTOM_PROVIDER_PREFIX) && AI_CUSTOM_SLUG_PATTERN.test(value.slice(AI_CUSTOM_PROVIDER_PREFIX.length))
}

export const customAiProviderId = (slug: string): AiCustomProviderId => `${AI_CUSTOM_PROVIDER_PREFIX}${slug}`
export const customAiIntegrationId = (slug: string): string => `${AI_CUSTOM_INTEGRATION_PREFIX}${slug}`
export const customSlugOf = (id: AiCustomProviderId): string => id.slice(AI_CUSTOM_PROVIDER_PREFIX.length)

export function customSlugOfIntegration(integrationId: string): string | null {
    if (!integrationId.startsWith(AI_CUSTOM_INTEGRATION_PREFIX)) return null
    const slug = integrationId.slice(AI_CUSTOM_INTEGRATION_PREFIX.length)
    return AI_CUSTOM_SLUG_PATTERN.test(slug) ? slug : null
}

export interface AiProviderDef {
    readonly id: AiProviderId
    readonly integrationId: IntegrationId
    readonly name: string
    /** Gera texto para as features do app (streaming). O JEV decide de forma estruturada e não gera texto. */
    readonly supportsTextGeneration: boolean
    /** Aceita temperatura e máximo de tokens (o OpenCode ignora parâmetros de amostragem). */
    readonly supportsSampling: boolean
    /** Sessões rodam com um agente do servidor (OpenCode). */
    readonly supportsAgent: boolean
    /** Rótulo da escolha de "variante" do modelo. */
    readonly variantLabel: string
}

export const AI_PROVIDERS: readonly AiProviderDef[] = [
    { id: "opencode", integrationId: "ai_opencode", name: "OpenCode", supportsTextGeneration: true, supportsSampling: false, supportsAgent: true, variantLabel: "Variante" },
    { id: "gemini", integrationId: "ai_gemini", name: "Gemini", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Raciocínio (thinking)" },
    { id: "anthropic", integrationId: "ai_anthropic", name: "Anthropic", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Raciocínio" },
    { id: "openai", integrationId: "ai_openai", name: "OpenAI", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
    { id: "deepseek", integrationId: "ai_deepseek", name: "DeepSeek", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Raciocínio" },
    // Só inferência pela API do Go (assinatura OpenCode Go): não abre sessão no host nem roda agente.
    { id: "opencode-go", integrationId: "ai_opencode_go", name: "OpenCode Go", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
    // Provider API do Command Code (OPE-190): só inferência por API, sem sessão no host nem agente.
    { id: "command-code", integrationId: "ai_command_code", name: "Command Code", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
    { id: "jev", integrationId: "ai_jev", name: "JEV", supportsTextGeneration: false, supportsSampling: false, supportsAgent: false, variantLabel: "Variante" },
    // Vercel AI Gateway (OPE-230, formato do Zaturno): modelos `provedor/modelo` de vários provedores, com o custo informado na resposta.
    { id: "vercel-gateway", integrationId: "ai_vercel_gateway", name: "Vercel AI Gateway", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
]

/**
 * Provedores customizados conhecidos neste processo/navegador (nome exibido). O servidor preenche ao
 * carregar `ai_custom_providers`; o navegador, ao ler a lista. Sem registro, o nome é o slug.
 */
const knownCustomNames = new Map<string, string>()

export function setKnownCustomAiProviders(list: readonly { slug: string; name: string }[]): void {
    knownCustomNames.clear()
    for (const item of list) knownCustomNames.set(item.slug, item.name)
}

export function knownCustomAiProviders(): AiProviderDef[] {
    return [...knownCustomNames.keys()].map((slug) => customProviderDef(customAiProviderId(slug)))
}

function customProviderDef(id: AiCustomProviderId): AiProviderDef {
    const slug = customSlugOf(id)
    return {
        id,
        integrationId: customAiIntegrationId(slug),
        name: knownCustomNames.get(slug) ?? slug,
        supportsTextGeneration: true,
        supportsSampling: true,
        supportsAgent: false,
        variantLabel: "Esforço de raciocínio",
    }
}

export function getAiProvider(id: AiProviderId): AiProviderDef {
    if (isCustomAiProviderId(id)) return customProviderDef(id)
    return AI_PROVIDERS.find((provider) => provider.id === id)!
}

/** Provedores fixos e os customizados conhecidos, nesta ordem. */
export function listAiProviders(): AiProviderDef[] {
    return [...AI_PROVIDERS, ...knownCustomAiProviders()]
}

export function isAiProviderId(value: string): value is AiProviderId {
    return (AI_PROVIDER_IDS as readonly string[]).includes(value) || isCustomAiProviderId(value)
}

/** Provedor de texto? As features de texto só aceitam estes (o JEV fica de fora). */
export function isAiTextProviderId(value: string): value is AiTextProviderId {
    return (AI_TEXT_PROVIDER_IDS as readonly string[]).includes(value) || isCustomAiProviderId(value)
}

export function aiProviderOfIntegration(integrationId: IntegrationId): AiProviderDef | undefined {
    const slug = customSlugOfIntegration(integrationId)
    if (slug) return customProviderDef(customAiProviderId(slug))
    return AI_PROVIDERS.find((provider) => provider.integrationId === integrationId)
}

/** Modelo disponível num provedor. */
export interface AiModelDto {
    /** Id usado na chamada (OpenCode: `provedor/modelo`; Gemini: `gemini-…`). */
    id: string
    name: string
    /** Variantes aceitas (OpenCode: `variants` do modelo; Gemini: níveis de thinking; Anthropic, OpenAI e DeepSeek: nível de raciocínio; OpenCode Go e Command Code: esforços do próprio modelo). */
    variants: string[]
    /** Grupo exibido na lista (OpenCode: provedor de origem). */
    group: string | null
    contextWindow: number | null
    /** Sem custo por token (ex.: modelos gratuitos do OpenCode Zen). */
    free: boolean
    /** Tipos de entrada aceitos (OpenCode Go e Command Code: `text`, `image/png`, `application/pdf`...). */
    inputModalities?: string[]
    /** Modelo de decisão (OPE-268): responde perguntas tipadas com probabilidade, sem gerar texto. Ausente = texto. */
    modality?: "decision"
    /** Capacidades e limites do modelo de decisão (só quando `modality === "decision"`). */
    decision?: AiDecisionCapabilities
}

/** Tipos de pergunta de decisão, no formato do JEV (`noul` = sim/não com probabilidade). */
export const AI_DECISION_QUESTION_TYPES = ["noul", "score", "choice"] as const
export type AiDecisionQuestionType = (typeof AI_DECISION_QUESTION_TYPES)[number]

/** Capacidades de um modelo de decisão; limite ou preço desconhecido = `null`. */
export interface AiDecisionCapabilities {
    /** Tamanho máximo da entrada (estado + todas as perguntas), em tokens. */
    maxInputTokens: number | null
    /** Tamanho máximo do estado + uma única pergunta, em tokens (só o JEV tem os dois limites). */
    maxQuestionTokens?: number | null
    /** Perguntas por chamada. */
    maxQuestions: number | null
    questionTypes: AiDecisionQuestionType[]
    /** A resposta traz a confiança de cada pergunta de nota ou escolha. */
    confidence: boolean
    inputPricePerMillionUsd: number | null
    /**
     * Faixas do preço de entrada pelo tamanho da entrada: a faixa de maior `minTokens` alcançada vale para a entrada
     * inteira (ex.: `gpt-6-luna`, US$ 0,20/M a partir de 272.001 tokens). Sem faixas, vale `inputPricePerMillionUsd`.
     */
    inputPriceTiers?: AiDecisionPriceTier[]
    /** Preço fixo por chamada (alguns modelos do Gateway). */
    requestPriceUsd: number | null
}

export interface AiDecisionPriceTier {
    /** Primeira contagem de tokens de entrada da faixa. */
    minTokens: number
    pricePerMillionUsd: number
}

/** Modalidade de uma escolha de modelo: texto (padrão) ou decisão. */
export type AiModelModality = "text" | "decision"

/** Provedores fixos com modelos de decisão. */
export const AI_DECISION_PROVIDER_IDS = ["gemini", "openai", "vercel-gateway", "jev"] as const
export type AiDecisionProviderId = (typeof AI_DECISION_PROVIDER_IDS)[number]

export function isAiDecisionProviderId(value: string): value is AiDecisionProviderId {
    return (AI_DECISION_PROVIDER_IDS as readonly string[]).includes(value)
}

/** Agente primário do servidor OpenCode. */
export interface AiAgentDto {
    id: string
    name: string
    description: string | null
}

/** Skill instalada no servidor OpenCode (o conteúdo fica no servidor; `empty` = conteúdo em branco). */
export interface AiSkillDto {
    id: string
    name: string
    description: string | null
    path: string
    empty: boolean
}

/** Situação de um provedor para escolha nas features. */
export interface AiProviderStatusDto {
    id: AiProviderId
    integrationId: IntegrationId
    name: string
    configured: boolean
    /** Configurado e com o último teste verde ou amarelo. */
    connected: boolean
}

export const GEMINI_THINKING_LEVELS = ["low", "medium", "high"] as const

/** Níveis de raciocínio (opção `reasoning` da AI SDK) dos modelos que raciocinam na Anthropic, OpenAI e DeepSeek. */
export const AI_REASONING_LEVELS = ["low", "medium", "high"] as const
export type AiReasoningLevel = (typeof AI_REASONING_LEVELS)[number]

export function isAiReasoningLevel(value: string): value is AiReasoningLevel {
    return (AI_REASONING_LEVELS as readonly string[]).includes(value)
}
