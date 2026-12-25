import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineTelemetryCatalog, TELEMETRY_CLIENT_LIMITS, type TelemetryBatch } from '@nandobfer/integracoes/telemetria'
import { createTelemetryClient, type TelemetryClientOptions } from '@nandobfer/integracoes/telemetria/browser'

/** Cliente do navegador: emissão única, amostragem, limites, novas tentativas, pausa e perdas sem recursão. */

const catalog = defineTelemetryCatalog([
  { name: 'tasks.list.open', feature: 'tasks', side: 'browser', label: 'Abrir' },
  { name: 'tasks.list.filter', feature: 'tasks', side: 'browser', label: 'Filtrar', event: 'task_filter_apply' },
  { name: 'tasks.list.scroll', feature: 'tasks', side: 'browser', label: 'Rolar', outcomes: ['ok'] },
  { name: 'tasks.list.read', feature: 'tasks', side: 'server', label: 'Ler' },
])

const sent: TelemetryBatch[] = []
let respond: () => Promise<Response>
const accepted = (enabled = true, sampleRate = 1) => new Response(JSON.stringify({ enabled, sampleRate, accepted: 1 }), { status: 200 })
const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
  sent.push(JSON.parse(String(init.body)))
  return respond()
})

const create = (options: Partial<TelemetryClientOptions<(typeof catalog.names)[number]>> = {}) =>
  createTelemetryClient({ catalog, endpoint: '/api/telemetry', enabled: true, now: () => Date.now(), release: { version: '1.0.0', buildId: 'build-1' }, fetch: fetchMock as unknown as typeof fetch, ...options })

beforeEach(() => {
  vi.useFakeTimers()
  sent.length = 0
  fetchMock.mockClear()
  respond = async () => accepted()
})
afterEach(() => vi.useRealTimers())

