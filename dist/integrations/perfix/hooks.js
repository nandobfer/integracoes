"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage, integrationsApi, unwrapApi } from "../../react/runtime.js";
/** Leituras da integração Perfix (rotas `perfix/...` da central) e a troca do perfil padrão. */
export const perfixKeys = {
    overview: ["integrations", "perfix", "overview"],
    version: ["integrations", "perfix", "version"],
    settings: ["integrations", "perfix", "settings"],
    groupRoles: (groupId) => ["integrations", "perfix", "company-roles", groupId],
};
export function usePerfixOverview() {
    return useQuery({ queryKey: perfixKeys.overview, queryFn: async () => unwrapApi((await integrationsApi().get("/integrations/perfix/visao-geral")).data) });
}
export function usePerfixVersion() {
    // A verificação do GitHub fica 1 h em cache no servidor.
    return useQuery({ queryKey: perfixKeys.version, staleTime: 5 * 60_000, queryFn: async () => unwrapApi((await integrationsApi().get("/integrations/perfix/versao")).data) });
}
export function usePerfixGroupRoles(groupId) {
    return useQuery({
        queryKey: perfixKeys.groupRoles(groupId ?? ""),
        enabled: Boolean(groupId),
        queryFn: async () => unwrapApi((await integrationsApi().get(`/integrations/perfix/empresas/${groupId}/perfis`)).data),
    });
}
export function useSignupSettings() {
    return useQuery({ queryKey: perfixKeys.settings, queryFn: async () => unwrapApi((await integrationsApi().get("/integrations/perfix/settings")).data) });
}
export function useSaveSignupSettings() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().patch("/integrations/perfix/settings", input)).data),
        onSuccess: () => {
            toast.success("Perfil padrão atualizado");
            void queryClient.invalidateQueries({ queryKey: perfixKeys.settings });
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível salvar o perfil padrão"));
            void queryClient.invalidateQueries({ queryKey: perfixKeys.settings });
        },
    });
}
