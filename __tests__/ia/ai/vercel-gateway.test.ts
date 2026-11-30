import "../../helpers/opex-runtime"
import { beforeEach, describe, expect, it, vi } from 'vitest'

/** OPE-230: Vercel AI Gateway (formato do Zaturno) — catálogo, conferência da chave, créditos, custo e geração pelo chaveiro. */

const mocks = vi.hoisted(() => ({
  keys: [] as { id: string; name: string; apiKey: string }[],
  all: [] as { id: string; name: string; apiKey: string }[],
  fetch: vi.fn(),
  gateway: vi.fn(),
}))

vi.mock('@nandobfer/integracoes/modules/integrations/ia/ai/api-keys', async (importOriginal) => {
  const { AiProviderError } = await import('@nandobfer/integracoes/modules/integrations/ia/ai/errors')
  const original = (await importOriginal()) as { createKeyFailoverFetch: unknown }
  const requireOrder = vi.fn(async (integrationId: string, name: string) => {
    if (integrationId !== 'ai_vercel_gateway' || !mocks.keys.length) throw new AiProviderError(`${name} sem chave de API ativa`)
    return mocks.keys
  })
  const fetchWithKeyFailover = async (integrationId: string, label: string, call: (key: unknown) => Promise<Response>, options: { keys?: unknown[] } = {}) => {
    const keys = options.keys?.length ? options.keys : await requireOrder(integrationId, label)
    return { response: await call(keys[0]), key: keys[0] }
  }
  return { createKeyFailoverFetch: original.createKeyFailoverFetch, requireAiProviderKeyOrder: requireOrder, fetchWithKeyFailover, allAiProviderKeys: async () => mocks.all }
})
vi.mock('@nandobfer/integracoes/modules/server/debug', () => ({
  integrationDebug: () => ({}),
  debugFetch: (_dbg: unknown, _label: string, url: string, init: RequestInit) => mocks.fetch(url, init),
}))
vi.mock('@ai-sdk/gateway', () => ({
  createGateway: (options: { apiKey: string; fetch: typeof fetch }) => {
    mocks.gateway(options)
    return (modelId: string) => ({ modelId, provider: 'gateway', options })
  },
}))

import { createVercelGatewayModel, getVercelGatewayCreditsTotal, listVercelGatewayModels, verifyVercelGatewayKey } from '@nandobfer/integracoes/modules/integrations/ia/ai/vercel-gateway'
import { toVercelGatewayModels, vercelGatewayStepCost } from '@nandobfer/integracoes/modules/integrations/ia/ai/vercel-gateway-models'
import { describeAiError, prepareModel } from '@nandobfer/integracoes/modules/integrations/ia/ai/stream'
import { AI_PROVIDERS, AI_TEXT_PROVIDER_IDS, getAiProvider } from '@nandobfer/integracoes/modules/integrations/ia/ai/providers'
import { isAiApiKeyProviderId } from '@nandobfer/integracoes/modules/integrations/ia/features/ai/api-keys'
import { isUsageProviderId, usageProviderReportsCost } from '@nandobfer/integracoes/modules/integrations/ia/features/ai/provider-usage'
import { createStepPricer } from '@nandobfer/integracoes/modules/integrations/ia/ai/pricing/server'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const catalog = {
  data: [
    { id: 'openai/gpt-6', name: 'GPT-6', type: 'language', owned_by: 'openai', context_window: 400000, reasoning_options: [{ type: 'effort', values: ['low', 'high', 'turbo'] }], pricing: { input: '0.000002', output: '0.00001' } },
    { id: 'anthropic/claude-sonnet-5-5', type: 'language', owned_by: 'anthropic' },
    { id: 'openai/text-embedding-4', type: 'embedding' },
    { id: 'sem-dono', type: 'language' },
  ],
}

beforeEach(() => {
  mocks.keys = [{ id: 'key_a', name: 'Pessoal', apiKey: 'vck_a' }]
  mocks.all = [{ id: 'key_a', name: 'Pessoal', apiKey: 'vck_a' }, { id: 'key_b', name: 'Time', apiKey: 'vck_b' }]
  mocks.fetch.mockReset()
  mocks.gateway.mockReset()
})

