import { p as IntegrationEnvironment, v as PublicFieldValue, o as IntegrationDefinition, b as CronJobConfig } from './definition-CqogNkQ0.js';
import { a as IntegrationRegistry } from './registry-Bv9WFcqU.js';
import { E as EncryptedSecret, S as SecretBox } from './secret-box-CmUIpnom.js';
import { I as IntegrationLogLevel } from './log-format-CTL4yBIj.js';

/** Uma chave de API nomeada do chaveiro de uma integração. O segredo fica cifrado e nunca sai do servidor. */
interface StoredApiKey {
    id: string;
    name: string;
    secret: EncryptedSecret;
    createdAt: Date;
    updatedAt: Date;
    createdBy?: string;
    /** Plano de cobrança da chave (ausente = pago por uso). */
    billing?: unknown;
}
interface StoredIntegration {
    integrationId: string;
    environment: IntegrationEnvironment;
    debugMode: boolean;
    swaggerUrl?: string | null;
    publicValues: Record<string, PublicFieldValue>;
    secretValues: Record<string, EncryptedSecret | null>;
    /** Chaveiro de chaves de API nomeadas. Ausente nas integrações sem chaveiro. */
    apiKeys?: StoredApiKey[];
    /** Chave principal do chaveiro; `null`/ausente = nenhuma (integração não configurada). */
    activeApiKeyId?: string | null;
    /** Chaves em uso no rodízio, com a principal; ausente = só a principal. Leia por `selectedApiKeysOf`. */
    selectedApiKeyIds?: string[];
    updatedAt?: Date;
    updatedBy?: string;
}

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

type TestEmit = (level: IntegrationLogLevel, message: string) => void;
interface TesterContext {
    /** Id da integração testada (adaptadores por `kind` atendem várias). */
    id: string;
    emit: TestEmit;
    signal: AbortSignal;
}
/** Resultado "acessível com restrição": o teste passa, mas o status fica amarelo (`warn`). */
interface TesterWarning {
    status: "warn";
    message: string;
}
type TesterResult = string | TesterWarning;
/**
 * Teste de conexão de uma integração. Resolve com a mensagem de sucesso (ou com
 * {@link warnResult} quando está acessível com restrição); lança com uma mensagem acionável em
 * pt-BR quando falha.
 */
type IntegrationTester = (ctx: TesterContext) => Promise<TesterResult>;
declare function warnResult(message: string): TesterWarning;
declare class IntegrationTestError extends Error {
    constructor(message: string);
}
declare function fail(message: string): never;
/** Timeout por etapa, combinado ao sinal geral do teste. */
declare function stepSignal(signal: AbortSignal, ms?: number): AbortSignal;
declare function describeFetchError(error: unknown): string;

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

export { type AuditEntry as A, type ExplorerAuthorizer as E, type HttpMethod as H, type IntegrationTester as I, type StoredIntegration as S, type TestEmit as T, type IntegrationServerAdapter as a, type IntegrationsServerDeps as b, type IntegrationsLogger as c, type IntegrationRoute as d, type StoredApiKey as e, type AuditAction as f, type IntegrationRouteContext as g, type InternalJobRunner as h, type IntegrationAction as i, IntegrationTestError as j, type IntegrationsActor as k, type IntegrationsRealtime as l, type TesterContext as m, type TesterResult as n, type TesterWarning as o, defineIntegrationServer as p, describeFetchError as q, extendIntegrationServer as r, fail as s, hasRuntime as t, readEnv as u, runtime as v, setRuntime as w, stepSignal as x, warnResult as y };