describe('cliente de telemetria', () => {
  it('envia uma só vez cada interação, com operação, duração, amostragem e release', async () => {
    const client = create()
    const interaction = client.start('tasks.list.open')
    await vi.advanceTimersByTimeAsync(120)
    interaction.ok()
    interaction.ok()
    interaction.error(new Error('tarde demais'))
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs)
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({ v: 1, release: { version: '1.0.0', buildId: 'build-1' }, signals: [{ operation: 'tasks.list.open', outcome: 'ok', durationMs: 120, sampleRate: 1 }] })
  })

  it('leva só a categoria do erro, nunca a mensagem; cancelamento não é erro', async () => {
    const client = create()
    client.start('tasks.list.open').error({ response: { status: 503 }, message: 'segredo pesquisado' })
    client.start('tasks.list.open').error(Object.assign(new Error('x'), { name: 'CanceledError' }))
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs)
    expect(sent[0].signals).toEqual([
      { operation: 'tasks.list.open', outcome: 'error', errorType: 'server', durationMs: 0, sampleRate: 1 },
      { operation: 'tasks.list.open', outcome: 'cancelled', durationMs: 0, sampleRate: 1 },
    ])
    expect(JSON.stringify(sent)).not.toContain('segredo')
  })

  it('desligada não mede nem envia; ligar retoma sem recriar e não conta a interação iniciada antes', async () => {
    const client = create()
    const old = client.start('tasks.list.open')
    client.start('tasks.list.open').ok()
    client.configure({ enabled: false })
    old.ok()
    client.start('tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchMock).not.toHaveBeenCalled()
    client.configure({ enabled: true })
    old.ok()
    client.start('tasks.list.filter').ok()
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs)
    expect(sent.flatMap((batch) => batch.signals.map((signal) => signal.operation))).toEqual(['tasks.list.filter'])
  })

  it('a resposta do backend desliga a coleta na hora', async () => {
    respond = async () => accepted(false)
    const client = create()
    client.start('tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs)
    expect(client.settings().enabled).toBe(false)
    client.start('tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('um sorteio por interação: métrica, erro e evento seguem a mesma amostra', async () => {
    const draws = [0.9, 0.1]
    const client = create({ sampleRate: 0.5, random: () => draws.shift() ?? 0.9 })
    const events: string[] = []
    client.onEvent((event) => events.push(event))
    client.start('tasks.list.filter').ok()
    client.start('tasks.list.filter').ok()
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs)
    expect(events).toEqual(['task_filter_apply'])
    expect(sent[0].signals).toEqual([expect.objectContaining({ operation: 'tasks.list.filter', sampleRate: 0.5 })])
  })

  it('o mesmo escopo divide o sorteio até ser liberado', () => {
    const draws = [0.1, 0.9]
    const client = create({ sampleRate: 0.5, random: () => draws.shift() ?? 0.9 })
    expect([client.sampled('/tarefas'), client.sampled('/tarefas')]).toEqual([true, true])
    client.releaseScope('/tarefas')
    expect(client.sampled('/tarefas')).toBe(false)
  })

  it('evento só em sucesso, e um ouvinte com falha não afeta a medição', async () => {
    const client = create()
    const events: string[] = []
    client.onEvent(() => {
      throw new Error('bloqueado')
    })
    client.onEvent((event) => events.push(event))
    client.start('tasks.list.filter').error(new Error('x'))
    expect(events).toEqual([])
    client.start('tasks.list.filter').ok()
    expect(events).toEqual(['task_filter_apply'])
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs)
    expect(sent[0].signals).toHaveLength(2)
  })

  it('resultado não declarado não é enviado, para não derrubar o lote', async () => {
    const client = create()
    client.start('tasks.list.scroll').cancel()
    client.start('tasks.list.scroll').ok()
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs)
    expect(sent[0].signals.map((signal) => signal.outcome)).toEqual(['ok'])
  })

  it('operação do servidor ou desconhecida não é enviada pelo navegador', async () => {
    const client = create()
    client.start('tasks.list.read').ok()
    client.start('qualquer.coisa' as 'tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('destino fora do ar: 3 tentativas com o mesmo lote, pausa de 5 min e perda informada no lote seguinte, sem sinal novo', async () => {
    respond = async () => {
      throw new TypeError('fetch failed')
    }
    const client = create()
    client.start('tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs + 5_000 + 15_000)
    expect(sent).toHaveLength(3)
    expect(new Set(sent.map((batch) => batch.id)).size).toBe(1)
    expect(client.stats()).toMatchObject({ paused: true, queued: 0, loss: { failed: 1, refused: 0, sends: 3 } })

    respond = async () => accepted()
    client.start('tasks.list.filter').ok()
    await vi.advanceTimersByTimeAsync(4 * 60_000)
    expect(sent).toHaveLength(3)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(sent).toHaveLength(4)
    expect(sent[3]).toMatchObject({ loss: { failed: 1, dropped: 0, sends: 3 }, signals: [{ operation: 'tasks.list.filter' }] })
    expect(sent[3].signals).toHaveLength(1)
    // O lote aceito já informou as perdas: só resta o próprio envio, sem novo pedido.
    expect(client.stats().loss).toMatchObject({ failed: 0, sends: 1 })
    await vi.advanceTimersByTimeAsync(10 * 60_000)
    expect(sent).toHaveLength(4)
  })

  it('prazo de 5 s aborta o envio pendurado', async () => {
    const client = create({
      fetch: ((_url: string, init: RequestInit) => new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('x', 'AbortError'))))) as unknown as typeof fetch,
    })
    client.start('tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(TELEMETRY_CLIENT_LIMITS.flushMs + TELEMETRY_CLIENT_LIMITS.timeoutMs)
    expect(client.stats().loss.sends).toBe(1)
    expect(client.stats().queued).toBe(1)
  })

  it('sem acesso, pausa sem insistir; lote recusado é abandonado', async () => {
    respond = async () => new Response(null, { status: 401 })
    const client = create()
    client.start('tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(sent).toHaveLength(1)
    expect(client.stats()).toMatchObject({ paused: true, loss: { failed: 0, refused: 1 } })
  })

  it('fila limitada a 100: descarta o mais antigo e conta; envia em lotes de 20', async () => {
    let release = () => {}
    respond = () => new Promise((resolve) => (release = () => resolve(accepted())))
    const client = create()
    for (let index = 0; index < TELEMETRY_CLIENT_LIMITS.batch; index++) client.start('tasks.list.open').ok()
    await vi.advanceTimersByTimeAsync(0)
    expect(sent[0].signals).toHaveLength(20)
    for (let index = 0; index < TELEMETRY_CLIENT_LIMITS.queue + 7; index++) client.start('tasks.list.filter').ok()
    expect(client.stats()).toMatchObject({ queued: 120, loss: { dropped: 7 } })
    respond = async () => accepted()
    release()
    await vi.advanceTimersByTimeAsync(0)
    expect(sent[1]).toMatchObject({ loss: { dropped: 7 } })
    await vi.advanceTimersByTimeAsync(1_000)
    expect(sent).toHaveLength(6)
  })
})
