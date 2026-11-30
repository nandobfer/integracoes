import type { Model } from "mongoose"
import { dbConnect } from "../../server/services"
import { AuthPasswordReset, type IAuthPasswordReset } from "./password-reset-model"

/**
 * Persistência dos pedidos de "Esqueci minha senha". O padrão grava no modelo `AuthPasswordReset` da biblioteca
 * (coleção `auth_password_resets`); o app pode trocar o modelo (`model`) ou a persistência inteira (`store`).
 */
export interface PasswordResetStore {
    /** Pedidos (com ou sem link) desde `since` para o hash do e-mail ou do IP. */
    countSince(filter: { emailHash: string } | { ipHash: string }, since: Date): Promise<number>
    insert(record: IAuthPasswordReset): Promise<void>
    /** Invalida os links pendentes da conta (marca `usedAt`). */
    invalidatePending(accountId: string, at: Date): Promise<void>
    /** Link pendente e dentro da validade (sem consumir). */
    findValid(tokenHash: string, now: Date): Promise<IAuthPasswordReset | null>
    /** Consome o link de forma atômica: só um pedido simultâneo ganha. */
    consume(tokenHash: string, now: Date): Promise<IAuthPasswordReset | null>
}

export function mongoosePasswordResetStore(model: () => Model<IAuthPasswordReset> = () => AuthPasswordReset): PasswordResetStore {
    const valid = (tokenHash: string, now: Date) => ({ tokenHash, accountId: { $ne: null }, usedAt: null, expiresAt: { $gt: now } })
    return {
        async countSince(filter, since) {
            await dbConnect()
            return model().countDocuments({ ...filter, createdAt: { $gte: since } })
        },
        async insert(record) {
            await dbConnect()
            await model().create(record)
        },
        async invalidatePending(accountId, at) {
            await dbConnect()
            await model().updateMany({ accountId, usedAt: null, tokenHash: { $type: "string" } }, { $set: { usedAt: at } })
        },
        async findValid(tokenHash, now) {
            await dbConnect()
            return model().findOne(valid(tokenHash, now)).lean<IAuthPasswordReset>()
        },
        async consume(tokenHash, now) {
            await dbConnect()
            return model().findOneAndUpdate(valid(tokenHash, now), { $set: { usedAt: now } }, { new: true }).lean<IAuthPasswordReset>()
        },
    }
}
