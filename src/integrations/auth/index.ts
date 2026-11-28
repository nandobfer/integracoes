import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração "Autenticação" (subpath `/auth`) — parte PURA: a definição (métodos de entrada, credenciais OAuth do Google
 * e duração da sessão) e a regra dos métodos efetivos. O login (Auth.js ou outro) fica no app: ele lê esta
 * configuração. O teste fica em `./server`; o card "Provedores de entrada" em `./react`.
 */

export const AUTH_INTEGRATION_ID = "auth"
/** Sessão "persistente": 20 anos, renovada a cada 30 dias. */
export const AUTH_SESSION_MAX_AGE_DAYS_DEFAULT = 7300
export const AUTH_SESSION_UPDATE_AGE_DAYS_DEFAULT = 30
/** Caminho do retorno do Google no app (o redirecionamento autorizado no console do Google). */
export const AUTH_GOOGLE_CALLBACK_PATH = "/api/auth/callback/google"

export interface AuthValues {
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
        description: "Métodos de entrada (e-mail e senha, conta Google), credenciais OAuth do Google e duração da sessão",
        streamsDebugOverPusher: true,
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
        ],
        secretFields: [{ key: "clientSecret", label: "Client secret", env: ["GOOGLE_CLIENT_SECRET"] }],
        ...overrides,
    })
}
