import type { Model } from "mongoose";
import type { IntegrationRoute } from "../../server/adapter";
import { type PasswordResetConfirmInput, type PasswordResetPublicSettings } from "./password-reset-shared";
import type { IAuthPasswordReset } from "./password-reset-model";
import { type PasswordResetStore } from "./password-reset-store";
/**
 * "Esqueci minha senha" no servidor: pedido (sempre a mesma resposta, com limite por e-mail e por IP contando também
 * e-mails desconhecidos), envio do link pelo SMTP da central depois da resposta, validação e redefinição com consumo
 * atômico do link. A conta é do app (`accounts`): a biblioteca nunca vê o hash da senha. Token, hash, senha e e-mail
 * em claro nunca vão para a auditoria nem para o log.
 */
export interface PasswordResetAccount {
    id: string;
    email: string;
    name: string;
    active: boolean;
}
export interface PasswordResetAccounts {
    /** Conta pelo e-mail (já normalizado em minúsculas, sem espaços). */
    findByEmail(email: string): Promise<PasswordResetAccount | null>;
    /**
     * Grava a nova senha (o app faz o hash) e, com `endSessions`, encerra as sessões abertas da conta. `null` quando a
     * conta não existe mais ou está inativa; senão, se ela já tinha senha antes.
     */
    setPassword(id: string, password: string, options: {
        endSessions: boolean;
    }): Promise<{
        hadPassword: boolean;
    } | null>;
}
export interface PasswordResetOptions {
    accounts: PasswordResetAccounts;
    /** Endereço da página de nova senha com o token (ex.: `${APP_URL}/reset-password?token=…`). Nunca do `Host` da requisição. */
    resetUrl(token: string): string;
    /** Nome do app no e-mail (`{{app}}`). */
    appName?: string;
    /** Tamanho mínimo da nova senha (padrão 8). */
    passwordMinLength?: number;
    /** Entidade da auditoria (padrão `Usuario`). */
    auditEntity?: string;
    /** Modelo dos pedidos (padrão: `AuthPasswordReset`, coleção `auth_password_resets`). */
    model?: () => Model<IAuthPasswordReset>;
    /** Persistência inteira dos pedidos (substitui `model`). */
    store?: PasswordResetStore;
    /** Relógio (testes). */
    now?: () => Date;
}
export declare const PASSWORD_RESET_AUDIT_ACTIONS: {
    readonly request: "SOLICITAR_REDEFINICAO_SENHA";
    readonly reset: "REDEFINIR_SENHA";
};
/** Liga o "Esqueci minha senha" com as regras do app (chamado por `authServer({ passwordReset })`). */
export declare function configurePasswordReset(options: PasswordResetOptions | null): void;
/** `jo***@exemplo.com`: o suficiente para o log, sem o e-mail em claro. */
export declare function maskEmail(email: string): string;
/** IP do cliente pelo proxy (`x-forwarded-for`, `x-real-ip`); `null` sem cabeçalho (o limite por IP não se aplica). */
export declare function clientIp(request: Request): string | null;
/** O que as páginas públicas precisam: disponibilidade e textos. Nunca lança (falha cai nos padrões, indisponível). */
export declare function getPasswordResetPublicSettings(): Promise<PasswordResetPublicSettings>;
/**
 * Pedido de link. Sempre termina igual para quem pediu (a rota responde 202 com a mesma mensagem): e-mail
 * desconhecido, conta inativa e limite atingido só gravam a tentativa. Com conta ativa, invalida os links anteriores,
 * grava o novo (só o hash) e envia o e-mail depois da resposta.
 */
export declare function requestPasswordReset(email: string, ip: string | null): Promise<void>;
/** O link ainda vale? (sem consumir). */
export declare function verifyPasswordResetToken(token: string): Promise<boolean>;
/** Redefine a senha com o link (consumido de forma atômica) e, conforme a configuração, encerra as sessões abertas. */
export declare function confirmPasswordReset(input: PasswordResetConfirmInput): Promise<void>;
/** Rotas públicas (`/api/integrations/auth/password-reset/*`): a autenticação é o próprio link de uso único. */
export declare const PASSWORD_RESET_ROUTES: readonly IntegrationRoute[];
