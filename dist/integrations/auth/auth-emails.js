import { createHash, randomBytes } from "node:crypto";
import { getIntegrationConfig } from "../../server/config.js";
import { loggerFor } from "../../server/services.js";
import { getSmtpConfig } from "../smtp/mailer.js";
import { resolveEmailBrand } from "./email-layout.js";
import { AUTH_INTEGRATION_ID, effectiveSignInMethods } from "./index.js";
let configured = {};
export function configureAuthEmails(options) {
    configured = options ?? {};
}
export const authEmailsLog = () => loggerFor({ integrationId: AUTH_INTEGRATION_ID, source: "auth-emails" });
export const sha256 = (value) => createHash("sha256").update(value).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export const authEmailsAppName = () => configured.appName ?? "";
/** Marca dos e-mails. Nunca lança. */
export async function currentEmailBrand() {
    const appName = authEmailsAppName();
    if (!configured.brand)
        return resolveEmailBrand(null, appName);
    try {
        return resolveEmailBrand(await configured.brand(), appName);
    }
    catch (error) {
        authEmailsLog().warn({ err: error instanceof Error ? error.message : String(error) }, "[auth] Marca dos e-mails indisponível; usando a neutra");
        return resolveEmailBrand(null, appName);
    }
}
/** O SMTP da central tem host? Nunca lança. */
export async function smtpConfigured() {
    try {
        return !(await getSmtpConfig()).mock;
    }
    catch {
        return false;
    }
}
/** Configuração da Autenticação e se a entrada por e-mail e senha está efetivamente ligada. */
export async function readAuthConfig() {
    const raw = await getIntegrationConfig(AUTH_INTEGRATION_ID);
    const googleConfigured = Boolean(raw.clientId?.trim() && raw.clientSecret?.trim());
    const methods = effectiveSignInMethods({ emailPasswordEnabled: raw.emailPasswordEnabled, googleEnabled: raw.googleEnabled, googleConfigured });
    return { raw, emailPassword: methods.emailPassword, google: methods.google };
}
