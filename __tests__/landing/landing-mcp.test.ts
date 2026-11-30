import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Ferramentas MCP do editor da Landing Page: as mesmas funções da tela (rascunho, publicação, arquivos e agentes), a
 * capacidade conferida em toda chamada, a entrada validada e o catálogo sem nenhuma ferramenta que crie acesso.
 */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async (_entry: unknown) => undefined), trigger: vi.fn(async (_channel: string, _event: string, _payload: unknown) => undefined) }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  hasRuntime: () => true,
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))

import type { LandingAbilities, LandingAiAgentSettings, LandingDocument } from '@nandobfer/integracoes/modules/integrations/landing'
import {
  landingEditorContentOptions,
  landingServer,
  waitLandingAiIdle,
  type LandingAiStore,
  type LandingFileStore,
  type LandingLockStore,
  type StoredLandingAiProposal,
  type StoredLandingDraft,
  type StoredLandingLock,
  type StoredLandingVersion,
} from '@nandobfer/integracoes/modules/integrations/landing/server'
import { LANDING_MCP_TOOLS, landingMcpToolList, landingMcpToolsFor, runLandingMcpTool, type LandingMcpContext } from '@nandobfer/integracoes/modules/integrations/landing/mcp'
import { DomainError } from '@nandobfer/integracoes/modules/server/services'
import { factory, testModel } from './fixtures'

let versions: StoredLandingVersion[]
let draft: (Omit<StoredLandingDraft, 'documento'> & { documento: LandingDocument }) | null
let locks: StoredLandingLock[]
let proposals: Map<string, StoredLandingAiProposal>
let answers: string[]
const files = new Map<string, { id: string; finalidade: string; chave: string; tipo: string; nome: string }>()
const enabled: LandingAiAgentSettings = { enabled: true, provider: 'anthropic', model: 'claude', agent: null, variant: null, temperature: null, maxOutputTokens: null, fallbacks: [], instrucoes: '' }
const ALL: LandingAbilities = { ver: true, editar: true, ia: true, publicar: true }

const expired = (lock: StoredLandingLock, before: { sinal: Date; interacao: Date }) => lock.sinalEm < before.sinal || (lock.motivo !== 'ia' && lock.interacaoEm < before.interacao)
const lockStore: LandingLockStore = {
  list: async () => locks.map((lock) => ({ ...lock })),
  acquire: async (lock, before) => {
    const current = locks.find((item) => item.blocoId === lock.blocoId)
    if (current && current.clientId !== lock.clientId && !expired(current, before)) return false
    locks = [...locks.filter((item) => item.blocoId !== lock.blocoId), lock]
    return true
  },
  heartbeat: async () => undefined,
  heartbeatProposal: async (propostaId, now) => {
    for (const lock of locks) if (lock.propostaId === propostaId) lock.sinalEm = now
  },
  release: async (blocoId, clientId, includeAi) => {
    const before = locks.length
    locks = locks.filter((item) => !(item.blocoId === blocoId && item.clientId === clientId && (includeAi || item.motivo !== 'ia')))
    return locks.length !== before
  },
  releaseExpired: async (before) => {
    const gone = locks.filter((lock) => expired(lock, before)).map((lock) => lock.blocoId)
    locks = locks.filter((lock) => !expired(lock, before))
    return gone
  },
}
const aiStore: LandingAiStore = {
  create: async (proposal) => void proposals.set(proposal.id, structuredClone(proposal)),
  get: async (id) => structuredClone(proposals.get(id) ?? null),
  update: async (id, patch) => void proposals.set(id, { ...proposals.get(id)!, ...structuredClone(patch) }),
  listOpen: async () => [...proposals.values()],
  getConversation: async () => [],
  appendConversation: async () => undefined,
}
const fileStore: LandingFileStore = {
  put: async () => undefined,
  get: async () => ({ body: Buffer.from('img') }),
  save: async (record) => void files.set(record.id, record),
  find: async (id) => (files.get(id) as never) ?? null,
}

