import * as React from 'react';
import { A as AiBillingMode, a as AiKeyBilling } from '../../../../../../../schemas-B6jUdScO.js';
import { A as AiApiKeyProviderId, a as AiApiKeyDto } from '../../../../../../../api-keys-Dgem17Ae.js';
import 'zod';
import '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

/** Valores iniciais de cada modalidade (mantém o plano salvo quando a modalidade é a mesma). */
declare function billingDefaults(mode: AiBillingMode, current: AiKeyBilling | null): AiKeyBilling;
/**
 * Plano de cobrança da chave (OPE-203): Pago por uso, Assinatura ou Créditos. Sem `<form>` (o diálogo é filho do
 * formulário da página); o envio é por botão. Trocar o plano recalcula o custo efetivo; o custo de tabela não muda.
 */
declare function ApiKeyBillingDialog({ provider, target, open, onOpenChange }: {
    provider: AiApiKeyProviderId;
    target: AiApiKeyDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}): React.JSX.Element;

export { ApiKeyBillingDialog, billingDefaults };
