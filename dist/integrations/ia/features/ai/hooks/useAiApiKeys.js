"use client";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { integrationsApi, unwrapApi, apiErrorMessage } from "../../../../../react/runtime.js";
import { appChannel } from "../../../../../react/runtime.js";
import { acquireChannel, isRealtimeAvailable as isPusherClientAvailable, releaseChannel } from "../../../../../react/runtime.js";
import { INTEGRATIONS_QUERY_KEY } from "../../../../../react/hooks/useIntegrations.js";
import { AI_PROVIDER_KEYS_UPDATED_EVENT } from "../api-keys.js";
import { AI_QUERY_KEY } from "./useAi.js";
/** Chaves de API nomeadas de um provedor de IA (OPE-155). O segredo nunca volta do servidor. */
export const aiApiKeysKey = (provider) => [AI_QUERY_KEY, "api-keys", provider];
const base = (provider) => `/ai/providers/${provider}/keys`;
/** A chave efetiva mudou: status, modelos, consumo e o detalhe da integração são relidos. */
function invalidateDependents(queryClient) {
    void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY] });
    void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
}
/** `provider` nulo = sem chaveiro (ex.: painel do OpenCode): a consulta fica desligada. */
export function useAiApiKeys(provider) {
    return useQuery({
        queryKey: [AI_QUERY_KEY, "api-keys", provider],
        enabled: provider !== null,
        queryFn: async () => unwrapApi((await integrationsApi().get(base(provider))).data),
    });
}
function useKeysMutation(provider, request, messages) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: request,
        onSuccess: (keys) => {
            queryClient.setQueryData(aiApiKeysKey(provider), keys);
            invalidateDependents(queryClient);
            toast.success(messages.success);
        },
        onError: (error) => toast.error(apiErrorMessage(error, messages.error)),
    });
}
export function useCreateAiApiKey(provider) {
    return useKeysMutation(provider, async (input) => unwrapApi((await integrationsApi().post(base(provider), input)).data), { success: "Chave de API adicionada", error: "Não foi possível adicionar a chave" });
}
export function useUpdateAiApiKey(provider, success = "Chave de API atualizada") {
    return useKeysMutation(provider, async ({ id, input }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}`, input)).data), { success, error: "Não foi possível salvar a chave" });
}
/** Plano de cobrança da chave (OPE-203): o custo efetivo dos rotineiros é recalculado no servidor. */
export function useUpdateAiKeyBilling(provider) {
    return useKeysMutation(provider, async ({ id, billing }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}/billing`, billing)).data), { success: "Plano de cobrança salvo", error: "Não foi possível salvar o plano de cobrança" });
}
export function useRemoveAiApiKey(provider) {
    return useKeysMutation(provider, async (id) => unwrapApi((await integrationsApi().delete(`${base(provider)}/${id}`)).data), { success: "Chave de API removida", error: "Não foi possível remover a chave" });
}
/** Mutação otimista do chaveiro: a lista muda na hora (`optimistic`), com reversão e toast na falha. */
function useOptimisticKeysMutation(provider, request, optimistic, messages) {
    const queryClient = useQueryClient();
    const key = aiApiKeysKey(provider);
    return useMutation({
        mutationFn: request,
        onMutate: async (vars) => {
            await queryClient.cancelQueries({ queryKey: key });
            const previous = queryClient.getQueryData(key);
            queryClient.setQueryData(key, (rows) => (rows ? optimistic(rows, vars) : rows));
            return { previous };
        },
        onError: (error, _vars, context) => {
            if (context?.previous)
                queryClient.setQueryData(key, context.previous);
            toast.error(apiErrorMessage(error, messages.error));
        },
        onSuccess: (keys, vars) => {
            queryClient.setQueryData(key, keys);
            invalidateDependents(queryClient);
            toast.success(messages.success(vars));
        },
    });
}
/** Pôr ou tirar a chave do rodízio (OPE-179); sem principal, a chave posta em uso vira a principal. */
export function useToggleAiApiKey(provider) {
    return useOptimisticKeysMutation(provider, async ({ id, selected }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}/selection`, { selected })).data), (rows, { id, selected }) => {
        const noPrimary = !rows.some((row) => row.primary);
        return rows.map((row) => (row.id === id ? { ...row, active: selected, primary: row.primary || (selected && noPrimary) } : row));
    }, { success: ({ selected }) => (selected ? "Chave posta em uso" : "Chave tirada de uso"), error: "Não foi possível alterar a chave em uso" });
}
/** Tornar principal: a chave também entra em uso. */
export function useMakePrimaryAiApiKey(provider) {
    return useOptimisticKeysMutation(provider, async (id) => unwrapApi((await integrationsApi().post(`${base(provider)}/${id}/primary`)).data), (rows, id) => rows.map((row) => ({ ...row, primary: row.id === id, active: row.active || row.id === id })), { success: () => "Chave principal atualizada", error: "Não foi possível tornar a chave principal" });
}
/** Chaveiro ao vivo: mudanças em outra aba (ou por outro caminho) relêem a lista e o que depende dela. */
export function useAiApiKeysRealtime(provider) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!isPusherClientAvailable())
            return;
        const name = appChannel();
        const channel = acquireChannel(name);
        const handler = (payload) => {
            if (payload?.provider && payload.provider !== provider)
                return;
            void queryClient.invalidateQueries({ queryKey: aiApiKeysKey(provider) });
            invalidateDependents(queryClient);
        };
        channel.bind(AI_PROVIDER_KEYS_UPDATED_EVENT, handler);
        channel.bind("pusher:subscription_succeeded", handler);
        return () => {
            channel.unbind(AI_PROVIDER_KEYS_UPDATED_EVENT, handler);
            channel.unbind("pusher:subscription_succeeded", handler);
            releaseChannel(name);
        };
    }, [queryClient, provider]);
}
