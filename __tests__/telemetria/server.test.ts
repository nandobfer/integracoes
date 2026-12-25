import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineTelemetryCatalog, telemetryErrorType, bucketQuantile, TELEMETRY_SERVER_LIMITS } from '@nandobfer/integracoes/telemetria'
import { createTelemetryServer, metricsRequestHandler, processMetrics, type TelemetryIngestOptions } from '@nandobfer/integracoes/telemetria/server'

/** Servidor: medição, validação dos lotes, exportador privado e resumos com memória limitada. */

const catalog = defineTelemetryCatalog([
  { name: 'tasks.list.open', feature: 'tasks', side: 'browser', label: 'Abrir' },
  { name: 'tasks.list.read', feature: 'tasks', side: 'server', label: 'Ler' },
])
const HOUR = 3_600_000
let clock = HOUR * 100
let key = 0
const create = (options: { enabled?: boolean; sampleRate?: number; random?: () => number } = {}) =>
  createTelemetryServer({ catalog, key: `teste-${++key}`, enabled: true, release: { version: '2.0.0', buildId: 'b2' }, now: () => clock, ...options })

let batchNumber = 0
const batch = (overrides: Record<string, unknown> = {}) => ({
  v: 1,
  id: `lote-numero-${++batchNumber}`,
  release: { version: '1.0.0', buildId: 'b1' },
  loss: { dropped: 0, failed: 0, sends: 0, sendMs: 0 },
  signals: [{ operation: 'tasks.list.open', outcome: 'ok', durationMs: 300, sampleRate: 1 }],
  ...overrides,
})
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://interno:3000/api/telemetry', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://app.test', host: 'app.test', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const session: TelemetryIngestOptions = { session: 'dono' }

beforeEach(() => {
  clock = HOUR * 100
})

