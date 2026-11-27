import { a as IntegrationRegistry } from '../registry-Bv9WFcqU.js';
import { S as StoredIntegration, e as StoredApiKey, f as AuditAction, H as HttpMethod$1, g as IntegrationRouteContext, d as IntegrationRoute, a as IntegrationServerAdapter, T as TestEmit, I as IntegrationTester, h as InternalJobRunner, b as IntegrationsServerDeps } from '../adapter-wSD2wstm.js';
export { A as AuditEntry, E as ExplorerAuthorizer, i as IntegrationAction, j as IntegrationTestError, k as IntegrationsActor, c as IntegrationsLogger, l as IntegrationsRealtime, m as TesterContext, n as TesterResult, o as TesterWarning, p as defineIntegrationServer, q as describeFetchError, r as extendIntegrationServer, s as fail, t as hasRuntime, u as readEnv, v as runtime, w as setRuntime, x as stepSignal, y as warnResult } from '../adapter-wSD2wstm.js';
import { p as IntegrationEnvironment, o as IntegrationDefinition, P as PublicFieldDef, v as PublicFieldValue, b as CronJobConfig } from '../definition-CqogNkQ0.js';
import { S as SecretSource, I as IntegrationDetailDto, c as IntegrationListItemDto, C as CronJobStateDto, a as IntegrationHealthDto } from '../dto-Bvqb4Y2P.js';
import { ZodType, ZodError } from 'zod';
export { D as DEFAULT_SECRET_BOX_ENV, E as EncryptedSecret, a as SECRET_BOX_VERSION, S as SecretBox, b as SecretBoxDecryptError, c as SecretBoxKeyError, d as createSecretBox, i as isEncryptedSecret, r as resolveSecretBoxKey } from '../secret-box-CmUIpnom.js';
import { a as IntegrationLogLine } from '../log-format-CTL4yBIj.js';
import { I as IntegrationUpdateInput } from '../schemas-DLA-bhWK.js';
import { a as ICronJobState, d as IIntegrationStatus } from '../core-models-DCePXFrQ.js';
import 'mongoose';

/**
 * Resolvedor de configuração das integrações — SOMENTE servidor.
 *
 * Precedência por campo: valor no banco → variável de ambiente legada → default do código.
 * Segredos: valor cifrado no banco (decifrado aqui) → ambiente. Um segredo limpo explicitamente
 * (`null` no banco) NÃO cai no ambiente: limpar significa desligar.
 */
interface ResolvedIntegration<Values = Record<string, unknown>> {
    id: string;
    environment: IntegrationEnvironment;
    debugMode: boolean;
    /** Documentação Swagger (OpenAPI 3.x) cadastrada; sem fallback do ambiente. */
    swaggerUrl?: string;
    values: Values;
    /** Hash dos valores efetivos. Singletons se reconstroem quando ele muda. */
    version: string;
    /** De onde veio cada segredo — a tela mostra sem nunca devolver o valor. */
    secretSources: Record<string, SecretSource>;
    /** Segredos que existem no banco mas não puderam ser decifrados. */
    secretErrors: string[];
    stored: boolean;
}
declare function coercePublicValue(field: PublicFieldDef, raw: unknown): PublicFieldValue | undefined;
/** Valor efetivo de um campo público, com a precedência banco → env → default. */
declare function resolvePublicField(field: PublicFieldDef, stored: StoredIntegration | null): PublicFieldValue | undefined;
/** Chave principal do chaveiro (`null` sem chaveiro, sem principal ou com o id inexistente). */
declare function activeApiKeyOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId"> | null): StoredApiKey | null;
/**
 * Chaves em uso no rodízio, da mais antiga para a mais nova. Sem principal válida: `[]` (não
 * configurado). A principal sempre entra; ids que não existem mais saem; sem o campo, o rodízio é só
 * a principal.
 */
