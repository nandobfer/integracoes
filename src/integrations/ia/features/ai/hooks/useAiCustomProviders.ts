"use client"

import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { acquireChannel, apiErrorMessage, appChannel, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../../../../react/runtime"
import type { ApiResponse } from "../../../../../core/api-types"
import { INTEGRATIONS_QUERY_KEY } from "../../../../../react/hooks/useIntegrations"
import { setKnownCustomAiProviders } from "../../../ai/providers"
import { AI_CUSTOM_PROVIDERS_UPDATED_EVENT, type AiCustomProviderDto, type AiCustomProviderUsage, type CreateAiCustomProviderInput, type UpdateAiCustomProviderInput } from "../../../custom/pure"
import { AI_QUERY_KEY } from "./useAi"

/** Provedores de IA customizados (OpenAI compatible): lista, criar, editar e excluir. */

export const AI_CUSTOM_PROVIDERS_KEY = [AI_QUERY_KEY, "custom-providers"] as const

function invalidateAll(queryClient: QueryClient): void {
    void queryClient.invalidateQueries({ queryKey: AI_CUSTOM_PROVIDERS_KEY })
    void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY] })
    void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] })
}

export function useAiCustomProviders() {
    return useQuery({
        queryKey: AI_CUSTOM_PROVIDERS_KEY,
        queryFn: async () => {
            const list = unwrapApi((await integrationsApi().get<ApiResponse<AiCustomProviderDto[]>>("/ai/custom-providers")).data)
            setKnownCustomAiProviders(list)
            return list
        },
        staleTime: 30_000,
    })
}

/** Onde o provedor customizado é usado (confirmação da exclusão, OPE-230 D4); só busca com `enabled`, sempre na hora. */
export function useAiCustomProviderUsages(slug: string, enabled: boolean) {
    return useQuery({
        queryKey: [...AI_CUSTOM_PROVIDERS_KEY, slug, "usages"],
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<AiCustomProviderUsage[]>>(`/ai/custom-providers/${slug}/usages`)).data),
        enabled: enabled && Boolean(slug),
        staleTime: 0,
    })
}

export function useCreateAiCustomProvider() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (input: CreateAiCustomProviderInput) => unwrapApi((await integrationsApi().post<ApiResponse<AiCustomProviderDto>>("/ai/custom-providers", input)).data),
        onSuccess: (created) => {
            toast.success(`Provedor “${created.name}” adicionado`)
            invalidateAll(queryClient)
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível adicionar o provedor")),
    })
}

export function useUpdateAiCustomProvider(slug: string) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (input: UpdateAiCustomProviderInput) => unwrapApi((await integrationsApi().patch<ApiResponse<AiCustomProviderDto>>(`/ai/custom-providers/${slug}`, input)).data),
        onSuccess: () => {
            toast.success("Provedor atualizado")
            invalidateAll(queryClient)
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível salvar o provedor")),
    })
}

export function useDeleteAiCustomProvider(slug: string) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().delete<ApiResponse<{ slug: string }>>(`/ai/custom-providers/${slug}`)).data),
        onSuccess: () => {
            toast.success("Provedor excluído")
            invalidateAll(queryClient)
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível excluir o provedor")),
    })
}

/** Outra aba ou o servidor mudou os provedores customizados: relê a lista e a central. */
export function useAiCustomProvidersRealtime(): void {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!isRealtimeAvailable()) return
        const name = appChannel()
        const channel = acquireChannel(name)
        const handler = () => invalidateAll(queryClient)
        channel.bind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler)
        return () => {
            channel.unbind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler)
            releaseChannel(name)
        }
    }, [queryClient])
}
