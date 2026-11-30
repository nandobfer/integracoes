import { dbConnect } from "../../server/services.js";
import { AuthPasswordReset } from "./password-reset-model.js";
export function mongoosePasswordResetStore(model = () => AuthPasswordReset) {
    const valid = (tokenHash, now) => ({ tokenHash, accountId: { $ne: null }, usedAt: null, expiresAt: { $gt: now } });
    return {
        async countSince(filter, since) {
            await dbConnect();
            return model().countDocuments({ ...filter, createdAt: { $gte: since } });
        },
        async insert(record) {
            await dbConnect();
            await model().create(record);
        },
        async invalidatePending(accountId, at) {
            await dbConnect();
            await model().updateMany({ accountId, usedAt: null, tokenHash: { $type: "string" } }, { $set: { usedAt: at } });
        },
        async findValid(tokenHash, now) {
            await dbConnect();
            return model().findOne(valid(tokenHash, now)).lean();
        },
        async consume(tokenHash, now) {
            await dbConnect();
            return model().findOneAndUpdate(valid(tokenHash, now), { $set: { usedAt: now } }, { new: true }).lean();
        },
    };
}
