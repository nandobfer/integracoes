import { type AiCustomProviderDto, type AiCustomProviderUsage } from "../../../custom/pure";
/** Provedores de IA customizados (OpenAI compatible): lista, criar, editar e excluir. */
export declare const AI_CUSTOM_PROVIDERS_KEY: readonly ["ai", "custom-providers"];
export declare function useAiCustomProviders(): import("@tanstack/react-query").UseQueryResult<AiCustomProviderDto[], Error>;
/** Onde o provedor customizado é usado (confirmação da exclusão, OPE-230 D4); só busca com `enabled`, sempre na hora. */
export declare function useAiCustomProviderUsages(slug: string, enabled: boolean): import("@tanstack/react-query").UseQueryResult<AiCustomProviderUsage[], Error>;
export declare function useCreateAiCustomProvider(): import("@tanstack/react-query").UseMutationResult<AiCustomProviderDto, Error, {
    name: string;
    baseUrl: string;
    manualModels?: {
        id: string;
        label?: string | undefined;
        inputUsdPerM?: number | undefined;
        outputUsdPerM?: number | undefined;
    }[] | undefined;
    extraBody?: unknown;
    endUserId?: {
        enabled: boolean;
        field?: string | undefined;
    } | undefined;
}, unknown>;
export declare function useUpdateAiCustomProvider(slug: string): import("@tanstack/react-query").UseMutationResult<AiCustomProviderDto, Error, {
    name?: string | undefined;
    baseUrl?: string | undefined;
    manualModels?: {
        id: string;
        label?: string | undefined;
        inputUsdPerM?: number | undefined;
        outputUsdPerM?: number | undefined;
    }[] | undefined;
    extraBody?: unknown;
    endUserId?: {
        enabled: boolean;
        field?: string | undefined;
    } | undefined;
}, unknown>;
export declare function useDeleteAiCustomProvider(slug: string): import("@tanstack/react-query").UseMutationResult<{
    slug: string;
}, Error, void, unknown>;
/** Outra aba ou o servidor mudou os provedores customizados: relê a lista e a central. */
export declare function useAiCustomProvidersRealtime(): void;
