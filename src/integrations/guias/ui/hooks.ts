"use client"

import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { ApiResponse } from "../../../core/api-types"
import { integrationDebugChannel } from "../../../core/definition"
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../../react/runtime"
import { GUIAS_INTEGRATION_ID, GUIDES_UPDATED_EVENT, type GuideContent, type GuideDetailDto, type GuideRouteOptionDto, type GuideSituation, type GuideSummaryDto, type GuideTargetOptionDto, type GuideVersionDto } from "../index"

/**
 * Hooks da administração dos Guias. Não use `/integrations/guides` sozinho: é a rota do detalhe genérico da integração;
 * as rotas próprias ficam em subcaminho.
 */
const BASE = "/integrations/guides"

/** Chaves do TanStack Query (as mesmas da exibição na tela do app: `["guides", ...]`). */
export const guidesAdminKeys = {
    all: ["guides"] as const,
    admin: () => ["guides", "admin"] as const,
    list: (situacao: string) => ["guides", "admin", "list", situacao] as const,
    detail: (id: string) => ["guides", "admin", "detail", id] as const,
    version: (id: string, versao: number) => ["guides", "admin", "version", id, versao] as const,
    routes: () => ["guides", "admin", "routes"] as const,
    targets: (rota: string) => ["guides", "admin", "targets", rota] as const,
}

export function useGuidesList(situacao: GuideSituation, enabled = true) {
    return useQuery({
        queryKey: guidesAdminKeys.list(situacao),
        enabled,
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<{ guias: GuideSummaryDto[]; aviso: string | null }>>(`${BASE}/guias`, { params: { situacao } })).data),
    })
}

export function useGuideDetail(id: string | null) {
    return useQuery({ queryKey: guidesAdminKeys.detail(id ?? ""), enabled: Boolean(id), queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<GuideDetailDto>>(`${BASE}/guias/${id}`)).data) })
}

export function useGuideVersion(id: string | null, versao: number | null) {
    return useQuery({
        queryKey: guidesAdminKeys.version(id ?? "", versao ?? 0),
        enabled: Boolean(id && versao),
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<GuideVersionDto>>(`${BASE}/guias/${id}/versoes/${versao}`)).data),
    })
}

export function useGuideRoutes(enabled = true) {
    return useQuery({ queryKey: guidesAdminKeys.routes(), enabled, staleTime: 60_000, queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<GuideRouteOptionDto[]>>(`${BASE}/rotas`)).data) })
}

export function useGuideTargets(rota: string | null) {
    return useQuery({
        queryKey: guidesAdminKeys.targets(rota ?? ""),
        enabled: Boolean(rota),
        staleTime: 5 * 60_000,
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<GuideTargetOptionDto[]>>(`${BASE}/elementos`, { params: { rota } })).data),
    })
}

/** Mutação do card: toast de sucesso, toast do erro da API e o card recarrega (409 traz os dados novos). */
function useGuideMutation<I, O>(fn: (input: I) => Promise<O>, messages: { success: (output: O) => string; error: string }) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: fn,
        onSuccess: (output) => {
            toast.success(messages.success(output))
            void queryClient.invalidateQueries({ queryKey: guidesAdminKeys.admin() })
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, messages.error))
            void queryClient.invalidateQueries({ queryKey: guidesAdminKeys.admin() })
        },
    })
}

export function useCreateGuide() {
    return useGuideMutation(async (input: { rota: string; titulo: string }) => unwrapApi((await integrationsApi().post<ApiResponse<{ id: string; rev: number }>>(`${BASE}/guias`, input)).data), {
        success: () => "Guia criado",
        error: "Não foi possível criar o guia",
    })
}

export function useSaveGuideDraft(id: string) {
    return useGuideMutation(async (input: { rev: number; conteudo: GuideContent }) => unwrapApi((await integrationsApi().put<ApiResponse<{ rev: number }>>(`${BASE}/guias/${id}/rascunho`, input)).data), {
        success: () => "Rascunho salvo",
        error: "Não foi possível salvar o rascunho",
    })
}

export function useDiscardGuideDraft(id: string) {
    return useGuideMutation(async (rev: number) => unwrapApi((await integrationsApi().delete<ApiResponse<{ rev: number }>>(`${BASE}/guias/${id}/rascunho`, { params: { rev } })).data), {
        success: () => "Rascunho de volta à versão vigente",
        error: "Não foi possível desfazer o rascunho",
    })
}

export function usePublishGuide(id: string) {
    return useGuideMutation(
        async (input: { rev: number; notas: string; reexibir: boolean; conteudo?: GuideContent }) => unwrapApi((await integrationsApi().post<ApiResponse<{ versao: number; rev: number }>>(`${BASE}/guias/${id}/versoes`, input)).data),
        { success: ({ versao }) => `Versão ${versao} publicada`, error: "Não foi possível publicar a nova versão" },
    )
}

export function useActivateGuideVersion(id: string) {
    return useGuideMutation(
        async (input: { versao: number; rev: number }) => unwrapApi((await integrationsApi().post<ApiResponse<{ versao: number; rev: number }>>(`${BASE}/guias/${id}/versoes/${input.versao}/ativar`, { rev: input.rev })).data),
        { success: ({ versao }) => `Versão ${versao} agora é a vigente`, error: "Não foi possível tornar a versão ativa" },
    )
}

export function useGuideStatus(id: string) {
    return useGuideMutation(async (input: { rev: number; ativo?: boolean; arquivado?: boolean }) => unwrapApi((await integrationsApi().patch<ApiResponse<{ rev: number }>>(`${BASE}/guias/${id}`, input)).data), {
        success: () => "Guia atualizado",
        error: "Não foi possível alterar o guia",
    })
}

/** Guia alterado por outra pessoa (ou por um agente): o card recarrega. */
export function useGuidesRealtime(enabled = true) {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable()) return
        const name = integrationDebugChannel(GUIAS_INTEGRATION_ID)
        const channel = acquireChannel(name)
        const refresh = () => void queryClient.invalidateQueries({ queryKey: guidesAdminKeys.admin() })
        channel.bind(GUIDES_UPDATED_EVENT, refresh)
        return () => {
            channel.unbind(GUIDES_UPDATED_EVENT, refresh)
            releaseChannel(name)
        }
    }, [enabled, queryClient])
}
