import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Guias (`/guias`, `/guias/server`): administração versionada com `rev`, exibição na tela e o teste. */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async (_entry: { acao: string }) => undefined), trigger: vi.fn(async () => undefined), warn: vi.fn() }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: mocks.warn, info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  hasRuntime: () => true,
  runtime: () => ({ realtime: { trigger: mocks.trigger }, logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }),
}))

import { GUIDE_WINDOW, guiasIntegration, guideSchemasFor, type GuideContent } from '@nandobfer/integracoes/modules/integrations/guias'
import {
  getCurrentGuide,
  guiasServer,
  markGuideOpened,
  reportMissingTargets,
  testGuias,
  type GuideUpdate,
  type GuidesStore,
  type StoredGuide,
  type StoredGuideVersion,
} from '@nandobfer/integracoes/modules/integrations/guias/server'

const ROUTES = [
  { padrao: '/{empresa}/dashboard', titulo: 'Dashboard', escopo: 'empresa' as const },
  { padrao: '/{empresa}/dashboard/vendas', titulo: 'Dashboard › Vendas', escopo: 'empresa' as const },
  { padrao: '/inicio', titulo: 'Início', escopo: 'global' as const },
]
const TARGETS = [
  { id: 'dash.kpis', caminho: 'Dashboard › indicadores', rota: '/{empresa}/dashboard', abridor: null },
  { id: 'inicio.lista', caminho: 'Início › lista', rota: '/inicio', abridor: null },
]
const isRoutePattern = (value: string) => ROUTES.some((route) => route.padrao === value)
const schemas = guideSchemasFor({ isRoutePattern, isDestination: (value) => isRoutePattern(value) && !value.includes('{id}'), targetExists: (id) => TARGETS.some((target) => target.id === id) })
const catalog = {
  routes: () => ROUTES,
  isRoutePattern,
  routeTitle: (rota: string) => ROUTES.find((route) => route.padrao === rota)?.titulo ?? rota,
  routeScope: (rota: string) => ROUTES.find((route) => route.padrao === rota)?.escopo ?? ('global' as const),
  matchRoute: (caminho: string) => (caminho.startsWith('/acme/dashboard/vendas') ? '/{empresa}/dashboard/vendas' : caminho.startsWith('/acme/dashboard') ? '/{empresa}/dashboard' : caminho === '/inicio' ? '/inicio' : null),
  routeChain: (padrao: string) => (padrao === '/{empresa}/dashboard/vendas' ? [padrao, '/{empresa}/dashboard'] : [padrao]),
  targetsForRoute: (rota: string) => TARGETS.filter((target) => target.rota === rota),
  targetPath: (id: string) => TARGETS.find((target) => target.id === id)?.caminho,
  targetAppliesTo: (id: string, rota: string) => TARGETS.some((target) => target.id === id && target.rota === rota),
}

