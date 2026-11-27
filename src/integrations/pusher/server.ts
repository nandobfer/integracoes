import type Pusher from "pusher"
import { getIntegrationConfig } from "../../server/config"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { getRawPusherServer, isPusherServerConfigured } from "./connection"
import { PUSHER_INTEGRATION_ID, type PusherValues } from "./index"

/** Servidor da integração Pusher: o cliente (`./connection`), o realtime da central, o teste de conexão e o adaptador. */
export { PusherNotConfiguredError, buildPusherServerOptions, getPusherPublicConfig, getPusherServer, getRawPusherServer, isPusherServerConfigured, pusher } from "./connection"

export const pusherRealtime = {
    async trigger(channel: string, event: string, data: unknown) {
        const client = await getRawPusherServer()
        await client.trigger(channel, event, data)
    },
    isConfigured: isPusherServerConfigured,
}

// Teste de conexão: GET /channels.
export const testPusher: IntegrationTester = async ({ emit }) => {
    const pusherConfig = await getIntegrationConfig<PusherValues>(PUSHER_INTEGRATION_ID)
    const target = pusherConfig.mode === "host" ? `host próprio ${pusherConfig.url ?? ""}`.trim() : `cluster ${pusherConfig.cluster}`
    emit("step", `Autenticando na API REST do Pusher (GET /channels, ${target})`)
    let client: Pusher
    try {
        client = await getRawPusherServer()
    } catch (error) {
        fail(describeFetchError(error))
    }
    const res = await client.get({ path: "/channels" }).catch((error: unknown) => fail(`Pusher recusou: ${describeFetchError(error)}`))
    if (!res.ok) fail(`Pusher respondeu HTTP ${res.status}`)
    const body = (await res.json().catch(() => ({}))) as { channels?: Record<string, unknown> }
    const count = Object.keys(body.channels ?? {}).length
    emit("success", `Pusher respondeu HTTP ${res.status}; ${count} canal(is) ocupado(s)`)
    return "Credenciais do Pusher válidas"
}

export function pusherServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> = {}): IntegrationServerAdapter {
    return defineIntegrationServer({ id: PUSHER_INTEGRATION_ID, tester: testPusher, ...extension })
}
