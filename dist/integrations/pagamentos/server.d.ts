import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import type { PaymentGateway, PaymentWebhookCodec } from "./gateway";
import { type BillingEventDto, type BillingEventResult, type PaymentsStatusDto } from "./index";
import type { DeliveryHeaders, GatewayMode, NormalizedEvent, PaymentGatewayId } from "./types";
/**
 * Servidor dos Pagamentos: o ponto ÚNICO de resolução do gateway (gateway, modo e chave do modo da integração), o
 * adapter de cada provedor (hoje o AbacatePay), o teste de conexão, o registro do webhook (segredo gerado aqui, nunca
 * digitado nem devolvido) e a entrada do webhook, processada dentro da própria requisição — falha responde 500 e o
 * gateway tenta de novo. O app injeta o estado do webhook, o registro de eventos, os segredos geridos e o efeito de
 * cada evento nos planos e assinaturas (`onPaymentEvent`).
 */
export type { PaymentGateway, PaymentWebhookCodec } from "./gateway";
export { abacatePayWebhookCodec, abacateModeFromKey, createAbacatePayGateway } from "./abacatepay";
/** Estado do webhook por gateway e modo (registro, troca e recusas). */
export interface GatewayWebhookState {
    webhookId: string | null;
    webhookUrl: string | null;
    registradoEm: Date | string | null;
    webhookAnteriorId: string | null;
    recusas?: {
        total?: number;
        ultimaEm?: Date | string | null;
    } | null;
}
export interface GatewayStateStore {
    read(gatewayId: PaymentGatewayId, modo: GatewayMode): Promise<GatewayWebhookState | null>;
    saveWebhook(gatewayId: PaymentGatewayId, modo: GatewayMode, value: {
        webhookId: string;
        webhookUrl: string;
        registradoEm: Date;
        registradoPor: string;
        webhookAnteriorId: string | null;
    }): Promise<void>;
    noteRejections(gatewayId: PaymentGatewayId, modo: GatewayMode, total: number, lastAt: Date): Promise<void>;
}
export interface StoredBillingEvent {
    id: string;
    gateway: string;
    eventId: string;
    resultado: BillingEventResult;
    payload?: unknown;
}
/** Registro dos eventos recebidos (idempotência pelo `eventId`). */
export interface BillingEventStore {
    find(gatewayId: PaymentGatewayId, eventId: string): Promise<StoredBillingEvent | null>;
    findById(id: string): Promise<StoredBillingEvent | null>;
    /** Cria em "processando"; `false` quando outra entrega do mesmo evento acabou de criar. */
    create(input: {
        gateway: PaymentGatewayId;
        event: NormalizedEvent;
        payload: unknown;
        at: Date;
    }): Promise<boolean>;
    /** Reivindica para processar (falha, ou processando abandonado há mais de `leaseMs`); `false` se em curso. */
    claim(id: string, at: Date, leaseMs: number, extra?: {
        payload?: unknown;
    }): Promise<boolean>;
    finish(gatewayId: PaymentGatewayId, eventId: string, result: {
        resultado: BillingEventResult;
        motivo: string | null;
        companyId?: string | null;
        tipo?: string;
    }): Promise<void>;
    list(limit: number): Promise<BillingEventDto[]>;
}
/** O que o gateway precisa no processamento de um evento (a chave do modo, lida na hora). */
export interface PaymentEventContext {
    gatewayId: PaymentGatewayId;
    modo: GatewayMode;
    gateway(): Promise<PaymentGateway>;
}
export interface PagamentosServerOptions {
    state: GatewayStateStore;
    events: BillingEventStore;
    /** Efeito de um evento já verificado nos planos e assinaturas do app. */
    onPaymentEvent(event: NormalizedEvent, context: PaymentEventContext): Promise<{
        resultado: BillingEventResult;
        motivo: string | null;
        companyId?: string | null;
    }>;
    /** Grava (cifrados) os segredos gerados pela integração (`null` limpa). */
    writeManagedSecrets(values: Record<string, string | null>, actorId: string): Promise<void>;
    /** URL pública base do app para a requisição (o webhook e os retornos). */
    publicBaseUrl(request: Request): string;
    /** O endereço é https público (sem host privado)? */
    isPublicHttpsUrl?(url: string): boolean;
    /** Nome do webhook no painel do gateway. */
    webhookName?: string;
    /** Entidade da auditoria das falhas de evento (padrão `Assinatura`). */
    subscriptionAuditEntity?: string;
}
export interface PaymentsSettings {
    gatewayId: PaymentGatewayId | null;
    modo: GatewayMode;
    apiKey: string | null;
    /** A chave do modo é do mesmo ambiente (`abc_dev_` no Modo Teste, `abc_prod_` em Produção). */
    keyMatchesMode: boolean;
    webhookSecret: string | null;
    webhookSecretAnterior: string | null;
    webhook: Pick<GatewayWebhookState, "webhookId" | "webhookUrl" | "registradoEm" | "webhookAnteriorId"> | null;
}
export declare function loadPaymentsSettings(): Promise<PaymentsSettings>;
export declare function buildGateway(gatewayId: PaymentGatewayId, apiKey: string, modo: GatewayMode): PaymentGateway;
/** Gateway usado como referência quando a integração está em "Nenhum" (endereço esperado do webhook, produtos). */
export declare const DEFAULT_PAYMENT_GATEWAY: PaymentGatewayId;
/** Permissões que a chave de API do gateway precisa ter (lista exibida na tela da integração). */
export declare function requiredKeyPermissions(gatewayId: PaymentGatewayId): readonly string[];
export declare function webhookCodecOf(gatewayId: PaymentGatewayId): PaymentWebhookCodec;
/** A integração está pronta para cobrar (gateway, chave do modo e, para cobrar de verdade, webhook)? */
export declare function isPaymentsReady(settings: PaymentsSettings, readyOptions: {
    requireWebhook: boolean;
}): boolean;
/** Gateway pronto para uso. Por padrão exige o webhook registrado: sem ele nenhum pagamento seria ativado. */
export declare function requirePaymentGateway(readyOptions?: {
    requireWebhook?: boolean;
}): Promise<{
    gateway: PaymentGateway;
    settings: PaymentsSettings;
}>;
export interface PaymentsAvailability {
    disponivel: boolean;
    gateway: PaymentGatewayId | null;
    modo: GatewayMode;
}
/** Disponibilidade para as telas (botões de assinar, vagas, cancelar e portal). Nunca lança. */
export declare function getPaymentsAvailability(): Promise<PaymentsAvailability>;
export declare function getPaymentsStatus(publicBase: string): Promise<PaymentsStatusDto>;
export interface RegisterWebhookResult {
    webhookUrl: string;
    registradoEm: string;
    /** O webhook antigo não pôde ser removido (continua aceito até a próxima tentativa). */
    avisoRemocao: string | null;
}
/**
 * Registra o webhook: gera o segredo (64 caracteres), grava antes do registro (a primeira entrega pode chegar logo),
 * cria o webhook e só depois remove o antigo — durante a troca, os dois segredos são aceitos.
 */
