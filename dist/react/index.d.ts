import { e as IntegrationDefinition, C as CronJobDeclaration, f as CronJobCapabilities, I as IntegrationClientAdapter, g as IntegrationsSlots, h as IntegrationLogLine, b as IntegrationId, i as IntegrationTestEvent, j as IntegrationHealthDto, k as IntegrationDetailDto, c as IntegrationListItemDto, l as IntegrationUpdateInput, m as CronJobConfig, n as CronJobStateDto, o as IntegrationEnvironment, P as PublicFieldDef, p as PublicFieldValue, S as Schedule, q as ScheduleType, r as SecretFieldDef, s as IntegrationSecretStateDto, t as SecretAction, D as Draft, u as PublicDraft, v as IntegrationDef, a as IntegrationEditorFormProps } from '../adapter-8WtV10Bi.js';
export { d as IntegrationClientPage, w as IntegrationPageProps, x as buildIntegrationPatch, y as cardMotion, z as defineIntegrationClient, A as draftFrom, B as extendIntegrationClient } from '../adapter-8WtV10Bi.js';
import * as react from 'react';
import { ComponentType, ReactNode, RefObject, ComponentPropsWithoutRef, ComponentProps, Dispatch, SetStateAction } from 'react';
import * as _tanstack_react_query from '@tanstack/react-query';
import { QueryClient } from '@tanstack/react-query';
import * as class_variance_authority_types from 'class-variance-authority/types';
import { VariantProps } from 'class-variance-authority';
import { ISearchOptions } from '@xterm/addon-search';
export { a as CronsEditorForm, C as CronsExtraTab } from '../CronsEditorForm-CshK6CIb.js';
export { S as SECTION_PARAM, a as TAB_PARAM, T as TabAliases, c as canonicalAliasUrl, p as parseTab, u as urlWithTab, b as useIntegrationTab } from '../useIntegrationTab-BVz2HFTJ.js';
import { LucideIcon } from 'lucide-react';
import 'zod';

type IntegrationPathMatch = {
    kind: "list";
} | {
    kind: "integration";
    id: string;
    rest: string[];
} | {
    kind: "redirect";
    to: string;
};
interface IntegrationRegistry {
    readonly basePath: string;
    /** Todas as integrações ativas (inclusive filhas), na ordem do registro. */
    all(): readonly IntegrationDefinition[];
    /** Integrações "Em desenvolvimento" (só a linha informativa). */
    inDevelopment(): readonly IntegrationDefinition[];
    get(id: string): IntegrationDefinition | undefined;
    require(id: string): IntegrationDefinition;
    has(id: string): boolean;
    /** Fora da lista principal: só as que não têm `parent`. */
    topLevel(): readonly IntegrationDefinition[];
    children(parentId: string): readonly IntegrationDefinition[];
    path(id: string): string;
    hasCustomPath(id: string): boolean;
    /** Interpreta os segmentos depois da base (`/integracoes/<...slug>`). */
    match(slug: readonly string[]): IntegrationPathMatch | null;
    /** Rotinas internas declaradas pelas integrações, na ordem do registro. */
    cronJobs(): readonly CronJobDeclaration[];
    cronJobCapabilities(jobId: string): CronJobCapabilities;
    withDynamic(extra: readonly IntegrationDefinition[]): IntegrationRegistry;
}

/** Espaçamento amplo (páginas de configuração, ex.: integrações). */
declare const FORM_GRID_WIDE = "grid gap-5 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2";

/** Formatos padronizados de resposta da API (mesmos do Smart Desk + cursor). */
interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    code?: string;
    details?: unknown;
    message?: string;
}

/**
 * Dependências do lado do navegador, entregues pelo app no `IntegrationsProvider`: cliente HTTP
 * (compatível com axios, `baseURL` já apontando para a API), realtime e o prefixo dos caminhos
 * montados à mão (streams NDJSON). Ficam num singleton de módulo para que hooks e funções fora da
 * árvore (ex.: intervalo de polling) leiam a mesma configuração.
 */
