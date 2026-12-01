import { type Model } from "mongoose";
/**
 * Convites por e-mail (coleção `auth_invites`). Guarda só o hash do token; o token cru nunca é gravado. Os documentos
 * somem sozinhos dois dias depois de vencer (índice TTL em `expiresAt`).
 */
export interface IAuthInvite {
    tokenHash: string;
    accountId: string;
    /** Quem convidou (id da conta do app). */
    invitedBy: string | null;
    expiresAt: Date;
    /** Usado (ou invalidado por um convite mais novo ou pela definição da senha). */
    usedAt: Date | null;
    createdAt: Date;
}
export declare const INVITE_RETENTION_SECONDS: number;
export declare const AuthInvite: Model<IAuthInvite>;
