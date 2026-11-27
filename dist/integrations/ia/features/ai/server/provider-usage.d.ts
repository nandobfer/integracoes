import { type ProviderUsageSummary, type UsageQuery } from "../provider-usage";
/** Recorte por chave de API (OPE-155); "Chaves removidas" compara com as chaves atuais do provedor. */
export declare function providerKeyMatch(provider: string, apiKey: string | undefined): Promise<Record<string, unknown>>;
/**
 * Consumo de um provedor por recurso (feature ou agente), restrito ao período. Usa apenas
 * `ai_consumption_logs` (medição prospectiva) — não soma os acumuladores legados, para não duplicar.
 * `coverageFrom` mostra desde quando há medição daquele provedor.
 */
export declare function getProviderUsage(provider: string, query: UsageQuery): Promise<ProviderUsageSummary>;