interface IntegrationsHttpConfig {
    params?: Record<string, unknown> | null;
    /** Corpo de um `DELETE`. */
    data?: unknown;
    signal?: AbortSignal;
    headers?: Record<string, string>;
}
/** Subconjunto do axios usado pela central: `{ data }` com o corpo JSON. */
interface IntegrationsHttpClient {
    get<T = unknown>(url: string, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    post<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    patch<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    put<T = unknown>(url: string, body?: unknown, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
    delete<T = unknown>(url: string, config?: IntegrationsHttpConfig): Promise<{
        data: T;
    }>;
}
interface RealtimeChannelHandle {
    bind(event: string, handler: (data: never) => void): void;
    unbind(event: string, handler: (data: never) => void): void;
}
type RealtimeConnectionState = "connected" | "connecting" | "disconnected" | "unavailable";
/** Realtime do navegador (no Opex, o Pusher com contagem de referências por canal). */
interface IntegrationsRealtimeClient {
    isAvailable(): boolean;
    acquire(channel: string): RealtimeChannelHandle;
    release(channel: string): void;
    /** Estado da conexão para o indicador do console de debug. */
    useConnectionState?(): RealtimeConnectionState;
}
interface IntegrationsClientRuntime {
    api: IntegrationsHttpClient;
    /** Prefixo absoluto da API para `fetch` direto (streams), ex.: `/api` ou `/subcaminho/api`. */
    apiBasePath: string;
    realtime?: IntegrationsRealtimeClient;
    /** Canal geral do app para os eventos de tela (padrão: `private-app`). */
    appChannel?: string;
}
declare function setClientRuntime(runtime: IntegrationsClientRuntime): void;
declare function clientRuntime(): IntegrationsClientRuntime;
/** Cliente HTTP da central (o do app). */
declare const integrationsApi: () => IntegrationsHttpClient;
/** Caminho absoluto da API (`/api/integrations/x` com o subcaminho do app). */
declare function apiUrl(path: string): string;
declare function isRealtimeAvailable(): boolean;
/** Mensagem de erro da API (corpo `{ error }`, padrão do axios ou do `fetch`), com fallback. */
declare function apiErrorMessage(error: unknown, fallback?: string): string;
/** Canal geral do app (eventos de tela, ex.: chaves de API e consumo). */
declare function appChannel(): string;
declare function acquireChannel(channel: string): RealtimeChannelHandle;
declare function releaseChannel(channel: string): void;
/** Dados de uma resposta `ApiResponse` (lança com a mensagem do servidor quando falhou). */
declare function unwrapApi<T>(response: ApiResponse<T>): T;

interface TextareaProps extends react.ComponentProps<"textarea"> {
    /** Repassado ao `Textarea` do app quando ele troca a peça (ex.: `false` desliga o modo Vim do Opex). */
    vim?: boolean;
}

interface IntegrationsUiOverrides {
    /** Campo de texto longo (ex.: o do app com modo Vim). */
    Textarea?: ComponentType<TextareaProps>;
}
interface IntegrationsContextValue {
    registry: IntegrationRegistry;
    clients: readonly IntegrationClientAdapter[];
    slots: IntegrationsSlots;
    ui: IntegrationsUiOverrides;
}
interface IntegrationsProviderProps {
    registry: IntegrationRegistry;
    clients?: readonly IntegrationClientAdapter[];
    /** Cliente HTTP do app, com `baseURL` na API (no Opex, o axios com `baseURL: "/api"`). */
    api: IntegrationsHttpClient;
    /** Prefixo absoluto da API para `fetch` direto (padrão: `/api`). */
    apiBasePath?: string;
    realtime?: IntegrationsRealtimeClient;
    /** Canal geral do app para os eventos de tela (padrão: `private-app`). */
    appChannel?: string;
    slots?: IntegrationsSlots;
    ui?: IntegrationsUiOverrides;
    children: ReactNode;
}
declare function rememberDefinition(def: IntegrationDefinition): void;
/** Definição pelo id: a do registro do app ou a recebida da API. */
declare function clientDefinition(id: string): IntegrationDefinition | undefined;
declare function IntegrationsProvider({ registry, clients, api, apiBasePath, realtime, appChannel, slots, ui, children }: IntegrationsProviderProps): react.JSX.Element;
declare function useIntegrationsContext(): IntegrationsContextValue;
/** Overrides de UI sem exigir o provider (componentes da biblioteca usados fora da central). */
declare function useIntegrationsUi(): IntegrationsUiOverrides;
declare function useIntegrationsRegistry(): IntegrationRegistry;
/** Adaptador de cliente da integração (pelo `id`, depois pelo `kind`). */
declare function useClientAdapter(def: Pick<IntegrationDefinition, "id" | "kind"> | undefined): IntegrationClientAdapter | undefined;

type DebugStreamMode = "realtime" | "manual";
interface DebugLogStreamSource {
    /** Busca as linhas gravadas: a carga inicial (`after` vazio) ou as novas desde a última. */
    fetch: (params: {
        after?: string;
        limit: number;
    }) => Promise<IntegrationLogLine[]>;
    /** Canal privado e evento do tempo real (`{ entries }`); `null` = só "Atualizar". */
    realtime: {
        channel: string;
        event: string;
    } | null;
    /** Filtro das linhas que chegam pelo tempo real (ex.: escopo). */
    accept?: (line: IntegrationLogLine) => boolean;
    /** Muda quando a fonte muda (refaz a carga). */
    key: string;
}
/**
 * Logs de debug de qualquer fonte (integrações, plugins): carga inicial do banco, "Atualizar" pelo
 * que chegou desde a última linha e tempo real pelo Pusher quando disponível. Linhas repetidas
 * (mesma data, instância, nível e texto) são descartadas.
 */
declare function useDebugLogStream(source: DebugLogStreamSource, options: {
    enabled: boolean;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
}): {
    mode: DebugStreamMode;
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    reload: () => Promise<void>;
};

/**
 * Logs de debug de uma integração: carga inicial do Mongo (48h) + tempo real pelo Pusher
 * quando disponível. Sem Pusher (ou para a própria integração Pusher, que não se
 * retransmite), o modo é `manual` e a tela oferece "Atualizar".
 */
declare function useIntegrationDebugLogs(id: IntegrationId, options: {
    enabled: boolean;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
    scope?: string;
}): {
    mode: DebugStreamMode;
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    reload: () => Promise<void>;
};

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

declare const explorerSpecKey: (id: IntegrationId, swaggerUrl: string | null) => readonly ["integrations", "openapi", string, string | null];
/** Especificação normalizada; a chave inclui a URL para trocar de documentação sem cache velho. */
declare function useExplorerSpec(id: IntegrationId, swaggerUrl: string | null, enabled: boolean): {
    reload: () => Promise<ExplorerSpecDto>;
    data: ExplorerSpecDto;
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: true;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<ExplorerSpecDto, Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    reload: () => Promise<ExplorerSpecDto>;
    data: ExplorerSpecDto;
    error: null;
    isError: false;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: false;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<ExplorerSpecDto, Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    reload: () => Promise<ExplorerSpecDto>;
    data: undefined;
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: true;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<ExplorerSpecDto, Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    reload: () => Promise<ExplorerSpecDto>;
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoading: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<ExplorerSpecDto, Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    reload: () => Promise<ExplorerSpecDto>;
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isLoading: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<ExplorerSpecDto, Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    reload: () => Promise<ExplorerSpecDto>;
    data: ExplorerSpecDto;
    isError: false;
    error: null;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: true;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<ExplorerSpecDto, Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
};
declare function useExecuteOperation(id: IntegrationId): _tanstack_react_query.UseMutationResult<ExplorerExecuteResult, Error, ExplorerExecuteInput, unknown>;

/**
 * Status em tempo real: assina o canal privado de cada integração visível e aplica os eventos
 * `status-updated` (início → bolinha azul girando; fim → novo status) no cache do TanStack
 * Query. Sem Pusher no cliente não faz nada — o polling de `useIntegrations` cobre.
 */
declare function useIntegrationStatusLive(ids: readonly IntegrationId[]): void;

type TestStreamState = "idle" | "running" | "ok" | "error";
/** Converte um corpo NDJSON parcial em eventos, devolvendo o resto incompleto. */
declare function parseNdjsonChunk<T = IntegrationTestEvent>(buffer: string): {
    events: T[];
    rest: string;
};
/**
 * Executa `POST /api/integrations/[id]/test` e entrega cada evento assim que chega, para o
 * modal anexar linhas ao terminal em tempo real.
 */
declare function useIntegrationTestStream(id: IntegrationId, onEvent: (event: IntegrationTestEvent) => void): {
    state: TestStreamState;
    start: () => Promise<void>;
    cancel: () => void;
};

declare const INTEGRATIONS_QUERY_KEY = "integrations";
declare const integrationsListKey: readonly ["integrations", "list"];
declare const integrationDetailKey: (id: IntegrationId) => readonly ["integrations", "detail", string];
/** Com Pusher o status chega por evento; o polling fica só como rede de segurança. */
declare const STATUS_POLL_REALTIME_MS = 60000;
/** Sem Pusher, o polling é o único canal de atualização do status. */
declare const STATUS_POLL_FALLBACK_MS = 15000;
declare function statusPollInterval(): number;
/** Mensagem de erro da API em pt-BR, com fallback. */
declare function integrationErrorMessage(error: unknown, fallback: string): string;
/**
 * Aplica um status novo (ou parcial, ex.: só `checking`) no cache da lista e do detalhe, sem
 * nova requisição. Ignora resultados mais antigos que o já exibido.
 */
declare function applyIntegrationHealth(queryClient: QueryClient, id: IntegrationId, patch: Partial<IntegrationHealthDto>): void;
declare function useIntegrations(): _tanstack_react_query.UseQueryResult<IntegrationListItemDto[], Error>;
declare function useIntegration(id: IntegrationId): _tanstack_react_query.UseQueryResult<IntegrationDetailDto, Error>;
declare function useUpdateIntegration(id: IntegrationId): _tanstack_react_query.UseMutationResult<IntegrationDetailDto, Error, IntegrationUpdateInput, unknown>;
interface CronJobRunResult {
    ok: boolean;
    message: string;
    durationMs: number;
}
/** "Executar agora" de uma rotina salva dos Crons. Atualiza o estado das rotinas ao terminar. */
declare function useRunCronJob(integrationId?: IntegrationId): _tanstack_react_query.UseMutationResult<CronJobRunResult, Error, string, unknown>;
/** Nome da integração: da definição (registro do app ou recebida da API) ou da lista em cache. */
declare function useIntegrationName(id: IntegrationId): string;

/** Seletor da área de conteúdo do dashboard (o `<motion.main>` do `DashboardShell`). */
declare const DASHBOARD_CONTENT_SELECTOR = "[data-dashboard-content]";
declare const MAXIMIZE_ENTER: {
    readonly duration: 0.22;
    readonly ease: "easeOut";
};
declare const MAXIMIZE_EXIT: {
    readonly duration: 0.16;
    readonly ease: "easeIn";
};
/** Camada do elemento maximizado (acima do conteúdo da página, abaixo de popovers e modais). */
declare const MAXIMIZED_Z_INDEX = 10;
interface FrameRect {
    top: number;
    left: number;
    width: number;
    height: number;
}
/**
 * Cabeçalho do celular (OPE-168), por cima do topo da área de conteúdo: o elemento maximizado começa
 * abaixo dele, para o cabeçalho não cobrir a barra do painel (com o botão de restaurar).
 */
declare const APP_HEADER_SELECTOR = "[data-app-header]";
/** Retângulo visível da área de conteúdo (abaixo do cabeçalho do celular), ou da janela quando fora do dashboard. */
declare function dashboardContentRect(doc?: Document): FrameRect;
/** Marca do elemento atualmente maximizado — restaurar só anima quem estava maximizado. */
declare const MAXIMIZED_ATTR = "data-maximized";
/**
 * Posiciona `el` exatamente sobre `rect` (coordenadas da janela) com `position: fixed`.
 *
 * Um ancestral com `transform` vira o containing block do `fixed` (ex.: o `<main>` durante a
 * animação de rota). Por isso posiciona em 0,0, mede onde o elemento realmente ficou e compensa
 * o deslocamento.
 *
 * A transição CSS do elemento é desligada: com uma transição ativa (ex.: classes `duration-*`,
 * com `transition-property: all`), a medição leria a posição ANTIGA e a compensação jogaria o
 * elemento para o lugar errado. As animações de entrada/saída são do framer-motion (opacidade/escala).
 */
declare function applyFrame(el: HTMLElement, rect: FrameRect): void;
/**
 * Maximiza o PRÓPRIO elemento sobre a área de conteúdo do dashboard, sem remontá-lo (o terminal
 * xterm mantém logs, busca e destaques). Sidebar e tickers continuam visíveis. Acompanha resize
 * da janela e do `<main>` (sidebar abrindo/fechando). Entrada e saída animadas com framer-motion
 * (fade + leve escala), imediatas com `prefers-reduced-motion`.
 */
declare function useMaximizedFrame(frameRef: RefObject<HTMLElement | null>, maximized: boolean): void;

/**
 * Consulta de mídia reativa. Antes da primeira medição (SSR) devolve `false`, como o
 * `getServerSnapshot` exige; sem `matchMedia` no ambiente (jsdom de teste) também devolve `false`.
 */
declare function useMediaQuery(query: string): boolean;
/** Consulta de celular: abaixo de `md` (768px). */
declare const MOBILE_MEDIA_QUERY = "(max-width: 767px)";
/**
 * Celular (`< md`). A tela de Tarefas troca a tabela por cards compactos aqui — por isso a
 * apresentação é escolhida em JS (só a ativa monta) e não apenas por classes responsivas.
 */
declare function useIsMobile(): boolean;

/** Ancestral rolável mais próximo (no dashboard, o `<main>` do `DashboardShell`). */
declare function findScrollParent(element: HTMLElement | null): HTMLElement | null;
/** Altura visível do contêiner rolável descontando o padding vertical dele. */
declare function visibleContentHeight(container: HTMLElement): number;
/**
 * Altura exata da área visível do contêiner rolável que envolve `ref` — acompanha resize da
 * janela e a entrada/saída dos tickers (via `ResizeObserver`). `undefined` até medir.
 */
declare function useScrollViewportHeight(ref: RefObject<HTMLElement | null>, enabled?: boolean): number | undefined;
/**
 * Altura para um bloco preencher a área visível do contêiner rolável a partir do seu próprio topo.
 * A medida é estável (não muda com a rolagem) e nunca fica abaixo de `minHeight`, para o conteúdo
 * não colapsar quando o cabeçalho/filtros acima forem altos — nesse caso a própria página rola.
 * Acompanha o resize da janela e mudanças de altura do que está acima (via `ResizeObserver`).
 */
declare function useFillViewportHeight(ref: RefObject<HTMLElement | null>, enabled?: boolean, minHeight?: number): number | undefined;

/**
 * Integrações da lista principal (`/integracoes` e o submenu da sidebar), na ordem da API, com o
 * status ao vivo. Integrações-filhas (provedores de IA) ficam fora: aparecem só dentro da página da mãe.
 */
declare function useTopLevelIntegrations(): {
    integrations: IntegrationListItemDto[];
    data: IntegrationListItemDto[];
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: true;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    integrations: IntegrationListItemDto[];
    data: IntegrationListItemDto[];
    error: null;
    isError: false;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: false;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    integrations: IntegrationListItemDto[];
    data: undefined;
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: true;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    integrations: IntegrationListItemDto[];
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoading: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    integrations: IntegrationListItemDto[];
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isLoading: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    integrations: IntegrationListItemDto[];
    data: IntegrationListItemDto[];
    isError: false;
    error: null;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: true;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
};

interface CronJobExtraFieldsProps {
    job: CronJobConfig;
    onChange: (patch: Partial<CronJobConfig>) => void;
    disabled?: boolean;
}
/** Campos próprios de algumas rotinas internas, pelas capacidades declaradas: escopo e dias sem interação. */
declare function CronJobExtraFields({ job, onChange, disabled }: CronJobExtraFieldsProps): react.JSX.Element;
/** Limita os dias à faixa aceita (vazio ou inválido = mínimo). */
declare function clampRetentionDays(text: string): number;

interface CronJobsEditorProps {
    value: CronJobConfig[];
    onChange: (value: CronJobConfig[]) => void;
    states?: CronJobStateDto[];
    disabled?: boolean;
    /** Rotinas como estão salvas: "Executar agora" roda a versão salva, então exige rotina sem alterações. */
    savedJobs?: CronJobConfig[];
    /** `integrations.crons.run`. */
    canRun?: boolean;
    /** Rotinas que não aparecem (integração dona desativada); a edição preserva as escondidas. */
    hiddenJobIds?: ReadonlySet<string>;
}
/** Motivo para "Executar agora" estar indisponível, ou `null` quando pode executar. */
declare function runNowBlockReason(job: CronJobConfig, savedJobs: CronJobConfig[], canRun: boolean, running: boolean): string | null;
/**
 * Lista das rotinas do agendador. Rotinas HTTP chamam uma rota da própria aplicação; rotinas
 * internas (ex.: verificação de status) só têm agendamento e podem ser desativadas.
 *
 * Cada rotina nasce **recolhida** — cabeçalho com nome, "Executar agora" e o switch de status, além
 * da linha com a próxima e a última execução. Ao expandir, aparecem os campos de configuração. A
 * busca filtra a exibição sem mexer no rascunho: editar/excluir agem sobre a rotina original.
 */
declare function CronJobsEditor({ value, onChange, states, disabled, savedJobs, canRun, hiddenJobIds }: CronJobsEditorProps): react.JSX.Element;

declare const buttonVariants: (props?: ({
    variant?: "default" | "link" | "outline" | "destructive" | "secondary" | "ghost" | null | undefined;
    size?: "default" | "sm" | "lg" | "icon" | null | undefined;
} & class_variance_authority_types.ClassProp) | undefined) => string;
interface ButtonProps extends react.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}
declare const Button: react.ForwardRefExoticComponent<ButtonProps & react.RefAttributes<HTMLButtonElement>>;

type DebugConsoleCloseButtonProps = Omit<ComponentPropsWithoutRef<typeof Button>, "children">;
/**
 * "Fechar" (X) da barra do console de logs, compartilhado pela janela de logs e pela coluna de
 * debug do formulário. Repassa ref e props ao botão, então funciona dentro de `DialogClose asChild`.
 */
declare const DebugConsoleCloseButton: react.ForwardRefExoticComponent<DebugConsoleCloseButtonProps & react.RefAttributes<HTMLButtonElement>>;

type SearchDirection = "next" | "previous";
/** Resultado da busca: `index` base 0 (-1 = acima do limite de destaques ou sem seleção). */
interface ConsoleSearchResults {
    index: number;
    count: number;
}
interface IntegrationConsoleHandle {
    /** Anexa linhas já formatadas (podem conter cores ANSI). */
    writeLines(lines: string[]): void;
    /** Anexa texto cru (sem quebra de linha no fim): trechos de um log que chega aos poucos. */
    write(text: string): void;
    clear(): void;
    /** Busca `term` (sem diferenciar maiúsculas) e rola até a ocorrência. `false` = nada encontrado. */
    search(term: string, direction: SearchDirection): boolean;
    /** Remove destaques e encerra a busca ativa. */
    clearSearch(): void;
}
interface IntegrationConsoleProps {
    className?: string;
    /** Linha mostrada enquanto nada foi escrito. */
    placeholder?: string;
    /** Contagem/posição da busca, sempre que mudar. */
    onSearchResults?: (results: ConsoleSearchResults) => void;
    /** Linhas mantidas no buffer (padrão 5000). */
    scrollback?: number;
    /** Rótulo acessível (padrão "Console da integração"). */
    ariaLabel?: string;
}
/** Máximo de ocorrências destacadas (padrão do addon). Acima disso o índice vem como -1. */
declare const SEARCH_HIGHLIGHT_LIMIT = 1000;
/** Destaques da busca. O addon exige cores `#RRGGBB`. */
declare const SEARCH_OPTIONS: ISearchOptions;
/**
 * Terminal somente leitura (xterm.js) para logs de teste e de debug das integrações.
 *
 * Carregado apenas no navegador: o import do xterm acontece dentro do efeito. Linhas que
 * chegam antes de o terminal abrir ficam em fila e são escritas assim que ele monta.
 *
 * Busca (`@xterm/addon-search`): procura no buffer do terminal (até o `scrollback`), sem
 * filtrar linhas; destaca todas as ocorrências e a atual. Com busca ativa, linhas novas
 * recalculam destaques e contagem mantendo a ocorrência atual (`incremental`).
 */
declare const IntegrationConsole: react.ForwardRefExoticComponent<IntegrationConsoleProps & react.RefAttributes<IntegrationConsoleHandle>>;

/**
 * Terminal de logs de debug compartilhado (integrações e plugins): a barra (título, tempo real,
 * ações extras, Atualizar, Maximizar e as ações do pai), a busca e o terminal. Os dados vêm do hook
 * da fonte (`useIntegrationDebugLogs`, `usePluginDebugLogs`), que escreve no terminal por
 * `useDebugTerminal().onLines`.
 */
interface DebugTerminal {
    consoleRef: React.RefObject<IntegrationConsoleHandle | null>;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
    searchResults: ConsoleSearchResults | null;
    setSearchResults: (results: ConsoleSearchResults | null) => void;
    search: (term: string, direction: SearchDirection) => void;
    clearSearch: () => void;
}
/** Estado do terminal: escreve as linhas com o rótulo da fonte e controla a busca. */
declare function useDebugTerminal(tag: string): DebugTerminal;
interface DebugLogConsoleProps {
    terminal: DebugTerminal;
    logs: {
        mode: DebugStreamMode;
        loading: boolean;
        error: string | null;
        refresh: () => void | Promise<void>;
    };
    title: ReactNode;
    description?: ReactNode;
    /** Botões antes do Atualizar (ex.: Testar conexão da integração). */
    extraActions?: ReactNode;
    /** Ações após o Atualizar (ex.: Fechar do modal). */
    actions?: ReactNode;
    className?: string;
    consoleClassName?: string;
    maximized?: boolean;
    /** Sem ele, o botão Maximizar não aparece. */
    onMaximizedChange?: (maximized: boolean) => void;
    placeholder?: string;
}
declare function DebugLogConsole({ terminal, logs, title, description, extraActions, actions, className, consoleClassName, maximized, onMaximizedChange, placeholder }: DebugLogConsoleProps): react.JSX.Element;

/**
 * Modal de logs de debug (integrações e plugins). O X absoluto do `DialogContent` do core (sempre o
 * último filho) é ocultado; o Fechar próprio entra na barra do terminal via `DialogClose`. Esc: com
 * texto na busca, limpa a busca; senão, fecha.
 */
declare function DebugLogsDialog({ openKey, onOpenChange, children }: {
    openKey: string | null;
    onOpenChange: (open: boolean) => void;
    children: ReactNode;
}): react.JSX.Element;

interface DebugLogsPanelProps {
    visible: boolean;
    debugHeight?: number | null;
    logsCardRef?: RefObject<HTMLDivElement | null>;
    /** `id` do painel, alvo do `aria-controls` do botão do título. */
    panelId: string;
    testId?: string;
    /** O terminal (`IntegrationDebugConsole`, `PluginDebugConsole`). */
    children: ReactNode;
}
/**
 * Coluna lateral de logs (integrações e plugins), aberta pelo botão de debug do título, fixa na área
 * visível. O `aside` fica na grade como placeholder; maximizar redimensiona só o Card.
 */
declare function DebugLogsPanel({ visible, debugHeight, logsCardRef, panelId, testId, children }: DebugLogsPanelProps): react.JSX.Element;

interface DebugSearchBarProps {
    /** Busca e rola até a ocorrência (delegado ao terminal). */
    onSearch: (term: string, direction: SearchDirection) => void;
    onClear: () => void;
    /** `null` enquanto nenhuma busca foi feita. */
    results: ConsoleSearchResults | null;
    highlightLimit: number;
}
/**
 * `true` quando o Esc veio do campo de busca com texto — esse Esc é da busca (limpar), e quem
 * escuta o Esc antes do React (ex.: Radix Dialog, em captura) deve ignorá-lo.
 */
declare function isSearchEscape(event: Pick<Event, "target">): boolean;
/** Texto do contador: "5/11", "0/0" ou "1000+" quando passa do limite de destaques. */
declare function formatSearchCounter(results: ConsoleSearchResults | null, highlightLimit: number): string;
/**
 * Busca nos logs do terminal. Não filtra linhas: Enter procura a próxima ocorrência
 * (Shift+Enter, a anterior), rola até ela e destaca todas. Setas navegam; Esc limpa.
 * Sem diferenciar maiúsculas de minúsculas.
 */
declare function DebugSearchBar({ onSearch, onClear, results, highlightLimit }: DebugSearchBarProps): react.JSX.Element;

/** Botão de debug do título (integrações e plugins): abre/fecha a coluna de logs. */
declare function DebugToggleIconButton({ visible, open, onToggle, panelId, className }: {
    visible?: boolean;
    open: boolean;
    onToggle: () => void;
    panelId: string;
    className?: string;
}): react.JSX.Element;

interface IconActionProps extends Omit<ComponentProps<typeof Button>, "children" | "size"> {
    /** Texto do tooltip e do `aria-label`. */
    label: string;
    icon: ReactNode;
}
/** Botão somente-ícone com tooltip e rótulo acessível. */
declare function IconAction({ label, icon, className, variant, ...props }: IconActionProps): react.JSX.Element;

/** Integração com o diálogo de teste ou de debug aberto. */
declare function useIntegrationActionDialogs(): {
    testing: string | null;
    debugging: string | null;
    openTest: react.Dispatch<react.SetStateAction<string | null>>;
    openDebug: react.Dispatch<react.SetStateAction<string | null>>;
    closeTest: () => void;
    closeDebug: () => void;
};
type IntegrationActionDialogsState = ReturnType<typeof useIntegrationActionDialogs>;
/** Diálogos "Testar conexão" e "Logs de debug" (lista de `/integracoes` e submenu da sidebar). */
declare function IntegrationActionDialogs({ state }: {
    state: IntegrationActionDialogsState;
}): react.JSX.Element;

declare const CHECKING_LABEL = "Verificando conex\u00E3o...";
declare function IntegrationStatusDot({ health }: {
    health: IntegrationHealthDto;
}): react.JSX.Element;
declare function EnvironmentBadge({ environment }: {
    environment: IntegrationEnvironment;
}): react.JSX.Element;

declare function RealtimeIndicator({ mode }: {
    mode: DebugStreamMode;
}): react.JSX.Element;

interface IntegrationDebugConsoleProps {
    integrationId: IntegrationId;
    /** Título à esquerda da barra (uma linha); os controles ficam à direita, alinhados a ele. */
    title: ReactNode;
    /** Texto auxiliar em linha própria, abaixo da barra. */
    description?: ReactNode;
    /** Ações extras após o Atualizar (ex.: Fechar do modal). */
    actions?: ReactNode;
    className?: string;
    consoleClassName?: string;
    /** Estado de maximização (controlado pelo pai, que sabe qual elemento maximizar). */
    maximized?: boolean;
    /** Sem ele, o botão Maximizar não aparece. */
    onMaximizedChange?: (maximized: boolean) => void;
    /** Mostra só as linhas deste escopo (`data.scope`, ex.: uma central de desenvolvimento). */
    scope?: string;
    /** Teste próprio no lugar do teste de conexão da integração (as linhas chegam pelo log). */
    onTest?: () => Promise<unknown>;
}
/** Espera a gravação em lote dos últimos eventos de debug antes de buscar sem Pusher. */
declare const TEST_REFRESH_DELAY_MS = 800;
/**
 * Terminal com os logs de debug da integração (`DebugLogConsole` + a fonte da integração). Barra
 * superior: título à esquerda; à direita, o indicador de tempo real, Testar conexão e Atualizar
 * (busca os eventos gravados desde o último recebido — funciona com ou sem Pusher).
 *
 * O teste roda no próprio terminal, sem modal: com o debug ligado, cada etapa do teste já é
 * gravada como evento de debug (`[teste] ...`), então as linhas chegam pelo mesmo fluxo dos
 * demais eventos. Os eventos do stream são ignorados aqui para não duplicar; ao terminar,
 * busca o que faltar (sem Pusher é a única via).
 */
declare function IntegrationDebugConsole({ integrationId, title, description, actions, className, consoleClassName, maximized, onMaximizedChange, scope, onTest }: IntegrationDebugConsoleProps): react.JSX.Element;

interface IntegrationDebugDialogProps {
    integrationId: IntegrationId | null;
    onOpenChange: (open: boolean) => void;
}
/**
 * Barra: título à esquerda; "Tempo real" → Testar → Atualizar → Fechar à direita, no mesmo
 * alinhamento (modal compartilhado `DebugLogsDialog`). Sem Maximizar (só no formulário da integração).
 */
declare function IntegrationDebugDialog({ integrationId, onOpenChange }: IntegrationDebugDialogProps): react.JSX.Element;

declare function IntegrationDetailPage({ id }: {
    id: IntegrationId;
}): react.JSX.Element;

declare const DEBUG_DISABLED_REASON = "Ative o modo debug na integra\u00E7\u00E3o para acompanhar os logs";
interface IntegrationRowActionsProps {
    integration: Pick<IntegrationListItemDto, "debugMode">;
    onTest: () => void;
    onDebug: () => void;
    size?: "default" | "sm";
}
/** "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). */
declare function IntegrationRowActions({ integration, onTest, onDebug, size }: IntegrationRowActionsProps): react.JSX.Element;

/**
 * Lista das integrações. Cada linha é um card clicável (o próprio link navega para a página da
 * integração), com os botões "Testar conexão" e "Logs de debug" fora do link. Mesmo desenho do card
 * dos provedores de IA (`AiProvidersTab`).
 */
declare function IntegrationList(): react.JSX.Element;

interface IntegrationTestDialogProps {
    integrationId: IntegrationId | null;
    onOpenChange: (open: boolean) => void;
}
/** Linha de terminal para um evento do stream do teste. */
declare function formatTestEvent(integrationId: IntegrationId, event: IntegrationTestEvent, name?: string): string;
declare function IntegrationTestDialog({ integrationId, onOpenChange }: IntegrationTestDialogProps): react.JSX.Element;

/**
 * Central inteira a partir do registro: a lista (`/integracoes`), a página de cada integração e as
 * páginas próprias declaradas pelos adaptadores (`pages`). O app monta UMA página catch-all
 * (`/integracoes/[[...slug]]`) e, no servidor, resolve redirecionamentos e 404 com `registry.match`.
 */
declare function IntegrationsCentral({ slug }: {
    slug: readonly string[];
}): react.JSX.Element;

interface PublicFieldProps {
    field: PublicFieldDef;
    value: PublicFieldValue | "";
    onChange: (value: PublicFieldValue | "") => void;
    disabled?: boolean;
}
/** Campo público do formulário de integração, desenhado conforme o `kind` do catálogo. */
declare function PublicField({ field, value, onChange, disabled }: PublicFieldProps): react.JSX.Element;

interface ScheduleEditorProps {
    value: Schedule;
    onChange: (value: Schedule) => void;
    disabled?: boolean;
    /**
     * Regra extra do destino (ex.: o cron UTC do Engramind, OPE-117): a mensagem aparece no lugar da
     * descrição, como os erros do próprio agendamento. As Rotinas não passam (sem restrição a mais).
     */
    validate?: (value: Schedule) => string | null;
    /** Oferece a unidade "segundos" no intervalo (só Integrações › Crons; mínimo de 10 s). */
    allowSeconds?: boolean;
}
type IntervalUnit = "seconds" | "minutes" | "hours";
/** Unidade em que o intervalo é exibido: segundos, horas (múltiplo de 60 min) ou minutos. */
declare function intervalUnitOf(value: Schedule): IntervalUnit;
/** Monta o intervalo a partir da quantidade e da unidade (segundos com o mínimo do tick rápido). */
declare function buildInterval(amount: number, unit: IntervalUnit): Schedule;
/** Troca de tipo preservando o horário já escolhido, quando houver. */
declare function switchScheduleType(current: Schedule, type: ScheduleType): Schedule;
/** Controle da linha de agendamento: ocupa a largura disponível, dividida com os vizinhos. */
declare const CONTROL = "w-full min-w-0 sm:flex-1";
/** Editor amigável de agendamento — sem expressão cron. Horários em Brasília. */
declare function ScheduleEditor({ value, onChange, disabled, validate, allowSeconds }: ScheduleEditorProps): react.JSX.Element;

interface SecretFieldProps {
    field: SecretFieldDef;
    state: IntegrationSecretStateDto;
    action: SecretAction | undefined;
    onChange: (action: SecretAction | undefined) => void;
    disabled?: boolean;
    encryptionAvailable: boolean;
}
/**
 * Campo privado somente-escrita: o valor salvo nunca volta ao navegador. O administrador
 * pode apenas substituir (novo valor) ou limpar; "Desfazer" volta a manter o atual.
 */
declare function SecretField({ field, state, action, onChange, disabled, encryptionAvailable }: SecretFieldProps): react.JSX.Element;

interface SegmentedFieldProps {
    field: PublicFieldDef;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}
/**
 * Campo `segmented`: opções em botões lado a lado (grupo de rádio acessível). O destaque da
 * opção ativa entra com fade/escala — sem `layoutId`, que já deixou esta página em branco.
 */
declare function SegmentedField({ field, value, onChange, disabled }: SegmentedFieldProps): react.JSX.Element;

interface SwaggerDocsFieldProps {
    value: string;
    onChange: (value: string) => void;
    savedUrl: string | null;
    /** Há alterações não salvas no formulário. */
    dirty: boolean;
    canExplore: boolean;
    disabled?: boolean;
    /** Documentação servida pelo próprio app: URL automática, somente leitura. */
    managed?: boolean;
    onExplore: () => void;
}
declare const MANAGED_SWAGGER_DESCRIPTION = "Gerada e servida pelo pr\u00F3prio app a partir do c\u00F3digo; n\u00E3o pode ser alterada. Entregue a terceiros a p\u00E1gina /api/docs.";
/** Motivo de o botão Explorar estar desabilitado, ou `null` quando pode explorar. */
declare function exploreBlockedReason({ savedUrl, dirty, canExplore, }: Pick<SwaggerDocsFieldProps, "savedUrl" | "dirty" | "canExplore">): string | null;
/** Campo "Documentação Swagger (OpenAPI)" com o botão Explorar. */
declare function SwaggerDocsField({ value, onChange, savedUrl, dirty, canExplore, disabled, managed, onExplore }: SwaggerDocsFieldProps): react.JSX.Element;

/** 32 bytes aleatórios em hexadecimal (64 caracteres) — mesmo formato de `openssl rand -hex 32`. */
declare function generateApiToken(): string;
interface TokenFieldProps {
    field: PublicFieldDef;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    /** Token atualmente salvo — gerar um novo exige confirmação só quando ele existe. */
    hasSavedValue: boolean;
}
/**
 * Token visível (entregue a clientes) com ações Copiar e Gerar novo token. O novo token só
 * passa a valer ao salvar o formulário.
 */
declare function TokenField({ field, value, onChange, disabled, hasSavedValue }: TokenFieldProps): react.JSX.Element;

/** Estado "maximizado" do painel de logs: moldura sobre `[data-dashboard-content]` e Esc para restaurar. */
/** `active`: coluna de logs aberta ao lado do formulário. */
declare function useLogsMaximized(active: boolean): {
    logsCardRef: react.RefObject<HTMLDivElement | null>;
    logsMaximized: boolean;
    setLogsMaximized: react.Dispatch<react.SetStateAction<boolean>>;
};

interface ApiDocsCardProps {
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    dirty: boolean;
    readOnly?: boolean;
    onExplore: () => void;
}
/** Card "Documentação da API": URL do Swagger e entrada para o explorador. */
declare function ApiDocsCard({ data, draft, setDraft, dirty, readOnly, onExplore }: ApiDocsCardProps): react.JSX.Element;

interface CronJobsCardProps {
    field: PublicFieldDef;
    data: IntegrationDetailDto;
    publicValues: PublicDraft;
    setPublic: (key: string, value: PublicFieldValue | "") => void;
    readOnly?: boolean;
    canRun: boolean;
    /** Rotinas de integrações desativadas: ficam fora da lista (continuam salvas). */
    hiddenJobIds?: ReadonlySet<string>;
}
/** Card das rotinas agendadas (campo `cron-jobs`). */
declare function CronJobsCard({ field, data, publicValues, setPublic, readOnly, canRun, hiddenJobIds }: CronJobsCardProps): react.JSX.Element;

/** Botão do título que abre/fecha os logs do modo debug (só com o modo debug salvo). */
declare function DebugToggleButton(): react.JSX.Element;

interface DetailActionsProps {
    dirty: boolean;
    pending: boolean;
    onUndo: () => void;
}
/** Rodapé do formulário: desfazer e salvar. */
declare function DetailActions({ dirty, pending, onUndo }: DetailActionsProps): react.JSX.Element;

interface DetailHeaderProps {
    def: IntegrationDef;
    data: IntegrationDetailDto;
    hasAnySecret: boolean;
}
/** Cabeçalho (voltar, nome, status, última alteração, botão dos logs de debug à direita) e aviso de chave de criptografia ausente. */
declare function DetailHeader({ def, data, hasAnySecret }: DetailHeaderProps): react.JSX.Element;

/** Formulário de configuração da integração (coluna da esquerda). */
declare function EditorForm(props: IntegrationEditorFormProps): react.JSX.Element;

interface ExplorerPaneProps {
    id: IntegrationId;
    integrationName: string;
    swaggerUrl: string;
    onBack: () => void;
}
/** Explorador da API, que substitui o formulário na coluna da esquerda. */
declare function ExplorerPane({ id, integrationName, swaggerUrl, onBack }: ExplorerPaneProps): react.JSX.Element;

interface GeneralCardProps {
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    readOnly?: boolean;
}
/** Card "Geral": ambiente e modo debug. */
declare function GeneralCard({ draft, setDraft, readOnly }: GeneralCardProps): react.JSX.Element;

declare function IntegrationEditor({ id, data }: {
    id: IntegrationId;
    data: IntegrationDetailDto;
}): react.JSX.Element;

interface LogsPanelProps {
    id: IntegrationId;
    visible: boolean;
    debugHeight: number | null | undefined;
    logsCardRef: RefObject<HTMLDivElement | null>;
    maximized: boolean;
    onMaximizedChange: (maximized: boolean) => void;
    onClose: () => void;
    /** `id` do painel, alvo do `aria-controls` do botão do título. */
    panelId: string;
}
/** Painel lateral de logs da integração (modo debug), sobre o `DebugLogsPanel` compartilhado. */
declare function LogsPanel({ id, visible, debugHeight, logsCardRef, maximized, onMaximizedChange, onClose, panelId }: LogsPanelProps): react.JSX.Element;

interface PublicFieldsCardProps {
    fields: readonly PublicFieldDef[];
    data: IntegrationDetailDto;
    publicValues: PublicDraft;
    setPublic: (key: string, value: PublicFieldValue | "") => void;
    readOnly?: boolean;
}
/**
 * Card "Campos públicos": campos em texto simples (tokens com campo próprio). Campos com
 * `visibleWhen` só aparecem quando a condição vale no rascunho; o valor escondido é preservado.
 */
declare function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly }: PublicFieldsCardProps): react.JSX.Element;

