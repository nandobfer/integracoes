import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Redator de termos (MON-13, `/termos/server`): entrevista com uma pergunta por turno, "Não sei" sempre presente e
 * virando pendência, pendência bloqueando a publicação (decisão do dono, 01/12/2026), rodada de correção, publicação
 * pela versão imutável com a base conferida e auditoria da origem, descarte sem gravar nada, dono, cancelamento, teto
 * de tempo e reconciliação. O modelo é sempre simulado.
 */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async (_input: Record<string, unknown>) => undefined), trigger: vi.fn(async () => undefined) }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))

import { AI_AGENT_SETTINGS_DEFAULTS, type AiAgentSettings } from '@nandobfer/integracoes/modules/integrations/ia/agents'
import { LEGAL_AI_CANCELLED_MESSAGE, LEGAL_AI_INTERRUPTED_MESSAGE, LEGAL_AI_MAX_QUESTIONS, LEGAL_AI_OPEN_STATUSES } from '@nandobfer/integracoes/modules/integrations/termos'
import {
  TERMOS_AI_ROUTES,
  adjustLegalAiProposal,
  answerLegalAiPendencies,
  answerLegalAiQuestion,
  cancelLegalAiTurn,
  discardLegalAiSession,
  getLegalAiState,
  publishLegalAiSession,
  publishLegalVersion,
  reconcileLegalAiSessions,
  retryLegalAiTurn,
  startLegalAiSession,
  termosServer,
  waitLegalAiIdle,
  type LegalAiGenerateInput,
  type LegalAiStore,
  type StoredLegalAiSession,
  type StoredLegalVersion,
} from '@nandobfer/integracoes/modules/integrations/termos/server'

// ── Armazenamentos em memória ────────────────────────────────────────────────

let versions: StoredLegalVersion[]
const store = {
  list: async (limit: number) => [...versions].sort((a, b) => b.versao - a.versao).slice(0, limit),
  find: async (versao: number) => versions.find((item) => item.versao === versao) ?? null,
  create: async (record: StoredLegalVersion) => {
    if (versions.some((item) => item.versao === record.versao)) return false
    versions.push(record)
    return true
  },
  readAcceptance: async () => null,
  writeAcceptance: async () => true,
}

let sessions: Map<string, StoredLegalAiSession>
const clone = <T>(value: T): T => structuredClone(value)
const aiStore: LegalAiStore = {
  create: async (session) => void sessions.set(session.id, clone(session)),
  get: async (id) => (sessions.has(id) ? clone(sessions.get(id)!) : null),
  findOpen: async (dono, canal) => {
    const open = [...sessions.values()].filter((item) => item.dono === dono && item.canal === canal && LEGAL_AI_OPEN_STATUSES.includes(item.status))
    return open.length ? clone(open[open.length - 1]!) : null
  },
  update: async (id, patch, guard = {}) => {
    const current = sessions.get(id)
    if (!current) return false
    if (guard.status && !guard.status.includes(current.status)) return false
    if (guard.turnoId !== undefined && current.turnoId !== guard.turnoId) return false
    if (guard.revisao !== undefined && current.revisao !== guard.revisao) return false
    sessions.set(id, { ...current, ...clone(patch) })
    return true
  },
  listRunning: async () => [...sessions.values()].filter((item) => item.status === 'pensando').map(clone),
}

// ── Modelo simulado ──────────────────────────────────────────────────────────

type Step = string | ((input: LegalAiGenerateInput) => Promise<string>)
let script: Step[]
let calls: LegalAiGenerateInput[]
const generate = async (input: LegalAiGenerateInput) => {
  calls.push(input)
  const next = script.shift()
  if (next === undefined) throw new Error('roteiro do modelo acabou')
  return typeof next === 'string' ? next : next(input)
}

let settings: AiAgentSettings
const configure = (extra: Record<string, unknown> = {}) =>
  termosServer({ store, ai: { store: aiStore, loadSettings: async () => ({ settings, isDefault: false }), generate, contexto: 'App de teste', ...extra } })

const ask = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    acao: 'perguntar',
    pergunta: { tema: 'cookies', pergunta: 'O site usa cookies de análise?', contexto: 'Cookies de análise exigem aviso.', tipo: 'unica', opcoes: [{ id: 'sim', rotulo: 'Sim' }, { id: 'nao', rotulo: 'Não' }], ...over },
  })
