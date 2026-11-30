import { z } from "zod"
import type { PublicFieldDef } from "../../core/fields"

/**
 * "Esqueci minha senha" — parte PURA do módulo Autenticação: campos da aba, padrões de fábrica, a regra de
 * disponibilidade, os schemas (os mesmos nas rotas e nos formulários), os DTOs e o e-mail. Sem I/O.
 */

export const PASSWORD_RESET_TOKEN_INVALID_CODE = "RESET_TOKEN_INVALID"
export const PASSWORD_RESET_UNAVAILABLE_CODE = "RESET_UNAVAILABLE"
export const PASSWORD_RESET_TOKEN_INVALID_MESSAGE = "Este link expirou ou já foi usado. Peça um novo."
export const PASSWORD_RESET_UNAVAILABLE_MESSAGE = "A recuperação de senha não está disponível."
export const PASSWORD_MISMATCH_MESSAGE = "As senhas não conferem."
export const PASSWORD_RESET_MIN_LENGTH_DEFAULT = 8
export const PASSWORD_RESET_MAX_LENGTH = 200

/** Caminho das rotas públicas do fluxo, relativo à montagem da central (`/api/integrations/<caminho>`). */
export const PASSWORD_RESET_ROUTE_BASE = "auth/password-reset"

export const PASSWORD_RESET_DEFAULTS = {
    passwordResetEnabled: true,
    passwordResetTtlMinutes: 60,
    passwordResetMaxPerEmailHour: 3,
    passwordResetMaxPerIpHour: 20,
    passwordResetEndSessions: true,
    passwordResetEmailSubject: "Redefina sua senha",
    passwordResetEmailBody:
        "Olá, {{nome}}.\n\nRecebemos um pedido para redefinir a sua senha em {{app}}. Use o link abaixo para criar uma senha nova:\n\n{{link}}\n\nO link vale por {{validade}} e só pode ser usado uma vez. Se você não pediu a redefinição, ignore este e-mail: a sua senha continua a mesma.",
    passwordResetRequestTitle: "Esqueci minha senha",
    passwordResetRequestDescription: "Informe o e-mail da sua conta. Enviaremos um link para você criar uma senha nova.",
    passwordResetSentMessage: "Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha. Confira a caixa de entrada e o spam.",
    passwordResetFormTitle: "Defina sua nova senha",
    passwordResetFormDescription: "Escolha uma senha nova para entrar na sua conta.",
    passwordResetSuccessMessage: "Senha redefinida. Entre com a nova senha.",
    passwordResetInvalidMessage: PASSWORD_RESET_TOKEN_INVALID_MESSAGE,
} as const

export type PasswordResetValues = { -readonly [K in keyof typeof PASSWORD_RESET_DEFAULTS]: (typeof PASSWORD_RESET_DEFAULTS)[K] extends boolean ? boolean : (typeof PASSWORD_RESET_DEFAULTS)[K] extends number ? number : string }

/** Textos das telas públicas (vindos da configuração, com os padrões de fábrica). */
export interface PasswordResetTexts {
    requestTitle: string
    requestDescription: string
    sentMessage: string
    formTitle: string
    formDescription: string
    successMessage: string
    invalidMessage: string
}

export type PasswordResetUnavailableReason = "disabled" | "email-password-off" | "smtp-missing"

/** O que as páginas públicas precisam (lido no servidor do app, nunca lança). */
export interface PasswordResetPublicSettings {
    available: boolean
    reason: PasswordResetUnavailableReason | null
    passwordMinLength: number
    texts: PasswordResetTexts
}

/** `GET /api/integrations/auth/password-reset/smtp` (aba do editor). */
export interface PasswordResetSmtpDto {
    configured: boolean
}

