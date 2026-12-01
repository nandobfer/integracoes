import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Integração Autenticação (`/auth`): definição, métodos efetivos e teste das credenciais do Google. */

const mocks = vi.hoisted(() => ({ values: {} as Record<string, unknown>, fetch: vi.fn(), smtpMock: false }))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegrationConfig: vi.fn(async () => mocks.values) }))
vi.mock('@nandobfer/integracoes/modules/integrations/smtp/mailer', () => ({ getSmtpConfig: vi.fn(async () => ({ mock: mocks.smtpMock })), sendEmail: vi.fn() }))

import {
  AUTH_TAB_FIELDS,
  AUTH_TABS,
  authIntegration,
  describeValidity,
  effectiveSignInMethods,
  passwordResetAvailability,
  passwordResetConfirmSchema,
  renderPasswordResetEmail,
  resolvePasswordResetValues,
} from '@nandobfer/integracoes/modules/integrations/auth'
import { testAuth } from '@nandobfer/integracoes/modules/integrations/auth/server'

const context = () => ({ id: 'auth', emit: vi.fn(), signal: new AbortController().signal })
const base = { emailPasswordEnabled: true, googleEnabled: true, clientId: '1.apps.googleusercontent.com', clientSecret: 's', sessionMaxAgeDays: 7300, sessionUpdateAgeDays: 30 }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.values = { ...base }
  mocks.smtpMock = false
  vi.stubGlobal('fetch', mocks.fetch)
})

describe('definição', () => {
  it('mantém o id, os campos e o segredo de sempre (o que já está salvo continua valendo)', () => {
    const def = authIntegration()
    expect(def.id).toBe('auth')
    expect(def.source).toBe('library')
    expect(def.publicFields.map((field) => field.key).slice(0, 5)).toEqual(['emailPasswordEnabled', 'googleEnabled', 'clientId', 'sessionMaxAgeDays', 'sessionUpdateAgeDays'])
    expect(def.secretFields.map((field) => field.key)).toEqual(['clientSecret'])
  })

  it('cinco abas, e cada campo da definição fica em exatamente uma', () => {
    expect(AUTH_TABS.map((tab) => tab.label)).toEqual(['Geral', 'Google', 'Esqueci minha senha', 'Convite por e-mail', 'Confirmação de cadastro'])
    const def = authIntegration()
    const keys = [...def.publicFields, ...def.secretFields].map((field) => field.key).sort()
    const placed = Object.values(AUTH_TAB_FIELDS).flat()
    expect([...placed].sort()).toEqual(keys)
    expect(new Set(placed).size).toBe(placed.length)
    expect(AUTH_TAB_FIELDS.google).toEqual(['clientId', 'clientSecret'])
  })

  it('padrões de fábrica do "Esqueci minha senha" e limites dos números', () => {
    const fields = new Map(authIntegration().publicFields.map((field) => [field.key, field]))
    expect(fields.get('passwordResetEnabled')?.defaultValue).toBe(true)
    expect(fields.get('passwordResetTtlMinutes')).toMatchObject({ defaultValue: 60, min: 5, max: 1440 })
    expect(fields.get('passwordResetMaxPerEmailHour')).toMatchObject({ defaultValue: 3, min: 1, max: 20 })
    expect(fields.get('passwordResetMaxPerIpHour')).toMatchObject({ defaultValue: 20, min: 1, max: 500 })
    expect(fields.get('passwordResetEndSessions')?.defaultValue).toBe(true)
    expect(resolvePasswordResetValues({ passwordResetEmailSubject: '  ', passwordResetTtlMinutes: 0 })).toMatchObject({ passwordResetEmailSubject: 'Redefina sua senha', passwordResetTtlMinutes: 60, passwordResetEnabled: true })
  })

  it('ao menos um método fica ligado: sem o Google utilizável, e-mail e senha não desligam', () => {
    expect(effectiveSignInMethods({ emailPasswordEnabled: false, googleEnabled: true, googleConfigured: true })).toEqual({ emailPassword: false, google: true })
    expect(effectiveSignInMethods({ emailPasswordEnabled: false, googleEnabled: true, googleConfigured: false })).toEqual({ emailPassword: true, google: false })
    expect(effectiveSignInMethods({ emailPasswordEnabled: false, googleEnabled: false, googleConfigured: true })).toEqual({ emailPassword: true, google: false })
  })
})

describe('Esqueci minha senha (puro)', () => {
  it('disponível só ligado, com e-mail e senha ligado e SMTP com host', () => {
    expect(passwordResetAvailability({ enabled: true, emailPasswordEnabled: true, smtpConfigured: true })).toEqual({ available: true, reason: null })
    expect(passwordResetAvailability({ enabled: false, emailPasswordEnabled: true, smtpConfigured: true }).reason).toBe('disabled')
    expect(passwordResetAvailability({ enabled: true, emailPasswordEnabled: false, smtpConfigured: true }).reason).toBe('email-password-off')
    expect(passwordResetAvailability({ enabled: true, emailPasswordEnabled: true, smtpConfigured: false }).reason).toBe('smtp-missing')
  })

  it('e-mail troca as variáveis, escapa o HTML e o link vira clicável', () => {
    const { subject, html } = renderPasswordResetEmail(
      { passwordResetEmailSubject: 'Senha do {{app}}', passwordResetEmailBody: 'Oi, {{nome}}.\n\nAbra: {{link}}\nVale {{validade}}.' },
      { nome: '<b>Ana</b>', link: 'https://app.exemplo.com/reset-password?token=abc&x=1', validade: describeValidity(60), app: 'Acme' },
    )
    expect(subject).toBe('Senha do Acme')
    expect(html).toContain('Oi, &lt;b&gt;Ana&lt;/b&gt;.')
    expect(html).not.toContain('<b>Ana</b>')
    expect(html).toContain('<a href="https://app.exemplo.com/reset-password?token=abc&amp;x=1"')
    expect(html).toContain('Vale 1 hora.')
    expect(html.match(/<p /g)).toHaveLength(2)
  })

  it('validade por extenso', () => {
    expect(describeValidity(30)).toBe('30 minutos')
    expect(describeValidity(120)).toBe('2 horas')
    expect(describeValidity(1440)).toBe('1 dia')
  })

  it('nova senha: mínimo configurável e confirmação igual (erro no campo de confirmação)', () => {
    const schema = passwordResetConfirmSchema(10)
    const token = 'x'.repeat(43)
    expect(schema.safeParse({ token, senha: '123456789', confirmarSenha: '123456789' }).success).toBe(false)
    const mismatch = schema.safeParse({ token, senha: '1234567890', confirmarSenha: '1234567891' })
    expect(mismatch.success).toBe(false)
    expect(mismatch.error?.issues[0]).toMatchObject({ path: ['confirmarSenha'], message: 'As senhas não conferem.' })
    expect(schema.safeParse({ token, senha: '1234567890', confirmarSenha: '1234567890' }).success).toBe(true)
  })
})

describe('teste de conexão', () => {
  it('recuperação ligada sem SMTP: avisa que ficou indisponível', async () => {
    mocks.smtpMock = true
    mocks.values = { ...base, googleEnabled: false }
    const ctx = context()
    await testAuth(ctx)
    expect(ctx.emit).toHaveBeenCalledWith('warn', expect.stringContaining('Esqueci minha senha indisponível: A integração SMTP não tem host configurado'))
    mocks.smtpMock = false
    const ok = context()
    await testAuth(ok)
    expect(ok.emit).toHaveBeenCalledWith('success', 'Esqueci minha senha: link válido por 1 hora, enviado pelo SMTP')
  })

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