const propose = (over: Record<string, unknown> = {}) =>
  JSON.stringify({ acao: 'propor', termosDeUso: '# Termos novos', politicaPrivacidade: '# Privacidade nova', resumo: ['Seção de cookies reescrita'], pendencias: [], ...over })

const me = { id: 'u1' }
const other = { id: 'u2' }

async function started(first: string = ask()) {
  script.push(first)
  const session = await startLegalAiSession(me)
  await waitLegalAiIdle(session.id)
  return (await getLegalAiState(me)).sessao!
}

async function answer(id: string, opcoes: string[], texto = '', next?: string) {
  if (next) script.push(next)
  const session = (await getLegalAiState(me)).sessao!
  await answerLegalAiQuestion(me, id, { perguntaId: session.perguntaPendente!.id, opcoes, texto })
  await waitLegalAiIdle(id)
  return (await getLegalAiState(me)).sessao
}

beforeEach(() => {
  vi.clearAllMocks()
  versions = [{ versao: 1, termosDeUso: '# Termos v1', politicaPrivacidade: '# Privacidade v1', notas: '', publicadoPor: 'u0', publicadoEm: new Date('2026-11-01') }]
  sessions = new Map()
  script = []
  calls = []
  settings = { ...AI_AGENT_SETTINGS_DEFAULTS, enabled: true, provider: 'openai', model: 'gpt-teste' }
  configure()
})

describe('pergunta estruturada', () => {
  it('uma pergunta por turno, com "Não sei" acrescentado por último e o do modelo removido (sem duplicar)', async () => {
    const session = await started(ask({ opcoes: [{ id: 'sim', rotulo: 'Sim' }, { id: 'nao', rotulo: 'Não' }, { id: 'naosei', rotulo: 'Não sei' }] }))
    expect(session.status).toBe('aguardando')
    expect(session.perguntaPendente!.opcoes.map((option) => option.id)).toEqual(['sim', 'nao', 'nao-sei'])
    expect(session.perguntaPendente!.opcoes.filter((option) => /não sei/i.test(option.rotulo))).toHaveLength(1)
    expect(session.perguntasFeitas).toBe(1)
    expect(calls[0]!.instructions).toContain('UMA pergunta por vez')
    expect(calls[0]!.instructions).toContain('App de teste')
    expect(calls[0]!.prompt).toContain('# Termos v1')
  })

  it('pergunta de texto também ganha "Não sei"', async () => {
    const session = await started(ask({ tipo: 'texto', opcoes: [], tema: 'contato' }))
    expect(session.perguntaPendente!.opcoes.map((option) => option.id)).toEqual(['nao-sei'])
    expect(session.perguntaPendente!.textoLivre.permitido).toBe(true)
  })

  it('valida a resposta: opção desconhecida, "Não sei" combinado, duas na única, pergunta errada e texto vazio', async () => {
    const session = await started()
    const pending = session.perguntaPendente!.id
    await expect(answerLegalAiQuestion(me, session.id, { perguntaId: pending, opcoes: ['talvez'], texto: '' })).rejects.toMatchObject({ status: 400 })
    await expect(answerLegalAiQuestion(me, session.id, { perguntaId: pending, opcoes: ['nao-sei', 'sim'], texto: '' })).rejects.toMatchObject({ status: 400, message: '"Não sei" não pode ser combinado com outra resposta.' })
    await expect(answerLegalAiQuestion(me, session.id, { perguntaId: pending, opcoes: ['sim', 'nao'], texto: '' })).rejects.toMatchObject({ status: 400, message: 'Escolha só uma opção.' })
    await expect(answerLegalAiQuestion(me, session.id, { perguntaId: 'ffffffffffffffff', opcoes: ['sim'], texto: '' })).rejects.toMatchObject({ status: 400 })
    await expect(answerLegalAiQuestion(me, session.id, { perguntaId: pending, opcoes: [], texto: '' })).rejects.toMatchObject({ status: 400, message: 'Escolha uma opção.' })
    await expect(answerLegalAiQuestion(me, session.id, { perguntaId: pending, opcoes: [], texto: 'outra coisa' })).rejects.toMatchObject({ status: 400, message: 'Esta pergunta não aceita texto livre.' })
    expect(calls).toHaveLength(1)
  })

  it('múltipla escolha aceita várias opções e grava os rótulos', async () => {
    const session = await started(ask({ tipo: 'multipla', opcoes: [{ id: 'ga', rotulo: 'Google Analytics' }, { id: 'meta', rotulo: 'Pixel da Meta' }] }))
    const after = await answer(session.id, ['ga', 'meta'], '', ask({ tema: 'retencao', pergunta: 'Por quanto tempo guarda os dados?' }))
    const reply = after!.mensagens.find((message) => message.tipo === 'resposta')!
    expect(reply.resposta).toMatchObject({ opcoes: ['ga', 'meta'], rotulos: ['Google Analytics', 'Pixel da Meta'], naoSei: false })
    expect(calls[1]!.prompt).toContain('Google Analytics, Pixel da Meta')
  })
})

