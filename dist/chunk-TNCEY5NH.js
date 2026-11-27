import { z } from 'zod';

// src/integrations/ia/features/command-code-usage/schemas.ts
var unwrap = (value) => value && typeof value === "object" && !Array.isArray(value) && "data" in value && value.data && typeof value.data === "object" ? value.data : value;
function toIsoInstant(value) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return new Date(value < 1e12 ? value * 1e3 : value).toISOString();
  if (typeof value === "string" && value.trim()) {
    if (/^\d+$/.test(value.trim())) return toIsoInstant(Number(value.trim()));
    const ms = Date.parse(value);
    return Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null;
  }
  return null;
}
var instant = z.unknown().transform(toIsoInstant);
var amount = z.number().finite();
var ccWhoamiSchema = z.preprocess(
  unwrap,
  z.object({
    user: z.object({ id: z.union([z.string(), z.number()]).transform(String) }).nullish(),
    org: z.object({ id: z.union([z.string(), z.number()]).transform(String) }).nullish()
  })
);
var windowSchema = z.object({ used: amount, cap: amount, resetAt: instant.optional() });
var ccCreditsSchema = z.preprocess(
  unwrap,
  z.object({
    credits: z.object({
      monthlyCredits: amount,
      purchasedCredits: amount.nullish(),
      freeCredits: amount.nullish()
    }),
    windowLimits: z.object({
      limited: z.boolean().nullish(),
      fiveHour: windowSchema.nullish(),
      weekly: windowSchema.nullish()
    }).nullish()
  })
);
var ccSubscriptionSchema = z.preprocess(
  unwrap,
  z.object({
    planId: z.string().nullish(),
    status: z.string().nullish(),
    currentPeriodStart: instant,
    currentPeriodEnd: instant
  })
);
var ccSummarySchema = z.preprocess(
  unwrap,
  z.object({
    totalCost: amount,
    totalCount: amount.nullish(),
    totalMonthlyCredits: amount.nullish()
  })
);
function failedFields(error) {
  return [...new Set(error.issues.map((issue) => issue.path.join(".") || "(raiz)"))].slice(0, 5);
}

export { ccCreditsSchema, ccSubscriptionSchema, ccSummarySchema, ccWhoamiSchema, failedFields, toIsoInstant };
