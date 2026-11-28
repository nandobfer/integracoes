"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Link from "next/link";
import { motion } from "framer-motion";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { useTargetProps } from "../../react/provider.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { EXA_INTEGRATION_ID } from "./index.js";
/** "Onde é usado" na integração Exa.ai: quem o app informou que usa o motor, com o atalho para a configuração. */
export function ExaUsageCard({ usages }) {
    const target = useTargetProps("exa.onde-usado");
    if (!usages.length)
        return null;
    return (_jsx(motion.div, { ...cardMotion, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Onde \u00E9 usado" }), _jsx(CardDescription, { children: "O Exa.ai \u00E9 o motor de busca na web destes recursos." })] }), _jsx(CardContent, { children: _jsx("ul", { className: "divide-y", children: usages.map((item) => (_jsxs("li", { className: "flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-medium", children: item.label }), _jsx("p", { className: "text-sm text-muted-foreground", children: item.description })] }), item.href && (_jsx(Link, { href: item.href, className: "shrink-0 text-sm font-medium text-primary hover:underline", children: "Abrir a configura\u00E7\u00E3o" }))] }, item.label))) }) })] }) }));
}
/** Adaptador de cliente: o card "Onde é usado" no editor padrão, com os usos informados pelo app. */
export function exaClient(options = {}) {
    const usages = options.usages ?? [];
    return defineIntegrationClient({ id: EXA_INTEGRATION_ID, cards: () => _jsx(ExaUsageCard, { usages: usages }) });
}
