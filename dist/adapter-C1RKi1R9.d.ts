import { CronJobConfig } from './modules/core/crons.js';
import { IntegrationDefinition } from './modules/core/definition.js';
import { IntegrationRegistry } from './modules/core/registry.js';
import { SecretBox } from './modules/server/secret-box.js';
import { IntegrationTester } from './modules/server/tester.js';
import { StoredIntegration } from './modules/server/store-types.js';

/**
 * Dependências injetadas pelo app. A biblioteca não assume banco, chave, auditoria, permissões nem
 * realtime: o app entrega cada peça em `createIntegrationsServer` (um por processo).
 */
/** Logger compatível com o Pino (`logger.warn({ err }, "mensagem")`). */
interface IntegrationsLogger {
    info(obj: unknown, msg?: string): void;
    warn(obj: unknown, msg?: string): void;
    error(obj: unknown, msg?: string): void;
    debug?(obj: unknown, msg?: string): void;
}
type AuditAction = "CRIAR" | "ATUALIZAR" | "EXCLUIR" | "IMPORTAR" | (string & {});
interface AuditEntry {
    userId: string;
    /** Entidade auditada (ex.: `Integracao`, `ChaveApiIA`). */
    entidade: string;
    entidadeId: string;
    acao: AuditAction;
    antes?: Record<string, unknown>;
    depois?: Record<string, unknown>;
}
interface IntegrationsRealtime {
    /** Publica um evento num canal (ex.: `private-integration-{id}`). Falha nunca derruba a operação. */
    trigger(channel: string, event: string, data: unknown): Promise<void>;
    /** O realtime está configurado? Sem ele, status e debug ficam só no banco (polling). */
    isConfigured?(): Promise<boolean>;
    /** Evento de tela do app (canal geral, ex.: `private-app` no Opex). */
    publishAppEvent?(event: string, data: unknown): Promise<void>;
}
interface IntegrationsActor {
    id: string;
}
type IntegrationAction = "view" | "edit" | "explore" | "test" | "logs" | "run";
interface IntegrationsServerDeps {
    registry: IntegrationRegistry;
    adapters: readonly IntegrationServerAdapter[];
    /** Conecta ao banco antes de usar os modelos (ex.: `dbConnect`). */
    connect(): Promise<void>;
    secretBox: SecretBox;
    audit(entry: AuditEntry): Promise<void>;
    logger: IntegrationsLogger;
    realtime?: IntegrationsRealtime;
    /**
     * Quem está agindo na requisição, ou uma `Response` (401/403) para recusar. O Opex devolve o
     * dono; o Zaturno confere as chaves do perfix pela ação e pela definição.
     */
    authorize(request: Request, action: IntegrationAction, definition: IntegrationDefinition | null): Promise<IntegrationsActor | Response>;
    /** Subcaminho público do app (Next `basePath`), acrescentado à URL interna. */
    basePath?: string;
    /** Porta do processo para a URL interna padrão (`http://127.0.0.1:<porta>`). */
    port?: string;
    /** Instância atual não roda o agendador automático (ex.: prévia que divide o banco). */
    isSchedulerDisabled?(): boolean;
    /**
     * Ganchos do app a cada tick de minuto do agendador (depois das rotinas). Falha de um gancho é
     * registrada com `failureMessage` e não interrompe os demais.
     */
    schedulerTickHooks?: readonly {
        failureMessage: string;
        run(now: Date): Promise<unknown>;
    }[];
    /**
     * Executa trabalho depois de a resposta sair (ex.: `after()` do Next). Padrão: em segundo plano
     * na hora. Erros só vão para o log.
     */
    afterResponse?(task: () => Promise<void>): void;
    /** Ator das gravações feitas pelo próprio sistema (padrão: `system`; no Opex, o dono `local`). */
    systemActorId?: string;
    /** Id da instância (logs e leases). */
    instanceId?: string;
    /** Substitui a leitura das configurações (testes): sem banco, tudo cai no ambiente. */
    loadConfigs?(): Promise<Map<string, StoredIntegration>>;
    /** Variáveis de ambiente (padrão: `process.env`). */
    env?: Record<string, string | undefined>;
}
declare function setRuntime(deps: IntegrationsServerDeps): void;
declare function runtime(): IntegrationsServerDeps;
declare function hasRuntime(): boolean;
declare function readEnv(names: readonly string[] | undefined): string | undefined;