declare function selectedApiKeysOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId" | "selectedApiKeyIds"> | null): StoredApiKey[];
declare function buildResolvedIntegration<Values = Record<string, unknown>>(def: IntegrationDefinition, stored: StoredIntegration | null): ResolvedIntegration<Values>;
/**
 * Todos os campos obrigatórios preenchidos (públicos visíveis fora de card e segredos legíveis)?
 * Não diz se a conexão funciona — isso é o status do teste.
 */
declare function isIntegrationConfigured(def: Pick<IntegrationDefinition, "publicFields" | "secretFields">, resolved: Pick<ResolvedIntegration, "values" | "secretSources" | "secretErrors">): boolean;
declare function getIntegration<Values = Record<string, unknown>>(id: string): Promise<ResolvedIntegration<Values>>;
/** Documentação servida pela própria aplicação (`managedSwaggerPath`): URL interna + caminho. */
declare function managedSwaggerUrl(def: Pick<IntegrationDefinition, "managedSwaggerPath">): Promise<string | undefined>;
declare function getIntegrationConfig<Values = Record<string, unknown>>(id: string): Promise<Values>;
/** URL padrão para o servidor chamar a si mesmo: a porta do processo. */
declare function defaultInternalBaseUrl(): string;
/** Id da integração Crons (dona da URL base interna). */
declare const CRONS_INTEGRATION_ID = "crons";
/**
 * URL para o servidor chamar a si mesmo (crons e teste da API interna), já com o subcaminho público
 * (`basePath`): os chamadores só acrescentam `/api/...`. Vem do campo `internalBaseUrl` da
 * integração Crons, quando registrada.
 */
declare function getInternalBaseUrl(): Promise<string>;

/**
 * Roteador HTTP da central (Request/Response Web). O app monta um catch-all por ponto de montagem
 * (no Next: `src/app/api/integrations/[...path]/route.ts` → `handleIntegrationsRequest(req, { mount:
 * "integrations", segments })`). Rotas genéricas e rotas próprias dos adaptadores são DADOS: nenhuma
 * pasta fixa do Next é exigida.
 */
declare const DEFAULT_MOUNT = "integrations";
declare function json(body: unknown, status?: number): Response;
declare const ok: (data: unknown, extra?: Record<string, unknown>) => Response;
declare const fail: (error: string, status?: number, extra?: Record<string, unknown>) => Response;
interface HandleOptions {
    /** Ponto de montagem (padrão: `integrations`). */
    mount?: string;
    /** Segmentos depois do ponto de montagem (`params.path` do catch-all). */
    segments?: readonly string[];
}
/** Atende uma requisição da central. Responde 404 quando nenhuma rota casa. */
declare function handleIntegrationsRequest(request: Request, options?: HandleOptions): Promise<Response>;
/**
 * Handlers prontos para o catch-all do Next (`export const { GET, POST, PATCH, PUT, DELETE } =
 * nextIntegrationsHandlers("integrations")`).
 */
declare function nextIntegrationsHandlers(mount?: string): {
    GET: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    POST: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    PATCH: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    PUT: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    DELETE: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
};

/**
 * Serviços centrais injetados pelo app, com a forma que o código da central usa: banco (`dbConnect`),
 * auditoria (`recordAudit`), logger estruturado (`logger`/`loggerFor`), eventos de tela
 * (`publishAppEvent`) e o ator de sistema. Tudo delega às dependências de `createIntegrationsServer`.
 */
