import { randomBytes } from "node:crypto"
import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationServer, type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter"
import { getIntegration } from "../../server/config"
import { runtime } from "../../server/runtime"
import { DomainError, loggerFor, okResponse, recordAudit, route } from "../../server/services"
import { fail, warnResult, type IntegrationTester } from "../../server/tester"
import { abacatePayWebhookCodec, abacateModeFromKey, createAbacatePayGateway } from "./abacatepay"
import { REQUIRED_KEY_PERMISSIONS as ABACATEPAY_KEY_PERMISSIONS } from "./abacatepay/client"
import { isGatewayError } from "./errors"
import type { PaymentGateway, PaymentWebhookCodec } from "./gateway"
import {
    BILLING_EVENT_RECORDED_EVENT,
    PAGAMENTOS_INTEGRATION_ID,
    PAYMENTS_GATEWAY_REJECTED_CODE,
    PAYMENTS_MODE_LABEL,
    PAYMENTS_NOT_CONFIGURED,
    PAYMENTS_NOT_CONFIGURED_MESSAGE,
    PAYMENTS_STATUS_CHANGED_EVENT,
    PAYMENTS_WEBHOOK_NEEDS_HTTPS,
    gatewayLabel,
    paymentsWebhookPath,
    secretKeysForMode,
    type BillingEventDto,
    type BillingEventResult,
    type PaymentsStatusDto,
} from "./index"
import type { DeliveryHeaders, GatewayMode, NormalizedEvent, PaymentGatewayId } from "./types"

/**
 * Servidor dos Pagamentos: o ponto ÚNICO de resolução do gateway (gateway, modo e chave do modo da integração), o
 * adapter de cada provedor (hoje o AbacatePay), o teste de conexão, o registro do webhook (segredo gerado aqui, nunca
 * digitado nem devolvido) e a entrada do webhook, processada dentro da própria requisição — falha responde 500 e o
 * gateway tenta de novo. O app injeta o estado do webhook, o registro de eventos, os segredos geridos e o efeito de
 * cada evento nos planos e assinaturas (`onPaymentEvent`).
 */

export type { PaymentGateway, PaymentWebhookCodec } from "./gateway"
export { abacatePayWebhookCodec, abacateModeFromKey, createAbacatePayGateway } from "./abacatepay"

/** Estado do webhook por gateway e modo (registro, troca e recusas). */
export interface GatewayWebhookState {
    webhookId: string | null
    webhookUrl: string | null
    registradoEm: Date | string | null
    webhookAnteriorId: string | null
    recusas?: { total?: number; ultimaEm?: Date | string | null } | null
}

export interface GatewayStateStore {
    read(gatewayId: PaymentGatewayId, modo: GatewayMode): Promise<GatewayWebhookState | null>
    saveWebhook(gatewayId: PaymentGatewayId, modo: GatewayMode, value: { webhookId: string; webhookUrl: string; registradoEm: Date; registradoPor: string; webhookAnteriorId: string | null }): Promise<void>
    noteRejections(gatewayId: PaymentGatewayId, modo: GatewayMode, total: number, lastAt: Date): Promise<void>
}

export interface StoredBillingEvent {
    id: string
    gateway: string
    eventId: string
    resultado: BillingEventResult
    payload?: unknown
}

/** Registro dos eventos recebidos (idempotência pelo `eventId`). */
export interface BillingEventStore {
    find(gatewayId: PaymentGatewayId, eventId: string): Promise<StoredBillingEvent | null>
    findById(id: string): Promise<StoredBillingEvent | null>
    /** Cria em "processando"; `false` quando outra entrega do mesmo evento acabou de criar. */
    create(input: { gateway: PaymentGatewayId; event: NormalizedEvent; payload: unknown; at: Date }): Promise<boolean>
    /** Reivindica para processar (falha, ou processando abandonado há mais de `leaseMs`); `false` se em curso. */
    claim(id: string, at: Date, leaseMs: number, extra?: { payload?: unknown }): Promise<boolean>
    finish(gatewayId: PaymentGatewayId, eventId: string, result: { resultado: BillingEventResult; motivo: string | null; companyId?: string | null; tipo?: string }): Promise<void>
    list(limit: number): Promise<BillingEventDto[]>
}

