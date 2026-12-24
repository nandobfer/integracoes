import { type SubscriptionExtraUsage } from "../../ai/extra-usage";
import type { UsageQuery } from "../../ai/provider-usage";
import type { OpencodeGoUsageDto } from "../go-types";
/** Somente testes: zera a memória do status. */
export declare function resetGoUsageCacheForTests(): void;
/** "Use balance" das assinaturas das chaves em uso. Reaproveita a leitura recente do status (`GO_STATUS_CACHE_MS`). */
export declare function getOpencodeGoExtraUsage(): Promise<SubscriptionExtraUsage>;
/**
 * Fim do período do filtro (padrão: agora). Ele escolhe o ciclo do gráfico (`goCycleFor`): o padrão "Último
 * mês" termina no fim do dia de hoje em São Paulo e cai sempre no ciclo atual — inclusive entre 21h e 24h,
 * quando já é o dia seguinte em UTC.
 */
export declare function filterEndMs(query: UsageQuery, nowMs: number): number;
/** Consumo da assinatura para o período e a chave do filtro (status em memória por até 1 min). */
export declare function getOpencodeGoUsage(query?: UsageQuery): Promise<OpencodeGoUsageDto>;
/** Botão Atualizar: relê o status e o dia de hoje (no máximo uma leitura forçada a cada 30 s por chave). */
export declare function refreshOpencodeGoUsage(query?: UsageQuery): Promise<OpencodeGoUsageDto>;
/** Rotina `opencode-go-usage-refresh`: relê o status de todas as chaves em uso e publica (uma vez) quando os percentuais mudam. */
export declare function runOpencodeGoUsageRefresh(): Promise<string>;