interface SecretFieldsCardProps {
    fields: readonly SecretFieldDef[];
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    readOnly?: boolean;
}
/** Card "Campos privados": segredos criptografados no servidor. */
declare function SecretFieldsCard({ fields, data, draft, setDraft, readOnly }: SecretFieldsCardProps): react.JSX.Element;

/**
 * Abaixo de `xl` não há espaço para a coluna de debug ao lado do formulário: o botão do título
 * abre os logs na janela (`IntegrationDebugDialog`), a mesma da lista de integrações.
 */
declare const DEBUG_DIALOG_MEDIA_QUERY = "(max-width: 1279px)";
interface IntegrationDebugToggle {
    /** Modo debug salvo na integração (`data.debugMode`): sem ele, o botão não aparece. */
    available: boolean;
    open: boolean;
    toggle: () => void;
    /** `id` da coluna de logs, para o `aria-controls` do botão. */
    panelId: string;
}
declare const IntegrationDebugToggleProvider: react.Provider<IntegrationDebugToggle | null>;
/** Liga/desliga da visualização dos logs; `null` fora do editor da integração. */
declare function useIntegrationDebugToggle(): IntegrationDebugToggle | null;

/**
 * Abas com estado **local** (não vão à URL), com o mesmo formato de retorno de
 * `useIntegrationTab` para reusar `IntegrationTabs` (troca animada e "Descartar alterações?").
 *
 * Use quando a página já reserva `?aba` para outro nível de abas — é o caso da aba
 * "Desenvolvimento agêntico" (`AgenticTab`), que tem abas internas dentro de `AiEditorForm`.
 * A troca de aba com alterações não salvas abre a confirmação (`pendingTab` até confirmar).
 */
