import type { PublicFieldDef } from "../../core/fields";
import { type EmailBrand } from "./email-layout";
/**
 * "Confirmação de cadastro" — parte PURA do módulo Autenticação: o e-mail que avisa a pessoa de que a conta foi criada
 * (autocadastro, primeiro login com Google ou conta criada pela administração com senha). Sem link de uso único:
 * o botão leva à tela de entrada. Campos da aba, padrões de fábrica, disponibilidade e o e-mail. Sem I/O.
 */
export declare const SIGNUP_EMAIL_DEFAULTS: {
    readonly signupEmailEnabled: true;
    readonly signupEmailSubject: "Seu cadastro em {{app}} está confirmado";
    readonly signupEmailBody: "Olá, {{nome}}.\n\nSua conta em {{app}} foi criada com o e-mail {{email}}. Para entrar, use o botão abaixo ou o link:\n\n{{link}}\n\nSe você não reconhece este cadastro, responda a este e-mail.";
    readonly signupEmailButton: "Entrar";
};
export type SignupEmailValues = {
    -readonly [K in keyof typeof SIGNUP_EMAIL_DEFAULTS]: (typeof SIGNUP_EMAIL_DEFAULTS)[K] extends boolean ? boolean : string;
};
export type SignupEmailUnavailableReason = "disabled" | "smtp-missing";
export interface SignupEmailAvailability {
    available: boolean;
    reason: SignupEmailUnavailableReason | null;
}
export declare const SIGNUP_EMAIL_FIELDS: readonly PublicFieldDef[];
/** Campos de cada card da aba "Confirmação de cadastro". */
export declare const SIGNUP_EMAIL_CARDS: {
    readonly confirmacao: readonly ["signupEmailEnabled"];
    readonly email: readonly ["signupEmailSubject", "signupEmailBody", "signupEmailButton"];
};
export declare function resolveSignupEmailValues(values: Record<string, unknown>): SignupEmailValues;
export declare function signupEmailAvailability(input: {
    enabled: boolean;
    smtpConfigured: boolean;
}): SignupEmailAvailability;
export declare const SIGNUP_EMAIL_UNAVAILABLE_REASONS: Record<SignupEmailUnavailableReason, string>;
export interface SignupEmailVars {
    nome: string;
    email: string;
    link: string;
    app: string;
}
export declare function renderSignupEmail(values: Record<string, unknown>, vars: SignupEmailVars, brand: EmailBrand): {
    subject: string;
    html: string;
};
export declare function sampleSignupEmailVars(appName: string): SignupEmailVars;
