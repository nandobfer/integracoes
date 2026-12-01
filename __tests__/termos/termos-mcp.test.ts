import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Catálogo MCP dos Termos e privacidade (MON-13, `/termos/mcp`, sem transporte): lista pelas capacidades, JSON Schema da
 * entrada de cada ferramenta pela conversão real, nenhuma ferramenta que cria acesso ou conversa com o agente interno
 * (R3), publicar destrutivo e bloqueado por pendência (R1), e o guia com as mesmas instruções do agente.
 */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async (_input: Record<string, unknown>) => undefined) }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  runtime: () => ({ realtime: { trigger: vi.fn(async () => undefined) } }),
}))

import { AI_AGENT_SETTINGS_DEFAULTS } from '@nandobfer/integracoes/modules/integrations/ia/agents'
import { LEGAL_AI_OPEN_STATUSES, legalAiInstructions } from '@nandobfer/integracoes/modules/integrations/termos'
import { TERMOS_MCP_TOOLS, runTermosMcpTool, termosMcpToolList, type TermosAbilities } from '@nandobfer/integracoes/modules/integrations/termos/mcp'
import { termosServer, type LegalAiStore, type StoredLegalAiSession, type StoredLegalVersion } from '@nandobfer/integracoes/modules/integrations/termos/server'

let versions: StoredLegalVersion[]
let sessions: Map<string, StoredLegalAiSession>
const aiStore: LegalAiStore = {
  create: async (session) => void sessions.set(session.id, structuredClone(session)),
  get: async (id) => (sessions.has(id) ? structuredClone(sessions.get(id)!) : null),
  findOpen: async (dono, canal) => [...sessions.values()].find((item) => item.dono === dono && item.canal === canal && LEGAL_AI_OPEN_STATUSES.includes(item.status)) ?? null,
  update: async (id, patch, guard = {}) => {
    const current = sessions.get(id)
    if (!current || (guard.status && !guard.status.includes(current.status)) || (guard.revisao !== undefined && current.revisao !== guard.revisao)) return false
    sessions.set(id, { ...current, ...structuredClone(patch) })
    return true
  },
  listRunning: async () => [],
}

const all: TermosAbilities = { ver: true, propor: true, publicar: true }
const ctx = (abilities: TermosAbilities = all, id = 'token:t1') => ({ actor: { id }, abilities })
const proposal = { termosDeUso: '# Termos novos', politicaPrivacidade: '# Privacidade nova', resumo: ['Cookies declarados'] }

beforeEach(() => {
  vi.clearAllMocks()
  versions = [{ versao: 1, termosDeUso: '# Termos v1', politicaPrivacidade: '# Privacidade v1', notas: '', publicadoPor: 'u0', publicadoEm: new Date('2026-11-01') }]
  sessions = new Map()
  termosServer({
    store: {
      list: async (limit: number) => [...versions].sort((a, b) => b.versao - a.versao).slice(0, limit),
      find: async (versao: number) => versions.find((item) => item.versao === versao) ?? null,
      create: async (record: StoredLegalVersion) => (versions.some((item) => item.versao === record.versao) ? false : (versions.push(record), true)),
      readAcceptance: async () => null,
      writeAcceptance: async () => true,
    },
    ai: { store: aiStore, loadSettings: async () => ({ settings: AI_AGENT_SETTINGS_DEFAULTS, isDefault: true }) },
  })
})

