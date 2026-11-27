"use client";
import {
  AI_QUERY_KEY
} from "./chunk-D47UUBFR.js";
import {
  acquireChannel,
  appChannel,
  integrationsApi,
  isRealtimeAvailable,
  releaseChannel,
  unwrapApi
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/hooks/useProviderUsage.ts
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AI_CONSUMPTION_UPDATED_EVENT } from "@nandobfer/integracoes/modules/integrations/ia/ai/consumption-events";
function useProviderUsage(provider, query) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name = appChannel();
    const channel = acquireChannel(name);
    const refresh = (payload) => {
      if (payload?.provider && payload.provider !== provider) return;
      void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY, "usage", provider] });
    };
    channel.bind(AI_CONSUMPTION_UPDATED_EVENT, refresh);
    channel.bind("pusher:subscription_succeeded", refresh);
    return () => {
      channel.unbind(AI_CONSUMPTION_UPDATED_EVENT, refresh);
      channel.unbind("pusher:subscription_succeeded", refresh);
      releaseChannel(name);
    };
  }, [queryClient, provider]);
  return useQuery({
    queryKey: [AI_QUERY_KEY, "usage", provider, query],
    queryFn: async () => unwrapApi((await integrationsApi().get(`/ai/providers/${provider}/usage`, { params: query })).data),
    enabled: query !== null
  });
}

export {
  useProviderUsage
};