export declare function registerPaymentsWebhook(actorId: string, publicBase: string): Promise<RegisterWebhookResult>;
export interface IntakeResponse {
    status: number;
    body: Record<string, unknown>;
}
/** Prazo do processamento em curso: acima dele, a execução foi abandonada e pode ser retomada. */
export declare const PROCESSING_LEASE_MS: number;
/** Só para testes: zera o acumulado em memória das recusas. */
export declare function resetRejectionBufferForTests(): void;
/**
 * Entrada do webhook (a rota pública do app chama com o corpo bruto). Ordem: verificação (segredo + integridade)
 * ANTES de qualquer efeito → leitura do evento → idempotência pelo `id` do evento → efeito → registro. 2xx =
 * entregue; 500 = o gateway tenta de novo; 401 = recusado sem efeito; 503 = outra entrega em curso.
 */
export declare function handleWebhook(gatewayId: PaymentGatewayId, input: {
    rawBody: Buffer;
    headers: DeliveryHeaders;
    url: string;
}): Promise<IntakeResponse>;
/** "Reprocessar" (tela da integração): só eventos com falha, a partir do corpo guardado. */
export declare function reprocessBillingEvent(id: string, actorId: string): Promise<{
    resultado: string;
    motivo: string | null;
}>;
/** Só leituras inofensivas: loja, produtos, assinaturas e webhooks. */
export declare const testPayments: IntegrationTester;
export declare const PAGAMENTOS_ROUTES: readonly IntegrationRoute[];
export declare function pagamentosServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & PagamentosServerOptions): IntegrationServerAdapter;
