import { dbConnect } from "../../server/services.js";
import { AuthInvite } from "./invite-model.js";
export function mongooseInviteStore(model = () => AuthInvite) {
    const valid = (tokenHash, now) => ({ tokenHash, usedAt: null, expiresAt: { $gt: now } });
    return {
        async insert(record) {
            await dbConnect();
            await model().create(record);
        },
        async invalidatePending(accountId, at) {
            await dbConnect();
            await model().updateMany({ accountId, usedAt: null }, { $set: { usedAt: at } });
        },
        async invalidate(tokenHash, at) {
            await dbConnect();
            await model().updateOne({ tokenHash, usedAt: null }, { $set: { usedAt: at } });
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
