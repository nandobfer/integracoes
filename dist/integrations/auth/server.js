import { defineIntegrationServer } from "../../server/adapter.js";
import { okResponse, route } from "../../server/services.js";
import { getIntegrationConfig } from "../../server/config.js";
import { describeFetchError, fail, IntegrationTestError, stepSignal, warnResult } from "../../server/tester.js";
import { getSmtpConfig } from "../smtp/mailer.js";
import { AUTH_GOOGLE_CALLBACK_PATH, AUTH_INTEGRATION_ID, effectiveSignInMethods } from "./index.js";
import { configureAuthEmails, currentEmailBrand, smtpConfigured as authSmtpConfigured } from "./auth-emails.js";
import { AUTH_EMAILS_ROUTE_BASE } from "./email-layout.js";
import { INVITE_ROUTES, configureInvite, isInviteConfigured } from "./invite.js";
import { describeInviteValidity, inviteAvailability, INVITE_UNAVAILABLE_REASONS, resolveInviteValues } from "./invite-shared.js";
import { PASSWORD_RESET_ROUTES, configurePasswordReset } from "./password-reset.js";
import { describeValidity, passwordResetAvailability, PASSWORD_RESET_UNAVAILABLE_REASONS, resolvePasswordResetValues } from "./password-reset-shared.js";
import { configureSignupEmail, isSignupEmailConfigured } from "./signup-email.js";
import { resolveSignupEmailValues, signupEmailAvailability, SIGNUP_EMAIL_UNAVAILABLE_REASONS } from "./signup-email-shared.js";
export * from "./password-reset.js";
export * from "./invite.js";
export * from "./signup-email.js";
export { configureAuthEmails, currentEmailBrand } from "./auth-emails.js";
export { AuthInvite, INVITE_RETENTION_SECONDS } from "./invite-model.js";
export { mongooseInviteStore } from "./invite-store.js";
export { AuthPasswordReset, PASSWORD_RESET_RETENTION_SECONDS } from "./password-reset-model.js";
export { mongoosePasswordResetStore } from "./password-reset-store.js";
/**
 * Teste de conexão da Autenticação: os métodos efetivos, as durações da sessão e, com o Google ligado e configurado, o
 * documento OpenID e a troca de um código de teste no token endpoint (`invalid_client`/`unauthorized_client`
 * reprovam; `invalid_grant`/`redirect_uri_mismatch` provam as credenciais). Sem login real.
 */
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_OPENID_CONFIGURATION_URL = "https://accounts.google.com/.well-known/openid-configuration";
export const testAuth = async ({ emit, signal }) => {
    const config = await getIntegrationConfig(AUTH_INTEGRATION_ID);
    const googleConfigured = Boolean(config.clientId?.trim() && config.clientSecret?.trim());
    const methods = effectiveSignInMethods({ emailPasswordEnabled: config.emailPasswordEnabled, googleEnabled: config.googleEnabled, googleConfigured });
    emit("info", `Métodos de entrada: ${[methods.emailPassword && "e-mail e senha", methods.google && "Google"].filter(Boolean).join(" e ")}`);
    if (config.emailPasswordEnabled === false && !methods.google)
        emit("warn", "E-mail e senha está desligado, mas o Google não está utilizável: a entrada por senha continua ligada");
    emit("info", `Sessão: ${config.sessionMaxAgeDays} dia(s), renovada a cada ${config.sessionUpdateAgeDays} dia(s)`);
    if (!(config.sessionMaxAgeDays > 0) || !(config.sessionUpdateAgeDays > 0))
        fail("As durações da sessão precisam ser maiores que zero");
    if (config.sessionUpdateAgeDays > config.sessionMaxAgeDays)
        fail("A renovação da sessão não pode ser maior que a duração da sessão");
    emit("success", "Durações da sessão válidas");
    const smtpConfigured = await getSmtpConfig()
        .then((smtp) => !smtp.mock)
        .catch(() => false);
    const reset = resolvePasswordResetValues(config);
    if (!reset.passwordResetEnabled)
        emit("info", "Esqueci minha senha: desligado");
    else {
        const availability = passwordResetAvailability({ enabled: true, emailPasswordEnabled: methods.emailPassword, smtpConfigured });
        if (availability.reason)
            emit("warn", `Esqueci minha senha indisponível: ${PASSWORD_RESET_UNAVAILABLE_REASONS[availability.reason]}`);
        else
            emit("success", `Esqueci minha senha: link válido por ${describeValidity(reset.passwordResetTtlMinutes)}, enviado pelo SMTP`);
    }
    const invite = resolveInviteValues(config);
    if (!isInviteConfigured()) {
        // App sem convite: nada a conferir.
    }
    else if (!invite.inviteEnabled)
        emit("info", "Convite por e-mail: desligado");
    else {
        const availability = inviteAvailability({ enabled: true, emailPasswordEnabled: methods.emailPassword, smtpConfigured });
        if (availability.reason)
            emit("warn", `Convite por e-mail indisponível: ${INVITE_UNAVAILABLE_REASONS[availability.reason]}`);
        else
            emit("success", `Convite por e-mail: link válido por ${describeInviteValidity(invite.inviteTtlHours)}, enviado pelo SMTP`);
    }
    const signup = resolveSignupEmailValues(config);
    if (!isSignupEmailConfigured()) {
        // App sem confirmação de cadastro: nada a conferir.
    }
    else if (!signup.signupEmailEnabled)
        emit("info", "Confirmação de cadastro: desligada");
    else {
        const availability = signupEmailAvailability({ enabled: true, smtpConfigured });
        if (availability.reason)
            emit("warn", `Confirmação de cadastro indisponível: ${SIGNUP_EMAIL_UNAVAILABLE_REASONS[availability.reason]}`);
        else
            emit("success", "Confirmação de cadastro: enviada pelo SMTP a cada conta nova");
    }
    if (config.googleEnabled === false)
        return warnResult("Entrar com Google desligado: só e-mail e senha");
    if (!googleConfigured)
        return warnResult("Client ID ou Client secret não configurados: o login com Google fica oculto");
    const clientId = config.clientId.trim();
    const clientSecret = config.clientSecret.trim();
    if (!clientId.endsWith(".apps.googleusercontent.com"))
        emit("warn", "O Client ID não termina em .apps.googleusercontent.com");
    emit("step", `GET ${GOOGLE_OPENID_CONFIGURATION_URL}`);
    try {
        const discovery = await fetch(GOOGLE_OPENID_CONFIGURATION_URL, { cache: "no-store", signal: stepSignal(signal, 20_000) });
        if (!discovery.ok)
            fail(`O Google respondeu HTTP ${discovery.status} ao documento OpenID`);
    }
    catch (error) {
        if (error instanceof IntegrationTestError)
            throw error;
        fail(`Não foi possível conectar ao Google: ${describeFetchError(error)}`);
    }
    emit("success", "Documento OpenID do Google acessível");
    emit("step", `POST ${GOOGLE_TOKEN_URL} (código de teste, sem login real)`);
    let res;
    try {
        res = await fetch(GOOGLE_TOKEN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ grant_type: "authorization_code", code: "connection-test", client_id: clientId, client_secret: clientSecret, redirect_uri: "http://localhost" }),
            cache: "no-store",
            signal: stepSignal(signal, 20_000),
        });
    }
    catch (error) {
        fail(`Não foi possível conectar ao Google: ${describeFetchError(error)}`);
    }
    const body = (await res.json().catch(() => ({})));
    // Com credenciais válidas o Google recusa só o código de teste (invalid_grant/redirect).
    if (body.error === "invalid_client" || body.error === "unauthorized_client")
        fail(`O Google recusou as credenciais: ${body.error_description ?? body.error}`);
    if (body.error && body.error !== "invalid_grant" && body.error !== "redirect_uri_mismatch") {
        return warnResult(`Resposta inesperada do Google: ${body.error_description ?? body.error}`);
    }
    emit("success", "Client ID e Client secret aceitos pelo Google");
    emit("info", `Confirme no console do Google o redirecionamento autorizado: <URL do app>${AUTH_GOOGLE_CALLBACK_PATH}`);
    return "Métodos de entrada e credenciais OAuth do Google válidos";
};
/** Rotas das abas de e-mail do editor (quem vê a Autenticação): SMTP, marca e o que o app ligou. */
export const AUTH_EMAILS_ROUTES = [
    route("GET", `${AUTH_EMAILS_ROUTE_BASE}/status`, async () => okResponse({ smtpConfigured: await authSmtpConfigured(), brand: await currentEmailBrand(), inviteConfigured: isInviteConfigured(), signupEmailConfigured: isSignupEmailConfigured() }), { action: "view" }),
];
export function authServer(extension = {}) {
    const { passwordReset, invite, signupEmail, emails, ...rest } = extension;
    configurePasswordReset(passwordReset ?? null);
    configureInvite(invite ?? null);
    configureSignupEmail(signupEmail ?? null);
    configureAuthEmails(emails ?? null);
    return defineIntegrationServer({
        id: AUTH_INTEGRATION_ID,
        tester: testAuth,
        ...rest,
        routes: [...(passwordReset ? PASSWORD_RESET_ROUTES : []), ...(invite ? INVITE_ROUTES : []), ...(invite || signupEmail ? AUTH_EMAILS_ROUTES : []), ...(rest.routes ?? [])],
    });
}