describe('medição no servidor', () => {
  it('mede sucesso e erro uma vez, devolve o resultado e relança o erro original', async () => {
    const telemetry = create()
    await expect(telemetry.measure('tasks.list.read', async () => 42)).resolves.toBe(42)
    const failure = Object.assign(new Error('Tarefa Fulano não encontrada'), { status: 404 })
    await expect(telemetry.measure('tasks.list.read', () => Promise.reject(failure))).rejects.toBe(failure)
    await expect(telemetry.measure('tasks.list.read', () => Promise.reject(new Error('mongo caiu')))).rejects.toThrow('mongo caiu')
    const { rollups } = telemetry.drain()
    expect(rollups.map(({ outcome, errorType, count, release, side }) => ({ outcome, errorType, count, release, side }))).toEqual([
      { outcome: 'ok', errorType: null, count: 1, release: { version: '2.0.0', buildId: 'b2' }, side: 'server' },
      { outcome: 'error', errorType: 'not_found', count: 1, release: { version: '2.0.0', buildId: 'b2' }, side: 'server' },
      { outcome: 'error', errorType: 'server', count: 1, release: { version: '2.0.0', buildId: 'b2' }, side: 'server' },
    ])
    const text = telemetry.render(processMetrics)
    expect(text).toContain('app_operation_duration_seconds_count{feature="tasks",operation="tasks.list.read",side="server",outcome="error",error_type="not_found"} 1')
    expect(text).toContain('process_resident_memory_bytes')
    expect(text).not.toMatch(/Fulano|2\.0\.0|b2/)
  })

  it('avisa cada medição contada; falha do observador não chega à operação', async () => {
    const seen: unknown[] = []
    const telemetry = createTelemetryServer({ catalog, key: `teste-${++key}`, enabled: true, release: { version: '2.0.0', buildId: 'b2' }, now: () => clock, onMeasurement: (item) => {
      seen.push(item)
      throw new Error('observador')
    } })
    await expect(telemetry.measure('tasks.list.read', async () => 1)).resolves.toBe(1)
    await telemetry.ingest(post(batch()), session)
    expect(seen).toEqual([
      { operation: 'tasks.list.read', feature: 'tasks', side: 'server', outcome: 'ok', errorType: null, durationMs: expect.any(Number), sampleRate: 1, release: { version: '2.0.0', buildId: 'b2' }, at: clock },
      { operation: 'tasks.list.open', feature: 'tasks', side: 'browser', outcome: 'ok', errorType: null, durationMs: 300, sampleRate: 1, release: { version: '1.0.0', buildId: 'b1' }, at: clock },
    ])
    expect(telemetry.drain().rollups).toHaveLength(2)
  })

  it('desligada não mede e só publica o indicador; ligar retoma sem recriar', async () => {
    const telemetry = create({ enabled: false })
    await telemetry.measure('tasks.list.read', async () => 1)
    expect(telemetry.drain().rollups).toEqual([])
    expect(telemetry.render(processMetrics).split('\n').filter((line) => line && !line.startsWith('#'))).toEqual(['telemetry_collection_enabled 0'])
    telemetry.configure({ enabled: true })
    await telemetry.measure('tasks.list.read', async () => 1)
    expect(telemetry.drain().rollups).toHaveLength(1)
  })

  it('a amostragem corrige a estimativa e mantém a contagem recebida', async () => {
    const draws = [0.1, 0.7]
    const telemetry = create({ sampleRate: 0.25, random: () => draws.shift() ?? 1 })
    await telemetry.measure('tasks.list.read', async () => 1)
    await telemetry.measure('tasks.list.read', async () => 1)
    expect(telemetry.drain().rollups).toEqual([expect.objectContaining({ count: 1, estimated: 4 })])
    expect(telemetry.render()).toContain('telemetry_sample_ratio 0.25')
  })

  it('bundles diferentes com a mesma chave somam no mesmo estado', async () => {
    const first = createTelemetryServer({ catalog, key: 'compartilhada', enabled: true })
    const second = createTelemetryServer({ catalog, key: 'compartilhada' })
    first.counter('app_total')({ operation: 'a' })
    second.counter('app_total')({ operation: 'a' })
    expect(first.render()).toContain('app_total{operation="a"} 2')
  })

  it('as séries das operações nascem em zero, uma por resultado e categoria de erro', async () => {
    const telemetry = create()
    const count = (outcome: string, errorType = 'none') => `app_operation_duration_seconds_count{feature="tasks",operation="tasks.list.read",side="server",outcome="${outcome}",error_type="${errorType}"}`
    const before = telemetry.render()
    for (const series of [count('ok'), count('cancelled'), count('error', 'timeout')]) expect(before).toContain(`${series} 0`)
    // 11 por operação e, nas do navegador, 3 resultados em 7 idades da versão.
    const series = 2 * 11 + 3 * 7
    expect(telemetry.status().series).toBe(series)
    await telemetry.measure('tasks.list.read', async () => 1)
    const lines = telemetry.render().split('\n').filter((line) => line.startsWith(`${count('ok')} `))
    expect(lines).toEqual([`${count('ok')} 1`])
    expect(telemetry.status().series).toBe(series)
  })

  it('para de criar séries no limite, conta as perdas e segue medindo as existentes', () => {
    const telemetry = create()
    const count = telemetry.counter('app_total')
    const free = TELEMETRY_SERVER_LIMITS.series - telemetry.status().series
    for (let index = 0; index < free + 5; index++) count({ operation: `op_${index}` })
    count({ operation: 'op_0' })
    const text = telemetry.render()
    expect(telemetry.status().series).toBe(TELEMETRY_SERVER_LIMITS.series)
    expect(text).toContain('telemetry_series_limited_total 5')
    expect(text).toContain('app_total{operation="op_0"} 2')
  })
})

describe('limite de séries e resultados declarados', () => {
  const narrow = defineTelemetryCatalog([{ name: 'tasks.list.scroll', feature: 'tasks', side: 'browser', label: 'Rolar', outcomes: ['ok'] }])

  it('`maxSeries` amplia o limite, vale o maior valor pedido para a mesma chave e tem teto', () => {
    const shared = `teste-${++key}`
    createTelemetryServer({ catalog, key: shared, enabled: true, maxSeries: 700 })
    const telemetry = createTelemetryServer({ catalog, key: shared, enabled: true })
    const add = telemetry.counter('extra_total')
    for (let index = 0; index < 800; index++) add({ item: String(index) })
    expect(telemetry.status().series).toBe(700)
    expect(telemetry.render()).not.toContain('telemetry_series_limited_total 0')
    for (const maxSeries of [0, 1.5, Number.NaN, TELEMETRY_SERVER_LIMITS.maxSeries + 1]) expect(() => createTelemetryServer({ catalog, key: `teste-${++key}`, maxSeries })).toThrow(/maxSeries/)
  })

  it('publica só as séries dos resultados declarados: 8 em vez de 32', () => {
    const telemetry = createTelemetryServer({ catalog: narrow, key: `teste-${++key}`, enabled: true })
    expect(telemetry.status().series).toBe(8)
    expect(telemetry.render()).not.toMatch(/outcome="(error|cancelled)"/)
  })

  it('recusa o lote com um resultado não declarado e não conta o do servidor', async () => {
    const telemetry = createTelemetryServer({ catalog: narrow, key: `teste-${++key}`, enabled: true })
    const signals = (outcome: string) => [{ operation: 'tasks.list.scroll', outcome, durationMs: 10, sampleRate: 1 }]
    expect(await telemetry.ingest(post(batch({ signals: signals('cancelled') })), session)).toEqual({ status: 400, rejection: 'schema' })
    expect(await telemetry.ingest(post(batch({ signals: signals('ok') })), session)).toMatchObject({ reply: { accepted: 1 } })
    telemetry.start('tasks.list.scroll').cancel()
    expect(telemetry.drain().rollups.map((row) => [row.outcome, row.count])).toEqual([['ok', 1]])
  })
})

