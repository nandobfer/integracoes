/**
 * Cache de prompt explícito da Anthropic (OPE-267). A Anthropic só reaproveita o prefixo marcado com
 * `cacheControl: { type: "ephemeral" }` (até 4 marcações por requisição); os demais provedores fazem cache automático e
 * não recebem marcação nenhuma. Puro: devolve cópias, nunca altera a entrada, e as marcações existem só no envio.
 */
type ProviderOptions = Record<string, Record<string, unknown>>;
export declare const usesExplicitPromptCache: (provider: string | null | undefined) => provider is "anthropic";
export interface CachedSystemMessage {
    role: "system";
    content: string;
    providerOptions: ProviderOptions;
}
/**
 * Instruções do turno: na Anthropic, a mensagem de sistema com a marcação no fim (cobre as ferramentas, que vêm antes
 * do sistema no prefixo); nos outros provedores, o texto puro.
 */
export declare function cachedInstructions(provider: string | null | undefined, text: string): string | CachedSystemMessage;
/**
 * Marca a ÚLTIMA mensagem para o cache incremental da Anthropic (cada etapa lê o prefixo da anterior). Cópia rasa: só a
 * última mensagem é trocada, com os `providerOptions` dela mesclados. Outros provedores: a mesma lista (cópia).
 */
export declare function markLastMessageForCache<T>(provider: string | null | undefined, messages: readonly T[]): T[];
export {};