declare const dbConnect: () => Promise<void>;
declare const AcaoAuditoria: {
    readonly CRIAR: "CRIAR";
    readonly ATUALIZAR: "ATUALIZAR";
    readonly EXCLUIR: "EXCLUIR";
    readonly IMPORTAR: "IMPORTAR";
    readonly EXECUTAR: "EXECUTAR";
};
interface RecordAuditInput {
    userId: string;
    entidade: string;
    entidadeId: string;
    acao: AuditAction;
    antes?: Record<string, unknown>;
    depois?: Record<string, unknown>;
}
/** Registra um evento de auditoria. Nunca lança: falha de auditoria é logada e não derruba a operação. */
declare function recordAudit(input: RecordAuditInput): Promise<void>;
type LogFn = (obj: unknown, msg?: string) => void;
interface ScopedLogger {
    info: LogFn;
    warn: LogFn;
    error: LogFn;
    debug: LogFn;
}
/** Logger filho com contexto (ex.: `userId`, `integrationId`). */
declare function loggerFor(bindings: Record<string, unknown>): ScopedLogger;
/** Logger do app (o injetado). */
declare const logger: ScopedLogger;
/** Publica um evento de tela (canal geral do app). Nunca lança. */
declare function publishAppEvent(event: string, payload: Record<string, unknown>): Promise<void>;
/** Executa `task` depois de a resposta sair (`afterResponse` do app); erros só vão para o log. */
declare function runAfterResponse(label: string, task: () => Promise<unknown>): void;
/** Ator das gravações feitas pelo próprio sistema (rotinas, registros automáticos). */
declare function systemActorId(): string;
/** Erro de regra de negócio com status HTTP (respondido como `{ success: false, error, code }`). */
declare class DomainError extends Error {
    readonly status: number;
    readonly code?: string | undefined;
    readonly details?: unknown | undefined;
    constructor(status: number, message: string, code?: string | undefined, details?: unknown | undefined);
}
declare function okResponse<T>(data: T, init?: ResponseInit): Response;
declare function failResponse(status: number, error: string, code?: string, details?: unknown): Response;
declare function validationErrorResponse(error: ZodError): Response;
/** Lê e valida o corpo JSON com o schema Zod; devolve a resposta 400 pronta em caso de erro. */
declare function parseBody<T>(req: Request, schema: ZodType<T>): Promise<{
    ok: true;
    data: T;
} | {
    ok: false;
    response: Response;
}>;
/**
 * Rota de adaptador com o mesmo tratamento das rotas do app: `DomainError` vira a resposta
 * padronizada; qualquer outro erro é logado e vira 500.
 */
declare function route(method: HttpMethod$1, path: string, handler: (context: IntegrationRouteContext) => Promise<Response>, options?: Omit<IntegrationRoute, "method" | "path" | "handler">): IntegrationRoute;

/**
 * Leitura das configurações gravadas, com cache por processo. Quem salva invalida o cache da própria
 * instância na hora; as demais convergem dentro de `INTEGRATION_CACHE_TTL_MS`.
 */
declare const INTEGRATION_CACHE_TTL_MS = 30000;
declare function loadStoredIntegrations(): Promise<Map<string, StoredIntegration>>;
declare function loadStoredIntegration(id: string): Promise<StoredIntegration | null>;

declare function invalidateStoredIntegrations(): void;

interface IntegrationDebugger {
    info(message: string, data?: unknown): void;
    step(message: string, data?: unknown): void;
    request(message: string, data?: unknown): void;
    response(message: string, data?: unknown): void;
    success(message: string, data?: unknown): void;
    warn(message: string, data?: unknown): void;
    error(message: string, error?: unknown, data?: unknown): void;
}
/** Divide as linhas em lotes que cabem numa mensagem do realtime. */
declare function chunkForPusher(lines: IntegrationLogLine[], maxBytes?: number): IntegrationLogLine[][];
/** Espera os eventos de debug em andamento serem gravados (scripts, antes de desconectar do banco). */
declare function drainIntegrationDebug(): Promise<void>;
/**
 * `always`: grava mesmo com o debug desligado (logs operacionais que a tela sempre mostra, ex.: as
 * centrais de desenvolvimento do Opex).
 */
declare function integrationDebug(id: string, options?: {
    always?: boolean;
}): IntegrationDebugger;
/**
 * `fetch` instrumentado: loga requisição (método, URL, cabeçalhos mascarados) e resposta
 * (status, duração). O corpo da resposta não é lido aqui para não consumir o stream.
 */
