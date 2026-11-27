"use client";
import {
  urlFilterCodecs,
  useUrlFilters
} from "./chunk-BJW337KG.js";
import {
  useAiApiKeys
} from "./chunk-F33PUBEQ.js";

// src/integrations/ia/features/ai/hooks/useUsageKeyFilter.ts
import { useMemo } from "react";
import { resolveUsageKey, USAGE_KEY_ALL, usageKeyOptions } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/usage-key-filter";
var DEFAULTS = { usageKey: USAGE_KEY_ALL };
var SCHEMA = { usageKey: urlFilterCodecs.string() };
function useUsageKeyFilter(provider) {
  const [state, setState] = useUrlFilters(DEFAULTS, SCHEMA);
  const keys = useAiApiKeys(provider);
  const value = provider === null ? USAGE_KEY_ALL : resolveUsageKey(state.usageKey, keys.data);
  const options = useMemo(() => usageKeyOptions(keys.data ?? []), [keys.data]);
  return { value, options, setValue: (usageKey) => setState({ usageKey }), reset: () => setState(DEFAULTS) };
}

export {
  useUsageKeyFilter
};
