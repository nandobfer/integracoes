import { UsageQuery } from '../../ai/provider-usage.js';
import { CcCredits, CcSubscription } from '../schemas.js';
import { CommandCodeUsageDto } from '../types.js';
import 'zod';
import '../../../config.js';
import '../../subscription-usage/types.js';
import '../constants.js';

/** Leitura de uma conta por uma chave: só o que a tela usa (sem nome, e-mail nem cobrança). */
interface CcAccountRead {
    account: string | null;
    orgId: string | null;
    credits: CcCredits;
    subscription: CcSubscription | null;
    /** Totais desde o início do ciclo (`totalMonthlyCredits` = usado do pool; `totalCost` = valor de uso). */
    cycleUsed: number | null;
    cycleCost: number | null;
}
/** Somente testes: zera a memória das leituras. */
declare function resetCcUsageCacheForTests(): void;
/** Consumo da assinatura para o período e a chave do filtro (leitura em memória por até 1 min). */
declare function getCommandCodeUsage(query?: UsageQuery): Promise<CommandCodeUsageDto>;
/** Botão Atualizar: relê a conta e o dia de hoje (no máximo uma leitura forçada a cada 30 s por chave). */
declare function refreshCommandCodeUsage(query?: UsageQuery): Promise<CommandCodeUsageDto>;
/** Rotina `command-code-usage-refresh`: relê todas as chaves em uso e publica (uma vez) quando os percentuais mudam. */
declare function runCommandCodeUsageRefresh(): Promise<string>;

export { type CcAccountRead, getCommandCodeUsage, refreshCommandCodeUsage, resetCcUsageCacheForTests, runCommandCodeUsageRefresh };
