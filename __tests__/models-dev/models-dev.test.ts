import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração "Preços de modelos (models.dev)" própria (`/models-dev`): definição, cópias do catálogo e teste. */

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), stored: new Map<string, { source: string; data: unknown; fetchedAt: Date }>() }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  dbConnect: vi.fn(async () => undefined),
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegrationConfig: vi.fn(async () => ({ apiUrl: 'https://models.example/api.json' })) }))
vi.mock('@nandobfer/integracoes/modules/server/debug', () => ({ integrationDebug: () => ({}), debugFetch: (_dbg: unknown, _label: string, url: string, init: RequestInit) => mocks.fetch(url, init) }))

import { MODELS_DEV_DEFAULT_CATALOG_URL, modelsDevIntegration, modelsDevPrice } from '@nandobfer/integracoes/modules/integrations/models-dev'
import { loadModelsDevCatalog, loadPriceCatalog, modelsDevServer, resetPriceCatalogsForTests, testModelsDev } from '@nandobfer/integracoes/modules/integrations/models-dev/server'

const model = {
  updateOne: vi.fn(async (filter: { source: string }, update: { $set: { data: unknown; fetchedAt: Date } }) => {
    mocks.stored.set(filter.source, { source: filter.source, ...update.$set })
    return {}
  }),
  findOne: (filter: { source: string }) => ({ lean: async () => mocks.stored.get(filter.source) ?? null }),
}

const API = { anthropic: { models: { 'claude-x': { cost: { input: 3, output: 15, cache_read: 0.3 } } } }, openai: { models: {} }, google: { models: {} } }
const ok = () => new Response(JSON.stringify(API), { status: 200 })

beforeEach(() => {
  vi.clearAllMocks()
  mocks.stored.clear()
  resetPriceCatalogsForTests()
  modelsDevServer({ model: () => model as never })
})

describe('definição', () => {
  it('mantém o id e o campo de sempre e aparece como integração da biblioteca', () => {
    const def = modelsDevIntegration()
    expect(def.id).toBe('models_dev')
    expect(def.source).toBe('library')
    expect(def.publicFields.map((field) => [field.key, field.defaultValue])).toEqual([['apiUrl', MODELS_DEV_DEFAULT_CATALOG_URL]])
  })

  it('preço do modelo a partir do catálogo (sem sufixo de data)', () => {
    const price = modelsDevPrice({ anthropic: { 'claude-x': { input: 3, output: 15 } } }, 'anthropic', 'claude-x-20260101', null)
    expect(price?.tiers[0]?.rates).toMatchObject({ inputPerMTok: 3, outputPerMTok: 15 })
  })
})

describe('cópias do catálogo', () => {
  it('lê, guarda em memória e grava a cópia boa no modelo injetado', async () => {
    mocks.fetch.mockResolvedValue(ok())
    const first = await loadModelsDevCatalog()
    expect(first?.data.anthropic?.['claude-x']).toBeTruthy()
    await loadModelsDevCatalog()
    expect(mocks.fetch).toHaveBeenCalledTimes(1)
    await vi.waitFor(() => expect(mocks.stored.has('models.dev')).toBe(true))
  })

  it('fonte fora sem cópia em memória: vale a do banco; dentro da janela de falha não busca de novo', async () => {
    mocks.stored.set('fonte', { source: 'fonte', data: { a: 1 }, fetchedAt: new Date('2026-01-01T00:00:00Z') })
    const fetcher = vi.fn(async () => {
      throw new Error('fora')
    })
    await expect(loadPriceCatalog('fonte', 'Fonte', fetcher)).resolves.toEqual({ data: { a: 1 }, at: '2026-01-01T00:00:00.000Z' })
    await loadPriceCatalog('fonte', 'Fonte', fetcher)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})

describe('teste de conexão', () => {
  const context = () => ({ id: 'models_dev', emit: vi.fn(), signal: new AbortController().signal })

  it('sucesso com a contagem por provedor', async () => {
    mocks.fetch.mockResolvedValue(ok())
    await expect(testModelsDev(context())).resolves.toBe('Catálogo de preços disponível (anthropic: 1, openai: 0, gemini: 0)')
  })

  it('fora do ar e sem cópia: falha legível', async () => {
    mocks.fetch.mockResolvedValue(new Response('x', { status: 500 }))
    await expect(testModelsDev(context())).rejects.toThrow('O models.dev não respondeu e não há cópia anterior do catálogo')
  })
})
