import type { IntegrationDefinition } from "../core/definition"
import type { IntegrationRegistry } from "../core/registry"
import type { SecretBox } from "./secret-box"
import type { IntegrationServerAdapter } from "./adapter"
import type { IntegrationsPersistence } from "./persistence"

/**
 * Dependências injetadas pelo app. A biblioteca não assume banco, chave, auditoria, permissões nem
 * realtime: o app entrega cada peça em `createIntegrationsServer` (um por processo).
 */

/** Logger compatível com o Pino (`logger.warn({ err }, "mensagem")`). */
export interface IntegrationsLogger {
    info(obj: unknown, msg?: string): void
    warn(obj: unknown, msg?: string): void
    error(obj: unknown, msg?: string): void
    debug?(obj: unknown, msg?: string): void
}

export type AuditAction = "CRIAR" | "ATUALIZAR" | "EXCLUIR" | "IMPORTAR" | (string & {})

export interface AuditEntry {
    userId: string
    /** Entidade auditada (ex.: `Integracao`, `ChaveApiIA`). */
    entidade: string
    entidadeId: string
    acao: AuditAction
    antes?: Record<string, unknown>
    depois?: Record<string, unknown>
}

export interface IntegrationsRealtime {
    /** Publica um evento num canal (ex.: `private-integration-{id}`). Falha nunca derruba a operação. */
    trigger(channel: string, event: string, data: unknown): Promise<void>
    /** O realtime está configurado? Sem ele, status e debug ficam só no banco (polling). */
    isConfigured?(): Promise<boolean>
    /** Evento de tela do app (canal geral, ex.: `private-app` no Opex). */
    publishAppEvent?(event: string, data: unknown): Promise<void>
}

export interface IntegrationsActor {
    id: string
}

/** `reveal`: ver em texto claro o valor salvo de um campo privado (o app costuma exigir a mesma chave de `edit`). */
export type IntegrationAction = "view" | "edit" | "explore" | "test" | "logs" | "run" | "reveal"

/** Ação liberada a quem fez a requisição, por integração (montado uma vez por requisição). */
export type IntegrationPermissionCheck = (action: IntegrationAction, definition: IntegrationDefinition) => boolean

export interface IntegrationsServerDeps {
    registry: IntegrationRegistry
    adapters: readonly IntegrationServerAdapter[]
    /** Conecta ao banco antes de usar os modelos (ex.: `dbConnect`). */
    connect(): Promise<void>
    /**
     * Persistência da central (configurações, chaveiro, status, logs, rotinas e tokens). Sem ela, vale o
     * adaptador Mongoose da biblioteca (`mongoosePersistence` de `/mongoose`); em testes, `memoryPersistence`.
     */
    persistence?: IntegrationsPersistence
    secretBox: SecretBox
    audit(entry: AuditEntry): Promise<void>
    logger: IntegrationsLogger
    realtime?: IntegrationsRealtime
    /**
     * Quem está agindo na requisição, ou uma `Response` (401/403) para recusar. O Opex devolve o
     * dono; o Zaturno confere as chaves do perfix pela ação e pela definição.
     */
    authorize(request: Request, action: IntegrationAction, definition: IntegrationDefinition | null): Promise<IntegrationsActor | Response>
    /**
     * O que quem fez a requisição pode fazer em cada integração: a lista só traz as que têm `view` e o detalhe e a
     * lista trazem `capabilities` (o editor fica somente leitura sem `edit`; testar, logs, explorar, rodar rotina e
     * revelar segredo seguem as demais ações). Chamado depois do `authorize`, uma vez por requisição. Sem ele, tudo
     * que passou no `authorize` vale (Opex: um dono só).
     */
    permissions?(request: Request): Promise<IntegrationPermissionCheck>
    /** Subcaminho público do app (Next `basePath`), acrescentado à URL interna. */
    basePath?: string
    /** Porta do processo para a URL interna padrão (`http://127.0.0.1:<porta>`). */
    port?: string
    /** Instância atual não roda o agendador automático (ex.: prévia que divide o banco). */
    isSchedulerDisabled?(): boolean
    /**
     * Ganchos do app a cada tick de minuto do agendador (depois das rotinas). Falha de um gancho é
     * registrada com `failureMessage` e não interrompe os demais.
     */
    schedulerTickHooks?: readonly { failureMessage: string; run(now: Date): Promise<unknown> }[]
    /**
     * Executa trabalho depois de a resposta sair (ex.: `after()` do Next). Padrão: em segundo plano
     * na hora. Erros só vão para o log.
     */
    afterResponse?(task: () => Promise<void>): void
    /** Ator das gravações feitas pelo próprio sistema (padrão: `system`; no Opex, o dono `local`). */
    systemActorId?: string
    /** Validade do cache das configurações gravadas, em ms (padrão: `INTEGRATION_CACHE_TTL_MS`; `0` relê sempre). */
    configCacheTtlMs?: number
    /** Id da instância (logs e leases). */
    instanceId?: string
    /** Variáveis de ambiente (padrão: `process.env`). */
    env?: Record<string, string | undefined>
}

/**
 * Guardado em `globalThis`: o bundler do app pode duplicar o módulo entre entradas (rotas,
 * `instrumentation`), e todas precisam ver o mesmo runtime configurado uma vez por processo.
 */
const RUNTIME_KEY = Symbol.for("@nandobfer/integracoes/server-runtime")
/** Marca de que o servidor da central foi carregado no processo (o setup de testes do app usa para ligar o runtime só quando preciso). */
const LOADED_KEY = Symbol.for("@nandobfer/integracoes/server-loaded")
const store = globalThis as typeof globalThis & { [RUNTIME_KEY]?: IntegrationsServerDeps | null; [LOADED_KEY]?: boolean }

store[LOADED_KEY] = true

export function setRuntime(deps: IntegrationsServerDeps): void {
    store[RUNTIME_KEY] = deps
}

export function runtime(): IntegrationsServerDeps {
    const current = store[RUNTIME_KEY]
    if (!current) throw new Error("@nandobfer/integracoes: chame createIntegrationsServer() antes de usar a central de integrações")
    return current
}

export function hasRuntime(): boolean {
    return Boolean(store[RUNTIME_KEY])
}

export function readEnv(names: readonly string[] | undefined): string | undefined {
    const env = store[RUNTIME_KEY]?.env ?? process.env
    for (const name of names ?? []) {
        const value = env[name]?.trim()
        if (value) return value
    }
    return undefined
}