declare function useLocalTabs<T extends string>(fallback: T, hasChanges: boolean, discard: () => void): {
    tab: T;
    requestTab: (next: T) => void;
    pendingTab: T | null;
    confirmDiscard: () => void;
    cancelDiscard: () => void;
};

interface IntegrationTabDef<T extends string> {
    id: T;
    label: string;
    icon: LucideIcon;
    /** Contador discreto ao lado do rótulo (ex.: vínculos, pessoas sem correspondência). */
    badge?: number | null;
}
interface IntegrationTabsProps<T extends string> {
    tabs: readonly IntegrationTabDef<T>[];
    active: T;
    onSelect: (tab: T) => void;
    /** Aba pedida enquanto há alterações não salvas (abre a confirmação). */
    pendingTab: T | null;
    onConfirmDiscard: () => void;
    onCancelDiscard: () => void;
    label: string;
    children: ReactNode;
}
/** Abas da página de uma integração, com troca animada e confirmação de descarte. */
declare function IntegrationTabs<T extends string>({ tabs, active, onSelect, pendingTab, onConfirmDiscard, onCancelDiscard, label, children }: IntegrationTabsProps<T>): react.JSX.Element;

/**
 * Token informado no explorador quando o adaptador não injeta credencial (API interna): vai como
 * `Authorization: Bearer …` só nas chamadas desta tela e nunca é salvo.
 */