export const PASSWORD_RESET_FIELDS: readonly PublicFieldDef[] = [
    {
        key: "passwordResetEnabled",
        label: "Recuperação de senha",
        description: 'Ligada, a tela de entrada mostra "Esqueci minha senha" e quem esqueceu a senha recebe um link por e-mail',
        kind: "boolean",
        defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetEnabled,
    },
    {
        key: "passwordResetTtlMinutes",
        label: "Validade do link",
        description: "Por quanto tempo o link do e-mail vale. Cada link só pode ser usado uma vez",
        kind: "number",
        unit: "minutos",
        defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetTtlMinutes,
        min: 5,
        max: 1440,
        required: true,
    },
    {
        key: "passwordResetEndSessions",
        label: "Encerrar as sessões abertas",
        description: "Ao redefinir a senha, as sessões abertas da conta em outros aparelhos caem",
        kind: "boolean",
        defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetEndSessions,
    },
    {
        key: "passwordResetMaxPerEmailHour",
        label: "Pedidos por e-mail a cada hora",
        description: "Acima do limite, a tela responde igual, mas nenhum e-mail sai",
        kind: "number",
        defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetMaxPerEmailHour,
        min: 1,
        max: 20,
        required: true,
    },
    {
        key: "passwordResetMaxPerIpHour",
        label: "Pedidos por IP a cada hora",
        description: "Conta todos os pedidos do mesmo endereço, inclusive de e-mails não cadastrados",
        kind: "number",
        defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetMaxPerIpHour,
        min: 1,
        max: 500,
        required: true,
    },
    { key: "passwordResetEmailSubject", label: "Assunto do e-mail", kind: "text", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetEmailSubject, required: true },
    {
        key: "passwordResetEmailBody",
        label: "Corpo do e-mail",
        description: "Variáveis: {{nome}}, {{link}}, {{validade}} e {{app}}. Linha em branco separa parágrafos",
        kind: "textarea",
        defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetEmailBody,
        required: true,
    },
    { key: "passwordResetRequestTitle", label: "Título da tela de pedido", kind: "text", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetRequestTitle, required: true },
    { key: "passwordResetRequestDescription", label: "Instrução da tela de pedido", kind: "textarea", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetRequestDescription },
    { key: "passwordResetSentMessage", label: "Mensagem depois do pedido", description: "A mesma para qualquer e-mail, cadastrado ou não", kind: "textarea", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetSentMessage, required: true },
    { key: "passwordResetFormTitle", label: "Título da tela de nova senha", kind: "text", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetFormTitle, required: true },
    { key: "passwordResetFormDescription", label: "Instrução da tela de nova senha", kind: "textarea", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetFormDescription },
    { key: "passwordResetSuccessMessage", label: "Mensagem de senha redefinida", kind: "text", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetSuccessMessage, required: true },
    { key: "passwordResetInvalidMessage", label: "Mensagem de link inválido", kind: "text", defaultValue: PASSWORD_RESET_DEFAULTS.passwordResetInvalidMessage, required: true },
]

/** Campos de cada card da aba "Esqueci minha senha". */
export const PASSWORD_RESET_CARDS = {
    recuperacao: ["passwordResetEnabled", "passwordResetTtlMinutes", "passwordResetEndSessions"],
    limites: ["passwordResetMaxPerEmailHour", "passwordResetMaxPerIpHour"],
    email: ["passwordResetEmailSubject", "passwordResetEmailBody"],
    textos: [
        "passwordResetRequestTitle",
        "passwordResetRequestDescription",
        "passwordResetSentMessage",
        "passwordResetFormTitle",
        "passwordResetFormDescription",
        "passwordResetSuccessMessage",
        "passwordResetInvalidMessage",
    ],
} as const

const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value.trim() : fallback)
const positive = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback)

/** Valores da recuperação com os padrões de fábrica no que estiver vazio. */
export function resolvePasswordResetValues(values: Record<string, unknown>): PasswordResetValues {
    const d = PASSWORD_RESET_DEFAULTS
    return {
        passwordResetEnabled: values.passwordResetEnabled !== false,
        passwordResetTtlMinutes: positive(values.passwordResetTtlMinutes, d.passwordResetTtlMinutes),
        passwordResetMaxPerEmailHour: positive(values.passwordResetMaxPerEmailHour, d.passwordResetMaxPerEmailHour),
        passwordResetMaxPerIpHour: positive(values.passwordResetMaxPerIpHour, d.passwordResetMaxPerIpHour),
        passwordResetEndSessions: values.passwordResetEndSessions !== false,
        passwordResetEmailSubject: text(values.passwordResetEmailSubject, d.passwordResetEmailSubject),
        passwordResetEmailBody: text(values.passwordResetEmailBody, d.passwordResetEmailBody),
        passwordResetRequestTitle: text(values.passwordResetRequestTitle, d.passwordResetRequestTitle),
        passwordResetRequestDescription: text(values.passwordResetRequestDescription, d.passwordResetRequestDescription),
        passwordResetSentMessage: text(values.passwordResetSentMessage, d.passwordResetSentMessage),
        passwordResetFormTitle: text(values.passwordResetFormTitle, d.passwordResetFormTitle),
        passwordResetFormDescription: text(values.passwordResetFormDescription, d.passwordResetFormDescription),
        passwordResetSuccessMessage: text(values.passwordResetSuccessMessage, d.passwordResetSuccessMessage),
        passwordResetInvalidMessage: text(values.passwordResetInvalidMessage, d.passwordResetInvalidMessage),
    }
}

