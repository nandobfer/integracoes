import { z } from 'zod';

// src/integrations/ia/features/ai-billing/schemas.ts
var AI_BILLING_MODES = ["usage", "subscription", "credits"];
var AI_BILLING_MODE_LABELS = {
  usage: "Pago por uso",
  subscription: "Assinatura",
  credits: "Cr\xE9ditos"
};
var AI_BILLING_CURRENCIES = ["USD", "BRL"];
var money = (label) => z.number({ error: `Informe ${label}` }).finite(`Informe ${label}`).min(0, `${label[0].toUpperCase()}${label.slice(1)} n\xE3o pode ser negativo`).max(1e6, "Valor alto demais");
var dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data v\xE1lida");
var optionalDate = dateKey.nullable();
var usageBillingSchema = z.object({ mode: z.literal("usage") });
var subscriptionBillingSchema = z.object({
  mode: z.literal("subscription"),
  amount: money("o valor da mensalidade").refine((value) => value > 0, "A mensalidade precisa ser maior que zero"),
  currency: z.enum(AI_BILLING_CURRENCIES, { error: "Escolha a moeda" }),
  renewalDay: z.number({ error: "Informe o dia de renova\xE7\xE3o" }).int("Use um dia inteiro").min(1, "Use um dia de 1 a 31").max(31, "Use um dia de 1 a 31"),
  iofPercent: z.number().finite().min(0, "O IOF/spread n\xE3o pode ser negativo").max(100, "Use no m\xE1ximo 100%").nullable()
});
var creditsBillingSchema = z.object({
  mode: z.literal("credits"),
  faceValueUsd: money("o valor de face").refine((value) => value > 0, "O valor de face precisa ser maior que zero"),
  paidAmount: money("o valor pago"),
  paidCurrency: z.enum(AI_BILLING_CURRENCIES, { error: "Escolha a moeda" }),
  startsAt: optionalDate,
  expiresAt: optionalDate,
  exhaustedAt: optionalDate
}).refine((value) => !value.startsAt || !value.expiresAt || value.expiresAt >= value.startsAt, { message: "A validade precisa ser depois do in\xEDcio", path: ["expiresAt"] });
var aiKeyBillingSchema = z.discriminatedUnion("mode", [usageBillingSchema, subscriptionBillingSchema, creditsBillingSchema]);
var USAGE_BILLING = { mode: "usage" };
function billingOf(raw) {
  const parsed = aiKeyBillingSchema.safeParse(raw);
  if (!parsed.success) return USAGE_BILLING;
  const setAt = raw.setAt;
  return typeof setAt === "string" ? { ...parsed.data, setAt } : parsed.data;
}
var formatAmount = (amount, currency) => new Intl.NumberFormat("pt-BR", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
var formatDay = (key) => `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}`;
function billingSummary(billing) {
  switch (billing.mode) {
    case "usage":
      return "Pago por uso";
    case "subscription":
      return `Assinatura de ${formatAmount(billing.amount, billing.currency)}/m\xEAs \xB7 renova dia ${billing.renewalDay}${billing.iofPercent ? ` \xB7 IOF/spread ${billing.iofPercent.toLocaleString("pt-BR")}%` : ""}`;
    case "credits":
      return `Cr\xE9ditos de ${formatAmount(billing.faceValueUsd, "USD")} \xB7 ${billing.paidAmount === 0 ? "concedidos" : `pagos ${formatAmount(billing.paidAmount, billing.paidCurrency)}`}${billing.expiresAt ? ` \xB7 v\xE1lidos at\xE9 ${formatDay(billing.expiresAt)}` : ""}`;
  }
}
var AI_BILLING_UPDATED_EVENT = "ai-billing-updated";

export { AI_BILLING_CURRENCIES, AI_BILLING_MODES, AI_BILLING_MODE_LABELS, AI_BILLING_UPDATED_EVENT, USAGE_BILLING, aiKeyBillingSchema, billingOf, billingSummary, creditsBillingSchema, subscriptionBillingSchema, usageBillingSchema };
