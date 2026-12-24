import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Adaptador da central: configuração por ambiente e leitores do Prometheus e do Umami com o `fetch` simulado. */

const mocks = vi.hoisted(() => ({ values: {} as Record<string, unknown> }))
vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegration: vi.fn(async () => ({ values: mocks.values })) }))

import { telemetriaIntegration, telemetrySettingsOf } from '@nandobfer/integracoes/telemetria/integration'
import { prometheusReader, telemetriaServer, testTelemetria, umamiReader } from '@nandobfer/integracoes/telemetria/integration/server'

type Route = (url: URL, init: RequestInit) => unknown
let routes: Record<string, Route>
const calls: { path: string; auth: string | null }[] = []
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

beforeEach(() => {
  routes = {}
  calls.length = 0
  mocks.values = {}
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input)
    calls.push({ path: url.pathname, auth: new Headers(init.headers).get('authorization') })
    const route = routes[url.pathname]
    if (!route) return json({}, 404)
    const result = route(url, init)
    return result instanceof Response ? result : json(result)
  })
})
afterEach(() => vi.unstubAllGlobals())

const site = { id: 's1', name: 'Opex', domain: 'opex.test' }
const sitesRoutes = () => {
  routes['/api/me/websites'] = () => ({ data: [site] })
  routes['/api/me/teams'] = () => ({ data: [] })
}

describe('definição e configuração', () => {
  it('só produção nasce ligada; amostragem em porcentagem; segredos fora dos campos públicos', () => {
    const definition = telemetriaIntegration()
    expect(definition).toMatchObject({ id: 'telemetria', source: 'library' })
    expect(definition.secretFields.map((field) => field.key)).toEqual(['umamiPassword', 'umamiApiKey'])
    expect([...definition.publicFields, ...definition.secretFields].every((field) => !field.env)).toBe(true)
    expect(telemetrySettingsOf({}, 'production')).toEqual({ enabled: true, sampleRate: 1 })
    expect(telemetrySettingsOf({}, 'preview').enabled).toBe(false)
    expect(telemetrySettingsOf({ productionEnabled: false, previewEnabled: true, samplePercent: 25 }, 'production').enabled).toBe(false)
    expect(telemetrySettingsOf({ previewEnabled: true, samplePercent: 25 }, 'preview')).toEqual({ enabled: true, sampleRate: 0.25 })
    expect(telemetriaServer()).toMatchObject({ id: 'telemetria', tester: testTelemetria })
  })
})

