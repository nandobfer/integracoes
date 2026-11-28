import { type DedupeStore, type EngramindClient, type WebhookEvent } from "@engramind/client/server";
import { type IntegrationRoute, type IntegrationRouteContext, type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type BootstrapDto, type BootstrapStepStatus, type EngramindConnectionDto, type PendingWriteDto } from "./index";
export declare const BOOTSTRAP_LEASE_MS: number;
export declare const BOOTSTRAP_BUSY_MESSAGE = "Outra configura\u00E7\u00E3o autom\u00E1tica est\u00E1 em andamento (em outra inst\u00E2ncia). Tente de novo em instantes.";
export interface EngramindConnection {
    baseUrl: string;
    appToken: string;
    /** Origem pública do app, para o webhook. */
    publicAppUrl: string | null;
    webhookSecret: string | null;
    /** Tokens dos agentes pelo campo (`null` = ainda não emitido). */
    agentTokens: Record<string, string | null>;
}
export interface BootstrapStepRecord {
    id: string;
    label: string;
    status: BootstrapStepStatus;
    message: string;
    at: Date | string;
}
/** Estado da integração no app (trava da configuração automática, último resultado e ids dos tokens). */
export interface EngramindStateStore {
    read(): Promise<{
        bootstrap?: {
            ok: boolean;
            ranAt: Date | string;
            steps: BootstrapStepRecord[];
        } | null;
        pendingWrites?: {
            lastRunAt?: Date | string | null;
        } | null;
        webhookPending?: boolean | null;
    } | null>;
    acquireLease(owner: string, until: Date): Promise<boolean>;
    renewLease(owner: string, until: Date): Promise<void>;
    releaseLease(owner: string): Promise<void>;
    saveBootstrap(value: {
        ranAt: Date;
        ok: boolean;
        steps: BootstrapStepRecord[];
    }): Promise<void>;
    tokenId(stateKey: string): Promise<string | null>;
    /** Troca o id do token se ainda for `previous`; devolve se trocou. */
    swapTokenId(stateKey: string, previous: string | null, next: string): Promise<boolean>;
    setTokenId(stateKey: string, id: string): Promise<void>;
    setWebhookPending(pending: boolean): Promise<void>;
}
export interface EngramindPendingWrites {
    flush(): Promise<{
        delivered: number;
        failed: number;
        remaining: number;
    }>;
    discard(id: string): Promise<boolean>;
    summary(): Promise<{
        total: number;
        failures: PendingWriteDto[];
    }>;
}
export type EngramindRequestContext = Pick<IntegrationRouteContext, "request" | "actor">;
export interface EngramindServerOptions {
    /** Slug do app no Engramind (o token precisa ser `kind: app` dele). */
    app: string;
    /** Identidade enviada ao Engramind (`User-Agent`). */
    userAgent: string;
    state: EngramindStateStore;
    /** Passos da configuração automática, montados com as peças deste módulo (`bootstrapSteps`). */
    bootstrapSteps(): readonly BootstrapStepDef[];
    pendingWrites: EngramindPendingWrites;
    /** Saúde do contexto das memórias lido pelo app. */
    memoryContext(): Promise<EngramindConnectionDto["memoryContext"]>;
    /** Campos dos tokens dos agentes (os `agentTokens` da definição). */
    agentTokenKeys: readonly string[];
    /** Token conferido no teste e no estado (o do agente principal). */
    primaryAgent: {
        tokenKey: string;
        label: string;
        contextChannel: string;
    };
    /** Quem pode ler a rede do app (aba Memórias); recusa responde 403 com `forbiddenMessage`. */
    canReadAppUniverse(context: EngramindRequestContext): Promise<boolean>;
    forbiddenMessage: string;
    /** Rótulos legíveis dos canais (nomes do app, nunca o identificador técnico). */
    labelsFor(slugs: readonly string[]): Promise<Record<string, {
        name: string;
        description?: string | null;
    }>>;
    /** Grava (cifrados) os segredos gerados pela configuração automática. */
    writeManagedSecrets(values: Record<string, string | null>, actorId: string): Promise<void>;
    /** Origem pública quando o campo está vazio (ex.: `NEXT_PUBLIC_APP_URL`). */
    publicUrlFallback?(): string | undefined;
    webhookPath?: string;
    /** Entidade da auditoria (padrão `Engramind`). */
    auditEntity?: string;
}
export declare const messageOf: (error: unknown) => string;
/** Conexão configurada (URL base + token do app) ou `null`. */
export declare function engramindConnection(): Promise<EngramindConnection | null>;
export declare function webhookUrlOf(publicAppUrl: string): string;
/** Cliente com um token (o de app ou o de um agente), com a depuração da integração sem texto. */
export declare function engramindClientFor(baseUrl: string, token: string): EngramindClient;
export declare function engramindAppClient(): Promise<EngramindClient | null>;
/** Avisa a tela da integração (`{ type }`, sem textos nem valores). Nunca lança. */
export declare function publishEngramind(payload: {
    type: string;
    [key: string]: unknown;
}): Promise<void>;
/** Auditoria das operações da integração (entrada já sem segredos nem textos de memória). */
export declare function auditEngramind(actorId: string, operation: string, acao: "CRIAR" | "ATUALIZAR" | "EXCLUIR" | "EXECUTAR", depois?: Record<string, unknown>): Promise<void>;
export type SubscriptionMode = "inject" | "search" | "manage";
/** Assinatura idempotente: repetida igual é reaproveitada; com outro modo, é atualizada. */
export declare function ensureSubscription(client: EngramindClient, target: string, mode: SubscriptionMode, agent: string): Promise<{
    created: boolean;
    channelCreated: boolean;
}>;
/** Canal que o app criou ao assinar: nome legível e restaurado se estiver arquivado; nome com id é corrigido. */
export declare function tidyChannel(client: EngramindClient, slug: string, name: string, description: string | null, channelCreated: boolean): Promise<"created" | "restored" | "exists">;
/** O canal nasce quando o agente assina o alvo exato (`inject`); depois ganha o nome legível. */
export declare function ensureAgentChannel(client: EngramindClient, agent: string, slug: string, label: {
    name: string;
    description: string | null;
}): Promise<"created" | "restored" | "exists">;
export type BootstrapStepResult = {
    status: BootstrapStepStatus;
    message: string;
};
export interface BootstrapStepContext {
    client: EngramindClient;
    connection: EngramindConnection;
    actorId: string;
    /** Renova a trava (passos longos, ex.: um canal por registro do app). */
    renew(): Promise<void>;
}
export interface BootstrapStepDef {
    id: string;
    label: string;
    run(context: BootstrapStepContext): Promise<BootstrapStepResult>;
}
export declare class BootstrapTokenError extends Error {
}
/** Valida o token configurado: precisa ser `kind: app` do app. */
export declare function assertAppToken(client: EngramindClient): Promise<void>;
/** Agente provisionado pela configuração automática. */
export interface EngramindAgentDescriptor {
    /** Identidade curta usada para criar o agente (`app/identity` vira o slug). */
    identity: string;
    slug: string;
    name(): Promise<string>;
    description: string;
    /** Campo do segredo na integração e chave do id no estado. */
    secretKey: string;
    stateKey: string;
    scopes: readonly string[];
    /** Rótulo gravado no token emitido. */
    tokenLabel: string;
}
/** Passo "Validar o token do app". */
export declare function appTokenStep(): BootstrapStepDef;
/** Passo do agente: criado, reaproveitado ou reativado (nome e descrição atualizados). */
export declare function agentStep(id: string, label: string, agent: EngramindAgentDescriptor): BootstrapStepDef;
/**
 * Passo do token do agente: reaproveitado se ativo, válido e com os escopos; senão emitido, com troca condicional do
 * id (um token concorrente é revogado, nunca fica órfão), gravado cifrado e o anterior revogado.
 */
