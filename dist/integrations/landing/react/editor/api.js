"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationsApi, unwrapApi } from "../../../../react/runtime.js";
/** Chamadas do editor da Landing Page (cliente HTTP da central, `baseURL` já em `/api`). */
const BASE = "/integrations/landing";
export const landingEditorKeys = {
    all: ["landing", "editor"],
    state: () => ["landing", "editor", "state"],
    summary: (revisao) => ["landing", "editor", "summary", revisao],
    version: (versao) => ["landing", "version", versao],
};
export const landingEditorApi = {
    state: async () => unwrapApi((await integrationsApi().get(`${BASE}/editor`)).data),
    draft: async () => unwrapApi((await integrationsApi().get(`${BASE}/draft`)).data),
    patch: async (input) => unwrapApi((await integrationsApi().patch(`${BASE}/draft`, input)).data),
    css: async (documento, signal) => unwrapApi((await integrationsApi().post(`${BASE}/draft/css`, { documento }, { signal })).data),
    summary: async () => unwrapApi((await integrationsApi().get(`${BASE}/draft/summary`)).data),
    restore: async (versao) => unwrapApi((await integrationsApi().post(`${BASE}/draft/restore`, { versao })).data),
    discard: async () => unwrapApi((await integrationsApi().post(`${BASE}/draft/discard`)).data),
    publish: async (input) => unwrapApi((await integrationsApi().post(`${BASE}/publish`, input)).data),
    locks: async () => unwrapApi((await integrationsApi().get(`${BASE}/locks`)).data),
    lock: async (input) => unwrapApi((await integrationsApi().post(`${BASE}/locks`, input)).data),
    unlock: async (input) => unwrapApi((await integrationsApi().post(`${BASE}/locks/release`, input)).data),
    heartbeat: async (input) => unwrapApi((await integrationsApi().post(`${BASE}/locks/heartbeat`, input)).data),
    upload: async (file, finalidade) => {
        const form = new FormData();
        form.append("arquivo", file);
        form.append("finalidade", finalidade);
        return unwrapApi((await integrationsApi().post(`${BASE}/files`, form)).data);
    },
    ai: async () => unwrapApi((await integrationsApi().get(`${BASE}/ai`)).data),
    aiBlock: async (input) => unwrapApi((await integrationsApi().post(`${BASE}/ai/block`, input)).data),
    aiPage: async (input) => unwrapApi((await integrationsApi().post(`${BASE}/ai/page`, input)).data),
    aiApply: async (id, input) => unwrapApi((await integrationsApi().post(`${BASE}/ai/proposals/${id}/apply`, input)).data),
    aiDiscard: async (id, motivo = "descartada") => unwrapApi((await integrationsApi().post(`${BASE}/ai/proposals/${id}/discard?motivo=${motivo}`, {})).data),
    aiUndo: async (id, clientId) => unwrapApi((await integrationsApi().post(`${BASE}/ai/proposals/${id}/undo`, { clientId })).data),
    version: async (versao) => unwrapApi((await integrationsApi().get(`${BASE}/versions`, { params: { versao } })).data),
};
export function useLandingEditorState() {
    return useQuery({ queryKey: landingEditorKeys.state(), queryFn: landingEditorApi.state, refetchOnWindowFocus: false });
}
export function useLandingDraftSummary(revisao, enabled) {
    return useQuery({ queryKey: landingEditorKeys.summary(revisao), queryFn: landingEditorApi.summary, enabled });
}
export function useLandingVersionDocument(versao) {
    return useQuery({ queryKey: landingEditorKeys.version(versao ?? 0), queryFn: () => landingEditorApi.version(versao), enabled: versao !== null });
}
export function useInvalidateLandingEditor() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({ queryKey: landingEditorKeys.all });
}
export function useLandingEditorMutation(fn) {
    return useMutation({ mutationFn: fn });
}