/** O que o gateway precisa no processamento de um evento (a chave do modo, lida na hora). */
export interface PaymentEventContext {
    gatewayId: PaymentGatewayId
    modo: GatewayMode
    gateway(): Promise<PaymentGateway>
}

export interface PagamentosServerOptions {
    state: GatewayStateStore
    events: BillingEventStore
    /** Efeito de um evento já verificado nos planos e assinaturas do app. */
    onPaymentEvent(event: NormalizedEvent, context: PaymentEventContext): Promise<{ resultado: BillingEventResult; motivo: string | null; companyId?: string | null }>
    /** Grava (cifrados) os segredos gerados pela integração (`null` limpa). */
    writeManagedSecrets(values: Record<string, string | null>, actorId: string): Promise<void>
    /** URL pública base do app para a requisição (o webhook e os retornos). */
    publicBaseUrl(request: Request): string
    /** O endereço é https público (sem host privado)? */
    isPublicHttpsUrl?(url: string): boolean
    /** Nome do webhook no painel do gateway. */
    webhookName?: string
    /** Entidade da auditoria das falhas de evento (padrão `Assinatura`). */
    subscriptionAuditEntity?: string
}

let configured: PagamentosServerOptions | null = null

function options(): PagamentosServerOptions {
    if (!configured) throw new Error("@nandobfer/integracoes/pagamentos: registre pagamentosServer({ ... }) no runtime")
    return configured
}

const log = () => loggerFor({ integrationId: PAGAMENTOS_INTEGRATION_ID })
const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?$)/i

function defaultIsPublicHttpsUrl(url: string): boolean {
    try {
        const parsed = new URL(url)
        return parsed.protocol === "https:" && !PRIVATE_HOST.test(parsed.hostname) && parsed.hostname.includes(".")
    } catch {
        return false
    }
}

const isPublic = (url: string) => (configured?.isPublicHttpsUrl ?? defaultIsPublicHttpsUrl)(url)

export interface PaymentsSettings {
    gatewayId: PaymentGatewayId | null
    modo: GatewayMode
    apiKey: string | null
    /** A chave do modo é do mesmo ambiente (`abc_dev_` no Modo Teste, `abc_prod_` em Produção). */
    keyMatchesMode: boolean
    webhookSecret: string | null
    webhookSecretAnterior: string | null
    webhook: Pick<GatewayWebhookState, "webhookId" | "webhookUrl" | "registradoEm" | "webhookAnteriorId"> | null
}

type PagamentosValues = Record<string, string | undefined>

export async function loadPaymentsSettings(): Promise<PaymentsSettings> {
    const { values } = await getIntegration<PagamentosValues>(PAGAMENTOS_INTEGRATION_ID)
    const modo: GatewayMode = values.modo === "producao" ? "producao" : "teste"
    const keys = secretKeysForMode(modo)
    const gatewayId: PaymentGatewayId | null = values.gateway === "abacatepay" ? "abacatepay" : null
    const apiKey = values[keys.apiKey]?.trim() || null
    const state = gatewayId ? await options().state.read(gatewayId, modo) : null
    return {
        gatewayId,
        modo,
        apiKey,
        keyMatchesMode: apiKey !== null && abacateModeFromKey(apiKey) === modo,
        webhookSecret: values[keys.atual]?.trim() || null,
        webhookSecretAnterior: values[keys.anterior]?.trim() || null,
        webhook: state ? { webhookId: state.webhookId, webhookUrl: state.webhookUrl, registradoEm: state.registradoEm, webhookAnteriorId: state.webhookAnteriorId } : null,
    }
}

