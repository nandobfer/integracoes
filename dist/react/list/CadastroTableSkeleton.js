"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Skeleton } from "../ui/skeleton.js";
import { cn } from "../lib/utils.js";
export function CadastroTableSkeleton({ columns = 5, rows = 8, className }) {
    return (_jsx("div", { className: cn("w-full", className), children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse", children: [_jsx("thead", { children: _jsx("tr", { className: "border-b", children: Array.from({ length: columns }).map((_, i) => (_jsx("th", { className: "text-left p-3 font-medium text-xs uppercase tracking-wider text-muted-foreground", children: _jsx(Skeleton, { className: "h-4 w-24 opacity-60" }) }, i))) }) }), _jsx("tbody", { children: Array.from({ length: rows }).map((_, i) => (_jsx("tr", { className: "border-b", children: Array.from({ length: columns }).map((_, j) => (_jsx("td", { className: "p-3", children: _jsxs("div", { className: "flex items-center gap-2", children: [j === 0 && _jsx(Skeleton, { className: "h-6 w-6 rounded-full" }), _jsx(Skeleton, { className: cn("h-3", j === 0 ? "w-32" : j === columns - 1 ? "w-8 ml-auto" : "w-24") })] }) }, j))) }, i))) })] }) }) }));
}
