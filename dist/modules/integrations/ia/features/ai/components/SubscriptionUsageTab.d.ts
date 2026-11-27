import * as React from 'react';
import { ReactNode } from 'react';
import { A as AiApiKeyProviderId } from '../../../../../../api-keys-Dgem17Ae.js';
import { U as UsageProviderId, a as UsageQuery } from '../../../../../../provider-usage-BpU20hmy.js';
import 'zod';
import '../../../../../../providers-CEVJvx5c.js';
import '../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../crons-C8xbExL1.js';
import '../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../fields-PhumHk9B.js';
import '../../../../../../schemas-B6jUdScO.js';

/**
 * Aba Consumo de um provedor com assinatura lida por ciclo (OpenCode Go, OPE-167; Command Code, OPE-190): os filtros
 * (período e chave, na URL) uma vez só, acima do card da assinatura e do uso medido do Opex — os dois leem os
 * mesmos filtros.
 */
declare function SubscriptionUsageTab({ provider, renderSubscription, usageTitle, usageDescription, usageEmptyTitle, }: {
    provider: UsageProviderId & AiApiKeyProviderId;
    renderSubscription: (query: UsageQuery | null) => ReactNode;
    usageTitle: string;
    usageDescription: string;
    usageEmptyTitle: string;
}): React.JSX.Element;

export { SubscriptionUsageTab };