describe('Prometheus', () => {
  const production = { project: 'opex', environment: 'production' } as const

  it('lê alvos, indicador e operações com consultas fixas', async () => {
    const queries: string[] = []
    const times: (string | null)[] = []
    routes['/api/v1/targets'] = () => ({ status: 'success', data: { activeTargets: [
      { labels: { project: 'opex', environment: 'production', instance: 'opex:9464' }, health: 'up', lastScrape: '2026-12-23T10:00:00.123456789Z' },
      { labels: { project: 'fomia', instance: 'fomia:9464' }, health: 'down', lastScrape: '0001-01-01T00:00:00Z' },
      { labels: { job: 'prometheus' }, health: 'up' },
    ] } })
    routes['/api/v1/query'] = (url) => {
      const query = url.searchParams.get('query')!
      queries.push(query)
      times.push(url.searchParams.get('time'))
      return { status: 'success', data: { resultType: 'vector', result: query.startsWith('max') ? [{ metric: {}, value: [1, '0'] }] : [{ metric: { operation: 'tasks.list.read', outcome: 'ok' }, value: [1, '12.4'] }] } }
    }
    const reader = prometheusReader('http://prometheus:9090/')
    expect(await reader.targets()).toEqual([
      { project: 'opex', environment: 'production', instance: 'opex:9464', up: true, lastScrapeAt: '2026-12-23T10:00:00.123Z' },
      { project: 'fomia', environment: null, instance: 'fomia:9464', up: false, lastScrapeAt: null },
    ])
    expect(await reader.collectionEnabled(production)).toBe(false)
    expect(await reader.operations(production, { startAt: 0, endAt: 86_400_000 })).toEqual([{ operation: 'tasks.list.read', outcome: 'ok', count: 12.4 }])
    expect(queries[1]).toBe('sum by (operation, outcome) (increase(app_operation_duration_seconds_count{project="opex",environment="production"}[86400s]))')
    expect(times).toEqual([null, '86400'])
    routes['/api/v1/query'] = (url) => {
      queries.push(url.searchParams.get('query')!)
      const row = (age: string, value: string) => ({ metric: { operation: 'tasks.list.open', outcome: 'ok', release_age: age }, value: [1, value] })
      return { status: 'success', data: { resultType: 'vector', result: [row('1', '3'), row('other', '2')] } }
    }
    expect(await reader.operationsByReleaseAge(production, { startAt: 0, endAt: 60_000 })).toEqual([
      { operation: 'tasks.list.open', outcome: 'ok', count: 3, age: 1 },
      { operation: 'tasks.list.open', outcome: 'ok', count: 2, age: null },
    ])
    expect(queries.at(-1)).toBe('sum by (operation, outcome, release_age) (increase(app_operation_release_total{project="opex",environment="production"}[60s]))')
    await expect(reader.operations({ ...production, project: 'opex"} or up{' }, { startAt: 0, endAt: 1 })).rejects.toMatchObject({ kind: 'unconfigured' })
    await expect(reader.collectionEnabled({ ...production, environment: 'x"} or up{' as 'production' })).rejects.toMatchObject({ kind: 'unconfigured' })
  })

  it('dois alvos do mesmo projeto: cada ambiente tem os próprios números e interruptor', async () => {
    const series = [
      { environment: 'production', enabled: '0', count: '3' },
      { environment: 'preview', enabled: '1', count: '40' },
    ]
    // Aplica os filtros de label da consulta, como o Prometheus.
    routes['/api/v1/query'] = (url) => {
      const query = url.searchParams.get('query')!
      const environment = /environment="(\w+)"/.exec(query)?.[1]
      const found = series.filter((item) => !environment || item.environment === environment)
      const value = (key: 'enabled' | 'count') => found.map((item) => Number(item[key]))
      const total = query.startsWith('max') ? Math.max(...value('enabled')) : value('count').reduce((sum, item) => sum + item, 0)
      return { status: 'success', data: { resultType: 'vector', result: [{ metric: { operation: 'tasks.list.read', outcome: 'ok' }, value: [1, String(total)] }] } }
    }
    const reader = prometheusReader('http://prometheus:9090')
    const range = { startAt: 0, endAt: 3_600_000 }
    expect(await reader.collectionEnabled(production)).toBe(false)
    expect(await reader.operations(production, range)).toEqual([expect.objectContaining({ count: 3 })])
    expect(await reader.collectionEnabled({ ...production, environment: 'preview' })).toBe(true)
    expect(await reader.operations({ ...production, environment: 'preview' }, range)).toEqual([expect.objectContaining({ count: 40 })])
  })

  it('família declarada por janelas: consulta fixa, janelas com amostra e nomes validados', async () => {
    const seen: URL[] = []
    routes['/api/v1/query_range'] = (url) => {
      seen.push(url)
      return { status: 'success', data: { resultType: 'matrix', result: [{ metric: { operation: 'save' }, values: [[3600, '4'], [7200, 'NaN'], [10800, '6.5']] }] } }
    }
    routes['/api/v1/query'] = (url) => {
      seen.push(url)
      return { status: 'success', data: { resultType: 'vector', result: [{ metric: { operation: 'save' }, value: [600, '2'] }] } }
    }
    const reader = prometheusReader('http://p')
    const family = { metric: 'fomia_operations_total', by: ['operation'], match: { result: 'error' } }
    expect(await reader.increase(production, family, { startAt: 0, endAt: 10_800_000, stepMs: 3_600_000 })).toEqual([
      { labels: { operation: 'save' }, endAt: 3_600_000, value: 4 },
      { labels: { operation: 'save' }, endAt: 10_800_000, value: 6.5 },
    ])
    expect(Object.fromEntries(seen[0].searchParams)).toEqual({ query: 'sum by (operation) (increase(fomia_operations_total{project="opex",environment="production",result="error"}[3600s]))', start: '3600', end: '10800', step: '3600' })
    expect(await reader.increase(production, family, { startAt: 0, endAt: 600_000 })).toEqual([{ labels: { operation: 'save' }, endAt: 600_000, value: 2 }])
    const hour = { startAt: 0, endAt: 3_600_000 }
    for (const bad of [{ metric: 'a} or up{' }, { metric: 'a', by: ['x) or (y'] }, { metric: 'a', match: { b: '"} or up{a="' } }]) await expect(reader.increase(production, bad, hour)).rejects.toMatchObject({ kind: 'unconfigured' })
    for (const windows of [{ startAt: 0, endAt: 0 }, { ...hour, stepMs: 1_000 }, { ...hour, stepMs: 7_000_000 }]) await expect(reader.increase(production, family, windows)).rejects.toMatchObject({ kind: 'unconfigured' })
  })

  it('cobertura vira fração da janela, e a retenção vem do próprio Prometheus', async () => {
    let query = ''
    routes['/api/v1/query'] = (url) => {
      query = url.searchParams.get('query')!
      return { status: 'success', data: { resultType: 'vector', result: [{ metric: {}, value: [3600, query.startsWith('min') ? '1798059247' : '45'] }] } }
    }
    const reader = prometheusReader('http://p')
    expect(await reader.coverage(production, { startAt: 0, endAt: 3_600_000 })).toEqual([{ endAt: 3_600_000, ratio: 0.75 }])
    expect(query).toBe('count_over_time((max(up{project="opex",environment="production"}) == 1)[3600s:60s])')
    expect(await reader.oldestSampleAt()).toBe(1_798_059_247_000)
    routes['/api/v1/query'] = () => ({ status: 'success', data: { resultType: 'vector', result: [] } })
    expect(await reader.oldestSampleAt()).toBeNull()
  })

  it('métricas do projeto: tipo, labels e faixas, sem os rótulos do alvo nem os medidores', async () => {
    const seen: URL[] = []
    const own = { project: 'opex', environment: 'production', job: 'applications', instance: 'opex:9464' }
    routes['/api/v1/series'] = (url) => {
      seen.push(url)
      return { status: 'success', data: [
        { ...own, __name__: 'shop_requests_total', route: 'home', result: 'ok' },
        { ...own, __name__: 'shop_requests_total', route: 'cart', result: 'error' },
        ...['+Inf', '1.0', '0.5', '10.0'].map((le) => ({ ...own, __name__: 'shop_duration_seconds_bucket', route: 'home', le })),
        { ...own, __name__: 'shop_duration_seconds_sum', route: 'home' },
        { ...own, __name__: 'shop_duration_seconds_count', route: 'home' },
        { ...own, __name__: 'shop_items_count' },
        ...Array.from({ length: 201 }, (_, index) => ({ ...own, __name__: 'shop_users_total', user: `u${index}` })),
      ] }
    }
    routes['/api/v1/targets/metadata'] = (url) => {
      seen.push(url)
      return { status: 'success', data: [{ target: own, metric: 'shop_requests', type: 'counter', help: ' Pedidos ' }, { target: own, metric: 'shop_items_count', type: 'gauge', help: '' }] }
    }
    const { metrics, truncated } = await prometheusReader('http://p').metrics(production)
    expect(truncated).toBe(false)
    expect(metrics.map(({ name, type }) => [name, type])).toEqual([['shop_duration_seconds', 'histogram'], ['shop_duration_seconds_count', 'counter'], ['shop_duration_seconds_sum', 'sum'], ['shop_requests_total', 'counter'], ['shop_users_total', 'counter']])
    expect(metrics[0]).toMatchObject({ limits: [0.5, 1, 10], labels: [{ name: 'route', values: ['home'], truncated: false }] })
    expect(metrics[3]).toEqual({ name: 'shop_requests_total', type: 'counter', help: 'Pedidos', limits: null, labels: [{ name: 'result', values: ['error', 'ok'], truncated: false }, { name: 'route', values: ['cart', 'home'], truncated: false }] })
    expect(metrics[4].labels[0]).toMatchObject({ truncated: true, values: { length: 200 } })
    expect(seen[0].searchParams.get('match[]')).toBe('{project="opex",environment="production",__name__=~".+_(total|bucket|sum|count)"}')
    expect(seen[1].searchParams.get('match_target')).toBe('{project="opex",environment="production"}')
    await expect(prometheusReader('http://p').metrics({ ...production, project: '"} or up{' })).rejects.toMatchObject({ kind: 'unconfigured' })
    routes['/api/v1/series'] = () => ({ status: 'success', data: Array.from({ length: 10_001 }, () => ({ ...own, __name__: 'shop_requests_total' })) })
    expect((await prometheusReader('http://p').metrics(production)).truncated).toBe(true)
  })

  it('amostragem do SDK por janela, limitada a 100%', async () => {
    let query = ''
    routes['/api/v1/query_range'] = (url) => {
      query = url.searchParams.get('query')!
      return { status: 'success', data: { resultType: 'matrix', result: [{ metric: {}, values: [[3600, '0.25'], [7200, '1.2']] }] } }
    }
    expect(await prometheusReader('http://p').sampleRatio(production, { startAt: 0, endAt: 7_200_000, stepMs: 3_600_000 })).toEqual([{ endAt: 3_600_000, ratio: 0.25 }, { endAt: 7_200_000, ratio: 1 }])
    expect(query).toBe('avg(avg_over_time(telemetry_sample_ratio{project="opex",environment="production"}[3600s]))')
  })

  it('separa falta de endereço, recusa e falha de transporte', async () => {
    await expect(prometheusReader('').targets()).rejects.toMatchObject({ kind: 'unconfigured' })
    routes['/api/v1/targets'] = () => json({}, 403)
    await expect(prometheusReader('http://p').targets()).rejects.toMatchObject({ kind: 'denied' })
    routes['/api/v1/targets'] = () => new Response('<html>', { status: 200 })
    await expect(prometheusReader('http://p').targets()).rejects.toMatchObject({ kind: 'transport' })
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('getaddrinfo ENOTFOUND interno')))
    await expect(prometheusReader('http://p').targets()).rejects.toMatchObject({ kind: 'transport', message: expect.not.stringContaining('interno') })
  })
})

