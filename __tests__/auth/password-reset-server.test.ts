import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * "Esqueci minha senha" no servidor (`/auth/server`): rotas públicas de pedido, conferência e redefinição, com o
 * SMTP e a auditoria dublados na fronteira e a persistência em memória (a mesma interface do modelo Mongoose).
 */

const mocks = vi.hoisted(() => ({
  values: {} as Record<string, unknown>,
  smtpMock: false,
  send: vi.fn(async (_to: string, _subject: string, _html: string) => undefined),
  audit: vi.fn(async (_entry: Record<string, unknown>) => undefined),
  logs: [] as unknown[],
  tasks: [] as (() => Promise<unknown>)[],
}))

vi.mock('@nandobfer/integracoes/modules/server/config', () => ({ getIntegrationConfig: vi.fn(async () => mocks.values) }))
vi.mock('@nandobfer/integracoes/modules/integrations/smtp/mailer', () => ({ getSmtpConfig: vi.fn(async () => ({ mock: mocks.smtpMock })), sendEmail: mocks.send }))
vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => {
  const log = (obj: unknown, msg?: string) => mocks.logs.push({ obj, msg })
  return {
    ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
    recordAudit: mocks.audit,
    loggerFor: () => ({ warn: log, info: log, error: log, debug: log }),
    runAfterResponse: (_label: string, task: () => Promise<unknown>) => mocks.tasks.push(task),
  }
})

import { authServer, type IAuthPasswordReset, type PasswordResetAccount, type PasswordResetStore } from '@nandobfer/integracoes/modules/integrations/auth/server'

const sha = (value: string) => createHash('sha256').update(value).digest('hex')
let clock: Date
let records: IAuthPasswordReset[]
let accounts: Map<string, PasswordResetAccount & { hasPassword: boolean }>
const setPassword = vi.fn(async (id: string, _password: string, _options: { endSessions: boolean }) => {
  const account = [...accounts.values()].find((item) => item.id === id)
  if (!account?.active) return null
  const hadPassword = account.hasPassword
  account.hasPassword = true
  return { hadPassword }
})

const store: PasswordResetStore = {
  countSince: async (filter, since) => records.filter((r) => ('emailHash' in filter ? r.emailHash === filter.emailHash : r.ipHash === filter.ipHash) && r.createdAt >= since).length,
  insert: async (record) => void records.push({ ...record }),
  invalidatePending: async (accountId, at) => records.filter((r) => r.accountId === accountId && r.usedAt === null && r.tokenHash).forEach((r) => (r.usedAt = at)),
  findValid: async (tokenHash, now) => records.find((r) => r.tokenHash === tokenHash && r.accountId && r.usedAt === null && r.expiresAt > now) ?? null,
  consume: async (tokenHash, now) => {
    const found = records.find((r) => r.tokenHash === tokenHash && r.accountId && r.usedAt === null && r.expiresAt > now)
    if (!found) return null
    found.usedAt = now
    return found
  },
}

const adapter = () =>
  authServer({
    passwordReset: {
      accounts: { findByEmail: async (email) => accounts.get(email) ?? null, setPassword },
      resetUrl: (token) => `https://app.exemplo.com/reset-password?token=${token}`,
      appName: 'Acme',
      passwordMinLength: 8,
      store,
      now: () => clock,
    },
  })

const call = async (action: string, body: unknown, ip = '10.0.0.1') => {
  const route = adapter().routes!.find((item) => item.path === `auth/password-reset/${action}`)!
  const request = new Request(`http://app/api/integrations/auth/password-reset/${action}`, { method: route.method, headers: { 'content-type': 'application/json', 'x-forwarded-for': `${ip}, 172.16.0.1` }, body: JSON.stringify(body) })
  const response = await route.handler({ request, params: {}, actor: { id: 'anonymous' } })
  return { status: response.status, body: await response.json() }
}
const flush = async () => {
  while (mocks.tasks.length) await mocks.tasks.shift()!()
}
/** Token do link do último e-mail enviado. */
const lastToken = () => decodeURIComponent(/token=([A-Za-z0-9_-]+)/.exec(mocks.send.mock.calls.at(-1)![2])![1])

beforeEach(() => {
  vi.clearAllMocks()
  mocks.values = { emailPasswordEnabled: true, googleEnabled: false, sessionMaxAgeDays: 7300, sessionUpdateAgeDays: 30 }
  mocks.smtpMock = false
  mocks.logs = []
  mocks.tasks = []
  clock = new Date('2026-11-30T12:00:00Z')
  records = []
  accounts = new Map([
    ['ana@exemplo.com', { id: 'u1', email: 'ana@exemplo.com', name: 'Ana', active: true, hasPassword: true }],
    ['google@exemplo.com', { id: 'u2', email: 'google@exemplo.com', name: 'Gabi', active: true, hasPassword: false }],
    ['inativo@exemplo.com', { id: 'u3', email: 'inativo@exemplo.com', name: 'Ivo', active: false, hasPassword: true }],
  ])
})

