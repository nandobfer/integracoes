import { type AiProviderKey } from "../../../ai/api-keys";
export interface SubscriptionDayRow {
    date: string;
    total: number;
    partial: boolean;
}
export interface SubscriptionAccountRead {
    account: string;
    keyIds: string[];
    unit: "usd" | "credits";
    days: SubscriptionDayRow[];
}
/** Id estável da assinatura a partir da assinatura de agrupamento (sem valores de uso). */
export declare function accountIdOf(provider: string, signature: string): string;
/** OpenCode Go: agrupa pelo status do Console e lê o custo por dia (micro-cents → US$). */
export declare function readGoSubscriptionDays(keys: readonly AiProviderKey[], nowMs?: number): Promise<SubscriptionAccountRead[]>;
/** Command Code: agrupa pela conta e lê os créditos usados por dia do ciclo atual. */
export declare function readCommandCodeSubscriptionDays(keys: readonly AiProviderKey[], nowMs?: number): Promise<SubscriptionAccountRead[]>;
/** Grava (idempotente) as leituras; devolve quantos dias mudaram. */
export declare function saveSubscriptionDays(provider: string, reads: readonly SubscriptionAccountRead[]): Promise<number>;
/** Rotina `ai-subscription-days`: lê e grava o uso diário das assinaturas com API de cota. */
export declare function runSubscriptionDaysRoutine(): Promise<string>;