landingServer<LandingDocument>({
  store: {
    list: async (limit) => [...versions].sort((a, b) => b.versao - a.versao).slice(0, limit),
    find: async (versao) => versions.find((item) => item.versao === versao) ?? null,
    create: async (record) => {
      versions.push(record)
      return true
    },
  },
  ...landingEditorContentOptions(testModel()),
  publisherNames: async (ids) => new Map(ids.map((id) => [id, `Nome ${id}`])),
  editor: {
    model: testModel(),
    drafts: {
      get: async () => (draft ? structuredClone(draft) : null),
      create: async (record) => {
        if (draft) return false
        draft = structuredClone(record) as unknown as typeof draft
        return true
      },
      replace: async (expected, record) => {
        if (!draft || draft.revisao !== expected) return false
        draft = structuredClone(record) as unknown as typeof draft
        return true
      },
    },
    // A tela confere a sessão; o MCP passa as capacidades no contexto (esta função não pode ser usada por ele).
    abilities: async () => {
      throw new Error('o MCP não usa a sessão')
    },
    css: { compile: async () => ({ hash: 'h1', css: '.x{}', classesInvalidas: ['nao-existe'] }) },
    locks: lockStore,
    files: fileStore,
    ai: {
      store: aiStore,
      loadSettings: async () => ({ settings: enabled, isDefault: false }),
      generate: async () => answers.shift() ?? 'sem json',
      waitMs: 5,
      lockHeartbeatMs: 5,
    },
  },
})

const ctx = (abilities: LandingAbilities = ALL): LandingMcpContext => ({ actor: { id: 'token:t1' }, abilities, clientId: 'mcp-tk-t1' })
const run = (name: string, input: unknown = {}, abilities?: LandingAbilities) => runLandingMcpTool(name, input, ctx(abilities)) as Promise<Record<string, unknown>>
const failure = async (promise: Promise<unknown>) => {
  try {
    await promise
  } catch (error) {
    return error as DomainError
  }
  throw new Error('esperava erro')
}

beforeEach(() => {
  vi.clearAllMocks()
  versions = []
  draft = null
  locks = []
  proposals = new Map()
  answers = []
  files.clear()
})

describe('catálogo', () => {
  it('lista só o que a credencial pode: ver não mostra edição; IA sem editar não vale', () => {
    const names = (abilities: LandingAbilities) => landingMcpToolsFor(abilities).map((tool) => tool.name)
    expect(names({ ver: true, editar: false, ia: false, publicar: false })).toEqual(['landing_estado', 'landing_guia_do_editor', 'landing_ler_versao'])
    expect(names({ ver: true, editar: false, ia: true, publicar: false }).some((name) => name.includes('designer'))).toBe(false)
    expect(names(ALL)).toHaveLength(LANDING_MCP_TOOLS.length)
    const list = landingMcpToolList(ALL)
    expect(list.find((tool) => tool.name === 'landing_editar_rascunho')!.inputSchema).toMatchObject({ type: 'object', required: ['revisao', 'operacoes'] })
    expect(list.find((tool) => tool.name === 'landing_publicar')!.annotations).toMatchObject({ destructiveHint: true })
    expect(list.find((tool) => tool.name === 'landing_estado')!.annotations).toMatchObject({ readOnlyHint: true })
  })

  it('nenhuma ferramenta cria acesso nem muda a configuração dos agentes', () => {
    const forbidden = /token|convid|convite|concede|conceder|permiss|perfil|papel|role|conta|usuario|oauth|conex|credencial|configur|settings|agentes_config/i
    for (const tool of LANDING_MCP_TOOLS) expect(tool.name).not.toMatch(forbidden)
    expect(LANDING_MCP_TOOLS.map((tool) => tool.name)).not.toContain('landing_configurar_agente')
  })
})

describe('capacidade e entrada', () => {
  it('confere a capacidade de novo na chamada (403) e recusa ferramenta desconhecida (404)', async () => {
    expect((await failure(run('landing_editar_rascunho', { revisao: 0, operacoes: [] }, { ver: true, editar: false, ia: false, publicar: false }))).status).toBe(403)
    expect((await failure(run('landing_publicar', { revisao: 0, notas: '' }, { ver: true, editar: true, ia: true, publicar: false }))).status).toBe(403)
    expect((await failure(run('landing_pedir_designer_de_bloco', { blocoId: 'inicio-titulo', pedido: 'Mais curto' }, { ver: true, editar: false, ia: true, publicar: false }))).status).toBe(403)
    expect((await failure(run('landing_criar_token'))).status).toBe(404)
  })

  it('entrada inválida dá 400 com a mensagem em pt-BR e não grava nada', async () => {
    const error = await failure(run('landing_editar_rascunho', { revisao: 0, operacoes: [] }))
    expect(error).toMatchObject({ status: 400, message: 'Nenhuma alteração' })
    expect((await failure(run('landing_ler_rascunho', { extra: 1 }))).status).toBe(400)
    expect(draft).toBeNull()
  })
})