describe('pendências (R1: bloqueiam a publicação)', () => {
  it('"Não sei" vira pendência mesmo que o agente a omita; publicar dá 409 e nada é gravado', async () => {
    const session = await started()
    const proposed = await answer(session.id, ['nao-sei'], '', propose())
    expect(proposed!.status).toBe('proposta')
    expect(proposed!.proposta!.pendencias).toEqual([expect.objectContaining({ origem: 'nao-sei', tema: 'cookies', descricao: 'O site usa cookies de análise?' })])
    expect(proposed!.proposta!.publicavel).toBe(false)
    expect(proposed!.proposta!.motivo).toBe('Resolva a pendência antes de publicar.')
    await expect(publishLegalAiSession(me, session.id, { revisao: proposed!.revisao, notas: '' }, 'tela')).rejects.toMatchObject({ status: 409, code: 'LEGAL_AI_PENDING' })
    expect(versions).toHaveLength(1)
  })

  it('responder a pendência pela pergunta de origem a resolve; a nova proposta publica com auditoria da origem', async () => {
    const session = await started()
    const proposed = await answer(session.id, ['nao-sei'], '', propose())
    const pending = proposed!.proposta!.pendencias[0]!
    script.push(propose({ resumo: ['Cookies de análise declarados'] }))
    await answerLegalAiPendencies(me, session.id, { respostas: [{ pendenciaId: pending.id, opcoes: ['sim'], texto: '' }] })
    await waitLegalAiIdle(session.id)
    const ready = (await getLegalAiState(me)).sessao!
    expect(ready.proposta!.pendencias).toEqual([])
    expect(ready.proposta!.publicavel).toBe(true)
    expect(ready.revisao).toBe(2)
    const published = await publishLegalAiSession(me, session.id, { revisao: 2, notas: 'Cookies' }, 'tela')
    expect(published.versao).toBe(2)
    expect(versions.find((item) => item.versao === 2)).toMatchObject({ termosDeUso: '# Termos novos', publicadoPor: 'u1', notas: 'Cookies' })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'Termos', acao: 'PUBLICAR', userId: 'u1', depois: expect.objectContaining({ versao: 2, origem: 'agente', canal: 'tela', sessaoId: session.id }) }))
    expect(published.sessao.status).toBe('publicada')
    expect((await getLegalAiState(me)).sessao).toBeNull()
  })

  it('responder "Não sei" de novo mantém a pendência; pendência declarada pelo agente também bloqueia', async () => {
    const session = await started()
    const proposed = await answer(session.id, ['nao-sei'], '', propose({ pendencias: [{ tema: 'encarregado', descricao: 'Nome do encarregado' }] }))
    expect(proposed!.proposta!.pendencias.map((item) => item.origem)).toEqual(['nao-sei', 'agente'])
    const [dontKnow, declared] = proposed!.proposta!.pendencias
    script.push(propose())
    await answerLegalAiPendencies(me, session.id, { respostas: [{ pendenciaId: dontKnow!.id, opcoes: ['nao-sei'], texto: '' }, { pendenciaId: declared!.id, opcoes: [], texto: 'Maria Souza' }] })
    await waitLegalAiIdle(session.id)
    const after = (await getLegalAiState(me)).sessao!
    expect(after.proposta!.pendencias).toEqual([expect.objectContaining({ origem: 'nao-sei' })])
    expect(calls.at(-1)!.prompt).toContain('Sobre a pendência "Nome do encarregado": Maria Souza')
  })

  it('re-pergunta com retomaPerguntaId resolve a pendência de origem', async () => {
    const session = await started()
    const asked = await answer(session.id, ['nao-sei'], '', ask({ pergunta: 'Pensando melhor: usa cookies de análise?' }))
    const first = asked!.mensagens.find((message) => message.tipo === 'pergunta')!.pergunta!.id
    script.length = 0
    // a pergunta pendente não retoma; responder "Sim" a ela não resolve a de origem
    const proposedA = await answer(session.id, ['sim'], '', propose())
    expect(proposedA!.proposta!.pendencias.map((item) => item.perguntaId)).toEqual([first])
    script.push(ask({ pergunta: 'Retomando: usa cookies de análise?', retomaPerguntaId: first }))
    await adjustLegalAiProposal(me, session.id, { pedido: 'Vamos resolver a pendência' })
    await waitLegalAiIdle(session.id)
    const proposedB = await answer(session.id, ['nao'], '', propose())
    expect(proposedB!.proposta!.pendencias).toEqual([])
  })
})

