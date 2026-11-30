import { type Model } from "mongoose";
/**
 * Pedidos de "Esqueci minha senha" (coleção `auth_password_resets`). Cada pedido vira um documento, inclusive os de
 * e-mail não cadastrado (sem token), para o limite por e-mail e por IP contar todos. Guarda só hashes: o token cru, o
 * e-mail e o IP em claro nunca são gravados. Os documentos somem sozinhos dois dias depois (índice TTL).
 */
export interface IAuthPasswordReset {
    /** sha256 do token do link; `null` nos pedidos que não geraram link (e-mail desconhecido, conta inativa, limite). */
    tokenHash: string | null;
    accountId: string | null;
    emailHash: string;
    ipHash: string | null;
    expiresAt: Date;
    /** Usado (ou invalidado por um pedido mais novo ou pela redefinição). */
    usedAt: Date | null;
    createdAt: Date;
}
export declare const PASSWORD_RESET_RETENTION_SECONDS: number;
export declare const AuthPasswordReset: Model<IAuthPasswordReset>;
