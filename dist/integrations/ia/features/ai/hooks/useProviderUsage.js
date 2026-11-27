"use client";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationsApi, unwrapApi } from "../../../../../react/runtime.js";
import { appChannel } from "../../../../../react/runtime.js";
import { acquireChannel, isRealtimeAvailable as isPusherClientAvailable, releaseChannel } from "../../../../../react/runtime.js";
import { AI_CONSUMPTION_UPDATED_EVENT } from "../../../ai/consumption-events.js";
import { AI_QUERY_KEY } from "./useAi.js";
/** Consumo medido de um provedor (OpenCode ou provedor direto), com atualização por Pusher. */
export function useProviderUsage(provider, query) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!isPusherClientAvailable())
            return;
        const name = appChannel();
        const channel = acquireChannel(name);
        // O payload identifica o provedor: só reconsulta quem realmente mudou.
        const refresh = (payload) => {
            if (payload?.provider && payload.provider !== provider)
                return;
            void queryClient.invalidateQueries({ queryKey: [AI_QUERY_KEY, "usage", provider] });
        };
        channel.bind(AI_CONSUMPTION_UPDATED_EVENT, refresh);
        // Cada nova assinatura (inclusive reconexão) repõe os eventos que podem ter sido perdidos.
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
        enabled: query !== null,
    });
}
