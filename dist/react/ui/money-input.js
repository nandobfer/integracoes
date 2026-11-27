"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from "react";
import { Input } from "./input.js";
import { formatNumberBR, parseBankingInputBR } from "../lib/format.js";
import { cn } from "../lib/utils.js";
/**
 * Campo monetário com digitação "bancária" — cópia do campo de valor do formulário de proposta do
 * Smart Desk (`MarketProposalDialog`): prefixo "R$", `formatNumberBR` na exibição e
 * `parseBankingInputBR` na digitação (os dígitos entram pelos centavos).
 */
export const MoneyInput = React.forwardRef(({ value, onChange, prefix = "R$", decimals = 2, className, ...props }, ref) => (_jsxs("div", { className: "relative", children: [_jsx("span", { className: "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground", children: prefix }), _jsx(Input, { ref: ref, type: "text", inputMode: "decimal", value: formatNumberBR(value || 0, decimals), onChange: (event) => onChange(parseBankingInputBR(event.target.value, decimals)), className: cn("pl-10 font-mono", className), ...props })] })));
MoneyInput.displayName = "MoneyInput";
