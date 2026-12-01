import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type AuthEmailsOptions } from "./auth-emails";
import { type InviteOptions } from "./invite";
import { type PasswordResetOptions } from "./password-reset";
import { type SignupEmailOptions } from "./signup-email";
export * from "./password-reset";
export * from "./invite";
export * from "./signup-email";
export { configureAuthEmails, currentEmailBrand, type AuthEmailsOptions } from "./auth-emails";
export { AuthInvite, INVITE_RETENTION_SECONDS, type IAuthInvite } from "./invite-model";
export { mongooseInviteStore, type InviteStore } from "./invite-store";
export { AuthPasswordReset, PASSWORD_RESET_RETENTION_SECONDS, type IAuthPasswordReset } from "./password-reset-model";
export { mongoosePasswordResetStore, type PasswordResetStore } from "./password-reset-store";
/**
 * Teste de conexão da Autenticação: os métodos efetivos, as durações da sessão e, com o Google ligado e configurado, o
 * documento OpenID e a troca de um código de teste no token endpoint (`invalid_client`/`unauthorized_client`
 * reprovam; `invalid_grant`/`redirect_uri_mismatch` provam as credenciais). Sem login real.
 */
export declare const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export declare const GOOGLE_OPENID_CONFIGURATION_URL = "https://accounts.google.com/.well-known/openid-configuration";
export declare const testAuth: IntegrationTester;
/** Rotas das abas de e-mail do editor (quem vê a Autenticação): SMTP, marca e o que o app ligou. */
export declare const AUTH_EMAILS_ROUTES: readonly IntegrationRoute[];
export interface AuthServerOptions extends Omit<IntegrationServerAdapter, "id" | "kind"> {
    /** Liga o "Esqueci minha senha" com a conta do app (sem isso, a recuperação fica indisponível). */
    passwordReset?: PasswordResetOptions;
    /** Liga o "Convite por e-mail" com a conta do app (sem isso, o convite fica indisponível). */
    invite?: InviteOptions;
    /** Liga a "Confirmação de cadastro" (sem isso, nenhum e-mail de confirmação sai). */
    signupEmail?: SignupEmailOptions;
    /** Nome do app e marca (Tema) dos e-mails de convite e confirmação. */
    emails?: AuthEmailsOptions;
}
export declare function authServer(extension?: AuthServerOptions): IntegrationServerAdapter;
