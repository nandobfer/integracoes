"use client";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiErrorMessage, integrationsApi, isRealtimeAvailable } from "../runtime.js";
import { clientDefinition, rememberDefinition } from "../provider.js";
export const INTEGRATIONS_QUERY_KEY = "integrations";
export const integrationsListKey = [INTEGRATIONS_QUERY_KEY, "list"];
export const integrationDetailKey = (id) => [INTEGRATIONS_QUERY_KEY, "detail", id];
/** Com Pusher o status chega por evento; o polling fica só como rede de segurança. */
export const STATUS_POLL_REALTIME_MS = 60_000;
/** Sem Pusher, o polling é o único canal de atualização do status. */
export const STATUS_POLL_FALLBACK_MS = 15_000;
export function statusPollInterval() {
    return isRealtimeAvailable() ? STATUS_POLL_REALTIME_MS : STATUS_POLL_FALLBACK_MS;
}
/** Mensagem de erro da API em pt-BR, com fallback. */
export function integrationErrorMessage(error, fallback) {
    return apiErrorMessage(error, fallback);
}
/**
 * Aplica um status novo (ou parcial, ex.: só `checking`) no cache da lista e do detalhe, sem
 * nova requisição. Ignora resultados mais antigos que o já exibido.
 */
export function applyIntegrationHealth(queryClient, id, patch) {
    const merge = (current) => {
        if (patch.checkedAt && current.checkedAt && patch.checkedAt < current.checkedAt) {
            return { ...current, checking: patch.checking ?? current.checking };
        }
        return { ...current, ...patch };
    };
    queryClient.setQueryData(integrationsListKey, (list) => list?.map((item) => (item.id === id ? { ...item, health: merge(item.health) } : item)));
    queryClient.setQueryData(integrationDetailKey(id), (detail) => detail ? { ...detail, health: merge(detail.health) } : detail);
}
export function useIntegrations() {
    return useQuery({
        queryKey: integrationsListKey,
        queryFn: async () => {
            const { data } = await integrationsApi().get("/integrations");
            return data.data;
        },
        // Status também muda pelo health check periódico do servidor. Só com a aba visível.
        refetchInterval: statusPollInterval,
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: true,
    });
}
export function useIntegration(id) {
    return useQuery({
        queryKey: integrationDetailKey(id),
        queryFn: async () => {
            const { data } = await integrationsApi().get(`/integrations/${id}`);
            if (data.data?.definition)
                rememberDefinition(data.data.definition);
            return data.data;
        },
        // Crons mostra o estado das rotinas, que muda sozinho: mantém 30s.
        refetchInterval: (query) => (query.state.data?.cronStates ? Math.min(30_000, statusPollInterval()) : statusPollInterval()),
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: true,
    });
}
/** Detalhe de várias integrações (mesma consulta e cache de `useIntegration`), na ordem dos ids. */
export function useIntegrationDetails(ids) {
    return useQueries({
        queries: ids.map((id) => ({
            queryKey: integrationDetailKey(id),
            queryFn: async () => (await integrationsApi().get(`/integrations/${id}`)).data.data,
        })),
    });
}
export function useUpdateIntegration(id) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input) => {
            const { data } = await integrationsApi().patch(`/integrations/${id}`, input);
            return data.data;
        },
        onSuccess: (detail) => {
            queryClient.setQueryData(integrationDetailKey(id), detail);
            void queryClient.invalidateQueries({ queryKey: integrationsListKey });
        },
    });
}
/**
 * Valor salvo de um campo privado, buscado na hora (botão "Visualizar"). Fica fora do cache do TanStack Query de
 * propósito: o valor vive só no estado do campo enquanto ele está na tela.
 */
export async function revealIntegrationSecret(id, key) {
    const { data } = await integrationsApi().post(`/integrations/${encodeURIComponent(id)}/secrets/${encodeURIComponent(key)}/reveal`);
    return data.data;
}
/** "Executar agora" de uma rotina salva dos Crons. Atualiza o estado das rotinas ao terminar. */
export function useRunCronJob(integrationId = "crons") {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (jobId) => {
            const { data } = await integrationsApi().post(`/integrations/${integrationId}/jobs/${encodeURIComponent(jobId)}/run`);
            return data.data;
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: integrationDetailKey(integrationId) });
        },
    });
}
/** Nome da integração: da definição (registro do app ou recebida da API) ou da lista em cache. */
export function useIntegrationName(id) {
    const queryClient = useQueryClient();
    return clientDefinition(id)?.name ?? queryClient.getQueryData(integrationsListKey)?.find((item) => item.id === id)?.name ?? id;
}
