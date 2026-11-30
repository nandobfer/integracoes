import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

/** Integração Planos (`/planos`, `/planos/server`): regras da lista, gravação com versão otimista e a lista pública. */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async () => undefined), trigger: vi.fn(async () => undefined), warn: vi.fn(), error: vi.fn() }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: mocks.warn, info: vi.fn(), error: mocks.error, debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  hasRuntime: () => true,
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))

import { planosIntegration, plansUpdateSchemaFor, reorderPlans, upsertPlan } from '@nandobfer/integracoes/modules/integrations/planos'
import { getPublicPlans, planosServer, testPlanos, type PlansState } from '@nandobfer/integracoes/modules/integrations/planos/server'

const planSchema = z.strictObject({ id: z.string(), nome: z.string().min(1), preco: z.number(), destaque: z.boolean(), padrao: z.boolean(), ativo: z.boolean() })
type Plan = z.output<typeof planSchema>
const updateSchema = plansUpdateSchemaFor({ plan: planSchema, extras: { texto: z.string().min(1).optional() } })
const plan = (id: string, extra: Partial<Plan> = {}): Plan => ({ id, nome: `Plano ${id}`, preco: 10, destaque: false, padrao: false, ativo: true, ...extra })

let state: PlansState<Plan>
const onChanged = vi.fn()
const store = {
  read: async () => state,
  write: async (next: { planos: Plan[]; extras: Record<string, unknown>; version: number }) => {
    const before = state
    if (before.version !== next.version) return { applied: false, before }
    const defined = Object.fromEntries(Object.entries(next.extras).filter(([, value]) => value !== undefined))
    state = { planos: next.planos, version: before.version + 1, extras: { ...before.extras, ...defined } }
    return { applied: true, before }
  },
}
const adapter = () => planosServer<Plan>({ store, updateSchema, onChanged, auditEntity: 'PlanosPlataforma', auditEntityId: 'global', texts: { defaultPlan: (nome) => `Plano padrão das empresas: ${nome}` } })
const call = async (method: 'GET' | 'PUT', body?: unknown) => {
  const route = adapter().routes!.find((item) => item.method === method && item.path === 'planos/settings')!
  const request = new Request('http://app/api/integrations/planos/settings', { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) })
  const response = await route.handler({ request, params: {}, actor: { id: 'u1' } })
  return { status: response.status, body: await response.json() }
}

beforeEach(() => {
  vi.clearAllMocks()
  state = { planos: [], version: 0, extras: { texto: 'Assinar' } }
  adapter()
})

describe('regras da lista', () => {
  it('definição de sempre (origem biblioteca, sem campos)', () => {
    expect(planosIntegration()).toMatchObject({ id: 'planos', source: 'library', publicFields: [], secretFields: [] })
  })

  it('ao menos um, exatamente um padrão ativo, no máximo um destaque e ids únicos', () => {
    const parse = (planos: Plan[]) => updateSchema.safeParse({ planos, version: 0 })
    expect(parse([]).error?.issues[0]?.message).toBe('Cadastre ao menos um plano')
    expect(parse([plan('a')]).error?.issues[0]?.message).toBe('Marque exatamente um plano como padrão')
    expect(parse([plan('a', { padrao: true, ativo: false })]).error?.issues[0]?.message).toBe('O plano padrão precisa estar ativo')
    expect(parse([plan('a', { padrao: true, destaque: true }), plan('b', { destaque: true })]).error?.issues[0]?.message).toBe('Só um plano pode ter o selo "Mais escolhido"')
    expect(parse([plan('a', { padrao: true }), plan('a')]).error?.issues[0]?.message).toBe('Planos repetidos')
    expect(parse([plan('a', { padrao: true })]).success).toBe(true)
  })

  it('upsert tira o selo e o padrão dos outros; reorder segue os ids', () => {
    const list = [plan('a', { padrao: true, destaque: true }), plan('b')]
    expect(upsertPlan(list, plan('b', { padrao: true, destaque: true })).map((item) => [item.id, item.padrao, item.destaque])).toEqual([
      ['a', false, false],
      ['b', true, true],
    ])
    expect(reorderPlans(list, ['b', 'a']).map((item) => item.id)).toEqual(['b', 'a'])
  })
})

describe('gravação', () => {
  it('salva a lista, mantém o extra omitido, audita antes/depois, chama o app e avisa o card', async () => {
    const planos = [plan('a', { padrao: true })]
    expect(await call('PUT', { planos, version: 0 })).toEqual({ status: 200, body: { success: true, data: { planos, texto: 'Assinar', version: 1 } } })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'PlanosPlataforma', entidadeId: 'global', acao: 'ATUALIZAR', antes: { planos: [], texto: 'Assinar' }, depois: { planos, texto: 'Assinar' } }))
    expect(onChanged).toHaveBeenCalledWith([], planos, 'u1')
    expect(mocks.trigger).toHaveBeenCalledWith('private-integration-planos', 'plans-updated', { version: 1 })
    expect((await call('GET')).body.data).toEqual({ planos, texto: 'Assinar', version: 1 })
  })

  it('versão divergente: 409 sem auditoria; falha do gancho do app só vai para o log', async () => {
    expect(await call('PUT', { planos: [plan('a', { padrao: true })], version: 5 })).toMatchObject({ status: 409, body: { code: 'VERSION_CONFLICT' } })
    expect(mocks.audit).not.toHaveBeenCalled()
    onChanged.mockRejectedValueOnce(new Error('falhou'))
    expect((await call('PUT', { planos: [plan('a', { padrao: true })], version: 0 })).status).toBe(200)
    expect(mocks.error).toHaveBeenCalled()
  })

  it('corpo inválido: 400 pelo schema do app', async () => {
    expect((await call('PUT', { planos: [], version: 0 })).status).toBe(400)
  })
})

describe('lista pública e teste', () => {
  it('só os ativos, na ordem, sem ativo/padrão; banco fora do ar: lista vazia', async () => {
    state = { planos: [plan('a', { padrao: true }), plan('b', { ativo: false }), plan('c')], version: 1, extras: {} }
    expect(await getPublicPlans()).toEqual([
      { id: 'a', nome: 'Plano a', preco: 10, destaque: false },
      { id: 'c', nome: 'Plano c', preco: 10, destaque: false },
    ])
    const read = store.read
    store.read = async () => {
      throw new Error('fora do ar')
    }
    expect(await getPublicPlans()).toEqual([])
    store.read = read
  })

  it('teste mostra os textos do app para o plano padrão', async () => {
    state = { planos: [plan('a', { padrao: true, nome: 'Pro' })], version: 1, extras: {} }
    const emit = vi.fn()
    await expect(testPlanos({ id: 'planos', emit, signal: new AbortController().signal })).resolves.toBe('Planos carregados')
    expect(emit).toHaveBeenCalledWith('success', '1 plano(s) cadastrado(s), 1 ativo(s) na página inicial')
    expect(emit).toHaveBeenCalledWith('success', 'Plano padrão das empresas: Pro')
  })
})
