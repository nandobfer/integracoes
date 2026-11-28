"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Filter } from "lucide-react";
import { Card } from "../ui/card.js";
/** Cartão "Filtros" das listas: título com o contador de registros à direita. */
export function FilterCard({ total, children, targetProps }) {
    return (_jsxs(Card, { className: "flex flex-col gap-3 p-4", ...targetProps, children: [_jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsxs("h2", { className: "flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground", children: [_jsx(Filter, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Filtros"] }), total !== undefined && total > 0 && (_jsxs("span", { className: "rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-primary", children: [total.toLocaleString("pt-BR"), " ", total === 1 ? "REGISTRO" : "REGISTROS"] }))] }), children] }));
}
