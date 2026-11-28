import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"
import type { FieldOption } from "../../core/fields"
import type { GatewayMode, PaymentGatewayId } from "./types"

/**
 * Integração "Pagamentos" (subpath `/pagamentos`) — parte PURA: a definição (gateway, modo, as duas chaves e os
 * segredos do webhook gerados pela própria integração), os tipos do contrato de gateway, os erros normalizados e os
 * DTOs das telas. O contrato, o adapter AbacatePay, o webhook e as rotas ficam em `./server`; planos e assinaturas
 * são do app (`pagamentosServer({ onPaymentEvent, ... })`).
 */

export * from "./types"
export * from "./errors"

export const PAGAMENTOS_INTEGRATION_ID = "pagamentos"
export const PAYMENTS_NOT_CONFIGURED = "PAYMENTS_NOT_CONFIGURED"
export const PAYMENTS_NOT_CONFIGURED_MESSAGE = "O pagamento não está disponível no momento."
/** Eventos no canal `private-integration-pagamentos`. */
export const BILLING_EVENT_RECORDED_EVENT = "billing-event-recorded"
export const PAYMENTS_STATUS_CHANGED_EVENT = "payments-status-changed"
export const PAYMENTS_WEBHOOK_NEEDS_HTTPS = { code: "WEBHOOK_NEEDS_PUBLIC_HTTPS", message: "O webhook precisa de um endereço https público." } as const
export const PAYMENTS_GATEWAY_REJECTED_CODE = "PAYMENT_GATEWAY_REJECTED"

export type PaymentsGatewayChoice = PaymentGatewayId | "nenhum"

export const PAYMENTS_GATEWAY_OPTIONS = [
    { value: "abacatepay", label: "AbacatePay" },
    { value: "nenhum", label: "Nenhum" },
] as const satisfies readonly FieldOption[]

export const PAYMENTS_MODE_OPTIONS = [
    { value: "teste", label: "Modo Teste" },
    { value: "producao", label: "Produção" },
] as const satisfies readonly FieldOption[]

export const PAYMENTS_MODE_LABEL: Record<GatewayMode, string> = { teste: "Modo Teste", producao: "Produção" }

/** Rota pública do webhook de cada gateway no app. */
export function paymentsWebhookPath(gateway: PaymentGatewayId): string {
    return `/api/webhooks/payments/${gateway}`
}

/** Campos privados de cada modo (a chave e os dois segredos do webhook). */
export function secretKeysForMode(modo: GatewayMode) {
    return modo === "producao"
        ? ({ apiKey: "apiKeyProducao", atual: "webhookSecretProducao", anterior: "webhookSecretAnteriorProducao" } as const)
        : ({ apiKey: "apiKeyTeste", atual: "webhookSecretTeste", anterior: "webhookSecretAnteriorTeste" } as const)
}

/** Nome do gateway para as telas. */
export function gatewayLabel(gatewayId: PaymentGatewayId): string {
    switch (gatewayId) {
        case "abacatepay":
            return "AbacatePay"
    }
}

export interface PaymentsStatusDto {
    gateway: PaymentGatewayId | null
    modo: GatewayMode
    disponivel: boolean
    chaveConfigurada: boolean
    chaveNoModoCerto: boolean
    webhook: { registrado: boolean; url: string | null; registradoEm: string | null; anteriorPendente: boolean }
    urlEsperada: string
    urlPublica: boolean
    recusas: { total: number; ultimaEm: string | null }
    permissoes: readonly string[]
}

export type BillingEventResult = "processado" | "ignorado" | "falha" | "processando"

export interface BillingEventDto {
    id: string
    eventId: string
    evento: string
    tipo: string
    modo: string
    resultado: BillingEventResult
    motivo: string | null
    empresa: { id: string; nome: string | null } | null
    recebidoEm: string
    tentativas: number
}

/** Permissões que a chave do AbacatePay precisa ter (as de criação não dá para testar sem efeito). */
const KEY_PERMISSIONS_TEXT =
    "Permissões da chave: STORE:READ, PRODUCT:CREATE, PRODUCT:READ, PRODUCT:DELETE, CUSTOMER:CREATE, SUBSCRIPTION:CREATE, SUBSCRIPTION:READ, SUBSCRIPTION:DELETE, WEBHOOK:CREATE, WEBHOOK:READ e WEBHOOK:DELETE."

export function pagamentosIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: PAGAMENTOS_INTEGRATION_ID,
        name: "Pagamentos",
        description: "Cobra as assinaturas pelo gateway escolhido",
        streamsDebugOverPusher: true,
        publicFields: [
            {
                key: "gateway",
                label: "Gateway",
                description: 'Com "Nenhum", os botões de assinar, contratar vagas, cancelar e gerenciar pagamento somem.',
                kind: "segmented",
                options: PAYMENTS_GATEWAY_OPTIONS,
                defaultValue: "abacatepay",
                required: true,
            },
            {
                key: "modo",
                label: "Modo",
                description: "Modo Teste e Produção usam chaves, produtos, clientes e webhooks separados. Cada modo usa a própria chave, e as duas ficam guardadas.",
                kind: "segmented",
                options: PAYMENTS_MODE_OPTIONS,
                defaultValue: "teste",
                required: true,
            },
        ],
        secretFields: [
            { key: "apiKeyTeste", label: "Chave de API do Modo Teste", description: `Chave da API v2 que começa com abc_dev_. Obrigatória no Modo Teste. ${KEY_PERMISSIONS_TEXT}`, requiredWhen: { field: "modo", equals: "teste" } },
            { key: "apiKeyProducao", label: "Chave de API de produção", description: `Chave da API v2 que começa com abc_prod_. Obrigatória em Produção. ${KEY_PERMISSIONS_TEXT}`, requiredWhen: { field: "modo", equals: "producao" } },
            { key: "webhookSecretTeste", label: "Segredo do webhook (Modo Teste)", description: "Gerado pela integração ao registrar o webhook", managed: true },
            { key: "webhookSecretAnteriorTeste", label: "Segredo anterior do webhook (Modo Teste)", managed: true },
            { key: "webhookSecretProducao", label: "Segredo do webhook (Produção)", description: "Gerado pela integração ao registrar o webhook", managed: true },
            { key: "webhookSecretAnteriorProducao", label: "Segredo anterior do webhook (Produção)", managed: true },
        ],
        ...overrides,
    })
}