declare function debugFetch(dbg: IntegrationDebugger, label: string, url: string, init?: RequestInit & {
    next?: {
        revalidate?: number;
    };
}, 
/** URL e corpo como devem aparecer no debug (ex.: texto do usuário mascarado); padrão: os reais. */
logged?: {
    url?: string;
    body?: string;
}): Promise<Response>;

declare function invalidateDynamicIntegrations(): void;
declare function activeRegistry(): Promise<IntegrationRegistry>;
declare function getDefinition(id: string): Promise<IntegrationDefinition | undefined>;
declare function requireDefinition(id: string): Promise<IntegrationDefinition>;
declare function serverAdapterFor(def: Pick<IntegrationDefinition, "id" | "kind">): IntegrationServerAdapter | undefined;

declare const INTEGRATION_AUDIT_ENTITY = "Integracao";
declare class IntegrationUpdateError extends Error {
    readonly status: 400 | 409;
    constructor(message: string, status?: 400 | 409);
}
/**
 * Marcação de "em andamento" vale só dentro do limite do teste (+ folga): se a instância cair
 * no meio, a bolinha não fica girando para sempre.
 */
declare const RUNNING_STALE_MS = 75000;
declare function toHealth(status: Pick<IIntegrationStatus, "status" | "latencyMs" | "message" | "checkedAt" | "source" | "runningSince"> | null | undefined, now?: number): IntegrationHealthDto;
declare function listIntegrations(): Promise<IntegrationListItemDto[]>;
declare function toCronStateDto(state: ICronJobState, now?: number): CronJobStateDto;
/**
 * Rotinas cujo `nextRunAt` precisa ser recalculado ao salvar: ativas e (novas, religadas ou
 * com agendamento alterado). Desativadas ficam de fora — recalculam ao serem religadas.
 */
declare function jobsToReschedule(previous: CronJobConfig[], next: CronJobConfig[]): CronJobConfig[];
declare function getIntegrationDetail(id: string): Promise<IntegrationDetailDto>;
/**
 * Aplica o PATCH. Segredos: `set` cifra, `clear` grava `null` (desliga, sem voltar ao ambiente),
 * ausente mantém. A auditoria registra QUAIS segredos mudaram, nunca os valores.
 */
declare function updateIntegration(id: string, input: IntegrationUpdateInput, actorId: string): Promise<IntegrationDetailDto>;
/** Ações de uma integração ao ser ativada. Falha no gancho não desfaz a ativação. */
declare function runIntegrationEnableHook(def: IntegrationDefinition, actorId: string): Promise<void>;
declare function listIntegrationLogs(id: string, options?: {
    after?: Date;
    limit?: number;
    scope?: string;
}): Promise<IntegrationLogLine[]>;

/** Tempo máximo de um teste completo, somando todas as etapas. */
declare const INTEGRATION_TEST_TIMEOUT_MS = 60000;
/** Espera antes de repetir um teste que falhou (`retries`), para uma falha passageira não virar status vermelho. */
declare const INTEGRATION_TEST_RETRY_DELAY_MS = 5000;
interface IntegrationTestResult {
    ok: boolean;
    warn?: boolean;
    latencyMs: number;
    message: string;
}
interface RunOptions {
    emit?: TestEmit;
    source: "manual" | "scheduler";
    signal?: AbortSignal;
    /** Repetições depois de uma falha (rotina periódica); o status só é gravado no fim. */
    retries?: number;
    retryDelayMs?: number;
    testers?: Partial<Record<string, IntegrationTester>>;
}
/**
 * Executa o teste de conexão de uma integração e grava o resultado como status atual.
 *
 * O mesmo caminho atende o botão "Testar conexão" (stream para o modal) e o health check
 * periódico do agendador (sem stream). Cada linha também vai para o debug da integração,
 * então quem acompanha o console da integração vê o teste acontecendo.
 */
