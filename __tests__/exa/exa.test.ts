import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Exa.ai (`/exa`): definição, cliente com a identidade do app, falhas que não lançam e teste. */

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), values: {} as Record<string, unknown> }))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegrationConfig: vi.fn(async () => mocks.values) }))
vi.mock('@nandobfer/integracoes/modules/server/debug', () => ({ integrationDebug: () => ({}), debugFetch: (_dbg: unknown, _label: string, url: string, init: RequestInit) => mocks.fetch(url, init) }))

import { exaIntegration } from '@nandobfer/integracoes/modules/integrations/exa'
import { EXA_DEFAULT_USER_AGENT, configureExa, exaContents, exaSearch, exaServer, testExa } from '@nandobfer/integracoes/modules/integrations/exa/server'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const context = () => ({ id: 'exa', emit: vi.fn(), signal: new AbortController().signal })

beforeEach(() => {
  vi.clearAllMocks()
  mocks.values = { apiKey: 'exa-key' }
  configureExa({ userAgent: EXA_DEFAULT_USER_AGENT })
})

describe('definição', () => {
  it('mantém o id e o segredo de sempre e aparece como integração da biblioteca', () => {
    const def = exaIntegration({ description: 'Motor do app' })
    expect(def.id).toBe('exa')
    expect(def.source).toBe('library')
    expect(def.description).toBe('Motor do app')
    expect(def.secretFields.map((field) => [field.key, field.env])).toEqual([['apiKey', ['EXA_API_KEY']]])
  })
})

describe('cliente', () => {
  it('envia a chave e a identidade injetada pelo app; sem configuração, a identidade neutra', async () => {
    mocks.fetch.mockResolvedValue(json({ results: [{ title: ' Acme ', url: 'https://acme.example', text: ' texto ' }], costDollars: { total: 0.005 } }))
    const neutral = await exaSearch({ query: 'acme', numResults: 1 })
    expect(neutral).toMatchObject({ ok: true, data: [{ title: 'Acme', url: 'https://acme.example', text: 'texto' }], costUsd: 0.005 })
    expect(mocks.fetch.mock.calls[0]![1].headers).toMatchObject({ 'x-api-key': 'exa-key', 'User-Agent': EXA_DEFAULT_USER_AGENT })
    exaServer({ userAgent: 'meu-app' })
    await exaSearch({ query: 'acme', numResults: 1 })
    expect(mocks.fetch.mock.calls[1]![1].headers).toMatchObject({ 'User-Agent': 'meu-app' })
  })

  it('páginas não lidas voltam com o motivo, na ordem pedida', async () => {
    mocks.fetch.mockResolvedValue(json({ results: [{ title: 'A', url: 'https://a' }], statuses: [{ id: 'https://b', status: 'error', error: { tag: 'CRAWL_NOT_FOUND' } }] }))
    const out = await exaContents({ urls: ['https://a', 'https://b'] })
    expect(out).toMatchObject({ ok: true, data: [{ url: 'https://a', title: 'A', text: '' }, { url: 'https://b', error: 'CRAWL_NOT_FOUND' }] })
  })

  it('sem chave, HTTP de erro e resposta estranha viram { ok: false } sem lançar', async () => {
    mocks.values = {}
    await expect(exaSearch({ query: 'x', numResults: 1 })).resolves.toMatchObject({ ok: false, error: 'Chave do Exa.ai não configurada' })
    mocks.values = { apiKey: 'k' }
    mocks.fetch.mockResolvedValueOnce(new Response('x', { status: 401 }))
    await expect(exaSearch({ query: 'x', numResults: 1 })).resolves.toMatchObject({ ok: false, error: 'O Exa.ai respondeu HTTP 401' })
    mocks.fetch.mockResolvedValueOnce(json({ results: 'nada' }))
    await expect(exaSearch({ query: 'x', numResults: 1 })).resolves.toMatchObject({ ok: false, error: 'Resposta do Exa.ai fora do formato esperado' })
  })
})

describe('teste de conexão', () => {
  it('sucesso com uma busca mínima', async () => {
    mocks.fetch.mockResolvedValue(json({ results: [{ url: 'https://a' }] }))
    await expect(testExa(context())).resolves.toBe('Exa.ai respondendo')
  })

  it('sem chave: falha legível', async () => {
    mocks.values = {}
    await expect(testExa(context())).rejects.toThrow('API key do Exa.ai não configurada')
  })
})
