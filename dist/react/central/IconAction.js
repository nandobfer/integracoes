"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from "../ui/button.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
import { cn } from "../lib/utils.js";
/** Botão somente-ícone com tooltip e rótulo acessível. */
export function IconAction({ label, icon, className, variant = "ghost", ...props }) {
    return (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: variant, size: "icon", className: cn("h-8 w-8", className), "aria-label": label, ...props, children: icon }) }), _jsx(TooltipContent, { children: label })] }) }));
}
