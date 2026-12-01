import { type SignupEmailAvailability } from "./signup-email-shared";
/**
 * "Confirmação de cadastro" no servidor: o app chama `sendSignupConfirmation` depois de criar a conta (autocadastro,
 * primeiro login com Google ou criação pela administração com senha). Sem token: o link leva à tela de entrada. Nunca
 * lança: devolve se o e-mail saiu ou o motivo, para quem chamou mostrar no canal que o dono acompanha.
 */
export interface SignupEmailOptions {
    /** Endereço da tela de entrada (`{{link}}` e botão). Nunca do `Host` da requisição. */
    signInUrl: string;
    /** Entidade da auditoria (padrão `Usuario`). */
    auditEntity?: string;
}
export declare const SIGNUP_EMAIL_AUDIT_ACTION = "ENVIAR_CONFIRMACAO_CADASTRO";
export declare function configureSignupEmail(options: SignupEmailOptions | null): void;
/** O app ligou a confirmação de cadastro (`authServer({ signupEmail })`)? */
export declare const isSignupEmailConfigured: () => boolean;
/** O e-mail de confirmação pode sair agora? Nunca lança. */
export declare function getSignupEmailAvailability(): Promise<SignupEmailAvailability>;
export declare const signupEmailUnavailableMessage: (reason: SignupEmailAvailability["reason"]) => string | null;
export type SendSignupConfirmationResult = {
    sent: true;
} | {
    sent: false;
    reason: string;
};
export declare function sendSignupConfirmation(input: {
    accountId: string;
    name: string;
    email: string;
    actorId?: string | null;
}): Promise<SendSignupConfirmationResult>;
