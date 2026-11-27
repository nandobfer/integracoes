// src/mongoose/audit-fields.ts
var SYSTEM_USER = "system";
function auditFields(schema) {
  schema.add({
    createdBy: { type: String, immutable: true, default: SYSTEM_USER },
    createdAt: { type: Date, immutable: true, default: Date.now },
    updatedBy: { type: String, default: SYSTEM_USER },
    updatedAt: { type: Date, default: Date.now }
  });
  schema.virtual("_auditContext").get(function() {
    return this.__auditContext;
  }).set(function(value) {
    this.__auditContext = value;
  });
  schema.pre("validate", function() {
    const userId = this.__auditContext?.userId ?? SYSTEM_USER;
    const now = /* @__PURE__ */ new Date();
    if (this.isNew) {
      this.createdBy = userId;
      this.createdAt = now;
    }
    this.updatedBy = userId;
    this.updatedAt = now;
  });
  const onUpdate = function() {
    const update = this.getUpdate() ?? {};
    const userId = update._auditContext?.userId ?? SYSTEM_USER;
    delete update._auditContext;
    update.$set = { ...update.$set ?? {}, updatedBy: userId, updatedAt: /* @__PURE__ */ new Date() };
    if (this.getOptions().upsert) {
      update.$setOnInsert = { createdBy: userId, createdAt: /* @__PURE__ */ new Date(), ...update.$setOnInsert ?? {} };
    }
    this.setUpdate(update);
  };
  schema.pre("findOneAndUpdate", onUpdate);
  schema.pre(["updateOne", "updateMany"], onUpdate);
}
function createAuditContext(userId) {
  return { userId: userId || SYSTEM_USER };
}

export { SYSTEM_USER, auditFields, createAuditContext };
