import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

/** Integração Landing Page (`/landing/server`): versões imutáveis, conteúdo de fábrica e a página pública que nunca cai. */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async () => undefined), trigger: vi.fn(async () => undefined), warn: vi.fn(), fallbackWarn: vi.fn(), hasRuntime: true }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: mocks.warn, info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  hasRuntime: () => mocks.hasRuntime,
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))

import { landingIntegration, landingPublishSchemaFor } from '@nandobfer/integracoes/modules/integrations/landing'
import { getCurrentLandingContent, landingServer, testLanding, type StoredLandingVersion } from '@nandobfer/integracoes/modules/integrations/landing/server'

const contentSchema = z.strictObject({ titulo: z.string().trim().min(1, 'Informe o título'), secoes: z.array(z.string()) })
type Content = z.output<typeof contentSchema>
const FACTORY: Content = { titulo: 'Fábrica', secoes: ['a'] }

let versions: StoredLandingVersion[]
let failRead = false
const store = {
  list: async (limit: number) => {
    if (failRead) throw new Error('banco fora do ar')
    return [...versions].sort((a, b) => b.versao - a.versao).slice(0, limit)
  },
  find: async (versao: number) => versions.find((item) => item.versao === versao) ?? null,
  create: async (record: StoredLandingVersion) => {
    if (versions.some((item) => item.versao === record.versao)) return false
    versions.push(record)
    return true
  },
}
const adapter = () =>
  landingServer<Content>({
    store,
    contentSchema,
    defaultContent: FACTORY,
    auditEntity: 'LandingPagePlataforma',
    auditDetails: (content) => ({ secoes: content.secoes }),
    publisherNames: async (ids) => new Map(ids.map((id) => [id, `Pessoa ${id}`])),
    logger: { info: vi.fn(), warn: mocks.fallbackWarn, error: vi.fn() },
  })
const routeOf = (method: string) => adapter().routes!.find((item) => item.method === method && item.path === 'landing/versions')!
const call = async (method: string, query = '', body?: unknown) => {
  const request = new Request(`http://app/api/integrations/landing/versions${query}`, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) })
  const response = await routeOf(method).handler({ request, params: {}, actor: { id: 'u1' } })
  return { status: response.status, body: await response.json() }
}

beforeEach(() => {
  vi.clearAllMocks()
  versions = []
  failRead = false
  mocks.hasRuntime = true
  adapter()
})

describe('definição', () => {
  it('id de sempre, origem biblioteca, sem campos nem segredos', () => {
    expect(landingIntegration({ description: 'do app' })).toMatchObject({ id: 'landing', source: 'library', description: 'do app', publicFields: [], secretFields: [] })
  })

  it('o schema da publicação usa o conteúdo do app e o limite das notas', () => {
    const schema = landingPublishSchemaFor(contentSchema)
    expect(schema.parse({ conteudo: { titulo: ' x ', secoes: [] } })).toEqual({ conteudo: { titulo: 'x', secoes: [] }, notas: '' })
    expect(schema.safeParse({ conteudo: FACTORY, notas: 'a'.repeat(501) }).success).toBe(false)
  })
})

describe('publicação', () => {
  it('publica a versão 1 (201), audita com o resumo do app e avisa o card', async () => {
    expect(await call('POST', '', { conteudo: { titulo: 'Nova', secoes: ['b'] }, notas: 'primeira' })).toEqual({ status: 201, body: { success: true, data: { versao: 1 } } })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'LandingPagePlataforma', entidadeId: '1', acao: 'PUBLICAR', depois: { versao: 1, notas: 'primeira', secoes: ['b'] } }))
    expect(mocks.trigger).toHaveBeenCalledWith('private-integration-landing', 'landing-published', { versao: 1 })
    const overview = (await call('GET')).body.data
    expect(overview.vigente).toMatchObject({ versao: 1, publicadoPorNome: 'Pessoa u1', conteudo: { titulo: 'Nova' } })
    expect(overview.historico).toHaveLength(1)
  })

  it('igual ao de fábrica (sem publicação) ou à vigente: 400; corrida: 409; corpo inválido: 400', async () => {
    expect(await call('POST', '', { conteudo: FACTORY })).toMatchObject({ status: 400, body: { code: 'LANDING_UNCHANGED' } })
    await call('POST', '', { conteudo: { titulo: 'Nova', secoes: [] } })
    expect(await call('POST', '', { conteudo: { titulo: ' Nova ', secoes: [] } })).toMatchObject({ status: 400, body: { code: 'LANDING_UNCHANGED' } })
    const create = store.create
    store.create = async () => false
    expect(await call('POST', '', { conteudo: { titulo: 'Outra', secoes: [] } })).toMatchObject({ status: 409, body: { code: 'VERSION_CONFLICT' } })
    store.create = create
    expect((await call('POST', '', { conteudo: { titulo: '' } })).status).toBe(400)
  })

  it('?versao=N devolve a versão; inexistente 404; inválida 400', async () => {
    await call('POST', '', { conteudo: { titulo: 'Nova', secoes: [] } })
    expect((await call('GET', '?versao=1')).body.data.versao).toBe(1)
    expect((await call('GET', '?versao=9')).status).toBe(404)
    expect((await call('GET', '?versao=abc')).status).toBe(400)
  })
})

describe('página pública', () => {
  it('sem publicação: o de fábrica; com publicação: a vigente', async () => {
    expect(await getCurrentLandingContent()).toEqual(FACTORY)
    await call('POST', '', { conteudo: { titulo: 'Nova', secoes: [] } })
    expect(await getCurrentLandingContent()).toEqual({ titulo: 'Nova', secoes: [] })
  })

  it('versão gravada inválida vira a de fábrica, com aviso no log', async () => {
    versions.push({ versao: 1, conteudo: { titulo: 1 }, publicadoPor: 'u1', publicadoEm: new Date() })
    expect(await getCurrentLandingContent()).toEqual(FACTORY)
    expect(mocks.warn).toHaveBeenCalledWith(expect.objectContaining({ versao: 1 }), expect.stringContaining('inválido'))
  })

  it('banco fora do ar e sem a central (leitura pública): nunca lança, usa o de fábrica e avisa pelo logger do app', async () => {
    mocks.hasRuntime = false
    failRead = true
    expect(await getCurrentLandingContent()).toEqual(FACTORY)
    expect(mocks.fallbackWarn).toHaveBeenCalledWith(expect.objectContaining({ module: 'landing' }), expect.stringContaining('conteúdo de fábrica'))
  })
})

describe('teste de conexão', () => {
  it('sem versão: textos de fábrica; com versão: publicada', async () => {
    const emit = vi.fn()
    await expect(testLanding({ id: 'landing', emit, signal: new AbortController().signal })).resolves.toBe('Página de apresentação com os textos de fábrica')
    await call('POST', '', { conteudo: { titulo: 'Nova', secoes: [] } })
    await expect(testLanding({ id: 'landing', emit, signal: new AbortController().signal })).resolves.toBe('Página de apresentação publicada')
    expect(emit).toHaveBeenCalledWith('success', 'Versão vigente: 1')
  })
})
