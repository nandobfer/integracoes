import { IntegrationDefinition } from '../../core/definition.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/fields.js';

/** Integração SMTP: envio de e-mails transacionais. */
declare const SMTP_INTEGRATION_ID = "smtp";
interface SmtpValues {
    host?: string;
    port: number;
    user?: string;
    from?: string;
    password?: string;
    [key: string]: unknown;
}
/** `fromPlaceholder`: exemplo do campo Remetente (ex.: `Opex <nao-responda@exemplo.com>`). */
declare function smtpIntegration(options?: {
    fromPlaceholder?: string;
} & Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;

export { SMTP_INTEGRATION_ID, type SmtpValues, smtpIntegration };