export function buildGateway(gatewayId: PaymentGatewayId, apiKey: string, modo: GatewayMode): PaymentGateway {
    switch (gatewayId) {
        case "abacatepay":
            return createAbacatePayGateway(apiKey, modo)
    }
}

/** Gateway usado como referência quando a integração está em "Nenhum" (endereço esperado do webhook, produtos). */
export const DEFAULT_PAYMENT_GATEWAY: PaymentGatewayId = "abacatepay"

/** Permissões que a chave de API do gateway precisa ter (lista exibida na tela da integração). */
export function requiredKeyPermissions(gatewayId: PaymentGatewayId): readonly string[] {
    switch (gatewayId) {
        case "abacatepay":
            return ABACATEPAY_KEY_PERMISSIONS
    }
}

export function webhookCodecOf(gatewayId: PaymentGatewayId): PaymentWebhookCodec {
    switch (gatewayId) {
        case "abacatepay":
            return abacatePayWebhookCodec
    }
}

/** A integração está pronta para cobrar (gateway, chave do modo e, para cobrar de verdade, webhook)? */
export function isPaymentsReady(settings: PaymentsSettings, readyOptions: { requireWebhook: boolean }): boolean {
    if (!settings.gatewayId || !settings.apiKey || !settings.keyMatchesMode) return false
    if (readyOptions.requireWebhook && !(settings.webhook?.webhookId && settings.webhookSecret)) return false
    return true
}

const notConfigured = () => new DomainError(409, PAYMENTS_NOT_CONFIGURED_MESSAGE, PAYMENTS_NOT_CONFIGURED)

/** Gateway pronto para uso. Por padrão exige o webhook registrado: sem ele nenhum pagamento seria ativado. */
export async function requirePaymentGateway(readyOptions: { requireWebhook?: boolean } = {}): Promise<{ gateway: PaymentGateway; settings: PaymentsSettings }> {
    const settings = await loadPaymentsSettings()
    if (!isPaymentsReady(settings, { requireWebhook: readyOptions.requireWebhook !== false })) throw notConfigured()
    return { gateway: buildGateway(settings.gatewayId!, settings.apiKey!, settings.modo), settings }
}

export interface PaymentsAvailability {
    disponivel: boolean
    gateway: PaymentGatewayId | null
    modo: GatewayMode
}

/** Disponibilidade para as telas (botões de assinar, vagas, cancelar e portal). Nunca lança. */
export async function getPaymentsAvailability(): Promise<PaymentsAvailability> {
    try {
        const settings = await loadPaymentsSettings()
        return { disponivel: isPaymentsReady(settings, { requireWebhook: true }), gateway: settings.gatewayId, modo: settings.modo }
    } catch (error) {
        log().warn({ err: errorText(error) }, "[payments] Disponibilidade do pagamento indisponível")
        return { disponivel: false, gateway: null, modo: "teste" }
    }
}

async function publish(event: string, data: Record<string, unknown>): Promise<void> {
    try {
        await runtime().realtime?.trigger(integrationDebugChannel(PAGAMENTOS_INTEGRATION_ID), event, data)
    } catch (error) {
        log().warn({ err: errorText(error), event }, "[payments] Falha ao avisar a tela em tempo real")
    }
}

// ---------------------------------------------------------------------------
// Status, eventos e registro do webhook (tela da integração)
// ---------------------------------------------------------------------------

