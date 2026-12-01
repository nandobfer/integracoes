import type { Model } from "mongoose";
import { type IAuthInvite } from "./invite-model";
/**
 * Persistência dos convites. O padrão grava no modelo `AuthInvite` da biblioteca (coleção `auth_invites`); o app pode
 * trocar o modelo (`model`) ou a persistência inteira (`store`).
 */
export interface InviteStore {
    insert(record: IAuthInvite): Promise<void>;
    /** Invalida os convites pendentes da conta (marca `usedAt`). */
    invalidatePending(accountId: string, at: Date): Promise<void>;
    /** Invalida um convite pelo hash (envio que falhou). */
    invalidate(tokenHash: string, at: Date): Promise<void>;
    /** Convite pendente e dentro da validade (sem consumir). */
    findValid(tokenHash: string, now: Date): Promise<IAuthInvite | null>;
    /** Consome o convite de forma atômica: só um pedido simultâneo ganha. */
    consume(tokenHash: string, now: Date): Promise<IAuthInvite | null>;
}
export declare function mongooseInviteStore(model?: () => Model<IAuthInvite>): InviteStore;