declare function runIntegrationTest(id: string, options: RunOptions): Promise<IntegrationTestResult>;
/**
 * Health check periódico: todas as integrações (menos as desativadas), em paralelo limitado. Uma
 * falha é repetida uma vez antes de gravar o status vermelho (falha passageira não bloqueia nada).
 */
declare function runAllIntegrationHealthChecks(concurrency?: number): Promise<Record<string, IntegrationTestResult>>;

/**
 * Agendador interno dos crons.
 *
 * Um tick por minuto em CADA instância (processo Node). Para cada rotina ativa, a instância tenta
 * reivindicar atomicamente o lease no Mongo (`nextRunAt <= agora` e sem lease vigente);
 * somente quem vence executa. O `nextRunAt` já é avançado na reivindicação, então uma
 * execução lenta ou que falha não dispara de novo no minuto seguinte.
 *
 * Rotinas com intervalo em **segundos** (`{ type: "interval", seconds }`, ex.: recursos do servidor)
 * ficam fora desse tick: rodam no **tick rápido** (`runFastSchedulerTick`, a cada 10 s), com o mesmo
 * lease no Mongo, porém curto, e sem os ganchos pesados do tick de minuto.
 *
 * Numa instância com `isSchedulerDisabled()` (ex.: prévia que divide o banco com a original) o
 * agendador automático fica desligado: o tick periódico não inicia e os ticks (inclusive o sob demanda)
 * devolvem `skipped: "preview"`. Só o disparo manual ("Executar agora", `runJobNow`) roda.
 */
declare const SCHEDULER_TICK_MS = 60000;
/** Tick rápido das rotinas em segundos (o menor intervalo aceito é igual a ele). */
declare const FAST_SCHEDULER_TICK_MS = 10000;
/** Lease máximo de uma execução. Passado o prazo, outra instância pode assumir. */
declare const JOB_LEASE_MS: number;
/** Lease das rotinas em segundos: uma leitura travada não segura a rotina por 15 min. */
declare const FAST_JOB_LEASE_MS = 60000;

/** Registra (ou troca) o executor de uma rotina interna. Os adaptadores declaram os seus em `jobs`. */
declare function registerInternalJob(id: string, runner: InternalJobRunner): void;
/**
 * Instante de referência do tick para (re)calcular `nextRunAt`: 1 ms antes do minuto atual.
 * O tick roda em hh:mm:01, então calcular "a partir de agora" pularia a rotina agendada para
 * o próprio minuto (edição para 08:51 processada às 08:51:01 cairia em amanhã). Não há
 * execução dupla: quem reivindica já avança `nextRunAt` a partir do instante real.
 */
declare function tickReference(now: Date, step?: number): Date;
/**
 * Garante UM documento de estado por rotina e recalcula `nextRunAt` quando o agendamento foi
 * editado (em outra instância, ou antes de o salvamento recalcular).
 *
 * São duas operações de propósito: o upsert só cria (`$setOnInsert`) e o recálculo nunca faz
 * upsert. Um único upsert filtrando por `scheduleSignature: { $ne }` insere um documento novo
 * a cada tick quando o agendamento NÃO mudou. Corrida entre instâncias no upsert gera E11000
 * (índice único de `jobId`) — inofensivo, outra já criou.
 */
declare function syncJobState(job: CronJobConfig, now: Date): Promise<void>;
/**
 * Recalcula já o `nextRunAt` das rotinas indicadas, a partir de `now` (instante do
 * salvamento). Chamado por `updateIntegration("crons")` para que a próxima execução reflita
 * a edição na hora — sem esperar o tick — e para que uma rotina religada não dispare de
 * imediato por um `nextRunAt` antigo. Uma execução em andamento não é afetada: o lease e o
 * `finishJob` não dependem de `nextRunAt`.
 */
