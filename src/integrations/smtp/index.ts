import { defineIntegration, type IntegrationDefinition } from "../../core/definition"

/** Integração SMTP: envio de e-mails transacionais. */

export const SMTP_INTEGRATION_ID = "smtp"

export interface SmtpValues {
    host?: string
    port: number
    user?: string
    from?: string
    password?: string
    [key: string]: unknown
}

/** `fromPlaceholder`: exemplo do campo Remetente (ex.: `Opex <nao-responda@exemplo.com>`). */
export function smtpIntegration(options: { fromPlaceholder?: string } & Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    const { fromPlaceholder = "App <nao-responda@exemplo.com>", ...overrides } = options
    return defineIntegration({
        id: SMTP_INTEGRATION_ID,
        name: "SMTP",
        description: "Envio de e-mails transacionais",
        defaultEnvironment: "interno",
        streamsDebugOverPusher: true,
        publicFields: [
            { key: "host", label: "Host", kind: "text", required: true },
            { key: "port", label: "Porta", kind: "number", defaultValue: 587, min: 1, max: 65535, required: true },
            { key: "user", label: "Usuário", kind: "text" },
            { key: "from", label: "Remetente", kind: "text", placeholder: fromPlaceholder },
        ],
        secretFields: [{ key: "password", label: "Senha" }],
        ...overrides,
    })
}
