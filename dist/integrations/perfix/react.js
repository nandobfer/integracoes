"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, Settings2, Users } from "lucide-react";
import { defineIntegrationClient } from "../../react/adapter.js";
import { DetailHeader } from "../../react/central/detail/DetailHeader.js";
import { IntegrationTabs } from "../../react/central/tabs/IntegrationTabs.js";
import { useIntegrationTab } from "../../react/central/tabs/useIntegrationTab.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../react/runtime.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { DEFAULT_PERFIX_TEXTS, PerfixRolesOverview, PerfixScopesCard, PerfixVersionCard, SignupSettingsCard } from "./components.js";
import { usePerfixOverview } from "./hooks.js";
import { PERFIX_INTEGRATION_ID, PERFIX_TABS } from "./index.js";
export * from "./components.js";
export * from "./hooks.js";
const ICONS = { geral: Settings2, perfis: Users, escopos: Layers };
const TABS = PERFIX_TABS.map((item) => ({ ...item, icon: ICONS[item.id] }));
const TAB_IDS = PERFIX_TABS.map((item) => item.id);
/** Perfis e escopos lidos uma vez para as abas Perfis e Escopos. */
function OverviewTab({ tab, texts }) {
    const query = usePerfixOverview();
    return (_jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { exit: { opacity: 0 }, children: _jsx(Skeleton, { className: "h-48 w-full" }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar os perfis", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsx(motion.div, { className: "flex flex-col gap-6", initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 }, children: tab === "perfis" ? _jsx(PerfixRolesOverview, { overview: query.data, texts: texts }) : _jsx(PerfixScopesCard, { scopes: query.data.escopos }) }, tab)) }));
}
/**
 * Página da integração Perfix em abas: Geral (versão em uso e o cadastro de novos usuários, que grava pela própria rota
 * com o salvar dele), Perfis (globais e por grupo, só leitura) e Escopos.
 */
export function PerfixEditorForm({ def, data, readOnly, texts = DEFAULT_PERFIX_TEXTS }) {
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(TAB_IDS, "geral", false, () => undefined);
    return (_jsxs(motion.div, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: false }), _jsx(IntegrationTabs, { tabs: TABS, active: tab, onSelect: requestTab, pendingTab: pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\u00E7\u00F5es do Perfix", children: tab === "geral" ? (_jsxs(_Fragment, { children: [_jsx(PerfixVersionCard, {}), _jsx(SignupSettingsCard, { readOnly: readOnly, texts: texts })] })) : (_jsx(OverviewTab, { tab: tab, texts: texts })) })] }, "form"));
}
/** Adaptador de cliente: o editor em abas, com os textos e atalhos do app. */
export function perfixClient(options = {}) {
    const texts = { ...DEFAULT_PERFIX_TEXTS, ...options.texts };
    return defineIntegrationClient({ id: PERFIX_INTEGRATION_ID, editor: (props) => _jsx(PerfixEditorForm, { ...props, texts: texts }) });
}
