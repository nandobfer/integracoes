"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BrainCircuit } from "lucide-react";
import { DetailActions } from "../../../../../react/central/detail/DetailActions.js";
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader.js";
import { GeneralCard } from "../../../../../react/central/detail/GeneralCard.js";
import { IntegrationTabs } from "../../../../../react/central/tabs/IntegrationTabs.js";
import { useIntegrationTab } from "../../../../../react/central/tabs/useIntegrationTab.js";
import { AiProvidersTab } from "./AiProvidersTab.js";
export const AI_PROVIDERS_TAB_ID = "provedores";
const noop = () => undefined;
/**
 * Página "Inteligência Artificial": aba Provedores (lista dos provedores, provedores customizados e
 * as opções gerais do hub) e as abas extras do app. Links antigos de abas abrem a atual (`aliases`).
 * Trocar de aba com alterações pede descarte.
 */
export function AiEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, tabs = [], aliases, useHubEffects = noop }) {
    useHubEffects();
    const [tabDirty, setTabDirty] = useState(false);
    const [resetKey, setResetKey] = useState(0);
    const tabDefs = useMemo(() => [{ id: AI_PROVIDERS_TAB_ID, label: "Provedores", icon: BrainCircuit }, ...tabs.map(({ id, label, icon }) => ({ id, label, icon }))], [tabs]);
    const tabIds = useMemo(() => tabDefs.map((item) => item.id), [tabDefs]);
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(tabIds, AI_PROVIDERS_TAB_ID, dirty || tabDirty, () => {
        onUndo();
        setTabDirty(false);
        setResetKey((value) => value + 1);
    }, undefined, aliases);
    return (_jsxs(motion.form, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", onSubmit: (event) => {
            event.preventDefault();
            if (tab === AI_PROVIDERS_TAB_ID && dirty)
                void onSave();
        }, children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: false }), _jsxs(IntegrationTabs, { tabs: tabDefs, active: tab, onSelect: requestTab, pendingTab: pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\u00E7\u00F5es de Intelig\u00EAncia Artificial", children: [tab === AI_PROVIDERS_TAB_ID && (_jsxs(_Fragment, { children: [_jsx(AiProvidersTab, {}), _jsx(GeneralCard, { draft: draft, setDraft: setDraft }), _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: onUndo })] })), tabs.map(({ id, component: Tab }) => (tab === id ? _jsx(Tab, { onDirtyChange: setTabDirty }, `${id}-${resetKey}`) : null))] })] }, "form"));
}