let guides: StoredGuide[]
let versions: StoredGuideVersion[]
let views: Map<string, number>
let failVersion = false
let seq = 0
const store: GuidesStore = {
  list: async (situacao) => guides.filter((guide) => (situacao === 'ativos' ? !guide.arquivado && guide.ativo : situacao === 'inativos' ? !guide.arquivado && !guide.ativo : situacao === 'arquivados' ? guide.arquivado : true)),
  find: async (id) => {
    const found = guides.find((guide) => guide.id === id)
    return found ? { ...found, alvosAusentes: [...found.alvosAusentes] } : null
  },
  findActiveByRoute: async (rota) => guides.find((guide) => guide.rota === rota && guide.ativo && !guide.arquivado) ?? null,
  routesInUse: async () => guides.filter((guide) => !guide.arquivado).map((guide) => ({ rota: guide.rota, id: guide.id })),
  create: async (record) => {
    if (guides.some((guide) => guide.rota === record.rota && !guide.arquivado)) return null
    const guide: StoredGuide = { id: `g${++seq}`, rota: record.rota, ativo: false, arquivado: false, versaoAtiva: null, ultimaVersao: 0, rev: 0, rascunho: record.rascunho, rascunhoPor: record.rascunhoPor, rascunhoEm: new Date(), alvosAusentes: [] }
    guides.push(guide)
    return guide
  },
  update: async (id: string, rev: number, set: GuideUpdate) => {
    const guide = guides.find((item) => item.id === id)
    if (!guide || guide.rev !== rev) return null
    if (set.arquivado === false && guides.some((item) => item.id !== id && item.rota === guide.rota && !item.arquivado)) return 'duplicate'
    Object.assign(guide, set, { rev: guide.rev + 1 })
    return { ...guide }
  },
  versions: async (guideId, limit) => versions.filter((item) => item.guideId === guideId).sort((a, b) => b.versao - a.versao).slice(0, limit),
  versionsByPairs: async (pairs) => versions.filter((item) => pairs.some((pair) => pair.guideId === item.guideId && pair.versao === item.versao)),
  findVersion: async (guideId, versao) => versions.find((item) => item.guideId === guideId && item.versao === versao) ?? null,
  createVersion: async (record) => {
    if (failVersion) throw new Error('falha ao gravar')
    if (versions.some((item) => item.guideId === record.guideId && item.versao === record.versao)) return false
    versions.push(record)
    return true
  },
  findView: async (userId, guideId) => (views.has(`${userId}:${guideId}`) ? { versaoVista: views.get(`${userId}:${guideId}`)! } : null),
  markViewed: async (userId, guideId, versao) => {
    views.set(`${userId}:${guideId}`, Math.max(views.get(`${userId}:${guideId}`) ?? 0, versao))
  },
  recordMissingTarget: async (guideId, alvo, versao, at) => {
    const guide = guides.find((item) => item.id === guideId)!
    const found = guide.alvosAusentes.find((item) => item.alvo === alvo && item.versao === versao)
    if (found) found.vezes += 1
    else guide.alvosAusentes.push({ alvo, versao, ultimaVez: at, vezes: 1 })
  },
  publisherNames: async (ids) => new Map(ids.filter((id) => id !== 'sistema').map((id) => [id, `Pessoa ${id}`])),
}
const onOpened = vi.fn(async () => ({ sessaoId: 's1' }))
let factoryWarning: string | null = null
const adapter = () => guiasServer({ store, catalog, schemas, onOpened, ensureFactory: async () => factoryWarning })
const routes = () => adapter().routes!
const call = async (method: string, path: string, body?: unknown) => {
  const [pathname, query = ''] = path.split('?')
  const segments = pathname!.split('/')
  const route = routes().find((item) => {
    const pattern = item.path.split('/')
    return item.method === method && pattern.length === segments.length && pattern.every((part, index) => part.startsWith(':') || part === segments[index])
  })!
  const params = Object.fromEntries(route.path.split('/').flatMap((part, index) => (part.startsWith(':') ? [[part.slice(1), segments[index]!]] : [])))
  const request = new Request(`http://app/api/integrations/${pathname}${query ? `?${query}` : ''}`, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) })
  const response = await route.handler({ request, params, actor: { id: 'u1' } })
  return { status: response.status, body: await response.json() }
}
const content = (titulo: string, alvos: string[] = []): GuideContent => ({ titulo, passos: [{ id: 'p1', titulo: 'Passo', texto: 'Texto', alvos, pularSemAlvo: false, acoes: [] }] })

beforeEach(() => {
  vi.clearAllMocks()
  guides = []
  versions = []
  views = new Map()
  failVersion = false
  factoryWarning = null
  seq = 0
  adapter()
})