declare function rescheduleJobs(jobs: CronJobConfig[], now?: Date): Promise<void>;
declare class CronJobRunError extends Error {
    readonly status: 404 | 409;
    constructor(message: string, status: 404 | 409);
}
interface ManualRunResult {
    ok: boolean;
    message: string;
    durationMs: number;
}
/**
 * "Executar agora": executa uma rotina SALVA imediatamente, sem esperar o agendamento.
 *
 * Reivindica só o lease (nunca `nextRunAt`): a próxima execução agendada não muda. Com o lease
 * ocupado (execução em andamento em qualquer instância) recusa com 409. Funciona com a rotina
 * desativada e com o agendador desligado — a execução manual independe do agendamento.
 * Falha da rotina não lança: volta `ok: false` e fica gravada no estado, como no tick.
 */
declare function runJobNow(jobId: string, now?: Date): Promise<ManualRunResult>;
interface TickResult {
    skipped?: "disabled" | "preview";
    executed: string[];
}
declare function runSchedulerTick(now?: Date): Promise<TickResult>;
/**
 * Tick rápido (a cada `FAST_SCHEDULER_TICK_MS`): só as rotinas ativas com intervalo em segundos. Mesmo
 * lease do tick de minuto (no máximo uma execução entre instâncias), sem os ganchos do tick de minuto.
 */
declare function runFastSchedulerTick(now?: Date): Promise<TickResult>;
/**
 * Registra os executores das rotinas internas declaradas pelos adaptadores (`jobs`). Idempotente.
 * Chamado pelo tick periódico (`startCronScheduler`) e pelo disparo sob demanda.
 */
declare function registerBuiltInJobs(): void;
/** Inicia o tick periódico. Idempotente; chamado em `instrumentation.ts`. */
declare function startCronScheduler(): void;

/**
 * Modelo normalizado de uma especificação OpenAPI 3.x para o explorador das integrações.
 *
 * O servidor baixa e normaliza a especificação (`parser.ts`); o cliente só recebe este modelo.
 * `$ref` para `#/components/schemas/*` vira um nó `{ ref }` resolvido sob demanda em `schemas`,
 * o que torna ciclos inofensivos (a árvore expande um nível por vez).
 */
declare const HTTP_METHODS: readonly ["get", "post", "put", "patch", "delete", "head", "options"];
type HttpMethod = (typeof HTTP_METHODS)[number];
interface SchemaNode {
    /** Nome do schema em `components.schemas` — os demais campos ficam vazios. */
    ref?: string;
    /** `$ref` externo ou fora de `components.schemas`, não resolvido. */
    unresolved?: string;
    /** Referência circular cortada durante o `allOf`. */
    circular?: boolean;
    title?: string;
    type?: string;
    format?: string;
    description?: string;
    nullable?: boolean;
    enum?: unknown[];
    default?: unknown;
    example?: unknown;
    deprecated?: boolean;
    readOnly?: boolean;
    writeOnly?: boolean;
    minimum?: number;
    maximum?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    properties?: Record<string, SchemaNode>;
    required?: string[];
    items?: SchemaNode;
    additionalProperties?: SchemaNode | boolean;
    oneOf?: SchemaNode[];
    anyOf?: SchemaNode[];
}
type ParameterLocation = "path" | "query" | "header";
interface OperationParameter {
    name: string;
    in: ParameterLocation;
    required: boolean;
    description?: string;
    deprecated?: boolean;
    schema: SchemaNode;
    example?: unknown;
}
interface OperationRequestBody {
    required: boolean;
    description?: string;
    /** Tipo escolhido para envio (JSON quando existir). */
    contentType: string;
    contentTypes: string[];
    schema?: SchemaNode;
    example?: unknown;
}
interface OperationResponse {
    status: string;
    description?: string;
    contentType?: string;
    schema?: SchemaNode;
}
interface ExplorerOperation {
    /** `"POST /api/v1/x"` — único na especificação; é o que o cliente envia para executar. */
    key: string;
    operationId?: string;
    method: HttpMethod;
    path: string;
    summary?: string;
    description?: string;
    deprecated: boolean;
    tags: string[];
    parameters: OperationParameter[];
    requestBody?: OperationRequestBody;
    responses: OperationResponse[];
    /** Exige autenticação segundo `security`. */
    secured: boolean;
}
interface ExplorerTagGroup {
    name: string;
    description?: string;
    /** Chaves das operações, na ordem da especificação. */
    operations: string[];
}
interface NormalizedSpec {
    openapi: string;
    info: {
        title: string;
        version: string;
        description?: string;
    };
    servers: string[];
    tags: ExplorerTagGroup[];
    operations: ExplorerOperation[];
    schemas: Record<string, SchemaNode>;
}
/** `GET /api/integrations/[id]/openapi`. */
interface ExplorerSpecDto {
    spec: NormalizedSpec;
    /** URL de onde a especificação JSON foi lida (pode diferir da cadastrada, ex.: `/docs`). */
    specUrl: string;
    /** URL base usada nas execuções. */
    baseUrl: string | null;
    /** Resumo da autenticação injetada pelo servidor; `null` = sem adaptador. */
    auth: string | null;
    /** Credenciais do adaptador configuradas. */
    authReady: boolean;
    /** O explorador pede o token e o envia como `Authorization` (adaptador sem credencial própria). */
    clientAuthorization: boolean;
    fetchedAt: string;
}
/** Corpo de `POST /api/integrations/[id]/explore`. */
interface ExplorerExecuteInput {
    operation: string;
    path?: Record<string, string>;
    query?: Record<string, string | string[]>;
    headers?: Record<string, string>;
    /** Corpo cru (texto); o cliente já validou o JSON. */
    body?: string;
}
interface ExplorerExecuteResult {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    contentType: string | null;
    body: string;
    truncated: boolean;
    latencyMs: number;
    /** URL chamada, sem query string de credenciais (não há). */
    url: string;
}

