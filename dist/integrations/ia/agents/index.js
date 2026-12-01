import { z } from "zod";
/**
 * Core de agentes (subpath `/ia/agents`, módulo PURO; OPE-230). O app declara os próprios agentes e features que usam
 * IA (`defineAiAgent`) e usa o core da biblioteca: configuração salva por agente (`/ia/agents/server`), disponibilidade,
 * conferência do catálogo, a corrente de modelos de reserva (`runModelChain`) e a geração (`streamAi`/`prepareModel`
 * de `/ia/server`). A biblioteca não conhece os agentes de nenhum app.
 */
/** Evento em `private-app` quando a configuração de um agente muda. Payload: `{ feature }`. */
export const AI_FEATURE_UPDATED_EVENT = "ai-feature-updated";
/** Entidade da auditoria das configurações dos agentes. */
export const AI_FEATURE_AUDIT_ENTITY = "FeatureIA";
/** Onde o usuário configura os agentes (mensagens acionáveis). */
export const AI_AGENTS_SETTINGS_LABEL = "Integrações › Agentes";
export function defineAiAgent(definition) {
    return definition;
}
export function createAiAgentRegistry(agents) {
    const seen = new Set();
    for (const agent of agents) {
        if (seen.has(agent.id))
            throw new Error(`Agente duplicado no registro: ${agent.id}`);
        seen.add(agent.id);
    }
    return {
        all: () => agents,
        get: (id) => agents.find((agent) => agent.id === id),
        bySettingsKey: (key) => agents.find((agent) => agent.settingsKeys?.includes(key)),
    };
}
/** Provedores aceitos por um agente, a partir da lista de provedores do app. */
export function providersForAgent(providers, requirements = {}) {
    if (requirements.opencodeOnly)
        return providers.filter((provider) => provider === "opencode");
    return providers.filter((provider) => (provider !== "jev" || requirements.allowJev) && (provider !== "opencode" || !requirements.needsTools));
}
// ── Configuração padrão de um agente (aba do hub "Agentes") ──────────────────
const aiModelChoiceSchema = z.strictObject({ model: z.string({ error: "Modelo inválido" }).trim().min(1, "Escolha o modelo").max(200), variant: z.string().trim().max(60).nullable() });
/**
 * Configuração de um agente de texto (ligado, provedor e modelo com reservas, amostragem e instruções extras). Escrita
 * estrita e sem defaults; ligado exige provedor e modelo. Usada pelos agentes da landing e dos termos.
 */
export const aiAgentSettingsSchema = z
    .strictObject({
    enabled: z.boolean({ error: "Informe se o agente está ligado" }),
    provider: z.string({ error: "Provedor inválido" }).trim().min(1).max(80).nullable(),
    model: z.string({ error: "Modelo inválido" }).trim().min(1).max(200).nullable(),
    agent: z.string().trim().max(120).nullable(),
    variant: z.string().trim().max(60).nullable(),
    temperature: z.number({ error: "Temperatura inválida" }).min(0).max(2).nullable(),
    maxOutputTokens: z.number({ error: "Limite inválido" }).int("Use um número inteiro de tokens").min(256, "Use entre 256 e 64000 tokens").max(64000, "Use entre 256 e 64000 tokens").nullable(),
    fallbacks: z.array(aiModelChoiceSchema).max(5, "Use no máximo 5 modelos de reserva"),
    instrucoes: z.string({ error: "Instruções inválidas" }).max(4000, "Use no máximo 4000 caracteres"),
})
    .superRefine((value, context) => {
    if (value.enabled && (!value.provider || !value.model))
        context.addIssue({ code: "custom", path: ["model"], message: "Escolha o provedor e o modelo para ligar o agente" });
});
export const AI_AGENT_SETTINGS_DEFAULTS = { enabled: false, provider: null, model: null, agent: null, variant: null, temperature: null, maxOutputTokens: null, fallbacks: [], instrucoes: "" };
/** Corrente de modelos: o principal seguido das reservas, sem repetidos (mesmo modelo e variante). */
export function modelChainOf(primary, fallbacks = []) {
    const chain = [primary];
    for (const item of fallbacks) {
        if (chain.some((entry) => entry.model === item.model && (entry.variant ?? null) === (item.variant ?? null)))
            continue;
        chain.push(item);
    }
    return chain;
}
/**
 * Roda a corrente: tenta o principal e, se a falha for do modelo/provedor (`shouldFallback`), avisa (`onSwitch`) e
 * tenta a próxima reserva. Cancelamento (`signal`) e falhas que não são do modelo param na hora. Nunca lança por
 * conta própria: erros da tentativa propagam como vieram.
 */
export async function runModelChain(chain, attempt, options) {
    const attempts = options.attachOnly ? chain.slice(0, 1) : [...chain];
    if (attempts.length === 0)
        throw new Error("Corrente de modelos vazia");
    const results = [];
    for (let index = 0;; index++) {
        const choice = attempts[index];
        const result = await attempt(choice, index);
        results.push(result);
        if (!options.shouldFallback(result) || options.signal?.aborted)
            return { result, results, choice, index, exhausted: false };
        const next = attempts[index + 1];
        if (next === undefined)
            return { result, results, choice, index, exhausted: true };
        await options.onSwitch?.({ from: choice, to: next, index: index + 1, total: attempts.length - 1, reason: options.reason?.(result) || "erro do provedor" });
    }
}
