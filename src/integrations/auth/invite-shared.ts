import { z } from "zod"
import type { PublicFieldDef } from "../../core/fields"
import { renderBrandedEmail, type EmailBrand } from "./email-layout"
import { describeValidity, PASSWORD_MISMATCH_MESSAGE, PASSWORD_RESET_MAX_LENGTH, PASSWORD_RESET_MIN_LENGTH_DEFAULT } from "./password-reset-shared"

/**
 * "Convite por e-mail" — parte PURA do módulo Autenticação: campos da aba, padrões de fábrica, a regra de
 * disponibilidade, os schemas (os mesmos nas rotas e no formulário), os DTOs e o e-mail. Sem I/O.
 * A conta convidada nasce no app sem senha; o link do convite (uso único) leva à tela onde a pessoa define a senha.
 */

export const INVITE_TOKEN_INVALID_CODE = "INVITE_TOKEN_INVALID"
export const INVITE_UNAVAILABLE_CODE = "INVITE_UNAVAILABLE"
export const INVITE_TOKEN_INVALID_MESSAGE = "Este convite expirou ou já foi usado. Peça um novo a quem administra o acesso."
export const INVITE_UNAVAILABLE_MESSAGE = "O convite por e-mail não está disponível."

/** Caminho das rotas do fluxo, relativo à montagem da central (`/api/integrations/<caminho>`). */
export const INVITE_ROUTE_BASE = "auth/invite"

/** Validade do link: de 1 hora a 30 dias (padrão 7 dias). */
export const INVITE_TTL_MIN_HOURS = 1
export const INVITE_TTL_MAX_HOURS = 720

export const INVITE_DEFAULTS = {
    inviteEnabled: true,
    inviteTtlHours: 168,
    inviteEmailSubject: "Você foi convidado para {{app}}",
    inviteEmailBody:
        "Olá, {{nome}}.\n\n{{convidadoPor}} criou uma conta para você em {{app}} com o e-mail {{email}}. Para começar, defina a sua senha pelo botão abaixo ou pelo link:\n\n{{link}}\n\nO convite vale por {{validade}} e só pode ser usado uma vez. Se você não esperava este convite, ignore este e-mail.",
    inviteEmailButton: "Definir minha senha",
    inviteFormTitle: "Defina sua senha",
    inviteFormDescription: "Escolha a senha que você vai usar para entrar.",
    inviteSuccessMessage: "Senha definida. Entre com o seu e-mail e a nova senha.",
    inviteInvalidMessage: INVITE_TOKEN_INVALID_MESSAGE,
} as const

export type InviteValues = { -readonly [K in keyof typeof INVITE_DEFAULTS]: (typeof INVITE_DEFAULTS)[K] extends boolean ? boolean : (typeof INVITE_DEFAULTS)[K] extends number ? number : string }

export interface InviteTexts {
    formTitle: string
    formDescription: string
    successMessage: string
    invalidMessage: string
}

export type InviteUnavailableReason = "disabled" | "email-password-off" | "smtp-missing"

/** O que a página pública do convite precisa (lido no servidor do app, nunca lança). */
export interface InvitePublicSettings {
    /** O link pode ser aceito (o envio de convites novos pode estar indisponível por outro motivo). */
    acceptable: boolean
    passwordMinLength: number
    texts: InviteTexts
}

/** Situação do envio de convites (tela do app que cria contas e aba do editor). */
export interface InviteAvailability {
    available: boolean
    reason: InviteUnavailableReason | null
}

export const INVITE_FIELDS: readonly PublicFieldDef[] = [
    {
        key: "inviteEnabled",
        label: "Convite por e-mail",
        description: "Ligado, a conta criada sem senha recebe por e-mail um link para a pessoa definir a própria senha",
        kind: "boolean",
        defaultValue: INVITE_DEFAULTS.inviteEnabled,
    },
    {
        key: "inviteTtlHours",
        label: "Validade do convite",
        description: "Por quanto tempo o link do convite vale. Cada link só pode ser usado uma vez; reenviar invalida o anterior",
        kind: "number",
        unit: "horas",
        defaultValue: INVITE_DEFAULTS.inviteTtlHours,
        min: INVITE_TTL_MIN_HOURS,
        max: INVITE_TTL_MAX_HOURS,
        required: true,
    },
    { key: "inviteEmailSubject", label: "Assunto do e-mail", description: "Variáveis: {{nome}}, {{email}}, {{app}} e {{convidadoPor}}", kind: "text", defaultValue: INVITE_DEFAULTS.inviteEmailSubject, required: true },
    {
        key: "inviteEmailBody",
        label: "Corpo do e-mail",
        description: "Variáveis: {{nome}}, {{email}}, {{link}}, {{validade}}, {{app}} e {{convidadoPor}}. Linha em branco separa parágrafos",
        kind: "textarea",
        defaultValue: INVITE_DEFAULTS.inviteEmailBody,
        required: true,
    },
    { key: "inviteEmailButton", label: "Texto do botão", description: "Botão na cor primária do Tema que abre o link. Vazio, o e-mail fica só com o link no texto", kind: "text", defaultValue: INVITE_DEFAULTS.inviteEmailButton },
    { key: "inviteFormTitle", label: "Título da tela do convite", kind: "text", defaultValue: INVITE_DEFAULTS.inviteFormTitle, required: true },
    { key: "inviteFormDescription", label: "Instrução da tela do convite", kind: "textarea", defaultValue: INVITE_DEFAULTS.inviteFormDescription },
    { key: "inviteSuccessMessage", label: "Mensagem de senha definida", kind: "text", defaultValue: INVITE_DEFAULTS.inviteSuccessMessage, required: true },
    { key: "inviteInvalidMessage", label: "Mensagem de convite inválido", kind: "text", defaultValue: INVITE_DEFAULTS.inviteInvalidMessage, required: true },
]

