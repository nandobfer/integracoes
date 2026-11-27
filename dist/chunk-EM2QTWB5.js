"use client";
import {
  acquireChannel,
  apiErrorMessage,
  appChannel,
  integrationsApi,
  isRealtimeAvailable,
  releaseChannel,
  unwrapApi
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/command-code-usage/hooks/useCommandCodeUsage.ts
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { COMMAND_CODE_USAGE_QUERY_KEY, COMMAND_CODE_USAGE_UPDATED_EVENT } from "@nandobfer/integracoes/modules/integrations/ia/features/command-code-usage/constants";
function useCommandCodeUsage(query) {
  return useQuery({
    queryKey: [COMMAND_CODE_USAGE_QUERY_KEY, query],
    queryFn: async () => unwrapApi((await integrationsApi().get("/command-code/usage", { params: query })).data),
    enabled: query !== null,
    staleTime: 6e4,
    retry: false
  });
}
function useRefreshCommandCodeUsage(query) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrapApi((await integrationsApi().post("/command-code/usage/refresh", null, { params: query })).data),
    onSuccess: (dto) => queryClient.setQueryData([COMMAND_CODE_USAGE_QUERY_KEY, query], dto),
    onError: (error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar o consumo da assinatura Command Code"))
  });
}
function useCommandCodeUsageRealtime() {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name = appChannel();
    const channel = acquireChannel(name);
    const handler = () => void queryClient.invalidateQueries({ queryKey: [COMMAND_CODE_USAGE_QUERY_KEY] }, { cancelRefetch: false });
    channel.bind(COMMAND_CODE_USAGE_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(COMMAND_CODE_USAGE_UPDATED_EVENT, handler);
      releaseChannel(name);
    };
  }, [queryClient]);
}

export {
  useCommandCodeUsage,
  useRefreshCommandCodeUsage,
  useCommandCodeUsageRealtime
};
