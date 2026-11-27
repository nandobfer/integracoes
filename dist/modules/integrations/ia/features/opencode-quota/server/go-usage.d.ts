import { UsageQuery } from '../../ai/provider-usage.js';
import { OpencodeGoUsageDto } from '../go-types.js';
import 'zod';
import '../../../config.js';
import '../../subscription-usage/types.js';
import '../go-constants.js';
import '../../subscription-usage/constants.js';

/** Somente testes: zera a memória do status. */
declare function resetGoUsageCacheForTests(): void;
/**
 * Fim do período do filtro (padrão: agora). Ele escolhe o ciclo do gráfico (`goCycleFor`): o padrão "Último
 * mês" termina no fim do dia de hoje em São Paulo e cai sempre no ciclo atual — inclusive entre 21h e 24h,
 * quando já é o dia seguinte em UTC.
 */
declare function filterEndMs(query: UsageQuery, nowMs: number): number;
/** Consumo da assinatura para o período e a chave do filtro (status em memória por até 1 min). */
declare function getOpencodeGoUsage(query?: UsageQuery): Promise<OpencodeGoUsageDto>;
/** Botão Atualizar: relê o status e o dia de hoje (no máximo uma leitura forçada a cada 30 s por chave). */
declare function refreshOpencodeGoUsage(query?: UsageQuery): Promise<OpencodeGoUsageDto>;
/** Rotina `opencode-go-usage-refresh`: relê o status de todas as chaves em uso e publica (uma vez) quando os percentuais mudam. */
declare function runOpencodeGoUsageRefresh(): Promise<string>;

export { filterEndMs, getOpencodeGoUsage, refreshOpencodeGoUsage, resetGoUsageCacheForTests, runOpencodeGoUsageRefresh };
