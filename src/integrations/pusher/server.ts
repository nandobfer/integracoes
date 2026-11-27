import Pusher from "pusher"
import { getIntegration, getIntegrationConfig } from "../../server/config"
import { integrationDebug } from "../../server/debug"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { runtime } from "../../server/runtime"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { parsePusherUrl } from "../../core/pusher-url"
import { PUSHER_INTEGRATION_ID, type PusherClientConfig, type PusherValues } from "./index"

/**
 * Cliente Pusher do servidor, montado a partir da integração "Pusher".
 *
 * A configuração vem da integração (banco → ambiente) e o cliente é reconstruído quando a versão da
 * configuração muda — editar a tela passa a valer sem redeploy.
 */

let cached: { version: string; client: Pusher } | null = null

export class PusherNotConfiguredError extends Error {
    constructor() {
        super("Pusher não configurado: informe App ID, Key, Secret e Cluster (ou URL do host próprio) em Integrações › Pusher")
        this.name = "PusherNotConfiguredError"
    }
}

/**
 * Opções do cliente do servidor. Modo `host` (ex.: Soketi): host/porta/TLS vêm da URL; modo
 * `cluster`: Pusher na nuvem com TLS. `null` quando falta algo para o modo escolhido.
 */
export function buildPusherServerOptions(values: PusherValues): Pusher.Options | null {
    if (!values.appId || !values.key || !values.secret) return null
    const base = { appId: values.appId, key: values.key, secret: values.secret }
    if (values.mode === "host") {
        const endpoint = parsePusherUrl(values.url)
        if (!endpoint) return null
        return { ...base, host: endpoint.host, port: String(endpoint.port), useTLS: endpoint.useTLS }
    }
    if (!values.cluster) return null
    return { ...base, cluster: values.cluster, useTLS: true }
}

export async function isPusherServerConfigured(): Promise<boolean> {
    const { values } = await getIntegration<PusherValues>(PUSHER_INTEGRATION_ID)
    return buildPusherServerOptions(values) !== null
}

/** Cliente sem instrumentação de debug — usado pelo próprio debug para evitar recursão. */
export async function getRawPusherServer(): Promise<Pusher> {
    const { values, version } = await getIntegration<PusherValues>(PUSHER_INTEGRATION_ID)
    if (cached?.version === version) return cached.client
    const options = buildPusherServerOptions(values)
    if (!options) throw new PusherNotConfiguredError()
    const client = new Pusher(options)
    cached = { version, client }
    return client
}

export async function getPusherServer(): Promise<Pusher> {
    return getRawPusherServer()
}

type TriggerArgs = Parameters<Pusher["trigger"]>
type TriggerResult = Awaited<ReturnType<Pusher["trigger"]>>

/** Fachada instrumentada (debug da integração Pusher) com a API do `trigger`. */
export const pusher = {
    async trigger(...args: TriggerArgs): Promise<TriggerResult> {
        const [channel, event] = args
        const dbg = integrationDebug(PUSHER_INTEGRATION_ID)
        dbg.request(`trigger ${String(event)}`, { channel })
        try {
            const client = await getRawPusherServer()
            const response = await client.trigger(...args)
            dbg.response(`trigger ${String(event)}: HTTP ${response.status}`, { channel })
            return response
        } catch (error) {
            dbg.error(`trigger ${String(event)} falhou`, error, { channel })
            throw error
        }
    },
}

/**
 * Configuração pública do cliente (key, modo e cluster ou URL), com fallback para os valores do
 * servidor quando os campos "do cliente" estão vazios. Só envia o que vale para o modo ativo.
 * Nunca lança.
 */
export async function getPusherPublicConfig(): Promise<PusherClientConfig> {
    try {
        const values = await getIntegrationConfig<PusherValues>(PUSHER_INTEGRATION_ID)
        const key = values.clientKey || values.key
        if (values.mode === "host") return { key, mode: "host", url: values.clientUrl || values.url }
        return { key, mode: "cluster", cluster: values.clientCluster || values.cluster }
    } catch (error) {
        runtime().logger.warn({ err: error instanceof Error ? error.message : error }, "[pusher] Configuração pública indisponível")
        return {}
    }
}

/** Realtime da central (`IntegrationsServerDeps.realtime`) sobre o cliente sem instrumentação. */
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
