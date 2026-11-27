/**
 * Filtro "Chave de API" dos painéis de consumo (OPE-155) — módulo PURO (tela, rotas e agregadores).
 *
 * - `all` (padrão): todas as chaves;
 * - `<id da chave>`: só o consumo daquela chave;
 * - `none`: registros sem chave identificada (histórico anterior à OPE-155) — métricas desconhecidas
 *   continuam desconhecidas, nunca zero;
 * - `removed`: chaves que já foram removidas do chaveiro.
 */
declare const USAGE_KEY_ALL = "all";
declare const USAGE_KEY_NONE = "none";
declare const USAGE_KEY_REMOVED = "removed";
/** Formato do id de uma chave do chaveiro (`newApiKeyId` em `src/lib/integrations/key-ring.ts`). */
declare const API_KEY_ID_PATTERN: RegExp;
declare const USAGE_KEY_PATTERN: RegExp;
declare function isUsageKeyValue(value: string): boolean;
/** `$match` do Mongo para o filtro, dadas as chaves que existem hoje no provedor. */
declare function usageKeyMatch(value: string | undefined, currentKeyIds: readonly string[]): Record<string, unknown>;
interface UsageKeyOption {
    value: string;
    label: string;
}
/** Opções do seletor: todas, cada chave atual (a ativa marcada), sem chave identificada e removidas. */
declare function usageKeyOptions(keys: readonly {
    id: string;
    name: string;
    active: boolean;
}[]): UsageKeyOption[];
/** Valor efetivo da URL: id que não existe mais no provedor (ou lixo) volta para "Todas". */
declare function resolveUsageKey(value: string, keys: readonly {
    id: string;
}[] | undefined): string;

export { API_KEY_ID_PATTERN, USAGE_KEY_ALL, USAGE_KEY_NONE, USAGE_KEY_PATTERN, USAGE_KEY_REMOVED, type UsageKeyOption, isUsageKeyValue, resolveUsageKey, usageKeyMatch, usageKeyOptions };
