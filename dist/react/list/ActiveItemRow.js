"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Check, Pencil, Trash2 } from "lucide-react";
import { Badge } from "../ui/badge.js";
import { Button } from "../ui/button.js";
import { cn } from "../lib/utils.js";
/** Dimensões de um card no skeleton das listas (mesma altura do card com nome e sublabel). */
export const ACTIVE_ITEM_ROW_SKELETON_CLASS = "h-[62px] w-full rounded-lg";
const stop = (event) => event.stopPropagation();
/**
 * Card de uma lista com itens em uso (contas dos providers do OpenCode, uma em uso; chaves de API dos
 * provedores de IA, várias em uso com `onDeactivate`). O selo "Em uso" fica à direita do nome, compacto, sem mudar a altura da linha do nome
 * (`h-5`). O card inteiro ativa o item: um `<button>` real cobre o card (Tab + Enter/Espaço nativos) e
 * as ações ficam numa camada acima dele, sem botão dentro de botão. As ações aparecem no hover ou no
 * foco do card (sempre visíveis em telas de toque) e continuam no DOM para o teclado.
 */
export function ActiveItemRow({ label, sublabel, active, activateLabel, activateDisabled, activatable = true, onActivate, onDeactivate, deactivateLabel, onRename, onRemove, badges, actions, editing, children }) {
    const clickable = (!active || Boolean(onDeactivate)) && !editing && activatable;
    const buttonLabel = active ? (deactivateLabel ?? activateLabel) : activateLabel;
    return (_jsxs(motion.li, { layout: "position", initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.18 }, "aria-busy": clickable && activateDisabled ? true : undefined, "data-active": active ? "true" : undefined, className: cn("group relative rounded-lg border bg-card px-3.5 py-3 transition-colors", active ? "border-primary/60 bg-primary/5" : clickable && "hover:border-primary/40 hover:bg-accent/40 focus-within:border-primary/40", active && clickable && "hover:bg-primary/10", clickable && activateDisabled && "opacity-70"), children: [active ? _jsx("span", { className: "absolute inset-y-2.5 left-0 w-0.5 rounded-full bg-primary", "aria-hidden": true }) : null, clickable ? (_jsx("button", { type: "button", "aria-label": buttonLabel, title: buttonLabel, "aria-pressed": onDeactivate ? active : undefined, disabled: activateDisabled, onClick: active ? onDeactivate : onActivate, className: "absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-progress" })) : null, editing ?? (_jsxs("div", { className: "pointer-events-none relative flex flex-wrap items-center gap-2", children: [_jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { "data-slot": "item-title", className: "flex h-5 min-w-0 items-center gap-1.5", children: [_jsx("span", { className: "truncate text-sm font-medium", children: label }), active ? (_jsx(motion.span, { className: "flex shrink-0", initial: { scale: 0.8, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 0.18 }, children: _jsxs(Badge, { className: "h-4 gap-0.5 px-1.5 py-0 text-[10px] leading-none", children: [_jsx(Check, { className: "h-2.5 w-2.5", "aria-hidden": true }), "Em uso"] }) }, "active")) : null, badges] }), sublabel ? _jsx("span", { className: "block text-[11px] text-muted-foreground", children: sublabel }) : null] }), _jsxs("div", { "data-slot": "item-actions", onClick: stop, className: "pointer-events-auto relative z-10 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100", children: [actions, onRename ? (_jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Renomear ${label}`, title: "Renomear", onClick: onRename, children: _jsx(Pencil, { className: "h-4 w-4", "aria-hidden": true }) })) : null, onRemove ? (_jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8 text-destructive hover:text-destructive", "aria-label": `Remover ${label}`, title: "Remover", onClick: onRemove, children: _jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }) })) : null] })] })), _jsx("div", { className: "pointer-events-none relative", children: children })] }));
}
