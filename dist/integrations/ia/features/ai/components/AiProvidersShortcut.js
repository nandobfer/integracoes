"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Link from "next/link.js";
import { motion } from "framer-motion";
import { ArrowRight, BrainCircuit } from "lucide-react";
import { Button } from "../../../../../react/ui/button.js";
import { useIntegrationsRegistry } from "../../../../../react/provider.js";
import { AI_PROVIDERS_HUB_ID } from "../../../constants.js";
/** Atalho do hub "Agentes" para "Provedores de IA" (provedores, chaves, modelos e consumo; OPE-230). */
export function AiProvidersShortcut() {
    const registry = useIntegrationsRegistry();
    return (_jsxs(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2 }, className: "flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center", "data-testid": "ai-providers-shortcut", children: [_jsx(BrainCircuit, { className: "hidden h-5 w-5 shrink-0 text-primary sm:block", "aria-hidden": true }), _jsxs("p", { className: "min-w-0 flex-1 text-sm text-muted-foreground", children: ["Cada agente escolhe o provedor, o modelo e as reservas. Os provedores, as chaves de API e o consumo ficam em ", _jsx("span", { className: "font-medium text-foreground", children: "Provedores de IA" }), "."] }), _jsx(Button, { asChild: true, size: "sm", variant: "outline", className: "shrink-0 gap-1.5", children: _jsxs(Link, { href: registry.path(AI_PROVIDERS_HUB_ID), children: ["Abrir Provedores de IA", _jsx(ArrowRight, { className: "h-4 w-4", "aria-hidden": true })] }) })] }));
}
