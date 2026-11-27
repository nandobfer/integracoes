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
declare const AI_BILLING_CURRENCIES: readonly ["USD", "BRL"];
type AiBillingCurrency = (typeof AI_BILLING_CURRENCIES)[number];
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

export type { AiBillingMode as A, AiKeyBilling as a, AiBillingCurrency as b };
