"use client";
import {
  AI_QUERY_KEY
} from "./chunk-D47UUBFR.js";
import {
  INTEGRATIONS_QUERY_KEY
} from "./chunk-G3VHPUDQ.js";
import {
  acquireChannel,
  apiErrorMessage,
  appChannel,
  integrationsApi,
  isRealtimeAvailable,
  releaseChannel,
  unwrapApi
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/hooks/useAiCustomProviders.ts
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setKnownCustomAiProviders } from "@nandobfer/integracoes/modules/integrations/ia/ai/providers";
import { AI_CUSTOM_PROVIDERS_UPDATED_EVENT } from "@nandobfer/integracoes/modules/integrations/ia/custom/pure";
var AI_CUSTOM_PROVIDERS_KEY = [AI_QUERY_KEY, "custom-providers"];
function invalidateAll(queryClient) {
  void queryClient.invalidateQueries({ queryKey: AI_CUSTOM_PROVIDERS_KEY });
  void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY] });
  void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
}
function useAiCustomProviders() {
  return useQuery({
    queryKey: AI_CUSTOM_PROVIDERS_KEY,
    queryFn: async () => {
      const list = unwrapApi((await integrationsApi().get("/ai/custom-providers")).data);
      setKnownCustomAiProviders(list);
      return list;
    },
    staleTime: 3e4
  });
}
function useCreateAiCustomProvider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input) => unwrapApi((await integrationsApi().post("/ai/custom-providers", input)).data),
    onSuccess: (created) => {
      toast.success(`Provedor \u201C${created.name}\u201D adicionado`);
      invalidateAll(queryClient);
    },
    onError: (error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel adicionar o provedor"))
  });
}
function useUpdateAiCustomProvider(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input) => unwrapApi((await integrationsApi().patch(`/ai/custom-providers/${slug}`, input)).data),
    onSuccess: () => {
      toast.success("Provedor atualizado");
      invalidateAll(queryClient);
    },
    onError: (error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel salvar o provedor"))
  });
}
function useDeleteAiCustomProvider(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrapApi((await integrationsApi().delete(`/ai/custom-providers/${slug}`)).data),
    onSuccess: () => {
      toast.success("Provedor exclu\xEDdo");
      invalidateAll(queryClient);
    },
    onError: (error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel excluir o provedor"))
  });
}
function useAiCustomProvidersRealtime() {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name = appChannel();
    const channel = acquireChannel(name);
    const handler = () => invalidateAll(queryClient);
    channel.bind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, handler);
      releaseChannel(name);
    };
  }, [queryClient]);
}

export {
  AI_CUSTOM_PROVIDERS_KEY,
  useAiCustomProviders,
  useCreateAiCustomProvider,
  useUpdateAiCustomProvider,
  useDeleteAiCustomProvider,
  useAiCustomProvidersRealtime
};
