import { z } from "zod";
import type { PublicFieldDef } from "../../core/fields";
/**
 * "Esqueci minha senha" — parte PURA do módulo Autenticação: campos da aba, padrões de fábrica, a regra de
 * disponibilidade, os schemas (os mesmos nas rotas e nos formulários), os DTOs e o e-mail. Sem I/O.
 */
export declare const PASSWORD_RESET_TOKEN_INVALID_CODE = "RESET_TOKEN_INVALID";
export declare const PASSWORD_RESET_UNAVAILABLE_CODE = "RESET_UNAVAILABLE";
export declare const PASSWORD_RESET_TOKEN_INVALID_MESSAGE = "Este link expirou ou j\u00E1 foi usado. Pe\u00E7a um novo.";
export declare const PASSWORD_RESET_UNAVAILABLE_MESSAGE = "A recupera\u00E7\u00E3o de senha n\u00E3o est\u00E1 dispon\u00EDvel.";
export declare const PASSWORD_MISMATCH_MESSAGE = "As senhas n\u00E3o conferem.";
export declare const PASSWORD_RESET_MIN_LENGTH_DEFAULT = 8;
export declare const PASSWORD_RESET_MAX_LENGTH = 200;
/** Caminho das rotas públicas do fluxo, relativo à montagem da central (`/api/integrations/<caminho>`). */
export declare const PASSWORD_RESET_ROUTE_BASE = "auth/password-reset";
export declare const PASSWORD_RESET_DEFAULTS: {
    readonly passwordResetEnabled: true;
    readonly passwordResetTtlMinutes: 60;
    readonly passwordResetMaxPerEmailHour: 3;
    readonly passwordResetMaxPerIpHour: 20;
    readonly passwordResetEndSessions: true;
    readonly passwordResetEmailSubject: "Redefina sua senha";
    readonly passwordResetEmailBody: "Olá, {{nome}}.\n\nRecebemos um pedido para redefinir a sua senha em {{app}}. Use o link abaixo para criar uma senha nova:\n\n{{link}}\n\nO link vale por {{validade}} e só pode ser usado uma vez. Se você não pediu a redefinição, ignore este e-mail: a sua senha continua a mesma.";
    readonly passwordResetRequestTitle: "Esqueci minha senha";
    readonly passwordResetRequestDescription: "Informe o e-mail da sua conta. Enviaremos um link para você criar uma senha nova.";
    readonly passwordResetSentMessage: "Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha. Confira a caixa de entrada e o spam.";
    readonly passwordResetFormTitle: "Defina sua nova senha";
    readonly passwordResetFormDescription: "Escolha uma senha nova para entrar na sua conta.";
    readonly passwordResetSuccessMessage: "Senha redefinida. Entre com a nova senha.";
    readonly passwordResetInvalidMessage: "Este link expirou ou já foi usado. Peça um novo.";
};
export type PasswordResetValues = {
    -readonly [K in keyof typeof PASSWORD_RESET_DEFAULTS]: (typeof PASSWORD_RESET_DEFAULTS)[K] extends boolean ? boolean : (typeof PASSWORD_RESET_DEFAULTS)[K] extends number ? number : string;
};
/** Textos das telas públicas (vindos da configuração, com os padrões de fábrica). */
export interface PasswordResetTexts {
    requestTitle: string;
    requestDescription: string;
    sentMessage: string;
    formTitle: string;
    formDescription: string;
    successMessage: string;
    invalidMessage: string;
}
export type PasswordResetUnavailableReason = "disabled" | "email-password-off" | "smtp-missing";
/** O que as páginas públicas precisam (lido no servidor do app, nunca lança). */
export interface PasswordResetPublicSettings {
    available: boolean;
    reason: PasswordResetUnavailableReason | null;
    passwordMinLength: number;
    texts: PasswordResetTexts;
}
/** `GET /api/integrations/auth/password-reset/smtp` (aba do editor). */
export interface PasswordResetSmtpDto {
    configured: boolean;
}
export declare const PASSWORD_RESET_FIELDS: readonly PublicFieldDef[];
/** Campos de cada card da aba "Esqueci minha senha". */
export declare const PASSWORD_RESET_CARDS: {
    readonly recuperacao: readonly ["passwordResetEnabled", "passwordResetTtlMinutes", "passwordResetEndSessions"];
    readonly limites: readonly ["passwordResetMaxPerEmailHour", "passwordResetMaxPerIpHour"];
    readonly email: readonly ["passwordResetEmailSubject", "passwordResetEmailBody"];
    readonly textos: readonly ["passwordResetRequestTitle", "passwordResetRequestDescription", "passwordResetSentMessage", "passwordResetFormTitle", "passwordResetFormDescription", "passwordResetSuccessMessage", "passwordResetInvalidMessage"];
};
/** Valores da recuperação com os padrões de fábrica no que estiver vazio. */
export declare function resolvePasswordResetValues(values: Record<string, unknown>): PasswordResetValues;
export declare function passwordResetTexts(values: Record<string, unknown>): PasswordResetTexts;
/**
 * A recuperação funciona? Só ligada, com e-mail e senha efetivamente ligado e com o SMTP com host (sem host o envio
 * seria só simulado e ninguém receberia o link).
 */
export declare function passwordResetAvailability(input: {
    enabled: boolean;
    emailPasswordEnabled: boolean;
    smtpConfigured: boolean;
}): {
    available: boolean;
    reason: PasswordResetUnavailableReason | null;
};
export declare const PASSWORD_RESET_UNAVAILABLE_REASONS: Record<PasswordResetUnavailableReason, string>;
export declare const passwordResetEmailSchema: z.ZodString;
export declare const passwordResetRequestSchema: z.ZodObject<{
    email: z.ZodString;
}, z.core.$strip>;
export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>;
export declare const passwordResetVerifySchema: z.ZodObject<{
    token: z.ZodString;
}, z.core.$strip>;
/** Nova senha + confirmação (erro de divergência no campo de confirmação). */
export declare function passwordResetConfirmSchema(minLength?: number): z.ZodObject<{
    token: z.ZodString;
    senha: z.ZodString;
    confirmarSenha: z.ZodString;
}, z.core.$strip>;
export type PasswordResetConfirmInput = z.infer<ReturnType<typeof passwordResetConfirmSchema>>;
/** "60 minutos", "1 hora", "1 dia e 2 horas"… */
export declare function describeValidity(minutes: number): string;
export interface PasswordResetEmailVars {
    nome: string;
    link: string;
    validade: string;
    app: string;
}
/**
 * Assunto e HTML do e-mail: o texto configurado é escapado, cada bloco separado por linha em branco vira um parágrafo
 * e `{{link}}` vira um link clicável. Variável desconhecida fica como está.
 */
export declare function renderPasswordResetEmail(values: Record<string, unknown>, vars: PasswordResetEmailVars): {
    subject: string;
    html: string;
};
