import { type AiModelModality, type AiProviderId, type AiProviderStatusDto } from "../../../ai/providers";
import type { IntegrationListItemDto } from "../../../../../core/dto";
import type { AiAgentDto, AiModelDto, AiSkillDto } from "../../../ai/providers";
import type { VercelGatewayCreditsDto } from "../../../ai/vercel-gateway-models";
/** Consultas dos provedores de IA (situação, modelos, agentes e skills do OpenCode). */
export declare const AI_QUERY_KEY = "ai";
/** Situação dos provedores de texto, derivada da lista de integrações (status ao vivo). Com
 * `includeAll`, inclui também o JEV (decisão estruturada) — usado pela feature "Tags de tarefas". */
export declare function toProviderStatuses(integrations: readonly IntegrationListItemDto[], includeAll?: boolean): AiProviderStatusDto[];
export declare function useAiProviderStatuses(includeAll?: boolean): {
    providers: AiProviderStatusDto[];
    data: IntegrationListItemDto[];
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: true;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: import("@tanstack/react-query").FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: IntegrationListItemDto[];
    error: null;
    isError: false;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: false;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: import("@tanstack/react-query").FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: undefined;
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: true;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: import("@tanstack/react-query").FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoading: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: import("@tanstack/react-query").FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isLoading: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: import("@tanstack/react-query").FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: IntegrationListItemDto[];
    isError: false;
    error: null;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: true;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: import("@tanstack/react-query").FetchStatus;
};
/**
 * Modelos do provedor. `kind: "embedding"` lista os de embedding (Gemini e OpenAI; usado pelo Engramind) e
 * `kind: "decision"` os de decisão (Gemini, OpenAI, Vercel AI Gateway e JEV; OPE-268).
 */
export declare const useAiModels: (provider: AiProviderId | null, enabled?: boolean, kind?: "chat" | "embedding" | "decision") => import("@tanstack/react-query").UseQueryResult<AiModelDto[], Error>;
/** Falha de uma das modalidades enquanto a outra respondeu (OPE-268): a lista mostra o que veio e oferece nova tentativa. */
export interface AiModelsPartialError {
    modality: AiModelModality;
    error: unknown;
}
/**
 * Modelos do provedor nas modalidades pedidas (OPE-268): texto e/ou decisão, numa lista só. Os de decisão vêm com
 * `modality: "decision"`. Sem `modalities`, é o mesmo que `useAiModels(provider)`. Se uma modalidade falhar e a outra
 * responder, a lista traz os modelos da que respondeu e `partialError` aponta a que falhou (`retryFailed` tenta de
 * novo só ela); `isError` só quando todas as pedidas falharam.
 */
export declare function useAiModelsByModality(provider: AiProviderId | null, modalities: readonly AiModelModality[] | undefined, enabled?: boolean): {
    data: AiModelDto[] | undefined;
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    error: Error | null;
    partialError: AiModelsPartialError | null;
    retryFailed: () => Promise<[import("@tanstack/react-query").QueryObserverResult<AiModelDto[], Error> | null, import("@tanstack/react-query").QueryObserverResult<AiModelDto[], Error> | null]>;
    refetch: () => Promise<[import("@tanstack/react-query").QueryObserverResult<AiModelDto[], Error> | null, import("@tanstack/react-query").QueryObserverResult<AiModelDto[], Error> | null]>;
};
/** Saldo do Vercel AI Gateway somado entre as chaves cadastradas (aba Consumo, OPE-230). */
export declare const useVercelGatewayCredits: (enabled?: boolean) => import("@tanstack/react-query").UseQueryResult<VercelGatewayCreditsDto, Error>;
/** Recarrega a lista ignorando o cache do servidor. */
/** Atualiza os modelos ignorando o cache do servidor; `withDecision` também os de decisão (OPE-268). */
export declare function useRefreshAiModels(provider: AiProviderId, withDecision?: boolean): () => Promise<string | number | [AiModelDto[], ...AiModelDto[][]]>;
export declare const useAiAgents: (enabled: boolean) => import("@tanstack/react-query").UseQueryResult<AiAgentDto[], Error>;
/** Skills instaladas no servidor OpenCode (sem o conteúdo). */
export declare const useAiSkills: (enabled: boolean) => import("@tanstack/react-query").UseQueryResult<AiSkillDto[], Error>;
/** Recarrega a lista de skills ignorando o cache do servidor. */
export declare function useRefreshAiSkills(): () => Promise<string | number | AiSkillDto[]>;
