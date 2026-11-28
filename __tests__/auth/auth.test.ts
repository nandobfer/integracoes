import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Autenticação (`/auth`): definição, métodos efetivos e teste das credenciais do Google. */

const mocks = vi.hoisted(() => ({ values: {} as Record<string, unknown>, fetch: vi.fn() }))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegrationConfig: vi.fn(async () => mocks.values) }))

import { authIntegration, effectiveSignInMethods } from '@nandobfer/integracoes/modules/integrations/auth'
import { testAuth } from '@nandobfer/integracoes/modules/integrations/auth/server'

const context = () => ({ id: 'auth', emit: vi.fn(), signal: new AbortController().signal })
const base = { emailPasswordEnabled: true, googleEnabled: true, clientId: '1.apps.googleusercontent.com', clientSecret: 's', sessionMaxAgeDays: 7300, sessionUpdateAgeDays: 30 }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.values = { ...base }
  vi.stubGlobal('fetch', mocks.fetch)
})

describe('definição', () => {
  it('mantém o id, os campos e o segredo de sempre', () => {
    const def = authIntegration()
    expect(def.id).toBe('auth')
    expect(def.source).toBe('library')
    expect(def.publicFields.map((field) => field.key)).toEqual(['emailPasswordEnabled', 'googleEnabled', 'clientId', 'sessionMaxAgeDays', 'sessionUpdateAgeDays'])
    expect(def.secretFields.map((field) => field.key)).toEqual(['clientSecret'])
  })

  it('ao menos um método fica ligado: sem o Google utilizável, e-mail e senha não desligam', () => {
    expect(effectiveSignInMethods({ emailPasswordEnabled: false, googleEnabled: true, googleConfigured: true })).toEqual({ emailPassword: false, google: true })
    expect(effectiveSignInMethods({ emailPasswordEnabled: false, googleEnabled: true, googleConfigured: false })).toEqual({ emailPassword: true, google: false })
    expect(effectiveSignInMethods({ emailPasswordEnabled: false, googleEnabled: false, googleConfigured: true })).toEqual({ emailPassword: true, google: false })
  })
})

describe('teste de conexão', () => {
  it('credenciais válidas: o Google recusa só o código de teste', async () => {
    mocks.fetch.mockResolvedValueOnce(new Response('{}', { status: 200 })).mockResolvedValueOnce(new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 }))
    await expect(testAuth(context())).resolves.toBe('Métodos de entrada e credenciais OAuth do Google válidos')
  })

  it('credenciais recusadas: falha com o motivo do Google', async () => {
    mocks.fetch.mockResolvedValueOnce(new Response('{}', { status: 200 })).mockResolvedValueOnce(new Response(JSON.stringify({ error: 'invalid_client', error_description: 'The OAuth client was not found.' }), { status: 401 }))
    await expect(testAuth(context())).rejects.toThrow('O Google recusou as credenciais: The OAuth client was not found.')
  })

  it('Google desligado ou sem credenciais: aviso (amarelo), sem chamar o Google', async () => {
    mocks.values = { ...base, googleEnabled: false }
    await expect(testAuth(context())).resolves.toEqual({ status: 'warn', message: 'Entrar com Google desligado: só e-mail e senha' })
    mocks.values = { ...base, clientSecret: '' }
    await expect(testAuth(context())).resolves.toEqual({ status: 'warn', message: 'Client ID ou Client secret não configurados: o login com Google fica oculto' })
    expect(mocks.fetch).not.toHaveBeenCalled()
  })

  it('renovação maior que a duração da sessão reprova', async () => {
    mocks.values = { ...base, sessionMaxAgeDays: 10, sessionUpdateAgeDays: 30 }
    await expect(testAuth(context())).rejects.toThrow('A renovação da sessão não pode ser maior que a duração da sessão')
  })
})
