// src/core/fields.ts
var INTEGRATION_ENVIRONMENT_LABELS = {
  interno: "Interno",
  externo: "Externo"
};
var isCardManagedField = (field) => field.group === "card" || field.managed === true;
function conditionValue(fields, values, key) {
  const raw = values[key];
  if (raw !== void 0 && raw !== null && raw !== "") return String(raw);
  const controller = fields.find((field) => field.key === key);
  return controller?.defaultValue === void 0 ? "" : String(controller.defaultValue);
}
function isConditionMet(condition, fields, values) {
  if (!condition) return true;
  return conditionValue(fields, values, condition.field) === condition.equals;
}
function isPublicFieldVisible(field, fields, values) {
  return isConditionMet(field.visibleWhen, fields, values);
}
function findMissingConditionalField(fields, values, touched) {
  return fields.find((field) => {
    if (!field.required || !field.visibleWhen) return false;
    if (!touched.includes(field.key) && !touched.includes(field.visibleWhen.field)) return false;
    if (!isPublicFieldVisible(field, fields, values)) return false;
    const value = values[field.key];
    return value === void 0 || value === null || String(value).trim() === "";
  });
}

export { INTEGRATION_ENVIRONMENT_LABELS, findMissingConditionalField, isCardManagedField, isConditionMet, isPublicFieldVisible };