type IntegrationId = string;

declare class ExplorerError extends Error {
    readonly status: 400 | 404 | 409 | 502 | 504;
    constructor(message: string, status?: 400 | 404 | 409 | 502 | 504);
}
declare function getExplorerSpec(id: IntegrationId, options?: {
    refresh?: boolean;
}): Promise<ExplorerSpecDto>;
declare function executeExplorerOperation(id: IntegrationId, input: ExplorerExecuteInput, actorId: string, signal?: AbortSignal): Promise<ExplorerExecuteResult>;

/**
 * Explorador: URL base das chamadas e cabeçalhos de autenticação montados SEMPRE no servidor, com
 * as credenciais da integração (`explorer` da parte de servidor do adaptador). O navegador nunca
 * recebe nenhum valor — só o resumo `authLabel` da definição.
 */
interface ResolvedExplorerTarget {
    /** URL base das execuções (sem barra final), ou `null` para seguir a especificação. */
    baseUrl: string | null;
    /** Cabeçalhos a injetar; vazio sem adaptador ou sem credencial. */
    authHeaders: Record<string, string>;
    /** Há adaptador declarado. */
    hasAdapter: boolean;
    /** Adaptador com todas as credenciais. */
    authReady: boolean;
    /** O `Authorization` do explorador é repassado (adaptador sem credencial própria). */
    clientAuthorization: boolean;
}
declare function resolveExplorerTarget(id: string, values: Record<string, unknown>): Promise<ResolvedExplorerTarget>;

/**
 * Normaliza uma especificação OpenAPI 3.0/3.1 (JSON já parseado) para o explorador.
 *
 * - `$ref` para `#/components/schemas/X` vira `{ ref: "X" }` (resolução sob demanda no cliente,
 *   ciclos inofensivos); `$ref` locais de parâmetros, corpos e respostas são resolvidos aqui.
 * - `allOf` é mesclado (propriedades e obrigatórios); `oneOf`/`anyOf` viram alternativas.
 * - Operações sem `operationId` são identificadas por `"MÉTODO /caminho"` (a chave usada na
 *   execução é sempre esta, que é única por definição).
 * - Swagger 2.0 e qualquer coisa que não seja OpenAPI 3.x são recusados com mensagem em pt-BR.
 */
