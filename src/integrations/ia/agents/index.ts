import type { AiProviderId } from "../ai/providers"

/**
 * Core de agentes (subpath `/ia/agents`, módulo PURO; OPE-230). O app declara os próprios agentes e features que usam
 * IA (`defineAiAgent`) e usa o core da biblioteca: configuração salva por agente (`/ia/agents/server`), disponibilidade,
 * conferência do catálogo, a corrente de modelos de reserva (`runModelChain`) e a geração (`streamAi`/`prepareModel`
 * de `/ia/server`). A biblioteca não conhece os agentes de nenhum app.
 */

/** Evento em `private-app` quando a configuração de um agente muda. Payload: `{ feature }`. */
export const AI_FEATURE_UPDATED_EVENT = "ai-feature-updated"
/** Entidade da auditoria das configurações dos agentes. */
export const AI_FEATURE_AUDIT_ENTITY = "FeatureIA"
/** Onde o usuário configura os agentes (mensagens acionáveis). */
export const AI_AGENTS_SETTINGS_LABEL = "Integrações › Agentes"

/** Do que o agente precisa do provedor (filtra os provedores na escolha). */
export interface AiAgentRequirements {
    /** Só o OpenCode de sessão (sessão longa, ferramentas e perguntas do servidor). */
    opencodeOnly?: boolean
    /** Aceita o JEV (decisão estruturada, sem texto). */
    allowJev?: boolean
    /** Precisa de provedores que executam as ferramentas do app (exclui o OpenCode de sessão). */
    needsTools?: boolean
}

/** Agente ou feature de IA declarado pelo app. */
export interface AiAgentDefinition {
    /** Id estável (ex.: a aba `?aba=` do hub "Agentes"). */
    readonly id: string
    /** Nome exibido. */
    readonly label: string
    /** Papel do agente em uma frase (o que ele faz no app). */
    readonly role: string
    /** Chaves das configurações salvas em `ai_feature_settings` (uma por feature do agente). */
    readonly settingsKeys?: readonly string[]
    readonly requirements?: AiAgentRequirements
}

export function defineAiAgent<const D extends AiAgentDefinition>(definition: D): D {
    return definition
}

export interface AiAgentRegistry<D extends AiAgentDefinition = AiAgentDefinition> {
    all(): readonly D[]
    get(id: string): D | undefined
    /** Agente dono de uma configuração salva (`settingsKeys`). */
    bySettingsKey(key: string): D | undefined
}

export function createAiAgentRegistry<D extends AiAgentDefinition>(agents: readonly D[]): AiAgentRegistry<D> {
    const seen = new Set<string>()
    for (const agent of agents) {
        if (seen.has(agent.id)) throw new Error(`Agente duplicado no registro: ${agent.id}`)
        seen.add(agent.id)
    }
    return {
        all: () => agents,
        get: (id) => agents.find((agent) => agent.id === id),
        bySettingsKey: (key) => agents.find((agent) => agent.settingsKeys?.includes(key)),
    }
}

/** Provedores aceitos por um agente, a partir da lista de provedores do app. */
export function providersForAgent<P extends AiProviderId>(providers: readonly P[], requirements: AiAgentRequirements = {}): P[] {
    if (requirements.opencodeOnly) return providers.filter((provider) => provider === "opencode")
    return providers.filter((provider) => (provider !== "jev" || requirements.allowJev) && (provider !== "opencode" || !requirements.needsTools))
}

// ── Corrente de modelos (principal + reservas) ───────────────────────────────

/** Escolha de modelo de uma etapa da corrente. */
export interface AiModelChoiceLike {
    model: string | null
    variant?: string | null
}

/** Corrente de modelos: o principal seguido das reservas, sem repetidos (mesmo modelo e variante). */
export function modelChainOf<C extends AiModelChoiceLike>(primary: C, fallbacks: readonly C[] = []): C[] {
    const chain: C[] = [primary]
    for (const item of fallbacks) {
        if (chain.some((entry) => entry.model === item.model && (entry.variant ?? null) === (item.variant ?? null))) continue
        chain.push(item)
    }
    return chain
}

export interface ModelChainSwitch<C> {
    from: C
    to: C
    /** Posição da reserva que assume (1 = primeira reserva). */
    index: number
    /** Quantas reservas a corrente tem. */
    total: number
    reason: string
}

export interface ModelChainOptions<C, R> {
    signal?: AbortSignal
    /** Só o principal (ex.: reconexão a uma execução existente, sem trocar de modelo). */
    attachOnly?: boolean
    /** A tentativa falhou por causa do modelo/provedor (só essas trocam para a reserva). */
    shouldFallback(result: R): boolean
    /** Motivo exibido na troca (padrão: "erro do provedor"). */
    reason?(result: R): string | null | undefined
    onSwitch?(change: ModelChainSwitch<C>): void | Promise<void>
}

export interface ModelChainRun<C, R> {
    /** Resultado da última tentativa. */
    result: R
    /** Todas as tentativas, na ordem (ex.: para somar custo e duração). */
    results: R[]
    /** Escolha da última tentativa e a posição dela na corrente. */
    choice: C
    index: number
    /** A última tentativa falhou pelo modelo e não havia reserva (corrente esgotada). */
    exhausted: boolean
}

/**
 * Roda a corrente: tenta o principal e, se a falha for do modelo/provedor (`shouldFallback`), avisa (`onSwitch`) e
 * tenta a próxima reserva. Cancelamento (`signal`) e falhas que não são do modelo param na hora. Nunca lança por
 * conta própria: erros da tentativa propagam como vieram.
 */
export async function runModelChain<C, R>(chain: readonly C[], attempt: (choice: C, index: number) => Promise<R>, options: ModelChainOptions<C, R>): Promise<ModelChainRun<C, R>> {
    const attempts = options.attachOnly ? chain.slice(0, 1) : [...chain]
    if (attempts.length === 0) throw new Error("Corrente de modelos vazia")
    const results: R[] = []
    for (let index = 0; ; index++) {
        const choice = attempts[index]!
        const result = await attempt(choice, index)
        results.push(result)
        if (!options.shouldFallback(result) || options.signal?.aborted) return { result, results, choice, index, exhausted: false }
        const next = attempts[index + 1]
        if (next === undefined) return { result, results, choice, index, exhausted: true }
        await options.onSwitch?.({ from: choice, to: next, index: index + 1, total: attempts.length - 1, reason: options.reason?.(result) || "erro do provedor" })
    }
}
