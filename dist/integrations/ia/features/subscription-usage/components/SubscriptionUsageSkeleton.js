"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Skeleton } from "../../../../../react/ui/skeleton.js";
import { USAGE_CHART_HEIGHT, USAGE_HEADER_ROW, USAGE_WINDOWS_GRID } from "./layout.js";
/** Carregamento com a mesma estrutura do resultado: % grande e status, três janelas, gráfico com a faixa de datas e o rodapé. */
export function SubscriptionUsageSkeleton() {
    return (_jsxs("div", { className: "space-y-5", role: "status", "aria-label": "Carregando consumo da assinatura", children: [_jsxs("div", { className: USAGE_HEADER_ROW, children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Skeleton, { className: "h-8 w-24" }), _jsx(Skeleton, { className: "h-4 w-80" })] }), _jsx(Skeleton, { className: "mt-1 h-3 w-36" })] }), _jsx("div", { className: USAGE_WINDOWS_GRID, children: [0, 1, 2].map((index) => (_jsxs("div", { className: "space-y-1", children: [_jsx(Skeleton, { className: "h-3 w-full" }), _jsx(Skeleton, { className: "h-1.5 w-full" })] }, index))) }), _jsxs("div", { className: "space-y-3", children: [_jsx(Skeleton, { className: "w-full", style: { height: USAGE_CHART_HEIGHT } }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx(Skeleton, { className: "h-4 w-40" }), _jsx(Skeleton, { className: "h-4 w-56" })] })] })] }));
}