describe('rotas', () => {
  it('são públicas (o link é a autenticação) e só existem com o fluxo ligado pelo app', () => {
    const routes = adapter().routes!.filter((route) => route.path.startsWith('auth/password-reset/'))
    expect(routes.filter((route) => route.public).map((route) => route.path)).toEqual(['auth/password-reset/request', 'auth/password-reset/verify', 'auth/password-reset/confirm'])
    expect(routes.find((route) => route.path === 'auth/password-reset/smtp')).toMatchObject({ method: 'GET', action: 'view' })
    expect(authServer().routes).toEqual([])
  })
})

describe('pedido', () => {
  it('conta ativa: 202, e-mail com o link depois da resposta, só o hash gravado e auditoria sem segredos', async () => {
    const res = await call('request', { email: ' ANA@exemplo.com ' })
    expect(res).toEqual({ status: 202, body: { success: true, data: { requested: true } } })
    expect(mocks.send).not.toHaveBeenCalled()
    await flush()
    expect(mocks.send).toHaveBeenCalledTimes(1)
    const [to, subject, html] = mocks.send.mock.calls[0]
    expect(to).toBe('ana@exemplo.com')
    expect(subject).toBe('Redefina sua senha')
    expect(html).toContain('Olá, Ana.')
    expect(html).toContain('1 hora')
    const token = lastToken()
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({ tokenHash: sha(token), accountId: 'u1', emailHash: sha('ana@exemplo.com'), ipHash: sha('10.0.0.1'), usedAt: null })
    expect(records[0].expiresAt.getTime() - clock.getTime()).toBe(60 * 60_000)
    expect(JSON.stringify(records)).not.toContain(token)
    expect(JSON.stringify(records)).not.toContain('ana@exemplo.com')
    expect(mocks.audit).toHaveBeenCalledWith({ userId: 'u1', entidade: 'Usuario', entidadeId: 'u1', acao: 'SOLICITAR_REDEFINICAO_SENHA', depois: { validadeMin: 60 } })
  })

  it('e-mail desconhecido e conta inativa: a mesma resposta, nenhum e-mail, tentativa gravada', async () => {
    const known = await call('request', { email: 'ana@exemplo.com' })
    const unknown = await call('request', { email: 'ninguem@exemplo.com' })
    const inactive = await call('request', { email: 'inativo@exemplo.com' })
    expect(unknown).toEqual(known)
    expect(inactive).toEqual(known)
    await flush()
    expect(mocks.send).toHaveBeenCalledTimes(1)
    expect(records.filter((r) => r.tokenHash === null)).toHaveLength(2)
  })

  it('conta só do Google (sem senha) recebe o link', async () => {
    await call('request', { email: 'google@exemplo.com' })
    await flush()
    expect(mocks.send.mock.calls[0][0]).toBe('google@exemplo.com')
  })

  it('limite por e-mail: acima dele responde igual e não envia', async () => {
    for (let i = 0; i < 4; i++) expect((await call('request', { email: 'ana@exemplo.com' }, `10.0.0.${i + 10}`)).status).toBe(202)
    await flush()
    expect(mocks.send).toHaveBeenCalledTimes(3)
    expect(mocks.logs.some((entry) => (entry as { msg?: string }).msg?.includes('Limite'))).toBe(true)
    clock = new Date(clock.getTime() + 61 * 60_000)
    await call('request', { email: 'ana@exemplo.com' })
    await flush()
    expect(mocks.send).toHaveBeenCalledTimes(4)
  })

  it('limite por IP conta também e-mails desconhecidos', async () => {
    mocks.values = { ...mocks.values, passwordResetMaxPerIpHour: 2 }
    await call('request', { email: 'x@exemplo.com' })
    await call('request', { email: 'y@exemplo.com' })
    await call('request', { email: 'ana@exemplo.com' })
    await flush()
    expect(mocks.send).not.toHaveBeenCalled()
    await call('request', { email: 'ana@exemplo.com' }, '10.9.9.9')
    await flush()
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })

  it('indisponível (desligado, e-mail e senha desligado ou SMTP sem host): 404 RESET_UNAVAILABLE', async () => {
    mocks.values = { ...mocks.values, passwordResetEnabled: false }
    expect(await call('request', { email: 'ana@exemplo.com' })).toMatchObject({ status: 404, body: { code: 'RESET_UNAVAILABLE' } })
    mocks.values = { ...mocks.values, passwordResetEnabled: true, emailPasswordEnabled: false, googleEnabled: true, clientId: 'x', clientSecret: 'y' }
    expect((await call('request', { email: 'ana@exemplo.com' })).status).toBe(404)
    mocks.values = { ...mocks.values, emailPasswordEnabled: true }
    mocks.smtpMock = true
    expect((await call('request', { email: 'ana@exemplo.com' })).status).toBe(404)
    expect(records).toHaveLength(0)
  })

  it('e-mail inválido: 400 de validação', async () => {
    expect(await call('request', { email: 'nao-e-email' })).toMatchObject({ status: 400, body: { code: 'VALIDATION_ERROR' } })
  })
})

