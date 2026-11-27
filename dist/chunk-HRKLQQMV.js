"use client";
import {
  useIntegrations
} from "./chunk-G3VHPUDQ.js";
import {
  apiErrorMessage,
  integrationsApi,
  unwrapApi
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/hooks/useAi.ts
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AI_PROVIDERS, customAiProviderId, customSlugOfIntegration } from "@nandobfer/integracoes/modules/integrations/ia/ai/providers";
var AI_QUERY_KEY = "ai";
var key = (...parts) => [AI_QUERY_KEY, ...parts];
var get = async (path) => unwrapApi((await integrationsApi().get(path)).data);
function toProviderStatuses(integrations, includeAll = false) {
  const status = (item) => {
    const configured = item?.configured === true;
    return { configured, connected: configured && (item?.health.status === "ok" || item?.health.status === "warn") };
  };
  const fixed = AI_PROVIDERS.filter((provider) => includeAll || provider.supportsTextGeneration).map((provider) => ({
    id: provider.id,
    integrationId: provider.integrationId,
    name: provider.name,
    ...status(integrations.find((integration) => integration.id === provider.integrationId))
  }));
  const custom = integrations.flatMap((item) => {
    const slug = customSlugOfIntegration(item.id);
    return slug ? [{ id: customAiProviderId(slug), integrationId: item.id, name: item.name, ...status(item) }] : [];
  });
  return [...fixed, ...custom];
}
function useAiProviderStatuses(includeAll = false) {
  const query = useIntegrations();
  return { ...query, providers: toProviderStatuses(query.data ?? [], includeAll) };
}
var useAiModels = (provider, enabled = true, kind = "chat") => useQuery({
  queryKey: kind === "chat" ? key("models", provider) : key("models", provider, kind),
  queryFn: () => get(`/ai/providers/${provider}/models${kind === "chat" ? "" : `?kind=${kind}`}`),
  enabled: enabled && provider !== null,
  staleTime: 2 * 6e4,
  retry: false
});
function useRefreshAiModels(provider) {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery({ queryKey: key("models", provider), queryFn: () => get(`/ai/providers/${provider}/models?refresh=1`) }).catch((error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar os modelos")));
}
var useAiAgents = (enabled) => useQuery({ queryKey: key("agents"), queryFn: () => get("/ai/agents"), enabled, staleTime: 2 * 6e4, retry: false });
var useAiSkills = (enabled) => useQuery({ queryKey: key("skills"), queryFn: () => get("/ai/skills"), enabled, staleTime: 2 * 6e4, retry: false });
function useRefreshAiSkills() {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery({ queryKey: key("skills"), queryFn: () => get("/ai/skills?refresh=1") }).catch((error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar as skills")));
}

export {
  AI_QUERY_KEY,
  toProviderStatuses,
  useAiProviderStatuses,
  useAiModels,
  useRefreshAiModels,
  useAiAgents,
  useAiSkills,
  useRefreshAiSkills
};
