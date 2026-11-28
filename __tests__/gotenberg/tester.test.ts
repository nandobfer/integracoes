import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Teste de conexão do Gotenberg: /health (Gotenberg e Chromium) e conversão de fumaça; falhas legíveis. */

const mocks = vi.hoisted(() => ({
  values: {} as Record<string, unknown>,
  health: vi.fn(),
  convert: vi.fn(),
  healthError: null as Error | null,
  convertError: null as Error | null,
}))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegration: vi.fn(async () => ({ values: mocks.values })) }))
// Falhas por lançamento comum: o Vitest 5 registra o erro lançado por um `vi.fn` como falha do teste.
vi.mock('@nandobfer/integracoes/modules/integrations/gotenberg/client', () => ({
  GOTENBERG_HEALTH_TIMEOUT_MS: 10_000,
  gotenbergHealth: async () => {
    if (mocks.healthError) throw mocks.healthError
    return mocks.health()
  },
  convertHtml: async (...args: unknown[]) => {
    if (mocks.convertError) throw mocks.convertError
    return mocks.convert(...args)
  },
}))

import { DomainError } from '@nandobfer/integracoes'
import { gotenbergServer, testGotenberg } from '@nandobfer/integracoes/modules/integrations/gotenberg/server'

const context = () => ({ id: 'gotenberg', emit: vi.fn(), signal: new AbortController().signal })

beforeEach(() => {
  vi.clearAllMocks()
  mocks.values = { url: 'http://gotenberg:3000', timeoutSeconds: 30 }
  mocks.health.mockResolvedValue({ status: 'up', chromium: 'up' })
  mocks.convert.mockResolvedValue(Buffer.from('%PDF-1.7 ...'))
  mocks.healthError = null
  mocks.convertError = null
})

describe('testGotenberg', () => {
  it('passa com o Gotenberg e o Chromium no ar e a conversão de teste gerando um PDF', async () => {
    const ctx = context()
    await expect(testGotenberg(ctx)).resolves.toBe('Gotenberg no ar (Chromium disponível)')
    expect(mocks.convert).toHaveBeenCalledTimes(1)
    expect(ctx.emit).toHaveBeenCalledWith('success', expect.stringContaining('PDF de teste gerado'))
  })

  it('o adaptador de servidor usa este teste', () => {
    expect(gotenbergServer()).toMatchObject({ id: 'gotenberg', tester: testGotenberg })
  })

  it('sem URL: falha sem chamar o serviço', async () => {
    mocks.values = {}
    await expect(testGotenberg(context())).rejects.toThrow('Informe a URL interna do Gotenberg')
    expect(mocks.health).not.toHaveBeenCalled()
  })

  it('Chromium fora do ar ou ausente: falha clara e sem conversão', async () => {
    mocks.health.mockResolvedValue({ status: 'down', chromium: 'down' })
    await expect(testGotenberg(context())).rejects.toThrow('O Chromium do Gotenberg está "down": a conversão de HTML não funciona')
    mocks.health.mockResolvedValue({ status: 'up', chromium: null })
    await expect(testGotenberg(context())).rejects.toThrow('O Chromium do Gotenberg está "indisponível"')
    expect(mocks.convert).not.toHaveBeenCalled()
  })

  it('URL inalcançável vira mensagem legível', async () => {
    mocks.healthError = Object.assign(new Error('fetch failed'), { cause: { code: 'ECONNREFUSED' } })
    await expect(testGotenberg(context())).rejects.toThrow('Não foi possível falar com o Gotenberg: ECONNREFUSED')
  })

  it('tempo esgotado no /health vira falha com os segundos', async () => {
    mocks.healthError = Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' })
    await expect(testGotenberg(context())).rejects.toThrow('O Gotenberg não respondeu ao /health em 10 s')
  })

  it('tempo esgotado ou recusa na conversão de teste voltam como falha com a mensagem do cliente', async () => {
    mocks.convertError = new DomainError(504, 'O Gotenberg não respondeu em 30 s: tente de novo ou aumente o tempo limite em Integrações › Gotenberg (PDF).', 'GOTENBERG_TIMEOUT')
    const error = await testGotenberg(context()).catch((err: Error) => err)
    expect((error as Error).name).toBe('IntegrationTestError')
    expect((error as Error).message).toContain('não respondeu em 30 s')
  })

  it('resposta sem PDF na conversão de teste falha', async () => {
    mocks.convert.mockResolvedValue(Buffer.from('<html>'))
    await expect(testGotenberg(context())).rejects.toThrow('sem um PDF')
  })
})
