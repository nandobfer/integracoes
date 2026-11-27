import { z } from 'zod';

/** Instante em ISO ou epoch (ms; abaixo de 1e12, segundos); 0, vazio ou inválido → `null`. */
declare function toIsoInstant(value: unknown): string | null;
declare const ccWhoamiSchema: z.ZodPreprocess<z.ZodObject<{
    user: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>;
    }, z.core.$strip>>>;
    org: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>;
    }, z.core.$strip>>>;
}, z.core.$strip>, unknown>;
type CcWhoami = z.infer<typeof ccWhoamiSchema>;
type CcWindow = {
    used: number;
    cap: number;
    resetAt: string | null;
};
declare const ccCreditsSchema: z.ZodPreprocess<z.ZodObject<{
    credits: z.ZodObject<{
        monthlyCredits: z.ZodNumber;
        purchasedCredits: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        freeCredits: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strip>;
    windowLimits: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        limited: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        fiveHour: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            used: z.ZodNumber;
            cap: z.ZodNumber;
            resetAt: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodTransform<string | null, unknown>>>;
        }, z.core.$strip>>>;
        weekly: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            used: z.ZodNumber;
            cap: z.ZodNumber;
            resetAt: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodTransform<string | null, unknown>>>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>>;
}, z.core.$strip>, unknown>;
type CcCredits = z.infer<typeof ccCreditsSchema>;
declare const ccSubscriptionSchema: z.ZodPreprocess<z.ZodObject<{
    planId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    currentPeriodStart: z.ZodPipe<z.ZodUnknown, z.ZodTransform<string | null, unknown>>;
    currentPeriodEnd: z.ZodPipe<z.ZodUnknown, z.ZodTransform<string | null, unknown>>;
}, z.core.$strip>, unknown>;
type CcSubscription = z.infer<typeof ccSubscriptionSchema>;
declare const ccSummarySchema: z.ZodPreprocess<z.ZodObject<{
    totalCost: z.ZodNumber;
    totalCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    totalMonthlyCredits: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strip>, unknown>;
type CcSummary = z.infer<typeof ccSummarySchema>;
/** Caminhos dos campos que falharam na validação (só nomes, nunca valores). */
declare function failedFields(error: z.ZodError): string[];

export { type CcCredits, type CcSubscription, type CcSummary, type CcWhoami, type CcWindow, ccCreditsSchema, ccSubscriptionSchema, ccSummarySchema, ccWhoamiSchema, failedFields, toIsoInstant };
