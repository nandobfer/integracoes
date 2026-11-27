import { z } from 'zod';

/**
 * Plano de cobrança de uma chave de API de IA (OPE-203) — módulo PURO, o mesmo schema na API e no formulário.
 *
 * - Pago por uso: o custo efetivo é o custo de tabela.
 * - Assinatura: mensalidade (USD ou BRL), dia de renovação e IOF/spread opcional; chaves da mesma conta (detectadas
 *   pela API de cota) contam a mensalidade uma vez.
 * - Créditos: valor de face (US$), quanto foi pago (0 = concedidos), início, validade e "esgotado em" opcional.
 */
declare const AI_BILLING_MODES: readonly ["usage", "subscription", "credits"];
type AiBillingMode = (typeof AI_BILLING_MODES)[number];
declare const AI_BILLING_MODE_LABELS: Record<AiBillingMode, string>;
declare const AI_BILLING_CURRENCIES: readonly ["USD", "BRL"];
type AiBillingCurrency = (typeof AI_BILLING_CURRENCIES)[number];
declare const usageBillingSchema: z.ZodObject<{
    mode: z.ZodLiteral<"usage">;
}, z.core.$strip>;
declare const subscriptionBillingSchema: z.ZodObject<{
    mode: z.ZodLiteral<"subscription">;
    amount: z.ZodNumber;
    currency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    renewalDay: z.ZodNumber;
    iofPercent: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
declare const creditsBillingSchema: z.ZodObject<{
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
declare const aiKeyBillingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
type AiKeyBilling = z.infer<typeof aiKeyBillingSchema>;
type SubscriptionBilling = z.infer<typeof subscriptionBillingSchema>;
type CreditsBilling = z.infer<typeof creditsBillingSchema>;
/** Gravado na chave: o plano e quando foi definido (início padrão dos créditos). */
type StoredAiKeyBilling = AiKeyBilling & {
    setAt?: string;
};
declare const USAGE_BILLING: AiKeyBilling;
/** Plano salvo (ou ausente/inválido) → plano válido; sem plano vale "Pago por uso". */
declare function billingOf(raw: unknown): StoredAiKeyBilling;
/** Resumo de uma linha do plano (item da chave). */
declare function billingSummary(billing: AiKeyBilling): string;
/** Evento Pusher (`private-app`) quando dados de custo mudam fora das chaves: PTAX ou uso diário das assinaturas. */
declare const AI_BILLING_UPDATED_EVENT = "ai-billing-updated";
type AiBillingUpdatedPayload = {
    kind: "fx" | "subscription-days";
};

export { AI_BILLING_CURRENCIES, AI_BILLING_MODES, AI_BILLING_MODE_LABELS, AI_BILLING_UPDATED_EVENT, type AiBillingCurrency, type AiBillingMode, type AiBillingUpdatedPayload, type AiKeyBilling, type CreditsBilling, type StoredAiKeyBilling, type SubscriptionBilling, USAGE_BILLING, aiKeyBillingSchema, billingOf, billingSummary, creditsBillingSchema, subscriptionBillingSchema, usageBillingSchema };
