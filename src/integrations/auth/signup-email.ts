import { recordAudit } from "../../server/services"
import { sendEmail } from "../smtp/mailer"
import { authEmailsAppName, authEmailsLog, currentEmailBrand, readAuthConfig, smtpConfigured } from "./auth-emails"
import { maskEmail } from "./password-reset"
import { SIGNUP_EMAIL_UNAVAILABLE_REASONS, renderSignupEmail, resolveSignupEmailValues, signupEmailAvailability, type SignupEmailAvailability } from "./signup-email-shared"

/**
 * "Confirmação de cadastro" no servidor: o app chama `sendSignupConfirmation` depois de criar a conta (autocadastro,
 * primeiro login com Google ou criação pela administração com senha). Sem token: o link leva à tela de entrada. Nunca
 * lança: devolve se o e-mail saiu ou o motivo, para quem chamou mostrar no canal que o dono acompanha.
 */

export interface SignupEmailOptions {
    /** Endereço da tela de entrada (`{{link}}` e botão). Nunca do `Host` da requisição. */
    signInUrl: string
    /** Entidade da auditoria (padrão `Usuario`). */
    auditEntity?: string
}

export const SIGNUP_EMAIL_AUDIT_ACTION = "ENVIAR_CONFIRMACAO_CADASTRO"

let configured: SignupEmailOptions | null = null

export function configureSignupEmail(options: SignupEmailOptions | null): void {
    configured = options
}

/** O app ligou a confirmação de cadastro (`authServer({ signupEmail })`)? */
export const isSignupEmailConfigured = (): boolean => configured !== null

/** O e-mail de confirmação pode sair agora? Nunca lança. */
export async function getSignupEmailAvailability(): Promise<SignupEmailAvailability> {
    if (!configured) return { available: false, reason: "disabled" }
    try {
        const { raw } = await readAuthConfig()
        return signupEmailAvailability({ enabled: resolveSignupEmailValues(raw).signupEmailEnabled, smtpConfigured: await smtpConfigured() })
    } catch (error) {
        authEmailsLog().error({ err: error instanceof Error ? error.message : String(error) }, "[auth] Configuração da confirmação de cadastro indisponível")
        return { available: false, reason: "disabled" }
    }
}

export const signupEmailUnavailableMessage = (reason: SignupEmailAvailability["reason"]): string | null => (reason ? SIGNUP_EMAIL_UNAVAILABLE_REASONS[reason] : null)

export type SendSignupConfirmationResult = { sent: true } | { sent: false; reason: string }

export async function sendSignupConfirmation(input: { accountId: string; name: string; email: string; actorId?: string | null }): Promise<SendSignupConfirmationResult> {
    const availability = await getSignupEmailAvailability()
    if (!availability.available || !configured) return { sent: false, reason: signupEmailUnavailableMessage(availability.reason) ?? SIGNUP_EMAIL_UNAVAILABLE_REASONS.disabled }
    const { raw } = await readAuthConfig()
    const message = renderSignupEmail(raw, { nome: input.name, email: input.email, link: configured.signInUrl, app: authEmailsAppName() }, await currentEmailBrand())
    try {
        await sendEmail(input.email, message.subject, message.html)
    } catch (error) {
        authEmailsLog().error({ accountId: input.accountId, email: maskEmail(input.email), err: error instanceof Error ? error.message : String(error) }, "[auth] Falha ao enviar a confirmação de cadastro")
        return { sent: false, reason: "O servidor de e-mail (SMTP) recusou ou não respondeu ao envio da confirmação de cadastro. Confira a integração SMTP." }
    }
    await recordAudit({ userId: input.actorId ?? input.accountId, entidade: configured.auditEntity ?? "Usuario", entidadeId: input.accountId, acao: SIGNUP_EMAIL_AUDIT_ACTION, depois: { enviado: true } })
    authEmailsLog().info({ accountId: input.accountId, email: maskEmail(input.email) }, "[auth] Confirmação de cadastro enviada")
    return { sent: true }
}
