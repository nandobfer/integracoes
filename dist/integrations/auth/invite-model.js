// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
export const INVITE_RETENTION_SECONDS = 2 * 24 * 60 * 60;
const AuthInviteSchema = new Schema({
    tokenHash: { type: String, required: true },
    accountId: { type: String, required: true },
    invitedBy: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    createdAt: { type: Date, required: true },
}, { collection: "auth_invites", versionKey: false });
AuthInviteSchema.index({ tokenHash: 1 }, { unique: true });
AuthInviteSchema.index({ accountId: 1, usedAt: 1 });
AuthInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: INVITE_RETENTION_SECONDS });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AuthInvite;
}
export const AuthInvite = mongoose.models.AuthInvite || mongoose.model("AuthInvite", AuthInviteSchema);
