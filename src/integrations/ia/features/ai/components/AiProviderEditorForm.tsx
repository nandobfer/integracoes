"use client"

import { useMemo, type ComponentType } from "react"
import { motion } from "framer-motion"
import { BarChart3, Cpu, Settings2, type LucideIcon } from "lucide-react"
import { isCardManagedField, type PublicFieldValue } from "../../../../../index"
import type { IntegrationEditorFormProps } from "../../../../../react/adapter"
import { aiProviderOfIntegration, isCustomAiProviderId, type AiProviderId } from "../../../ai/providers"
import { DetailActions } from "../../../../../react/central/detail/DetailActions"
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader"
import { PublicFieldsCard } from "../../../../../react/central/detail/PublicFieldsCard"
import { SecretFieldsCard } from "../../../../../react/central/detail/SecretFieldsCard"
import { IntegrationTabs, type IntegrationTabDef } from "../../../../../react/central/tabs/IntegrationTabs"
import { useIntegrationTab } from "../../../../../react/central/tabs/useIntegrationTab"
import { aiAppName } from "../../../config"
import { isAiApiKeyProviderId } from "../api-keys"
import { isUsageProviderId, usageProviderReportsCost } from "../provider-usage"
import { ApiKeysCard } from "./api-keys/ApiKeysCard"
import { AiModelsCard } from "./AiModelsCard"
import { JevUsageCard } from "./JevUsageCard"
import { CommandCodeUsageTab } from "./CommandCodeUsageTab"
import { OpencodeGoUsageTab } from "./OpencodeGoUsageTab"
import { OpencodeUsageCard } from "./OpencodeUsageCard"
import { ProviderUsageCard } from "./ProviderUsageCard"
import { CustomProviderCard } from "./custom/CustomProviderCard"
import { VercelGatewayCreditsCard } from "./VercelGatewayCreditsCard"

/** Aba extra da página de um provedor, declarada pelo app (ex.: Controles e Contas do OpenCode no Opex). */
export interface AiProviderExtraTab {
    id: string
    label: string
    icon: LucideIcon
    component: ComponentType<{ dirty: boolean }>
    /** Onde a aba entra: antes de Modelos ou antes de Consumo (padrão). */
    position?: "beforeModels" | "beforeUsage"
}

export interface AiProviderPageOptions {
    /** Abas extras por provedor. */
    providerTabs?: Partial<Record<Exclude<AiProviderId, `custom-${string}`>, readonly AiProviderExtraTab[]>>
}

const CONFIG_TAB: IntegrationTabDef<string> = { id: "configuracao", label: "Configuração", icon: Settings2 }
const MODELS_TAB: IntegrationTabDef<string> = { id: "modelos", label: "Modelos", icon: Cpu }
const USAGE_TAB: IntegrationTabDef<string> = { id: "consumo", label: "Consumo", icon: BarChart3 }

/**
 * Página de um provedor de IA em abas: Configuração (campos, segredos, Chaves de API e ações),
 * Modelos (lista do provedor), as abas extras do app e Consumo (uso medido). O OpenCode tem o painel
 * por origem e o JEV o painel por feature; os provedores diretos mostram tokens (e o custo, quando o
 * provedor informa); OpenCode Go e Command Code mostram também a assinatura. Trocar de aba com
 * alterações pede descarte.
 */
export function AiProviderEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, readOnly, capabilities, providerTabs = {} }: IntegrationEditorFormProps & AiProviderPageOptions) {
    const provider = aiProviderOfIntegration(def.id)
    const extras = useMemo(() => (provider && !isCustomAiProviderId(provider.id) ? (providerTabs[provider.id] ?? []) : []), [provider, providerTabs])
    const tabs = useMemo<IntegrationTabDef<string>[]>(() => {
        if (!provider) return [CONFIG_TAB]
        const before = extras.filter((tab) => tab.position === "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }))
        const after = extras.filter((tab) => tab.position !== "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }))
        return [CONFIG_TAB, ...before, MODELS_TAB, ...after, USAGE_TAB]
    }, [provider, extras])
    const allowed = useMemo(() => tabs.map((tab) => tab.id), [tabs])
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab<string>(allowed, "configuracao", dirty, onUndo)

    const setPublic = (key: string, value: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))

    // A API key dos provedores de chaveiro é gerenciada pelo card "Chaves de API", não pelos campos privados.
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field) && !field.keyRing)
    const keyRingProvider = provider && isAiApiKeyProviderId(provider.id) ? provider.id : null
    const regularFields = def.publicFields.filter((field) => !field.group)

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
                if (tab === "configuracao" && dirty && !readOnly) void onSave()
            }}
        >
            <DetailHeader def={def} data={data} hasAnySecret={def.secretFields.length > 0} />
            <IntegrationTabs tabs={tabs} active={tab} onSelect={requestTab} pendingTab={pendingTab} onConfirmDiscard={confirmDiscard} onCancelDiscard={cancelDiscard} label="Seções do provedor de IA">
                {tab === "configuracao" && (
                    <>
                        {provider && isCustomAiProviderId(provider.id) && <CustomProviderCard providerId={provider.id} />}
                        {keyRingProvider && provider && <ApiKeysCard provider={keyRingProvider} providerName={provider.name} />}
                        {secretFields.length > 0 && <SecretFieldsCard fields={secretFields} data={data} draft={draft} setDraft={setDraft} readOnly={readOnly} canReveal={capabilities.reveal} />}
                        {regularFields.length > 0 && <PublicFieldsCard fields={regularFields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} />}
                        {!readOnly && <DetailActions dirty={dirty} pending={pending} onUndo={onUndo} />}
                    </>
                )}
                {tab === "modelos" && provider && <AiModelsCard provider={provider.id} dirty={dirty} />}
                {extras.map(({ id, component: Extra }) => (tab === id ? <Extra key={id} dirty={dirty} /> : null))}
                {tab === "consumo" && provider?.id === "jev" && <JevUsageCard />}
                {tab === "consumo" && provider?.id === "opencode" && <OpencodeUsageCard />}
                {tab === "consumo" && provider?.id === "opencode-go" && <OpencodeGoUsageTab />}
                {tab === "consumo" && provider?.id === "command-code" && <CommandCodeUsageTab />}
                {tab === "consumo" && provider?.id === "vercel-gateway" && <VercelGatewayCreditsCard />}
                {tab === "consumo" && provider && isUsageProviderId(provider.id) && provider.id !== "opencode-go" && provider.id !== "command-code" && (
                    <ProviderUsageCard
                        provider={provider.id}
                        title={`Consumo do ${provider.name}`}
                        description={`Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). ${usageProviderReportsCost(provider.id) ? "O custo é o informado pelo provedor em cada resposta." : "Este provedor não informa custo por requisição: a tela mostra apenas tokens."} O histórico anterior ao início da medição não é somado.`}
                        firstColumnLabel="Recurso"
                        emptyTitle={`Nenhum uso do ${provider.name} neste período`}
                        showCost={usageProviderReportsCost(provider.id)}
                        showCoverage
                        keyFilter={keyRingProvider ?? undefined}
                    />
                )}
            </IntegrationTabs>
        </motion.form>
    )
}
