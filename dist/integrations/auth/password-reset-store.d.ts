import type { Model } from "mongoose";
import { type IAuthPasswordReset } from "./password-reset-model";
/**
 * Persistência dos pedidos de "Esqueci minha senha". O padrão grava no modelo `AuthPasswordReset` da biblioteca
 * (coleção `auth_password_resets`); o app pode trocar o modelo (`model`) ou a persistência inteira (`store`).
 */
export interface PasswordResetStore {
    /** Pedidos (com ou sem link) desde `since` para o hash do e-mail ou do IP. */
    countSince(filter: {
        emailHash: string;
    } | {
        ipHash: string;
    }, since: Date): Promise<number>;
    insert(record: IAuthPasswordReset): Promise<void>;
    /** Invalida os links pendentes da conta (marca `usedAt`). */
    invalidatePending(accountId: string, at: Date): Promise<void>;
    /** Link pendente e dentro da validade (sem consumir). */
    findValid(tokenHash: string, now: Date): Promise<IAuthPasswordReset | null>;
    /** Consome o link de forma atômica: só um pedido simultâneo ganha. */
    consume(tokenHash: string, now: Date): Promise<IAuthPasswordReset | null>;
}
export declare function mongoosePasswordResetStore(model?: () => Model<IAuthPasswordReset>): PasswordResetStore;