describe('catálogo', () => {
  it('lista pelas capacidades: ver; propor; publicar só junto de propor', () => {
    const names = (abilities: TermosAbilities) => termosMcpToolList(abilities).map((item) => item.name)
    expect(names({ ver: true, propor: false, publicar: false })).toEqual(['termos_estado', 'termos_ler_versao', 'termos_guia_da_entrevista'])
    expect(names({ ver: false, propor: true, publicar: false })).toEqual(['termos_estado', 'termos_ler_versao', 'termos_guia_da_entrevista', 'termos_propor', 'termos_ver_proposta', 'termos_descartar_proposta'])
    expect(names({ ver: true, propor: false, publicar: true })).not.toContain('termos_publicar_proposta')
    expect(names(all)).toContain('termos_publicar_proposta')
  })

  it('cada entrada sai como JSON Schema de objeto (conversão real, io: input), sem instância do validador', () => {
    for (const item of termosMcpToolList(all)) {
      expect(item.inputSchema.type, item.name).toBe('object')
      expect(JSON.parse(JSON.stringify(item.inputSchema)), item.name).toEqual(item.inputSchema)
      expect(item.inputSchema).not.toHaveProperty('_zod')
    }
    const propose = termosMcpToolList(all).find((item) => item.name === 'termos_propor')!
    expect((propose.inputSchema.required as string[]).sort()).toEqual(['politicaPrivacidade', 'resumo', 'termosDeUso'])
  })

  it('nenhuma ferramenta cria acesso nem conversa com o agente interno da entrevista (R3)', () => {
    const forbidden = /criar|convid|conced|token|conex|perfil|permiss|acesso|registrar|configur|iniciar|responder|entrevistar|pergunta_/i
    expect(TERMOS_MCP_TOOLS.map((item) => item.name).filter((name) => forbidden.test(name))).toEqual([])
  })

  it('publicar é a única destrutiva (pede aprovação humana no servidor MCP)', () => {
    expect(TERMOS_MCP_TOOLS.filter((item) => item.annotations.destructiveHint).map((item) => item.name)).toEqual(['termos_publicar_proposta'])
  })

  it('o catálogo não alcança o transporte (SDK do MCP) nem o framework', () => {
    const source = readFileSync(new URL('../../src/integrations/termos/mcp.ts', import.meta.url), 'utf8')
    expect(source).not.toMatch(/@modelcontextprotocol|from "next|from "react"/)
  })
})

describe('execução', () => {
  it('guia da entrevista: as mesmas instruções e contratos do agente', async () => {
    const guide = (await runTermosMcpTool('termos_guia_da_entrevista', {}, ctx({ ver: true, propor: false, publicar: false }))) as { instrucoes: string; naoSei: { rotulo: string }; contratos: { pergunta: { properties: Record<string, unknown> } } }
    expect(guide.instrucoes).toBe(legalAiInstructions())
    expect(guide.naoSei.rotulo).toBe('Não sei')
    expect(Object.keys(guide.contratos.pergunta.properties)).toEqual(expect.arrayContaining(['tema', 'pergunta', 'contexto', 'tipo', 'opcoes', 'textoLivre']))
  })

  it('sem a capacidade: 403; entrada inválida: 400', async () => {
    await expect(runTermosMcpTool('termos_propor', proposal, ctx({ ver: true, propor: false, publicar: false }))).rejects.toMatchObject({ status: 403 })
    await expect(runTermosMcpTool('termos_publicar_proposta', { propostaId: 'a'.repeat(32), revisao: 1 }, ctx({ ver: true, propor: false, publicar: true }))).rejects.toMatchObject({ status: 403 })
    await expect(runTermosMcpTool('termos_propor', { ...proposal, resumo: [] }, ctx())).rejects.toMatchObject({ status: 400 })
  })

  it('proposta com pendência não é publicável e publicar dá 409 sem gravar (R1)', async () => {
    const view = (await runTermosMcpTool('termos_propor', { ...proposal, pendencias: [{ tema: 'encarregado', descricao: 'Nome do encarregado' }] }, ctx())) as { propostaId: string; revisao: number; publicavel: boolean; motivo: string }
    expect(view).toMatchObject({ revisao: 1, publicavel: false, motivo: 'Resolva a pendência antes de publicar.' })
    await expect(runTermosMcpTool('termos_publicar_proposta', { propostaId: view.propostaId, revisao: 1 }, ctx())).rejects.toMatchObject({ status: 409, code: 'LEGAL_AI_PENDING' })
    expect(versions).toHaveLength(1)
  })

  it('propor de novo substitui a proposta (revisão + 1); publicar grava a versão com origem agente pelo canal mcp', async () => {
    const first = (await runTermosMcpTool('termos_propor', { ...proposal, pendencias: [{ tema: 'foro', descricao: 'Cidade do foro' }] }, ctx())) as { propostaId: string }
    const second = (await runTermosMcpTool('termos_propor', proposal, ctx())) as { propostaId: string; revisao: number; publicavel: boolean }
    expect(second).toMatchObject({ propostaId: first.propostaId, revisao: 2, publicavel: true })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'TermosProposta', acao: 'ATUALIZAR', userId: 'token:t1' }))
    await expect(runTermosMcpTool('termos_publicar_proposta', { propostaId: second.propostaId, revisao: 1 }, ctx())).rejects.toMatchObject({ status: 409 })
    const result = (await runTermosMcpTool('termos_publicar_proposta', { propostaId: second.propostaId, revisao: 2, notas: 'Pelo MCP' }, ctx())) as { versao: number }
    expect(result.versao).toBe(2)
    expect(versions[1]).toMatchObject({ publicadoPor: 'token:t1', notas: 'Pelo MCP' })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ acao: 'PUBLICAR', depois: expect.objectContaining({ origem: 'agente', canal: 'mcp' }) }))
  })

  it('a proposta é da credencial: outra credencial recebe 404; descartar não grava versão', async () => {
    const view = (await runTermosMcpTool('termos_propor', proposal, ctx())) as { propostaId: string }
    await expect(runTermosMcpTool('termos_ver_proposta', { propostaId: view.propostaId }, ctx(all, 'token:t2'))).rejects.toMatchObject({ status: 404 })
    expect(await runTermosMcpTool('termos_descartar_proposta', { propostaId: view.propostaId }, ctx())).toEqual({ descartada: true })
    expect(versions).toHaveLength(1)
  })

  it('estado e leitura de versão', async () => {
    const state = (await runTermosMcpTool('termos_estado', {}, ctx())) as { vigente: { versao: number }; propostaAberta: null }
    expect(state).toMatchObject({ vigente: { versao: 1 }, propostaAberta: null })
    expect(await runTermosMcpTool('termos_ler_versao', {}, ctx())).toMatchObject({ versao: 1, termosDeUso: '# Termos v1' })
    await expect(runTermosMcpTool('termos_ler_versao', { versao: 9 }, ctx())).rejects.toMatchObject({ status: 404 })
  })
})
