import { createHmac } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Pagamentos (`/pagamentos/server`): webhook na própria requisição, idempotência, registro e status. */

const SECRET = 's'.repeat(64)
const mocks = vi.hoisted(() => ({ values: {} as Record<string, unknown>, audit: vi.fn(async () => undefined), trigger: vi.fn(async () => undefined) }))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegration: vi.fn(async () => ({ values: mocks.values })) }))
vi.mock('@nandobfer/integracoes/modules/server/debug', () => ({ integrationDebug: () => ({ response: vi.fn(), warn: vi.fn(), info: vi.fn() }) }))
vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))

import { pagamentosIntegration } from '@nandobfer/integracoes/modules/integrations/pagamentos'
import { ABACATEPAY_WEBHOOK_PUBLIC_KEY } from '@nandobfer/integracoes/modules/integrations/pagamentos/abacatepay/signature'
import { getPaymentsStatus, handleWebhook, pagamentosServer, reprocessBillingEvent, resetRejectionBufferForTests, type StoredBillingEvent } from '@nandobfer/integracoes/modules/integrations/pagamentos/server'

const events = new Map<string, StoredBillingEvent & { motivo?: string | null }>()
const onPaymentEvent = vi.fn(async () => ({ resultado: 'processado' as const, motivo: null, companyId: 'c1' }))
const state = { read: vi.fn(async () => ({ webhookId: 'wh_1', webhookUrl: 'https://app.example/api/webhooks/payments/abacatepay', registradoEm: new Date('2026-11-01T00:00:00Z'), webhookAnteriorId: null })), saveWebhook: vi.fn(), noteRejections: vi.fn() }
const store = {
  find: async (_gateway: string, eventId: string) => events.get(eventId) ?? null,
  findById: async (id: string) => [...events.values()].find((item) => item.id === id) ?? null,
  create: async ({ event, payload }: { event: { eventId: string }; payload: unknown }) => {
    if (events.has(event.eventId)) return false
    events.set(event.eventId, { id: `id-${event.eventId}`, gateway: 'abacatepay', eventId: event.eventId, resultado: 'processando', payload })
    return true
  },
  claim: async (id: string) => {
    const found = [...events.values()].find((item) => item.id === id)
    if (!found || found.resultado !== 'falha') return false
    found.resultado = 'processando'
    return true
  },
  finish: async (_gateway: string, eventId: string, result: { resultado: StoredBillingEvent['resultado']; motivo: string | null }) => {
    Object.assign(events.get(eventId)!, result)
  },
  list: async () => [],
}
pagamentosServer({ state, events: store, onPaymentEvent, writeManagedSecrets: vi.fn(), publicBaseUrl: () => 'https://app.example' })

const body = (id = 'log_1') =>
  JSON.stringify({ id, event: 'subscription.completed', apiVersion: 2, devMode: true, data: { subscription: { id: 'subs_1', status: 'ACTIVE', frequency: 'MONTHLY', amount: 5000, createdAt: '2026-11-05T15:00:00.000Z', updatedAt: '2026-11-05T15:00:00.000Z' }, checkout: { id: 'bill_1' } } })
const deliver = (raw: string, secret = SECRET) =>
  handleWebhook('abacatepay', {
    rawBody: Buffer.from(raw),
    url: 'https://app.example/api/webhooks/payments/abacatepay',
    headers: new Headers({ 'x-webhook-secret': secret, 'x-webhook-signature': createHmac('sha256', ABACATEPAY_WEBHOOK_PUBLIC_KEY).update(raw).digest('base64') }),
  })

beforeEach(() => {
  vi.clearAllMocks()
  events.clear()
  resetRejectionBufferForTests()
  mocks.values = { gateway: 'abacatepay', modo: 'teste', apiKeyTeste: 'abc_dev_x', webhookSecretTeste: SECRET }
})

describe('definição', () => {
  it('id, campos e segredos geridos de sempre, como integração da biblioteca', () => {
    const def = pagamentosIntegration()
    expect(def).toMatchObject({ id: 'pagamentos', source: 'library' })
    expect(def.publicFields.map((field) => field.key)).toEqual(['gateway', 'modo'])
    expect(def.secretFields.filter((field) => field.managed).map((field) => field.key)).toEqual(['webhookSecretTeste', 'webhookSecretAnteriorTeste', 'webhookSecretProducao', 'webhookSecretAnteriorProducao'])
  })
})

describe('webhook', () => {
  it('verifica, registra, aplica o efeito do app e avisa a tela; repetido não processa de novo', async () => {
    expect(await deliver(body())).toEqual({ status: 200, body: { received: true, resultado: 'processado' } })
    expect(onPaymentEvent).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'log_1' }), expect.objectContaining({ gatewayId: 'abacatepay', modo: 'teste' }))
    expect(mocks.trigger).toHaveBeenCalledWith('private-integration-pagamentos', 'billing-event-recorded', { eventId: 'log_1', resultado: 'processado' })
    expect(await deliver(body())).toEqual({ status: 200, body: { received: true, resultado: 'processado' } })
    expect(onPaymentEvent).toHaveBeenCalledTimes(1)
  })

  it('segredo errado: 401 sem efeito nenhum e conta a recusa', async () => {
    expect((await deliver(body(), 'x'.repeat(64))).status).toBe(401)
    expect(onPaymentEvent).not.toHaveBeenCalled()
    expect(state.noteRejections).toHaveBeenCalledWith('abacatepay', 'teste', 1, expect.any(Date))
  })

  it('falha do efeito: responde 500 para o gateway tentar de novo, grava a falha e audita; reprocessar resolve', async () => {
    onPaymentEvent.mockRejectedValueOnce(new Error('banco fora'))
    expect(await deliver(body())).toEqual({ status: 500, body: { received: false } })
    expect(events.get('log_1')).toMatchObject({ resultado: 'falha', motivo: 'banco fora' })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'Assinatura', depois: expect.objectContaining({ falha: 'banco fora' }) }))
    await expect(reprocessBillingEvent('id-log_1', 'u1')).resolves.toEqual({ resultado: 'processado', motivo: null })
    await expect(reprocessBillingEvent('id-log_1', 'u1')).rejects.toMatchObject({ status: 409, code: 'EVENT_NOT_FAILED' })
  })
})

describe('status', () => {
  it('endereço esperado pelo app, webhook registrado e permissões da chave (nunca o segredo)', async () => {
    const status = await getPaymentsStatus('https://app.example/')
    expect(status).toMatchObject({ gateway: 'abacatepay', modo: 'teste', disponivel: true, urlPublica: true, urlEsperada: 'https://app.example/api/webhooks/payments/abacatepay', webhook: { registrado: true } })
    expect(JSON.stringify(status)).not.toContain(SECRET)
    expect((await getPaymentsStatus('http://localhost:3000')).urlPublica).toBe(false)
  })
})
