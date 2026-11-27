import { defineIntegration, type IntegrationDefinition } from "../../core/definition"
import type { FieldOption } from "../../core/fields"

/** Integração Pusher (ou servidor próprio compatível, ex.: Soketi): eventos em tempo real das telas. */

export const PUSHER_INTEGRATION_ID = "pusher"

/** `cluster`: Pusher na nuvem. `host`: servidor próprio compatível (ex.: Soketi) por URL. */
export type PusherMode = "cluster" | "host"

export const PUSHER_MODE_OPTIONS = [
    { value: "cluster", label: "Cluster Pusher" },
    { value: "host", label: "Host próprio" },
] as const satisfies readonly FieldOption[]

export interface PusherValues {
    /** `cluster` (Pusher na nuvem) ou `host` (servidor próprio, ex.: Soketi). */
    mode: string
    appId?: string
    key?: string
    cluster: string
    url?: string
    clientKey?: string
    clientCluster?: string
    clientUrl?: string
    secret?: string
    [key: string]: unknown
}

/** Configuração pública do navegador (key, modo e cluster ou URL). */
export interface PusherClientConfig {
    key?: string
    /** `host`: servidor próprio (ex.: Soketi) pela `url`; ausente ou `cluster`: Pusher na nuvem. */
    mode?: string
    cluster?: string
    url?: string
}

export function pusherIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineIntegration({
        id: PUSHER_INTEGRATION_ID,
        name: "Pusher",
        description: "Eventos em tempo real para as telas do app",
        defaultEnvironment: "externo",
        streamsDebugOverPusher: false,
        publicFields: [
            {
                key: "mode",
                label: "Conexão",
                description: "Cluster do Pusher na nuvem ou servidor próprio compatível (ex.: Soketi)",
                kind: "segmented",
                options: PUSHER_MODE_OPTIONS,
                env: ["PUSHER_MODE"],
                defaultValue: "cluster",
                required: true,
            },
            { key: "appId", label: "App ID", kind: "text", env: ["PUSHER_APP_ID"], required: true },
            { key: "key", label: "Key", kind: "text", env: ["PUSHER_KEY"], required: true },
            {
                key: "cluster",
                label: "Cluster",
                kind: "text",
                env: ["PUSHER_CLUSTER"],
                defaultValue: "sa1",
                required: true,
                visibleWhen: { field: "mode", equals: "cluster" },
            },
            {
                key: "url",
                label: "URL do servidor",
                description: "Usada pelo servidor do app para publicar eventos",
                kind: "url",
                env: ["PUSHER_URL"],
                placeholder: "http://soketi:6001",
                required: true,
                urlOriginOnly: true,
                visibleWhen: { field: "mode", equals: "host" },
            },
            { key: "clientKey", label: "Key pública do cliente", description: "Vazio usa a mesma Key do servidor", kind: "text", env: ["NEXT_PUBLIC_PUSHER_KEY"] },
            {
                key: "clientCluster",
                label: "Cluster público do cliente",
                description: "Vazio usa o mesmo cluster do servidor",
                kind: "text",
                env: ["NEXT_PUBLIC_PUSHER_CLUSTER"],
                visibleWhen: { field: "mode", equals: "cluster" },
            },
            {
                key: "clientUrl",
                label: "URL pública do cliente",
                description:
                    "Usada pelo navegador; vazio usa a URL do servidor. Vários endereços separados por vírgula (ex.: IP e domínio): vale o de mesmo host da página. Aceita caminho de proxy",
                kind: "url",
                env: ["NEXT_PUBLIC_PUSHER_URL"],
                placeholder: "ws://192.168.0.64:6001, wss://dominio.com.br/prefixo/soketi",
                pusherClientUrls: true,
                visibleWhen: { field: "mode", equals: "host" },
            },
        ],
        secretFields: [{ key: "secret", label: "Secret", env: ["PUSHER_SECRET"], required: true }],
        ...overrides,
    })
}

export * from "../../core/pusher-url"
