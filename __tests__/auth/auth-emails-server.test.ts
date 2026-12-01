import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * E-mails da Autenticação (`/auth/server`): convite por e-mail (envio síncrono, rotas públicas de conferência e
 * aceite) e confirmação de cadastro, com o SMTP e a auditoria dublados na fronteira e a persistência em memória.
 */

const mocks = vi.hoisted(() => ({
  values: {} as Record<string, unknown>,
  smtpMock: false,
  send: vi.fn(async (_to: string, _subject: string, _html: string) => undefined),
  audit: vi.fn(async (_entry: Record<string, unknown>) => undefined),
}))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegrationConfig: vi.fn(async () => mocks.values) }))
vi.mock('@nandobfer/integracoes/modules/integrations/smtp/mailer', () => ({ getSmtpConfig: vi.fn(async () => ({ mock: mocks.smtpMock })), sendEmail: mocks.send }))
vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => {
  const log = () => undefined
  return {
    ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
    recordAudit: mocks.audit,
    loggerFor: () => ({ warn: log, info: log, error: log, debug: log }),
  }
})

import {
  buttonTextColor,
  emailLogoUrl,
  inviteAvailability,
  renderBrandedEmail,
  renderInviteEmail,
  resolveEmailBrand,
  resolveInviteValues,
  signupEmailAvailability,
} from '@nandobfer/integracoes/modules/integrations/auth'
import {
  authServer,
  getInviteAvailability,
  sendInvite,
  sendSignupConfirmation,
  testAuth,
  type IAuthInvite,
  type InviteAccount,
  type InviteStore,
} from '@nandobfer/integracoes/modules/integrations/auth/server'

const sha = (value: string) => createHash('sha256').update(value).digest('hex')
const brand = { appName: 'Acme', primaryColor: '#603e4b', logoUrl: 'https://acme.dev/logo.png' }
let clock: Date
let records: IAuthInvite[]
let accounts: Map<string, InviteAccount & { hasPassword: boolean }>
const setPassword = vi.fn(async (id: string, _password: string, _options: { endSessions: boolean }) => {
  const account = accounts.get(id)
  if (!account?.active) return null
  const hadPassword = account.hasPassword
  account.hasPassword = true
  return { hadPassword }
})

const store: InviteStore = {
  insert: async (record) => void records.push({ ...record }),
  invalidatePending: async (accountId, at) => records.filter((r) => r.accountId === accountId && r.usedAt === null).forEach((r) => (r.usedAt = at)),
  invalidate: async (tokenHash, at) => records.filter((r) => r.tokenHash === tokenHash && r.usedAt === null).forEach((r) => (r.usedAt = at)),
  findValid: async (tokenHash, now) => records.find((r) => r.tokenHash === tokenHash && r.usedAt === null && r.expiresAt > now) ?? null,
  consume: async (tokenHash, now) => {
    const found = records.find((r) => r.tokenHash === tokenHash && r.usedAt === null && r.expiresAt > now)
    if (!found) return null
    found.usedAt = now
    return found
  },
}

const adapter = (withEmails = true) =>
  authServer({
    invite: withEmails ? { accounts: { findById: async (id) => accounts.get(id) ?? null, setPassword }, inviteUrl: (token) => `https://app.exemplo.com/convite?token=${token}`, passwordMinLength: 8, store, now: () => clock } : undefined,
    signupEmail: withEmails ? { signInUrl: 'https://app.exemplo.com/sign-in' } : undefined,
    emails: { appName: 'Acme', brand: async () => brand },
  })

