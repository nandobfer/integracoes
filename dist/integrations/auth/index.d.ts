import { type IntegrationDefinition } from "../../core/definition";
import { type InviteValues } from "./invite-shared";
import { type PasswordResetValues } from "./password-reset-shared";
import { type SignupEmailValues } from "./signup-email-shared";
export * from "./email-layout";
export * from "./invite-shared";
export * from "./password-reset-shared";
export * from "./signup-email-shared";
/**
 * Integração "Autenticação" (subpath `/auth`) — parte PURA: a definição (métodos de entrada, credenciais OAuth do Google,
 * duração da sessão e "Esqueci minha senha"), as abas do editor e a regra dos métodos efetivos. O login (Auth.js ou
 * outro) fica no app: ele lê esta configuração. O teste e as rotas do "Esqueci minha senha" ficam em `./server`; o
 * editor em abas e os formulários públicos em `./react`.
 */
export declare const AUTH_INTEGRATION_ID = "auth";
/** Sessão "persistente": 20 anos, renovada a cada 30 dias. */
export declare const AUTH_SESSION_MAX_AGE_DAYS_DEFAULT = 7300;
export declare const AUTH_SESSION_UPDATE_AGE_DAYS_DEFAULT = 30;
/** Caminho do retorno do Google no app (o redirecionamento autorizado no console do Google). */
export declare const AUTH_GOOGLE_CALLBACK_PATH = "/api/auth/callback/google";
/** Abas do editor da Autenticação (cada uma é um segmento do caminho da integração). */
export declare const AUTH_TABS: readonly [{
    readonly id: "geral";
    readonly label: "Geral";
}, {
    readonly id: "google";
    readonly label: "Google";
}, {
    readonly id: "recuperacao";
    readonly label: "Esqueci minha senha";
}, {
    readonly id: "convite";
    readonly label: "Convite por e-mail";
}, {
    readonly id: "confirmacao";
    readonly label: "Confirmação de cadastro";
}];
export type AuthTab = (typeof AUTH_TABS)[number]["id"];
/** Campos (públicos e privados) de cada aba. Cada campo da definição fica em exatamente uma aba. */
export declare const AUTH_TAB_FIELDS: Readonly<Record<AuthTab, readonly string[]>>;
export interface AuthValues extends Partial<PasswordResetValues>, Partial<InviteValues>, Partial<SignupEmailValues> {
    emailPasswordEnabled: boolean;
    googleEnabled: boolean;
    clientId?: string;
    clientSecret?: string;
    sessionMaxAgeDays: number;
    sessionUpdateAgeDays: number;
    [key: string]: unknown;
}
/**
 * Métodos de entrada efetivos. Ao menos um fica ligado: sem o Google utilizável, e-mail e senha não desligam.
 */
export declare function effectiveSignInMethods(input: {
    emailPasswordEnabled?: boolean;
    googleEnabled?: boolean;
    googleConfigured: boolean;
}): {
    emailPassword: boolean;
    google: boolean;
};
export declare function authIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
