import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Agentes de IA do editor da Landing Page (modelo SEMPRE simulado): Designer de bloco (proposta validada, recusa,
 * aplicar recalculado sobre o rascunho atual, travas da IA) e Designer da página (plano, espera pelos elementos
 * ocupados, delegação, aceite individual de blocos já gerados pela IA, desfazer com bloco alterado depois).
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

import type { LandingAiAgentSettings, LandingDocument } from '@nandobfer/integracoes/modules/integrations/landing'
import {
  landingEditorContentOptions,
  landingEditorDeps,
  landingServer,
  releaseExpiredLandingEditorLocks,
  requestBlockDesign,
  touchLandingProposal,
  waitLandingAiIdle,
  type LandingAiGenerateInput,
  type LandingAiStore,
  type LandingLockStore,
  type StoredLandingAiProposal,
  type StoredLandingDraft,
  type StoredLandingLock,
} from '@nandobfer/integracoes/modules/integrations/landing/server'
import { factory, motionModel, testModel } from './fixtures'

let kit = testModel()

let draft: (Omit<StoredLandingDraft, "documento"> & { documento: LandingDocument }) | null
let locks: StoredLandingLock[]
let proposals: Map<string, StoredLandingAiProposal>
let conversation: { papel: string; texto: string }[]
let settings: LandingAiAgentSettings
let answers: ((input: LandingAiGenerateInput) => string | Promise<string>)[]
let abilities = { ver: true, editar: true, ia: true, publicar: true }
const prompts: LandingAiGenerateInput[] = []

const enabled: LandingAiAgentSettings = { enabled: true, provider: 'anthropic', model: 'claude', agent: null, variant: null, temperature: null, maxOutputTokens: null, fallbacks: [], instrucoes: '' }

const expired = (lock: StoredLandingLock, before: { sinal: Date; interacao: Date }) => lock.sinalEm < before.sinal || (lock.motivo !== 'ia' && lock.interacaoEm < before.interacao)
/** Corrida simulada: outra sessão pega o elemento logo antes da trava da IA (uma vez por bloco). */
let stealBefore = new Set<string>()
/** Aquisição lenta (ex.: banco demorando) de um elemento, em ms. */
let slowAcquire = new Map<string, number>()
const lockStore: LandingLockStore = {
  list: async () => locks.map((lock) => ({ ...lock })),
  acquire: async (lock, before) => {
    const delay = lock.motivo === 'ia' ? slowAcquire.get(lock.blocoId) : undefined
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
    if (lock.motivo === 'ia' && stealBefore.delete(lock.blocoId)) {
      const now = new Date()
      locks = [...locks.filter((item) => item.blocoId !== lock.blocoId), { blocoId: lock.blocoId, dono: 'u2', clientId: 'sessao-b1', motivo: 'pessoa', sinalEm: now, interacaoEm: now, propostaId: null }]
    }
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
  getConversation: async () => conversation as never,
  appendConversation: async (_por, messages) => void conversation.push(...messages),
}

const adapter = () =>
  landingServer<LandingDocument>({
    store: { list: async () => [], find: async () => null, create: async () => true },
    ...landingEditorContentOptions(kit),
    publisherNames: async (ids) => new Map(ids.map((id) => [id, `Pessoa ${id}`])),
    editor: {
      model: kit,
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
      abilities: async () => abilities,
      locks: lockStore,
      ai: {
        store: aiStore,
        loadSettings: async () => ({ settings, isDefault: false }),
        generate: async (input) => {
          prompts.push(input)
          const next = answers.shift()
          if (!next) throw new Error('sem resposta simulada')
          return next(input)
        },
        readFile: async (id) => (id === 'a'.repeat(32) ? { nome: 'foto.png', tipo: 'image/png', data: new Uint8Array([1]) } : id === 'b'.repeat(32) ? { nome: 'notas.txt', tipo: 'text/plain', data: new TextEncoder().encode('Público: RH') } : null),
        waitMs: 5,
        lockHeartbeatMs: 5,
      },
    },
  })

const call = async (method: string, routePath: string, body?: unknown, params: Record<string, string> = {}, actorId = 'u1') => {
  const pattern = routePath.split('?')[0].replace(/[a-f0-9]{32}/, ':id')
  const found = adapter().routes!.find((item) => item.method === method && item.path === pattern)
  if (!found) throw new Error(`rota ${method} ${pattern} não existe`)
  const request = new Request(`http://app/api/integrations/${routePath}`, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) })
  const response = await found.handler({ request, params: { id: /[a-f0-9]{32}/.exec(routePath)?.[0] ?? '', ...params }, actor: { id: actorId } })
  return { status: response.status, body: await response.json() }
}

const titleBlock = (texto: string, extra: Record<string, unknown> = {}) => JSON.stringify({ bloco: { ...factory().secoes[1].blocos[0], conteudo: { texto, nivel: 'h2' }, ...extra } })

