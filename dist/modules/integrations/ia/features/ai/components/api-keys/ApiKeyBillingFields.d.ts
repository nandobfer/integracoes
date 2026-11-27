import { type Control, type FieldErrors } from "react-hook-form";
import { type AiBillingCurrency, type AiKeyBilling } from "../../../ai-billing/schemas";
/** Campos de cada modalidade do plano de cobrança (OPE-203). Os erros vêm do mesmo schema Zod da API. */
type Errors = FieldErrors<Record<string, unknown>>;
export declare function SubscriptionFields({ control, errors, currency }: {
    control: Control<AiKeyBilling>;
    errors: Errors;
    currency: AiBillingCurrency;
}): import("react").JSX.Element;
export declare function CreditsFields({ control, errors, paidCurrency }: {
    control: Control<AiKeyBilling>;
    errors: Errors;
    paidCurrency: AiBillingCurrency;
}): import("react").JSX.Element;
export {};
