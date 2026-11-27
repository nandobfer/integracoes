"use client";

// src/integrations/pusher/react.ts
import { parsePusherClientUrls, pickPusherClientEndpoint } from "@nandobfer/integracoes/modules/core/pusher-url";
function buildPusherClientOptions(config, authEndpoint, page = typeof window === "undefined" ? void 0 : window.location) {
  if (!config.key) return null;
  if (config.mode === "host") {
    const endpoint = pickPusherClientEndpoint(parsePusherClientUrls(config.url) ?? [], page);
    if (!endpoint) return null;
    return {
      cluster: "",
      wsHost: endpoint.host,
      wsPort: endpoint.port,
      wssPort: endpoint.port,
      ...endpoint.path ? { wsPath: endpoint.path } : {},
      forceTLS: endpoint.useTLS,
      enabledTransports: ["ws", "wss"],
      disableStats: true,
      authEndpoint
    };
  }
  if (!config.cluster) return null;
  return { cluster: config.cluster, authEndpoint };
}
export {
  buildPusherClientOptions
};
