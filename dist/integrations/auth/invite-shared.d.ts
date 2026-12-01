import { z } from "zod";
import type { PublicFieldDef } from "../../core/fields";
import { type EmailBrand } from "./email-layout";
/**
 * "Convite por e-mail" — parte PURA do módulo Autenticação: campos da aba, padrões de fábrica, a regra de
 * disponibilidade, os schemas (os mesmos nas rotas e no formulário), os DTOs e o e-mail. Sem I/O.
 * A conta convidada nasce no app sem senha; o link do convite (uso único) leva à tela onde a pessoa define a senha.
 */
export declare const INVITE_TOKEN_INVALID_CODE = "INVITE_TOKEN_INVALID";
export declare const INVITE_UNAVAILABLE_CODE = "INVITE_UNAVAILABLE";
export declare const INVITE_TOKEN_INVALID_MESSAGE = "Este convite expirou ou j\u00E1 foi usado. Pe\u00E7a um novo a quem administra o acesso.";
export declare const INVITE_UNAVAILABLE_MESSAGE = "O convite por e-mail n\u00E3o est\u00E1 dispon\u00EDvel.";
/** Caminho das rotas do fluxo, relativo à montagem da central (`/api/integrations/<caminho>`). */
export declare const INVITE_ROUTE_BASE = "auth/invite";
/** Validade do link: de 1 hora a 30 dias (padrão 7 dias). */
export declare const INVITE_TTL_MIN_HOURS = 1;
export declare const INVITE_TTL_MAX_HOURS = 720;
export declare const INVITE_DEFAULTS: {
    readonly inviteEnabled: true;
    readonly inviteTtlHours: 168;
    readonly inviteEmailSubject: "Você foi convidado para {{app}}";
    readonly inviteEmailBody: "Olá, {{nome}}.\n\n{{convidadoPor}} criou uma conta para você em {{app}} com o e-mail {{email}}. Para começar, defina a sua senha pelo botão abaixo ou pelo link:\n\n{{link}}\n\nO convite vale por {{validade}} e só pode ser usado uma vez. Se você não esperava este convite, ignore este e-mail.";
    readonly inviteEmailButton: "Definir minha senha";
    readonly inviteFormTitle: "Defina sua senha";
    readonly inviteFormDescription: "Escolha a senha que você vai usar para entrar.";
    readonly inviteSuccessMessage: "Senha definida. Entre com o seu e-mail e a nova senha.";
    readonly inviteInvalidMessage: "Este convite expirou ou já foi usado. Peça um novo a quem administra o acesso.";
};
export type InviteValues = {
    -readonly [K in keyof typeof INVITE_DEFAULTS]: (typeof INVITE_DEFAULTS)[K] extends boolean ? boolean : (typeof INVITE_DEFAULTS)[K] extends number ? number : string;
};
export interface InviteTexts {
    formTitle: string;
    formDescription: string;
    successMessage: string;
    invalidMessage: string;
}
export type InviteUnavailableReason = "disabled" | "email-password-off" | "smtp-missing";
/** O que a página pública do convite precisa (lido no servidor do app, nunca lança). */
export interface InvitePublicSettings {
    /** O link pode ser aceito (o envio de convites novos pode estar indisponível por outro motivo). */
    acceptable: boolean;
    passwordMinLength: number;
    texts: InviteTexts;
}
/** Situação do envio de convites (tela do app que cria contas e aba do editor). */
export interface InviteAvailability {
    available: boolean;
    reason: InviteUnavailableReason | null;
}
export declare const INVITE_FIELDS: readonly PublicFieldDef[];
/** Campos de cada card da aba "Convite por e-mail". */
export declare const INVITE_CARDS: {
    readonly convite: readonly ["inviteEnabled", "inviteTtlHours"];
    readonly email: readonly ["inviteEmailSubject", "inviteEmailBody", "inviteEmailButton"];
    readonly textos: readonly ["inviteFormTitle", "inviteFormDescription", "inviteSuccessMessage", "inviteInvalidMessage"];
};
/** Valores do convite com os padrões de fábrica no que estiver vazio. O texto do botão pode ficar vazio de propósito. */
export declare function resolveInviteValues(values: Record<string, unknown>): InviteValues;
export declare function inviteTexts(values: Record<string, unknown>): InviteTexts;
/** Convites podem sair? Só ligado, com e-mail e senha efetivamente ligado e com o SMTP com host. */
export declare function inviteAvailability(input: {
    enabled: boolean;
    emailPasswordEnabled: boolean;
    smtpConfigured: boolean;
}): InviteAvailability;
export declare const INVITE_UNAVAILABLE_REASONS: Record<InviteUnavailableReason, string>;
/** "7 dias", "36 horas"… */
export declare const describeInviteValidity: (ttlHours: number) => string;
export declare const inviteVerifySchema: z.ZodObject<{
    token: z.ZodString;
}, z.core.$strip>;
/** Senha + confirmação do convite (erro de divergência no campo de confirmação). */
export declare function inviteAcceptSchema(minLength?: number): z.ZodObject<{
    token: z.ZodString;
    senha: z.ZodString;
    confirmarSenha: z.ZodString;
}, z.core.$strip>;
export type InviteAcceptInput = z.infer<ReturnType<typeof inviteAcceptSchema>>;
export interface InviteEmailVars {
    nome: string;
    email: string;
    link: string;
    validade: string;
    app: string;
    convidadoPor: string;
}
/** Assunto e HTML do convite com a marca do app. */
export declare function renderInviteEmail(values: Record<string, unknown>, vars: InviteEmailVars, brand: EmailBrand): {
    subject: string;
    html: string;
};
/** Variáveis de exemplo da pré-visualização do editor. */
export declare function sampleInviteVars(appName: string, ttlHours: number): InviteEmailVars;
