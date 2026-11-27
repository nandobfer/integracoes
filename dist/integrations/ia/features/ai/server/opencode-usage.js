import { getProviderUsage } from "./provider-usage.js";
/**
 * Consumo do OpenCode por origem (feature de IA, refinamento ou mesa), restrito ao período.
 * Mesmo agregador e mesmo contrato (`rows`) do painel dos provedores diretos; `coverageFrom`
 * mostra desde quando há medição.
 */
export async function getOpencodeUsage(query) {
    return getProviderUsage("opencode", query);
}
