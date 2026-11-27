import { type AiApiKeyDto, type AiApiKeyProviderId, type UpdateAiApiKeyInput } from "../api-keys";
import type { AiKeyBilling } from "../../ai-billing/schemas";
/** Chaves de API nomeadas de um provedor de IA (OPE-155). O segredo nunca volta do servidor. */
export declare const aiApiKeysKey: (provider: AiApiKeyProviderId) => readonly ["ai", "api-keys", AiApiKeyProviderId];
/** `provider` nulo = sem chaveiro (ex.: painel do OpenCode): a consulta fica desligada. */
export declare function useAiApiKeys(provider: AiApiKeyProviderId | null): import("@tanstack/react-query").UseQueryResult<AiApiKeyDto[], Error>;
export declare function useCreateAiApiKey(provider: AiApiKeyProviderId): import("@tanstack/react-query").UseMutationResult<AiApiKeyDto[], Error, {
    name: string;
    secret: string;
}, unknown>;
export declare function useUpdateAiApiKey(provider: AiApiKeyProviderId, success?: string): import("@tanstack/react-query").UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
    input: UpdateAiApiKeyInput;
}, unknown>;
/** Plano de cobrança da chave (OPE-203): o custo efetivo dos rotineiros é recalculado no servidor. */
export declare function useUpdateAiKeyBilling(provider: AiApiKeyProviderId): import("@tanstack/react-query").UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
    billing: AiKeyBilling;
}, unknown>;
export declare function useRemoveAiApiKey(provider: AiApiKeyProviderId): import("@tanstack/react-query").UseMutationResult<AiApiKeyDto[], Error, string, unknown>;
/** Pôr ou tirar a chave do rodízio (OPE-179); sem principal, a chave posta em uso vira a principal. */
export declare function useToggleAiApiKey(provider: AiApiKeyProviderId): import("@tanstack/react-query").UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
} & {
    selected: boolean;
}, {
    previous: AiApiKeyDto[] | undefined;
}>;
/** Tornar principal: a chave também entra em uso. */
export declare function useMakePrimaryAiApiKey(provider: AiApiKeyProviderId): import("@tanstack/react-query").UseMutationResult<AiApiKeyDto[], Error, string, {
    previous: AiApiKeyDto[] | undefined;
}>;
/** Chaveiro ao vivo: mudanças em outra aba (ou por outro caminho) relêem a lista e o que depende dela. */
export declare function useAiApiKeysRealtime(provider: AiApiKeyProviderId): void;
