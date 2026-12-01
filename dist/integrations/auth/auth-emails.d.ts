import { type EmailBrand } from "./email-layout";
import { type AuthValues } from "./index";
/**
 * Peças de servidor comuns aos e-mails da Autenticação (convite e confirmação de cadastro): a marca do app (o app
 * injeta, lendo do Tema), a situação do SMTP, a configuração efetiva e a rota de situação das abas do editor.
 */
export interface AuthEmailsOptions {
    /** Nome do app nos e-mails (`{{app}}`) e no cabeçalho sem logo. */
    appName?: string;
    /** Marca dos e-mails (cor primária e logo do Tema). Falha cai na marca neutra, só com o nome do app. */
    brand?: () => Promise<Partial<EmailBrand>>;
}
export declare function configureAuthEmails(options: AuthEmailsOptions | null): void;
export declare const authEmailsLog: () => import("../../server").ScopedLogger;
export declare const sha256: (value: string) => string;
export declare const newToken: () => string;
export declare const authEmailsAppName: () => string;
/** Marca dos e-mails. Nunca lança. */
export declare function currentEmailBrand(): Promise<EmailBrand>;
/** O SMTP da central tem host? Nunca lança. */
export declare function smtpConfigured(): Promise<boolean>;
/** Configuração da Autenticação e se a entrada por e-mail e senha está efetivamente ligada. */
export declare function readAuthConfig(): Promise<{
    raw: AuthValues;
    emailPassword: boolean;
    google: boolean;
}>;
