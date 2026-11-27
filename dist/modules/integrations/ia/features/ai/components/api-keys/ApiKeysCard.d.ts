import * as React from 'react';
import { A as AiApiKeyProviderId } from '../../../../../../../api-keys-Dgem17Ae.js';
import 'zod';
import '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';
import '../../../../../../../schemas-B6jUdScO.js';

/**
 * Chaves de API nomeadas do provedor (aba Configuração, OPE-155/OPE-179): várias chaves, **várias em uso**
 * (rodízio por geração, com troca para a próxima quando uma falha) e **uma principal** (Engramind e
 * teste do provedor). Sem chave em uso o provedor fica "Não configurado". O segredo nunca é exibido.
 */
declare function ApiKeysCard({ provider, providerName }: {
    provider: AiApiKeyProviderId;
    providerName: string;
}): React.JSX.Element;

export { ApiKeysCard };
