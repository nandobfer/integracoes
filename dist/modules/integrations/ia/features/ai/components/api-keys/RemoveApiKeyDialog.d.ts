import * as React from 'react';
import { A as AiApiKeyProviderId, a as AiApiKeyDto } from '../../../../../../../api-keys-Dgem17Ae.js';
import 'zod';
import '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';
import '../../../../../../../schemas-B6jUdScO.js';

/** Texto da confirmação: a principal (só removível quando é a única) deixa o provedor "Não configurado"; outra em uso sai do rodízio. */
declare function removeApiKeyMessage(apiKey: AiApiKeyDto, providerName: string): string;
declare function RemoveApiKeyDialog({ provider, providerName, apiKey, open, onOpenChange }: {
    provider: AiApiKeyProviderId;
    providerName: string;
    apiKey: AiApiKeyDto;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}): React.JSX.Element;

export { RemoveApiKeyDialog, removeApiKeyMessage };
