import * as React from 'react';
import { A as AiApiKeyProviderId, a as AiApiKeyDto } from '../../../../../../../api-keys-Dgem17Ae.js';
import 'zod';
import '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';
import '../../../../../../../schemas-B6jUdScO.js';

interface ApiKeyFormDialogProps {
    provider: AiApiKeyProviderId;
    providerName: string;
    /** `null` = nova chave; uma chave = substituir o segredo dela. */
    target: AiApiKeyDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
/**
 * Nova chave (nome + segredo) ou "Substituir segredo" (só o segredo, mantendo nome, id e o consumo
 * agrupado). Sem `<form>`: o diálogo é filho do formulário da página no React (eventos atravessam o
 * portal), então o envio é por botão `type="button"`.
 */
declare function ApiKeyFormDialog({ provider, providerName, target, open, onOpenChange }: ApiKeyFormDialogProps): React.JSX.Element;

export { ApiKeyFormDialog };
