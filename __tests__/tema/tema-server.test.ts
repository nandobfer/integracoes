import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Tema (`/tema/server`): cor com versão otimista, arquivos de marca, auditoria, aviso e teste. */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async () => undefined) }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))

import { temaIntegration } from '@nandobfer/integracoes/modules/integrations/tema'
import { getThemeSettings, temaServer, testTema, type StoredTheme } from '@nandobfer/integracoes/modules/integrations/tema/server'

let doc: StoredTheme | null
const files = { upload: vi.fn(async () => undefined), remove: vi.fn(async () => undefined), exists: vi.fn(async () => true) }
const onThemeChanged = vi.fn()
const store = {
  read: async () => (doc ? structuredClone(doc) : null),
  writeColor: async (primaria: string | null, expected: number) => {
    if ((doc?.version ?? 0) !== expected) return false
    doc = { primaria, version: expected + 1, assets: doc?.assets ?? {} }
    return true
  },
  writeAsset: async (asset: string, value: StoredTheme['assets'][string]) => {
    doc = { primaria: doc?.primaria ?? null, version: doc?.version ?? 0, assets: { ...doc?.assets, [asset]: value } }
  },
}
const assets = [
  { id: 'logo', label: 'Logo', description: 'Logo claro', fallback: '/brand/logo.webp' },
  { id: 'logoClaro', label: 'Logo para fundo claro', description: 'Opcional', fallback: '/brand/logo-escuro.webp', lightOf: 'logo' },
]
const adapter = () => temaServer({ store, files, assets, assetRoute: (asset, version) => `/publico/${asset}?v=${version}`, auditEntity: 'TemaPlataforma', auditEntityId: 'global', onThemeChanged })
const routeOf = (method: string, path: string) => adapter().routes!.find((item) => item.method === method && item.path === path)!
const call = async (method: string, path: string, params: Record<string, string>, init: RequestInit = {}) => {
  const response = await routeOf(method, path).handler({ request: new Request('http://app/api/integrations/' + path, { method, ...init }), params, actor: { id: 'u1' } })
  return { status: response.status, body: await response.json() }
}
const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })

beforeEach(() => {
  vi.clearAllMocks()
  doc = null
  adapter()
})

describe('definição', () => {
  it('id de sempre, sem campos, como integração da biblioteca', () => {
    expect(temaIntegration({ description: 'Cor e marca' })).toMatchObject({ id: 'tema', source: 'library', description: 'Cor e marca', publicFields: [] })
  })
})

describe('cor primária', () => {
  it('grava, audita com a entidade do app e avisa as telas; versão antiga é 409', async () => {
    expect((await call('PATCH', 'tema/settings', {}, { method: 'PATCH', ...json({ primaria: '#12ab34', version: 0 }) })).body.data).toEqual({ primaria: '#12AB34', version: 1 })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u1', entidade: 'TemaPlataforma', entidadeId: 'global', antes: { primaria: null }, depois: { primaria: '#12AB34' } }))
    expect(onThemeChanged).toHaveBeenCalledWith(1)
    expect(await call('PATCH', 'tema/settings', {}, { method: 'PATCH', ...json({ primaria: '#000000', version: 0 }) })).toMatchObject({ status: 409, body: { code: 'VERSION_CONFLICT' } })
    expect((await call('PATCH', 'tema/settings', {}, { method: 'PATCH', ...json({ primaria: 'azul', version: 1 }) })).status).toBe(400)
  })
})

describe('arquivos de marca', () => {
  it('envia para o storage com o prefixo, troca a URL e o fundo claro sem envio escurece o principal', async () => {
    const form = new FormData()
    form.append('file', new File(['png'], 'logo.png', { type: 'image/png' }))
    const { body } = await call('POST', 'tema/assets/:asset', { asset: 'logo' }, { method: 'POST', body: form })
    expect(files.upload).toHaveBeenCalledWith(expect.stringMatching(/^platform\/brand\/logo-\d+\.png$/), expect.any(Buffer), 'image/png')
    expect(body.data.assets.logo).toMatchObject({ personalizado: true, url: expect.stringMatching(/^\/publico\/logo\?v=/) })
    expect(body.data.assets.logoClaro).toEqual({ url: null, personalizado: false, atualizadoEm: null })
    // Enviar arquivo não mexe na versão da cor.
    expect(body.data.version).toBe(0)
  })

  it('restaurar apaga o arquivo antigo; formato e arquivo desconhecidos são recusados', async () => {
    doc = { primaria: null, version: 0, assets: { logo: { key: 'platform/brand/logo-1.png', contentType: 'image/png', atualizadoEm: new Date() } } }
    expect((await call('DELETE', 'tema/assets/:asset', { asset: 'logo' }, { method: 'DELETE' })).body.data.assets.logo).toEqual({ url: '/brand/logo.webp', personalizado: false, atualizadoEm: null })
    expect(files.remove).toHaveBeenCalledWith('platform/brand/logo-1.png')
    const form = new FormData()
    form.append('file', new File(['gif'], 'x.gif', { type: 'image/gif' }))
    expect(await call('POST', 'tema/assets/:asset', { asset: 'logo' }, { method: 'POST', body: form })).toMatchObject({ status: 400, body: { code: 'INVALID_ASSET' } })
    expect((await call('DELETE', 'tema/assets/:asset', { asset: 'outro' }, { method: 'DELETE' })).status).toBe(404)
  })
})

describe('teste de conexão', () => {
  const context = () => ({ id: 'tema', emit: vi.fn(), signal: new AbortController().signal })

  it('de fábrica: carregado', async () => {
    await expect(testTema(context())).resolves.toBe('Tema da plataforma carregado')
  })

  it('arquivo enviado fora do storage: aviso', async () => {
    doc = { primaria: '#111111', version: 1, assets: { logo: { key: 'k', contentType: 'image/png', atualizadoEm: new Date() } } }
    files.exists.mockResolvedValueOnce(false)
    await expect(testTema(context())).resolves.toMatchObject({ status: 'warn', message: expect.stringContaining('logo') })
    expect((await getThemeSettings()).primaria).toBe('#111111')
  })
})