describe('Umami', () => {
  it('a chave de API vale no lugar da senha e não abre sessão', async () => {
    sitesRoutes()
    await umamiReader({ url: 'https://u', apiKey: 'umami_x', username: 'a', password: 'b' }).websites()
    expect(calls.every((call) => call.auth === 'Bearer umami_x')).toBe(true)
    expect(calls.map((call) => call.path)).not.toContain('/api/auth/login')
  })

  it('chave recusada cita a versão mínima e não cai para a senha', async () => {
    routes['/api/me/websites'] = () => json({}, 401)
    await expect(umamiReader({ url: 'https://u', apiKey: 'umami_x', username: 'a', password: 'b' }).websites()).rejects.toMatchObject({ kind: 'denied', message: expect.stringContaining('3.4.0') })
    expect(calls).toHaveLength(1)
  })

  it('com senha, entra uma vez, reaproveita a sessão e entra de novo quando ela expira', async () => {
    sitesRoutes()
    let logins = 0
    routes['/api/auth/login'] = () => ({ token: `t${++logins}` })
    const access = { url: 'https://sessao', username: 'leitor', password: 'segredo' }
    await umamiReader(access).websites()
    expect(logins).toBe(1)
    routes['/api/me/websites'] = (_url, init) => (new Headers(init.headers).get('authorization') === 'Bearer t2' ? { data: [site] } : json({}, 401))
    expect(await umamiReader(access).websites()).toEqual([site])
    expect(logins).toBe(2)
  })

  it('senha errada e verificação em duas etapas são acesso negado com orientação', async () => {
    routes['/api/auth/login'] = () => json({}, 401)
    const access = { url: 'https://duas-etapas', username: 'a', password: 'b' }
    await expect(umamiReader(access).websites()).rejects.toMatchObject({ kind: 'denied', message: 'O Umami recusou o usuário ou a senha' })
    routes['/api/auth/login'] = () => ({ requiresTwoFactor: true, partialToken: 'x' })
    await expect(umamiReader(access).websites()).rejects.toMatchObject({ kind: 'denied', message: expect.stringContaining('chave de API') })
    await expect(umamiReader({ url: 'https://u' }).websites()).rejects.toMatchObject({ kind: 'unconfigured' })
  })

  it('junta os sites das equipes e lê páginas e eventos nas duas formas de resposta', async () => {
    routes['/api/me/websites'] = () => ({ data: [] })
    routes['/api/me/teams'] = () => ({ data: [{ id: 'e1' }] })
    routes['/api/teams/e1/websites'] = () => ({ data: [site] })
    routes['/api/websites/s1/stats'] = () => ({ pageviews: 7 })
    routes['/api/websites/s1/metrics'] = (url) => (url.searchParams.get('type') === 'event' ? [{ x: 'task_filter_apply', y: 3 }, { x: null, y: 1 }] : [])
    const reader = umamiReader({ url: 'https://u', apiKey: 'umami_x' })
    expect(await reader.websites()).toEqual([site])
    expect(await reader.pageviews('s1', 1, 2)).toBe(7)
    routes['/api/websites/s1/stats'] = () => ({ pageviews: { value: 9 } })
    expect(await reader.pageviews('s1', 1, 2)).toBe(9)
    expect(await reader.events('s1', 1, 2)).toEqual([{ name: 'task_filter_apply', count: 3 }])
    routes['/api/websites/s1/metrics'] = (url) => (url.searchParams.get('tag') === 'eq.1.2.3-abc' ? [{ x: 'task_filter_apply', y: 2 }] : [])
    expect(await reader.eventsByTag('s1', '1.2.3-abc', 1, 2)).toEqual([{ name: 'task_filter_apply', count: 2 }])
    await expect(reader.eventsByTag('s1', 'a,b', 1, 2)).rejects.toMatchObject({ kind: 'unconfigured' })
  })

  it('séries de páginas e eventos normalizam os grupos e recusam a hora acima de 48 h', async () => {
    let params: Record<string, string> = {}
    routes['/api/websites/s1/pageviews'] = (url) => {
      params = Object.fromEntries(url.searchParams)
      return { pageviews: [{ x: '2026-12-24T00:00:00Z', y: '5' }], sessions: [] }
    }
    routes['/api/websites/s1/events/series'] = () => [{ x: 'task_filter_apply', t: '2026-12-24 10:00:00', y: 2 }]
    const reader = umamiReader({ url: 'https://u', apiKey: 'umami_x' })
    const day = 86_400_000
    expect(await reader.pageviewSeries('s1', { startAt: 0, endAt: 7 * day, unit: 'day', timezone: 'America/Sao_Paulo' })).toEqual([{ bucket: '2026-12-24', count: 5 }])
    expect(params).toEqual({ startAt: '0', endAt: String(7 * day), unit: 'day', timezone: 'America/Sao_Paulo' })
    expect(await reader.eventSeries('s1', { startAt: 0, endAt: day, unit: 'hour', timezone: 'UTC' })).toEqual([{ bucket: '2026-12-24T10:00', name: 'task_filter_apply', count: 2 }])
    await expect(reader.eventSeries('s1', { startAt: 0, endAt: 3 * day, unit: 'hour', timezone: 'UTC' })).rejects.toMatchObject({ kind: 'unconfigured' })
  })
})

describe('teste de conexão', () => {
  const context = () => ({ id: 'telemetria', emit: vi.fn(), signal: new AbortController().signal })

  it('passa com as duas fontes, avisa sem credencial do Umami e falha com recusa, sem expor segredo', async () => {
    sitesRoutes()
    routes['/api/v1/targets'] = () => ({ status: 'success', data: { activeTargets: [] } })
    mocks.values = { prometheusUrl: 'http://p', umamiUrl: 'https://u', umamiApiKey: 'umami_segredo' }
    await expect(testTelemetria(context())).resolves.toBe('Prometheus e Umami acessíveis')
    mocks.values = { prometheusUrl: 'http://p', umamiUrl: 'https://u' }
    await expect(testTelemetria(context())).resolves.toMatchObject({ status: 'warn' })
    routes['/api/me/websites'] = () => json({}, 401)
    mocks.values = { prometheusUrl: 'http://p', umamiUrl: 'https://u', umamiApiKey: 'umami_segredo' }
    const ctx = context()
    await expect(testTelemetria(ctx)).rejects.toThrow('recusou a chave')
    expect(JSON.stringify(ctx.emit.mock.calls)).not.toContain('umami_segredo')
  })
})
