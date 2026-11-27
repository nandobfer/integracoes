"use client";
import { useMemo } from "react";
import { integrationsApi, isRealtimeAvailable } from "../runtime.js";
import { clientDefinition } from "../provider.js";
import { integrationDebugChannel, INTEGRATION_DEBUG_EVENT } from "../../index.js";
import { useDebugLogStream } from "./useDebugLogStream.js";
function inScope(line, scope) {
    return typeof line.data === "object" && line.data !== null && line.data.scope === scope;
}
/**
 * Logs de debug de uma integração: carga inicial do Mongo (48h) + tempo real pelo Pusher
 * quando disponível. Sem Pusher (ou para a própria integração Pusher, que não se
 * retransmite), o modo é `manual` e a tela oferece "Atualizar".
 */
export function useIntegrationDebugLogs(id, options) {
    const { scope } = options;
    const realtime = isRealtimeAvailable() && (clientDefinition(id)?.streamsDebugOverPusher ?? true);
    const source = useMemo(() => ({
        key: `${id}|${scope ?? ""}`,
        fetch: async (params) => (await integrationsApi().get(`/integrations/${id}/logs`, { params: { ...params, ...(scope ? { scope } : {}) } })).data.data,
        realtime: realtime ? { channel: integrationDebugChannel(id), event: INTEGRATION_DEBUG_EVENT } : null,
        accept: scope ? (line) => inScope(line, scope) : undefined,
    }), [id, realtime, scope]);
    return useDebugLogStream(source, options);
}
