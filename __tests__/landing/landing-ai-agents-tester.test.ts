import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Teste do hub "Agentes" para os agentes da landing (MON-11): Designer de bloco e Designer da página conferidos na hora
 * (ligado, provedor e modelo, provedor respondendo e modelo/reservas no catálogo). Verde com todos os ligados
 * disponíveis, amarelo com parte ou com nenhum ligado, vermelho com nenhum ligado disponível.
 */

const mocks = vi.hoisted(() => ({
  availability: vi.fn(async (_settings: { provider: string | null }, _label: string) => ({ available: true, reason: null as string | null })),
  catalog: vi.fn(async (_settings: unknown, _fallbacks: unknown) => undefined),
}))

vi.mock('@nandobfer/integracoes/modules/integrations/ia/agents/server', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/integrations/ia/agents/server')>()),
  agentAvailability: mocks.availability,
  assertAgentCatalog: mocks.catalog,
}))

import type { LandingAiAgentSettings, LandingDocument } from '@nandobfer/integracoes/modules/integrations/landing'
import { landingAiAgentsTester, landingEditorContentOptions, landingServer } from '@nandobfer/integracoes/modules/integrations/landing/server'
import { testModel } from './fixtures'

const base: LandingAiAgentSettings = { enabled: true, provider: 'command-code', model: 'deepseek/deepseek-v4.1-flash', agent: null, variant: null, temperature: null, maxOutputTokens: null, fallbacks: [], instrucoes: '' }
let settings: Record<'bloco' | 'pagina', LandingAiAgentSettings>

const configure = () =>
  landingServer<LandingDocument>({
    store: { list: async () => [], find: async () => null, create: async () => true },
    ...landingEditorContentOptions(testModel()),
    editor: {
      model: testModel(),
      drafts: { get: async () => null, create: async () => true, replace: async () => true },
      abilities: async () => ({ ver: true, editar: true, ia: true, publicar: true }),
      ai: {
        store: { create: async () => undefined, get: async () => null, update: async () => undefined, listOpen: async () => [], getConversation: async () => [], appendConversation: async () => undefined },
        loadSettings: async (kind) => ({ settings: settings[kind], isDefault: false }),
      },
    },
  })

const run = async () => {
  const lines: [string, string][] = []
  const emit = (level: string, message: string) => void lines.push([level, message])
  try {
    const outcome = await landingAiAgentsTester()({ id: 'ai', emit: emit as never, signal: new AbortController().signal })
    return { ok: true, outcome, lines }
  } catch (error) {
    return { ok: false, error: (error as Error).message, lines }
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  settings = { bloco: { ...base }, pagina: { ...base } }
  configure()
})

describe('landingAiAgentsTester', () => {
  it('os dois ligados e dispon\u00edveis: verde, com o cat\u00e1logo conferido (modelo e reservas)', async () => {
    settings.bloco.fallbacks = [{ model: 'reserva', variant: null }]
    const result = await run()
    expect(result).toMatchObject({ ok: true, outcome: '2 agente(s) dispon\u00edvel(is)' })
    expect(mocks.catalog).toHaveBeenCalledWith(expect.objectContaining({ model: 'deepseek/deepseek-v4.1-flash' }), [{ model: 'reserva', variant: null }])
    expect(result.lines).toEqual(expect.arrayContaining([['success', 'Designer de bloco: dispon\u00edvel'], ['success', 'Designer da p\u00e1gina: dispon\u00edvel']]))
  })

  it('um desligado: conta só o ligado (verde se ele estiver disponível), sem conferir o catálogo do desligado', async () => {
    settings.pagina = { ...base, enabled: false }
    const result = await run()
    expect(result).toMatchObject({ ok: true, outcome: '1 agente(s) disponível(is)' })
    expect(mocks.catalog).toHaveBeenCalledTimes(1)
    expect(result.lines).toContainEqual(['info', 'Designer da p\u00e1gina: desativado'])
  })

  it('um ligado disponível e outro não: amarelo com a conta', async () => {
    mocks.availability.mockResolvedValueOnce({ available: false, reason: 'Command Code não está conectado' })
    expect(await run()).toMatchObject({ ok: true, outcome: { message: '1 de 2 agente(s) disponível(is)' } })
  })

  it('nenhum ligado: amarelo "Nenhum agente ligado", nunca vermelho', async () => {
    settings = { bloco: { ...base, enabled: false }, pagina: { ...base, enabled: false } }
    expect(await run()).toMatchObject({ ok: true, outcome: { message: 'Nenhum agente ligado' } })
  })

  it('provedor sem resposta ou modelo fora do cat\u00e1logo: vermelho com o motivo de cada agente', async () => {
    mocks.availability.mockResolvedValueOnce({ available: false, reason: 'Command Code n\u00e3o est\u00e1 conectado' })
    mocks.catalog.mockRejectedValueOnce(new Error('Modelo x n\u00e3o est\u00e1 dispon\u00edvel no Command Code'))
    const result = await run()
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('Nenhum agente ligado est\u00e1 dispon\u00edvel') })
    expect(result.lines).toEqual(expect.arrayContaining([['error', 'Designer de bloco: Command Code n\u00e3o est\u00e1 conectado'], ['error', 'Designer da p\u00e1gina: Modelo x n\u00e3o est\u00e1 dispon\u00edvel no Command Code']]))
  })
})
