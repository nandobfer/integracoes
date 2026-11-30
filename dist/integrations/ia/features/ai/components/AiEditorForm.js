"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation.js";
import { motion } from "framer-motion";
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader.js";
import { IntegrationTabs } from "../../../../../react/central/tabs/IntegrationTabs.js";
import { TAB_PARAM, useIntegrationTab } from "../../../../../react/central/tabs/useIntegrationTab.js";
import { useIntegrationsRegistry } from "../../../../../react/provider.js";
import { AI_PROVIDERS_HUB_ID } from "../../../constants.js";
import { AiProvidersShortcut } from "./AiProvidersShortcut.js";
/**
 * Id da antiga aba Provedores do hub (antes da OPE-230). `?aba=provedores` em `/integracoes/ia` leva à integração
 * "Provedores de IA" (decisão D2 do dono).
 */
export const AI_PROVIDERS_TAB_ID = "provedores";
const noop = () => undefined;
/**
 * Página "Agentes" (OPE-230): uma aba por agente/feature do app (a primeira é a padrão) e o atalho para
 * "Provedores de IA", onde ficam os provedores, as chaves e o consumo. Links antigos de abas abrem a atual
 * (`aliases`); `?aba=provedores` leva aos provedores. Trocar de aba com alterações pede descarte.
 */
export function AiEditorForm({ def, data, dirty, onSave, onUndo, tabs = [], aliases, useHubEffects = noop }) {
    useHubEffects();
    const router = useRouter();
    const registry = useIntegrationsRegistry();
    const [tabDirty, setTabDirty] = useState(false);
    const [resetKey, setResetKey] = useState(0);
    const tabDefs = useMemo(() => tabs.map(({ id, label, icon }) => ({ id, label, icon })), [tabs]);
    const tabIds = useMemo(() => tabDefs.map((item) => item.id), [tabDefs]);
    const fallback = tabIds[0] ?? "";
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(tabIds, fallback, dirty || tabDirty, () => {
        onUndo();
        setTabDirty(false);
        setResetKey((value) => value + 1);
    }, undefined, aliases);
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get(TAB_PARAM) === AI_PROVIDERS_TAB_ID)
            router.replace(registry.path(AI_PROVIDERS_HUB_ID));
    }, [router, registry]);
    return (_jsxs(motion.form, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", onSubmit: (event) => {
            event.preventDefault();
            if (dirty)
                void onSave();
        }, children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: false }), _jsx(AiProvidersShortcut, {}), tabDefs.length > 0 && (_jsx(IntegrationTabs, { tabs: tabDefs, active: tab, onSelect: requestTab, pendingTab: pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: `Seções de ${def.name}`, children: tabs.map(({ id, component: Tab }) => (tab === id ? _jsx(Tab, { onDirtyChange: setTabDirty }, `${id}-${resetKey}`) : null)) }))] }, "form"));
}
