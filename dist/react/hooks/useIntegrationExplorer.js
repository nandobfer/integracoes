"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationsApi } from "../runtime.js";
import { INTEGRATIONS_QUERY_KEY } from "./useIntegrations.js";
export const explorerSpecKey = (id, swaggerUrl) => [INTEGRATIONS_QUERY_KEY, "openapi", id, swaggerUrl];
/** Especificação normalizada; a chave inclui a URL para trocar de documentação sem cache velho. */
export function useExplorerSpec(id, swaggerUrl, enabled) {
    const queryClient = useQueryClient();
    const query = useQuery({
        queryKey: explorerSpecKey(id, swaggerUrl),
        queryFn: async () => {
            const { data } = await integrationsApi().get(`/integrations/${id}/openapi`);
            return data.data;
        },
        enabled: enabled && Boolean(swaggerUrl),
        staleTime: 5 * 60_000,
        retry: false,
    });
    const reload = async () => {
        const { data } = await integrationsApi().get(`/integrations/${id}/openapi`, { params: { refresh: 1 } });
        queryClient.setQueryData(explorerSpecKey(id, swaggerUrl), data.data);
        return data.data;
    };
    return { ...query, reload };
}
export function useExecuteOperation(id) {
    return useMutation({
        mutationFn: async (input) => {
            const { data } = await integrationsApi().post(`/integrations/${id}/explore`, input);
            return data.data;
        },
    });
}