describe('conferência e redefinição', () => {
  const requestToken = async (email = 'ana@exemplo.com') => {
    await call('request', { email })
    await flush()
    return lastToken()
  }

  it('link válido: verify true; confirm grava a senha pelo app, encerra as sessões e consome o link', async () => {
    const token = await requestToken()
    expect(await call('verify', { token })).toEqual({ status: 200, body: { success: true, data: { valid: true } } })
    const res = await call('confirm', { token, senha: 'nova-senha-1', confirmarSenha: 'nova-senha-1' })
    expect(res).toEqual({ status: 200, body: { success: true, data: { reset: true } } })
    expect(setPassword).toHaveBeenCalledWith('u1', 'nova-senha-1', { endSessions: true })
    expect(mocks.audit).toHaveBeenLastCalledWith({
      userId: 'u1',
      entidade: 'Usuario',
      entidadeId: 'u1',
      acao: 'REDEFINIR_SENHA',
      antes: { senhaDefinida: true },
      depois: { senhaDefinida: true, sessoesEncerradas: true },
    })
    expect(await call('verify', { token })).toMatchObject({ body: { data: { valid: false } } })
    expect(await call('confirm', { token, senha: 'outra-senha-2', confirmarSenha: 'outra-senha-2' })).toMatchObject({ status: 400, body: { code: 'RESET_TOKEN_INVALID' } })
    expect(setPassword).toHaveBeenCalledTimes(1)
  })

  it('"Encerrar as sessões abertas" desligado vai para o app', async () => {
    mocks.values = { ...mocks.values, passwordResetEndSessions: false }
    const token = await requestToken('google@exemplo.com')
    await call('confirm', { token, senha: 'nova-senha-1', confirmarSenha: 'nova-senha-1' })
    expect(setPassword).toHaveBeenCalledWith('u2', 'nova-senha-1', { endSessions: false })
    expect(mocks.audit).toHaveBeenLastCalledWith(expect.objectContaining({ antes: { senhaDefinida: false }, depois: { senhaDefinida: true, sessoesEncerradas: false } }))
  })

  it('link expirado: inválido', async () => {
    const token = await requestToken()
    clock = new Date(clock.getTime() + 61 * 60_000)
    expect(await call('verify', { token })).toMatchObject({ body: { data: { valid: false } } })
    expect(await call('confirm', { token, senha: 'nova-senha-1', confirmarSenha: 'nova-senha-1' })).toMatchObject({ status: 400, body: { code: 'RESET_TOKEN_INVALID' } })
  })

  it('novo pedido invalida o link anterior', async () => {
    const first = await requestToken()
    const second = await requestToken()
    expect(first).not.toBe(second)
    expect(await call('verify', { token: first })).toMatchObject({ body: { data: { valid: false } } })
    expect(await call('verify', { token: second })).toMatchObject({ body: { data: { valid: true } } })
  })

  it('conta desativada depois do pedido: o link não vale', async () => {
    const token = await requestToken()
    accounts.get('ana@exemplo.com')!.active = false
    expect(await call('confirm', { token, senha: 'nova-senha-1', confirmarSenha: 'nova-senha-1' })).toMatchObject({ status: 400, body: { code: 'RESET_TOKEN_INVALID' } })
  })

  it('senha curta ou confirmação diferente: 400 de validação, link preservado', async () => {
    const token = await requestToken()
    expect((await call('confirm', { token, senha: 'curta', confirmarSenha: 'curta' })).status).toBe(400)
    expect((await call('confirm', { token, senha: 'nova-senha-1', confirmarSenha: 'nova-senha-2' })).status).toBe(400)
    expect(await call('verify', { token })).toMatchObject({ body: { data: { valid: true } } })
  })

  it('token, hash, senha e e-mail em claro nunca vão para a auditoria nem para o log', async () => {
    const token = await requestToken()
    await call('confirm', { token, senha: 'segredo-123', confirmarSenha: 'segredo-123' })
    await call('request', { email: 'ninguem@exemplo.com' })
    const trail = JSON.stringify([mocks.audit.mock.calls, mocks.logs])
    for (const secret of [token, sha(token), 'segredo-123', 'ana@exemplo.com', 'ninguem@exemplo.com']) expect(trail).not.toContain(secret)
    expect(trail).toContain('an***@exemplo.com')
  })
})