const call = async (action: string, body: unknown) => {
  const route = adapter().routes!.find((item) => item.path === `auth/invite/${action}`)!
  const request = new Request(`http://app/api/integrations/auth/invite/${action}`, { method: route.method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const response = await route.handler({ request, params: {}, actor: { id: 'anonymous' } })
  return { status: response.status, body: await response.json() }
}
const lastToken = () => decodeURIComponent(/token=([A-Za-z0-9_-]+)/.exec(mocks.send.mock.calls.at(-1)![2])![1])

beforeEach(() => {
  vi.clearAllMocks()
  mocks.values = { emailPasswordEnabled: true, googleEnabled: true }
  mocks.smtpMock = false
  mocks.send.mockImplementation(async () => undefined)
  clock = new Date('2026-12-01T12:00:00Z')
  records = []
  accounts = new Map([['u1', { id: 'u1', email: 'maria@exemplo.com', name: 'Maria', active: true, hasPassword: false }]])
  adapter()
})

describe('layout com a marca do Tema', () => {
  it('escapa o texto, aplica as variáveis, usa a cor primária, o logo e o botão', () => {
    const { subject, html } = renderBrandedEmail({ brand, subject: 'Oi {{nome}}', body: 'Olá, {{nome}} <b>\n\nAbra: {{link}} {{desconhecida}}', buttonText: 'Entrar em {{app}}', link: 'https://x.dev/a?b=1&c=2', vars: { nome: 'Ana', app: 'Acme' } })
    expect(subject).toBe('Oi Ana')
    expect(html).toContain('Olá, Ana &lt;b&gt;')
    expect(html).toContain('{{desconhecida}}')
    expect(html).toContain('href="https://x.dev/a?b=1&amp;c=2"')
    expect(html).toContain('background:#603e4b')
    expect(html).toContain('Entrar em Acme')
    expect(html).toContain('src="https://acme.dev/logo.png"')
  })

  it('sem logo (ou logo em SVG), o cabeçalho mostra o nome do app; botão vazio some e o link continua no texto', () => {
    expect(emailLogoUrl('https://acme.dev/brand/logo.svg?v=1')).toBeNull()
    expect(emailLogoUrl('/brand/logo.png')).toBeNull()
    const resolved = resolveEmailBrand({ primaryColor: 'nao-e-cor', logoUrl: 'https://acme.dev/logo.svg' }, 'Acme')
    expect(resolved).toEqual({ appName: 'Acme', primaryColor: '#111827', logoUrl: null })
    const { html } = renderBrandedEmail({ brand: resolved, subject: 's', body: 'Sem marcador de link', buttonText: '', link: 'https://x.dev', vars: {} })
    expect(html).not.toContain('<img')
    expect(html).toContain('>Acme</span>')
    expect(html).not.toContain('padding:12px 24px')
  })

  it('texto do botão com contraste: branco no escuro, quase preto no claro', () => {
    expect(buttonTextColor('#603e4b')).toBe('#ffffff')
    expect(buttonTextColor('#f5d90a')).toBe('#111111')
  })

  it('convite: padrões, validade limitada e o botão leva ao link mesmo sem {{link}} no corpo', () => {
    expect(resolveInviteValues({ inviteTtlHours: 0 }).inviteTtlHours).toBe(1)
    expect(resolveInviteValues({ inviteTtlHours: 99999 }).inviteTtlHours).toBe(720)
    const { html } = renderInviteEmail({ inviteEmailBody: 'Olá {{nome}}, de {{convidadoPor}}' }, { nome: 'Maria', email: 'm@x.dev', link: 'https://app/convite?token=abc', validade: '7 dias', app: 'Acme', convidadoPor: 'Ana' }, brand)
    expect(html).toContain('Olá Maria, de Ana')
    expect(html).toContain('href="https://app/convite?token=abc"')
  })

  it('disponibilidade: desligado, sem e-mail e senha, SMTP sem host', () => {
    expect(inviteAvailability({ enabled: false, emailPasswordEnabled: true, smtpConfigured: true }).reason).toBe('disabled')
    expect(inviteAvailability({ enabled: true, emailPasswordEnabled: false, smtpConfigured: true }).reason).toBe('email-password-off')
    expect(inviteAvailability({ enabled: true, emailPasswordEnabled: true, smtpConfigured: false }).reason).toBe('smtp-missing')
    expect(signupEmailAvailability({ enabled: true, smtpConfigured: false }).reason).toBe('smtp-missing')
    expect(signupEmailAvailability({ enabled: true, smtpConfigured: true }).available).toBe(true)
  })
})

describe('convite por e-mail', () => {
  it('envia com a marca, grava só o hash e invalida o convite anterior', async () => {
    expect(await sendInvite({ accountId: 'u1', invitedBy: 'admin', invitedByName: 'Ana' })).toEqual({ sent: true })
    const first = lastToken()
    expect(await sendInvite({ accountId: 'u1', invitedBy: 'admin' })).toEqual({ sent: true })
    const second = lastToken()
    expect(records).toHaveLength(2)
    expect(records[0]!.usedAt).not.toBeNull()
    expect(records.map((r) => r.tokenHash)).toEqual([sha(first), sha(second)])
    expect(JSON.stringify(records)).not.toContain(second)
    expect(records[1]!.expiresAt.getTime() - clock.getTime()).toBe(168 * 3600_000)
    const [to, subject, html] = mocks.send.mock.calls[0]!
    expect(to).toBe('maria@exemplo.com')
    expect(subject).toBe('Você foi convidado para Acme')
    expect(html).toContain('Ana criou uma conta para você')
    expect(html).toContain('background:#603e4b')
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ acao: 'ENVIAR_CONVITE', userId: 'admin', entidadeId: 'u1' }))
    expect(JSON.stringify(mocks.audit.mock.calls)).not.toContain(second)
  })

  it('falha do SMTP: devolve o motivo legível e invalida o link que não saiu', async () => {
    mocks.send.mockRejectedValueOnce(new Error('connect ECONNREFUSED'))
    const result = await sendInvite({ accountId: 'u1', invitedBy: 'admin' })
    expect(result).toEqual({ sent: false, reason: expect.stringContaining('SMTP') })
    expect(records[0]!.usedAt).not.toBeNull()
    expect(mocks.audit).not.toHaveBeenCalled()
  })

  it('indisponível (SMTP sem host ou desligado) não grava nem envia', async () => {
    mocks.smtpMock = true
    expect(await getInviteAvailability()).toEqual({ available: false, reason: 'smtp-missing' })
    expect(await sendInvite({ accountId: 'u1', invitedBy: 'admin' })).toEqual({ sent: false, reason: expect.stringContaining('SMTP não tem host') })
    mocks.smtpMock = false
    mocks.values.inviteEnabled = false
    expect((await sendInvite({ accountId: 'u1', invitedBy: 'admin' })).sent).toBe(false)
    expect(records).toHaveLength(0)
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('aceite: confere, define a senha uma vez só e não leva a senha para a auditoria', async () => {
    await sendInvite({ accountId: 'u1', invitedBy: 'admin' })
    const token = lastToken()
    expect((await call('verify', { token })).body.data).toEqual({ valid: true })
    const accepted = await call('accept', { token, senha: 'senha-forte-1', confirmarSenha: 'senha-forte-1' })
    expect(accepted.status).toBe(200)
    expect(setPassword).toHaveBeenCalledWith('u1', 'senha-forte-1', { endSessions: false })
    expect(mocks.audit).toHaveBeenLastCalledWith(expect.objectContaining({ acao: 'ACEITAR_CONVITE', antes: { senhaDefinida: false }, depois: { senhaDefinida: true } }))
    expect(JSON.stringify(mocks.audit.mock.calls)).not.toContain('senha-forte-1')
    const again = await call('accept', { token, senha: 'senha-forte-2', confirmarSenha: 'senha-forte-2' })
    expect(again.status).toBe(400)
    expect(again.body.code).toBe('INVITE_TOKEN_INVALID')
    expect((await call('verify', { token })).body.data).toEqual({ valid: false })
  })

  it('convite vencido é inválido; senhas diferentes dão 400 sem consumir', async () => {
    await sendInvite({ accountId: 'u1', invitedBy: 'admin' })
    const token = lastToken()
    expect((await call('accept', { token, senha: 'senha-forte-1', confirmarSenha: 'outra-senha-1' })).status).toBe(400)
    expect(records[0]!.usedAt).toBeNull()
    clock = new Date(clock.getTime() + 169 * 3600_000)
    expect((await call('verify', { token })).body.data).toEqual({ valid: false })
    expect((await call('accept', { token, senha: 'senha-forte-1', confirmarSenha: 'senha-forte-1' })).body.code).toBe('INVITE_TOKEN_INVALID')
  })

  it('app sem convite nem confirmação: sem rotas e indisponível', async () => {
    expect(adapter().routes!.some((route) => route.path === 'auth/emails/status')).toBe(true)
    const plain = adapter(false)
    expect(plain.routes).toEqual([])
    expect(await getInviteAvailability()).toEqual({ available: false, reason: 'disabled' })
  })
})

describe('confirmação de cadastro', () => {
  it('envia com o link da entrada e a marca; registra a auditoria', async () => {
    expect(await sendSignupConfirmation({ accountId: 'u1', name: 'Maria', email: 'maria@exemplo.com', actorId: 'admin' })).toEqual({ sent: true })
    const [to, subject, html] = mocks.send.mock.calls[0]!
    expect(to).toBe('maria@exemplo.com')
    expect(subject).toBe('Seu cadastro em Acme está confirmado')
    expect(html).toContain('href="https://app.exemplo.com/sign-in"')
    expect(html).toContain('maria@exemplo.com')
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ acao: 'ENVIAR_CONFIRMACAO_CADASTRO', userId: 'admin', entidadeId: 'u1' }))
  })

  it('desligada, SMTP sem host ou envio que falha devolvem o motivo', async () => {
    mocks.values.signupEmailEnabled = false
    expect(await sendSignupConfirmation({ accountId: 'u1', name: 'M', email: 'm@x.dev' })).toEqual({ sent: false, reason: expect.stringContaining('desligada') })
    mocks.values.signupEmailEnabled = true
    mocks.smtpMock = true
    expect(await sendSignupConfirmation({ accountId: 'u1', name: 'M', email: 'm@x.dev' })).toEqual({ sent: false, reason: expect.stringContaining('SMTP não tem host') })
    mocks.smtpMock = false
    mocks.send.mockRejectedValueOnce(new Error('boom'))
    expect(await sendSignupConfirmation({ accountId: 'u1', name: 'M', email: 'm@x.dev' })).toEqual({ sent: false, reason: expect.stringContaining('SMTP') })
  })
})

describe('teste de conexão', () => {
  it('relata o convite e a confirmação quando o app liga os dois', async () => {
    const emit = vi.fn()
    mocks.values = { emailPasswordEnabled: true, googleEnabled: false, sessionMaxAgeDays: 7300, sessionUpdateAgeDays: 30 }
    await testAuth({ id: 'auth', emit, signal: new AbortController().signal })
    const lines = emit.mock.calls.map((call) => String(call[1]))
    expect(lines).toContain('Convite por e-mail: link válido por 7 dias, enviado pelo SMTP')
    expect(lines).toContain('Confirmação de cadastro: enviada pelo SMTP a cada conta nova')
  })
})
