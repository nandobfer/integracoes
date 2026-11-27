"use client";
import {
  INTEGRATIONS_QUERY_KEY
} from "./chunk-G3VHPUDQ.js";
import {
  integrationsApi
} from "./chunk-SYDHJBPP.js";

// src/react/hooks/useIntegrationExplorer.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
var explorerSpecKey = (id, swaggerUrl) => [INTEGRATIONS_QUERY_KEY, "openapi", id, swaggerUrl];
function useExplorerSpec(id, swaggerUrl, enabled) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: explorerSpecKey(id, swaggerUrl),
    queryFn: async () => {
      const { data } = await integrationsApi().get(`/integrations/${id}/openapi`);
      return data.data;
    },
    enabled: enabled && Boolean(swaggerUrl),
    staleTime: 5 * 6e4,
    retry: false
  });
  const reload = async () => {
    const { data } = await integrationsApi().get(`/integrations/${id}/openapi`, { params: { refresh: 1 } });
    queryClient.setQueryData(explorerSpecKey(id, swaggerUrl), data.data);
    return data.data;
  };
  return { ...query, reload };
}
function useExecuteOperation(id) {
  return useMutation({
    mutationFn: async (input) => {
      const { data } = await integrationsApi().post(`/integrations/${id}/explore`, input);
      return data.data;
    }
  });
}

export {
  explorerSpecKey,
  useExplorerSpec,
  useExecuteOperation
};
