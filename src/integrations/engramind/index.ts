import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"
import type { PublicFieldDef, SecretFieldDef } from "../../core/fields"

/**
 * Integração "Engramind" (subpath `/engramind`) — parte PURA: a definição (URL base, URL pública, token do app,
 * segredo do webhook e um token por agente, gravados só pela configuração automática), as abas, os DTOs e a lista de
 * operações que o proxy só leitura da rede do app deixa passar. Cliente, teste, configuração automática, webhook e
 * rotas ficam em `./server`; as abas em `./react`. Os agentes, canais e rótulos são do app.
 */

export const ENGRAMIND_INTEGRATION_ID = "engramind"
/** Evento no canal `private-integration-engramind` (`{ type }`, sem textos nem valores). */
export const ENGRAMIND_UPDATED_EVENT = "engramind-updated"
/** Caminho padrão do webhook no app. */
export const ENGRAMIND_WEBHOOK_PATH = "/api/engramind/webhook"

export const ENGRAMIND_TABS = [
    { id: "geral", label: "Geral" },
    { id: "rede", label: "Rede de memórias" },
    { id: "memorias", label: "Memórias" },
] as const
export type EngramindTab = (typeof ENGRAMIND_TABS)[number]["id"]

export type BootstrapStepStatus = "ok" | "skipped" | "warn" | "error" | "pending"

export interface BootstrapStepDto {
    id: string
    label: string
    status: BootstrapStepStatus
    message: string
    at: string
}

export interface BootstrapDto {
    ok: boolean
    ranAt: string
    steps: BootstrapStepDto[]
}

export interface PendingWriteDto {
    id: string
    channel: string
    op: "upsert" | "update" | "archive"
    error: string | null
    failed: boolean
    attempts: number
}

export interface EngramindConnectionDto {
    configured: boolean
    webhookUrl: string | null
    bootstrap: BootstrapDto | null
    agentTokenConfigured: boolean
    webhookSecretConfigured: boolean
    memoryContext: { unavailable: boolean; since: string | null; lastOkAt: string | null; reason: string | null }
    pending: { total: number; lastRunAt: string | null; failures: PendingWriteDto[] }
}

/**
 * Operações do modo app que o proxy só leitura deixa passar; criar, editar, mover, arquivar ou excluir memória,
 * categorias, agentes, tokens, assinaturas, canais e webhook recebem 403 `ENGRAMIND_READ_ONLY` sem chamar o Engramind.
 */
export const APP_UNIVERSE_READ_OPERATIONS = [
    "whoami",
    "get_consumer_settings",
    "list_categories",
    "list_agents",
    "get_agent",
    "list_subscriptions",
    "list_channels",
    "get_channel",
    "channel_stats",
    "list_memories",
    "get_memory",
    "memory_history",
    "search_memories",
    "get_hints",
    "get_app",
] as const

export function appUniverseAccessOf(operation: string | null): "view" | "blocked" {
    return operation && (APP_UNIVERSE_READ_OPERATIONS as readonly string[]).includes(operation) ? "view" : "blocked"
}

/** Proxy da rede do app (rota própria da integração na central) e os rótulos legíveis dos canais. */
export const APP_UNIVERSE_PROXY_PATH = "/api/integrations/engramind/universo"
export const APP_UNIVERSE_LABELS_PATH = "/integrations/engramind/universo-rotulos"
export const MEMORIES_READ_ONLY_MESSAGE = "A aba Memórias é só para leitura: as memórias são editadas nas telas de cada agente."
export const MEMORIES_FORBIDDEN_CODE = "ENGRAMIND_MEMORIES_FORBIDDEN"

/** Um token de agente gravado pela configuração automática. */
export interface EngramindAgentTokenField {
    key: string
    label: string
}

export interface EngramindDefinitionOptions extends Partial<Omit<IntegrationDefinition, "id">> {
    /** Tokens dos agentes do app (um campo `managed` por agente). */
    agentTokens?: readonly EngramindAgentTokenField[]
    /** Textos dos campos fixos (rótulo, descrição, exemplo), para o vocabulário do app. */
    fieldTexts?: Partial<Record<"baseUrl" | "publicAppUrl" | "appToken" | "webhookSecret", Partial<Pick<PublicFieldDef, "label" | "description" | "placeholder">>>>
    /** Variáveis de ambiente legadas dos campos fixos. */
    fieldEnv?: Partial<Record<"baseUrl" | "appToken", readonly string[]>>
}

export function engramindIntegration(options: EngramindDefinitionOptions = {}): IntegrationDefinition {
    const { agentTokens = [], fieldTexts = {}, fieldEnv = {}, ...overrides } = options
    const publicFields: PublicFieldDef[] = [
        { key: "baseUrl", label: "URL base", description: "Endereço do serviço Engramind", kind: "url", placeholder: "https://engramind.exemplo.com", required: true, ...(fieldEnv.baseUrl ? { env: [...fieldEnv.baseUrl] } : {}), ...fieldTexts.baseUrl },
        { key: "publicAppUrl", label: "URL pública do app", description: `Origem usada no webhook (${ENGRAMIND_WEBHOOK_PATH})`, kind: "url", urlOriginOnly: true, placeholder: "https://app.exemplo.com", ...fieldTexts.publicAppUrl },
    ]
    const secretFields: SecretFieldDef[] = [
        { key: "appToken", label: "Token do app", description: "Token kind: app do app, emitido no Engramind", required: true, ...(fieldEnv.appToken ? { env: [...fieldEnv.appToken] } : {}), ...fieldTexts.appToken },
        { key: "webhookSecret", label: "Segredo do webhook", description: "Gravado pela configuração automática", managed: true, ...fieldTexts.webhookSecret },
        ...agentTokens.map((token): SecretFieldDef => ({ key: token.key, label: token.label, description: "Gravado pela configuração automática", managed: true })),
    ]
    return defineLibraryIntegration({ id: ENGRAMIND_INTEGRATION_ID, name: "Engramind", description: "Rede de memórias dos agentes", streamsDebugOverPusher: true, publicFields, secretFields, ...overrides })
}

/**
 * Rótulo legível de um canal na rede do app (o formato do `ChannelLabel` de `@engramind/client/react`): o título no
 * lugar da ponta do slug, a dica e, opcional, o prefixo exibido. Nunca o identificador técnico.
 */
export interface EngramindChannelLabel {
    title: string
    hint: string
    prefix?: string
}
