import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Termos e privacidade (`/termos/server`): versões imutáveis, vigente, aceite e o armazenamento do app. */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async () => undefined), trigger: vi.fn(async () => undefined) }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))

import { termosIntegration } from '@nandobfer/integracoes/modules/integrations/termos'
import { acceptLegal, getMyLegal, publishLegalVersion, termosServer, testTermos, type StoredLegalVersion } from '@nandobfer/integracoes/modules/integrations/termos/server'

let versions: StoredLegalVersion[]
let acceptance: Map<string, { versao: number; aceitoEm: Date }>
const onPublished = vi.fn()
const store = {
  list: async (limit: number) => [...versions].sort((a, b) => b.versao - a.versao).slice(0, limit),
  find: async (versao: number) => versions.find((item) => item.versao === versao) ?? null,
  create: async (record: StoredLegalVersion) => {
    if (versions.some((item) => item.versao === record.versao)) return false
    versions.push(record)
    return true
  },
  readAcceptance: async (userId: string) => acceptance.get(userId) ?? null,
  writeAcceptance: async (userId: string, versao: number, at: Date) => {
    if (userId === 'inativo') return false
    acceptance.set(userId, { versao, aceitoEm: at })
    return true
  },
}
const adapter = () => termosServer({ store, onPublished, publisherNames: async (ids) => new Map(ids.map((id) => [id, `Pessoa ${id}`])), auditEntity: 'TermosPlataforma' })
const routeOf = (method: string) => adapter().routes!.find((item) => item.method === method && item.path === 'termos/versions')!
const call = async (method: string, query = '', body?: unknown) => {
  const request = new Request(`http://app/api/integrations/termos/versions${query}`, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) })
  const response = await routeOf(method).handler({ request, params: {}, actor: { id: 'u1' } })
  return { status: response.status, body: await response.json() }
}
const texts = { termosDeUso: '# Termos', politicaPrivacidade: '# Privacidade', notas: 'primeira' }

beforeEach(() => {
  vi.clearAllMocks()
  versions = []
  acceptance = new Map()
  adapter()
})

describe('definição', () => {
  it('id de sempre como integração da biblioteca', () => {
    expect(termosIntegration()).toMatchObject({ id: 'termos', source: 'library', publicFields: [], secretFields: [] })
  })
})

describe('publicação', () => {
  it('publica a versão 1 (201), avisa o app e o card e audita com a entidade do app', async () => {
    expect(await call('POST', '', texts)).toEqual({ status: 201, body: { success: true, data: { versao: 1 } } })
    expect(onPublished).toHaveBeenCalledWith(1)
    expect(mocks.trigger).toHaveBeenCalledWith('private-integration-termos', 'legal-published', { versao: 1 })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'TermosPlataforma', entidadeId: '1', acao: 'PUBLICAR' }))
    const overview = (await call('GET')).body.data
    expect(overview.vigente).toMatchObject({ versao: 1, publicadoPorNome: 'Pessoa u1', termosDeUso: '# Termos' })
    expect(overview.historico).toHaveLength(1)
  })

  it('textos iguais à vigente: 400; corrida perdida: 409; corpo inválido: 400', async () => {
    await call('POST', '', texts)
    expect(await call('POST', '', texts)).toMatchObject({ status: 400, body: { code: 'LEGAL_UNCHANGED' } })
    const create = store.create
    store.create = async () => false
    expect(await call('POST', '', { ...texts, termosDeUso: 'outro' })).toMatchObject({ status: 409, body: { code: 'VERSION_CONFLICT' } })
    store.create = create
    expect((await call('POST', '', { termosDeUso: '' })).status).toBe(400)
  })

  it('?versao=N devolve a versão; inexistente 404; inválida 400', async () => {
    await call('POST', '', texts)
    expect((await call('GET', '?versao=1')).body.data.versao).toBe(1)
    expect((await call('GET', '?versao=9')).status).toBe(404)
    expect((await call('GET', '?versao=abc')).status).toBe(400)
  })

  it('base esperada (MON-13): outra vigente dá 409 LEGAL_BASE_CHANGED sem gravar; a origem vai só para a auditoria', async () => {
    await call('POST', '', texts)
    await expect(publishLegalVersion({ ...texts, termosDeUso: 'novo' }, 'u2', { expectedCurrent: 0 })).rejects.toMatchObject({ status: 409, code: 'LEGAL_BASE_CHANGED' })
    expect(versions).toHaveLength(1)
    expect(await publishLegalVersion({ ...texts, termosDeUso: 'novo' }, 'u2', { expectedCurrent: 1, audit: { origem: 'agente', canal: 'mcp', sessaoId: 's1' } })).toEqual({ versao: 2 })
    expect(versions[1]).not.toHaveProperty('origem')
    expect(mocks.audit).toHaveBeenLastCalledWith(expect.objectContaining({ acao: 'PUBLICAR', depois: expect.objectContaining({ versao: 2, origem: 'agente', canal: 'mcp', sessaoId: 's1' }) }))
  })
})

describe('aceite', () => {
  it('só a vigente vale; aceite gravado zera a pendência; usuário inativo é 401', async () => {
    await call('POST', '', texts)
    expect((await getMyLegal('u2')).aceiteNecessario).toBe(true)
    await expect(acceptLegal(2, 'u2', 1)).rejects.toMatchObject({ status: 409, code: 'LEGAL_VERSION_OUTDATED' })
    await expect(acceptLegal(1, 'u2', 1)).resolves.toMatchObject({ versao: 1 })
    expect(await getMyLegal('u2')).toMatchObject({ versaoAceita: 1, aceiteNecessario: false })
    await expect(acceptLegal(1, 'inativo', 1)).rejects.toMatchObject({ status: 401 })
  })
})

describe('teste de conexão', () => {
  it('sem versão: aviso de cadastro fechado; com versão: publicados', async () => {
    const emit = vi.fn()
    await expect(testTermos({ id: 'termos', emit, signal: new AbortController().signal })).resolves.toBe('Termos não publicados')
    expect(emit).toHaveBeenCalledWith('warn', expect.stringContaining('cadastro de novos usuários fica fechado'))
    await call('POST', '', texts)
    await expect(testTermos({ id: 'termos', emit, signal: new AbortController().signal })).resolves.toBe('Termos publicados')
  })
})