describe('turno do agente', () => {
  it('resposta inválida tem uma rodada de correção; inválida de novo vira erro com o motivo e "Tentar de novo" repete', async () => {
    script.push('não é json', ask())
    const fixed = await startLegalAiSession(me)
    await waitLegalAiIdle(fixed.id)
    expect((await getLegalAiState(me)).sessao!.status).toBe('aguardando')
    expect(calls[1]!.prompt).toContain('Sua resposta anterior foi recusada')

    script.push(ask({ opcoes: [{ id: 'sim', rotulo: 'Sim' }] }), ask({ opcoes: [] }))
    const failed = await answer(fixed.id, ['sim'])
    expect(failed!.status).toBe('erro')
    expect(failed!.erro).toContain('fora do formato duas vezes')
    expect(failed!.erro).toContain('2 a 8 alternativas')

    script.push(ask({ pergunta: 'Outra pergunta' }))
    await retryLegalAiTurn(me, fixed.id)
    await waitLegalAiIdle(fixed.id)
    expect((await getLegalAiState(me)).sessao!.perguntaPendente!.pergunta).toBe('Outra pergunta')
  })

  it(`depois de ${LEGAL_AI_MAX_QUESTIONS} perguntas o agente precisa propor`, async () => {
    const session = await started()
    const stored = sessions.get(session.id)!
    sessions.set(session.id, { ...stored, perguntasFeitas: LEGAL_AI_MAX_QUESTIONS })
    script.push(ask({ pergunta: 'Mais uma?' }), propose())
    const after = await answer(session.id, ['sim'])
    expect(after!.status).toBe('proposta')
    expect(calls[1]!.prompt).toContain('proponha agora')
    expect(calls[2]!.prompt).toContain(`Você já fez ${LEGAL_AI_MAX_QUESTIONS} perguntas`)
  })

  it('cancelar interrompe o turno e deixa o erro acionável', async () => {
    script.push((input) => new Promise((_, reject) => input.signal.addEventListener('abort', () => reject(new Error('abortado')))))
    const session = await startLegalAiSession(me)
    await new Promise((resolve) => setTimeout(resolve, 5))
    const cancelled = await cancelLegalAiTurn(me, session.id)
    expect(cancelled).toMatchObject({ status: 'erro', erro: LEGAL_AI_CANCELLED_MESSAGE })
    await waitLegalAiIdle(session.id)
    expect((await getLegalAiState(me)).sessao!.erro).toBe(LEGAL_AI_CANCELLED_MESSAGE)
  })

  it('teto de tempo: motor que ignora o abort é fechado depois da folga', async () => {
    configure({ turnTimeoutMs: 20, abortGraceMs: 10 })
    script.push(() => new Promise(() => undefined))
    const session = await startLegalAiSession(me)
    await waitLegalAiIdle(session.id, 1000)
    const after = (await getLegalAiState(me)).sessao!
    expect(after.status).toBe('erro')
    expect(after.erro).toContain('demorou')
  })

  it('"pensando" sem turno vivo depois da folga vira erro (agendador e leitura)', async () => {
    const session = await started()
    const stored = sessions.get(session.id)!
    sessions.set(session.id, { ...stored, status: 'pensando', turnoId: 'abcdabcdabcdabcd', rodandoDesde: new Date(Date.now() - 60_000) })
    expect(await reconcileLegalAiSessions()).toEqual([session.id])
    expect(sessions.get(session.id)).toMatchObject({ status: 'erro', erro: LEGAL_AI_INTERRUPTED_MESSAGE, turnoId: null })

    sessions.set(session.id, { ...sessions.get(session.id)!, status: 'pensando', turnoId: 'abcdabcdabcdabcd', rodandoDesde: new Date(Date.now() - 60_000) })
    expect((await getLegalAiState(me)).sessao).toMatchObject({ status: 'erro', erro: LEGAL_AI_INTERRUPTED_MESSAGE })
  })
})