export declare function agentTokenStep(id: string, label: string, agent: EngramindAgentDescriptor): BootstrapStepDef;
/** Passo do webhook: segredo novo e URL do app (pulado se já está igual); marcador antes de mexer. */
export declare function webhookStep(noPublicUrlMessage?: string): BootstrapStepDef;
/**
 * Roda a configuração automática. Uma por vez em todas as instâncias: no processo, uma chamada concorrente espera a
 * que está rodando; entre instâncias, a trava (2 min, renovada a cada passo) faz a segunda execução desistir sem
 * tocar no Engramind. Cada passo é auditado e logado, sem segredos; uma falha para no passo e mantém os anteriores.
 */
export declare function runEngramindBootstrap(actorId: string): Promise<BootstrapDto>;
/** Estado da integração para a tela (sem segredos: só se cada token existe). */
export declare function getEngramindConnectionState(): Promise<EngramindConnectionDto>;
/**
 * Teste de conexão: serviço no ar (`/health/ready`), token de app do app, token do agente principal e o contexto do
 * canal dele. Sem token do agente: amarelo (rode a configuração automática).
 */
export declare const testEngramind: IntegrationTester;
/**
 * Webhook do Engramind (rota pública do app): autenticado só pela assinatura do segredo gravado na configuração
 * automática (sem assinatura válida → 401 sem corpo); evento repetido (`dedupe`) é descartado.
 */
export declare function createEngramindWebhook(input: {
    dedupe: DedupeStore;
    onEvent(event: WebhookEvent): Promise<void>;
}): (request: Request) => Promise<Response>;
/** Proxy só leitura da rede do app. `client` injetável nos testes. */
export declare function handleAppUniverseProxy(context: EngramindRequestContext, proxyOptions?: {
    client?: () => Promise<EngramindClient | null>;
}): Promise<Response>;
/** Todos os canais que o token de app alcança (paginado, com teto). */
export declare function listAppChannels(client: EngramindClient): Promise<string[]>;
/** Rótulos legíveis de todos os canais da rede do app (pelos nomes do app; nunca o id). */
export declare function appUniverseLabels(labelOptions?: {
    client?: EngramindClient | null;
}): Promise<Record<string, {
    name: string;
    description?: string | null;
}>>;
export declare const ENGRAMIND_ROUTES: readonly IntegrationRoute[];
export declare function engramindServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & EngramindServerOptions): IntegrationServerAdapter;
