"use client"

import { useMemo, useState, type ComponentType } from "react"
import { motion } from "framer-motion"
import { BrainCircuit, type LucideIcon } from "lucide-react"
import type { IntegrationEditorFormProps } from "../../../../../react/adapter"
import { DetailActions } from "../../../../../react/central/detail/DetailActions"
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader"
import { GeneralCard } from "../../../../../react/central/detail/GeneralCard"
import { IntegrationTabs, type IntegrationTabDef } from "../../../../../react/central/tabs/IntegrationTabs"
import { useIntegrationTab, type TabAliases } from "../../../../../react/central/tabs/useIntegrationTab"
import { AiProvidersTab } from "./AiProvidersTab"

/** Props das abas extras do hub (ex.: as abas de agentes do app). */
export interface AiHubTabProps {
    /** Avisa o hub de que a aba tem alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange: (dirty: boolean) => void
}

/** Aba extra do hub "Inteligência Artificial", declarada pelo app (ex.: uma aba por agente próprio). */
export interface AiHubTab {
    id: string
    label: string
    icon: LucideIcon
    component: ComponentType<AiHubTabProps>
}

export const AI_PROVIDERS_TAB_ID = "provedores"

export interface AiHubOptions {
    tabs?: readonly AiHubTab[]
    /** Links antigos de abas (`?aba=`) que abrem outra aba (com `?secao=` opcional). */
    aliases?: TabAliases<string>
    /** Efeitos do app enquanto o hub está aberto (ex.: tempo real das próprias abas). */
    useHubEffects?: () => void
}

const noop = () => undefined

/**
 * Página "Inteligência Artificial": aba Provedores (lista dos provedores, provedores customizados e
 * as opções gerais do hub) e as abas extras do app. Links antigos de abas abrem a atual (`aliases`).
 * Trocar de aba com alterações pede descarte.
 */
export function AiEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, tabs = [], aliases, useHubEffects = noop }: IntegrationEditorFormProps & AiHubOptions) {
    useHubEffects()
    const [tabDirty, setTabDirty] = useState(false)
    const [resetKey, setResetKey] = useState(0)
    const tabDefs = useMemo<IntegrationTabDef<string>[]>(() => [{ id: AI_PROVIDERS_TAB_ID, label: "Provedores", icon: BrainCircuit }, ...tabs.map(({ id, label, icon }) => ({ id, label, icon }))], [tabs])
    const tabIds = useMemo(() => tabDefs.map((item) => item.id), [tabDefs])
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab<string>(
        tabIds,
        AI_PROVIDERS_TAB_ID,
        dirty || tabDirty,
        () => {
            onUndo()
            setTabDirty(false)
            setResetKey((value) => value + 1)
        },
        undefined,
        aliases,
    )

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
                if (tab === AI_PROVIDERS_TAB_ID && dirty) void onSave()
            }}
        >
            <DetailHeader def={def} data={data} hasAnySecret={false} />
            <IntegrationTabs tabs={tabDefs} active={tab} onSelect={requestTab} pendingTab={pendingTab} onConfirmDiscard={confirmDiscard} onCancelDiscard={cancelDiscard} label="Seções de Inteligência Artificial">
                {tab === AI_PROVIDERS_TAB_ID && (
                    <>
                        <AiProvidersTab />
                        <GeneralCard draft={draft} setDraft={setDraft} />
                        <DetailActions dirty={dirty} pending={pending} onUndo={onUndo} />
                    </>
                )}
                {tabs.map(({ id, component: Tab }) => (tab === id ? <Tab key={`${id}-${resetKey}`} onDirtyChange={setTabDirty} /> : null))}
            </IntegrationTabs>
        </motion.form>
    )
}
