import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração "Autenticação" (subpath `/auth`) — parte PURA: a definição (métodos de entrada, credenciais OAuth do Google
 * e duração da sessão) e a regra dos métodos efetivos. O login (Auth.js ou outro) fica no app: ele lê esta
 * configuração. O teste fica em `./server`; o card "Provedores de entrada" em `./react`.
 */
export declare const AUTH_INTEGRATION_ID = "auth";
/** Sessão "persistente": 20 anos, renovada a cada 30 dias. */
export declare const AUTH_SESSION_MAX_AGE_DAYS_DEFAULT = 7300;
export declare const AUTH_SESSION_UPDATE_AGE_DAYS_DEFAULT = 30;
/** Caminho do retorno do Google no app (o redirecionamento autorizado no console do Google). */
export declare const AUTH_GOOGLE_CALLBACK_PATH = "/api/auth/callback/google";
export interface AuthValues {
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
