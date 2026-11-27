import * as React from 'react';
import { Control, FieldErrors } from 'react-hook-form';
import { a as AiKeyBilling, b as AiBillingCurrency } from '../../../../../../../schemas-B6jUdScO.js';
import 'zod';

/** Campos de cada modalidade do plano de cobrança (OPE-203). Os erros vêm do mesmo schema Zod da API. */
type Errors = FieldErrors<Record<string, unknown>>;
declare function SubscriptionFields({ control, errors, currency }: {
    control: Control<AiKeyBilling>;
    errors: Errors;
    currency: AiBillingCurrency;
}): React.JSX.Element;
declare function CreditsFields({ control, errors, paidCurrency }: {
    control: Control<AiKeyBilling>;
    errors: Errors;
    paidCurrency: AiBillingCurrency;
}): React.JSX.Element;

export { CreditsFields, SubscriptionFields };