/**
 * Contrato de adaptador — parte de SERVIDOR. Liga-se à definição pura pelo `id` (ou pelo `kind`,
 * nas integrações criadas em tempo de execução) e só declara o que é da integração: nada de página,
 * rota genérica ou validação reimplementada.
 */
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface IntegrationRouteContext {
    /** Parâmetros do caminho (`:id` → `params.id`). */
    params: Record<string, string>;
    actor: IntegrationsActor;
    request: Request;
}
/**
 * Rota própria de uma integração. `mount` é o ponto de montagem no app (padrão: `integrations`,
 * servido em `/api/integrations/<path>`); `path` aceita segmentos `:param`.
 */
interface IntegrationRoute {
    readonly method: HttpMethod;
    readonly path: string;
    readonly mount?: string;
    /** Ação conferida pelo `authorize` do app antes do handler (padrão: `view` em GET, `edit` nas demais). */
    readonly action?: IntegrationAction;
    /** A rota é autenticada só pelo próprio handler (ex.: webhook, token de sistema). */
    readonly public?: boolean;
    handler(context: IntegrationRouteContext): Promise<Response> | Response;
}
type InternalJobRunner = (job: CronJobConfig) => Promise<string | void>;
interface ExplorerAuthorizer<Values = Record<string, unknown>> {
    /** Cabeçalhos de autenticação, ou `null` se faltar credencial. */
    authorize(values: Values): Record<string, string> | null | Promise<Record<string, string> | null>;
    /** Aceita o `Authorization` informado no explorador (só para a origem do adaptador). */
    clientAuthorization?: boolean;
}
interface IntegrationServerAdapter<Values = Record<string, unknown>> {
    readonly id?: string;
    readonly kind?: string;
    readonly tester?: IntegrationTester;
    readonly explorer?: ExplorerAuthorizer<Values>;
    /** Ajusta os valores resolvidos (ex.: Crons completa as rotinas nativas que faltam). */
    resolveValues?(values: Record<string, unknown>): Record<string, unknown>;
    /** Integração ativável: chamada quando `active` passa de desligado para ligado (depois de gravar e auditar). */
    onEnable?(actorId: string): Promise<void>;
    /** Executores das rotinas internas declaradas em `cronJobs` da definição. */
    readonly jobs?: Readonly<Record<string, InternalJobRunner>>;
    readonly routes?: readonly IntegrationRoute[];
    /** Integrações-filhas criadas em tempo de execução (ex.: provedores customizados). */
    dynamicChildren?(): Promise<IntegrationDefinition[]>;
}
declare function defineIntegrationServer<Values = Record<string, unknown>>(adapter: IntegrationServerAdapter<Values>): IntegrationServerAdapter<Values>;
/** Acrescenta rotas, rotinas e ganchos a um adaptador existente (ex.: abas do GitHub no Opex), sem copiá-lo. */
declare function extendIntegrationServer<Values>(adapter: IntegrationServerAdapter<Values>, extension: Omit<IntegrationServerAdapter<Values>, "id" | "kind">): IntegrationServerAdapter<Values>;

export { type AuditAction as A, type ExplorerAuthorizer as E, type HttpMethod as H, type IntegrationServerAdapter as I, type IntegrationRoute as a, type IntegrationsServerDeps as b, type AuditEntry as c, type IntegrationAction as d, type IntegrationRouteContext as e, type IntegrationsActor as f, type IntegrationsLogger as g, type IntegrationsRealtime as h, type InternalJobRunner as i, defineIntegrationServer as j, extendIntegrationServer as k, hasRuntime as l, runtime as m, readEnv as r, setRuntime as s };