export function passwordResetTexts(values: Record<string, unknown>): PasswordResetTexts {
    const v = resolvePasswordResetValues(values)
    return {
        requestTitle: v.passwordResetRequestTitle,
        requestDescription: v.passwordResetRequestDescription,
        sentMessage: v.passwordResetSentMessage,
        formTitle: v.passwordResetFormTitle,
        formDescription: v.passwordResetFormDescription,
        successMessage: v.passwordResetSuccessMessage,
        invalidMessage: v.passwordResetInvalidMessage,
    }
}

/**
 * A recuperação funciona? Só ligada, com e-mail e senha efetivamente ligado e com o SMTP com host (sem host o envio
 * seria só simulado e ninguém receberia o link).
 */
export function passwordResetAvailability(input: { enabled: boolean; emailPasswordEnabled: boolean; smtpConfigured: boolean }): { available: boolean; reason: PasswordResetUnavailableReason | null } {
    if (!input.enabled) return { available: false, reason: "disabled" }
    if (!input.emailPasswordEnabled) return { available: false, reason: "email-password-off" }
    if (!input.smtpConfigured) return { available: false, reason: "smtp-missing" }
    return { available: true, reason: null }
}

export const PASSWORD_RESET_UNAVAILABLE_REASONS: Record<PasswordResetUnavailableReason, string> = {
    disabled: "A recuperação de senha está desligada.",
    "email-password-off": "A entrada com e-mail e senha está desligada na aba Geral: não há senha para recuperar.",
    "smtp-missing": "A integração SMTP não tem host configurado: o e-mail com o link não seria enviado.",
}

export const passwordResetEmailSchema = z.string({ error: "Informe o e-mail." }).trim().toLowerCase().min(1, "Informe o e-mail.").email("E-mail inválido").max(254, "E-mail inválido")

export const passwordResetRequestSchema = z.object({ email: passwordResetEmailSchema })
export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>

const tokenSchema = z.string({ error: PASSWORD_RESET_TOKEN_INVALID_MESSAGE }).trim().min(16, PASSWORD_RESET_TOKEN_INVALID_MESSAGE).max(200, PASSWORD_RESET_TOKEN_INVALID_MESSAGE)

export const passwordResetVerifySchema = z.object({ token: tokenSchema })

/** Nova senha + confirmação (erro de divergência no campo de confirmação). */
export function passwordResetConfirmSchema(minLength: number = PASSWORD_RESET_MIN_LENGTH_DEFAULT) {
    return z
        .object({
            token: tokenSchema,
            senha: z.string({ error: "Informe a nova senha." }).min(minLength, `A senha precisa ter no mínimo ${minLength} caracteres`).max(PASSWORD_RESET_MAX_LENGTH, "Senha longa demais"),
            confirmarSenha: z.string({ error: "Confirme a nova senha." }),
        })
        .refine((value) => value.senha === value.confirmarSenha, { message: PASSWORD_MISMATCH_MESSAGE, path: ["confirmarSenha"] })
}
export type PasswordResetConfirmInput = z.infer<ReturnType<typeof passwordResetConfirmSchema>>

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")

/** "60 minutos", "1 hora", "1 dia e 2 horas"… */
export function describeValidity(minutes: number): string {
    const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
    if (minutes < 60 || minutes % 60 !== 0) return plural(minutes, "minuto", "minutos")
    const hours = minutes / 60
    if (hours < 24 || hours % 24 !== 0) return plural(hours, "hora", "horas")
    return plural(hours / 24, "dia", "dias")
}

export interface PasswordResetEmailVars {
    nome: string
    link: string
    validade: string
    app: string
}

/**
 * Assunto e HTML do e-mail: o texto configurado é escapado, cada bloco separado por linha em branco vira um parágrafo
 * e `{{link}}` vira um link clicável. Variável desconhecida fica como está.
 */
export function renderPasswordResetEmail(values: Record<string, unknown>, vars: PasswordResetEmailVars): { subject: string; html: string } {
    const v = resolvePasswordResetValues(values)
    const plain = (template: string) => template.replace(/\{\{\s*(nome|validade|app)\s*\}\}/g, (_, key: keyof PasswordResetEmailVars) => vars[key])
    const link = `<a href="${escapeHtml(vars.link)}" style="color:#2563eb">${escapeHtml(vars.link)}</a>`
    const paragraphs = v.passwordResetEmailBody
        .split(/\n\s*\n/)
        .map((block) => block.trim())
        .filter(Boolean)
        .map((block) => {
            const html = escapeHtml(plain(block))
                .replace(/\{\{\s*link\s*\}\}/g, link)
                .replace(/\n/g, "<br>")
            return `<p style="margin:0 0 16px">${html}</p>`
        })
    return { subject: plain(v.passwordResetEmailSubject).replace(/\{\{\s*link\s*\}\}/g, ""), html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#111">${paragraphs.join("")}</div>` }
}