declare function ClientTokenField({ value, onChange }: {
    value: string;
    onChange: (value: string) => void;
}): react.JSX.Element;

interface IntegrationExplorerProps {
    id: IntegrationId;
    integrationName: string;
    swaggerUrl: string;
    onBack: () => void;
}
/** Filtra operações por caminho, resumo, operationId ou método. */
declare function filterOperations(operations: ExplorerOperation[], search: string): ExplorerOperation[];
/**
 * Explorador da documentação Swagger (OpenAPI 3.x) da integração: operações agrupadas por tag,
 * schemas e execução com as credenciais do servidor. Substitui o formulário na coluna da
 * esquerda; o debug continua à direita e recebe as linhas `[explorar]`.
 */
declare function IntegrationExplorer({ id, integrationName, swaggerUrl, onBack }: IntegrationExplorerProps): react.JSX.Element;

declare function MethodBadge({ method, className }: {
    method: HttpMethod;
    className?: string;
}): react.JSX.Element;
/** Cor do status HTTP da resposta. */
declare function statusTone(status: number): string;

interface OperationPanelProps {
    operation: ExplorerOperation;
    schemas: NormalizedSpec["schemas"];
    integrationName: string;
    onOpenSchema: (name: string) => void;
    execute: (input: {
        operation: string;
        path: Record<string, string>;
        query: Record<string, string>;
        headers: Record<string, string>;
        body?: string;
    }) => Promise<ExplorerExecuteResult>;
    /** Execução bloqueada (ex.: sem URL base) — o motivo aparece no botão. */
    blockedReason?: string;
}
declare function prettyBody(body: string, contentType: string | null): string;
/**
 * Detalhe de uma operação: descrição, formulário de parâmetros gerado pelo schema, editor do
 * corpo (JSON com exemplo) e execução — com confirmação para métodos que alteram dados.
 */
