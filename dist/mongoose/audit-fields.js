export const SYSTEM_USER = "system";
export function auditFields(schema) {
    schema.add({
        createdBy: { type: String, immutable: true, default: SYSTEM_USER },
        createdAt: { type: Date, immutable: true, default: Date.now },
        updatedBy: { type: String, default: SYSTEM_USER },
        updatedAt: { type: Date, default: Date.now },
    });
    schema
        .virtual("_auditContext")
        .get(function () {
        return this.__auditContext;
    })
        .set(function (value) {
        this.__auditContext = value;
    });
    schema.pre("validate", function () {
        const userId = this.__auditContext?.userId ?? SYSTEM_USER;
        const now = new Date();
        if (this.isNew) {
            this.createdBy = userId;
            this.createdAt = now;
        }
        this.updatedBy = userId;
        this.updatedAt = now;
    });
    const onUpdate = function () {
        const update = (this.getUpdate() ?? {});
        const userId = update._auditContext?.userId ?? SYSTEM_USER;
        delete update._auditContext;
        update.$set = { ...(update.$set ?? {}), updatedBy: userId, updatedAt: new Date() };
        if (this.getOptions().upsert) {
            update.$setOnInsert = { createdBy: userId, createdAt: new Date(), ...(update.$setOnInsert ?? {}) };
        }
        this.setUpdate(update);
    };
    schema.pre("findOneAndUpdate", onUpdate);
    schema.pre(["updateOne", "updateMany"], onUpdate);
}
export function createAuditContext(userId) {
    return { userId: userId || SYSTEM_USER };
}
