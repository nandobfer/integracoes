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

// src/integrations/ia/features/opencode-quota/hooks/useOpencodeGoUsage.ts
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { OPENCODE_GO_USAGE_QUERY_KEY, OPENCODE_GO_USAGE_UPDATED_EVENT } from "@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/go-constants";
function useOpencodeGoUsage(query) {
  return useQuery({
    queryKey: [OPENCODE_GO_USAGE_QUERY_KEY, query],
    queryFn: async () => unwrapApi((await integrationsApi().get("/opencode/quota/go", { params: query })).data),
    enabled: query !== null,
    staleTime: 6e4,
    retry: false
  });
}
function useRefreshOpencodeGoUsage(query) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrapApi((await integrationsApi().post("/opencode/quota/go/refresh", null, { params: query })).data),
    onSuccess: (dto) => queryClient.setQueryData([OPENCODE_GO_USAGE_QUERY_KEY, query], dto),
    onError: (error) => toast.error(apiErrorMessage(error, "N\xE3o foi poss\xEDvel atualizar o consumo da assinatura OpenCode Go"))
  });
}
function useOpencodeGoUsageRealtime() {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name = appChannel();
    const channel = acquireChannel(name);
    const handler = () => void queryClient.invalidateQueries({ queryKey: [OPENCODE_GO_USAGE_QUERY_KEY] }, { cancelRefetch: false });
    channel.bind(OPENCODE_GO_USAGE_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(OPENCODE_GO_USAGE_UPDATED_EVENT, handler);
      releaseChannel(name);
    };
  }, [queryClient]);
}

export {
  useOpencodeGoUsage,
  useRefreshOpencodeGoUsage,
  useOpencodeGoUsageRealtime
};
