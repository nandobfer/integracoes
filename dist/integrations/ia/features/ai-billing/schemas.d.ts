import { z } from "zod";
/**
 * Plano de cobrança de uma chave de API de IA (OPE-203) — módulo PURO, o mesmo schema na API e no formulário.
 *
 * - Pago por uso: o custo efetivo é o custo de tabela.
 * - Assinatura: mensalidade (USD ou BRL), dia de renovação e IOF/spread opcional; chaves da mesma conta (detectadas
 *   pela API de cota) contam a mensalidade uma vez.
 * - Créditos: valor de face (US$), quanto foi pago (0 = concedidos), início, validade e "esgotado em" opcional.
 */
export declare const AI_BILLING_MODES: readonly ["usage", "subscription", "credits"];
export type AiBillingMode = (typeof AI_BILLING_MODES)[number];
export declare const AI_BILLING_MODE_LABELS: Record<AiBillingMode, string>;
export declare const AI_BILLING_CURRENCIES: readonly ["USD", "BRL"];
export type AiBillingCurrency = (typeof AI_BILLING_CURRENCIES)[number];
export declare const usageBillingSchema: z.ZodObject<{
    mode: z.ZodLiteral<"usage">;
}, z.core.$strip>;
export declare const subscriptionBillingSchema: z.ZodObject<{
    mode: z.ZodLiteral<"subscription">;
    amount: z.ZodNumber;
    currency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    renewalDay: z.ZodNumber;
    iofPercent: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
export declare const creditsBillingSchema: z.ZodObject<{
    mode: z.ZodLiteral<"credits">;
    faceValueUsd: z.ZodNumber;
    paidAmount: z.ZodNumber;
    paidCurrency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    startsAt: z.ZodNullable<z.ZodString>;
    expiresAt: z.ZodNullable<z.ZodString>;
    exhaustedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const aiKeyBillingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"usage">;
}, z.core.$strip>, z.ZodObject<{
    mode: z.ZodLiteral<"subscription">;
    amount: z.ZodNumber;
    currency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    renewalDay: z.ZodNumber;
    iofPercent: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>, z.ZodObject<{
    mode: z.ZodLiteral<"credits">;
    faceValueUsd: z.ZodNumber;
    paidAmount: z.ZodNumber;
    paidCurrency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    startsAt: z.ZodNullable<z.ZodString>;
    expiresAt: z.ZodNullable<z.ZodString>;
    exhaustedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>], "mode">;
export type AiKeyBilling = z.infer<typeof aiKeyBillingSchema>;
export type SubscriptionBilling = z.infer<typeof subscriptionBillingSchema>;
export type CreditsBilling = z.infer<typeof creditsBillingSchema>;
/** Gravado na chave: o plano e quando foi definido (início padrão dos créditos). */
export type StoredAiKeyBilling = AiKeyBilling & {
    setAt?: string;
};
export declare const USAGE_BILLING: AiKeyBilling;
/** Plano salvo (ou ausente/inválido) → plano válido; sem plano vale "Pago por uso". */
export declare function billingOf(raw: unknown): StoredAiKeyBilling;
/** Resumo de uma linha do plano (item da chave). */
export declare function billingSummary(billing: AiKeyBilling): string;
/** Evento Pusher (`private-app`) quando dados de custo mudam fora das chaves: PTAX ou uso diário das assinaturas. */
export declare const AI_BILLING_UPDATED_EVENT = "ai-billing-updated";
export type AiBillingUpdatedPayload = {
    kind: "fx" | "subscription-days";
};
