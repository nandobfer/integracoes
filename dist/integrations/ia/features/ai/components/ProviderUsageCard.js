"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../../react/ui/card.js";
import { Skeleton } from "../../../../../react/ui/skeleton.js";
import { EmptyState } from "../../../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../../../react/runtime.js";
import { formatLogTimestamp } from "../../../../../core/log-format.js";
import { usageRangeQuery, withUsageKey } from "../provider-usage.js";
import { useUsageKeyFilter } from "../hooks/useUsageKeyFilter.js";
import { UsageFiltersBar } from "./UsageFiltersBar.js";
import { useProviderUsage } from "../hooks/useProviderUsage.js";
import { useUsageRange } from "../hooks/useUsageRange.js";
import { UsageBreakdownTable } from "./UsageBreakdownTable.js";
import { UsageRefreshButton } from "./UsageRefreshButton.js";
/**
 * Painel de consumo de um provedor: filtro de período na URL (padrão Último mês), tabela por
 * recurso com o total e notas de cobertura. Métricas ausentes aparecem como `—`; totais parciais
 * são sinalizados, nunca apresentados como medição completa.
 */
export function ProviderUsageCard({ provider, title, description, firstColumnLabel, emptyTitle, showCost = true, showCoverage = false, keyFilter, hideFilters = false }) {
    const reducedMotion = useReducedMotion();
    const { range, setRange, defaults } = useUsageRange();
    const usageKey = useUsageKeyFilter(keyFilter ?? null);
    const query = useMemo(() => withUsageKey(usageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
    const usage = useProviderUsage(provider, query);
    const data = usage.data;
    const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "error" : !data?.rows.length ? "empty" : "data";
    const missing = data
        ? [
            data.missingInputRequests > 0 ? `${data.missingInputRequests.toLocaleString("pt-BR")} sem tokens de entrada` : null,
            data.missingOutputRequests > 0 ? `${data.missingOutputRequests.toLocaleString("pt-BR")} sem tokens de saída` : null,
            data.missingTokenRequests > 0 ? `${data.missingTokenRequests.toLocaleString("pt-BR")} sem tokens totais` : null,
            showCost && data.missingCostRequests > 0 ? `${data.missingCostRequests.toLocaleString("pt-BR")} sem custo` : null,
        ].filter((part) => part !== null)
        : [];
    // "1 sem X, 2 sem Y e 3 sem Z" — vírgulas entre as partes e "e" antes da última.
    const missingText = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} e ${missing[missing.length - 1]}` : missing[0];
    return (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(BarChart3, { className: "h-4 w-4 text-primary", "aria-hidden": true }), title] }), _jsx(UsageRefreshButton, { fetching: usage.isFetching, disabled: query === null, onClick: () => void usage.refetch() })] }), _jsx("p", { className: "text-sm text-muted-foreground", children: description })] }), _jsxs(CardContent, { className: "space-y-4", children: [!hideFilters && _jsx(UsageFiltersBar, { range: range, onRangeChange: setRange, keyFilter: keyFilter ? usageKey : null }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reducedMotion ? 0 : 0.15 }, children: [view === "invalid" && _jsx(ErrorState, { title: "Per\u00EDodo inv\u00E1lido", description: "Selecione datas v\u00E1lidas, com in\u00EDcio anterior ao fim.", onRetry: () => setRange(defaults) }), view === "loading" && _jsxs("div", { className: "space-y-2", role: "status", "aria-label": "Carregando consumo", children: [_jsx(Skeleton, { className: "h-10 w-full" }), _jsx(Skeleton, { className: "h-10 w-full" }), _jsx(Skeleton, { className: "h-10 w-full" })] }), view === "error" && _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar o consumo", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }), view === "empty" && _jsx(EmptyState, { icon: BarChart3, title: emptyTitle, description: keyFilter ? "Selecione outro período ou outra chave para consultar o consumo." : "Selecione outro período para consultar o consumo.", actionLabel: "\u00DAltimo m\u00EAs", onAction: () => setRange(defaults) }), view === "data" && data && (_jsxs("div", { className: "space-y-3", children: [_jsx(UsageBreakdownTable, { firstColumnLabel: firstColumnLabel, rows: data.rows, total: data.total, showCost: showCost }), missing.length > 0 && _jsxs("p", { role: "note", className: "text-xs text-muted-foreground", children: ["Totais parciais: ", missingText, ". M\u00E9tricas desconhecidas n\u00E3o s\u00E3o consideradas zero."] }), showCoverage && data.coverageFrom && _jsxs("p", { className: "text-xs text-muted-foreground", children: ["Medi\u00E7\u00E3o iniciada em ", formatLogTimestamp(data.coverageFrom).slice(0, 16), "."] })] }))] }, view) })] })] }));
}