export async function getPaymentsStatus(publicBase: string): Promise<PaymentsStatusDto> {
    const settings = await loadPaymentsSettings()
    const gateway = settings.gatewayId ?? DEFAULT_PAYMENT_GATEWAY
    const urlEsperada = `${publicBase.replace(/\/+$/, "")}${paymentsWebhookPath(gateway)}`
    const state = await options().state.read(gateway, settings.modo)
    return {
        gateway: settings.gatewayId,
        modo: settings.modo,
        disponivel: isPaymentsReady(settings, { requireWebhook: true }),
        chaveConfigurada: Boolean(settings.apiKey),
        chaveNoModoCerto: settings.keyMatchesMode,
        webhook: {
            registrado: Boolean(state?.webhookId && settings.webhookSecret),
            url: state?.webhookUrl ?? null,
            registradoEm: state?.registradoEm ? new Date(state.registradoEm).toISOString() : null,
            anteriorPendente: Boolean(state?.webhookAnteriorId),
        },
        urlEsperada,
        urlPublica: isPublic(urlEsperada),
        recusas: { total: state?.recusas?.total ?? 0, ultimaEm: state?.recusas?.ultimaEm ? new Date(state.recusas.ultimaEm).toISOString() : null },
        permissoes: requiredKeyPermissions(gateway),
    }
}

export interface RegisterWebhookResult {
    webhookUrl: string
    registradoEm: string
    /** O webhook antigo não pôde ser removido (continua aceito até a próxima tentativa). */
    avisoRemocao: string | null
}

/**
 * Registra o webhook: gera o segredo (64 caracteres), grava antes do registro (a primeira entrega pode chegar logo),
 * cria o webhook e só depois remove o antigo — durante a troca, os dois segredos são aceitos.
 */
export async function registerPaymentsWebhook(actorId: string, publicBase: string): Promise<RegisterWebhookResult> {
    const app = options()
    const { gateway, settings } = await requirePaymentGateway({ requireWebhook: false })
    const url = `${publicBase.replace(/\/+$/, "")}${paymentsWebhookPath(gateway.id)}`
    if (!isPublic(url)) throw new DomainError(400, PAYMENTS_WEBHOOK_NEEDS_HTTPS.message, PAYMENTS_WEBHOOK_NEEDS_HTTPS.code)

    const keys = secretKeysForMode(settings.modo)
    const previousSecret = settings.webhookSecret
    const previousWebhookId = settings.webhook?.webhookId ?? null
    const secret = randomBytes(48).toString("base64url")

    await app.writeManagedSecrets({ [keys.atual]: secret, [keys.anterior]: previousSecret }, actorId)
    let webhookId: string
    try {
        webhookId = (await gateway.registerWebhook({ url, secret, name: app.webhookName })).webhookId
    } catch (error) {
        await app.writeManagedSecrets({ [keys.atual]: previousSecret, [keys.anterior]: settings.webhookSecretAnterior }, actorId)
        log().warn({ err: isGatewayError(error) ? error.describe() : errorText(error), userId: actorId }, "[payments] Falha ao registrar o webhook")
        if (isGatewayError(error)) throw new DomainError(502, error.describe(), PAYMENTS_GATEWAY_REJECTED_CODE)
        throw error
    }

    const now = new Date()
    let avisoRemocao: string | null = null
    let webhookAnteriorId: string | null = null
    if (previousWebhookId && previousWebhookId !== webhookId) {
        try {
            await gateway.deleteWebhook(previousWebhookId)
            await app.writeManagedSecrets({ [keys.anterior]: null }, actorId)
        } catch (error) {
            webhookAnteriorId = previousWebhookId
            avisoRemocao = "Não foi possível remover o webhook anterior; ele continua aceito até a próxima tentativa de registro."
            log().warn({ err: isGatewayError(error) ? error.describe() : errorText(error), userId: actorId }, "[payments] Falha ao remover o webhook anterior")
        }
    } else {
        await app.writeManagedSecrets({ [keys.anterior]: null }, actorId)
    }

    await app.state.saveWebhook(gateway.id, settings.modo, { webhookId, webhookUrl: url, registradoEm: now, registradoPor: actorId, webhookAnteriorId })
    await recordAudit({
        userId: actorId,
        entidade: "Integracao",
        entidadeId: PAGAMENTOS_INTEGRATION_ID,
        acao: "ATUALIZAR",
        antes: { webhook: previousWebhookId ? "(registrado)" : "(não registrado)" },
        depois: { webhook: "(registrado)", url, modo: settings.modo },
    })
    await publish(PAYMENTS_STATUS_CHANGED_EVENT, { modo: settings.modo })
    return { webhookUrl: url, registradoEm: now.toISOString(), avisoRemocao }
}

