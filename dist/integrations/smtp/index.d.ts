import { type IntegrationDefinition } from "../../core/definition";
/** Integração SMTP: envio de e-mails transacionais. */
export declare const SMTP_INTEGRATION_ID = "smtp";
export interface SmtpValues {
    host?: string;
    port: number;
    user?: string;
    from?: string;
    password?: string;
    [key: string]: unknown;
}
/** `fromPlaceholder`: exemplo do campo Remetente (ex.: `Opex <nao-responda@exemplo.com>`). */
export declare function smtpIntegration(options?: {
    fromPlaceholder?: string;
} & Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