describe('Vercel AI Gateway', () => {
  it('é um provedor de texto com chaveiro, consumo com custo e integração ai_vercel_gateway', () => {
    expect(getAiProvider('vercel-gateway')).toMatchObject({ integrationId: 'ai_vercel_gateway', name: 'Vercel AI Gateway', supportsTextGeneration: true, supportsAgent: false })
    expect(AI_PROVIDERS.some((provider) => provider.id === 'vercel-gateway')).toBe(true)
    expect(AI_TEXT_PROVIDER_IDS).toContain('vercel-gateway')
    expect(isAiApiKeyProviderId('vercel-gateway')).toBe(true)
    expect(isUsageProviderId('vercel-gateway')).toBe(true)
    expect(usageProviderReportsCost('vercel-gateway')).toBe(true)
  })

  it('lista só os modelos de linguagem, agrupados pelo dono e com os esforços conhecidos', async () => {
    mocks.fetch.mockResolvedValue(json(catalog))
    const models = await listVercelGatewayModels()
    expect(mocks.fetch.mock.calls[0]![0]).toBe('https://ai-gateway.vercel.sh/v1/models')
    expect(mocks.fetch.mock.calls[0]![1].headers.Authorization).toBe('Bearer vck_a')
    expect(models.map((model) => model.id)).toEqual(['anthropic/claude-sonnet-5-5', 'openai/gpt-6'])
    expect(models[1]).toMatchObject({ name: 'GPT-6', group: 'openai', contextWindow: 400000, variants: ['low', 'high'], free: false })
    expect(toVercelGatewayModels([{ id: 'x/y', pricing: { input: '0', output: 0 } }])[0]!.free).toBe(true)
  })

  it('confere a chave pelos créditos: 401 recusa com mensagem acionável (sem a chave), 200 aceita', async () => {
    mocks.fetch.mockResolvedValueOnce(json({ error: 'unauthorized' }, 401))
    await expect(verifyVercelGatewayKey()).rejects.toThrow('O Vercel AI Gateway recusou a chave (HTTP 401): confira a chave em Integrações › Provedores de IA › Vercel AI Gateway')
    mocks.fetch.mockResolvedValueOnce(json({ balance: '10', total_used: '1.5' }))
    await expect(verifyVercelGatewayKey()).resolves.toBeUndefined()
    expect(mocks.fetch.mock.calls[1]![0]).toBe('https://ai-gateway.vercel.sh/v1/credits')
  })

  it('soma o saldo de todas as chaves cadastradas; a que falha fica fora e é listada', async () => {
    mocks.fetch.mockImplementation(async (_url: string, init: RequestInit) => ((init.headers as Record<string, string>).Authorization === 'Bearer vck_a' ? json({ balance: '95.5', total_used: '4.5' }) : json({}, 402)))
    const total = await getVercelGatewayCreditsTotal()
    expect(total).toMatchObject({ balance: 95.5, totalUsed: 4.5, keys: { total: 2, ok: 1 } })
    expect(total.keys.failures).toEqual([{ name: 'Time', message: expect.stringContaining('HTTP 402') }])
    mocks.all = []
    await expect(getVercelGatewayCreditsTotal()).rejects.toThrow('cadastre uma chave em Integrações › Provedores de IA › Vercel AI Gateway')
  })

  it('custo do passo vem de providerMetadata.gateway.cost (BYOK "0" é custo conhecido; ausente = null)', () => {
    expect(vercelGatewayStepCost({ gateway: { cost: '0.00849' } })).toEqual({ costUsd: 0.00849, billing: { source: 'vercel-gateway', allowanceUsd: null, listCostUsd: 0.00849 } })
    expect(vercelGatewayStepCost({ gateway: { cost: '0' } })?.costUsd).toBe(0)
    expect(vercelGatewayStepCost({ gateway: {} })).toBeNull()
    expect(vercelGatewayStepCost(undefined)).toBeNull()
  })

  it('custo de tabela do passo é o custo informado pela resposta', async () => {
    const pricer = await createStepPricer({ provider: 'vercel-gateway', model: 'openai/gpt-6' })
    const tokens = { input: 10, noCache: 10, cacheRead: null, cacheWrite: null, output: 5, reasoning: null }
    expect(pricer.price(tokens as never, new Date(), { source: 'vercel-gateway', allowanceUsd: null, listCostUsd: 0.01 })).toMatchObject({ usd: 0.01, source: 'vercel-gateway-response' })
  })

  it('prepareModel cria o modelo pelo @ai-sdk/gateway com a chave do rodízio e lê o custo de cada passo', async () => {
    const prepared = await prepareModel({ provider: 'vercel-gateway', model: 'openai/gpt-6', variant: 'high' })
    expect(mocks.gateway).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'vck_a' }))
    expect(prepared.model).toMatchObject({ modelId: 'openai/gpt-6' })
    expect(prepared.reasoning).toBe('high')
    expect(prepared.apiKeyId).toBe('key_a')
    expect(prepared.takeStepCost({ gateway: { cost: '0.002' } })?.costUsd).toBe(0.002)
    const ignored = await prepareModel({ provider: 'vercel-gateway', model: 'openai/gpt-6', variant: 'turbo' })
    expect(ignored.reasoning).toBeUndefined()
  })

  it('o fetch do rodízio troca de chave quando a primeira responde 429', async () => {
    mocks.keys = [{ id: 'key_a', name: 'Pessoal', apiKey: 'vck_a' }, { id: 'key_b', name: 'Time', apiKey: 'vck_b' }]
    mocks.fetch.mockImplementation(async (_url: string, init: RequestInit) => (new Headers(init.headers).get('authorization') === 'Bearer vck_a' ? json({}, 429) : json({ ok: true })))
    const { currentKeyId } = await createVercelGatewayModel('openai/gpt-6')
    const { fetch: keyFetch } = mocks.gateway.mock.calls[0]![0] as { fetch: typeof fetch }
    const response = await keyFetch('https://ai-gateway.vercel.sh/v1/ai/language-model', { method: 'POST', headers: { Authorization: 'Bearer vck_a' }, body: '{}' })
    expect(response.status).toBe(200)
    expect(currentKeyId()).toBe('key_b')
  })

  it('erros da SDK viram mensagens pt-BR pelo status (402 sem créditos)', () => {
    expect(describeAiError(Object.assign(new Error('Payment Required'), { statusCode: 402 }), 'vercel-gateway')).toBe('Sem créditos no Vercel AI Gateway (HTTP 402): recarregue os créditos da conta')
  })
})
