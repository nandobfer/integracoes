import { recordAudit } from "../../server/services.js";
import { sendEmail } from "../smtp/mailer.js";
import { authEmailsAppName, authEmailsLog, currentEmailBrand, readAuthConfig, smtpConfigured } from "./auth-emails.js";
import { maskEmail } from "./password-reset.js";
import { SIGNUP_EMAIL_UNAVAILABLE_REASONS, renderSignupEmail, resolveSignupEmailValues, signupEmailAvailability } from "./signup-email-shared.js";
export const SIGNUP_EMAIL_AUDIT_ACTION = "ENVIAR_CONFIRMACAO_CADASTRO";
let configured = null;
export function configureSignupEmail(options) {
    configured = options;
}
/** O app ligou a confirmação de cadastro (`authServer({ signupEmail })`)? */
export const isSignupEmailConfigured = () => configured !== null;
/** O e-mail de confirmação pode sair agora? Nunca lança. */
export async function getSignupEmailAvailability() {
    if (!configured)
        return { available: false, reason: "disabled" };
    try {
        const { raw } = await readAuthConfig();
        return signupEmailAvailability({ enabled: resolveSignupEmailValues(raw).signupEmailEnabled, smtpConfigured: await smtpConfigured() });
    }
    catch (error) {
        authEmailsLog().error({ err: error instanceof Error ? error.message : String(error) }, "[auth] Configuração da confirmação de cadastro indisponível");
        return { available: false, reason: "disabled" };
    }
}
export const signupEmailUnavailableMessage = (reason) => (reason ? SIGNUP_EMAIL_UNAVAILABLE_REASONS[reason] : null);
export async function sendSignupConfirmation(input) {
    const availability = await getSignupEmailAvailability();
    if (!availability.available || !configured)
        return { sent: false, reason: signupEmailUnavailableMessage(availability.reason) ?? SIGNUP_EMAIL_UNAVAILABLE_REASONS.disabled };
    const { raw } = await readAuthConfig();
    const message = renderSignupEmail(raw, { nome: input.name, email: input.email, link: configured.signInUrl, app: authEmailsAppName() }, await currentEmailBrand());
    try {
        await sendEmail(input.email, message.subject, message.html);
    }
    catch (error) {
        authEmailsLog().error({ accountId: input.accountId, email: maskEmail(input.email), err: error instanceof Error ? error.message : String(error) }, "[auth] Falha ao enviar a confirmação de cadastro");
        return { sent: false, reason: "O servidor de e-mail (SMTP) recusou ou não respondeu ao envio da confirmação de cadastro. Confira a integração SMTP." };
    }
    await recordAudit({ userId: input.actorId ?? input.accountId, entidade: configured.auditEntity ?? "Usuario", entidadeId: input.accountId, acao: SIGNUP_EMAIL_AUDIT_ACTION, depois: { enviado: true } });
    authEmailsLog().info({ accountId: input.accountId, email: maskEmail(input.email) }, "[auth] Confirmação de cadastro enviada");
    return { sent: true };
}
