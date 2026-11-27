"use client";
import {
  useDebugLogStream
} from "./chunk-5AZNWFVO.js";
import {
  clientDefinition
} from "./chunk-BKTMTSRT.js";
import {
  integrationsApi,
  isRealtimeAvailable
} from "./chunk-SYDHJBPP.js";

// src/react/hooks/useIntegrationDebugLogs.ts
import { useMemo } from "react";
import { integrationDebugChannel, INTEGRATION_DEBUG_EVENT } from "@nandobfer/integracoes/modules/index";
function inScope(line, scope) {
  return typeof line.data === "object" && line.data !== null && line.data.scope === scope;
}
function useIntegrationDebugLogs(id, options) {
  const { scope } = options;
  const realtime = isRealtimeAvailable() && (clientDefinition(id)?.streamsDebugOverPusher ?? true);
  const source = useMemo(
    () => ({
      key: `${id}|${scope ?? ""}`,
      fetch: async (params) => (await integrationsApi().get(`/integrations/${id}/logs`, { params: { ...params, ...scope ? { scope } : {} } })).data.data,
      realtime: realtime ? { channel: integrationDebugChannel(id), event: INTEGRATION_DEBUG_EVENT } : null,
      accept: scope ? (line) => inScope(line, scope) : void 0
    }),
    [id, realtime, scope]
  );
  return useDebugLogStream(source, options);
}

export {
  useIntegrationDebugLogs
};
