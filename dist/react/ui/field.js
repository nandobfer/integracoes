"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Label } from "./label.js";
/** Campo rotulado de formulário, com a mensagem de erro pt-BR. */
export function Field({ id, label, error, children, className }) {
    return (_jsxs("div", { className: className ?? "space-y-1.5", children: [_jsx(Label, { htmlFor: id, className: "text-xs font-semibold", children: label }), children, error && (_jsx("p", { role: "alert", className: "text-xs text-destructive", children: error }))] }));
}
