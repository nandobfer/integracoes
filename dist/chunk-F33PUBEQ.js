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

// src/integrations/ia/features/ai/hooks/useAiApiKeys.ts
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AI_PROVIDER_KEYS_UPDATED_EVENT } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/api-keys";
var aiApiKeysKey = (provider) => [AI_QUERY_KEY, "api-keys", provider];
var base = (provider) => `/ai/providers/${provider}/keys`;
function invalidateDependents(queryClient) {
  void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY] });
  void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
}
function useAiApiKeys(provider) {
  return useQuery({
    queryKey: [AI_QUERY_KEY, "api-keys", provider],
    enabled: provider !== null,
    queryFn: async () => unwrapApi((await integrationsApi().get(base(provider))).data)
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
    onError: (error) => toast.error(apiErrorMessage(error, messages.error))
  });
}
function useCreateAiApiKey(provider) {
  return useKeysMutation(
    provider,
    async (input) => unwrapApi((await integrationsApi().post(base(provider), input)).data),
    { success: "Chave de API adicionada", error: "N\xE3o foi poss\xEDvel adicionar a chave" }
  );
}
function useUpdateAiApiKey(provider, success = "Chave de API atualizada") {
  return useKeysMutation(
    provider,
    async ({ id, input }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}`, input)).data),
    { success, error: "N\xE3o foi poss\xEDvel salvar a chave" }
  );
}
function useUpdateAiKeyBilling(provider) {
  return useKeysMutation(
    provider,
    async ({ id, billing }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}/billing`, billing)).data),
    { success: "Plano de cobran\xE7a salvo", error: "N\xE3o foi poss\xEDvel salvar o plano de cobran\xE7a" }
  );
}
function useRemoveAiApiKey(provider) {
  return useKeysMutation(
    provider,
    async (id) => unwrapApi((await integrationsApi().delete(`${base(provider)}/${id}`)).data),
    { success: "Chave de API removida", error: "N\xE3o foi poss\xEDvel remover a chave" }
  );
}
function useOptimisticKeysMutation(provider, request, optimistic, messages) {
  const queryClient = useQueryClient();
  const key = aiApiKeysKey(provider);
  return useMutation({
    mutationFn: request,
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (rows) => rows ? optimistic(rows, vars) : rows);
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error(apiErrorMessage(error, messages.error));
    },
    onSuccess: (keys, vars) => {
      queryClient.setQueryData(key, keys);
      invalidateDependents(queryClient);
      toast.success(messages.success(vars));
    }
  });
}
function useToggleAiApiKey(provider) {
  return useOptimisticKeysMutation(
    provider,
    async ({ id, selected }) => unwrapApi((await integrationsApi().patch(`${base(provider)}/${id}/selection`, { selected })).data),
    (rows, { id, selected }) => {
      const noPrimary = !rows.some((row) => row.primary);
      return rows.map((row) => row.id === id ? { ...row, active: selected, primary: row.primary || selected && noPrimary } : row);
    },
    { success: ({ selected }) => selected ? "Chave posta em uso" : "Chave tirada de uso", error: "N\xE3o foi poss\xEDvel alterar a chave em uso" }
  );
}
function useMakePrimaryAiApiKey(provider) {
  return useOptimisticKeysMutation(
    provider,
    async (id) => unwrapApi((await integrationsApi().post(`${base(provider)}/${id}/primary`)).data),
    (rows, id) => rows.map((row) => ({ ...row, primary: row.id === id, active: row.active || row.id === id })),
    { success: () => "Chave principal atualizada", error: "N\xE3o foi poss\xEDvel tornar a chave principal" }
  );
}
function useAiApiKeysRealtime(provider) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name = appChannel();
    const channel = acquireChannel(name);
    const handler = (payload) => {
      if (payload?.provider && payload.provider !== provider) return;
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

export {
  aiApiKeysKey,
  useAiApiKeys,
  useCreateAiApiKey,
  useUpdateAiApiKey,
  useUpdateAiKeyBilling,
  useRemoveAiApiKey,
  useToggleAiApiKey,
  useMakePrimaryAiApiKey,
  useAiApiKeysRealtime
};
