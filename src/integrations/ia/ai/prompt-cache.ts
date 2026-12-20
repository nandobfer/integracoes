/**
 * Cache de prompt explícito da Anthropic (OPE-267). A Anthropic só reaproveita o prefixo marcado com
 * `cacheControl: { type: "ephemeral" }` (até 4 marcações por requisição); os demais provedores fazem cache automático e
 * não recebem marcação nenhuma. Puro: devolve cópias, nunca altera a entrada, e as marcações existem só no envio.
 */

type ProviderOptions = Record<string, Record<string, unknown>>

const CACHE_OPTIONS: ProviderOptions = { anthropic: { cacheControl: { type: "ephemeral" } } }

export const usesExplicitPromptCache = (provider: string | null | undefined) => provider === "anthropic"

export interface CachedSystemMessage {
    role: "system"
    content: string
    providerOptions: ProviderOptions
}

/**
 * Instruções do turno: na Anthropic, a mensagem de sistema com a marcação no fim (cobre as ferramentas, que vêm antes
 * do sistema no prefixo); nos outros provedores, o texto puro.
 */
export function cachedInstructions(provider: string | null | undefined, text: string): string | CachedSystemMessage {
    return usesExplicitPromptCache(provider) ? { role: "system", content: text, providerOptions: CACHE_OPTIONS } : text
}

/**
 * Marca a ÚLTIMA mensagem para o cache incremental da Anthropic (cada etapa lê o prefixo da anterior). Cópia rasa: só a
 * última mensagem é trocada, com os `providerOptions` dela mesclados. Outros provedores: a mesma lista (cópia).
 */
export function markLastMessageForCache<T>(provider: string | null | undefined, messages: readonly T[]): T[] {
    if (!usesExplicitPromptCache(provider) || messages.length === 0) return [...messages]
    const last = messages[messages.length - 1]
    if (!last || typeof last !== "object") return [...messages]
    const current = (last as { providerOptions?: ProviderOptions }).providerOptions ?? {}
    const marked = { ...last, providerOptions: { ...current, anthropic: { ...(current.anthropic ?? {}), ...CACHE_OPTIONS.anthropic } } } as T
    return [...messages.slice(0, -1), marked]
}
