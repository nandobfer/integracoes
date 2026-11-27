"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Loader2 } from "lucide-react";
import { Button } from "./button.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";
import { cn } from "../lib/utils.js";
/**
 * Botão de ícone com dica. Bloqueado, continua focável (`aria-disabled`) para a dica explicar o
 * motivo — botão `disabled` não recebe foco nem hover.
 */
export function IconAction({ icon: Icon, label, disabledReason, onClick, tone = "default", busy, className }) {
    const blocked = Boolean(disabledReason) || Boolean(busy);
    return (_jsx(TooltipProvider, { delayDuration: 200, children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": label, "aria-disabled": blocked || undefined, "aria-busy": busy || undefined, onClick: (event) => {
                            event.stopPropagation();
                            if (!blocked)
                                onClick();
                        }, className: cn("h-8 w-8 text-muted-foreground hover:text-foreground", Boolean(disabledReason) && "cursor-not-allowed opacity-40", !disabledReason && tone === "danger" && "text-destructive hover:bg-destructive/10 hover:text-destructive", className), children: busy ? _jsx(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }) : _jsx(Icon, { className: "h-4 w-4", "aria-hidden": true }) }) }), _jsx(TooltipContent, { className: "max-w-64 text-xs", children: disabledReason ?? label })] }) }));
}
