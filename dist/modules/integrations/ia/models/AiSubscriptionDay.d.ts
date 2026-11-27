import { Model } from 'mongoose';

/**
 * Uso total de uma assinatura de IA num dia UTC (OPE-203), lido das APIs de cota (OpenCode Go: custo do dia no
 * Console, em US$; Command Code: créditos do pool usados no dia). É a base do rateio da mensalidade: a API só guarda
 * um histórico curto, então a rotina `ai-subscription-days` grava cada dia. `account` identifica a assinatura
 * (chaves da mesma conta compartilham o documento, `keyIds`).
 */
interface IAiSubscriptionDay {
    provider: string;
    account: string;
    keyIds: string[];
    date: string;
    total: number;
    unit: "usd" | "credits";
    partial: boolean;
    fetchedAt: Date;
}
declare const AiSubscriptionDay: Model<IAiSubscriptionDay>;

export { AiSubscriptionDay, type IAiSubscriptionDay };
