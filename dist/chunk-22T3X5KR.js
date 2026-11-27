// src/integrations/ia/features/ai/usage-key-filter.ts
var USAGE_KEY_ALL = "all";
var USAGE_KEY_NONE = "none";
var USAGE_KEY_REMOVED = "removed";
var API_KEY_ID_PATTERN = /^key_[a-f0-9]{18}$/;
var USAGE_KEY_PATTERN = /^(all|none|removed|key_[a-f0-9]{18})$/;
function isUsageKeyValue(value) {
  return USAGE_KEY_PATTERN.test(value);
}
function usageKeyMatch(value, currentKeyIds) {
  if (!value || value === USAGE_KEY_ALL) return {};
  if (value === USAGE_KEY_NONE) return { apiKeyId: null };
  if (value === USAGE_KEY_REMOVED) return { apiKeyId: { $nin: [null, ...currentKeyIds] } };
  return { apiKeyId: value };
}
function usageKeyOptions(keys) {
  return [
    { value: USAGE_KEY_ALL, label: "Todas as chaves" },
    ...keys.map((key) => ({ value: key.id, label: key.active ? `${key.name} (em uso)` : key.name })),
    { value: USAGE_KEY_NONE, label: "Sem chave identificada (hist\xF3rico)" },
    { value: USAGE_KEY_REMOVED, label: "Chaves removidas" }
  ];
}
function resolveUsageKey(value, keys) {
  if (!value || !isUsageKeyValue(value)) return USAGE_KEY_ALL;
  if (API_KEY_ID_PATTERN.test(value) && keys && !keys.some((key) => key.id === value)) return USAGE_KEY_ALL;
  return value;
}

export { API_KEY_ID_PATTERN, USAGE_KEY_ALL, USAGE_KEY_NONE, USAGE_KEY_PATTERN, USAGE_KEY_REMOVED, isUsageKeyValue, resolveUsageKey, usageKeyMatch, usageKeyOptions };
