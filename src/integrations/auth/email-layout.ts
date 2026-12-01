/**
 * Layout dos e-mails da Autenticação (convite e confirmação de cadastro) — parte PURA, sem I/O. O texto configurável
 * na central é escapado; cada bloco separado por linha em branco vira um parágrafo; `{{link}}` vira um link clicável;
 * o cabeçalho leva o logo do app (ou o nome, na cor primária) e o botão sai na cor primária do Tema.
 */

/** Marca do app nos e-mails (o app lê do Tema). */
export interface EmailBrand {
    appName: string
    /** Cor primária em hex (`#rrggbb`). */
    primaryColor: string
    /** URL absoluta do logo para fundo claro; `null` (ou SVG, que Gmail e Outlook bloqueiam) mostra o nome do app. */
    logoUrl: string | null
}

export const DEFAULT_EMAIL_BRAND: EmailBrand = { appName: "", primaryColor: "#111827", logoUrl: null }

export const escapeHtml = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

function expandHex(value: string): string | null {
    const hex = value.trim()
    if (!HEX.test(hex)) return null
    if (hex.length === 4) return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`.toLowerCase()
    return hex.toLowerCase()
}

function luminance(hex: string): number {
    const channel = (offset: number) => {
        const c = parseInt(hex.slice(offset, offset + 2), 16) / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** Texto do botão (branco ou quase preto), o de maior contraste com a cor primária. */
export function buttonTextColor(primary: string): string {
    const l = luminance(primary)
    return 1.05 / (l + 0.05) >= (l + 0.05) / (luminance("#111111") + 0.05) ? "#ffffff" : "#111111"
}

/** Logo utilizável no e-mail: URL http(s) que não seja SVG. */
export function emailLogoUrl(url: string | null | undefined): string | null {
    if (!url) return null
    const clean = url.trim()
    if (!/^https?:\/\//i.test(clean)) return null
    if (/\.svg(\?|#|$)/i.test(clean)) return null
    return clean
}

export function resolveEmailBrand(brand: Partial<EmailBrand> | null | undefined, appName = ""): EmailBrand {
    return {
        appName: brand?.appName?.trim() || appName,
        primaryColor: expandHex(brand?.primaryColor ?? "") ?? DEFAULT_EMAIL_BRAND.primaryColor,
        logoUrl: emailLogoUrl(brand?.logoUrl),
    }
}

/** Troca `{{chave}}` pelas variáveis conhecidas; variável desconhecida fica como está. */
export function fillTemplate(template: string, vars: Readonly<Record<string, string>>): string {
    return template.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (match, key: string) => (key in vars ? vars[key]! : match))
}

export interface BrandedEmailInput {
    brand: EmailBrand
    subject: string
    body: string
    /** Texto do botão; vazio não desenha o botão. */
    buttonText: string
    link: string
    /** Variáveis de texto (sem `link`, que vira link clicável no corpo). */
    vars: Readonly<Record<string, string>>
}

/** Assunto e HTML de um e-mail com a marca do app. */
export function renderBrandedEmail(input: BrandedEmailInput): { subject: string; html: string } {
    const { brand, link, vars } = input
    const primary = brand.primaryColor
    const linkHtml = `<a href="${escapeHtml(link)}" style="color:${primary};word-break:break-all">${escapeHtml(link)}</a>`
    const paragraphs = input.body
        .split(/\n\s*\n/)
        .map((block) => block.trim())
        .filter(Boolean)
        .map((block) => {
            const html = escapeHtml(fillTemplate(block, vars))
                .replace(/\{\{\s*link\s*\}\}/g, linkHtml)
                .replace(/\n/g, "<br>")
            return `<p style="margin:0 0 16px">${html}</p>`
        })
        .join("")
    const header = brand.logoUrl
        ? `<img src="${escapeHtml(brand.logoUrl)}" alt="${escapeHtml(brand.appName)}" style="max-height:48px;max-width:220px;border:0;display:block">`
        : `<span style="font-size:20px;font-weight:bold;color:${primary}">${escapeHtml(brand.appName)}</span>`
    const buttonText = fillTemplate(input.buttonText, vars).trim()
    const button = buttonText
        ? `<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 24px;border-radius:6px;background:${primary};color:${buttonTextColor(primary)};text-decoration:none;font-weight:bold">${escapeHtml(buttonText)}</a></p>`
        : ""
    const html =
        `<div style="background:#f5f5f4;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">` +
        `<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;border-top:4px solid ${primary}">` +
        `<div style="padding:24px 24px 8px">${header}</div>` +
        `<div style="padding:8px 24px 24px;font-size:15px;line-height:1.5;color:#111111">${paragraphs}${button}</div>` +
        `</div></div>`
    return { subject: fillTemplate(input.subject, vars).replace(/\{\{\s*link\s*\}\}/g, "").trim(), html }
}

/** Rota da situação dos e-mails da Autenticação (abas do editor): `/api/integrations/auth/emails/status`. */
export const AUTH_EMAILS_ROUTE_BASE = "auth/emails"

/** `GET /api/integrations/auth/emails/status`: o SMTP tem host e a marca usada nos e-mails (pré-visualização). */
export interface AuthEmailsStatusDto {
    smtpConfigured: boolean
    brand: EmailBrand
    /** O app ligou o convite (`authServer({ invite })`). */
    inviteConfigured: boolean
    /** O app ligou a confirmação de cadastro (`authServer({ signupEmail })`). */
    signupEmailConfigured: boolean
}
