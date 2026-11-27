"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AnimatedNumber } from "../../../../../react/motion/AnimatedNumber.js";
import { formatTokens, formatTokensCompact, formatUsd } from "../provider-usage.js";
const HEADER = "p-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground";
const CELL = "p-2 align-middle";
function Tokens({ value }) {
    return value === null
        ? _jsx("span", { className: "text-muted-foreground", title: "M\u00E9trica n\u00E3o informada", children: "\u2014" })
        // O número completo fica no title; a célula mostra a forma abreviada.
        : _jsx("span", { title: formatTokens(value), children: _jsx(AnimatedNumber, { value: value, formatter: formatTokensCompact, duration: 0.2 }) });
}
function Cost({ value }) {
    return value === null ? _jsx("span", { className: "text-muted-foreground", title: "M\u00E9trica n\u00E3o informada", children: "\u2014" }) : _jsx(AnimatedNumber, { value: value, formatter: formatUsd, duration: 0.2 });
}
function Row({ label, row, bold, showCost }) {
    return (_jsxs("tr", { className: bold ? "border-t bg-muted/30 font-semibold" : "border-t", children: [_jsx("td", { className: CELL, children: label }), _jsx("td", { className: `${CELL} tabular-nums`, children: row.requests.toLocaleString("pt-BR") }), _jsx("td", { className: `${CELL} tabular-nums`, children: _jsx(Tokens, { value: row.inputTokens }) }), _jsx("td", { className: `${CELL} tabular-nums`, children: _jsx(Tokens, { value: row.outputTokens }) }), _jsx("td", { className: `${CELL} tabular-nums`, children: _jsx(Tokens, { value: row.totalTokens }) }), showCost && _jsx("td", { className: `${CELL} tabular-nums`, children: _jsx(Cost, { value: row.costUsd }) })] }));
}
/**
 * Tabela de consumo segmentada por recurso, usada pelos painéis do OpenCode (origem), do JEV e
 * dos provedores diretos (feature de IA ou agente). Métricas desconhecidas aparecem como `—`,
 * nunca como zero; os tokens são abreviados com o número completo no `title`.
 */
export function UsageBreakdownTable({ firstColumnLabel, rows, total, showCost = true }) {
    return (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { className: HEADER, children: firstColumnLabel }), _jsx("th", { className: HEADER, children: "Chamadas" }), _jsx("th", { className: HEADER, children: "Entrada" }), _jsx("th", { className: HEADER, children: "Sa\u00EDda" }), _jsx("th", { className: HEADER, children: "Total" }), showCost && _jsx("th", { className: HEADER, children: "Custo (USD)" })] }) }), _jsxs("tbody", { children: [rows.map((row) => _jsx(Row, { label: row.label, row: row, showCost: showCost }, row.key)), _jsx(Row, { label: "Total", row: total, bold: true, showCost: showCost })] })] }) }));
}
