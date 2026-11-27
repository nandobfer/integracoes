import { type ReactNode } from "react";
import type { AiApiKeyProviderId } from "../api-keys";
import { type UsageProviderId, type UsageQuery } from "../provider-usage";
/**
 * Aba Consumo de um provedor com assinatura lida por ciclo (OpenCode Go, OPE-167; Command Code, OPE-190): os filtros
 * (período e chave, na URL) uma vez só, acima do card da assinatura e do uso medido do Opex — os dois leem os
 * mesmos filtros.
 */
export declare function SubscriptionUsageTab({ provider, renderSubscription, usageTitle, usageDescription, usageEmptyTitle, }: {
    provider: UsageProviderId & AiApiKeyProviderId;
    renderSubscription: (query: UsageQuery | null) => ReactNode;
    usageTitle: string;
    usageDescription: string;
    usageEmptyTitle: string;
}): import("react").JSX.Element;