beforeEach(async () => {
  vi.clearAllMocks()
  kit = testModel()
  draft = null
  locks = []
  proposals = new Map()
  conversation = []
  settings = enabled
  answers = []
  prompts.length = 0
  stealBefore = new Set()
  slowAcquire = new Map()
  abilities = { ver: true, editar: true, ia: true, publicar: true }
  await call('GET', 'landing/draft')
})

const blockRequest = (extra: Record<string, unknown> = {}) => call('POST', 'landing/ai/block', { blocoId: 'inicio-titulo', pedido: 'Título mais acolhedor', anexos: [], clientId: 'sessao-a1', ...extra })

describe('Designer de bloco', () => {
  it('gera a proposta com o tipo, o schema, a página e os tokens; trava o elemento para a IA; aplicar entra no rascunho como IA', async () => {
    answers.push(() => titleBlock('Bem-vindo à Monnalisa'))
    const started = await blockRequest()
    expect(started.status).toBe(202)
    expect(locks).toMatchObject([{ blocoId: 'inicio-titulo', motivo: 'ia', propostaId: started.body.data.id }])
    await waitLandingAiIdle(started.body.data.id)
    const prompt = JSON.parse(prompts[0].prompt)
    expect(prompt).toMatchObject({ pedido: 'Título mais acolhedor', tipo: { id: 'titulo' }, blocoAtual: { id: 'inicio-titulo' }, secao: { id: 'inicio' } })
    expect(prompt.tokens.espacamentos.length).toBeGreaterThan(0)
    expect(prompts[0].agentKey).toBe('landing-block-designer')
    expect(proposals.get(started.body.data.id)).toMatchObject({ status: 'pronta', itens: [{ status: 'pronto', depois: { conteudo: { texto: 'Bem-vindo à Monnalisa' }, origem: 'ia' } }] })
    // Uma pessoa não pega o elemento enquanto a IA trabalha.
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-b1' })).status).toBe(409)

    const applied = await call('POST', `landing/ai/proposals/${started.body.data.id}/apply`, { itens: null, clientId: 'sessao-a1' })
    expect(applied.status).toBe(200)
    const block = draft!.documento.secoes[1].blocos[0]
    expect(block).toMatchObject({ origem: 'ia', conteudo: { texto: 'Bem-vindo à Monnalisa' } })
    expect(draft!.historico.at(-1)).toMatchObject({ acao: 'ia', pedido: 'Título mais acolhedor' })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ acao: 'APLICAR_IA' }))
    expect(locks).toEqual([])
  })

  it('aplicar recalcula sobre o rascunho ATUAL: o que outra pessoa mudou em outro bloco depois do pedido continua', async () => {
    answers.push(() => titleBlock('Novo título'))
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    await call('PATCH', 'landing/draft', { revisao: draft!.revisao, clientId: 'sessao-b1', ops: [{ op: 'set-field', bloco: 'inicio-texto', campo: 'texto', valor: 'Mudado por outra pessoa' }], confirmar: true })
    await call('POST', `landing/ai/proposals/${started.body.data.id}/apply`, { itens: null, clientId: 'sessao-a1' })
    expect(draft!.documento.secoes[1].blocos.map((block) => block.conteudo.texto)).toEqual(['Novo título', 'Mudado por outra pessoa'])
  })

  it('resposta que troca o tipo, sai do schema ou traz script: recusada, nada entra no rascunho e a trava sai', async () => {
    for (const bad of [JSON.stringify({ bloco: { tipo: 'cartoes' } }), titleBlock('x'.repeat(5000)), JSON.stringify({ bloco: { tipo: 'slot', conteudo: { nome: 's', html: '<p onclick="x()">oi</p>' } } }), 'sem json']) {
      // A rodada de correção também erra: o motivo da recusa fica na proposta.
      answers.push(() => bad, () => bad)
      const before = draft!.revisao
      const started = await blockRequest()
      await waitLandingAiIdle(started.body.data.id)
      expect(proposals.get(started.body.data.id)!.status).toBe('erro')
      expect(proposals.get(started.body.data.id)!.mensagem).toBeTruthy()
      expect(draft!.revisao).toBe(before)
      expect(locks).toEqual([])
    }
  })

  it('recusa explicada: mostra o motivo e a alternativa, sem proposta para aplicar', async () => {
    answers.push(() => JSON.stringify({ recusa: 'Imagens não cabem num título', alternativa: 'Transformar em slot' }))
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)).toMatchObject({ status: 'erro', mensagem: 'Imagens não cabem num título', itens: [{ status: 'recusado', alternativa: 'Transformar em slot' }] })
    expect((await call('POST', `landing/ai/proposals/${started.body.data.id}/apply`, { itens: null, clientId: 'sessao-a1' })).status).toBe(409)
  })

  it('agente desligado, elemento ocupado, anexo de texto e modelo que não lê imagem', async () => {
    settings = { ...enabled, enabled: false }
    expect(await blockRequest()).toMatchObject({ status: 409, body: { error: 'O Designer de bloco está desligado em Integrações › Agentes.' } })
    settings = enabled
    await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-b1' })
    expect((await blockRequest()).body.error).toBe('Pessoa u1 está editando este elemento. Aguarde a liberação.')
    locks = []
    settings = { ...enabled, provider: 'deepseek' }
    expect(await blockRequest({ anexos: ['a'.repeat(32)] })).toMatchObject({ status: 400, body: { code: 'AI_MODEL_NO_IMAGES' } })
    settings = enabled
    answers.push(() => titleBlock('Para o RH'))
    const started = await blockRequest({ anexos: ['b'.repeat(32), 'a'.repeat(32)] })
    await waitLandingAiIdle(started.body.data.id)
    expect(JSON.parse(prompts[0].prompt).anexosDeTexto).toEqual([{ nome: 'notas.txt', texto: 'Público: RH' }])
    expect(prompts[0].files.map((file) => file.nome)).toEqual(['foto.png'])
    expect((await blockRequest({ anexos: ['c'.repeat(32)] })).status).toBe(404)
  })

  it('quem pediu perdeu a conexão: a trava da IA vence e a proposta é descartada', async () => {
    answers.push(() => titleBlock('Novo'))
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    locks[0].sinalEm = new Date(Date.now() - 31_000)
    expect(await releaseExpiredLandingEditorLocks()).toEqual(['inicio-titulo'])
    expect(proposals.get(started.body.data.id)!.status).toBe('descartada')
  })
})

