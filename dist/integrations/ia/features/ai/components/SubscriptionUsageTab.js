"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { usageProviderReportsCost, usageRangeQuery, withUsageKey } from "../provider-usage.js";
import { useUsageKeyFilter } from "../hooks/useUsageKeyFilter.js";
import { useUsageRange } from "../hooks/useUsageRange.js";
import { ProviderUsageCard } from "./ProviderUsageCard.js";
import { UsageFiltersBar } from "./UsageFiltersBar.js";
/**
 * Aba Consumo de um provedor com assinatura lida por ciclo (OpenCode Go, OPE-167; Command Code, OPE-190): os filtros
 * (período e chave, na URL) uma vez só, acima do card da assinatura e do uso medido do Opex — os dois leem os
 * mesmos filtros.
 */
export function SubscriptionUsageTab({ provider, renderSubscription, usageTitle, usageDescription, usageEmptyTitle, }) {
    const { range, setRange } = useUsageRange();
    const usageKey = useUsageKeyFilter(provider);
    const query = useMemo(() => withUsageKey(usageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
    return (_jsxs("div", { className: "flex flex-col gap-6", children: [_jsx(UsageFiltersBar, { range: range, onRangeChange: setRange, keyFilter: usageKey }), renderSubscription(query), _jsx(ProviderUsageCard, { provider: provider, title: usageTitle, description: usageDescription, firstColumnLabel: "Recurso", emptyTitle: usageEmptyTitle, showCost: usageProviderReportsCost(provider), showCoverage: true, keyFilter: provider, hideFilters: true })] }));
}
