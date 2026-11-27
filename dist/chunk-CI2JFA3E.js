"use client";
import {
  applyIntegrationHealth
} from "./chunk-G3VHPUDQ.js";
import {
  clientRuntime,
  isRealtimeAvailable
} from "./chunk-SYDHJBPP.js";

// src/react/hooks/useIntegrationStatusLive.ts
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { integrationDebugChannel, INTEGRATION_STATUS_EVENT } from "@nandobfer/integracoes/modules/index";
function useIntegrationStatusLive(ids) {
  const queryClient = useQueryClient();
  const key = [...ids].sort().join(",");
  useEffect(() => {
    if (!key || !isRealtimeAvailable()) return;
    const channels = key.split(",");
    const handler = (event) => {
      if (!event?.id) return;
      applyIntegrationHealth(queryClient, event.id, event.health ? { ...event.health, checking: event.checking } : { checking: event.checking });
    };
    const bound = channels.map((id) => {
      const name = integrationDebugChannel(id);
      const channel = clientRuntime().realtime.acquire(name);
      channel.bind(INTEGRATION_STATUS_EVENT, handler);
      return { name, channel };
    });
    return () => {
      for (const { name, channel } of bound) {
        channel.unbind(INTEGRATION_STATUS_EVENT, handler);
        clientRuntime().realtime.release(name);
      }
    };
  }, [key, queryClient]);
}

export {
  useIntegrationStatusLive
};
