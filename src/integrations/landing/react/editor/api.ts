"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ApiResponse } from "../../../../core/api-types"
import { integrationsApi, unwrapApi } from "../../../../react/runtime"
import type { LandingDocument } from "../../document/definition"
import type { LandingAiConversationMessage, LandingAiProposalDto, LandingLockDto, LandingCssDto, LandingDraftDto, LandingDraftPatchInput, LandingDraftPatchResult, LandingDraftSummaryDto, LandingEditorStateDto } from "../../editor-contract"
import type { LandingVersionDto } from "../../index"

/** Chamadas do editor da Landing Page (cliente HTTP da central, `baseURL` já em `/api`). */

const BASE = "/integrations/landing"

export const landingEditorKeys = {
    all: ["landing", "editor"] as const,
    state: () => ["landing", "editor", "state"] as const,
    summary: (revisao: number) => ["landing", "editor", "summary", revisao] as const,
    version: (versao: number) => ["landing", "version", versao] as const,
}

export const landingEditorApi = {
    state: async () => unwrapApi((await integrationsApi().get<ApiResponse<LandingEditorStateDto>>(`${BASE}/editor`)).data),
    draft: async () => unwrapApi((await integrationsApi().get<ApiResponse<LandingDraftDto>>(`${BASE}/draft`)).data),
    patch: async (input: LandingDraftPatchInput) => unwrapApi((await integrationsApi().patch<ApiResponse<LandingDraftPatchResult>>(`${BASE}/draft`, input)).data),
    css: async (documento: LandingDocument, signal?: AbortSignal) => unwrapApi((await integrationsApi().post<ApiResponse<LandingCssDto>>(`${BASE}/draft/css`, { documento }, { signal })).data),
    summary: async () => unwrapApi((await integrationsApi().get<ApiResponse<LandingDraftSummaryDto>>(`${BASE}/draft/summary`)).data),
    restore: async (versao: number) => unwrapApi((await integrationsApi().post<ApiResponse<LandingDraftDto>>(`${BASE}/draft/restore`, { versao })).data),
    discard: async () => unwrapApi((await integrationsApi().post<ApiResponse<LandingDraftDto>>(`${BASE}/draft/discard`)).data),
    publish: async (input: { revisao: number; notas: string }) => unwrapApi((await integrationsApi().post<ApiResponse<{ versao: number }>>(`${BASE}/publish`, input)).data),
    locks: async () => unwrapApi((await integrationsApi().get<ApiResponse<LandingLockDto[]>>(`${BASE}/locks`)).data),
    lock: async (input: { blocoId: string; clientId: string }) => unwrapApi((await integrationsApi().post<ApiResponse<LandingLockDto[]>>(`${BASE}/locks`, input)).data),
    unlock: async (input: { blocoId: string; clientId: string }) => unwrapApi((await integrationsApi().post<ApiResponse<{ ok: boolean }>>(`${BASE}/locks/release`, input)).data),
    heartbeat: async (input: { clientId: string; interacao: boolean }) => unwrapApi((await integrationsApi().post<ApiResponse<{ ok: boolean }>>(`${BASE}/locks/heartbeat`, input)).data),
    upload: async (file: File, finalidade: "imagem" | "anexo") => {
        const form = new FormData()
        form.append("arquivo", file)
        form.append("finalidade", finalidade)
        return unwrapApi((await integrationsApi().post<ApiResponse<{ id: string; nome: string; tipo: string; tamanho: number; url: string | null }>>(`${BASE}/files`, form)).data)
    },
    ai: async () => unwrapApi((await integrationsApi().get<ApiResponse<LandingAiStateDto>>(`${BASE}/ai`)).data),
    aiBlock: async (input: { blocoId: string; pedido: string; anexos: string[]; clientId: string }) => unwrapApi((await integrationsApi().post<ApiResponse<LandingAiProposalDto>>(`${BASE}/ai/block`, input)).data),
    aiPage: async (input: { pedido: string; anexos: string[]; clientId: string }) => unwrapApi((await integrationsApi().post<ApiResponse<LandingAiProposalDto>>(`${BASE}/ai/page`, input)).data),
    aiApply: async (id: string, input: { itens: string[] | null; clientId: string }) => unwrapApi((await integrationsApi().post<ApiResponse<LandingAiProposalDto>>(`${BASE}/ai/proposals/${id}/apply`, input)).data),
    aiDiscard: async (id: string, motivo: "descartada" | "cancelada" = "descartada") => unwrapApi((await integrationsApi().post<ApiResponse<{ ok: boolean }>>(`${BASE}/ai/proposals/${id}/discard?motivo=${motivo}`, {})).data),
    aiUndo: async (id: string, clientId: string) => unwrapApi((await integrationsApi().post<ApiResponse<LandingAiProposalDto>>(`${BASE}/ai/proposals/${id}/undo`, { clientId })).data),
    version: async (versao: number) => unwrapApi((await integrationsApi().get<ApiResponse<LandingVersionDto<LandingDocument>>>(`${BASE}/versions`, { params: { versao } })).data),
}

export function useLandingEditorState() {
    return useQuery({ queryKey: landingEditorKeys.state(), queryFn: landingEditorApi.state, refetchOnWindowFocus: false })
}

export function useLandingDraftSummary(revisao: number, enabled: boolean) {
    return useQuery({ queryKey: landingEditorKeys.summary(revisao), queryFn: landingEditorApi.summary, enabled })
}

export function useLandingVersionDocument(versao: number | null) {
    return useQuery({ queryKey: landingEditorKeys.version(versao ?? 0), queryFn: () => landingEditorApi.version(versao!), enabled: versao !== null })
}

export function useInvalidateLandingEditor() {
    const queryClient = useQueryClient()
    return () => queryClient.invalidateQueries({ queryKey: landingEditorKeys.all })
}

export function useLandingEditorMutation<I, O>(fn: (input: I) => Promise<O>) {
    return useMutation({ mutationFn: fn })
}

export interface LandingAiStateDto {
    bloco: { disponivel: boolean; motivo: string | null }
    pagina: { disponivel: boolean; motivo: string | null }
    propostas: LandingAiProposalDto[]
    conversa: LandingAiConversationMessage[]
}
