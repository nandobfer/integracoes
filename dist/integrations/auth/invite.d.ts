import type { Model } from "mongoose";
import type { IntegrationRoute } from "../../server/adapter";
import { type InviteAcceptInput, type InviteAvailability, type InvitePublicSettings } from "./invite-shared";
import type { IAuthInvite } from "./invite-model";
import { type InviteStore } from "./invite-store";
/**
 * "Convite por e-mail" no servidor: o app cria a conta sem senha e chama `sendInvite`; o link (uso único, só o hash
 * gravado) leva à tela onde a pessoa define a senha (`acceptInvite`, consumo atômico). O envio é SÍNCRONO: quem criou a
 * conta fica sabendo na hora se o e-mail saiu. A conta é do app: a biblioteca nunca vê o hash da senha. Token, senha e
 * e-mail em claro nunca vão para a auditoria nem para o log.
 */
export interface InviteAccount {
    id: string;
    email: string;
    name: string;
    active: boolean;
}
export interface InviteAccounts {
    findById(id: string): Promise<InviteAccount | null>;
    /** Grava a senha (o app faz o hash). `null` quando a conta não existe mais ou está inativa. */
    setPassword(id: string, password: string, options: {
        endSessions: boolean;
    }): Promise<{
        hadPassword: boolean;
    } | null>;
}
export interface InviteOptions {
    accounts: InviteAccounts;
    /** Endereço da página do convite com o token (ex.: `${APP_URL}/convite?token=…`). Nunca do `Host` da requisição. */
    inviteUrl(token: string): string;
    /** Tamanho mínimo da senha (padrão 8). */
    passwordMinLength?: number;
    /** Entidade da auditoria (padrão `Usuario`). */
    auditEntity?: string;
    /** Modelo dos convites (padrão: `AuthInvite`, coleção `auth_invites`). */
    model?: () => Model<IAuthInvite>;
    /** Persistência inteira dos convites (substitui `model`). */
    store?: InviteStore;
    /** Relógio (testes). */
    now?: () => Date;
}
export declare const INVITE_AUDIT_ACTIONS: {
    readonly send: "ENVIAR_CONVITE";
    readonly accept: "ACEITAR_CONVITE";
};
/** Liga o convite com as regras do app (chamado por `authServer({ invite })`). */
export declare function configureInvite(options: InviteOptions | null): void;
/** O app ligou o convite (`authServer({ invite })`)? */
export declare const isInviteConfigured: () => boolean;
/** Convites podem sair agora? Nunca lança (falha de leitura = indisponível, desligado). */
export declare function getInviteAvailability(): Promise<InviteAvailability>;
/** Mensagem pronta para a tela do motivo de indisponibilidade. */
export declare const inviteUnavailableMessage: (reason: InviteAvailability["reason"]) => string | null;
/** O que a página pública precisa: se o link pode ser aceito e os textos. Nunca lança. */
export declare function getInvitePublicSettings(): Promise<InvitePublicSettings>;
export type SendInviteResult = {
    sent: true;
} | {
    sent: false;
    reason: string;
};
/**
 * Envia (ou reenvia) o convite de uma conta: invalida os convites pendentes dela, grava o novo e envia o e-mail na hora.
 * Nunca lança por falha de envio: devolve `sent: false` com o motivo legível (e invalida o link que não saiu).
 */
export declare function sendInvite(input: {
    accountId: string;
    invitedBy: string | null;
    invitedByName?: string | null;
}): Promise<SendInviteResult>;
/** O link ainda vale? (sem consumir). */
export declare function verifyInviteToken(token: string): Promise<boolean>;
/** Define a senha com o convite (consumido de forma atômica) e invalida os outros convites da conta. */
export declare function acceptInvite(input: InviteAcceptInput): Promise<void>;
/** Rotas públicas (`/api/integrations/auth/invite/*`): a autenticação é o próprio link de uso único. */
export declare const INVITE_ROUTES: readonly IntegrationRoute[];
