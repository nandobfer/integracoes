"use client";
import {
  clientDefinition,
  rememberDefinition
} from "./chunk-BKTMTSRT.js";
import {
  apiErrorMessage,
  integrationsApi,
  isRealtimeAvailable
} from "./chunk-SYDHJBPP.js";

// src/react/hooks/useIntegrations.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
var INTEGRATIONS_QUERY_KEY = "integrations";
var integrationsListKey = [INTEGRATIONS_QUERY_KEY, "list"];
var integrationDetailKey = (id) => [INTEGRATIONS_QUERY_KEY, "detail", id];
var STATUS_POLL_REALTIME_MS = 6e4;
var STATUS_POLL_FALLBACK_MS = 15e3;
function statusPollInterval() {
  return isRealtimeAvailable() ? STATUS_POLL_REALTIME_MS : STATUS_POLL_FALLBACK_MS;
}
function integrationErrorMessage(error, fallback) {
  return apiErrorMessage(error, fallback);
}
function applyIntegrationHealth(queryClient, id, patch) {
  const merge = (current) => {
    if (patch.checkedAt && current.checkedAt && patch.checkedAt < current.checkedAt) {
      return { ...current, checking: patch.checking ?? current.checking };
    }
    return { ...current, ...patch };
  };
  queryClient.setQueryData(
    integrationsListKey,
    (list) => list?.map((item) => item.id === id ? { ...item, health: merge(item.health) } : item)
  );
  queryClient.setQueryData(
    integrationDetailKey(id),
    (detail) => detail ? { ...detail, health: merge(detail.health) } : detail
  );
}
function useIntegrations() {
  return useQuery({
    queryKey: integrationsListKey,
    queryFn: async () => {
      const { data } = await integrationsApi().get("/integrations");
      return data.data;
    },
    // Status também muda pelo health check periódico do servidor. Só com a aba visível.
    refetchInterval: statusPollInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true
  });
}
function useIntegration(id) {
  return useQuery({
    queryKey: integrationDetailKey(id),
    queryFn: async () => {
      const { data } = await integrationsApi().get(`/integrations/${id}`);
      if (data.data?.definition) rememberDefinition(data.data.definition);
      return data.data;
    },
    // Crons mostra o estado das rotinas, que muda sozinho: mantém 30s.
    refetchInterval: (query) => query.state.data?.cronStates ? Math.min(3e4, statusPollInterval()) : statusPollInterval(),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true
  });
}
function useUpdateIntegration(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input) => {
      const { data } = await integrationsApi().patch(`/integrations/${id}`, input);
      return data.data;
    },
    onSuccess: (detail) => {
      queryClient.setQueryData(integrationDetailKey(id), detail);
      void queryClient.invalidateQueries({ queryKey: integrationsListKey });
    }
  });
}
function useRunCronJob(integrationId = "crons") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (jobId) => {
      const { data } = await integrationsApi().post(
        `/integrations/${integrationId}/jobs/${encodeURIComponent(jobId)}/run`
      );
      return data.data;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: integrationDetailKey(integrationId) });
    }
  });
}
function useIntegrationName(id) {
  const queryClient = useQueryClient();
  return clientDefinition(id)?.name ?? queryClient.getQueryData(integrationsListKey)?.find((item) => item.id === id)?.name ?? id;
}

export {
  INTEGRATIONS_QUERY_KEY,
  integrationsListKey,
  integrationDetailKey,
  STATUS_POLL_REALTIME_MS,
  STATUS_POLL_FALLBACK_MS,
  statusPollInterval,
  integrationErrorMessage,
  applyIntegrationHealth,
  useIntegrations,
  useIntegration,
  useUpdateIntegration,
  useRunCronJob,
  useIntegrationName
};
