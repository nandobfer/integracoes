import { type SubscriptionExtraUsage } from "../../ai/extra-usage";
import type { UsageQuery } from "../../ai/provider-usage";
import type { CcCredits, CcSubscription } from "../schemas";
import type { CommandCodeUsageDto } from "../types";
/** Leitura de uma conta por uma chave: só o que a tela usa (sem nome, e-mail nem cobrança). */
export interface CcAccountRead {
    account: string | null;
    orgId: string | null;
    credits: CcCredits;
    subscription: CcSubscription | null;
    /** Totais desde o início do ciclo (`totalMonthlyCredits` = usado do pool; `totalCost` = valor de uso). */
    cycleUsed: number | null;
    cycleCost: number | null;
}
/** Somente testes: zera a memória das leituras. */
export declare function resetCcUsageCacheForTests(): void;
/**
 * Créditos comprados das contas das chaves em uso: com saldo, o Command Code gasta deles quando uma janela ou a cota do mês
 * acaba. A recarga automática não aparece na API da CLI; quando ela compra créditos, a leitura seguinte já devolve `on`.
 */
export declare function getCommandCodeExtraUsage(): Promise<SubscriptionExtraUsage>;
/** Consumo da assinatura para o período e a chave do filtro (leitura em memória por até 1 min). */
export declare function getCommandCodeUsage(query?: UsageQuery): Promise<CommandCodeUsageDto>;
/** Botão Atualizar: relê a conta e o dia de hoje (no máximo uma leitura forçada a cada 30 s por chave). */
export declare function refreshCommandCodeUsage(query?: UsageQuery): Promise<CommandCodeUsageDto>;
/** Rotina `command-code-usage-refresh`: relê todas as chaves em uso e publica (uma vez) quando os percentuais mudam. */
export declare function runCommandCodeUsageRefresh(): Promise<string>;