describe('definição e schemas', () => {
  it('id guides, origem biblioteca e a janela do guia com as mesmas chaves e limites', () => {
    const def = guiasIntegration()
    expect(def).toMatchObject({ id: 'guides', source: 'library', secretFields: [] })
    expect(def.publicFields.map((field) => [field.key, field.defaultValue, field.min, field.max])).toEqual([
      ['janelaLargura', GUIDE_WINDOW.largura.padrao, 320, 720],
      ['janelaAltura', GUIDE_WINDOW.altura.padrao, 320, 900],
    ])
  })

  it('os schemas recusam tela e elemento fora do catálogo', () => {
    expect(schemas.guideCreateSchema.safeParse({ rota: '/x', titulo: 'a' }).error?.issues[0]?.message).toBe('Escolha uma tela da lista')
    expect(schemas.guideContentSchema.safeParse(content('a', ['nao.existe'])).error?.issues[0]?.message).toBe('Elemento desconhecido')
  })
})

describe('administração', () => {
  it('cria, salva rascunho, publica (ativa na 1ª), torna ativa e audita cada passo', async () => {
    const created = await call('POST', 'guides/guias', { rota: '/{empresa}/dashboard', titulo: 'Dashboard' })
    expect(created.status).toBe(201)
    const id = created.body.data.id
    expect((await call('POST', 'guides/guias', { rota: '/{empresa}/dashboard', titulo: 'Outro' })).body.code).toBe('GUIDE_ROUTE_TAKEN')
    expect((await call('PUT', `guides/guias/${id}/rascunho`, { rev: 0, conteudo: content('Um', ['dash.kpis']) })).body.data.rev).toBe(1)
    expect((await call('PUT', `guides/guias/${id}/rascunho`, { rev: 0, conteudo: content('Dois') })).body.code).toBe('VERSION_CONFLICT')
    expect((await call('PUT', `guides/guias/${id}/rascunho`, { rev: 1, conteudo: content('Um', ['inicio.lista']) })).body.code).toBe('GUIDE_TARGET_OUTSIDE_ROUTE')
    expect((await call('POST', `guides/guias/${id}/versoes`, { rev: 1 })).body.data).toEqual({ versao: 1, rev: 2 })
    expect(guides[0]).toMatchObject({ ativo: true, versaoAtiva: 1, rascunho: null })
    expect((await call('POST', `guides/guias/${id}/versoes`, { rev: 2, conteudo: content('Um', ['dash.kpis']) })).body.code).toBe('GUIDE_UNCHANGED')
    await call('POST', `guides/guias/${id}/versoes`, { rev: 2, conteudo: content('Dois'), reexibir: true })
    expect((await call('POST', `guides/guias/${id}/versoes/1/ativar`, { rev: 3 })).body.data).toEqual({ versao: 1, rev: 4 })
    expect(mocks.audit.mock.calls.map(([entry]) => entry.acao)).toEqual(['CRIAR', 'ATUALIZAR', 'PUBLICAR', 'PUBLICAR', 'ATIVAR_VERSAO'])
    expect(mocks.trigger).toHaveBeenCalledWith('private-integration-guides', 'guides-updated', { guideId: id })
    const detail = (await call('GET', `guides/guias/${id}`)).body.data
    expect(detail).toMatchObject({ rotaTitulo: 'Dashboard', escopo: 'empresa', versaoAtiva: 1, historico: [{ versao: 2, reexibir: true }, { versao: 1 }] })
  })

  it('publicar com falha ao gravar a versão devolve o guia ao estado lido', async () => {
    const { id } = (await call('POST', 'guides/guias', { rota: '/inicio', titulo: 'Início' })).body.data
    failVersion = true
    expect((await call('POST', `guides/guias/${id}/versoes`, { rev: 0 })).status).toBe(500)
    expect(guides[0]).toMatchObject({ versaoAtiva: null, ultimaVersao: 0, ativo: false })
  })

  it('status: ativar sem versão 400; arquivar libera a rota; desarquivar com a rota ocupada 409', async () => {
    const { id } = (await call('POST', 'guides/guias', { rota: '/inicio', titulo: 'Início' })).body.data
    expect((await call('PATCH', `guides/guias/${id}`, { rev: 0, ativo: true })).body.code).toBe('GUIDE_NOT_PUBLISHED')
    expect((await call('PATCH', `guides/guias/${id}`, { rev: 0, arquivado: true })).body.data.rev).toBe(1)
    await call('POST', 'guides/guias', { rota: '/inicio', titulo: 'Novo' })
    expect((await call('PATCH', `guides/guias/${id}`, { rev: 1, arquivado: false })).body.code).toBe('GUIDE_ROUTE_TAKEN')
  })

  it('lista com o aviso dos guias de fábrica, rotas com o guia de cada uma e elementos da tela', async () => {
    factoryWarning = 'Não consegui publicar os guias de fábrica'
    await call('POST', 'guides/guias', { rota: '/inicio', titulo: 'Início' })
    expect((await call('GET', 'guides/guias?situacao=todos')).body.data).toMatchObject({ aviso: factoryWarning, guias: [{ rota: '/inicio', titulo: 'Início', temRascunho: true }] })
    expect((await call('GET', 'guides/rotas')).body.data.find((route: { padrao: string }) => route.padrao === '/inicio').guiaId).toBe('g1')
    expect((await call('GET', 'guides/elementos?rota=/inicio')).body.data).toEqual([TARGETS[1]])
    expect((await call('GET', 'guides/elementos?rota=/x')).status).toBe(400)
    expect((await call('DELETE', 'guides/guias/g1/rascunho?rev=x')).status).toBe(400)
  })
})