/** Campos de cada card da aba "Convite por e-mail". */
export const INVITE_CARDS = {
    convite: ["inviteEnabled", "inviteTtlHours"],
    email: ["inviteEmailSubject", "inviteEmailBody", "inviteEmailButton"],
    textos: ["inviteFormTitle", "inviteFormDescription", "inviteSuccessMessage", "inviteInvalidMessage"],
} as const

const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value.trim() : fallback)

function hours(value: unknown): number {
    if (typeof value !== "number" || !Number.isFinite(value)) return INVITE_DEFAULTS.inviteTtlHours
    return Math.min(INVITE_TTL_MAX_HOURS, Math.max(INVITE_TTL_MIN_HOURS, Math.round(value)))
}

/** Valores do convite com os padrões de fábrica no que estiver vazio. O texto do botão pode ficar vazio de propósito. */
export function resolveInviteValues(values: Record<string, unknown>): InviteValues {
    const d = INVITE_DEFAULTS
    return {
        inviteEnabled: values.inviteEnabled !== false,
        inviteTtlHours: hours(values.inviteTtlHours),
        inviteEmailSubject: text(values.inviteEmailSubject, d.inviteEmailSubject),
        inviteEmailBody: text(values.inviteEmailBody, d.inviteEmailBody),
        inviteEmailButton: typeof values.inviteEmailButton === "string" ? values.inviteEmailButton.trim() : d.inviteEmailButton,
        inviteFormTitle: text(values.inviteFormTitle, d.inviteFormTitle),
        inviteFormDescription: text(values.inviteFormDescription, d.inviteFormDescription),
        inviteSuccessMessage: text(values.inviteSuccessMessage, d.inviteSuccessMessage),
        inviteInvalidMessage: text(values.inviteInvalidMessage, d.inviteInvalidMessage),
    }
}

export function inviteTexts(values: Record<string, unknown>): InviteTexts {
    const v = resolveInviteValues(values)
    return { formTitle: v.inviteFormTitle, formDescription: v.inviteFormDescription, successMessage: v.inviteSuccessMessage, invalidMessage: v.inviteInvalidMessage }
}

/** Convites podem sair? Só ligado, com e-mail e senha efetivamente ligado e com o SMTP com host. */
export function inviteAvailability(input: { enabled: boolean; emailPasswordEnabled: boolean; smtpConfigured: boolean }): InviteAvailability {
    if (!input.enabled) return { available: false, reason: "disabled" }
    if (!input.emailPasswordEnabled) return { available: false, reason: "email-password-off" }
    if (!input.smtpConfigured) return { available: false, reason: "smtp-missing" }
    return { available: true, reason: null }
}

export const INVITE_UNAVAILABLE_REASONS: Record<InviteUnavailableReason, string> = {
    disabled: "O convite por e-mail está desligado em Integrações › Autenticação.",
    "email-password-off": "A entrada com e-mail e senha está desligada em Integrações › Autenticação: não há senha para definir.",
    "smtp-missing": "A integração SMTP não tem host configurado: o e-mail do convite não seria enviado.",
}

/** "7 dias", "36 horas"… */
export const describeInviteValidity = (ttlHours: number): string => describeValidity(ttlHours * 60)

const tokenSchema = z.string({ error: INVITE_TOKEN_INVALID_MESSAGE }).trim().min(16, INVITE_TOKEN_INVALID_MESSAGE).max(200, INVITE_TOKEN_INVALID_MESSAGE)

export const inviteVerifySchema = z.object({ token: tokenSchema })

/** Senha + confirmação do convite (erro de divergência no campo de confirmação). */
export function inviteAcceptSchema(minLength: number = PASSWORD_RESET_MIN_LENGTH_DEFAULT) {
    return z
        .object({
            token: tokenSchema,
            senha: z.string({ error: "Informe a senha." }).min(minLength, `A senha precisa ter no mínimo ${minLength} caracteres`).max(PASSWORD_RESET_MAX_LENGTH, "Senha longa demais"),
            confirmarSenha: z.string({ error: "Confirme a senha." }),
        })
        .refine((value) => value.senha === value.confirmarSenha, { message: PASSWORD_MISMATCH_MESSAGE, path: ["confirmarSenha"] })
}
export type InviteAcceptInput = z.infer<ReturnType<typeof inviteAcceptSchema>>

export interface InviteEmailVars {
    nome: string
    email: string
    link: string
    validade: string
    app: string
    convidadoPor: string
}

/** Assunto e HTML do convite com a marca do app. */
export function renderInviteEmail(values: Record<string, unknown>, vars: InviteEmailVars, brand: EmailBrand): { subject: string; html: string } {
    const v = resolveInviteValues(values)
    const { link, ...textVars } = vars
    return renderBrandedEmail({ brand, subject: v.inviteEmailSubject, body: v.inviteEmailBody, buttonText: v.inviteEmailButton, link, vars: textVars })
}

/** Variáveis de exemplo da pré-visualização do editor. */
export function sampleInviteVars(appName: string, ttlHours: number): InviteEmailVars {
    return { nome: "Maria Silva", email: "maria@exemplo.com", link: "https://exemplo.com/convite?token=exemplo", validade: describeInviteValidity(ttlHours), app: appName || "o app", convidadoPor: "Ana Souza" }
}
