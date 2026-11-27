"use client";
import {
  ProviderUsageCard
} from "./chunk-Q3KCE4GX.js";
import {
  UsageFiltersBar
} from "./chunk-MXIXXCLP.js";
import {
  useUsageKeyFilter
} from "./chunk-7GWTX64R.js";
import {
  useUsageRange
} from "./chunk-N4XC6XTA.js";

// src/integrations/ia/features/ai/components/SubscriptionUsageTab.tsx
import { useMemo } from "react";
import { usageProviderReportsCost, usageRangeQuery, withUsageKey } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/provider-usage";
import { jsx, jsxs } from "react/jsx-runtime";
function SubscriptionUsageTab({
  provider,
  renderSubscription,
  usageTitle,
  usageDescription,
  usageEmptyTitle
}) {
  const { range, setRange } = useUsageRange();
  const usageKey = useUsageKeyFilter(provider);
  const query = useMemo(() => withUsageKey(usageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-6", children: [
    /* @__PURE__ */ jsx(UsageFiltersBar, { range, onRangeChange: setRange, keyFilter: usageKey }),
    renderSubscription(query),
    /* @__PURE__ */ jsx(
      ProviderUsageCard,
      {
        provider,
        title: usageTitle,
        description: usageDescription,
        firstColumnLabel: "Recurso",
        emptyTitle: usageEmptyTitle,
        showCost: usageProviderReportsCost(provider),
        showCoverage: true,
        keyFilter: provider,
        hideFilters: true
      }
    )
  ] });
}

export {
  SubscriptionUsageTab
};
