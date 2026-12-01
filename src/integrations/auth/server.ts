import { defineIntegrationServer, type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter"
import { okResponse, route } from "../../server/services"
import { getIntegrationConfig } from "../../server/config"
import { describeFetchError, fail, IntegrationTestError, stepSignal, warnResult, type IntegrationTester } from "../../server/tester"
import { getSmtpConfig } from "../smtp/mailer"
import { AUTH_GOOGLE_CALLBACK_PATH, AUTH_INTEGRATION_ID, effectiveSignInMethods, type AuthValues } from "./index"
import { configureAuthEmails, currentEmailBrand, smtpConfigured as authSmtpConfigured, type AuthEmailsOptions } from "./auth-emails"
import { AUTH_EMAILS_ROUTE_BASE, type AuthEmailsStatusDto } from "./email-layout"
import { INVITE_ROUTES, configureInvite, isInviteConfigured, type InviteOptions } from "./invite"
import { describeInviteValidity, inviteAvailability, INVITE_UNAVAILABLE_REASONS, resolveInviteValues } from "./invite-shared"
import { PASSWORD_RESET_ROUTES, configurePasswordReset, type PasswordResetOptions } from "./password-reset"
import { describeValidity, passwordResetAvailability, PASSWORD_RESET_UNAVAILABLE_REASONS, resolvePasswordResetValues } from "./password-reset-shared"
import { configureSignupEmail, isSignupEmailConfigured, type SignupEmailOptions } from "./signup-email"
import { resolveSignupEmailValues, signupEmailAvailability, SIGNUP_EMAIL_UNAVAILABLE_REASONS } from "./signup-email-shared"

export * from "./password-reset"
export * from "./invite"
export * from "./signup-email"
export { configureAuthEmails, currentEmailBrand, type AuthEmailsOptions } from "./auth-emails"
export { AuthInvite, INVITE_RETENTION_SECONDS, type IAuthInvite } from "./invite-model"
export { mongooseInviteStore, type InviteStore } from "./invite-store"
export { AuthPasswordReset, PASSWORD_RESET_RETENTION_SECONDS, type IAuthPasswordReset } from "./password-reset-model"
export { mongoosePasswordResetStore, type PasswordResetStore } from "./password-reset-store"

/**
 * Teste de conexão da Autenticação: os métodos efetivos, as durações da sessão e, com o Google ligado e configurado, o
 * documento OpenID e a troca de um código de teste no token endpoint (`invalid_client`/`unauthorized_client`
 * reprovam; `invalid_grant`/`redirect_uri_mismatch` provam as credenciais). Sem login real.
 */

export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
export const GOOGLE_OPENID_CONFIGURATION_URL = "https://accounts.google.com/.well-known/openid-configuration"

export const testAuth: IntegrationTester = async ({ emit, signal }) => {
    const config = await getIntegrationConfig<AuthValues>(AUTH_INTEGRATION_ID)
    const googleConfigured = Boolean(config.clientId?.trim() && config.clientSecret?.trim())
    const methods = effectiveSignInMethods({ emailPasswordEnabled: config.emailPasswordEnabled, googleEnabled: config.googleEnabled, googleConfigured })
    emit("info", `Métodos de entrada: ${[methods.emailPassword && "e-mail e senha", methods.google && "Google"].filter(Boolean).join(" e ")}`)
    if (config.emailPasswordEnabled === false && !methods.google) emit("warn", "E-mail e senha está desligado, mas o Google não está utilizável: a entrada por senha continua ligada")

    emit("info", `Sessão: ${config.sessionMaxAgeDays} dia(s), renovada a cada ${config.sessionUpdateAgeDays} dia(s)`)
    if (!(config.sessionMaxAgeDays > 0) || !(config.sessionUpdateAgeDays > 0)) fail("As durações da sessão precisam ser maiores que zero")
    if (config.sessionUpdateAgeDays > config.sessionMaxAgeDays) fail("A renovação da sessão não pode ser maior que a duração da sessão")
    emit("success", "Durações da sessão válidas")

    const smtpConfigured = await getSmtpConfig()
        .then((smtp) => !smtp.mock)
        .catch(() => false)
    const reset = resolvePasswordResetValues(config)
    if (!reset.passwordResetEnabled) emit("info", "Esqueci minha senha: desligado")
    else {
        const availability = passwordResetAvailability({ enabled: true, emailPasswordEnabled: methods.emailPassword, smtpConfigured })
        if (availability.reason) emit("warn", `Esqueci minha senha indisponível: ${PASSWORD_RESET_UNAVAILABLE_REASONS[availability.reason]}`)
        else emit("success", `Esqueci minha senha: link válido por ${describeValidity(reset.passwordResetTtlMinutes)}, enviado pelo SMTP`)
    }

    const invite = resolveInviteValues(config)
    if (!isInviteConfigured()) {
        // App sem convite: nada a conferir.
    } else if (!invite.inviteEnabled) emit("info", "Convite por e-mail: desligado")
    else {
        const availability = inviteAvailability({ enabled: true, emailPasswordEnabled: methods.emailPassword, smtpConfigured })
        if (availability.reason) emit("warn", `Convite por e-mail indisponível: ${INVITE_UNAVAILABLE_REASONS[availability.reason]}`)
        else emit("success", `Convite por e-mail: link válido por ${describeInviteValidity(invite.inviteTtlHours)}, enviado pelo SMTP`)
    }

    const signup = resolveSignupEmailValues(config)
    if (!isSignupEmailConfigured()) {
        // App sem confirmação de cadastro: nada a conferir.
    } else if (!signup.signupEmailEnabled) emit("info", "Confirmação de cadastro: desligada")
    else {
        const availability = signupEmailAvailability({ enabled: true, smtpConfigured })
        if (availability.reason) emit("warn", `Confirmação de cadastro indisponível: ${SIGNUP_EMAIL_UNAVAILABLE_REASONS[availability.reason]}`)
        else emit("success", "Confirmação de cadastro: enviada pelo SMTP a cada conta nova")
    }

    if (config.googleEnabled === false) return warnResult("Entrar com Google desligado: só e-mail e senha")
    if (!googleConfigured) return warnResult("Client ID ou Client secret não configurados: o login com Google fica oculto")
    const clientId = config.clientId!.trim()
    const clientSecret = config.clientSecret!.trim()
    if (!clientId.endsWith(".apps.googleusercontent.com")) emit("warn", "O Client ID não termina em .apps.googleusercontent.com")

    emit("step", `GET ${GOOGLE_OPENID_CONFIGURATION_URL}`)
    try {
        const discovery = await fetch(GOOGLE_OPENID_CONFIGURATION_URL, { cache: "no-store", signal: stepSignal(signal, 20_000) })
        if (!discovery.ok) fail(`O Google respondeu HTTP ${discovery.status} ao documento OpenID`)
    } catch (error) {
        if (error instanceof IntegrationTestError) throw error
        fail(`Não foi possível conectar ao Google: ${describeFetchError(error)}`)
    }
    emit("success", "Documento OpenID do Google acessível")

    emit("step", `POST ${GOOGLE_TOKEN_URL} (código de teste, sem login real)`)
    let res: Response
    try {
        res = await fetch(GOOGLE_TOKEN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ grant_type: "authorization_code", code: "connection-test", client_id: clientId, client_secret: clientSecret, redirect_uri: "http://localhost" }),
            cache: "no-store",
            signal: stepSignal(signal, 20_000),
        })
    } catch (error) {
        fail(`Não foi possível conectar ao Google: ${describeFetchError(error)}`)
    }
    const body = (await res.json().catch(() => ({}))) as { error?: string; error_description?: string }
    // Com credenciais válidas o Google recusa só o código de teste (invalid_grant/redirect).
    if (body.error === "invalid_client" || body.error === "unauthorized_client") fail(`O Google recusou as credenciais: ${body.error_description ?? body.error}`)
    if (body.error && body.error !== "invalid_grant" && body.error !== "redirect_uri_mismatch") {
        return warnResult(`Resposta inesperada do Google: ${body.error_description ?? body.error}`)
    }
    emit("success", "Client ID e Client secret aceitos pelo Google")
    emit("info", `Confirme no console do Google o redirecionamento autorizado: <URL do app>${AUTH_GOOGLE_CALLBACK_PATH}`)
    return "Métodos de entrada e credenciais OAuth do Google válidos"
}

