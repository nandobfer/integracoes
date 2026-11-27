"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef } from "react";
import { X } from "lucide-react";
import { Button } from "../ui/button.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
/**
 * "Fechar" (X) da barra do console de logs, compartilhado pela janela de logs e pela coluna de
 * debug do formulário. Repassa ref e props ao botão, então funciona dentro de `DialogClose asChild`.
 */
export const DebugConsoleCloseButton = forwardRef(function DebugConsoleCloseButton({ className, ...props }, ref) {
    return (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { ref: ref, type: "button", variant: "ghost", size: "icon", className: className ?? "h-8 w-8", "aria-label": "Fechar", ...props, children: _jsx(X, { className: "h-4 w-4" }) }) }), _jsx(TooltipContent, { children: "Fechar" })] }) }));
});
