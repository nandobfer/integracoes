import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Cliente do Gotenberg: rotas, multipart, tempo limite e erros em pt-BR sem o HTML. */

const mocks = vi.hoisted(() => ({ values: {} as Record<string, unknown> }))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegration: vi.fn(async () => ({ values: mocks.values })) }))
vi.mock('@nandobfer/integracoes/modules/server/debug', () => ({
  integrationDebug: () => ({ info: vi.fn(), step: vi.fn(), request: vi.fn(), response: vi.fn(), success: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}))

import { convertHtml, gotenbergHealth, screenshotHtml } from '@nandobfer/integracoes/modules/integrations/gotenberg/server'

const fetchMock = vi.fn()

beforeEach(() => {
  mocks.values = { url: 'http://gotenberg:3000/', timeoutSeconds: 30 }
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('cliente do Gotenberg', () => {
  it('envia o HTML como index.html e os campos na rota de conversão', async () => {
    fetchMock.mockResolvedValue(new Response(Buffer.from('%PDF'), { status: 200 }))
    const pdf = await convertHtml('<p>oi</p>', { scale: '0.97', paperWidth: '8.27' })
    expect(pdf.toString()).toBe('%PDF')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('http://gotenberg:3000/forms/chromium/convert/html')
    const form = init.body as FormData
    expect((form.get('files') as File).name).toBe('index.html')
    expect(form.get('scale')).toBe('0.97')
    expect(form.get('paperWidth')).toBe('8.27')
  })

  it('screenshot pela rota própria', async () => {
    fetchMock.mockResolvedValue(new Response(Buffer.from('PNG'), { status: 200 }))
    await screenshotHtml('<p>x</p>', { format: 'png', width: '794' })
    expect(fetchMock.mock.calls[0]![0]).toBe('http://gotenberg:3000/forms/chromium/screenshot/html')
  })

  it('HTTP de erro vira GOTENBERG_FAILED com o detalhe, sem o HTML', async () => {
    fetchMock.mockResolvedValue(new Response('Chromium   falhou\n', { status: 500 }))
    const error = await convertHtml('<p>segredo</p>').catch((err: unknown) => err)
    expect(error).toMatchObject({ status: 502, code: 'GOTENBERG_FAILED', message: 'O Gotenberg recusou a conversão (HTTP 500): Chromium falhou.' })
    expect((error as Error).message).not.toContain('segredo')
  })

  it('rede inalcançável vira GOTENBERG_UNREACHABLE', async () => {
    fetchMock.mockRejectedValue(Object.assign(new Error('fetch failed'), { cause: { code: 'ECONNREFUSED' } }))
    await expect(convertHtml('<p/>')).rejects.toMatchObject({ status: 502, code: 'GOTENBERG_UNREACHABLE' })
  })

  it('tempo esgotado vira GOTENBERG_TIMEOUT com os segundos configurados', async () => {
    mocks.values = { url: 'http://gotenberg:3000', timeoutSeconds: 0.01 }
    fetchMock.mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(init.signal!.reason))))
    await expect(convertHtml('<p/>')).rejects.toMatchObject({ status: 504, code: 'GOTENBERG_TIMEOUT' })
  })

  it('sem URL: 503 GOTENBERG_NOT_CONFIGURED sem chamar o serviço', async () => {
    mocks.values = { timeoutSeconds: 30 }
    await expect(convertHtml('<p/>')).rejects.toMatchObject({ status: 503, code: 'GOTENBERG_NOT_CONFIGURED' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('health lê o status do Gotenberg e do Chromium, inclusive no 503', async () => {
    fetchMock.mockResolvedValue(Response.json({ status: 'down', details: { chromium: { status: 'down' } } }, { status: 503 }))
    await expect(gotenbergHealth()).resolves.toEqual({ status: 'down', chromium: 'down' })
    expect(fetchMock.mock.calls[0]![0]).toBe('http://gotenberg:3000/health')
  })
})
