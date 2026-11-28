import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Engramind (`/engramind/server`): configuração automática, estado, teste, proxy só leitura e rótulos. */

const mocks = vi.hoisted(() => ({
  values: {} as Record<string, string | undefined>,
  audit: vi.fn(async () => undefined),
  trigger: vi.fn(async () => undefined),
  client: null as unknown as Record<string, unknown>,
  clientOptions: [] as Array<{ userAgent: string; token: string }>,
}))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegration: vi.fn(async () => ({ values: mocks.values })) }))
vi.mock('@nandobfer/integracoes/modules/server/debug', () => ({ integrationDebug: () => ({ response: vi.fn(), warn: vi.fn() }) }))
vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))
vi.mock('@engramind/client/server', async (original) => ({
  ...(await original<typeof import('@engramind/client/server')>()),
  createEngramindClient: (input: { userAgent: string; token: string }) => {
    mocks.clientOptions.push(input)
    return mocks.client
  },
}))

import { engramindIntegration } from '@nandobfer/integracoes/modules/integrations/engramind'
import {
  BOOTSTRAP_BUSY_MESSAGE,
  appTokenStep,
  appUniverseLabels,
  engramindServer,
  getEngramindConnectionState,
  handleAppUniverseProxy,
  runEngramindBootstrap,
  testEngramind,
  webhookStep,
  type BootstrapStepDef,
  type EngramindStateStore,
} from '@nandobfer/integracoes/modules/integrations/engramind/server'

let lease: string | null
let saved: Array<{ ok: boolean }>
const state: EngramindStateStore = {
  read: async () => ({ bootstrap: null, pendingWrites: { lastRunAt: null }, webhookPending: false }),
  acquireLease: async (owner) => {
    if (lease) return false
    lease = owner
    return true
  },
  renewLease: async () => undefined,
  releaseLease: async () => {
    lease = null
  },
  saveBootstrap: async (value) => {
    saved.push(value)
  },
  tokenId: async () => null,
  swapTokenId: async () => true,
  setTokenId: async () => undefined,
  setWebhookPending: async () => undefined,
}
let steps: BootstrapStepDef[]
const writeManagedSecrets = vi.fn(async (values: Record<string, string | null>) => {
  for (const [key, value] of Object.entries(values)) mocks.values[key] = value ?? undefined
})
const canRead = vi.fn(async () => true)

const adapter = () =>
  engramindServer({
    app: 'meu-app',
    userAgent: 'meu-app-ua',
    state,
    bootstrapSteps: () => steps,
    pendingWrites: { flush: async () => ({ delivered: 1, failed: 0, remaining: 0 }), discard: async (id) => id === 'p1', summary: async () => ({ total: 2, failures: [] }) },
    memoryContext: async () => ({ unavailable: false, since: null, lastOkAt: null, reason: null }),
    agentTokenKeys: ['agentToken'],
    primaryAgent: { tokenKey: 'agentToken', label: 'Token do Agente X', contextChannel: 'meu-app/x/global' },
    canReadAppUniverse: canRead,
    forbiddenMessage: 'Sem acesso à rede.',
    labelsFor: async (slugs) => Object.fromEntries(slugs.map((slug) => [slug, { title: `Nome de ${slug}`, hint: 'Canal' }])),
    writeManagedSecrets,
  })

beforeEach(() => {
  vi.clearAllMocks()
  mocks.clientOptions = []
  lease = null
  saved = []
  mocks.values = { baseUrl: 'https://eng.example/', appToken: 'eng.tk_app.x', publicAppUrl: 'https://app.example/qualquer' }
  mocks.client = {
    whoami: vi.fn(async () => ({ kind: 'app', app: { slug: 'meu-app' } })),
    ready: vi.fn(async () => ({ ready: true })),
    context: vi.fn(async () => ({ counts: { full: 3 } })),
    apps: { get: vi.fn(async () => ({ webhook: null })), updateWebhook: vi.fn(async () => ({})) },
    channels: { list: vi.fn(async () => ({ channels: [{ slug: 'meu-app/a' }, { slug: 'meu-app/b' }], next_cursor: null })) },
  }
  steps = [appTokenStep(), webhookStep()]
  adapter()
})

describe('definição', () => {
  it('campos fixos e um token gerido por agente, com os textos do app', () => {
    const def = engramindIntegration({ agentTokens: [{ key: 'agentToken', label: 'Token do Agente X' }], fieldTexts: { publicAppUrl: { label: 'URL pública do CRM' } }, fieldEnv: { baseUrl: ['ENGRAMIND_BASE_URL'] } })
    expect(def).toMatchObject({ id: 'engramind', source: 'library' })
    expect(def.publicFields.map((field) => [field.key, field.label])).toEqual([['baseUrl', 'URL base'], ['publicAppUrl', 'URL pública do CRM']])
    expect(def.publicFields[0]!.env).toEqual(['ENGRAMIND_BASE_URL'])
    expect(def.secretFields.map((field) => [field.key, Boolean(field.managed)])).toEqual([['appToken', false], ['webhookSecret', true], ['agentToken', true]])
  })
})

