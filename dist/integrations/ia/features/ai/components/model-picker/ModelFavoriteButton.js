"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../../../../../react/ui/tooltip.js";
import { cn } from "../../../../../../react/lib/utils.js";
export const FAVORITE_MODEL_LABEL = "Favoritar modelo";
export const UNFAVORITE_MODEL_LABEL = "Remover dos favoritos";
/**
 * Estrela de favorito de uma opção de modelo. O clique do mouse não tira o foco da busca (↑/↓ seguem
 * funcionando); pelo teclado, Tab chega na estrela e Espaço/Enter alterna.
 */
export function ModelFavoriteButton({ favorite, onToggle }) {
    const reduce = useReducedMotion();
    const label = favorite ? UNFAVORITE_MODEL_LABEL : FAVORITE_MODEL_LABEL;
    return (_jsx(TooltipProvider, { delayDuration: 300, children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx("button", { type: "button", "aria-label": label, "aria-pressed": favorite, onMouseDown: (event) => event.preventDefault(), onClick: (event) => {
                            event.stopPropagation();
                            onToggle();
                        }, className: "flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", children: _jsx(motion.span, { initial: reduce ? false : { scale: 0.6 }, animate: { scale: 1 }, transition: { type: "spring", stiffness: 500, damping: 18 }, className: "flex", children: _jsx(Star, { "aria-hidden": true, className: cn("size-4", favorite && "fill-primary text-primary") }) }, favorite ? "on" : "off") }) }), _jsx(TooltipContent, { className: "text-xs", children: label })] }) }));
}
