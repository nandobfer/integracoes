// src/integrations/ia/features/ai/usage-key-filter.ts
var USAGE_KEY_ALL = "all";
var USAGE_KEY_NONE = "none";
var USAGE_KEY_REMOVED = "removed";
var API_KEY_ID_PATTERN = /^key_[a-f0-9]{18}$/;
var USAGE_KEY_PATTERN = /^(all|none|removed|key_[a-f0-9]{18})$/;
function usageKeyMatch(value, currentKeyIds) {
  if (!value || value === USAGE_KEY_ALL) return {};
  if (value === USAGE_KEY_NONE) return { apiKeyId: null };
  if (value === USAGE_KEY_REMOVED) return { apiKeyId: { $nin: [null, ...currentKeyIds] } };
  return { apiKeyId: value };
}

export { API_KEY_ID_PATTERN, USAGE_KEY_ALL, USAGE_KEY_PATTERN, usageKeyMatch };