declare function OperationPanel({ operation, schemas, integrationName, onOpenSchema, execute, blockedReason }: OperationPanelProps): react.JSX.Element;

interface SchemaTreeProps {
    node: SchemaNode | undefined;
    schemas: NormalizedSpec["schemas"];
    /** Navega para um schema nomeado (aba Schemas). */
    onOpenRef?: (name: string) => void;
    /** Profundidade inicial expandida. */
    defaultDepth?: number;
}
/** Árvore de um schema (tipo, obrigatórios, enum, formato, descrição), expandindo `$ref` sob demanda. */
declare function SchemaTree({ node, schemas, onOpenRef, defaultDepth }: SchemaTreeProps): react.JSX.Element;

export { APP_HEADER_SELECTOR, ApiDocsCard, CHECKING_LABEL, CONTROL, ClientTokenField, type ConsoleSearchResults, CronJobExtraFields, type CronJobRunResult, CronJobsCard, CronJobsEditor, DASHBOARD_CONTENT_SELECTOR, DEBUG_DIALOG_MEDIA_QUERY, DEBUG_DISABLED_REASON, DebugConsoleCloseButton, DebugLogConsole, type DebugLogConsoleProps, type DebugLogStreamSource, DebugLogsDialog, DebugLogsPanel, DebugSearchBar, type DebugStreamMode, type DebugTerminal, DebugToggleButton, DebugToggleIconButton, DetailActions, DetailHeader, Draft, EditorForm, EnvironmentBadge, ExplorerPane, FORM_GRID_WIDE as FIELD_GRID, type FrameRect, GeneralCard, INTEGRATIONS_QUERY_KEY, IconAction, IntegrationActionDialogs, IntegrationClientAdapter, IntegrationConsole, type IntegrationConsoleHandle, IntegrationDebugConsole, IntegrationDebugDialog, type IntegrationDebugToggle, IntegrationDebugToggleProvider, IntegrationDetailPage, IntegrationEditor, IntegrationEditorFormProps, IntegrationExplorer, IntegrationList, IntegrationRowActions, IntegrationStatusDot, type IntegrationTabDef, IntegrationTabs, IntegrationTestDialog, IntegrationsCentral, type IntegrationsClientRuntime, type IntegrationsContextValue, type IntegrationsHttpClient, type IntegrationsHttpConfig, IntegrationsProvider, type IntegrationsProviderProps, type IntegrationsRealtimeClient, IntegrationsSlots, type IntegrationsUiOverrides, LogsPanel, MANAGED_SWAGGER_DESCRIPTION, MAXIMIZED_ATTR, MAXIMIZED_Z_INDEX, MAXIMIZE_ENTER, MAXIMIZE_EXIT, MOBILE_MEDIA_QUERY, MethodBadge, OperationPanel, PublicDraft, PublicField, PublicFieldsCard, type RealtimeChannelHandle, type RealtimeConnectionState, RealtimeIndicator, SEARCH_HIGHLIGHT_LIMIT, SEARCH_OPTIONS, STATUS_POLL_FALLBACK_MS, STATUS_POLL_REALTIME_MS, ScheduleEditor, SchemaTree, type SearchDirection, SecretField, SecretFieldsCard, SegmentedField, SwaggerDocsField, TEST_REFRESH_DELAY_MS, type TestStreamState, TokenField, acquireChannel, apiErrorMessage, apiUrl, appChannel, applyFrame, applyIntegrationHealth, buildInterval, clampRetentionDays, clientDefinition, clientRuntime, dashboardContentRect, exploreBlockedReason, explorerSpecKey, filterOperations, findScrollParent, formatSearchCounter, formatTestEvent, generateApiToken, integrationDetailKey, integrationErrorMessage, integrationsApi, integrationsListKey, intervalUnitOf, isRealtimeAvailable, isSearchEscape, parseNdjsonChunk, prettyBody, releaseChannel, rememberDefinition, runNowBlockReason, setClientRuntime, statusPollInterval, statusTone, switchScheduleType, unwrapApi, useClientAdapter, useDebugLogStream, useDebugTerminal, useExecuteOperation, useExplorerSpec, useFillViewportHeight, useIntegration, useIntegrationActionDialogs, useIntegrationDebugLogs, useIntegrationDebugToggle, useIntegrationName, useIntegrationStatusLive, useIntegrationTestStream, useIntegrations, useIntegrationsContext, useIntegrationsRegistry, useIntegrationsUi, useIsMobile, useLocalTabs, useLogsMaximized, useMaximizedFrame, useMediaQuery, useRunCronJob, useScrollViewportHeight, useTopLevelIntegrations, useUpdateIntegration, visibleContentHeight };
