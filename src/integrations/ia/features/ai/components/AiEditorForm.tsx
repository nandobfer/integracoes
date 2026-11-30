"use client"

import { useEffect, useMemo, useState, type ComponentType } from "react"
import { useRouter } from "next/navigation.js"
import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import type { IntegrationEditorFormProps } from "../../../../../react/adapter"
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader"
import { IntegrationTabs, type IntegrationTabDef } from "../../../../../react/central/tabs/IntegrationTabs"
import { TAB_PARAM, useIntegrationTab, type TabAliases } from "../../../../../react/central/tabs/useIntegrationTab"
import { useIntegrationsRegistry } from "../../../../../react/provider"
import { AI_PROVIDERS_HUB_ID } from "../../../constants"
import { AiProvidersShortcut } from "./AiProvidersShortcut"

/** Props das abas extras do hub (ex.: as abas de agentes do app). */
export interface AiHubTabProps {
    /** Avisa o hub de que a aba tem alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange: (dirty: boolean) => void
}

/**
 * Aba do hub "Agentes", declarada pelo app (uma aba por agente próprio). A aba é renderizada DENTRO do `<form>` do hub:
 * não use `<form>` próprio (formulário aninhado é HTML inválido e o navegador faz o envio nativo, recarregando a
 * página sem gravar; MON-4). Salvar é um botão `type="button"` que chama o `handleSubmit` do formulário da aba.
 */
export interface AiHubTab {
    id: string
    label: string
    icon: LucideIcon
    component: ComponentType<AiHubTabProps>
}

/**
 * Id da antiga aba Provedores do hub (antes da OPE-230). `?aba=provedores` em `/integracoes/ia` leva à integração
 * "Provedores de IA" (decisão D2 do dono).
 */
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
 * Página "Agentes" (OPE-230): uma aba por agente/feature do app (a primeira é a padrão) e o atalho para
 * "Provedores de IA", onde ficam os provedores, as chaves e o consumo. Links antigos de abas abrem a atual
 * (`aliases`); `?aba=provedores` leva aos provedores. Trocar de aba com alterações pede descarte.
 */
export function AiEditorForm({ def, data, dirty, onSave, onUndo, tabs = [], aliases, useHubEffects = noop }: IntegrationEditorFormProps & AiHubOptions) {
    useHubEffects()
    const router = useRouter()
    const registry = useIntegrationsRegistry()
    const [tabDirty, setTabDirty] = useState(false)
    const [resetKey, setResetKey] = useState(0)
    const tabDefs = useMemo<IntegrationTabDef<string>[]>(() => tabs.map(({ id, label, icon }) => ({ id, label, icon })), [tabs])
    const tabIds = useMemo(() => tabDefs.map((item) => item.id), [tabDefs])
    const fallback = tabIds[0] ?? ""
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab<string>(
        tabIds,
        fallback,
        dirty || tabDirty,
        () => {
            onUndo()
            setTabDirty(false)
            setResetKey((value) => value + 1)
        },
        undefined,
        aliases,
    )

    useEffect(() => {
        if (new URLSearchParams(window.location.search).get(TAB_PARAM) === AI_PROVIDERS_TAB_ID) router.replace(registry.path(AI_PROVIDERS_HUB_ID))
    }, [router, registry])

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
            <DetailHeader def={def} data={data} hasAnySecret={false} />
            <AiProvidersShortcut />
            {tabDefs.length > 0 && (
                <IntegrationTabs tabs={tabDefs} active={tab} onSelect={requestTab} pendingTab={pendingTab} onConfirmDiscard={confirmDiscard} onCancelDiscard={cancelDiscard} label={`Seções de ${def.name}`}>
                    {tabs.map(({ id, component: Tab }) => (tab === id ? <Tab key={`${id}-${resetKey}`} onDirtyChange={setTabDirty} /> : null))}
                </IntegrationTabs>
            )}
        </motion.form>
    )
}
