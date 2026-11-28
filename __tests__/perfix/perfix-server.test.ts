import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Perfix (`/perfix/server`): injeções do app, rotas, versão pelo GitHub e teste de conexão. */

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))

import { DomainError } from '@nandobfer/integracoes'
import { perfixIntegration } from '@nandobfer/integracoes/modules/integrations/perfix'
import { checkPerfixUpdate, getPerfixCatalog, perfixServer, resetPerfixUpdateCache, testPerfix } from '@nandobfer/integracoes/modules/integrations/perfix/server'

const role = (id: string, extra: Record<string, unknown> = {}) => ({ id, nome: id, slug: id, cor: null, ativo: true, posicao: 1, acessoTotal: false, permissoes: 3, escopos: [], ...extra })

const app = {
  permissionCount: () => 120,
  scopes: () => [{ name: 'empresa', label: 'Empresa', description: 'Só as vinculadas', requires: null }],
  roles: vi.fn(async () => [role('admin', { acessoTotal: true })]),
  groups: vi.fn(async () => [{ id: 'g1', nome: 'Acme', slug: 'acme' }]),
  groupRoles: vi.fn(async (groupId: string) => {
    if (groupId !== 'g1') throw new DomainError(404, 'Não encontrado', 'NOT_FOUND')
    return [role('vendedor')]
  }),
  signupSettings: {
    read: vi.fn(async (): Promise<{ defaultRoleId: string | null; version: number; roleOptions: Array<{ id: string; nome: string }>; closedReason: string | null }> => ({ defaultRoleId: 'r1', version: 2, roleOptions: [{ id: 'r1', nome: 'Cliente' }], closedReason: null })),
    update: vi.fn(async (input: { defaultRoleId: string | null; version: number }) => {
      if (input.version !== 2) throw new DomainError(409, 'Outra pessoa alterou', 'VERSION_CONFLICT')
      return { defaultRoleId: input.defaultRoleId, version: 3 }
    }),
  },
}

const fetcher = vi.fn()
const github = (tags: unknown, compare: unknown) => {
  fetcher.mockReset()
  fetcher.mockImplementation(async (url: string) => new Response(JSON.stringify(url.includes('/tags') ? tags : compare), { status: 200 }))
}

const adapter = () => perfixServer({ ...app, repository: 'dono/Perfix', userAgent: 'meu-app', fetcher, root: '/nao-existe' })
const routeOf = (method: string, path: string) => adapter().routes!.find((item) => item.method === method && item.path === path)!
const call = async (method: string, path: string, params: Record<string, string> = {}, body?: unknown) => {
  const request = new Request('http://app/api/integrations/' + path, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) })
  const response = await routeOf(method, path).handler({ request, params, actor: { id: 'u1' } as never })
  return { status: response.status, body: await response.json() }
}

beforeEach(() => {
  vi.clearAllMocks()
  resetPerfixUpdateCache()
  github([{ name: 'v1.0.0', commit: { sha: 'a'.repeat(40) } }], { ahead_by: 0 })
})

describe('definição', () => {
  it('id de sempre, sem campos, como integração da biblioteca', () => {
    const def = perfixIntegration({ permissions: { view: 'integrations.perfix.view', edit: 'integrations.perfix.edit' } })
    expect(def).toMatchObject({ id: 'perfix', source: 'library', publicFields: [], secretFields: [] })
  })
})

describe('rotas', () => {
  it('visão geral junta o catálogo, os escopos, os perfis e os grupos que o app informa para quem pede', async () => {
    const { status, body } = await call('GET', 'perfix/visao-geral')
    expect(status).toBe(200)
    expect(body.data).toMatchObject({ permissoes: 120, escopos: [{ name: 'empresa' }], perfisGlobais: [{ id: 'admin' }], empresas: [{ id: 'g1' }] })
    expect(app.groups).toHaveBeenCalledWith(expect.objectContaining({ actor: { id: 'u1' } }))
  })

  it('perfis do grupo: o 404 do app passa como está (inexistente e fora do alcance iguais)', async () => {
    expect((await call('GET', 'perfix/empresas/:groupId/perfis', { groupId: 'g1' })).body.data).toEqual([role('vendedor')])
    expect(await call('GET', 'perfix/empresas/:groupId/perfis', { groupId: 'outra' })).toEqual({ status: 404, body: { success: false, error: 'Não encontrado', code: 'NOT_FOUND' } })
  })

  it('perfil padrão: lê, troca com a versão e devolve o conflito do app; corpo inválido é 400', async () => {
    expect((await call('GET', 'perfix/settings')).body.data.defaultRoleId).toBe('r1')
    expect((await call('PATCH', 'perfix/settings', {}, { defaultRoleId: null, version: 2 })).body.data).toEqual({ defaultRoleId: null, version: 3 })
    expect((await call('PATCH', 'perfix/settings', {}, { defaultRoleId: 'r1', version: 1 })).status).toBe(409)
    expect((await call('PATCH', 'perfix/settings', {}, { defaultRoleId: 'r1', version: 2, extra: true })).status).toBe(400)
    expect(app.signupSettings.update).toHaveBeenCalledTimes(2)
  })

  it('a troca do perfil padrão pede edição; as leituras, visualização', () => {
    expect(routeOf('PATCH', 'perfix/settings').action).toBeUndefined()
    expect(routeOf('GET', 'perfix/settings').method).toBe('GET')
  })
})