describe('publicar e descartar', () => {
  async function ready() {
    const session = await started()
    return (await answer(session.id, ['sim'], '', propose()))!
  }

  it('proposta igual à vigente não é publicável e publicar continua dando 400', async () => {
    const session = await started()
    const same = (await answer(session.id, ['sim'], '', propose({ termosDeUso: '# Termos v1', politicaPrivacidade: '# Privacidade v1' })))!
    expect(same.proposta).toMatchObject({ igualVigente: true, publicavel: false, motivo: 'Os textos são iguais aos da versão vigente.' })
    await expect(publishLegalAiSession(me, session.id, { revisao: same.revisao, notas: '' }, 'tela')).rejects.toMatchObject({ status: 400, code: 'LEGAL_UNCHANGED' })
  })

  it('vigente mudou depois da proposta: 409 e nenhuma versão nova (sem sobrescrever em silêncio)', async () => {
    const proposed = await ready()
    await publishLegalVersion({ termosDeUso: '# Outra pessoa', politicaPrivacidade: '# Outra', notas: '' }, 'u9')
    await expect(publishLegalAiSession(me, proposed.id, { revisao: proposed.revisao, notas: '' }, 'tela')).rejects.toMatchObject({ status: 409, code: 'LEGAL_BASE_CHANGED' })
    expect(versions.map((item) => item.versao)).toEqual([1, 2])
  })

  it('revisão velha: 409', async () => {
    const proposed = await ready()
    await expect(publishLegalAiSession(me, proposed.id, { revisao: proposed.revisao - 1, notas: '' }, 'tela')).rejects.toMatchObject({ status: 409, code: 'LEGAL_AI_REVISION' })
    expect(versions).toHaveLength(1)
  })

  it('descartar não grava versão e audita só o resumo', async () => {
    const proposed = await ready()
    expect(await discardLegalAiSession(me, proposed.id, 'tela')).toEqual({ descartada: true })
    expect(versions).toHaveLength(1)
    expect(sessions.get(proposed.id)!.status).toBe('descartada')
    const audit = mocks.audit.mock.calls.map(([input]) => input).find((input) => input.acao === 'DESCARTAR')!
    expect(audit).toMatchObject({ entidade: 'TermosProposta', entidadeId: proposed.id })
    expect(JSON.stringify(audit)).not.toContain('# Termos novos')
  })

  it('a conversa é só de quem a começou (404 para outra pessoa)', async () => {
    const proposed = await ready()
    await expect(publishLegalAiSession(other, proposed.id, { revisao: proposed.revisao, notas: '' }, 'tela')).rejects.toMatchObject({ status: 404 })
    await expect(discardLegalAiSession(other, proposed.id, 'tela')).rejects.toMatchObject({ status: 404 })
    expect((await getLegalAiState(other)).sessao).toBeNull()
  })

  it('rota de publicar: 201 com a versão; o agente nunca publica sozinho (só pela ação de quem conversa)', async () => {
    const proposed = await ready()
    expect(versions).toHaveLength(1)
    const routeOf = TERMOS_AI_ROUTES.find((item) => item.path === 'termos/ia/sessoes/:id/publicar')!
    const request = new Request('http://app/api/integrations/termos/ia/sessoes/x/publicar', { method: 'POST', body: JSON.stringify({ revisao: proposed.revisao, notas: '' }), headers: { 'content-type': 'application/json' } })
    const response = await routeOf.handler({ request, params: { id: proposed.id }, actor: me })
    expect(response.status).toBe(201)
    expect(versions).toHaveLength(2)
  })
})

describe('disponibilidade', () => {
  it('agente desligado: o estado traz o motivo e começar dá 409', async () => {
    settings = { ...settings, enabled: false }
    expect(await getLegalAiState(me)).toMatchObject({ disponivel: false, motivo: 'O Redator de termos está desligado em Integrações › Agentes.', sessao: null })
    await expect(startLegalAiSession(me)).rejects.toMatchObject({ status: 409 })
  })

  it('sem `ai` no servidor, as rotas do Redator não existem', () => {
    const adapter = termosServer({ store })
    expect(adapter.routes!.some((item) => item.path.startsWith('termos/ia'))).toBe(false)
  })
})
