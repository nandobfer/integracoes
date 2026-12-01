import { createHash, randomBytes } from "node:crypto"
import { getIntegrationConfig } from "../../server/config"
import { loggerFor } from "../../server/services"
import { getSmtpConfig } from "../smtp/mailer"
import { resolveEmailBrand, type EmailBrand } from "./email-layout"
import { AUTH_INTEGRATION_ID, effectiveSignInMethods, type AuthValues } from "./index"

/**
 * Peças de servidor comuns aos e-mails da Autenticação (convite e confirmação de cadastro): a marca do app (o app
 * injeta, lendo do Tema), a situação do SMTP, a configuração efetiva e a rota de situação das abas do editor.
 */

export interface AuthEmailsOptions {
    /** Nome do app nos e-mails (`{{app}}`) e no cabeçalho sem logo. */
    appName?: string
    /** Marca dos e-mails (cor primária e logo do Tema). Falha cai na marca neutra, só com o nome do app. */
    brand?: () => Promise<Partial<EmailBrand>>
}

let configured: AuthEmailsOptions = {}

export function configureAuthEmails(options: AuthEmailsOptions | null): void {
    configured = options ?? {}
}

export const authEmailsLog = () => loggerFor({ integrationId: AUTH_INTEGRATION_ID, source: "auth-emails" })
export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex")
export const newToken = (): string => randomBytes(32).toString("base64url")

export const authEmailsAppName = (): string => configured.appName ?? ""

/** Marca dos e-mails. Nunca lança. */
export async function currentEmailBrand(): Promise<EmailBrand> {
    const appName = authEmailsAppName()
    if (!configured.brand) return resolveEmailBrand(null, appName)
    try {
        return resolveEmailBrand(await configured.brand(), appName)
    } catch (error) {
        authEmailsLog().warn({ err: error instanceof Error ? error.message : String(error) }, "[auth] Marca dos e-mails indisponível; usando a neutra")
        return resolveEmailBrand(null, appName)
    }
}

/** O SMTP da central tem host? Nunca lança. */
export async function smtpConfigured(): Promise<boolean> {
    try {
        return !(await getSmtpConfig()).mock
    } catch {
        return false
    }
}

/** Configuração da Autenticação e se a entrada por e-mail e senha está efetivamente ligada. */
export async function readAuthConfig(): Promise<{ raw: AuthValues; emailPassword: boolean; google: boolean }> {
    const raw = await getIntegrationConfig<AuthValues>(AUTH_INTEGRATION_ID)
    const googleConfigured = Boolean(raw.clientId?.trim() && raw.clientSecret?.trim())
    const methods = effectiveSignInMethods({ emailPasswordEnabled: raw.emailPasswordEnabled, googleEnabled: raw.googleEnabled, googleConfigured })
    return { raw, emailPassword: methods.emailPassword, google: methods.google }
}
