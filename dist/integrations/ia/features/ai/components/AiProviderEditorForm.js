"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { BarChart3, Cpu, Settings2 } from "lucide-react";
import { isCardManagedField } from "../../../../../index.js";
import { aiProviderOfIntegration, isCustomAiProviderId } from "../../../ai/providers.js";
import { DetailActions } from "../../../../../react/central/detail/DetailActions.js";
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader.js";
import { PublicFieldsCard } from "../../../../../react/central/detail/PublicFieldsCard.js";
import { SecretFieldsCard } from "../../../../../react/central/detail/SecretFieldsCard.js";
import { IntegrationTabs } from "../../../../../react/central/tabs/IntegrationTabs.js";
import { useIntegrationTab } from "../../../../../react/central/tabs/useIntegrationTab.js";
import { aiAppName } from "../../../config.js";
import { isAiApiKeyProviderId } from "../api-keys.js";
import { isUsageProviderId, usageProviderReportsCost } from "../provider-usage.js";
import { ApiKeysCard } from "./api-keys/ApiKeysCard.js";
import { AiModelsCard } from "./AiModelsCard.js";
import { JevUsageCard } from "./JevUsageCard.js";
import { CommandCodeUsageTab } from "./CommandCodeUsageTab.js";
import { OpencodeGoUsageTab } from "./OpencodeGoUsageTab.js";
import { OpencodeUsageCard } from "./OpencodeUsageCard.js";
import { ProviderUsageCard } from "./ProviderUsageCard.js";
import { CustomProviderCard } from "./custom/CustomProviderCard.js";
import { VercelGatewayCreditsCard } from "./VercelGatewayCreditsCard.js";
const CONFIG_TAB = { id: "configuracao", label: "Configuração", icon: Settings2 };
const MODELS_TAB = { id: "modelos", label: "Modelos", icon: Cpu };
const USAGE_TAB = { id: "consumo", label: "Consumo", icon: BarChart3 };
/**
 * Página de um provedor de IA em abas: Configuração (campos, segredos, Chaves de API e ações),
 * Modelos (lista do provedor), as abas extras do app e Consumo (uso medido). O OpenCode tem o painel
 * por origem e o JEV o painel por feature; os provedores diretos mostram tokens (e o custo, quando o
 * provedor informa); OpenCode Go e Command Code mostram também a assinatura. Trocar de aba com
 * alterações pede descarte.
 */
export function AiProviderEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, readOnly, capabilities, providerTabs = {} }) {
    const provider = aiProviderOfIntegration(def.id);
    const extras = useMemo(() => (provider && !isCustomAiProviderId(provider.id) ? (providerTabs[provider.id] ?? []) : []), [provider, providerTabs]);
    const tabs = useMemo(() => {
        if (!provider)
            return [CONFIG_TAB];
        const before = extras.filter((tab) => tab.position === "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }));
        const after = extras.filter((tab) => tab.position !== "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }));
        return [CONFIG_TAB, ...before, MODELS_TAB, ...after, USAGE_TAB];
    }, [provider, extras]);
    const allowed = useMemo(() => tabs.map((tab) => tab.id), [tabs]);
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(allowed, "configuracao", dirty, onUndo);
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    // A API key dos provedores de chaveiro é gerenciada pelo card "Chaves de API", não pelos campos privados.
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field) && !field.keyRing);
    const keyRingProvider = provider && isAiApiKeyProviderId(provider.id) ? provider.id : null;
    const regularFields = def.publicFields.filter((field) => !field.group);
    return (_jsxs(motion.form, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", onSubmit: (event) => {
            event.preventDefault();
            if (tab === "configuracao" && dirty && !readOnly)
                void onSave();
        }, children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: def.secretFields.length > 0 }), _jsxs(IntegrationTabs, { tabs: tabs, active: tab, onSelect: requestTab, pendingTab: pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\u00E7\u00F5es do provedor de IA", children: [tab === "configuracao" && (_jsxs(_Fragment, { children: [provider && isCustomAiProviderId(provider.id) && _jsx(CustomProviderCard, { providerId: provider.id }), keyRingProvider && provider && _jsx(ApiKeysCard, { provider: keyRingProvider, providerName: provider.name }), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, canReveal: capabilities.reveal }), regularFields.length > 0 && _jsx(PublicFieldsCard, { fields: regularFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly }), !readOnly && _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: onUndo })] })), tab === "modelos" && provider && _jsx(AiModelsCard, { provider: provider.id, dirty: dirty }), extras.map(({ id, component: Extra }) => (tab === id ? _jsx(Extra, { dirty: dirty }, id) : null)), tab === "consumo" && provider?.id === "jev" && _jsx(JevUsageCard, {}), tab === "consumo" && provider?.id === "opencode" && _jsx(OpencodeUsageCard, {}), tab === "consumo" && provider?.id === "opencode-go" && _jsx(OpencodeGoUsageTab, {}), tab === "consumo" && provider?.id === "command-code" && _jsx(CommandCodeUsageTab, {}), tab === "consumo" && provider?.id === "vercel-gateway" && _jsx(VercelGatewayCreditsCard, {}), tab === "consumo" && provider && isUsageProviderId(provider.id) && provider.id !== "opencode-go" && provider.id !== "command-code" && (_jsx(ProviderUsageCard, { provider: provider.id, title: `Consumo do ${provider.name}`, description: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). ${usageProviderReportsCost(provider.id) ? "O custo é o informado pelo provedor em cada resposta." : "Este provedor não informa custo por requisição: a tela mostra apenas tokens."} O histórico anterior ao início da medição não é somado.`, firstColumnLabel: "Recurso", emptyTitle: `Nenhum uso do ${provider.name} neste período`, showCost: usageProviderReportsCost(provider.id), showCoverage: true, keyFilter: keyRingProvider ?? undefined }))] })] }, "form"));
}
