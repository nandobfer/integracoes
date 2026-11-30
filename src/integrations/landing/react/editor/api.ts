"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ApiResponse } from "../../../../core/api-types"
import { integrationsApi, unwrapApi } from "../../../../react/runtime"
import type { LandingDocument } from "../../document/model"
import type { LandingCssDto, LandingDraftDto, LandingDraftPatchInput, LandingDraftPatchResult, LandingDraftSummaryDto, LandingEditorStateDto } from "../../editor-contract"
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
