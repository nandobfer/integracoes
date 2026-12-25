import "../../helpers/opex-runtime"
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ pool: vi.fn(), raw: vi.fn(), status: vi.fn() }))

vi.mock('@nandobfer/integracoes/modules/integrations/ia/ai/api-keys', () => ({ getAiProviderKeyPool: mocks.pool }))
vi.mock('@nandobfer/integracoes/modules/integrations/ia/ai/opencode-go', () => ({ opencodeGoCatalogModel: mocks.raw }))
vi.mock('@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/server/go-api', () => ({ fetchGoStatus: mocks.status, GoConsoleError: class extends Error {} }))

import { credentialOf } from '@nandobfer/integracoes/modules/integrations/ia/ai/key-credential'
import { opencodeGoWorstCostUsd } from '@nandobfer/integracoes/modules/integrations/ia/ai/opencode-go-models'
import { checkOpencodeGoStep } from '@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/server/go-step-room'

const KEY = { id: 'k1', name: 'Principal', apiKey: 'oc_sk_a' }
const KEY2 = { id: 'k2', name: 'Reserva', apiKey: 'oc_sk_b' }
const MODEL = { id: 'm', cost: { text: { input: { price: 1 }, output: { price: 2 } } }, go: { monthly_usage: { go: 30 } } }
/** Limites reais do plano: US$ 12, 30 e 60 em micro-cents. */
const status = (change: { useBalance?: boolean | null; fiveHour?: number; endsAt?: string } = {}) => ({
  product: 'go',
  useBalance: change.useBalance === undefined ? false : change.useBalance,
  access: {
    startsAt: '2026-01-01T00:00:00Z',
    endsAt: change.endsAt ?? '2999-01-01T00:00:00Z',
    meters: {
      fiveHour: { limitMicroCents: 12e8, usedMicroCents: change.fiveHour ?? 0 },
      week: { limitMicroCents: 30e8, usedMicroCents: 0 },
      month: { limitMicroCents: 60e8, usedMicroCents: 0 },
    },
  },
})
/** US$ 3 no pior caso; com cota de 30 e plano de 60, desconta US$ 6 dos medidores. */
const step = { model: 'm', inputTokens: 1_000_000, outputTokens: 1_000_000 }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.pool.mockResolvedValue([KEY])
  mocks.raw.mockResolvedValue(MODEL)
  mocks.status.mockResolvedValue(status())
})

describe('checkOpencodeGoStep', () => {
  it('libera só quando o pior caso cabe na janela mais apertada, contando o gasto recente', async () => {
    mocks.status.mockResolvedValue(status({ fiveHour: 6e8 }))
    expect(await checkOpencodeGoStep(step)).toEqual({ state: 'ok', apiKeyId: 'k1', credential: credentialOf(KEY) })
    expect(await checkOpencodeGoStep({ ...step, recentUsd: 0.01 })).toEqual({ state: 'no-room', keyName: 'Principal' })
    mocks.status.mockResolvedValue(status({ fiveHour: 6e8 + 1 }))
    expect((await checkOpencodeGoStep(step)).state).toBe('no-room')
  })

  it('relê a conta a cada chamada: a opção ligada entre dois passos já bloqueia o segundo', async () => {
    mocks.status.mockResolvedValueOnce(status()).mockResolvedValueOnce(status({ useBalance: true }))
    expect((await checkOpencodeGoStep(step)).state).toBe('ok')
    expect(await checkOpencodeGoStep(step)).toEqual({ state: 'balance-on', keyName: 'Principal' })
    expect(mocks.status).toHaveBeenCalledTimes(2)
  })

  it('confere a chave pedida, sem recorrer a outra; sem chave pedida, usa a primeira com espaço', async () => {
    mocks.pool.mockResolvedValue([KEY, KEY2])
    mocks.status.mockImplementation(async (apiKey: string) => status({ useBalance: apiKey === KEY.apiKey }))
    expect(await checkOpencodeGoStep(step)).toEqual({ state: 'ok', apiKeyId: 'k2', credential: credentialOf(KEY2) })
    expect(await checkOpencodeGoStep({ ...step, apiKeyId: 'k1' })).toEqual({ state: 'balance-on', keyName: 'Principal' })
    expect(await checkOpencodeGoStep({ ...step, apiKeyId: 'fora-de-uso' })).toEqual({ state: 'unknown', keyName: null })
  })

  it('segredo trocado no mesmo cadastro: nega sem consultar a conta nova', async () => {
    const first = await checkOpencodeGoStep(step)
    if (first.state !== 'ok') throw new Error('esperava espaço na cota')
    expect(JSON.stringify(first)).not.toContain(KEY.apiKey)
    expect((await checkOpencodeGoStep({ ...step, ...first })).state).toBe('ok')
    mocks.pool.mockResolvedValue([{ ...KEY, apiKey: 'oc_sk_outra_conta' }])
    mocks.status.mockClear()
    expect(await checkOpencodeGoStep({ ...step, ...first })).toEqual({ state: 'changed', keyName: 'Principal' })
    expect(mocks.status).not.toHaveBeenCalled()
  })

  it('o que não dá para provar bloqueia', async () => {
    for (const body of [status({ useBalance: null }), status({ endsAt: '2020-01-01T00:00:00Z' })]) {
      mocks.status.mockResolvedValueOnce(body)
      expect((await checkOpencodeGoStep(step)).state).toBe('unknown')
    }
    mocks.status.mockRejectedValueOnce(new Error('fora do ar'))
    expect((await checkOpencodeGoStep(step)).state).toBe('unknown')
    for (const raw of [undefined, { ...MODEL, cost: undefined }, { ...MODEL, go: null }]) {
      mocks.raw.mockResolvedValueOnce(raw)
      expect((await checkOpencodeGoStep(step)).state).toBe('unknown')
    }
  })

  it('modelo gratuito não desconta cota', async () => {
    mocks.raw.mockResolvedValue({ id: 'm', cost: { text: { input: { price: 0 }, output: { price: 0 } } }, go: { monthly_usage: null } })
    expect((await checkOpencodeGoStep(step)).state).toBe('ok')
  })
})

it('pior custo usa a maior tarifa: faixa de contexto, escrita de cache e horário de pico', () => {
  const raw = {
    id: 'm',
    cost: {
      text: { input: { price: 1, cache: { read: 0.1, write: { '5m': 2, '1h': 3 } }, overrides: [{ when: { context: { gt: 200_000 } }, price: 2, cache: { write: { '1h': 6 } } }] }, output: { price: 5, overrides: [{ price: 10 }] } },
      multipliers: [{ factor: 2 }],
    },
  }
  expect(opencodeGoWorstCostUsd(raw, 1_000_000, 1_000_000)).toBe(32)
  expect(opencodeGoWorstCostUsd({ id: 'm' }, 1, 1)).toBeNull()
})
