"use client";
import {
  AI_QUERY_KEY
} from "./chunk-HRKLQQMV.js";
import {
  acquireChannel,
  appChannel,
  integrationsApi,
  isRealtimeAvailable,
  releaseChannel,
  unwrapApi
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/hooks/useJevUsage.ts
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { JEV_USAGE_UPDATED_EVENT } from "@nandobfer/integracoes/modules/integrations/ia/ai/jev-usage";
var queryKey = [AI_QUERY_KEY, "usage", "jev"];
function useJevUsage(query) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name = appChannel();
    const channel = acquireChannel(name);
    const refresh = () => void queryClient.invalidateQueries({ queryKey });
    channel.bind(JEV_USAGE_UPDATED_EVENT, refresh);
    channel.bind("pusher:subscription_succeeded", refresh);
    return () => {
      channel.unbind(JEV_USAGE_UPDATED_EVENT, refresh);
      channel.unbind("pusher:subscription_succeeded", refresh);
      releaseChannel(name);
    };
  }, [queryClient]);
  return useQuery({
    queryKey: [...queryKey, query],
    queryFn: async () => unwrapApi((await integrationsApi().get("/ai/providers/jev/usage", { params: query })).data),
    enabled: query !== null
  });
}

export {
  useJevUsage
};
