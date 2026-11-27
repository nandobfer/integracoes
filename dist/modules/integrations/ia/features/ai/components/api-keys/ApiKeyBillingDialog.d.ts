import { type AiBillingMode, type AiKeyBilling } from "../../../ai-billing/schemas";
import type { AiApiKeyDto, AiApiKeyProviderId } from "../../api-keys";
/** Valores iniciais de cada modalidade (mantém o plano salvo quando a modalidade é a mesma). */
export declare function billingDefaults(mode: AiBillingMode, current: AiKeyBilling | null): AiKeyBilling;
/**
 * Plano de cobrança da chave (OPE-203): Pago por uso, Assinatura ou Créditos. Sem `<form>` (o diálogo é filho do
 * formulário da página); o envio é por botão. Trocar o plano recalcula o custo efetivo; o custo de tabela não muda.
 */
export declare function ApiKeyBillingDialog({ provider, target, open, onOpenChange }: {
    provider: AiApiKeyProviderId;
    target: AiApiKeyDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}): import("react").JSX.Element;