describe('configuração automática', () => {
  it('valida o token do app, registra o webhook com segredo novo e audita cada passo, com a identidade do app', async () => {
    const result = await runEngramindBootstrap('u1')
    expect(result.ok).toBe(true)
    expect(result.steps.map((step) => [step.id, step.status])).toEqual([['whoami', 'ok'], ['webhook', 'ok']])
    expect((mocks.client.apps as { updateWebhook: ReturnType<typeof vi.fn> }).updateWebhook).toHaveBeenCalledWith('meu-app', { url: 'https://app.example/api/engramind/webhook', secret: expect.any(String) })
    expect(mocks.values.webhookSecret?.length).toBeGreaterThanOrEqual(32)
    expect(JSON.stringify(mocks.audit.mock.calls)).not.toContain(mocks.values.webhookSecret!)
    expect(mocks.clientOptions[0]).toMatchObject({ userAgent: 'meu-app-ua' })
    expect(saved.at(-1)).toMatchObject({ ok: true })
    expect(lease).toBeNull()
  })

  it('token de outro app para no primeiro passo; os seguintes ficam "não executado"', async () => {
    ;(mocks.client.whoami as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ kind: 'app', app: { slug: 'outro' } })
    const result = await runEngramindBootstrap('u1')
    expect(result.ok).toBe(false)
    expect(result.steps.map((step) => step.status)).toEqual(['error', 'pending'])
    expect(result.steps[0]!.message).toContain('use um token de app do app meu-app')
  })

  it('com a trava de outra instância, desiste sem tocar no Engramind', async () => {
    lease = 'outra'
    const result = await runEngramindBootstrap('u1')
    expect(result.steps[0]).toMatchObject({ status: 'warn', message: BOOTSTRAP_BUSY_MESSAGE })
    expect(mocks.client.whoami).not.toHaveBeenCalled()
  })

  it('sem configuração: erro acionável', async () => {
    mocks.values = {}
    const result = await runEngramindBootstrap('u1')
    expect(result.steps[0]!.message).toContain('Configure a URL base')
  })
})

describe('estado e teste', () => {
  it('estado sem segredos: só se cada token existe, a URL do webhook e as pendências do app', async () => {
    const dto = await getEngramindConnectionState()
    expect(dto).toMatchObject({ configured: true, webhookUrl: 'https://app.example/api/engramind/webhook', agentTokenConfigured: false, pending: { total: 2 } })
  })

  it('sem token do agente: amarelo; com token: lê o contexto do canal do app', async () => {
    const context = () => ({ id: 'engramind', emit: vi.fn(), signal: new AbortController().signal })
    await expect(testEngramind(context())).resolves.toMatchObject({ status: 'warn', message: expect.stringContaining('sem token do Agente X') })
    mocks.values.agentToken = 'eng.tk_agent.y'
    await expect(testEngramind(context())).resolves.toBe('Engramind respondendo')
    expect(mocks.client.context).toHaveBeenCalledWith({ channels: ['meu-app/x/global'], format: 'tagged' })
  })
})

describe('rede do app', () => {
  const ctx = (method: string, path: string) => ({ request: new Request(`http://app/api/integrations/engramind/universo${path}`, { method }), actor: { id: 'u1' } })

  it('sem a regra do app: 403 com o motivo, sem chamar o Engramind', async () => {
    canRead.mockResolvedValueOnce(false)
    const response = await handleAppUniverseProxy(ctx('GET', '/v1/channels'))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ code: 'ENGRAMIND_MEMORIES_FORBIDDEN', error: 'Sem acesso à rede.' })
  })

  it('escrita: 403 ENGRAMIND_READ_ONLY sem chamar o cliente', async () => {
    const client = vi.fn()
    const response = await handleAppUniverseProxy(ctx('POST', '/v1/memories'), { client })
    expect(response.status).toBe(403)
    expect((await response.json()).code).toBe('ENGRAMIND_READ_ONLY')
    expect(client).not.toHaveBeenCalled()
  })

  it('rótulos: lista os canais com o token do app e usa os nomes do app', async () => {
    expect(await appUniverseLabels()).toEqual({ 'meu-app/a': { title: 'Nome de meu-app/a', hint: 'Canal' }, 'meu-app/b': { title: 'Nome de meu-app/b', hint: 'Canal' } })
  })

  it('rota dos rótulos com o token do app recusado: status e mensagem do Engramind em pt-BR, nunca rede vazia', async () => {
    const { toEngramindError } = await import('@engramind/client/server')
    const list = (mocks.client as { channels: { list: ReturnType<typeof vi.fn> } }).channels.list
    list.mockRejectedValueOnce(toEngramindError(401, { code: 'AUTH_INVALID', message: 'invalid token' }))
    const labels = adapter().routes!.find((item) => item.path === 'engramind/universo-rotulos')!
    const response = await labels.handler({ request: new Request('http://app/x'), params: {}, actor: { id: 'u1' } })
    const body = await response.json()
    expect(response.status).toBe(409)
    expect(body.success).toBe(false)
    expect(body.data).toBeUndefined()
    expect(body.code).toBe('ENGRAMIND_AUTH_INVALID')
    expect(body.error).toContain('O Engramind recusou o token do app')
    expect(body.error).not.toContain('invalid token')
  })

  it('rota dos rótulos repete a regra do app', async () => {
    canRead.mockResolvedValueOnce(false)
    const labels = adapter().routes!.find((item) => item.path === 'engramind/universo-rotulos')!
    const response = await labels.handler({ request: new Request('http://app/x'), params: {}, actor: { id: 'u1' } })
    expect(response.status).toBe(403)
  })
})

describe('pendências', () => {
  it('descartar inexistente: 404; existente: audita e avisa a tela', async () => {
    const discard = adapter().routes!.find((item) => item.method === 'DELETE' && item.path === 'engramind/pending-writes/:id')!
    expect((await discard.handler({ request: new Request('http://app/x', { method: 'DELETE' }), params: { id: 'nada' }, actor: { id: 'u1' } })).status).toBe(404)
    expect((await discard.handler({ request: new Request('http://app/x', { method: 'DELETE' }), params: { id: 'p1' }, actor: { id: 'u1' } })).status).toBe(200)
    expect(mocks.trigger).toHaveBeenCalledWith('private-integration-engramind', 'engramind-updated', { type: 'pending.updated' })
  })
})