describe('ingestão', () => {
  it('aceita o lote, atribui à release do navegador e soma as perdas informadas', async () => {
    const telemetry = create()
    const result = await telemetry.ingest(post(batch({ loss: { dropped: 2, failed: 3, refused: 1, sends: 4, sendMs: 80 } })), session)
    expect(result).toEqual({ status: 200, reply: { enabled: true, sampleRate: 1, accepted: 1 } })
    const drain = telemetry.drain()
    expect(drain.rollups).toEqual([expect.objectContaining({ hour: clock, operation: 'tasks.list.open', side: 'browser', release: { version: '1.0.0', buildId: 'b1' }, count: 1, totalMs: 300 })])
    expect(drain.transport).toEqual([{ hour: clock, batches: 1, dropped: 2, failed: 3, refused: 1, sends: 4, sendMs: 80, rejected: 0, rejectedBy: {}, limited: 0 }])
    expect(telemetry.render()).toContain('telemetry_client_lost_total{reason="send_failed"} 3')
    expect(telemetry.render()).toContain('telemetry_client_lost_total{reason="send_refused"} 1')
  })

  it('o lote repetido não conta de novo e a release desconhecida fica sem atribuição', async () => {
    const telemetry = create()
    const body = batch()
    const options = { ...session, knownRelease: () => false }
    await telemetry.ingest(post(body), options)
    expect(await telemetry.ingest(post(body), options)).toMatchObject({ status: 200, reply: { accepted: 0 } })
    expect(telemetry.drain().rollups).toEqual([expect.objectContaining({ count: 1, release: { version: null, buildId: null } })])
  })

  it.each([
    ['outra origem', post(batch(), { origin: 'https://outro.test' }), session, 403],
    ['sem Origin', new Request('http://app.test/api/telemetry', { method: 'POST', body: '{}' }), session, 403],
    ['pedido de outro site', post(batch(), { 'sec-fetch-site': 'cross-site' }), session, 403],
    ['texto puro', post(batch(), { 'content-type': 'text/plain' }), session, 415],
    ['corpo acima de 16 KB', post(`"${'x'.repeat(17 * 1024)}"`), session, 413],
    ['JSON inválido', post('{'), session, 400],
    ['campo fora do contrato', post(batch({ signals: [{ operation: 'tasks.list.open', outcome: 'ok', durationMs: 1, sampleRate: 1, search: 'texto digitado' }] })), session, 400],
    ['operação do servidor', post(batch({ signals: [{ operation: 'tasks.list.read', outcome: 'ok', durationMs: 1, sampleRate: 1 }] })), session, 400],
    ['operação desconhecida', post(batch({ signals: [{ operation: 'x.y', outcome: 'ok', durationMs: 1, sampleRate: 1 }] })), session, 400],
    ['erro sem categoria', post(batch({ signals: [{ operation: 'tasks.list.open', outcome: 'error', durationMs: 1, sampleRate: 1 }] })), session, 400],
    ['release com texto livre', post(batch({ release: { version: 'a b/c?d', buildId: null } })), session, 400],
    ['lote com mais de 20 sinais', post(batch({ signals: Array.from({ length: 21 }, () => ({ operation: 'tasks.list.open', outcome: 'ok', durationMs: 1, sampleRate: 1 })) })), session, 400],
  ])('recusa %s sem gravar sinal', async (_name, request, options, status) => {
    const telemetry = create()
    expect(await telemetry.ingest(request, options)).toMatchObject({ status, rejection: expect.any(String) })
    const drain = telemetry.drain()
    expect(drain.rollups).toEqual([])
    expect(drain.transport).toEqual([expect.objectContaining({ rejected: 1, batches: 0 })])
  })

  it('guarda o motivo de cada recusa, inclusive depois de uma gravação que falhou', async () => {
    const telemetry = create()
    await telemetry.ingest(post(batch(), { origin: 'https://outro.test' }), session)
    await telemetry.ingest(post(batch()), { session: null, previousSession: 'dono' })
    const drain = telemetry.drain()
    await telemetry.ingest(post(batch(), { origin: 'https://outro.test' }), session)
    telemetry.restore(drain)
    expect(telemetry.drain().transport).toEqual([expect.objectContaining({ rejected: 3, rejectedBy: { origin: 2, unauthorized: 1 } })])
  })

  it.each([
    ['anônimo, mesmo com a origem do app', post(batch()), null],
    ['sessão anterior comprovada, mas de outra origem', post(batch(), { origin: 'https://outro.test' }), 'dono'],
  ])('sem sessão (%s): 401 sem alterar os contadores nem ler o corpo', async (_name, request, previousSession) => {
    const telemetry = create()
    const before = telemetry.render()
    expect(await telemetry.ingest(request, { session: null, previousSession })).toEqual({ status: 401, rejection: 'unauthorized' })
    expect(request.bodyUsed).toBe(false)
    expect(telemetry.drain()).toEqual({ rollups: [], transport: [] })
    expect(telemetry.render()).toBe(before)
  })

  it('a recusa de uma sessão anterior comprovada conta, dentro do limite de lotes', async () => {
    const telemetry = create()
    for (let index = 0; index < TELEMETRY_SERVER_LIMITS.batchesPerMinute + 5; index++) expect(await telemetry.ingest(post(batch()), { session: null, previousSession: 'dono' })).toEqual({ status: 401, rejection: 'unauthorized' })
    expect(telemetry.drain().transport).toEqual([expect.objectContaining({ rejected: TELEMETRY_SERVER_LIMITS.batchesPerMinute, rejectedBy: { unauthorized: TELEMETRY_SERVER_LIMITS.batchesPerMinute } })])
  })

  it.each<[string, { version: string; buildId: string }, Partial<TelemetryIngestOptions>, string]>([
    ['a mesma do servidor', { version: '2.0.0', buildId: 'b2' }, {}, '0'],
    ['anterior, informada pelo app', { version: '1.0.0', buildId: 'b1' }, { releaseAge: () => 1 }, '1'],
    ['anterior, sem o histórico', { version: '1.0.0', buildId: 'b1' }, {}, 'other'],
    ['além do limite', { version: '1.0.0', buildId: 'b1' }, { releaseAge: () => 6 }, 'other'],
    ['desconhecida', { version: '9.9.9', buildId: 'b9' }, { knownRelease: () => false, releaseAge: () => 0 }, 'other'],
  ])('conta a operação pela idade da versão da página: %s', async (_name, release, options, age) => {
    const telemetry = create()
    await telemetry.ingest(post(batch({ release })), { ...session, ...options })
    const counted = telemetry.render().split('\n').filter((line) => line.startsWith('app_operation_release_total{') && !line.endsWith(' 0'))
    expect(counted).toEqual([`app_operation_release_total{operation="tasks.list.open",outcome="ok",release_age="${age}"} 1`])
    expect(telemetry.render()).not.toContain(release.buildId)
  })

  it('atrás do proxy, compara com o host encaminhado', async () => {
    const telemetry = create()
    expect(await telemetry.ingest(post(batch(), { host: 'app:3000', 'x-forwarded-host': 'app.test' }), session)).toMatchObject({ status: 200 })
  })

  it('30 lotes por minuto por sessão; o minuto seguinte libera', async () => {
    const telemetry = create()
    for (let index = 0; index < TELEMETRY_SERVER_LIMITS.batchesPerMinute; index++) expect(await telemetry.ingest(post(batch()), session)).toMatchObject({ status: 200 })
    expect(await telemetry.ingest(post(batch()), session)).toEqual({ status: 429, rejection: 'rate' })
    expect(await telemetry.ingest(post(batch()), { session: 'outra' })).toMatchObject({ status: 200 })
    clock += 60_000
    expect(await telemetry.ingest(post(batch()), session)).toMatchObject({ status: 200 })
  })

  it('desligada, responde que está desligada e não grava', async () => {
    const telemetry = create({ enabled: false })
    expect(await telemetry.ingest(post(batch()), session)).toEqual({ status: 200, reply: { enabled: false, sampleRate: 1, accepted: 0 } })
    expect(telemetry.drain()).toEqual({ rollups: [], transport: [] })
  })
})

