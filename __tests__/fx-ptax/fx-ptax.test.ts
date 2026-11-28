import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração "Cotação do dólar (PTAX)" própria (`/fx-ptax`): definição, gravação por dia, aviso injetado e teste. */

const mocks = vi.hoisted(() => ({
  fetch: vi.fn(),
  rows: new Map<string, { date: string; usdBrl: number; quotedDate: string }>(),
}))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  dbConnect: vi.fn(async () => undefined),
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegrationConfig: vi.fn(async () => ({ baseUrl: 'https://olinda.example/odata' })) }))
vi.mock('@nandobfer/integracoes/modules/server/debug', () => ({ integrationDebug: () => ({}), debugFetch: (_dbg: unknown, _label: string, url: string, init: RequestInit) => mocks.fetch(url, init) }))

import { FX_PTAX_DEFAULT_URL, FX_PTAX_INTEGRATION_ID, FX_PTAX_JOB_ID, fxPtaxIntegration } from '@nandobfer/integracoes/modules/integrations/fx-ptax'
import { fxPtaxServer, runFxPtaxRoutine, testFxPtax } from '@nandobfer/integracoes/modules/integrations/fx-ptax/server'

const model = {
  find: (filter: { date: { $gte: string; $lte: string } }) => {
    const docs = [...mocks.rows.values()].filter((row) => row.date >= filter.date.$gte && row.date <= filter.date.$lte).sort((a, b) => a.date.localeCompare(b.date))
    const chain = { sort: () => chain, select: () => chain, lean: async () => docs }
    return chain
  },
  findOne: () => ({ sort: () => ({ lean: async () => [...mocks.rows.values()].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null }) }),
  bulkWrite: async (ops: { updateOne: { filter: { date: string }; update: { $set: { usdBrl: number; quotedDate: string } } } }[]) => {
    for (const op of ops) mocks.rows.set(op.updateOne.filter.date, { date: op.updateOne.filter.date, ...op.updateOne.update.$set })
    return {}
  },
}
const onRatesUpdated = vi.fn()

const olinda = (days: Array<[string, number]>) => new Response(JSON.stringify({ value: days.map(([date, venda]) => ({ cotacaoCompra: venda, cotacaoVenda: venda, dataHoraCotacao: `${date} 13:00:00.000000` })) }), { status: 200 })

beforeEach(() => {
  mocks.rows.clear()
  mocks.fetch.mockReset()
  onRatesUpdated.mockClear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-26T21:00:00Z'))
  fxPtaxServer({ onRatesUpdated, model: () => model as never })
})
afterEach(() => vi.useRealTimers())

describe('definição', () => {
  it('mantém o id e o campo de sempre e aparece como integração da biblioteca', () => {
    const def = fxPtaxIntegration({ permissions: { view: 'ai.view', edit: 'ai.edit' } })
    expect(def.id).toBe(FX_PTAX_INTEGRATION_ID)
    expect(def.id).toBe('fx_ptax')
    expect(def.source).toBe('library')
    expect(def.publicFields.map((field) => [field.key, field.defaultValue])).toEqual([['baseUrl', FX_PTAX_DEFAULT_URL]])
    expect(def.permissions).toEqual({ view: 'ai.view', edit: 'ai.edit' })
    expect(FX_PTAX_JOB_ID).toBe('fx-ptax-daily')
  })
})

describe('rotina e aviso injetado', () => {
  it('grava os dias que faltam no modelo injetado e avisa as telas pelo gancho do app', async () => {
    mocks.fetch.mockResolvedValue(olinda([['2026-11-20', 6.01], ['2026-11-23', 5.97], ['2026-11-24', 5.85], ['2026-11-25', 5.88], ['2026-11-26', 5.74]]))
    const summary = await runFxPtaxRoutine()
    expect(summary).toMatch(/dia\(s\) gravado\(s\); última cotação R\$ 5,7400/)
    // Domingo herda a sexta-feira.
    expect(mocks.rows.get('2026-11-22')).toMatchObject({ date: '2026-11-22', usdBrl: 6.01, quotedDate: '2026-11-20' })
    expect(onRatesUpdated).toHaveBeenCalledTimes(1)
  })

  it('sem dia faltando, nada é buscado nem avisado', async () => {
    for (let day = 1; day <= 31; day++) {
      const date = `2026-10-${String(day).padStart(2, '0')}`
      mocks.rows.set(date, { date, usdBrl: 5, quotedDate: date })
    }
    for (let day = 1; day <= 26; day++) {
      const date = `2026-11-${String(day).padStart(2, '0')}`
      mocks.rows.set(date, { date, usdBrl: 5, quotedDate: date })
    }
    expect(await runFxPtaxRoutine()).toBe('PTAX em dia')
    expect(mocks.fetch).not.toHaveBeenCalled()
    expect(onRatesUpdated).not.toHaveBeenCalled()
  })
})

describe('teste de conexão', () => {
  const context = () => ({ id: 'fx_ptax', emit: vi.fn(), signal: new AbortController().signal })

  it('sucesso com a última cotação', async () => {
    mocks.fetch.mockResolvedValue(olinda([['2026-11-26', 5.7446]]))
    await expect(testFxPtax(context())).resolves.toBe('PTAX disponível (última em 2026-11-26)')
  })

  it('serviço fora: falha com o motivo', async () => {
    mocks.fetch.mockResolvedValue(new Response('erro', { status: 503 }))
    await expect(testFxPtax(context())).rejects.toThrow(/Não foi possível ler a PTAX/)
  })

  it('sem cotação nos últimos dias: falha legível', async () => {
    mocks.fetch.mockResolvedValue(olinda([]))
    await expect(testFxPtax(context())).rejects.toThrow('O serviço PTAX não devolveu cotação nos últimos 10 dias')
  })
})