// ---------------------------------------------------------------------------
// Entrada do webhook
// ---------------------------------------------------------------------------

export interface IntakeResponse {
    status: number
    body: Record<string, unknown>
}

/** Prazo do processamento em curso: acima dele, a execução foi abandonada e pode ser retomada. */
export const PROCESSING_LEASE_MS = 2 * 60 * 1000
const IN_PROGRESS: IntakeResponse = { status: 503, body: { received: false } }

// Recusas: no máximo uma gravação por minuto por processo; o total é aproximado.
const REJECTION_FLUSH_MS = 60_000
const rejections = { pending: 0, lastAt: null as Date | null, flushedAt: 0 }

async function noteRejection(gatewayId: PaymentGatewayId, modo: GatewayMode, now = new Date()): Promise<void> {
    rejections.pending += 1
    rejections.lastAt = now
    if (now.getTime() - rejections.flushedAt < REJECTION_FLUSH_MS) return
    const total = rejections.pending
    rejections.pending = 0
    rejections.flushedAt = now.getTime()
    try {
        await options().state.noteRejections(gatewayId, modo, total, rejections.lastAt)
    } catch (error) {
        log().warn({ err: errorText(error) }, "[payments] Falha ao registrar a recusa do webhook")
    }
}

/** Só para testes: zera o acumulado em memória das recusas. */
export function resetRejectionBufferForTests(): void {
    rejections.pending = 0
    rejections.lastAt = null
    rejections.flushedAt = 0
}

/** Segredos aceitos: o atual e o anterior (troca em curso) dos dois modos — cada modo tem o próprio webhook. */
async function acceptedSecrets(): Promise<string[]> {
    const { values } = await getIntegration<PagamentosValues>(PAGAMENTOS_INTEGRATION_ID)
    return [values.webhookSecretTeste, values.webhookSecretAnteriorTeste, values.webhookSecretProducao, values.webhookSecretAnteriorProducao]
        .map((value) => value?.trim() ?? "")
        .filter((value) => value.length >= 32)
}

function contextFor(gatewayId: PaymentGatewayId, modo: GatewayMode): PaymentEventContext {
    return {
        gatewayId,
        modo,
        gateway: async () => {
            const settings = await loadPaymentsSettings()
            if (settings.gatewayId !== gatewayId || !settings.apiKey || !settings.keyMatchesMode) throw notConfigured()
            return buildGateway(gatewayId, settings.apiKey, settings.modo)
        },
    }
}

/** Processa um evento já verificado e grava o resultado no registro de eventos. */
async function runEvent(gatewayId: PaymentGatewayId, event: NormalizedEvent, configuredMode: GatewayMode): Promise<IntakeResponse> {
    const app = options()
    try {
        const result = await app.onPaymentEvent(event, contextFor(gatewayId, configuredMode))
        await app.events.finish(gatewayId, event.eventId, { resultado: result.resultado, motivo: result.motivo, companyId: result.companyId ?? null, tipo: event.tipo })
        await publish(BILLING_EVENT_RECORDED_EVENT, { eventId: event.eventId, resultado: result.resultado })
        return { status: 200, body: { received: true, resultado: result.resultado } }
    } catch (error) {
        const motivo = error instanceof Error ? error.message : "Falha ao processar o evento"
        const companyId = typeof event.metadata?.companyId === "string" ? event.metadata.companyId : undefined
        loggerFor({ companyId, integrationId: PAGAMENTOS_INTEGRATION_ID }).error({ err: error, eventId: event.eventId, tipo: event.tipo }, "[payments] Falha ao processar o evento do gateway")
        await app.events.finish(gatewayId, event.eventId, { resultado: "falha", motivo })
        await recordAudit({
            userId: "system",
            entidade: app.subscriptionAuditEntity ?? "Assinatura",
            entidadeId: event.subscriptionId ?? event.eventId,
            acao: "ATUALIZAR",
            depois: { evento: event.eventoBruto, eventId: event.eventId, falha: motivo, ...(companyId ? { companyId } : {}) },
        })
        await publish(BILLING_EVENT_RECORDED_EVENT, { eventId: event.eventId, resultado: "falha" })
        return { status: 500, body: { received: false } }
    }
}

