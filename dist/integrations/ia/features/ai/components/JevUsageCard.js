"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../../react/ui/card.js";
import { Skeleton } from "../../../../../react/ui/skeleton.js";
import { PresetDateRangeFilter } from "../../../../../react/ui/preset-date-range-filter.js";
import { EmptyState } from "../../../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../../../react/feedback/ErrorState.js";
import { AnimatedNumber } from "../../../../../react/motion/AnimatedNumber.js";
import { FilterGroup } from "../../../../../react/list/FilterGroup.js";
import { apiErrorMessage } from "../../../../../react/runtime.js";
import { formatJevCost, jevUsageRangeQuery } from "../jev-usage.js";
import { useJevUsage } from "../hooks/useJevUsage.js";
import { useUsageKeyFilter } from "../hooks/useUsageKeyFilter.js";
import { withUsageKey } from "../provider-usage.js";
import { USAGE_FILTERS_GRID, UsageKeySelect } from "./UsageKeySelect.js";
import { useUsageRange } from "../hooks/useUsageRange.js";
import { UsageBreakdownTable } from "./UsageBreakdownTable.js";
import { UsageRefreshButton } from "./UsageRefreshButton.js";
function Metric({ label, value, cost = false }) {
    return _jsxs("div", { className: "rounded-lg border bg-muted/30 p-4", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: label }), _jsx("p", { className: "mt-2 break-words text-lg font-semibold tabular-nums", children: value === null ? _jsx("span", { title: "M\u00E9trica n\u00E3o informada", children: "N\u00E3o informado" }) : _jsx(AnimatedNumber, { value: value, formatter: cost ? formatJevCost : undefined, duration: 0.2 }) })] });
}
export function JevUsageCard() {
    const reducedMotion = useReducedMotion();
    const { range, setRange, defaults } = useUsageRange();
    const usageKey = useUsageKeyFilter("jev");
    const query = useMemo(() => withUsageKey(jevUsageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
    const usage = useJevUsage(query);
    const data = usage.data;
    const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "error" : !data?.requests ? "empty" : "data";
    return _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(BarChart3, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Consumo do JEV"] }), _jsx(UsageRefreshButton, { fetching: usage.isFetching, disabled: query === null, onClick: () => void usage.refetch() })] }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Logs retidos por 90 dias. Entrada: US$ 0,042 por milh\u00E3o de tokens; sa\u00EDda gratuita." })] }), _jsxs(CardContent, { className: "space-y-4", children: [_jsxs("div", { className: USAGE_FILTERS_GRID, children: [_jsx(FilterGroup, { label: "Per\u00EDodo", children: _jsx(PresetDateRangeFilter, { startDate: range.usageFrom, endDate: range.usageTo, onChange: (next) => setRange({ usageFrom: next.startDate, usageTo: next.endDate }) }) }), _jsx(UsageKeySelect, { value: usageKey.value, options: usageKey.options, onChange: usageKey.setValue })] }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reducedMotion ? 0 : 0.15 }, children: [view === "invalid" && _jsx(ErrorState, { title: "Per\u00EDodo inv\u00E1lido", description: "Selecione datas v\u00E1lidas, com in\u00EDcio anterior ao fim.", onRetry: () => setRange(defaults) }), view === "loading" && _jsxs("div", { className: "space-y-4", role: "status", "aria-label": "Carregando consumo", children: [_jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [_jsx(Skeleton, { className: "h-24" }), _jsx(Skeleton, { className: "h-24" })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Skeleton, { className: "h-8 w-full" }), _jsx(Skeleton, { className: "h-8 w-full" }), _jsx(Skeleton, { className: "h-8 w-full" })] })] }), view === "error" && _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar o consumo", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }), view === "empty" && _jsx(EmptyState, { icon: BarChart3, title: "Nenhum uso do JEV neste per\u00EDodo", description: "Selecione outro per\u00EDodo ou outra chave para consultar o consumo.", actionLabel: "\u00DAltimo m\u00EAs", onAction: () => setRange(defaults) }), view === "data" && data && _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [_jsx(Metric, { label: "Tokens totais", value: data.totalTokens }), _jsx(Metric, { label: "Custo acumulado (USD)", value: data.costUsd, cost: true }), _jsx(Metric, { label: "Tokens de entrada conhecidos", value: data.inputTokens }), _jsx(Metric, { label: "Tokens de sa\u00EDda conhecidos", value: data.outputTokens })] }), _jsx(UsageBreakdownTable, { firstColumnLabel: "Recurso", rows: data.features.map((row) => ({ key: row.feature, ...row })), total: { requests: data.requests, inputTokens: data.inputTokens, outputTokens: data.outputTokens, totalTokens: data.totalTokens, costUsd: data.costUsd } }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [data.requests.toLocaleString("pt-BR"), " chamada(s) \u00B7 ", data.failedRequests.toLocaleString("pt-BR"), " falha(s) na requisi\u00E7\u00E3o"] }), data.reconstructedRequests > 0 && _jsxs("p", { role: "note", className: "rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-muted-foreground", children: ["Parte deste consumo foi reconstru\u00EDda por rateio; valores por per\u00EDodo s\u00E3o aproximados. ", data.reconstructedRequests.toLocaleString("pt-BR"), " registro(s) hist\u00F3rico(s), sem separa\u00E7\u00E3o entre entrada e sa\u00EDda."] }), (data.missingTokenRequests > 0 || data.missingCostRequests > 0) && _jsxs("p", { role: "note", className: "text-xs text-muted-foreground", children: ["Totais parciais: ", data.missingTokenRequests, " registro(s) sem tokens totais e ", data.missingCostRequests, " sem custo. M\u00E9tricas desconhecidas n\u00E3o s\u00E3o consideradas zero."] })] })] }, view) })] })] });
}
