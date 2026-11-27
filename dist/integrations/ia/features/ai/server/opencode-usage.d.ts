import type { OpencodeUsageQuery, OpencodeUsageSummary } from "../opencode-usage";
/**
 * Consumo do OpenCode por origem (feature de IA, refinamento ou mesa), restrito ao período.
 * Mesmo agregador e mesmo contrato (`rows`) do painel dos provedores diretos; `coverageFrom`
 * mostra desde quando há medição.
 */
export declare function getOpencodeUsage(query: OpencodeUsageQuery): Promise<OpencodeUsageSummary>;