/**
 * Entrada do webhook (a rota pública do app chama com o corpo bruto). Ordem: verificação (segredo + integridade)
 * ANTES de qualquer efeito → leitura do evento → idempotência pelo `id` do evento → efeito → registro. 2xx =
 * entregue; 500 = o gateway tenta de novo; 401 = recusado sem efeito; 503 = outra entrega em curso.
 */
export async function handleWebhook(gatewayId: PaymentGatewayId, input: { rawBody: Buffer; headers: DeliveryHeaders; url: string }): Promise<IntakeResponse> {
    const app = options()
    const codec = webhookCodecOf(gatewayId)
    const settings = await loadPaymentsSettings()
    const secrets = await acceptedSecrets()
    if (!codec.verifyDelivery({ ...input, secrets })) {
        await noteRejection(gatewayId, settings.modo)
        return { status: 401, body: { error: "Unauthorized" } }
    }
    let json: unknown
    try {
        json = JSON.parse(input.rawBody.toString("utf8"))
    } catch {
        return { status: 400, body: { error: "Invalid JSON" } }
    }
    const event = codec.normalizeEvent(json)
    if (!event) return { status: 200, body: { received: true, resultado: "ignorado" } }

    const now = new Date()
    const existing = await app.events.find(gatewayId, event.eventId)
    if (existing && (existing.resultado === "processado" || existing.resultado === "ignorado")) return { status: 200, body: { received: true, resultado: existing.resultado } }
    if (existing) {
        // Falha real (ou processamento abandonado) é retentável; em curso, a entrega repetida espera (503).
        if (!(await app.events.claim(existing.id, now, PROCESSING_LEASE_MS, { payload: json }))) return IN_PROGRESS
    } else if (!(await app.events.create({ gateway: gatewayId, event, payload: json, at: now }))) {
        return IN_PROGRESS
    }
    return runEvent(gatewayId, event, settings.modo)
}

/** "Reprocessar" (tela da integração): só eventos com falha, a partir do corpo guardado. */
export async function reprocessBillingEvent(id: string, actorId: string): Promise<{ resultado: string; motivo: string | null }> {
    const app = options()
    const record = await app.events.findById(id).catch(() => null)
    if (!record) throw new DomainError(404, "Evento não encontrado")
    if (record.resultado !== "falha") throw new DomainError(409, "Só eventos com falha podem ser reprocessados", "EVENT_NOT_FAILED")
    const gatewayId = record.gateway as PaymentGatewayId
    const event = webhookCodecOf(gatewayId).normalizeEvent(record.payload)
    if (!event) throw new DomainError(409, "O corpo guardado deste evento não pode ser lido", "EVENT_UNREADABLE")
    const settings = await loadPaymentsSettings()
    if (!(await app.events.claim(record.id, new Date(), PROCESSING_LEASE_MS))) throw new DomainError(409, "Este evento já está sendo processado", "EVENT_IN_PROGRESS")
    await recordAudit({ userId: actorId, entidade: "Integracao", entidadeId: PAGAMENTOS_INTEGRATION_ID, acao: "EXECUTAR", depois: { reprocessar: record.eventId } })
    const response = await runEvent(gatewayId, event, settings.modo)
    const after = await app.events.findById(id)
    return { resultado: after?.resultado ?? (response.status === 200 ? String(response.body.resultado) : "falha"), motivo: (after as { motivo?: string | null } | null)?.motivo ?? null }
}

