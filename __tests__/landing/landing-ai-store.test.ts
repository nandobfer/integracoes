import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Armazenamento Mongoose das propostas da IA (MON-11): a proposta com erro continua na lista que o editor lê, para o
 * motivo aparecer na tela até quem pediu fechar (antes, o erro saía da lista e a barra "IA trabalhando" sumia).
 */

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  dbConnect: vi.fn(async () => undefined),
}))

import { LANDING_AI_OPEN_STATUSES, LandingAiProposalModel, mongooseLandingAiStore } from '@nandobfer/integracoes/modules/integrations/landing/server'

describe('mongooseLandingAiStore().listOpen', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('lista as propostas em andamento, prontas, aplicadas e com erro (não as encerradas)', async () => {
    const lean = vi.fn(async () => [{ _id: 'x', id: 'a', status: 'erro' }])
    const chain = { sort: () => chain, limit: () => chain, lean }
    const find = vi.spyOn(LandingAiProposalModel, 'find').mockReturnValue(chain as never)
    const list = await mongooseLandingAiStore().listOpen()
    expect(list).toEqual([{ id: 'a', status: 'erro' }])
    const filter = find.mock.calls[0][0] as unknown as { status: { $in: string[] } }
    expect(filter.status.$in).toEqual(expect.arrayContaining(['planejando', 'aguardando', 'gerando', 'pronta', 'aplicada', 'erro']))
    expect(filter.status.$in).not.toEqual(expect.arrayContaining(['descartada']))
    expect(filter.status.$in).toEqual(LANDING_AI_OPEN_STATUSES)
  })
})
