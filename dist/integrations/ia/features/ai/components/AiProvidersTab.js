"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import Link from "next/link.js";
import { motion } from "framer-motion";
import { ChevronRight, Plus } from "lucide-react";
import { Button } from "../../../../../react/ui/button.js";
import { Badge } from "../../../../../react/ui/badge.js";
import { Card, CardContent, CardDescription, CardHeaderWithActions, CardTitle } from "../../../../../react/ui/card.js";
import { Skeleton } from "../../../../../react/ui/skeleton.js";
import { ErrorState } from "../../../../../react/feedback/ErrorState.js";
import { TableAction } from "../../../../../react/list/TableAction.js";
import { useIntegrationsRegistry } from "../../../../../react/provider.js";
import { IntegrationStatusDot } from "../../../../../react/central/IntegrationBadges.js";
import { IntegrationTestDialog } from "../../../../../react/central/IntegrationTestDialog.js";
import { useIntegrations } from "../../../../../react/hooks/useIntegrations.js";
import { useIntegrationStatusLive } from "../../../../../react/hooks/useIntegrationStatusLive.js";
import { useAiCustomProvidersRealtime } from "../hooks/useAiCustomProviders.js";
import { CustomProviderDialog } from "./custom/CustomProviderDialog.js";
import { AI_PROVIDERS_HUB_ID } from "../../../constants.js";
/** Provedores de IA integrados (fixos e customizados): status, teste de conexão, acesso à página de cada um e "Adicionar provedor customizado". */
export function AiProvidersTab() {
    const registry = useIntegrationsRegistry();
    const { data = [], isLoading, isError, refetch } = useIntegrations();
    // Integrações hospedadas como aba (Cotação do dólar, Preços de modelos) não são provedores.
    const providers = data.filter((integration) => integration.parent === AI_PROVIDERS_HUB_ID && !integration.hostTab);
    const [testing, setTesting] = useState(null);
    const [adding, setAdding] = useState(false);
    useIntegrationStatusLive(providers.map((provider) => provider.id));
    useAiCustomProvidersRealtime();
    return (_jsxs(Card, { children: [_jsxs(CardHeaderWithActions, { actions: _jsxs(Button, { type: "button", size: "sm", className: "gap-1.5", onClick: () => setAdding(true), children: [_jsx(Plus, { className: "h-4 w-4", "aria-hidden": true }), "Adicionar provedor customizado"] }), children: [_jsx(CardTitle, { className: "text-base", children: "Provedores" }), _jsx(CardDescription, { children: "Configure cada provedor na pr\u00F3pria p\u00E1gina. Os agentes escolhem entre os provedores conectados." })] }), _jsx(CardContent, { className: "p-0", children: isLoading ? (_jsxs("div", { className: "space-y-2 p-4", children: [_jsx(Skeleton, { className: "h-14 w-full" }), _jsx(Skeleton, { className: "h-14 w-full" })] })) : isError ? (_jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar os provedores", description: "Tente novamente.", onRetry: () => void refetch() })) : (_jsx(motion.ul, { initial: "hidden", animate: "visible", variants: { visible: { transition: { staggerChildren: 0.05 } } }, className: "divide-y border-t", children: providers.map((provider) => (_jsxs(motion.li, { variants: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } }, transition: { duration: 0.2 }, className: "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50", children: [_jsx(IntegrationStatusDot, { health: provider.health }), _jsxs(Link, { href: provider.path || registry.path(provider.id), className: "group flex min-w-0 flex-1 items-center gap-3", children: [_jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { className: "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-medium", children: [_jsx("span", { className: "min-w-0 truncate", children: provider.name }), !provider.configured && (_jsx(Badge, { variant: "outline", className: "shrink-0 whitespace-nowrap text-[10px] font-normal text-muted-foreground", children: "N\u00E3o configurado" }))] }), _jsx("span", { className: "block truncate text-xs text-muted-foreground", title: provider.description, children: provider.description })] }), _jsx(ChevronRight, { className: "h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5", "aria-hidden": true })] }), (provider.capabilities?.test ?? true) && _jsx(TableAction, { type: "test", onClick: () => setTesting(provider.id) })] }, provider.id))) })) }), _jsx(IntegrationTestDialog, { integrationId: testing, onOpenChange: (open) => !open && setTesting(null) }), _jsx(CustomProviderDialog, { target: null, open: adding, onOpenChange: setAdding })] }));
}
