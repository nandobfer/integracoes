"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function ChartDataTable({ label, columns, rows, }) {
    return (_jsx("div", { className: "sr-only", role: "group", "aria-label": label, children: _jsxs("table", { children: [_jsx("thead", { children: _jsx("tr", { children: columns.map((column) => (_jsx("th", { scope: "col", children: column.label }, column.key))) }) }), _jsx("tbody", { children: rows.map((row, index) => (_jsx("tr", { "data-barra": true, children: columns.map((column) => (_jsx("td", { children: row[column.key] }, column.key))) }, index))) })] }) }));
}
