import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"
import { INVITE_CARDS, INVITE_FIELDS, type InviteValues } from "./invite-shared"
import { PASSWORD_RESET_CARDS, PASSWORD_RESET_FIELDS, type PasswordResetValues } from "./password-reset-shared"
import { SIGNUP_EMAIL_CARDS, SIGNUP_EMAIL_FIELDS, type SignupEmailValues } from "./signup-email-shared"

export * from "./email-layout"
export * from "./invite-shared"
export * from "./password-reset-shared"
export * from "./signup-email-shared"

/**
 * Integração "Autenticação" (subpath `/auth`) — parte PURA: a definição (métodos de entrada, credenciais OAuth do Google,
 * duração da sessão e "Esqueci minha senha"), as abas do editor e a regra dos métodos efetivos. O login (Auth.js ou
 * outro) fica no app: ele lê esta configuração. O teste e as rotas do "Esqueci minha senha" ficam em `./server`; o
 * editor em abas e os formulários públicos em `./react`.
 */

export const AUTH_INTEGRATION_ID = "auth"
/** Sessão "persistente": 20 anos, renovada a cada 30 dias. */
export const AUTH_SESSION_MAX_AGE_DAYS_DEFAULT = 7300
export const AUTH_SESSION_UPDATE_AGE_DAYS_DEFAULT = 30
/** Caminho do retorno do Google no app (o redirecionamento autorizado no console do Google). */
export const AUTH_GOOGLE_CALLBACK_PATH = "/api/auth/callback/google"

/** Abas do editor da Autenticação (cada uma é um segmento do caminho da integração). */
export const AUTH_TABS = [
    { id: "geral", label: "Geral" },
    { id: "google", label: "Google" },
    { id: "recuperacao", label: "Esqueci minha senha" },
    { id: "convite", label: "Convite por e-mail" },
    { id: "confirmacao", label: "Confirmação de cadastro" },
] as const
export type AuthTab = (typeof AUTH_TABS)[number]["id"]

/** Campos (públicos e privados) de cada aba. Cada campo da definição fica em exatamente uma aba. */
export const AUTH_TAB_FIELDS: Readonly<Record<AuthTab, readonly string[]>> = {
    geral: ["emailPasswordEnabled", "googleEnabled", "sessionMaxAgeDays", "sessionUpdateAgeDays"],
    google: ["clientId", "clientSecret"],
    recuperacao: Object.values(PASSWORD_RESET_CARDS).flat(),
    convite: Object.values(INVITE_CARDS).flat(),
    confirmacao: Object.values(SIGNUP_EMAIL_CARDS).flat(),
}

export interface AuthValues extends Partial<PasswordResetValues>, Partial<InviteValues>, Partial<SignupEmailValues> {
    emailPasswordEnabled: boolean
    googleEnabled: boolean
    clientId?: string
    clientSecret?: string
    sessionMaxAgeDays: number
    sessionUpdateAgeDays: number
    [key: string]: unknown
}

/**
 * Métodos de entrada efetivos. Ao menos um fica ligado: sem o Google utilizável, e-mail e senha não desligam.
 */
export function effectiveSignInMethods(input: { emailPasswordEnabled?: boolean; googleEnabled?: boolean; googleConfigured: boolean }): { emailPassword: boolean; google: boolean } {
    const google = input.googleEnabled !== false && input.googleConfigured
    const emailPassword = input.emailPasswordEnabled !== false || !google
    return { emailPassword, google }
}

export function authIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: AUTH_INTEGRATION_ID,
        name: "Autenticação",
        description: "Métodos de entrada (e-mail e senha, conta Google), credenciais OAuth do Google, duração da sessão, recuperação de senha, convite por e-mail e confirmação de cadastro",
        streamsDebugOverPusher: true,
        apiDocs: false,
        publicFields: [
            {
                key: "emailPasswordEnabled",
                label: "Entrar com e-mail e senha",
                description: "Desligado, a tela de entrada esconde o formulário e o servidor recusa o login por senha. Ao menos um método fica ligado",
                kind: "boolean",
                defaultValue: true,
            },
            {
                key: "googleEnabled",
                label: "Entrar com Google",
                description: 'Ligado e com as credenciais preenchidas, a tela de entrada mostra "Entrar com Google"',
                kind: "boolean",
                defaultValue: true,
            },
            {
                key: "clientId",
                label: "Client ID",
                description: 'ID do cliente OAuth 2.0 (console.cloud.google.com › APIs e serviços › Credenciais). Vazio esconde o "Entrar com Google"',
                kind: "text",
                env: ["GOOGLE_CLIENT_ID"],
            },
            {
                key: "sessionMaxAgeDays",
                label: "Duração da sessão",
                description: "Por quanto tempo a pessoa continua logada sem entrar de novo",
                kind: "number",
                unit: "dias",
                defaultValue: AUTH_SESSION_MAX_AGE_DAYS_DEFAULT,
                min: 1,
                max: 36500,
                required: true,
            },
            {
                key: "sessionUpdateAgeDays",
                label: "Renovação da sessão",
                description: "De quanto em quanto tempo a sessão em uso é renovada",
                kind: "number",
                unit: "dias",
                defaultValue: AUTH_SESSION_UPDATE_AGE_DAYS_DEFAULT,
                min: 1,
                max: 365,
                required: true,
            },
            ...PASSWORD_RESET_FIELDS,
            ...INVITE_FIELDS,
            ...SIGNUP_EMAIL_FIELDS,
        ],
        secretFields: [{ key: "clientSecret", label: "Client secret", env: ["GOOGLE_CLIENT_SECRET"] }],
        ...overrides,
    })
}
