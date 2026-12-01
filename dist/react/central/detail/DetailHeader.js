"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import Link from "next/link.js";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Button } from "../../ui/button.js";
import { useIntegrationsRegistry } from "../../provider.js";
import { useIntegrationName } from "../../hooks/useIntegrations.js";
import { formatLogTimestamp } from "../../../core/log-format.js";
import { INTEGRATION_UNTESTED_MESSAGE } from "../../../core/dto.js";
import { IntegrationStatusDot } from "../IntegrationBadges.js";
import { IntegrationIcon } from "../IntegrationIcon.js";
import { DebugToggleButton } from "./DebugToggleButton.js";
/** Cabeçalho (voltar, nome, status, última alteração, botão dos logs de debug à direita) e aviso de chave de criptografia ausente. */
export function DetailHeader({ def, data, hasAnySecret, back: customBack }) {
    // Integração-filha (ex.: provedor de IA) volta para a página da mãe.
    const registry = useIntegrationsRegistry();
    const parentName = useIntegrationName(def.parent ?? "");
    const back = customBack ?? (def.parent ? { href: registry.path(def.parent), label: `Voltar para ${parentName}` } : { href: registry.basePath, label: "Voltar para Integrações" });
    return (_jsxs(_Fragment, { children: [_jsxs(motion.div, { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, className: "flex items-start gap-3", children: [_jsx(Button, { asChild: true, variant: "ghost", size: "icon", className: "mt-0.5", "aria-label": back.label, children: _jsx(Link, { href: back.href, children: _jsx(ArrowLeft, { className: "h-4 w-4" }) }) }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("h1", { className: "flex items-center gap-3 text-lg font-semibold md:text-2xl", children: [_jsx(IntegrationIcon, { icon: def.icon, className: "h-5 w-5" }), def.name, _jsx(IntegrationStatusDot, { health: data.health })] }), _jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: def.description }), data.health.status === "untested" && _jsxs("p", { className: "mt-1 text-xs text-muted-foreground", children: [INTEGRATION_UNTESTED_MESSAGE, "."] }), data.updatedAt && (_jsxs("p", { className: "mt-1 text-xs text-muted-foreground", children: ["\u00DAltima altera\u00E7\u00E3o em ", formatLogTimestamp(data.updatedAt).slice(0, 16)] }))] }), _jsx(DebugToggleButton, {})] }), _jsx(AnimatePresence, { children: hasAnySecret && !data.encryptionKeyConfigured && (_jsxs(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200", children: [_jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0" }), "Chave de criptografia ausente no servidor (INTEGRATIONS_ENCRYPTION_KEY). Os campos privados continuam sendo lidos do .env e n\u00E3o podem ser alterados por aqui."] })) })] }));
}