describe('exibição na tela', () => {
  async function published(rota: string, alvos: string[] = []) {
    const { id } = (await call('POST', 'guides/guias', { rota, titulo: 't' })).body.data
    await call('POST', `guides/guias/${id}/versoes`, { rev: 0, conteudo: content(`Guia ${rota}`, alvos) })
    return id as string
  }

  it('guia da aba cai na reserva da tela; primeira visita abre sozinho; aberto grava "já viu" e chama o app', async () => {
    const id = await published('/{empresa}/dashboard', ['dash.kpis'])
    expect(await getCurrentGuide('/acme/dashboard/vendas', 'u2')).toMatchObject({ guia: { id, versao: 1 }, exibirAgora: true })
    expect(await markGuideOpened(id, 1, 'u2', 'c1')).toEqual({ sessaoId: 's1' })
    expect(onOpened).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u2', companyId: 'c1', guide: expect.objectContaining({ id }) }))
    expect((await getCurrentGuide('/acme/dashboard', 'u2')).exibirAgora).toBe(false)
    expect(await getCurrentGuide('/fora', 'u2')).toEqual({ guia: null, exibirAgora: false })
  })

  it('elemento não encontrado só conta na versão ativa e soma as ocorrências', async () => {
    const id = await published('/{empresa}/dashboard', ['dash.kpis'])
    expect(await reportMissingTargets(id, 1, ['dash.kpis', 'outro'])).toEqual({ registrados: 1 })
    await reportMissingTargets(id, 1, ['dash.kpis'])
    expect(await reportMissingTargets(id, 9, ['dash.kpis'])).toEqual({ registrados: 0 })
    expect(guides[0]!.alvosAusentes).toMatchObject([{ alvo: 'dash.kpis', vezes: 2 }])
    expect((await call('GET', `guides/guias/${id}`)).body.data.alvosAusentes).toMatchObject([{ caminho: 'Dashboard › indicadores', passos: ['Passo'] }])
  })

  it('teste: aviso da fábrica e contagem dos ativos', async () => {
    factoryWarning = 'falhou a fábrica'
    const emit = vi.fn()
    await expect(testGuias({ id: 'guides', emit, signal: new AbortController().signal })).resolves.toBe('Sem guias ativos')
    expect(emit).toHaveBeenCalledWith('warn', 'falhou a fábrica')
    await published('/inicio')
    await expect(testGuias({ id: 'guides', emit, signal: new AbortController().signal })).resolves.toBe('Guias ativos')
  })
})
