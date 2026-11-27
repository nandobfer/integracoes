import * as _tanstack_react_query from '@tanstack/react-query';
import { A as AiApiKeyProviderId, a as AiApiKeyDto, U as UpdateAiApiKeyInput } from '../../../../../../api-keys-Dgem17Ae.js';
import { a as AiKeyBilling } from '../../../../../../schemas-B6jUdScO.js';
import 'zod';
import '../../../../../../providers-CEVJvx5c.js';
import '../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../crons-C8xbExL1.js';
import '../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../fields-PhumHk9B.js';

/** Chaves de API nomeadas de um provedor de IA (OPE-155). O segredo nunca volta do servidor. */
declare const aiApiKeysKey: (provider: AiApiKeyProviderId) => readonly ["ai", "api-keys", AiApiKeyProviderId];
/** `provider` nulo = sem chaveiro (ex.: painel do OpenCode): a consulta fica desligada. */
declare function useAiApiKeys(provider: AiApiKeyProviderId | null): _tanstack_react_query.UseQueryResult<AiApiKeyDto[], Error>;
declare function useCreateAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    name: string;
    secret: string;
}, unknown>;
declare function useUpdateAiApiKey(provider: AiApiKeyProviderId, success?: string): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
    input: UpdateAiApiKeyInput;
}, unknown>;
/** Plano de cobrança da chave (OPE-203): o custo efetivo dos rotineiros é recalculado no servidor. */
declare function useUpdateAiKeyBilling(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
    billing: AiKeyBilling;
}, unknown>;
declare function useRemoveAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, string, unknown>;
/** Pôr ou tirar a chave do rodízio (OPE-179); sem principal, a chave posta em uso vira a principal. */
declare function useToggleAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
} & {
    selected: boolean;
}, {
    previous: AiApiKeyDto[] | undefined;
}>;
/** Tornar principal: a chave também entra em uso. */
declare function useMakePrimaryAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, string, {
    previous: AiApiKeyDto[] | undefined;
}>;
/** Chaveiro ao vivo: mudanças em outra aba (ou por outro caminho) relêem a lista e o que depende dela. */
declare function useAiApiKeysRealtime(provider: AiApiKeyProviderId): void;

export { aiApiKeysKey, useAiApiKeys, useAiApiKeysRealtime, useCreateAiApiKey, useMakePrimaryAiApiKey, useRemoveAiApiKey, useToggleAiApiKey, useUpdateAiApiKey, useUpdateAiKeyBilling };
