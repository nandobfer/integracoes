import type { SubscriptionBilling } from "./schemas";
export interface SubscriptionCycle {
    /** Primeiro dia do ciclo (`AAAA-MM-DD`, incluso). */
    start: string;
    /** Primeiro dia do ciclo seguinte (exclusivo). */
    end: string;
    days: number;
}
/** Ciclo que contém o dia (`AAAA-MM-DD`, UTC). */
export declare function cycleFor(dateKey: string, renewalDay: number): SubscriptionCycle;
/** Mensalidade com IOF/spread, na moeda do plano. */
export declare function monthlyWithFees(billing: Pick<SubscriptionBilling, "amount" | "iofPercent">): number;
/** Cota de um dia do ciclo, na moeda do plano. */
export declare function dailyQuota(billing: Pick<SubscriptionBilling, "amount" | "iofPercent" | "renewalDay">, dateKey: string): number;