describe('catálogo', () => {
  it('permissões, escopos e perfis globais sem chamar os grupos', async () => {
    adapter()
    await expect(getPerfixCatalog()).resolves.toEqual({ permissoes: 120, escopos: [expect.objectContaining({ name: 'empresa' })], perfisGlobais: [expect.objectContaining({ id: 'admin' })] })
    expect(app.groups).not.toHaveBeenCalled()
  })
})

describe('versão nova', () => {
  it('usa o repositório e a identidade do app e guarda 1 h em cache', async () => {
    adapter()
    github([{ name: 'v1.1.0', commit: { sha: 'b'.repeat(40) } }], { ahead_by: 4 })
    const check = await checkPerfixUpdate('a'.repeat(40), { now: 0 })
    expect(check).toMatchObject({ status: 'ok', behindMain: 4, atLatestTag: false, latestTag: { name: 'v1.1.0' } })
    expect(fetcher.mock.calls[0]![0]).toBe('https://api.github.com/repos/dono/Perfix/tags?per_page=1')
    expect(fetcher.mock.calls[0]![1].headers['User-Agent']).toBe('meu-app')
    await checkPerfixUpdate('a'.repeat(40), { now: 30 * 60_000 })
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('GitHub fora vira aviso, nunca erro', async () => {
    adapter()
    fetcher.mockReset()
    fetcher.mockResolvedValue(new Response('x', { status: 403 }))
    await expect(checkPerfixUpdate('abc')).resolves.toMatchObject({ status: 'error', message: 'Não foi possível verificar versão nova' })
  })
})

describe('teste de conexão', () => {
  const context = () => ({ id: 'perfix', emit: vi.fn(), signal: new AbortController().signal })

  it('sem o commit fixado (raiz sem package.json) e com o cadastro aberto: aviso do GitHub', async () => {
    adapter()
    await expect(testPerfix(context())).resolves.toEqual({ status: 'warn', message: 'Perfix carregado, com aviso: GitHub inacessível' })
  })

  it('sem perfil padrão válido: avisa que o cadastro fica fechado', async () => {
    adapter()
    app.signupSettings.read.mockResolvedValueOnce({ defaultRoleId: null, version: 1, roleOptions: [], closedReason: null })
    const result = await testPerfix(context())
    expect(result).toMatchObject({ status: 'warn', message: expect.stringContaining('cadastro de novos usuários fechado') })
  })

  it('roda sem requisição (agendador): não lê os grupos, que dependem da sessão de quem pede', async () => {
    adapter()
    app.groups.mockRejectedValue(new Error('`headers` was called outside a request scope'))
    try {
      await expect(testPerfix(context())).resolves.toEqual({ status: 'warn', message: 'Perfix carregado, com aviso: GitHub inacessível' })
      expect(app.groups).not.toHaveBeenCalled()
    } finally {
      app.groups.mockReset()
      app.groups.mockImplementation(async () => [{ id: 'g1', nome: 'Acme', slug: 'acme' }])
    }
  })

  it('falha real ao ler os perfis reprova com a mensagem do app', async () => {
    adapter()
    app.roles.mockRejectedValueOnce(new Error('banco fora'))
    await expect(testPerfix(context())).rejects.toThrow('Não foi possível ler os perfis: banco fora')
  })

  it('sem administrador ativo: reprova', async () => {
    adapter()
    app.roles.mockResolvedValueOnce([role('admin', { acessoTotal: true, ativo: false })])
    await expect(testPerfix(context())).rejects.toThrow('O perfil Administrador (acesso total) não está ativo')
  })
})