/** Rotas das abas de e-mail do editor (quem vê a Autenticação): SMTP, marca e o que o app ligou. */
export const AUTH_EMAILS_ROUTES: readonly IntegrationRoute[] = [
    route(
        "GET",
        `${AUTH_EMAILS_ROUTE_BASE}/status`,
        async () =>
            okResponse<AuthEmailsStatusDto>({ smtpConfigured: await authSmtpConfigured(), brand: await currentEmailBrand(), inviteConfigured: isInviteConfigured(), signupEmailConfigured: isSignupEmailConfigured() }),
        { action: "view" },
    ),
]

export interface AuthServerOptions extends Omit<IntegrationServerAdapter, "id" | "kind"> {
    /** Liga o "Esqueci minha senha" com a conta do app (sem isso, a recuperação fica indisponível). */
    passwordReset?: PasswordResetOptions
    /** Liga o "Convite por e-mail" com a conta do app (sem isso, o convite fica indisponível). */
    invite?: InviteOptions
    /** Liga a "Confirmação de cadastro" (sem isso, nenhum e-mail de confirmação sai). */
    signupEmail?: SignupEmailOptions
    /** Nome do app e marca (Tema) dos e-mails de convite e confirmação. */
    emails?: AuthEmailsOptions
}

export function authServer(extension: AuthServerOptions = {}): IntegrationServerAdapter {
    const { passwordReset, invite, signupEmail, emails, ...rest } = extension
    configurePasswordReset(passwordReset ?? null)
    configureInvite(invite ?? null)
    configureSignupEmail(signupEmail ?? null)
    configureAuthEmails(emails ?? null)
    return defineIntegrationServer({
        id: AUTH_INTEGRATION_ID,
        tester: testAuth,
        ...rest,
        routes: [...(passwordReset ? PASSWORD_RESET_ROUTES : []), ...(invite ? INVITE_ROUTES : []), ...(invite || signupEmail ? AUTH_EMAILS_ROUTES : []), ...(rest.routes ?? [])],
    })
}
