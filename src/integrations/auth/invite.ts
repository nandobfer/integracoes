import type { Model } from "mongoose"
import type { IntegrationRoute } from "../../server/adapter"
import { DomainError, okResponse, parseBody, recordAudit, route } from "../../server/services"
import { sendEmail } from "../smtp/mailer"
import { authEmailsAppName, authEmailsLog, currentEmailBrand, newToken, readAuthConfig, sha256, smtpConfigured } from "./auth-emails"
import {
    INVITE_ROUTE_BASE,
    INVITE_TOKEN_INVALID_CODE,
    INVITE_TOKEN_INVALID_MESSAGE,
    INVITE_UNAVAILABLE_CODE,
    INVITE_UNAVAILABLE_MESSAGE,
    INVITE_UNAVAILABLE_REASONS,
    describeInviteValidity,
    inviteAcceptSchema,
    inviteAvailability,
    inviteTexts,
    inviteVerifySchema,
    renderInviteEmail,
    resolveInviteValues,
    type InviteAcceptInput,
    type InviteAvailability,
    type InvitePublicSettings,
} from "./invite-shared"
import type { IAuthInvite } from "./invite-model"
import { mongooseInviteStore, type InviteStore } from "./invite-store"
import { maskEmail } from "./password-reset"
import { PASSWORD_RESET_MIN_LENGTH_DEFAULT } from "./password-reset-shared"

/**
 * "Convite por e-mail" no servidor: o app cria a conta sem senha e chama `sendInvite`; o link (uso único, só o hash
 * gravado) leva à tela onde a pessoa define a senha (`acceptInvite`, consumo atômico). O envio é SÍNCRONO: quem criou a
 * conta fica sabendo na hora se o e-mail saiu. A conta é do app: a biblioteca nunca vê o hash da senha. Token, senha e
 * e-mail em claro nunca vão para a auditoria nem para o log.
 */

export interface InviteAccount {
    id: string
    email: string
    name: string
    active: boolean
}

export interface InviteAccounts {
    findById(id: string): Promise<InviteAccount | null>
    /** Grava a senha (o app faz o hash). `null` quando a conta não existe mais ou está inativa. */
    setPassword(id: string, password: string, options: { endSessions: boolean }): Promise<{ hadPassword: boolean } | null>
}

export interface InviteOptions {
    accounts: InviteAccounts
    /** Endereço da página do convite com o token (ex.: `${APP_URL}/convite?token=…`). Nunca do `Host` da requisição. */
    inviteUrl(token: string): string
    /** Tamanho mínimo da senha (padrão 8). */
    passwordMinLength?: number
    /** Entidade da auditoria (padrão `Usuario`). */
    auditEntity?: string
    /** Modelo dos convites (padrão: `AuthInvite`, coleção `auth_invites`). */
    model?: () => Model<IAuthInvite>
    /** Persistência inteira dos convites (substitui `model`). */
    store?: InviteStore
    /** Relógio (testes). */
    now?: () => Date
}

export const INVITE_AUDIT_ACTIONS = { send: "ENVIAR_CONVITE", accept: "ACEITAR_CONVITE" } as const

let configured: (InviteOptions & { store: InviteStore }) | null = null

/** Liga o convite com as regras do app (chamado por `authServer({ invite })`). */
export function configureInvite(options: InviteOptions | null): void {
    configured = options ? { ...options, store: options.store ?? mongooseInviteStore(options.model) } : null
}

/** O app ligou o convite (`authServer({ invite })`)? */
export const isInviteConfigured = (): boolean => configured !== null

function options() {
    if (!configured) throw new DomainError(404, INVITE_UNAVAILABLE_MESSAGE, INVITE_UNAVAILABLE_CODE)
    return configured
}

const now = () => configured?.now?.() ?? new Date()
const HOUR_MS = 60 * 60 * 1000

/** Convites podem sair agora? Nunca lança (falha de leitura = indisponível, desligado). */
export async function getInviteAvailability(): Promise<InviteAvailability> {
    if (!configured) return { available: false, reason: "disabled" }
    try {
        const { raw, emailPassword } = await readAuthConfig()
        return inviteAvailability({ enabled: resolveInviteValues(raw).inviteEnabled, emailPasswordEnabled: emailPassword, smtpConfigured: await smtpConfigured() })
    } catch (error) {
        authEmailsLog().error({ err: error instanceof Error ? error.message : String(error) }, "[auth] Configuração do convite indisponível")
        return { available: false, reason: "disabled" }
    }
}

/** Mensagem pronta para a tela do motivo de indisponibilidade. */
export const inviteUnavailableMessage = (reason: InviteAvailability["reason"]): string | null => (reason ? INVITE_UNAVAILABLE_REASONS[reason] : null)

/** O que a página pública precisa: se o link pode ser aceito e os textos. Nunca lança. */
export async function getInvitePublicSettings(): Promise<InvitePublicSettings> {
    const passwordMinLength = configured?.passwordMinLength ?? PASSWORD_RESET_MIN_LENGTH_DEFAULT
    try {
        const { raw, emailPassword } = await readAuthConfig()
        return { acceptable: Boolean(configured) && emailPassword, passwordMinLength, texts: inviteTexts(raw) }
    } catch (error) {
        authEmailsLog().error({ err: error instanceof Error ? error.message : String(error) }, "[auth] Configuração do convite indisponível")
        return { acceptable: false, passwordMinLength, texts: inviteTexts({}) }
    }
}

