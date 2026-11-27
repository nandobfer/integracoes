"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Aviso compacto dos painéis de consumo (vazio, falha, sem configuração), com ação opcional. */
export function PanelMessage({ icon: Icon, tone = "muted", title, description, children }) {
    const color = tone === "destructive" ? "text-destructive" : tone === "warning" ? "text-warning" : "text-muted-foreground";
    return (_jsxs("div", { className: "flex gap-2 rounded-md bg-muted/40 p-2 text-[11px]", role: tone === "muted" ? "status" : "alert", children: [_jsx(Icon, { className: `mt-0.5 h-3.5 w-3.5 shrink-0 ${color}`, "aria-hidden": true }), _jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [_jsx("p", { className: "font-medium text-foreground", children: title }), description && _jsx("p", { className: "text-muted-foreground", children: description }), children] })] }));
}
