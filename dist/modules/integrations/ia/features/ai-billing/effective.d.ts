import { StoredAiKeyBilling, AiBillingMode } from './schemas.js';
import 'zod';

/**
 * Custo efetivo das chamadas de IA (módulo PURO, OPE-203), derivado na leitura a partir do custo de tabela gravado
 * e do plano da chave que respondeu — alterar o plano recalcula o efetivo sem tocar no custo de tabela.
 *
 * - Pago por uso: efetivo = tabela.
 * - Créditos válidos: tabela × (pago ÷ face) + uso extra; vencidos, esgotados ou antes do início: tabela (com aviso).
 * - Assinatura: cota do dia (mensalidade com IOF/spread ÷ dias do ciclo) × min(1, uso do passo ÷ uso total do dia) +
 *   uso extra. O uso é medido na unidade da API de cota (Go: `allowance`; Command Code: créditos ≈ custo de tabela);
 *   sem API de cota, o total do dia é a soma dos passos dos rotineiros na chave (o Opex carrega a cota inteira). Dia
 *   sem o total da API: efetivo desconhecido ("Parcial", com o motivo).
 * - Valores em R$ pela PTAX do dia do passo (Brasília); sem cotação, o R$ fica desconhecido (nunca zero).
 */
interface CostStepInput {
    id: string;
    at: Date;
    provider: string;
    model: string;
    apiKeyId: string | null;
    listUsd: number | null;
    estimated: boolean;
    /** Go: dólares descontados da cota da assinatura (`usage.opencode.allowance`). */
    allowanceUsd: number | null;
    /** Go: uso extra cobrado à parte (`usage.cost`). */
    extraUsd: number | null;
}
interface KeyBillingInfo {
    keyId: string;
    name: string;
    provider: string;
    billing: StoredAiKeyBilling;
}
/** Uso total do dia na assinatura da chave. */
type SubscriptionDayTotal = {
    kind: "api";
    total: number | null;
} | {
    kind: "routine";
    total: number;
};
interface BillingLookup {
    key(keyId: string): KeyBillingInfo | null;
    /** PTAX (venda) do dia `AAAA-MM-DD` (Brasília). */
    fx(dateKey: string): number | null;
    subscriptionDay(provider: string, keyId: string, utcDate: string): SubscriptionDayTotal;
    /** Créditos esgotados pela soma do Opex (instante a partir do qual não cobrem mais). */
    creditsExhaustedAt(keyId: string): Date | null;
}
interface StepCost {
    listUsd: number | null;
    listBrl: number | null;
    effectiveUsd: number | null;
    effectiveBrl: number | null;
    mode: AiBillingMode;
    /** "Chave X · Assinatura" (divisão por plano). */
    planLabel: string;
    missingPrice: string | null;
    estimated: boolean;
    notices: string[];
}
/** Provedores cuja assinatura tem API de cota (o total do dia vem dela). */
declare const SUBSCRIPTION_API_PROVIDERS: readonly string[];
declare function stepEffectiveCost(step: CostStepInput, lookup: BillingLookup): StepCost;
interface CostTotals {
    listUsd: number | null;
    listBrl: number | null;
    effectiveUsd: number | null;
    effectiveBrl: number | null;
    savingsUsd: number | null;
    savingsBrl: number | null;
    /** Algum passo sem custo de tabela ou sem custo efetivo conhecido. */
    partial: boolean;
    /** Algum valor em R$ desconhecido (sem cotação). */
    brlPartial: boolean;
    /** Modelos sem preço (`provedor/modelo`). */
    missingPrices: string[];
    estimated: boolean;
    notices: string[];
    steps: number;
}
declare function emptyTotals(): CostTotals;
/** Soma de passos: só os valores conhecidos entram; o total vira "Parcial" quando falta algum. */
declare function sumStepCosts(costs: readonly StepCost[]): CostTotals;
/** Junta totais já somados (ex.: execuções de um dia). */
declare function mergeTotals(list: readonly CostTotals[]): CostTotals;
/** `SUBSCRIPTION_API_PROVIDERS` inclui o provedor? */
declare function hasSubscriptionApi(provider: string): boolean;

export { type BillingLookup, type CostStepInput, type CostTotals, type KeyBillingInfo, SUBSCRIPTION_API_PROVIDERS, type StepCost, type SubscriptionDayTotal, emptyTotals, hasSubscriptionApi, mergeTotals, stepEffectiveCost, sumStepCosts };
