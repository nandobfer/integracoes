"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { useQueries } from "@tanstack/react-query";
import { CalendarClock, Settings2 } from "lucide-react";
import { integrationDetailKey } from "../../hooks/useIntegrations.js";
import { integrationsApi } from "../../runtime.js";
import { useIntegrationsContext } from "../../provider.js";
import { ApiDocsCard } from "./ApiDocsCard.js";
import { CronJobsCard } from "./CronJobsCard.js";
import { DetailActions } from "./DetailActions.js";
import { DetailHeader } from "./DetailHeader.js";
import { GeneralCard } from "./GeneralCard.js";
import { PublicFieldsCard } from "./PublicFieldsCard.js";
import { SecretFieldsCard } from "./SecretFieldsCard.js";
import { IntegrationTabs } from "../tabs/IntegrationTabs.js";
import { useIntegrationTab } from "../tabs/useIntegrationTab.js";
const BASE_TABS = [
    { id: "geral", label: "Geral", icon: Settings2 },
    { id: "rotinas", label: "Rotinas", icon: CalendarClock },
];
/**
 * Página da integração Crons em abas: **Geral** (agendador, URL interna, secret e documentação),
 * **Rotinas** (lista das rotinas agendadas, com busca) e as abas extras do app (`extraTabs`).
 * Trocar de aba com alterações pede descarte.
 */
export function CronsEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore, extraTabs = [] }) {
    const tabs = useMemo(() => [...BASE_TABS, ...extraTabs.map(({ id, label, icon }) => ({ id, label, icon }))], [extraTabs]);
    const tabIds = useMemo(() => tabs.map((item) => item.id), [tabs]);
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(tabIds, "geral", dirty, onUndo);
    const { slots, registry } = useIntegrationsContext();
    // Rotinas de integrações ativáveis desativadas (ex.: limpeza da Builder Machine) não aparecem.
    const owners = useMemo(() => {
        const map = new Map();
        for (const declaration of registry.cronJobs())
            if (declaration.capabilities?.integration)
                map.set(declaration.job.id, declaration.capabilities.integration);
        return map;
    }, [registry]);
    const ownerIds = useMemo(() => [...new Set(owners.values())], [owners]);
    const ownerDetails = useQueries({
        queries: ownerIds.map((id) => ({
            queryKey: integrationDetailKey(id),
            queryFn: async () => (await integrationsApi().get(`/integrations/${id}`)).data.data,
        })),
    });
    const activeKey = ownerDetails.map((query) => (query.data?.publicValues.active === true ? "1" : "0")).join("");
    const hiddenJobIds = useMemo(() => {
        const active = new Map(ownerIds.map((id, index) => [id, activeKey[index] === "1"]));
        return new Set([...owners.entries()].filter(([, integrationId]) => !active.get(integrationId)).map(([jobId]) => jobId));
    }, [owners, ownerIds, activeKey]);
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    const secretFields = def.secretFields.filter((field) => !field.group);
    const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
    const jobsField = def.publicFields.find((field) => field.kind === "cron-jobs");
    return (_jsxs(motion.form, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", onSubmit: (event) => {
            event.preventDefault();
            if (dirty)
                void onSave();
        }, children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: def.secretFields.length > 0 }), slots.cronsNotice, _jsxs(IntegrationTabs, { tabs: tabs, active: tab, onSelect: requestTab, pendingTab: pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\u00E7\u00F5es da integra\u00E7\u00E3o Crons", children: [tab === "geral" && (_jsxs(_Fragment, { children: [_jsx(GeneralCard, { draft: draft, setDraft: setDraft }), regularFields.length > 0 && _jsx(PublicFieldsCard, { fields: regularFields, data: data, publicValues: draft.publicValues, setPublic: setPublic }), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft }), _jsx(ApiDocsCard, { data: data, draft: draft, setDraft: setDraft, dirty: dirty, onExplore: onExplore ?? (() => undefined) }), _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: onUndo })] })), tab === "rotinas" && (_jsxs(_Fragment, { children: [jobsField && (_jsx(CronJobsCard, { field: jobsField, data: data, publicValues: draft.publicValues, setPublic: setPublic, canRun: true, hiddenJobIds: hiddenJobIds })), _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: onUndo })] })), extraTabs.map(({ id, component: Tab }) => (tab === id ? _jsx(Tab, {}, id) : null))] })] }, "form"));
}