describe('Designer de bloco: sempre um desfecho visível (MON-11)', () => {
  const historyOf = () => draft!.historico.filter((entry) => entry.acao === 'ia')

  it('chave a mais no bloco (ex.: `secao` copiada do contexto) fica de fora e a proposta sai pronta', async () => {
    answers.push(() => titleBlock('Acolhedor', { secao: { id: 'inicio' } }))
    const revisao = draft!.revisao
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    const proposal = proposals.get(started.body.data.id)!
    expect(proposal).toMatchObject({ status: 'pronta', itens: [{ status: 'pronto', depois: { conteudo: { texto: 'Acolhedor' } } }] })
    expect(proposal.itens[0].depois).not.toHaveProperty('secao')
    expect(prompts).toHaveLength(1)
    // Pedido e desfecho no histórico do rascunho, sem mudar a revisão (ninguém leva 409 por isso).
    expect(historyOf().at(-1)).toMatchObject({ descricao: expect.stringContaining('Designer de bloco: proposta pronta para'), pedido: 'Título mais acolhedor' })
    expect(draft!.revisao).toBe(revisao)
  })

  it('resposta recusada pela validação ganha UMA rodada de correção com o motivo; corrigida, sai pronta', async () => {
    answers.push(() => titleBlock('x'.repeat(5000)), () => titleBlock('Corrigido'))
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)).toMatchObject({ status: 'pronta', itens: [{ depois: { conteudo: { texto: 'Corrigido' } } }] })
    expect(prompts).toHaveLength(2)
    expect(prompts[1].prompt).toContain('Sua resposta anterior foi recusada pelo editor: A proposta da IA não passou nas regras do editor')
    expect(prompts[1].agentKey).toBe('landing-block-designer')
  })

  it('correção recusada de novo: erro com a frase do motivo, trava solta, visível para quem pediu e no histórico; fechar descarta', async () => {
    answers.push(() => titleBlock('x'.repeat(5000)), () => titleBlock('y'.repeat(5000)))
    const revisao = draft!.revisao
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    expect(prompts).toHaveLength(2)
    const proposal = proposals.get(started.body.data.id)!
    expect(proposal).toMatchObject({ status: 'erro', mensagem: expect.stringContaining('regras do editor'), itens: [{ status: 'erro', erro: expect.stringContaining('regras do editor') }] })
    expect(locks).toEqual([])
    expect(draft!.revisao).toBe(revisao)
    expect(historyOf().at(-1)).toMatchObject({ descricao: expect.stringMatching(/^Designer de bloco: falhou em .+: A proposta da IA não passou nas regras do editor/), pedido: 'Título mais acolhedor' })
    const listed = await call('GET', 'landing/ai')
    expect(listed.body.data.propostas).toEqual([expect.objectContaining({ id: started.body.data.id, status: 'erro' })])
    // O elemento volta a ficar livre para a pessoa.
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-b1' })).status).toBeLessThan(300)
    expect((await call('POST', `landing/ai/proposals/${started.body.data.id}/discard`)).status).toBeLessThan(300)
    expect(proposals.get(started.body.data.id)!.status).toBe('descartada')
  })

  it('recusa explicada pela IA não gasta a rodada de correção e entra no histórico', async () => {
    answers.push(() => JSON.stringify({ recusa: 'Imagens não cabem num título', alternativa: 'Transformar em slot' }))
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    expect(prompts).toHaveLength(1)
    expect(historyOf().at(-1)!.descricao).toMatch(/^Designer de bloco: .+ recusado: Imagens não cabem num título$/)
  })

  it('geração interrompida (o servidor caiu no meio): a trava vence e a proposta vira erro visível, não some', async () => {
    const old = new Date(Date.now() - 31_000)
    const proposal: StoredLandingAiProposal = { id: 'f'.repeat(32), tipo: 'bloco', status: 'gerando', pedido: 'Mais curto', por: 'u1', clientId: 'sessao-a1', mensagem: null, aguardando: [], itens: [{ blocoId: 'inicio-titulo', rotulo: 'Título', acao: 'alterar', status: 'gerando', depois: null, destino: null, instrucao: 'Mais curto', recusa: null, alternativa: null, erro: null, exigeAceite: false }], avisos: [], anexos: [], aplicado: [], criadoEm: old, atualizadoEm: old }
    proposals.set(proposal.id, proposal)
    locks = [{ blocoId: 'inicio-titulo', dono: 'u1', clientId: 'sessao-a1', motivo: 'ia', sinalEm: old, interacaoEm: old, propostaId: proposal.id }]
    expect(await releaseExpiredLandingEditorLocks()).toEqual(['inicio-titulo'])
    expect(proposals.get(proposal.id)).toMatchObject({ status: 'erro', mensagem: 'A geração foi interrompida (o servidor reiniciou ou a conexão caiu). Tente de novo.', itens: [{ status: 'erro' }] })
    expect(locks).toEqual([])
    expect(historyOf().at(-1)).toMatchObject({ descricao: expect.stringContaining('Designer de bloco: pedido interrompido em Título'), pedido: 'Mais curto' })
  })

  it('cancelar enquanto gera solta a trava e registra o cancelamento', async () => {
    answers.push((input) => new Promise((_resolve, reject) => input.signal.addEventListener('abort', () => reject(new Error('abortado')))))
    const started = await blockRequest()
    await vi.waitFor(() => expect(prompts).toHaveLength(1))
    await call('POST', `landing/ai/proposals/${started.body.data.id}/discard?motivo=cancelada`)
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)!.status).toBe('cancelada')
    expect(locks).toEqual([])
    expect(historyOf().at(-1)!.descricao).toMatch(/^Designer de bloco: pedido cancelado em /)
  })

  it('Designer da página: a delegação também ganha a rodada de correção e o desfecho entra no histórico', async () => {
    answers.push(() => JSON.stringify({ resposta: 'Ajusto o título.', alterar: [{ blocoId: 'inicio-titulo', instrucao: 'Acolhedor' }], criar: [], remover: [] }))
    answers.push(() => titleBlock('x'.repeat(5000)), () => titleBlock('Acolhedor', { secao: 'inicio' }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Título acolhedor', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)).toMatchObject({ status: 'pronta', itens: [{ status: 'pronto', depois: { conteudo: { texto: 'Acolhedor' } } }] })
    expect(historyOf().at(-1)).toMatchObject({ descricao: 'Designer da página: proposta pronta (1 elemento(s) pronto(s))', pedido: 'Título acolhedor' })
  })
})