// ---------------------------------------------------------------------------
// Teste de conexão e rotas
// ---------------------------------------------------------------------------

const describe = (error: unknown) => (isGatewayError(error) ? error.describe() : errorText(error))

/** Só leituras inofensivas: loja, produtos, assinaturas e webhooks. */
export const testPayments: IntegrationTester = async ({ emit }) => {
    const settings = await loadPaymentsSettings()
    if (!settings.gatewayId) fail('Gateway "Nenhum": os botões de assinar e de contratar vagas ficam ocultos')
    emit("info", `Gateway: ${gatewayLabel(settings.gatewayId)} · ${PAYMENTS_MODE_LABEL[settings.modo]}`)
    if (!settings.apiKey) fail(`A chave de API do ${PAYMENTS_MODE_LABEL[settings.modo]} não está configurada`)
    if (!settings.keyMatchesMode) {
        fail(
            settings.modo === "producao"
                ? "A chave de produção informada é de outro ambiente: use uma chave de produção"
                : "A chave do Modo Teste informada é de outro ambiente: use uma chave do Modo Teste",
        )
    }
    emit("success", `Chave do ${PAYMENTS_MODE_LABEL[settings.modo]} no ambiente certo`)
    const gateway = buildGateway(settings.gatewayId, settings.apiKey, settings.modo)
    const run = async <T>(label: string, fn: () => Promise<T>): Promise<T> => {
        emit("step", label)
        try {
            return await fn()
        } catch (error) {
            fail(describe(error))
        }
    }
    const store = await run("GET /stores/get", () => gateway.getStore())
    emit("success", store.nome ? `Loja: ${store.nome}` : "Loja encontrada")
    const products = await run("GET /products/list", () => gateway.listProducts())
    emit("success", `${products.length} produto(s) na loja`)
    const subscriptions = await run("GET /subscriptions/list", () => gateway.listSubscriptionsCount())
    emit("success", `${subscriptions}${subscriptions >= 100 ? "+" : ""} assinatura(s)`)
    const webhooks = await run("GET /webhooks/list", () => gateway.listWebhooks())
    const registered = settings.webhook?.webhookId ? webhooks.find((item) => item.webhookId === settings.webhook?.webhookId) : undefined
    if (!registered) {
        emit("warn", "Webhook não registrado neste modo: os botões de assinar ficam ocultos até o registro")
        return warnResult(`Conexão OK no ${PAYMENTS_MODE_LABEL[settings.modo]}; registre o webhook`)
    }
    emit("success", `Webhook registrado: ${registered.url}`)
    return `Conexão OK no ${PAYMENTS_MODE_LABEL[settings.modo]}`
}

export const PAGAMENTOS_ROUTES: readonly IntegrationRoute[] = [
    route("GET", "pagamentos/status", async ({ request }) => okResponse(await getPaymentsStatus(options().publicBaseUrl(request)))),
    route("GET", "pagamentos/events", async () => okResponse(await options().events.list(50))),
    route("POST", "pagamentos/events/:id/reprocess", async ({ params, actor }) => okResponse(await reprocessBillingEvent(params.id!, actor.id))),
    route("POST", "pagamentos/webhook-register", async ({ request, actor }) => okResponse(await registerPaymentsWebhook(actor.id, options().publicBaseUrl(request)))),
]

export function pagamentosServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & PagamentosServerOptions): IntegrationServerAdapter {
    const { state, events, onPaymentEvent, writeManagedSecrets, publicBaseUrl, isPublicHttpsUrl, webhookName, subscriptionAuditEntity, ...rest } = extension
    configured = { state, events, onPaymentEvent, writeManagedSecrets, publicBaseUrl, isPublicHttpsUrl, webhookName, subscriptionAuditEntity }
    return defineIntegrationServer({ id: PAGAMENTOS_INTEGRATION_ID, tester: testPayments, ...rest, routes: [...PAGAMENTOS_ROUTES, ...(rest.routes ?? [])] })
}