export type SendInviteResult = { sent: true } | { sent: false; reason: string }

/**
 * Envia (ou reenvia) o convite de uma conta: invalida os convites pendentes dela, grava o novo e envia o e-mail na hora.
 * Nunca lança por falha de envio: devolve `sent: false` com o motivo legível (e invalida o link que não saiu).
 */
export async function sendInvite(input: { accountId: string; invitedBy: string | null; invitedByName?: string | null }): Promise<SendInviteResult> {
    const availability = await getInviteAvailability()
    if (!availability.available) return { sent: false, reason: inviteUnavailableMessage(availability.reason)! }
    const app = options()
    const account = await app.accounts.findById(input.accountId)
    if (!account?.active) return { sent: false, reason: "A conta não existe mais ou está desativada." }

    const { raw } = await readAuthConfig()
    const values = resolveInviteValues(raw)
    const at = now()
    const token = newToken()
    const tokenHash = sha256(token)
    await app.store.invalidatePending(account.id, at)
    await app.store.insert({ tokenHash, accountId: account.id, invitedBy: input.invitedBy, expiresAt: new Date(at.getTime() + values.inviteTtlHours * HOUR_MS), usedAt: null, createdAt: at })
    const appName = authEmailsAppName()
    const message = renderInviteEmail(
        raw,
        { nome: account.name, email: account.email, link: app.inviteUrl(token), validade: describeInviteValidity(values.inviteTtlHours), app: appName, convidadoPor: input.invitedByName?.trim() || "A administração" },
        await currentEmailBrand(),
    )
    try {
        await sendEmail(account.email, message.subject, message.html)
    } catch (error) {
        await app.store.invalidate(tokenHash, now()).catch(() => undefined)
        authEmailsLog().error({ accountId: account.id, email: maskEmail(account.email), err: error instanceof Error ? error.message : String(error) }, "[auth] Falha ao enviar o convite")
        return { sent: false, reason: "O servidor de e-mail (SMTP) recusou ou não respondeu ao envio. Confira a integração SMTP e reenvie o convite." }
    }
    await recordAudit({ userId: input.invitedBy ?? account.id, entidade: app.auditEntity ?? "Usuario", entidadeId: account.id, acao: INVITE_AUDIT_ACTIONS.send, depois: { validadeHoras: values.inviteTtlHours } })
    authEmailsLog().info({ accountId: account.id, email: maskEmail(account.email) }, "[auth] Convite enviado")
    return { sent: true }
}

/** O link ainda vale? (sem consumir). */
export async function verifyInviteToken(token: string): Promise<boolean> {
    const settings = await getInvitePublicSettings()
    if (!settings.acceptable) throw new DomainError(404, INVITE_UNAVAILABLE_MESSAGE, INVITE_UNAVAILABLE_CODE)
    return Boolean(await options().store.findValid(sha256(token), now()))
}

/** Define a senha com o convite (consumido de forma atômica) e invalida os outros convites da conta. */
export async function acceptInvite(input: InviteAcceptInput): Promise<void> {
    const settings = await getInvitePublicSettings()
    if (!settings.acceptable) throw new DomainError(404, INVITE_UNAVAILABLE_MESSAGE, INVITE_UNAVAILABLE_CODE)
    const app = options()
    const at = now()
    const record = await app.store.consume(sha256(input.token), at)
    if (!record) throw new DomainError(400, INVITE_TOKEN_INVALID_MESSAGE, INVITE_TOKEN_INVALID_CODE)
    const result = await app.accounts.setPassword(record.accountId, input.senha, { endSessions: false })
    if (!result) throw new DomainError(400, INVITE_TOKEN_INVALID_MESSAGE, INVITE_TOKEN_INVALID_CODE)
    await app.store.invalidatePending(record.accountId, at)
    await recordAudit({ userId: record.accountId, entidade: app.auditEntity ?? "Usuario", entidadeId: record.accountId, acao: INVITE_AUDIT_ACTIONS.accept, antes: { senhaDefinida: result.hadPassword }, depois: { senhaDefinida: true } })
    authEmailsLog().info({ accountId: record.accountId }, "[auth] Convite aceito: senha definida")
}

const path = (action: string) => `${INVITE_ROUTE_BASE}/${action}`

/** Rotas públicas (`/api/integrations/auth/invite/*`): a autenticação é o próprio link de uso único. */
export const INVITE_ROUTES: readonly IntegrationRoute[] = [
    route(
        "POST",
        path("verify"),
        async ({ request }) => {
            const body = await parseBody(request, inviteVerifySchema)
            if (!body.ok) return okResponse({ valid: false })
            return okResponse({ valid: await verifyInviteToken(body.data.token) })
        },
        { public: true },
    ),
    route(
        "POST",
        path("accept"),
        async ({ request }) => {
            const body = await parseBody(request, inviteAcceptSchema(configured?.passwordMinLength))
            if (!body.ok) return body.response
            await acceptInvite(body.data)
            return okResponse({ accepted: true })
        },
        { public: true },
    ),
]
