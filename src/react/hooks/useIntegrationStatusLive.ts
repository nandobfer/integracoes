"use client"

import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { clientRuntime, isRealtimeAvailable } from "../runtime"
import { integrationDebugChannel, INTEGRATION_STATUS_EVENT, type IntegrationId } from "../../index"
import type { IntegrationStatusEvent } from "../../core/dto"
import { applyIntegrationHealth } from "./useIntegrations"

/**
 * Status em tempo real: assina o canal privado de cada integração visível e aplica os eventos
 * `status-updated` (início → bolinha azul girando; fim → novo status) no cache do TanStack
 * Query. Sem Pusher no cliente não faz nada — o polling de `useIntegrations` cobre.
 */
export function useIntegrationStatusLive(ids: readonly IntegrationId[]): void {
    const queryClient = useQueryClient()
    // Chave estável: a lista chega como array novo a cada render.
    const key = [...ids].sort().join(",")

    useEffect(() => {
        if (!key || !isRealtimeAvailable()) return
        const channels = key.split(",") as IntegrationId[]
        const handler = (event: IntegrationStatusEvent) => {
            if (!event?.id) return
            applyIntegrationHealth(queryClient, event.id, event.health ? { ...event.health, checking: event.checking } : { checking: event.checking })
        }
        const bound = channels.map((id) => {
            const name = integrationDebugChannel(id)
            const channel = clientRuntime().realtime!.acquire(name)
            channel.bind(INTEGRATION_STATUS_EVENT, handler)
            return { name, channel }
        })
        return () => {
            for (const { name, channel } of bound) {
                channel.unbind(INTEGRATION_STATUS_EVENT, handler)
                clientRuntime().realtime!.release(name)
            }
        }
    }, [key, queryClient])
}