describe('pedido sem navegador (keepAliveMs)', () => {
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  const stale = () => {
    locks[0].sinalEm = new Date(Date.now() - 31_000)
  }
  const request = async (keepAliveMs: number) => {
    answers.push(() => titleBlock('Novo'))
    adapter()
    const proposal = await requestBlockDesign(landingEditorDeps(), { blocoId: 'inicio-titulo', pedido: 'Mais curto', anexos: [], clientId: 'mcp-tk-1' }, { id: 'u1' }, { keepAliveMs })
    await waitLandingAiIdle(proposal.id)
    return proposal.id
  }

  it('proposta pronta continua com as travas renovadas enquanto houver toque', async () => {
    const id = await request(60)
    for (let i = 0; i < 4; i++) {
      await pause(30)
      expect(touchLandingProposal(id)).toBe(true)
    }
    stale()
    await pause(25)
    expect(await releaseExpiredLandingEditorLocks()).toEqual([])
    expect(proposals.get(id)!.status).toBe('pronta')
  })

  it('sem toque dentro do prazo, a renovação para: a trava vence e a proposta é descartada', async () => {
    const id = await request(20)
    await pause(60)
    expect(touchLandingProposal(id)).toBe(false)
    stale()
    await pause(20)
    expect(await releaseExpiredLandingEditorLocks()).toEqual(['inicio-titulo'])
    expect(proposals.get(id)!.status).toBe('descartada')
  })

  it('aplicar ou descartar encerra a renovação', async () => {
    const id = await request(60_000)
    await call('POST', `landing/ai/proposals/${id}/discard`)
    expect(touchLandingProposal(id)).toBe(false)
    const other = await request(60_000)
    await call('POST', `landing/ai/proposals/${other}/apply`, { itens: null, clientId: 'mcp-tk-1' })
    expect(touchLandingProposal(other)).toBe(false)
  })
})

