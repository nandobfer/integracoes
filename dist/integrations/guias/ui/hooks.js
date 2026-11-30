"use client";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { integrationDebugChannel } from "../../../core/definition.js";
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../../react/runtime.js";
import { GUIAS_INTEGRATION_ID, GUIDES_UPDATED_EVENT } from "../index.js";
/**
 * Hooks da administração dos Guias. Não use `/integrations/guides` sozinho: é a rota do detalhe genérico da integração;
 * as rotas próprias ficam em subcaminho.
 */
const BASE = "/integrations/guides";
/** Chaves do TanStack Query (as mesmas da exibição na tela do app: `["guides", ...]`). */
export const guidesAdminKeys = {
    all: ["guides"],
    admin: () => ["guides", "admin"],
    list: (situacao) => ["guides", "admin", "list", situacao],
    detail: (id) => ["guides", "admin", "detail", id],
    version: (id, versao) => ["guides", "admin", "version", id, versao],
    routes: () => ["guides", "admin", "routes"],
    targets: (rota) => ["guides", "admin", "targets", rota],
};
export function useGuidesList(situacao, enabled = true) {
    return useQuery({
        queryKey: guidesAdminKeys.list(situacao),
        enabled,
        queryFn: async () => unwrapApi((await integrationsApi().get(`${BASE}/guias`, { params: { situacao } })).data),
    });
}
export function useGuideDetail(id) {
    return useQuery({ queryKey: guidesAdminKeys.detail(id ?? ""), enabled: Boolean(id), queryFn: async () => unwrapApi((await integrationsApi().get(`${BASE}/guias/${id}`)).data) });
}
export function useGuideVersion(id, versao) {
    return useQuery({
        queryKey: guidesAdminKeys.version(id ?? "", versao ?? 0),
        enabled: Boolean(id && versao),
        queryFn: async () => unwrapApi((await integrationsApi().get(`${BASE}/guias/${id}/versoes/${versao}`)).data),
    });
}
export function useGuideRoutes(enabled = true) {
    return useQuery({ queryKey: guidesAdminKeys.routes(), enabled, staleTime: 60_000, queryFn: async () => unwrapApi((await integrationsApi().get(`${BASE}/rotas`)).data) });
}
export function useGuideTargets(rota) {
    return useQuery({
        queryKey: guidesAdminKeys.targets(rota ?? ""),
        enabled: Boolean(rota),
        staleTime: 5 * 60_000,
        queryFn: async () => unwrapApi((await integrationsApi().get(`${BASE}/elementos`, { params: { rota } })).data),
    });
}
/** Mutação do card: toast de sucesso, toast do erro da API e o card recarrega (409 traz os dados novos). */
function useGuideMutation(fn, messages) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: fn,
        onSuccess: (output) => {
            toast.success(messages.success(output));
            void queryClient.invalidateQueries({ queryKey: guidesAdminKeys.admin() });
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, messages.error));
            void queryClient.invalidateQueries({ queryKey: guidesAdminKeys.admin() });
        },
    });
}
export function useCreateGuide() {
    return useGuideMutation(async (input) => unwrapApi((await integrationsApi().post(`${BASE}/guias`, input)).data), {
        success: () => "Guia criado",
        error: "Não foi possível criar o guia",
    });
}
export function useSaveGuideDraft(id) {
    return useGuideMutation(async (input) => unwrapApi((await integrationsApi().put(`${BASE}/guias/${id}/rascunho`, input)).data), {
        success: () => "Rascunho salvo",
        error: "Não foi possível salvar o rascunho",
    });
}
export function useDiscardGuideDraft(id) {
    return useGuideMutation(async (rev) => unwrapApi((await integrationsApi().delete(`${BASE}/guias/${id}/rascunho`, { params: { rev } })).data), {
        success: () => "Rascunho de volta à versão vigente",
        error: "Não foi possível desfazer o rascunho",
    });
}
export function usePublishGuide(id) {
    return useGuideMutation(async (input) => unwrapApi((await integrationsApi().post(`${BASE}/guias/${id}/versoes`, input)).data), { success: ({ versao }) => `Versão ${versao} publicada`, error: "Não foi possível publicar a nova versão" });
}
export function useActivateGuideVersion(id) {
    return useGuideMutation(async (input) => unwrapApi((await integrationsApi().post(`${BASE}/guias/${id}/versoes/${input.versao}/ativar`, { rev: input.rev })).data), { success: ({ versao }) => `Versão ${versao} agora é a vigente`, error: "Não foi possível tornar a versão ativa" });
}
export function useGuideStatus(id) {
    return useGuideMutation(async (input) => unwrapApi((await integrationsApi().patch(`${BASE}/guias/${id}`, input)).data), {
        success: () => "Guia atualizado",
        error: "Não foi possível alterar o guia",
    });
}
/** Guia alterado por outra pessoa (ou por um agente): o card recarrega. */
export function useGuidesRealtime(enabled = true) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable())
            return;
        const name = integrationDebugChannel(GUIAS_INTEGRATION_ID);
        const channel = acquireChannel(name);
        const refresh = () => void queryClient.invalidateQueries({ queryKey: guidesAdminKeys.admin() });
        channel.bind(GUIDES_UPDATED_EVENT, refresh);
        return () => {
            channel.unbind(GUIDES_UPDATED_EVENT, refresh);
            releaseChannel(name);
        };
    }, [enabled, queryClient]);
}
