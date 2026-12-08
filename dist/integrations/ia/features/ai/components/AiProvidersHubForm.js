"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { DollarSign, Plug, Settings2, Tags } from "lucide-react";
import { isHostedIntegration } from "../../../../../core/definition.js";
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader.js";
import { HostedIntegrationPanel } from "../../../../../react/central/detail/HostedIntegrationPanel.js";
import { IntegrationTabs } from "../../../../../react/central/tabs/IntegrationTabs.js";
import { useIntegrationTab } from "../../../../../react/central/tabs/useIntegrationTab.js";
import { useIntegrationsRegistry } from "../../../../../react/provider.js";
import { AI_FX_PTAX_TAB_ID, AI_MODELS_DEV_TAB_ID, AI_PROVIDERS_HUB_ID, AI_PROVIDERS_LIST_TAB_ID } from "../../../constants.js";
import { AiProvidersTab } from "./AiProvidersTab.js";
const PROVIDERS_TAB = { id: AI_PROVIDERS_LIST_TAB_ID, label: "Provedores", icon: Plug };
/** Rótulo curto e ícone das abas hospedadas conhecidas (as fontes de custo); as demais usam o nome da integração. */
const HOSTED_TAB_LOOK = {
    [AI_FX_PTAX_TAB_ID]: { label: "Cotação do dólar", icon: DollarSign },
    [AI_MODELS_DEV_TAB_ID]: { label: "Preços de modelos", icon: Tags },
};
/**
 * Página "Provedores de IA" (OPE-230): a lista dos provedores fixos e customizados (status, teste, página de cada um)
 * e "Adicionar provedor customizado". Sem campos próprios: cada provedor se configura na própria página. Com integrações
 * hospedadas nela (OPE-263: "Cotação do dólar" e "Preços de modelos", `aiCostIntegrations({ inProvidersHub: true })`),
 * a página ganha abas: "Provedores" (padrão) e uma aba por integração hospedada, com os campos, o teste e os logs dela.
 */
export function AiProvidersHubForm({ def, data }) {
    const registry = useIntegrationsRegistry();
    const hosted = useMemo(() => registry.children(AI_PROVIDERS_HUB_ID).filter(isHostedIntegration), [registry]);
    const tabs = useMemo(() => [PROVIDERS_TAB, ...hosted.map((item) => ({ id: item.hostTab, label: HOSTED_TAB_LOOK[item.hostTab]?.label ?? item.name, icon: HOSTED_TAB_LOOK[item.hostTab]?.icon ?? Settings2 }))], [hosted]);
    const tabIds = useMemo(() => tabs.map((tab) => tab.id), [tabs]);
    const [tabDirty, setTabDirty] = useState(false);
    // Gravação em andamento na aba: ref atualizada no próprio envio (síncrona), lida na seleção e na confirmação do descarte.
    const savingRef = useRef(false);
    const setTabPending = useCallback((pending) => {
        savingRef.current = pending;
    }, []);
    const [resetKey, setResetKey] = useState(0);
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(tabIds, AI_PROVIDERS_LIST_TAB_ID, tabDirty, () => {
        setTabDirty(false);
        setResetKey((value) => value + 1);
    });
    const active = hosted.find((item) => item.hostTab === tab);
    // Com uma gravação em andamento, a troca de aba espera: descartar não cancelaria o envio já feito.
    const waitForSave = () => toast.info("Aguarde o salvamento terminar para trocar de aba.");
    const selectTab = (next) => {
        if (savingRef.current && next !== tab) {
            waitForSave();
            return;
        }
        requestTab(next);
    };
    // Um descarte já aberto também revalida: se a gravação começou depois, a confirmação é recusada e a aba fica.
    const confirmTabDiscard = () => {
        if (savingRef.current) {
            cancelDiscard();
            waitForSave();
            return;
        }
        confirmDiscard();
    };
    return (_jsxs(motion.div, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: false }), hosted.length === 0 ? (_jsx(AiProvidersTab, {})) : (_jsx(IntegrationTabs, { tabs: tabs, active: tab, onSelect: selectTab, pendingTab: pendingTab, onConfirmDiscard: confirmTabDiscard, onCancelDiscard: cancelDiscard, label: "Se\u00E7\u00F5es dos provedores de IA", children: active ? _jsx(HostedIntegrationPanel, { id: active.id, onDirtyChange: setTabDirty, onPendingChange: setTabPending }, `${active.id}-${resetKey}`) : _jsx(AiProvidersTab, {}) }))] }, "form"));
}
