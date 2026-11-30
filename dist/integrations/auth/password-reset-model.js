// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
export const PASSWORD_RESET_RETENTION_SECONDS = 2 * 24 * 60 * 60;
const AuthPasswordResetSchema = new Schema({
    tokenHash: { type: String, default: null },
    accountId: { type: String, default: null },
    emailHash: { type: String, required: true },
    ipHash: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    createdAt: { type: Date, required: true },
}, { collection: "auth_password_resets", versionKey: false });
AuthPasswordResetSchema.index({ tokenHash: 1 }, { unique: true, partialFilterExpression: { tokenHash: { $type: "string" } } });
AuthPasswordResetSchema.index({ emailHash: 1, createdAt: -1 });
AuthPasswordResetSchema.index({ ipHash: 1, createdAt: -1 });
AuthPasswordResetSchema.index({ accountId: 1, usedAt: 1 });
AuthPasswordResetSchema.index({ createdAt: 1 }, { expireAfterSeconds: PASSWORD_RESET_RETENTION_SECONDS });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.AuthPasswordReset;
}
export const AuthPasswordReset = mongoose.models.AuthPasswordReset || mongoose.model("AuthPasswordReset", AuthPasswordResetSchema);
