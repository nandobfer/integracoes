import * as React from 'react';
import { A as AiApiKeyProviderId, a as AiApiKeyDto } from '../../../../../../../api-keys-Dgem17Ae.js';
import 'zod';
import '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';
import '../../../../../../../schemas-B6jUdScO.js';

interface ApiKeyItemProps {
    provider: AiApiKeyProviderId;
    providerName: string;
    apiKey: AiApiKeyDto;
    /** Há outras chaves no provedor (a principal não pode ser removida sem eleger outra). */
    hasOthers: boolean;
    onReplaceSecret: (apiKey: AiApiKeyDto) => void;
    /** Abre o plano de cobrança (OPE-203); ausente nos provedores sem plano (JEV). */
    onEditBilling?: (apiKey: AiApiKeyDto) => void;
}
declare const PRIMARY_KEY_RULE_MESSAGE = "Esta \u00E9 a chave principal: torne outra chave principal antes";
/**
 * Uma chave de API (OPE-179): o clique no card põe ou tira a chave do rodízio; a principal tem o selo
 * "Principal" e não sai de uso; as demais têm "Tornar principal". Substituir o segredo, renomear (inline)
 * e remover (com confirmação) seguem como antes.
 */
declare function ApiKeyItem({ provider, providerName, apiKey, hasOthers, onReplaceSecret, onEditBilling }: ApiKeyItemProps): React.JSX.Element;

export { ApiKeyItem, PRIMARY_KEY_RULE_MESSAGE };
