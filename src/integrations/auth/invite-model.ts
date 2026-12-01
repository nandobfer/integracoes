// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"

/**
 * Convites por e-mail (coleção `auth_invites`). Guarda só o hash do token; o token cru nunca é gravado. Os documentos
 * somem sozinhos dois dias depois de vencer (índice TTL em `expiresAt`).
 */
export interface IAuthInvite {
    tokenHash: string
    accountId: string
    /** Quem convidou (id da conta do app). */
    invitedBy: string | null
    expiresAt: Date
    /** Usado (ou invalidado por um convite mais novo ou pela definição da senha). */
    usedAt: Date | null
    createdAt: Date
}

export const INVITE_RETENTION_SECONDS = 2 * 24 * 60 * 60

const AuthInviteSchema = new Schema<IAuthInvite>(
    {
        tokenHash: { type: String, required: true },
        accountId: { type: String, required: true },
        invitedBy: { type: String, default: null },
        expiresAt: { type: Date, required: true },
        usedAt: { type: Date, default: null },
        createdAt: { type: Date, required: true },
    },
    { collection: "auth_invites", versionKey: false },
)

AuthInviteSchema.index({ tokenHash: 1 }, { unique: true })
AuthInviteSchema.index({ accountId: 1, usedAt: 1 })
AuthInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: INVITE_RETENTION_SECONDS })

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AuthInvite
}

export const AuthInvite: Model<IAuthInvite> = (mongoose.models.AuthInvite as Model<IAuthInvite>) || mongoose.model<IAuthInvite>("AuthInvite", AuthInviteSchema)