describe('resumos por hora', () => {
  it('separa as horas e devolve o que não foi gravado sem perder o que chegou depois', async () => {
    const telemetry = create()
    await telemetry.measure('tasks.list.read', async () => 1)
    clock += HOUR
    await telemetry.measure('tasks.list.read', async () => 1)
    const drain = telemetry.drain()
    expect(drain.rollups.map((row) => row.hour)).toEqual([HOUR * 100, HOUR * 101])
    await telemetry.measure('tasks.list.read', async () => 1)
    telemetry.restore(drain)
    const again = telemetry.drain()
    expect(again.rollups.map((row) => [row.hour, row.count]).sort()).toEqual([[HOUR * 100, 1], [HOUR * 101, 2]])
    expect(telemetry.drain()).toEqual({ rollups: [], transport: [] })
  })

  it('percentil pelas faixas', () => {
    expect(bucketQuantile([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0.95)).toBeNull()
    expect(bucketQuantile([9, 0, 1, 0, 0, 0, 0, 0, 0, 0], 0.5)).toBe(0.05)
    expect(bucketQuantile([9, 0, 1, 0, 0, 0, 0, 0, 0, 0], 0.95)).toBe(0.25)
  })
})

describe('endpoint privado', () => {
  const call = (remoteAddress: string | undefined, url = '/metrics', method = 'GET') => {
    const end = vi.fn()
    const writeHead = vi.fn(() => ({ end }))
    metricsRequestHandler({ render: () => 'texto', allowedAddresses: ['10.0.0.9'] })({ socket: { remoteAddress }, url, method, headers: { 'x-forwarded-for': '10.0.0.9' } } as unknown as IncomingMessage, { writeHead } as unknown as ServerResponse)
    return [writeHead.mock.calls[0]?.[0 as never], end.mock.calls[0]?.[0]]
  }
  it('só o endereço do coletor lê /metrics; o cabeçalho encaminhado não vale', () => {
    expect(call('::ffff:10.0.0.9')).toEqual([200, 'texto'])
    expect(call('10.0.0.8')).toEqual([403, undefined])
    expect(call(undefined)).toEqual([403, undefined])
    expect(call('10.0.0.9', '/')).toEqual([404, undefined])
    expect(call('10.0.0.9', '/metrics', 'POST')).toEqual([405, undefined])
  })
})

describe('categorias de erro e catálogo', () => {
  it('classifica por status e código, sem ler a mensagem', () => {
    expect([400, 401, 403, 404, 409, 422, 429, 500, 504].map((status) => telemetryErrorType({ response: { status } }))).toEqual(['validation', 'unauthorized', 'unauthorized', 'not_found', 'conflict', 'validation', 'rate_limited', 'server', 'timeout'])
    expect(telemetryErrorType({ code: 'ECONNABORTED' })).toBe('timeout')
    expect(telemetryErrorType({ code: 'ERR_NETWORK' })).toBe('network')
    expect(telemetryErrorType('texto')).toBe('unknown')
  })

  it('recusa resultados vazios, repetidos ou desconhecidos', () => {
    const base = { name: 'tasks.list.open', feature: 'tasks', side: 'browser', label: 'Abrir' } as const
    for (const outcomes of [[], ['ok', 'ok'], ['talvez']]) expect(() => defineTelemetryCatalog([{ ...base, outcomes: outcomes as never }])).toThrow(/resultados inválidos/)
  })

  it('recusa nome repetido ou fora do formato', () => {
    const operation = { name: 'a.b', feature: 'a', side: 'browser', label: 'A' } as const
    expect(() => defineTelemetryCatalog([operation, operation])).toThrow('repetida')
    expect(() => defineTelemetryCatalog([{ ...operation, name: 'Tarefa 123' }])).toThrow('inválido')
  })
})
