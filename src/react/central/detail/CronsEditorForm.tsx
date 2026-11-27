"use client"

import { useMemo, type ComponentType } from "react"
import { motion } from "framer-motion"
import { useQueries } from "@tanstack/react-query"
import { CalendarClock, Settings2, type LucideIcon } from "lucide-react"
import type { PublicFieldValue } from "../../../index"
import type { IntegrationDetailDto } from "../../../core/dto"
import type { IntegrationEditorFormProps } from "../../adapter"
import { integrationDetailKey } from "../../hooks/useIntegrations"
import { integrationsApi } from "../../runtime"
import { useIntegrationsContext } from "../../provider"
import { ApiDocsCard } from "./ApiDocsCard"
import { CronJobsCard } from "./CronJobsCard"
import { DetailActions } from "./DetailActions"
import { DetailHeader } from "./DetailHeader"
import { GeneralCard } from "./GeneralCard"
import { PublicFieldsCard } from "./PublicFieldsCard"
import { SecretFieldsCard } from "./SecretFieldsCard"
import { IntegrationTabs, type IntegrationTabDef } from "../tabs/IntegrationTabs"
import { useIntegrationTab } from "../tabs/useIntegrationTab"

/** Aba extra da integração Crons declarada pelo app (ex.: Jobs e Observações do Agente Opex). */
export interface CronsExtraTab {
    id: string
    label: string
    icon: LucideIcon
    component: ComponentType
}

const BASE_TABS: IntegrationTabDef<string>[] = [
    { id: "geral", label: "Geral", icon: Settings2 },
    { id: "rotinas", label: "Rotinas", icon: CalendarClock },
]

/**
 * Página da integração Crons em abas: **Geral** (agendador, URL interna, secret e documentação),
 * **Rotinas** (lista das rotinas agendadas, com busca) e as abas extras do app (`extraTabs`).
 * Trocar de aba com alterações pede descarte.
 */
export function CronsEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore, extraTabs = [] }: IntegrationEditorFormProps & { extraTabs?: readonly CronsExtraTab[] }) {
    const tabs = useMemo(() => [...BASE_TABS, ...extraTabs.map(({ id, label, icon }) => ({ id, label, icon }))], [extraTabs])
    const tabIds = useMemo(() => tabs.map((item) => item.id), [tabs])
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab<string>(tabIds, "geral", dirty, onUndo)
    const { slots, registry } = useIntegrationsContext()

    // Rotinas de integrações ativáveis desativadas (ex.: limpeza da Builder Machine) não aparecem.
    const owners = useMemo(() => {
        const map = new Map<string, string>()
        for (const declaration of registry.cronJobs()) if (declaration.capabilities?.integration) map.set(declaration.job.id, declaration.capabilities.integration)
        return map
    }, [registry])
    const ownerIds = useMemo(() => [...new Set(owners.values())], [owners])
    const ownerDetails = useQueries({
        queries: ownerIds.map((id) => ({
            queryKey: integrationDetailKey(id),
            queryFn: async () => (await integrationsApi().get<{ data: IntegrationDetailDto }>(`/integrations/${id}`)).data.data,
        })),
    })
    const activeKey = ownerDetails.map((query) => (query.data?.publicValues.active === true ? "1" : "0")).join("")
    const hiddenJobIds = useMemo(() => {
        const active = new Map(ownerIds.map((id, index) => [id, activeKey[index] === "1"]))
        return new Set([...owners.entries()].filter(([, integrationId]) => !active.get(integrationId)).map(([jobId]) => jobId))
    }, [owners, ownerIds, activeKey])

    const setPublic = (key: string, value: PublicFieldValue | "") =>
        setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))

    const secretFields = def.secretFields.filter((field) => !field.group)
    const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group)
    const jobsField = def.publicFields.find((field) => field.kind === "cron-jobs")

    return (
        <motion.form
            key="form"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex min-w-0 flex-col gap-6"
            onSubmit={(event) => {
                event.preventDefault()
                if (dirty) void onSave()
            }}
        >
            <DetailHeader def={def} data={data} hasAnySecret={def.secretFields.length > 0} />
            {slots.cronsNotice}
            <IntegrationTabs tabs={tabs} active={tab} onSelect={requestTab} pendingTab={pendingTab} onConfirmDiscard={confirmDiscard} onCancelDiscard={cancelDiscard} label="Seções da integração Crons">
                {tab === "geral" && (
                    <>
                        <GeneralCard draft={draft} setDraft={setDraft} />
                        {regularFields.length > 0 && <PublicFieldsCard fields={regularFields} data={data} publicValues={draft.publicValues} setPublic={setPublic} />}
                        {secretFields.length > 0 && <SecretFieldsCard fields={secretFields} data={data} draft={draft} setDraft={setDraft} />}
                        <ApiDocsCard data={data} draft={draft} setDraft={setDraft} dirty={dirty} onExplore={onExplore ?? (() => undefined)} />
                        <DetailActions dirty={dirty} pending={pending} onUndo={onUndo} />
                    </>
                )}
                {tab === "rotinas" && (
                    <>
                        {jobsField && (
                            <CronJobsCard
                                field={jobsField}
                                data={data}
                                publicValues={draft.publicValues}
                                setPublic={setPublic}
                                canRun
                                hiddenJobIds={hiddenJobIds}
                            />
                        )}
                        <DetailActions dirty={dirty} pending={pending} onUndo={onUndo} />
                    </>
                )}
                {extraTabs.map(({ id, component: Tab }) => (tab === id ? <Tab key={id} /> : null))}
            </IntegrationTabs>
        </motion.form>
    )
}