declare class OpenApiSpecError extends Error {
    constructor(message: string);
}
declare function parseOpenApiSpec(input: unknown): NormalizedSpec;

interface LoadedSpec {
    spec: NormalizedSpec;
    specUrl: string;
    fetchedAt: string;
}
declare function loadOpenApiSpec(swaggerUrl: string, options?: {
    refresh?: boolean;
}): Promise<LoadedSpec>;

/**
 * Instância da central no servidor. Chame UMA vez por processo (ex.: `src/lib/integrations/runtime.ts`)
 * com as dependências do app. Devolve as funções já tipadas pelo mapa de valores do app.
 */
declare function createIntegrationsServer<ConfigMap extends Record<string, Record<string, unknown>> = Record<string, Record<string, unknown>>>(deps: IntegrationsServerDeps): {
    deps: IntegrationsServerDeps;
    registry: IntegrationRegistry;
    getIntegration: <Id extends keyof ConfigMap & string>(id: Id) => Promise<ResolvedIntegration<ConfigMap[Id]>>;
    getIntegrationConfig: <Id extends keyof ConfigMap & string>(id: Id) => Promise<ConfigMap[Id]>;
    handle: typeof handleIntegrationsRequest;
    nextHandlers: typeof nextIntegrationsHandlers;
};

export { AcaoAuditoria, AuditAction, CRONS_INTEGRATION_ID, CronJobRunError, DEFAULT_MOUNT, DomainError, ExplorerError, FAST_JOB_LEASE_MS, FAST_SCHEDULER_TICK_MS, type HandleOptions, HttpMethod$1 as HttpMethod, INTEGRATION_AUDIT_ENTITY, INTEGRATION_CACHE_TTL_MS, INTEGRATION_TEST_RETRY_DELAY_MS, INTEGRATION_TEST_TIMEOUT_MS, type IntegrationDebugger, IntegrationRoute, IntegrationRouteContext, IntegrationServerAdapter, type IntegrationTestResult, IntegrationTester, IntegrationUpdateError, IntegrationsServerDeps, InternalJobRunner, JOB_LEASE_MS, type ManualRunResult, OpenApiSpecError, RUNNING_STALE_MS, type RecordAuditInput, type ResolvedExplorerTarget, type ResolvedIntegration, SCHEDULER_TICK_MS, type ScopedLogger, StoredApiKey, StoredIntegration, TestEmit, type TickResult, activeApiKeyOf, activeRegistry, buildResolvedIntegration, chunkForPusher, coercePublicValue, createIntegrationsServer, dbConnect, debugFetch, defaultInternalBaseUrl, drainIntegrationDebug, executeExplorerOperation, failResponse, getDefinition, getExplorerSpec, getIntegration, getIntegrationConfig, getIntegrationDetail, getInternalBaseUrl, handleIntegrationsRequest, integrationDebug, invalidateDynamicIntegrations, invalidateStoredIntegrations, isIntegrationConfigured, jobsToReschedule, json, fail as jsonFail, ok as jsonOk, listIntegrationLogs, listIntegrations, loadOpenApiSpec, loadStoredIntegration, loadStoredIntegrations, logger, loggerFor, managedSwaggerUrl, nextIntegrationsHandlers, okResponse, parseBody, parseOpenApiSpec, publishAppEvent, recordAudit, registerBuiltInJobs, registerInternalJob, requireDefinition, rescheduleJobs, resolveExplorerTarget, resolvePublicField, route, runAfterResponse, runAllIntegrationHealthChecks, runFastSchedulerTick, runIntegrationEnableHook, runIntegrationTest, runJobNow, runSchedulerTick, selectedApiKeysOf, serverAdapterFor, startCronScheduler, syncJobState, systemActorId, tickReference, toCronStateDto, toHealth, updateIntegration, validationErrorResponse };
