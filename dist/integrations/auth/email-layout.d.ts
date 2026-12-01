/**
 * Layout dos e-mails da Autenticação (convite e confirmação de cadastro) — parte PURA, sem I/O. O texto configurável
 * na central é escapado; cada bloco separado por linha em branco vira um parágrafo; `{{link}}` vira um link clicável;
 * o cabeçalho leva o logo do app (ou o nome, na cor primária) e o botão sai na cor primária do Tema.
 */
/** Marca do app nos e-mails (o app lê do Tema). */
export interface EmailBrand {
    appName: string;
    /** Cor primária em hex (`#rrggbb`). */
    primaryColor: string;
    /** URL absoluta do logo para fundo claro; `null` (ou SVG, que Gmail e Outlook bloqueiam) mostra o nome do app. */
    logoUrl: string | null;
}
export declare const DEFAULT_EMAIL_BRAND: EmailBrand;
export declare const escapeHtml: (value: string) => string;
/** Texto do botão (branco ou quase preto), o de maior contraste com a cor primária. */
export declare function buttonTextColor(primary: string): string;
/** Logo utilizável no e-mail: URL http(s) que não seja SVG. */
export declare function emailLogoUrl(url: string | null | undefined): string | null;
export declare function resolveEmailBrand(brand: Partial<EmailBrand> | null | undefined, appName?: string): EmailBrand;
/** Troca `{{chave}}` pelas variáveis conhecidas; variável desconhecida fica como está. */
export declare function fillTemplate(template: string, vars: Readonly<Record<string, string>>): string;
export interface BrandedEmailInput {
    brand: EmailBrand;
    subject: string;
    body: string;
    /** Texto do botão; vazio não desenha o botão. */
    buttonText: string;
    link: string;
    /** Variáveis de texto (sem `link`, que vira link clicável no corpo). */
    vars: Readonly<Record<string, string>>;
}
/** Assunto e HTML de um e-mail com a marca do app. */
export declare function renderBrandedEmail(input: BrandedEmailInput): {
    subject: string;
    html: string;
};
/** Rota da situação dos e-mails da Autenticação (abas do editor): `/api/integrations/auth/emails/status`. */
export declare const AUTH_EMAILS_ROUTE_BASE = "auth/emails";
/** `GET /api/integrations/auth/emails/status`: o SMTP tem host e a marca usada nos e-mails (pré-visualização). */
export interface AuthEmailsStatusDto {
    smtpConfigured: boolean;
    brand: EmailBrand;
    /** O app ligou o convite (`authServer({ invite })`). */
    inviteConfigured: boolean;
    /** O app ligou a confirmação de cadastro (`authServer({ signupEmail })`). */
    signupEmailConfigured: boolean;
}
