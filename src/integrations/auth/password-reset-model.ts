// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"

/**
 * Pedidos de "Esqueci minha senha" (coleção `auth_password_resets`). Cada pedido vira um documento, inclusive os de
 * e-mail não cadastrado (sem token), para o limite por e-mail e por IP contar todos. Guarda só hashes: o token cru, o
 * e-mail e o IP em claro nunca são gravados. Os documentos somem sozinhos dois dias depois (índice TTL).
 */
export interface IAuthPasswordReset {
    /** sha256 do token do link; `null` nos pedidos que não geraram link (e-mail desconhecido, conta inativa, limite). */
    tokenHash: string | null
    accountId: string | null
    emailHash: string
    ipHash: string | null
    expiresAt: Date
    /** Usado (ou invalidado por um pedido mais novo ou pela redefinição). */
    usedAt: Date | null
    createdAt: Date
}

export const PASSWORD_RESET_RETENTION_SECONDS = 2 * 24 * 60 * 60

const AuthPasswordResetSchema = new Schema<IAuthPasswordReset>(
    {
        tokenHash: { type: String, default: null },
        accountId: { type: String, default: null },
        emailHash: { type: String, required: true },
        ipHash: { type: String, default: null },
        expiresAt: { type: Date, required: true },
        usedAt: { type: Date, default: null },
        createdAt: { type: Date, required: true },
    },
    { collection: "auth_password_resets", versionKey: false },
)

AuthPasswordResetSchema.index({ tokenHash: 1 }, { unique: true, partialFilterExpression: { tokenHash: { $type: "string" } } })
AuthPasswordResetSchema.index({ emailHash: 1, createdAt: -1 })
AuthPasswordResetSchema.index({ ipHash: 1, createdAt: -1 })
AuthPasswordResetSchema.index({ accountId: 1, usedAt: 1 })
AuthPasswordResetSchema.index({ createdAt: 1 }, { expireAfterSeconds: PASSWORD_RESET_RETENTION_SECONDS })

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AuthPasswordReset
}

export const AuthPasswordReset: Model<IAuthPasswordReset> =
    (mongoose.models.AuthPasswordReset as Model<IAuthPasswordReset>) || mongoose.model<IAuthPasswordReset>("AuthPasswordReset", AuthPasswordResetSchema)
