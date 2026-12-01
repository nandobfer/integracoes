import type { Model } from "mongoose"
import { dbConnect } from "../../server/services"
import { AuthInvite, type IAuthInvite } from "./invite-model"

/**
 * Persistência dos convites. O padrão grava no modelo `AuthInvite` da biblioteca (coleção `auth_invites`); o app pode
 * trocar o modelo (`model`) ou a persistência inteira (`store`).
 */
export interface InviteStore {
    insert(record: IAuthInvite): Promise<void>
    /** Invalida os convites pendentes da conta (marca `usedAt`). */
    invalidatePending(accountId: string, at: Date): Promise<void>
    /** Invalida um convite pelo hash (envio que falhou). */
    invalidate(tokenHash: string, at: Date): Promise<void>
    /** Convite pendente e dentro da validade (sem consumir). */
    findValid(tokenHash: string, now: Date): Promise<IAuthInvite | null>
    /** Consome o convite de forma atômica: só um pedido simultâneo ganha. */
    consume(tokenHash: string, now: Date): Promise<IAuthInvite | null>
}

export function mongooseInviteStore(model: () => Model<IAuthInvite> = () => AuthInvite): InviteStore {
    const valid = (tokenHash: string, now: Date) => ({ tokenHash, usedAt: null, expiresAt: { $gt: now } })
    return {
        async insert(record) {
            await dbConnect()
            await model().create(record)
        },
        async invalidatePending(accountId, at) {
            await dbConnect()
            await model().updateMany({ accountId, usedAt: null }, { $set: { usedAt: at } })
        },
        async invalidate(tokenHash, at) {
            await dbConnect()
            await model().updateOne({ tokenHash, usedAt: null }, { $set: { usedAt: at } })
        },
        async findValid(tokenHash, now) {
            await dbConnect()
            return model().findOne(valid(tokenHash, now)).lean<IAuthInvite>()
        },
        async consume(tokenHash, now) {
            await dbConnect()
            return model().findOneAndUpdate(valid(tokenHash, now), { $set: { usedAt: now } }, { new: true }).lean<IAuthInvite>()
        },
    }
}
