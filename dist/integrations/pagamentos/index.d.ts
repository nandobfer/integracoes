import { type IntegrationDefinition } from "../../core/definition";
import type { GatewayMode, PaymentGatewayId } from "./types";
/**
 * Integração "Pagamentos" (subpath `/pagamentos`) — parte PURA: a definição (gateway, modo, as duas chaves e os
 * segredos do webhook gerados pela própria integração), os tipos do contrato de gateway, os erros normalizados e os
 * DTOs das telas. O contrato, o adapter AbacatePay, o webhook e as rotas ficam em `./server`; planos e assinaturas
 * são do app (`pagamentosServer({ onPaymentEvent, ... })`).
 */
export * from "./types";
export * from "./errors";
export declare const PAGAMENTOS_INTEGRATION_ID = "pagamentos";
export declare const PAYMENTS_NOT_CONFIGURED = "PAYMENTS_NOT_CONFIGURED";
export declare const PAYMENTS_NOT_CONFIGURED_MESSAGE = "O pagamento n\u00E3o est\u00E1 dispon\u00EDvel no momento.";
/** Eventos no canal `private-integration-pagamentos`. */
export declare const BILLING_EVENT_RECORDED_EVENT = "billing-event-recorded";
export declare const PAYMENTS_STATUS_CHANGED_EVENT = "payments-status-changed";
export declare const PAYMENTS_WEBHOOK_NEEDS_HTTPS: {
    readonly code: "WEBHOOK_NEEDS_PUBLIC_HTTPS";
    readonly message: "O webhook precisa de um endereço https público.";
};
export declare const PAYMENTS_GATEWAY_REJECTED_CODE = "PAYMENT_GATEWAY_REJECTED";
export type PaymentsGatewayChoice = PaymentGatewayId | "nenhum";
export declare const PAYMENTS_GATEWAY_OPTIONS: readonly [{
    readonly value: "abacatepay";
    readonly label: "AbacatePay";
}, {
    readonly value: "nenhum";
    readonly label: "Nenhum";
}];
export declare const PAYMENTS_MODE_OPTIONS: readonly [{
    readonly value: "teste";
    readonly label: "Modo Teste";
}, {
    readonly value: "producao";
    readonly label: "Produção";
}];
export declare const PAYMENTS_MODE_LABEL: Record<GatewayMode, string>;
/** Rota pública do webhook de cada gateway no app. */
export declare function paymentsWebhookPath(gateway: PaymentGatewayId): string;
/** Campos privados de cada modo (a chave e os dois segredos do webhook). */
export declare function secretKeysForMode(modo: GatewayMode): {
    readonly apiKey: "apiKeyProducao";
    readonly atual: "webhookSecretProducao";
    readonly anterior: "webhookSecretAnteriorProducao";
} | {
    readonly apiKey: "apiKeyTeste";
    readonly atual: "webhookSecretTeste";
    readonly anterior: "webhookSecretAnteriorTeste";
};
/** Nome do gateway para as telas. */
export declare function gatewayLabel(gatewayId: PaymentGatewayId): string;
export interface PaymentsStatusDto {
    gateway: PaymentGatewayId | null;
    modo: GatewayMode;
    disponivel: boolean;
    chaveConfigurada: boolean;
    chaveNoModoCerto: boolean;
    webhook: {
        registrado: boolean;
        url: string | null;
        registradoEm: string | null;
        anteriorPendente: boolean;
    };
    urlEsperada: string;
    urlPublica: boolean;
    recusas: {
        total: number;
        ultimaEm: string | null;
    };
    permissoes: readonly string[];
}
export type BillingEventResult = "processado" | "ignorado" | "falha" | "processando";
export interface BillingEventDto {
    id: string;
    eventId: string;
    evento: string;
    tipo: string;
    modo: string;
    resultado: BillingEventResult;
    motivo: string | null;
    empresa: {
        id: string;
        nome: string | null;
    } | null;
    recebidoEm: string;
    tentativas: number;
}
export declare function pagamentosIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