describe('Designer da página', () => {
  const plan = (extra: Record<string, unknown> = {}) => JSON.stringify({ resposta: 'Vou deixar o início mais acolhedor.', alterar: [{ blocoId: 'inicio-titulo', instrucao: 'Título acolhedor' }, { blocoId: 'inicio-texto', instrucao: 'Texto curto' }], criar: [], remover: [], ...extra })

  it('planeja, espera o elemento ocupado (com o nome), trava todos, delega e aceita tudo', async () => {
    await call('POST', 'landing/locks', { blocoId: 'inicio-texto', clientId: 'sessao-b1' })
    answers.push(() => plan())
    answers.push(() => titleBlock('Acolhedor'))
    answers.push(() => JSON.stringify({ bloco: { ...factory().secoes[1].blocos[1], conteudo: { texto: 'Curto' } } }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Deixe o início mais acolhedor', anexos: [], clientId: 'sessao-a1' })
    expect(started.status).toBe(202)
    const id = started.body.data.id
    await vi.waitFor(() => expect(proposals.get(id)!.aguardando).toEqual([{ blocoId: 'inicio-texto', rotulo: expect.any(String), nome: 'Pessoa u1' }]))
    expect(proposals.get(id)!.status).toBe('aguardando')
    await call('POST', 'landing/locks/release', { blocoId: 'inicio-texto', clientId: 'sessao-b1' })
    await waitLandingAiIdle(id)
    expect(proposals.get(id)).toMatchObject({ status: 'pronta', mensagem: 'Vou deixar o início mais acolhedor.' })
    expect(proposals.get(id)!.itens.map((item) => item.status)).toEqual(['pronto', 'pronto'])
    expect(locks.map((lock) => lock.blocoId).sort()).toEqual(['inicio-texto', 'inicio-titulo'])
    expect(conversation.map((message) => message.papel)).toEqual(['pessoa', 'ia'])
    await call('POST', `landing/ai/proposals/${id}/apply`, { itens: null, clientId: 'sessao-a1' })
    expect(draft!.documento.secoes[1].blocos.map((block) => block.conteudo.texto)).toEqual(['Acolhedor', 'Curto'])
    expect(locks).toEqual([])
  })

  it('cancelar a espera solta tudo e nada é gerado', async () => {
    await call('POST', 'landing/locks', { blocoId: 'inicio-texto', clientId: 'sessao-b1' })
    answers.push(() => plan())
    const started = await call('POST', 'landing/ai/page', { pedido: 'Mude o início', anexos: [], clientId: 'sessao-a1' })
    await vi.waitFor(() => expect(proposals.get(started.body.data.id)!.status).toBe('aguardando'))
    await call('POST', `landing/ai/proposals/${started.body.data.id}/discard?motivo=cancelada`, {})
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)!.status).toBe('cancelada')
    expect(prompts).toHaveLength(1)
    expect(locks.map((lock) => lock.clientId)).toEqual(['sessao-b1'])
  })

  it('bloco já gerado pela IA só entra se o pedido o citar, e com aceite individual', async () => {
    draft!.documento.secoes[1].blocos[1].origem = 'ia'
    answers.push(() => plan())
    answers.push(() => titleBlock('Acolhedor'))
    const quiet = await call('POST', 'landing/ai/page', { pedido: 'Melhore a página', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(quiet.body.data.id)
    expect(proposals.get(quiet.body.data.id)!.itens.map((item) => item.blocoId)).toEqual(['inicio-titulo'])
    await call('POST', `landing/ai/proposals/${quiet.body.data.id}/discard`, {})

    answers.push(() => plan())
    answers.push(() => titleBlock('Acolhedor'))
    answers.push(() => JSON.stringify({ bloco: { ...factory().secoes[1].blocos[1], conteudo: { texto: 'Curto' } } }))
    const cited = await call('POST', 'landing/ai/page', { pedido: 'Mude o inicio-texto também', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(cited.body.data.id)
    expect(proposals.get(cited.body.data.id)!.itens.find((item) => item.blocoId === 'inicio-texto')).toMatchObject({ exigeAceite: true, status: 'pronto' })
    // "Aceitar tudo" não leva o bloco que exige aceite individual.
    await call('POST', `landing/ai/proposals/${cited.body.data.id}/apply`, { itens: null, clientId: 'sessao-a1' })
    expect(draft!.documento.secoes[1].blocos.map((block) => block.conteudo.texto)).toEqual(['Acolhedor', 'Bem-vindo'])
  })

  it('mínimo da lista protegido: elemento que esvazia os cartões é recusado e nada entra no rascunho', async () => {
    answers.push(() => JSON.stringify({ resposta: 'Tiro os cartões', alterar: [{ blocoId: 'recursos-cartoes', instrucao: 'sem cartões' }], criar: [], remover: [] }))
    // A rodada de correção insiste no mesmo erro: o elemento fica com o motivo.
    answers.push(() => JSON.stringify({ bloco: { ...factory().secoes[2].blocos[0], conteudo: { itens: [] } } }))
    answers.push(() => JSON.stringify({ bloco: { ...factory().secoes[2].blocos[0], conteudo: { itens: [] } } }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Tire os cartões', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)!.itens).toMatchObject([{ blocoId: 'recursos-cartoes', status: 'erro', erro: expect.stringContaining('regras do editor') }])
    const before = structuredClone(draft!.documento)
    expect((await call('POST', `landing/ai/proposals/${started.body.data.id}/apply`, { itens: null, clientId: 'sessao-a1' })).status).toBe(400)
    expect(draft!.documento).toEqual(before)
  })

  it('desfazer a proposta volta os blocos; o que alguém mudou depois é pulado com aviso', async () => {
    answers.push(() => plan())
    answers.push(() => titleBlock('Acolhedor'))
    answers.push(() => JSON.stringify({ bloco: { ...factory().secoes[1].blocos[1], conteudo: { texto: 'Curto' } } }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Mude o início', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(started.body.data.id)
    await call('POST', `landing/ai/proposals/${started.body.data.id}/apply`, { itens: null, clientId: 'sessao-a1' })
    await call('PATCH', 'landing/draft', { revisao: draft!.revisao, clientId: 'sessao-b1', ops: [{ op: 'set-field', bloco: 'inicio-texto', campo: 'texto', valor: 'Alterado depois' }], confirmar: true })
    const undone = await call('POST', `landing/ai/proposals/${started.body.data.id}/undo`, { clientId: 'sessao-a1' })
    expect(undone.status).toBe(200)
    expect(draft!.documento.secoes[1].blocos.map((block) => block.conteudo.texto)).toEqual(['Olá', 'Alterado depois'])
    expect(undone.body.data.avisos).toEqual([expect.stringContaining('foi alterado depois')])
  })
})

describe('movimento pelos agentes (kit com catálogo)', () => {
  beforeEach(async () => {
    kit = motionModel()
    draft = null
    await call('GET', 'landing/draft')
  })

  it('Designer da página propõe o movimento da página e das seções; aplicar grava; desfazer volta; o catálogo vai no pedido', async () => {
    answers.push(() => JSON.stringify({ resposta: 'Deixo o início entrar junto e desligo a rolagem suave.', alterar: [], criar: [], remover: [], movimento: { pagina: { rolagemSuave: false }, secoes: [{ secaoId: 'inicio', movimento: { sequencia: 'juntos', inexistente: 1 } }, { secaoId: 'sumiu', movimento: { sequencia: 'juntos' } }] } }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Animações mais calmas', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(started.body.data.id)
    const id = started.body.data.id
    expect(proposals.get(id)).toMatchObject({ status: 'pronta', movimento: { pagina: { rolagemSuave: false }, secoes: [{ secaoId: 'inicio', movimento: { sequencia: 'juntos' } }] } })
    expect(prompts[0].instructions).toContain('Movimento (animações)')
    expect(prompts[0].prompt).toContain('"sequenciasDaSecao"')
    const applied = await call('POST', `landing/ai/proposals/${id}/apply`, { itens: null, clientId: 'sessao-a1' })
    expect(applied.status).toBe(200)
    expect(draft!.documento.movimento).toEqual({ ativo: null, rolagemSuave: false })
    expect(draft!.documento.secoes[1].movimento).toMatchObject({ sequencia: 'juntos' })
    const undone = await call('POST', `landing/ai/proposals/${id}/undo`, { clientId: 'sessao-a1' })
    expect(undone.status).toBe(200)
    expect(draft!.documento.movimento?.rolagemSuave ?? null).toBeNull()
    expect(draft!.documento.secoes[1].movimento?.sequencia ?? null).toBeNull()
  })

  it('movimento fora do catálogo fica de fora com aviso; o Designer de bloco vê o que o bloco aceita', async () => {
    answers.push(() => JSON.stringify({ resposta: 'Ok', alterar: [], criar: [], remover: [], movimento: { secoes: [{ secaoId: 'inicio', movimento: { sequencia: 'pulando' } }] } }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Anime', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)).toMatchObject({ movimento: null, avisos: [expect.stringContaining('O movimento proposto ficou de fora')] })
    await call('POST', `landing/ai/proposals/${started.body.data.id}/discard`, {})

    answers.push((input) => JSON.stringify({ bloco: { ...draft!.documento.secoes[2].blocos[0], movimento: { entrada: 'subir', duracao: '300', atraso: null, detalhes: null, interacao: 'borda', laco: null } }, _prompt: input.prompt.length }))
    const block = await call('POST', 'landing/ai/block', { blocoId: 'recursos-cartoes', pedido: 'Cartões com borda no hover', anexos: [], clientId: 'sessao-a1' })
    await waitLandingAiIdle(block.body.data.id)
    expect(JSON.parse(prompts.at(-1)!.prompt).tipo.movimento).toEqual({ entradas: ['subir'], interacoes: ['borda'], lacos: [], detalhes: 'Cartões um depois do outro' })
    expect(proposals.get(block.body.data.id)!.status).toBe('pronta')
    await call('POST', `landing/ai/proposals/${block.body.data.id}/apply`, { itens: null, clientId: 'sessao-a1' })
    expect(draft!.documento.secoes[2].blocos[0].movimento).toMatchObject({ entrada: 'subir', interacao: 'borda' })
  })
})

describe('revisão: permissões, corrida das travas e sinal durante a geração', () => {
  it('sem landing.ai.use: o estado da IA e as propostas não são lidos (403)', async () => {
    answers.push(() => titleBlock('Novo'))
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    abilities = { ver: true, editar: true, ia: false, publicar: false }
    expect((await call('GET', 'landing/ai')).status).toBe(403)
    expect((await call('GET', `landing/ai/proposals/${started.body.data.id}`)).status).toBe(403)
  })

  it('propostas e conversa só de quem pediu: outra pessoa não vê o pedido nem o conteúdo (404 na leitura direta)', async () => {
    answers.push(() => titleBlock('Segredo do u1'))
    const started = await blockRequest()
    await waitLandingAiIdle(started.body.data.id)
    expect((await call('GET', 'landing/ai')).body.data.propostas.map((p: { id: string }) => p.id)).toEqual([started.body.data.id])
    const other = await call('GET', 'landing/ai', undefined, {}, 'u2')
    expect(other.body.data.propostas).toEqual([])
    expect(JSON.stringify(other.body.data)).not.toContain('Segredo do u1')
    expect((await call('GET', `landing/ai/proposals/${started.body.data.id}`, undefined, {}, 'u2')).status).toBe(404)
    expect((await call('GET', `landing/ai/proposals/${started.body.data.id}`)).status).toBe(200)
  })

  it('Designer de bloco: outra pessoa pega o elemento logo antes da trava da IA → 409, nada gerado, a trava dela fica', async () => {
    stealBefore = new Set(['inicio-titulo'])
    answers.push(() => titleBlock('Não deveria'))
    const result = await blockRequest()
    expect(result).toMatchObject({ status: 409, body: { code: 'LOCKED' } })
    expect(prompts).toHaveLength(0)
    expect(locks).toMatchObject([{ blocoId: 'inicio-titulo', clientId: 'sessao-b1', motivo: 'pessoa' }])
  })

  it('Designer da página: corrida na aquisição parcial solta o que pegou e volta a esperar; só gera com todos travados', async () => {
    // O segundo elemento é tomado por outra pessoa no instante da trava da IA (o primeiro já tinha sido pego).
    stealBefore = new Set(['inicio-texto'])
    answers.push(() => JSON.stringify({ resposta: 'Ok', alterar: [{ blocoId: 'inicio-titulo', instrucao: 'a' }, { blocoId: 'inicio-texto', instrucao: 'b' }], criar: [], remover: [] }))
    answers.push(() => titleBlock('Acolhedor'))
    answers.push(() => JSON.stringify({ bloco: { ...factory().secoes[1].blocos[1], conteudo: { texto: 'Curto' } } }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Mude o início', anexos: [], clientId: 'sessao-a1' })
    const id = started.body.data.id
    await vi.waitFor(() => expect(proposals.get(id)!.status).toBe('aguardando'))
    await vi.waitFor(() => expect(proposals.get(id)!.aguardando.map((busy) => busy.blocoId)).toEqual(['inicio-texto']))
    // Enquanto espera: nenhuma trava da IA (a do primeiro elemento foi solta) e nada gerado além do plano.
    expect(locks.filter((lock) => lock.motivo === 'ia')).toEqual([])
    expect(prompts).toHaveLength(1)
    await call('POST', 'landing/locks/release', { blocoId: 'inicio-texto', clientId: 'sessao-b1' })
    await waitLandingAiIdle(id)
    expect(proposals.get(id)!.status).toBe('pronta')
    expect(locks.filter((lock) => lock.motivo === 'ia').map((lock) => lock.blocoId).sort()).toEqual(['inicio-texto', 'inicio-titulo'])
  })

  it('geração mais longa que o prazo das travas: o servidor renova o sinal e a proposta não é descartada', async () => {
    let finish: () => void = () => undefined
    answers.push(() => new Promise<string>((resolve) => (finish = () => resolve(titleBlock('Demorado')))))
    const started = await blockRequest()
    await vi.waitFor(() => expect(prompts).toHaveLength(1))
    // Simula 31 s sem sinal; o sinal do servidor (a cada 5 ms aqui) renova antes do agendador passar.
    locks[0].sinalEm = new Date(Date.now() - 31_000)
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(await releaseExpiredLandingEditorLocks()).toEqual([])
    expect(proposals.get(started.body.data.id)!.status).toBe('gerando')
    finish()
    await waitLandingAiIdle(started.body.data.id)
    expect(proposals.get(started.body.data.id)!.status).toBe('pronta')
    expect(locks).toMatchObject([{ blocoId: 'inicio-titulo', motivo: 'ia' }])
  })

  it('desfazer a aquisição parcial devolve a trava que a própria sessão já tinha (o elemento continua dela)', async () => {
    // Quem pede está com o primeiro elemento selecionado (trava humana da mesma sessão).
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-a1' })).status).toBe(200)
    // Ainda ativa, mas com o último sinal há 20 s: a restauração precisa renovar o sinal, não devolver o antigo.
    locks.find((lock) => lock.blocoId === 'inicio-titulo')!.sinalEm = new Date(Date.now() - 20_000)
    const own = { ...locks.find((lock) => lock.blocoId === 'inicio-titulo')! }
    stealBefore = new Set(['inicio-texto'])
    answers.push(() => JSON.stringify({ resposta: 'Ok', alterar: [{ blocoId: 'inicio-titulo', instrucao: 'a' }, { blocoId: 'inicio-texto', instrucao: 'b' }], criar: [], remover: [] }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Mude o início', anexos: [], clientId: 'sessao-a1' })
    await vi.waitFor(() => expect(proposals.get(started.body.data.id)!.aguardando.map((busy) => busy.blocoId)).toEqual(['inicio-texto']))
    const restored = locks.find((lock) => lock.blocoId === 'inicio-titulo')!
    expect(restored).toMatchObject({ dono: own.dono, clientId: own.clientId, motivo: 'pessoa', propostaId: own.propostaId ?? null })
    expect(Date.now() - restored.sinalEm.getTime()).toBeLessThan(1000)
    // E continua protegida: outra pessoa não pega o elemento.
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-c1' })).status).toBe(409)
    await call('POST', `landing/ai/proposals/${started.body.data.id}/discard?motivo=cancelada`, {})
    await waitLandingAiIdle(started.body.data.id)
  })

  it('trava própria já vencida não volta no desfazer da aquisição parcial (não vira proteção vencida)', async () => {
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-a1' })).status).toBe(200)
    // A sessão ficou mais de 30 s sem sinal; o agendador ainda não passou.
    const own = locks.find((lock) => lock.blocoId === 'inicio-titulo')!
    own.sinalEm = new Date(Date.now() - 31_000)
    stealBefore = new Set(['inicio-texto'])
    answers.push(() => JSON.stringify({ resposta: 'Ok', alterar: [{ blocoId: 'inicio-titulo', instrucao: 'a' }, { blocoId: 'inicio-texto', instrucao: 'b' }], criar: [], remover: [] }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Mude o início', anexos: [], clientId: 'sessao-a1' })
    await vi.waitFor(() => expect(proposals.get(started.body.data.id)!.aguardando.map((busy) => busy.blocoId)).toEqual(['inicio-texto']))
    expect(locks.find((lock) => lock.blocoId === 'inicio-titulo')).toBeUndefined()
    await call('POST', `landing/ai/proposals/${started.body.data.id}/discard?motivo=cancelada`, {})
    await waitLandingAiIdle(started.body.data.id)
  })

  it('trava própria ativa no retrato, mas vencida durante a aquisição demorada do outro elemento, não volta', async () => {
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-a1' })).status).toBe(200)
    // Ativa por pouco (falta ~60 ms para os 30 s); a trava do segundo elemento demora 150 ms e é tomada por outra pessoa.
    locks.find((lock) => lock.blocoId === 'inicio-titulo')!.sinalEm = new Date(Date.now() - 30_000 + 60)
    slowAcquire = new Map([['inicio-texto', 150]])
    stealBefore = new Set(['inicio-texto'])
    answers.push(() => JSON.stringify({ resposta: 'Ok', alterar: [{ blocoId: 'inicio-titulo', instrucao: 'a' }, { blocoId: 'inicio-texto', instrucao: 'b' }], criar: [], remover: [] }))
    const started = await call('POST', 'landing/ai/page', { pedido: 'Mude o início', anexos: [], clientId: 'sessao-a1' })
    await vi.waitFor(() => expect(proposals.get(started.body.data.id)!.aguardando.map((busy) => busy.blocoId)).toEqual(['inicio-texto']))
    expect(locks.find((lock) => lock.blocoId === 'inicio-titulo')).toBeUndefined()
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'sessao-c1' })).status).toBe(200)
    await call('POST', `landing/ai/proposals/${started.body.data.id}/discard?motivo=cancelada`, {})
    await waitLandingAiIdle(started.body.data.id)
  })
})
