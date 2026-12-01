"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Link from "next/link.js";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight, SearchX } from "lucide-react";
import { INTEGRATION_UNTESTED_MESSAGE } from "../../core/dto.js";
import { EmptyState } from "../feedback/EmptyState.js";
import { CadastroHeader } from "../list/CadastroHeader.js";
import { CadastroTableCard } from "../list/CadastroTableCard.js";
import { CadastroTableSkeleton } from "../list/CadastroTableSkeleton.js";
import { Badge } from "../ui/badge.js";
import { InDevelopmentBadge } from "../ui/in-development-badge.js";
import { useIntegrationsRegistry } from "../provider.js";
import { useTopLevelIntegrations } from "../hooks/useTopLevelIntegrations.js";
import { useUrlFilters } from "../hooks/useUrlFilters.js";
import { IntegrationStatusDot, SourceBadge } from "./IntegrationBadges.js";
import { IntegrationIcon } from "./IntegrationIcon.js";
import { IntegrationActionDialogs, useIntegrationActionDialogs } from "./IntegrationActionDialogs.js";
import { IntegrationRowActions } from "./IntegrationRowActions.js";
import { IntegrationListFilters } from "./IntegrationListFilters.js";
import { DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA, filterIntegrations, hasActiveIntegrationFilters } from "./integration-filters.js";
/**
 * Lista das integrações. Cada linha é um card clicável (o próprio link navega para a página da
 * integração), com os botões "Testar conexão" e "Logs de debug" fora do link. Mesmo desenho do card
 * dos provedores de IA (`AiProvidersTab`). Na lista principal, o cartão de filtros (busca, origem, situação e
 * configuração, na URL) recorta o que o servidor já liberou; a lista das filhas (`parentId`) fica sem filtros.
 */
export function IntegrationList({ parentId } = {}) {
    const { integrations: all, isLoading, isError } = useTopLevelIntegrations(parentId);
    // Integrações futuras: só a linha informativa, sem status, teste, debug nem edição (só na lista principal).
    const registry = useIntegrationsRegistry();
    const dialogs = useIntegrationActionDialogs();
    const [urlFilters, setFilters, resetFilters] = useUrlFilters(DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA);
    const filters = parentId ? DEFAULT_INTEGRATION_FILTERS : urlFilters;
    const { items: integrations, inDevelopment } = filterIntegrations(all, parentId ? [] : registry.inDevelopment(), filters);
    const visibleCount = integrations.length + inDevelopment.length;
    const emptyByFilter = !isLoading && !isError && visibleCount === 0 && hasActiveIntegrationFilters(filters);
    const reduceMotion = useReducedMotion();
    const rowMotion = {
        initial: { opacity: 0, y: reduceMotion ? 0 : 6 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: reduceMotion ? 0 : -4 },
        transition: { duration: 0.2, ease: "easeOut" },
    };
    return (_jsxs("div", { className: "flex flex-col gap-6", children: [!parentId && _jsx(CadastroHeader, { title: "Integra\u00E7\u00F5es", description: "Servi\u00E7os usados pelo app: status da conex\u00E3o, configura\u00E7\u00E3o e logs de debug" }), !parentId && _jsx(IntegrationListFilters, { filters: filters, setFilters: setFilters, onClear: resetFilters, total: visibleCount }), _jsx(CadastroTableCard, { children: isLoading ? (_jsx(CadastroTableSkeleton, { columns: 4, rows: 6 })) : isError ? (_jsx("p", { className: "p-6 text-center text-sm text-destructive", children: "N\u00E3o foi poss\u00EDvel carregar as integra\u00E7\u00F5es." })) : emptyByFilter ? (_jsx(EmptyState, { icon: SearchX, title: "Nenhuma integra\u00E7\u00E3o encontrada com esses filtros", description: "Revise a busca ou os filtros para ver outras integra\u00E7\u00F5es.", actionLabel: "Limpar filtros", onAction: resetFilters })) : (_jsx("ul", { className: "divide-y", children: _jsxs(AnimatePresence, { initial: false, children: [integrations.map((integration) => (_jsxs(motion.li, { ...rowMotion, className: "flex items-center gap-3 py-3 transition-colors hover:bg-muted/50", children: [_jsx(IntegrationStatusDot, { health: integration.health }), _jsxs(Link, { href: integration.path || registry.path(integration.id), className: "group flex min-w-0 flex-1 items-center gap-3", children: [_jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { className: "flex flex-wrap items-center gap-2 font-medium", children: [_jsx(IntegrationIcon, { icon: integration.icon }), integration.name, _jsx(SourceBadge, { source: integration.source }), integration.testable === false && (_jsx(Badge, { variant: "outline", className: "text-[10px] font-normal text-muted-foreground", title: INTEGRATION_UNTESTED_MESSAGE, children: "Sem teste de conex\u00E3o" })), !integration.configured && (_jsx(Badge, { variant: "outline", className: "text-[10px] font-normal text-muted-foreground", children: "N\u00E3o configurado" }))] }), _jsx("span", { className: "block truncate text-xs text-muted-foreground", title: integration.description, children: integration.description })] }), _jsx(ChevronRight, { className: "h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5", "aria-hidden": true })] }), _jsx(IntegrationRowActions, { onTest: () => dialogs.openTest(integration.id), onDebug: () => dialogs.openDebug(integration.id), canTest: integration.capabilities?.test ?? true, canLogs: integration.capabilities?.logs ?? true, testable: integration.testable ?? true })] }, integration.id))), inDevelopment.map((item) => (_jsxs(motion.li, { ...rowMotion, className: "flex items-center gap-3 py-3 opacity-70", "aria-disabled": "true", children: [_jsx("span", { className: "inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground/30", "aria-hidden": true }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "font-medium text-muted-foreground", children: item.name }), _jsx("p", { className: "truncate text-xs text-muted-foreground", title: item.description, children: item.description })] }), _jsx(InDevelopmentBadge, {})] }, item.id)))] }) })) }), _jsx(IntegrationActionDialogs, { state: dialogs })] }));
}