describe('edição de ponta a ponta', () => {
  it('estado → guia → ler → editar → resumo → conferir estilo → publicar, como a credencial', async () => {
    const estado = await run('landing_estado')
    expect(estado).toMatchObject({ capacidades: ALL, vigente: null, rascunho: { revisao: 0 }, travas: [] })
    const guia = await run('landing_guia_do_editor')
    expect((guia.blocos as { tipo: string }[]).map((block) => block.tipo)).toContain('titulo')
    expect((guia.secoes as { tipo: string; obrigatoria: boolean }[]).find((section) => section.tipo === 'topo')).toMatchObject({ obrigatoria: true })

    const lido = await run('landing_ler_rascunho', { blocoId: 'inicio-titulo' })
    expect(lido).toMatchObject({ revisao: 0, conteudo: { secaoId: 'inicio', bloco: { conteudo: { texto: 'Olá' } } } })

    const editado = await run('landing_editar_rascunho', { revisao: 0, operacoes: [{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'Pessoas e negócios' }] })
    expect(editado.revisao).toBe(1)
    expect(draft!.documento.secoes[1].blocos[0].conteudo.texto).toBe('Pessoas e negócios')
    expect(draft!.historico.at(-1)).toMatchObject({ por: 'token:t1' })
    expect(mocks.trigger).toHaveBeenCalledWith('presence-integration-landing-editor', 'landing-draft-patched', expect.objectContaining({ clientId: 'mcp-tk-t1', porNome: 'Nome token:t1' }))

    expect(await run('landing_resumo_para_publicar')).toMatchObject({ proximaVersao: 1 })
    expect(await run('landing_conferir_estilo')).toMatchObject({ classesInvalidas: ['nao-existe'] })

    expect((await failure(run('landing_publicar', { revisao: 0, notas: 'velha' }))).status).toBe(409)
    expect(await run('landing_publicar', { revisao: 1, notas: 'Título novo' })).toEqual({ versao: 1 })
    expect(versions[0]).toMatchObject({ versao: 1, publicadoPor: 'token:t1', notas: 'Título novo', css: '.x{}' })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'LandingPage', acao: 'PUBLICAR', userId: 'token:t1' }))
    expect(await run('landing_ler_versao')).toMatchObject({ versao: 1 })
  })

  it('elemento que outra pessoa está editando é recusado (409) com o nome dela', async () => {
    await run('landing_ler_rascunho')
    const now = new Date()
    locks = [{ blocoId: 'inicio-titulo', dono: 'u2', clientId: 'aba-da-pessoa', motivo: 'pessoa', sinalEm: now, interacaoEm: now, propostaId: null }]
    const error = await failure(run('landing_editar_rascunho', { revisao: 0, operacoes: [{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'X' }] }))
    expect(error).toMatchObject({ status: 409, message: 'Nome u2 está editando este elemento. Aguarde a liberação.' })
    expect(draft!.revisao).toBe(0)
  })

  it('restaurar e descartar usam as mesmas regras e auditorias da tela', async () => {
    versions.push({ versao: 1, conteudo: factory(), publicadoPor: 'u1', publicadoEm: new Date() })
    await run('landing_editar_rascunho', { revisao: 0, operacoes: [{ op: 'set-field', bloco: 'inicio-texto', campo: 'texto', valor: 'Mudou' }] })
    expect(await run('landing_restaurar_versao', { versao: 1 })).toMatchObject({ revisao: 2 })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ acao: 'RESTAURAR' }))
    expect((await failure(run('landing_restaurar_versao', { versao: 9 }))).status).toBe(404)
    expect((await failure(run('landing_descartar_rascunho', { revisao: 2 }, { ver: true, editar: true, ia: true, publicar: false }))).status).toBe(403)
    expect((await failure(run('landing_descartar_rascunho', {}))).status).toBe(400)
    expect(await run('landing_descartar_rascunho', { revisao: 2 })).toMatchObject({ revisao: 3, baseVersao: 1 })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ acao: 'DESCARTAR' }))
  })

  it('descartar só vale para a revisão vista: edições feitas depois não são apagadas (409)', async () => {
    versions.push({ versao: 1, conteudo: factory(), publicadoPor: 'u1', publicadoEm: new Date() })
    await run('landing_editar_rascunho', { revisao: 0, operacoes: [{ op: 'set-field', bloco: 'inicio-texto', campo: 'texto', valor: 'Vista' }] })
    // Alguém edita depois que a revisão 1 foi vista e aprovada para descarte.
    await run('landing_editar_rascunho', { revisao: 1, operacoes: [{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'Edição nova' }] })
    mocks.audit.mockClear()
    const error = await failure(run('landing_descartar_rascunho', { revisao: 1 }))
    expect(error).toMatchObject({ status: 409, code: 'DRAFT_CHANGED' })
    expect(draft!.revisao).toBe(2)
    expect(draft!.documento.secoes[1].blocos[0].conteudo.texto).toBe('Edição nova')
    expect(mocks.audit).not.toHaveBeenCalledWith(expect.objectContaining({ acao: 'DESCARTAR' }))
  })

  it('envia imagem em base64 com os limites do editor', async () => {
    const sent = await run('landing_enviar_imagem', { nome: 'foto.png', tipo: 'image/png', base64: Buffer.from('png').toString('base64') })
    expect(sent).toMatchObject({ nome: 'foto.png', tipo: 'image/png', url: expect.stringMatching(/^\/api\/landing\/imagens\/[a-f0-9]{32}$/) })
    expect((await failure(run('landing_enviar_imagem', { nome: 'a.pdf', tipo: 'application/pdf', base64: 'JVBERg==' }))).status).toBe(400)
    expect((await failure(run('landing_enviar_imagem', { nome: 'a.png', tipo: 'image/png', base64: '***' }))).status).toBe(400)
  })
})

