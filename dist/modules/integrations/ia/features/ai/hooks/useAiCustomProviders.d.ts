import * as _tanstack_react_query from '@tanstack/react-query';
import { A as AiCustomProviderDto } from '../../../../../../pure-C_lUs02Y.js';

/** Provedores de IA customizados (OpenAI compatible): lista, criar, editar e excluir. */
declare const AI_CUSTOM_PROVIDERS_KEY: readonly ["ai", "custom-providers"];
declare function useAiCustomProviders(): _tanstack_react_query.UseQueryResult<AiCustomProviderDto[], Error>;
declare function useCreateAiCustomProvider(): _tanstack_react_query.UseMutationResult<AiCustomProviderDto, Error, {
    name: string;
    baseUrl: string;
    manualModels?: {
        id: string;
        label?: string | undefined;
        inputUsdPerM?: number | undefined;
        outputUsdPerM?: number | undefined;
    }[] | undefined;
}, unknown>;
declare function useUpdateAiCustomProvider(slug: string): _tanstack_react_query.UseMutationResult<AiCustomProviderDto, Error, {
    name?: string | undefined;
    baseUrl?: string | undefined;
    manualModels?: {
        id: string;
        label?: string | undefined;
        inputUsdPerM?: number | undefined;
        outputUsdPerM?: number | undefined;
    }[] | undefined;
}, unknown>;
declare function useDeleteAiCustomProvider(slug: string): _tanstack_react_query.UseMutationResult<{
    slug: string;
}, Error, void, unknown>;
/** Outra aba ou o servidor mudou os provedores customizados: relê a lista e a central. */
declare function useAiCustomProvidersRealtime(): void;

export { AI_CUSTOM_PROVIDERS_KEY, useAiCustomProviders, useAiCustomProvidersRealtime, useCreateAiCustomProvider, useDeleteAiCustomProvider, useUpdateAiCustomProvider };
