"use client";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { acquireChannel, apiErrorMessage, appChannel, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../../../../react/runtime.js";
import { INTEGRATIONS_QUERY_KEY } from "../../../../../react/hooks/useIntegrations.js";
import { setKnownCustomAiProviders } from "../../../ai/providers.js";
import { AI_CUSTOM_PROVIDERS_UPDATED_EVENT } from "../../../custom/pure.js";
import { AI_QUERY_KEY } from "./useAi.js";
/** Provedores de IA customizados (OpenAI compatible): lista, criar, editar e excluir. */
export const AI_CUSTOM_PROVIDERS_KEY = [AI_QUERY_KEY, "custom-providers"];
function invalidateAll(queryClient) {
    void queryClient.invalidateQueries({ queryKey: AI_CUSTOM_PROVIDERS_KEY });
    void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY] });
    void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
}
export function useAiCustomProviders() {
    return useQuery({
        queryKey: AI_CUSTOM_PROVIDERS_KEY,
        queryFn: async () => {
            const list = unwrapApi((await integrationsApi().get("/ai/custom-providers")).data);
            setKnownCustomAiProviders(list);
            return list;
        },
        staleTime: 30_000,
    });
}
/** Onde o provedor customizado é usado (confirmação da exclusão, OPE-230 D4); só busca com `enabled`, sempre na hora. */
export function useAiCustomProviderUsages(slug, enabled) {
    return useQuery({
        queryKey: [...AI_CUSTOM_PROVIDERS_KEY, slug, "usages"],
        queryFn: async () => unwrapApi((await integrationsApi().get(`/ai/custom-providers/${slug}/usages`)).data),
        enabled: enabled && Boolean(slug),
        staleTime: 0,
    });
}
export function useCreateAiCustomProvider() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().post("/ai/custom-providers", input)).data),
        onSuccess: (created) => {
            toast.success(`Provedor “${created.name}” adicionado`);
            invalidateAll(queryClient);
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível adicionar o provedor")),
    });
}
export function useUpdateAiCustomProvider(slug) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().patch(`/ai/custom-providers/${slug}`, input)).data),
        onSuccess: () => {
            toast.success("Provedor atualizado");
            invalidateAll(queryClient);
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível salvar o provedor")),
    });
}
export function useDeleteAiCustomProvider(slug) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().delete(`/ai/custom-providers/${slug}`)).data),
        onSuccess: () => {
            toast.success("Provedor excluído");
            invalidateAll(queryClient);
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível excluir o provedor")),
    });
}
/** Outra aba ou o servidor mudou os provedores customizados: relê a lista e a central. */
export function useAiCustomProvidersRealtime() {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!isRealtimeAvailable())
            return;
        const name = appChannel();
        const channel = acquireChannel(name);
        const handler = () => invalidateAll(queryClient);
        channel.bind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler);
        return () => {
            channel.unbind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler);
            releaseChannel(name);
        };
    }, [queryClient]);
}