describe('agentes de IA pelo MCP', () => {
  it('pede ao Designer de bloco, espera a proposta, a mantém viva e aplica como a credencial', async () => {
    await run('landing_ler_rascunho')
    answers.push(JSON.stringify({ bloco: { ...factory().secoes[1].blocos[0], conteudo: { texto: 'Pela IA', nivel: 'h2' } } }))
    const started = await run('landing_pedir_designer_de_bloco', { blocoId: 'inicio-titulo', pedido: 'Mais acolhedor' })
    expect(locks).toMatchObject([{ blocoId: 'inicio-titulo', motivo: 'ia', clientId: 'mcp-tk-t1' }])
    const ready = await run('landing_ver_proposta', { id: started.id, aguardarSegundos: 2 })
    expect(ready).toMatchObject({ status: 'pronta', por: 'token:t1' })
    // Sem navegador: o servidor renova o sinal das travas da proposta pronta.
    locks[0].sinalEm = new Date(Date.now() - 60_000)
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(Date.now() - locks[0].sinalEm.getTime()).toBeLessThan(1000)
    expect(await run('landing_aplicar_proposta', { id: started.id })).toMatchObject({ status: 'aplicada' })
    expect(draft!.documento.secoes[1].blocos[0]).toMatchObject({ origem: 'ia', conteudo: { texto: 'Pela IA' } })
    expect(locks).toEqual([])
    await waitLandingAiIdle(started.id as string)
  })

  it('situação dos agentes e descartar', async () => {
    await run('landing_ler_rascunho')
    answers.push('sem json')
    const started = await run('landing_pedir_designer_de_bloco', { blocoId: 'inicio-texto', pedido: 'Mais curto' })
    await run('landing_ver_proposta', { id: started.id, aguardarSegundos: 2 })
    const status = await run('landing_ia_status')
    expect(status).toMatchObject({ bloco: { disponivel: true }, pagina: { disponivel: true } })
    expect((await failure(run('landing_aplicar_proposta', { id: started.id }))).status).toBe(409)
    expect(await run('landing_descartar_proposta', { id: started.id })).toEqual({ ok: true })
  })
})
