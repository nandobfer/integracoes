"use client"

import type { ComponentType } from "react"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationClientPage, type IntegrationEditorFormProps } from "../../react/adapter"
import { AiEditorForm, type AiHubOptions } from "./features/ai/components/AiEditorForm"
import { AiProviderEditorForm, type AiProviderPageOptions } from "./features/ai/components/AiProviderEditorForm"
import { AiProvidersHubForm } from "./features/ai/components/AiProvidersHubForm"
import { AI_CUSTOM_PROVIDER_KIND } from "./custom/pure"
import { AI_HUB_ID, AI_PROVIDERS_HUB_ID } from "./constants"
import { AI_PROVIDERS } from "./ai/providers"

/**
 * IA — parte de CLIENTE (OPE-230): o hub "Provedores de IA" (lista dos provedores e "Adicionar provedor
 * customizado"), a página de cada provedor (Configuração, Modelos, abas do app e Consumo), a dos customizados e o
 * hub "Agentes" (abas do app, uma por agente, e o atalho para os provedores).
 */

export { AiEditorForm, AI_PROVIDERS_TAB_ID, type AiHubTab, type AiHubTabProps, type AiHubOptions } from "./features/ai/components/AiEditorForm"
export { AiProviderEditorForm, type AiProviderExtraTab, type AiProviderPageOptions } from "./features/ai/components/AiProviderEditorForm"
export { AiProvidersTab } from "./features/ai/components/AiProvidersTab"
export { AiProvidersHubForm } from "./features/ai/components/AiProvidersHubForm"
export { AiProvidersShortcut } from "./features/ai/components/AiProvidersShortcut"
export { VercelGatewayCreditsCard } from "./features/ai/components/VercelGatewayCreditsCard"
export { CustomProviderDialog } from "./features/ai/components/custom/CustomProviderDialog"
export { CustomProviderCard } from "./features/ai/components/custom/CustomProviderCard"
export { ApiKeysCard } from "./features/ai/components/api-keys/ApiKeysCard"
export { AiModelsCard } from "./features/ai/components/AiModelsCard"
export { ModelOption, ModelPickerField, VariantSelectField } from "./features/ai/components/ModelFields"
export { TemperatureInput } from "./features/ai/components/TemperatureInput"
export { ProviderUsageCard } from "./features/ai/components/ProviderUsageCard"
export { UsageBreakdownTable } from "./features/ai/components/UsageBreakdownTable"
export { UsageFiltersBar } from "./features/ai/components/UsageFiltersBar"
export { UsageKeySelect } from "./features/ai/components/UsageKeySelect"
export { UsageRefreshButton } from "./features/ai/components/UsageRefreshButton"
export { SubscriptionUsageTab } from "./features/ai/components/SubscriptionUsageTab"
export { ProviderModelCard } from "./features/ai/components/shared/ProviderModelCard"
export { PromptSamplingFieldsBlock, type PromptSamplingFields } from "./features/ai/components/shared/PromptSamplingFields"
export { AiProviderTabs, REMOVED_AI_PROVIDER_LABEL, type AiProviderExtraOption } from "./features/ai/components/AiProviderTabs"
export * from "./features/ai/components/model-picker/ModelSearchPicker"
export * from "./features/ai/components/model-picker/ModelVariantFields"
export * from "./features/ai/components/model-picker/ModelOverridePicker"
export * from "./features/ai/components/model-picker/FallbackModelsField"
export * from "./features/ai/components/model-picker/ModelFavoriteButton"
export * from "./features/ai/components/model-picker/useModelFavoritePicker"
export * from "./features/ai/hooks/useAi"
export * from "./features/ai/hooks/useAiApiKeys"
export * from "./features/ai/hooks/useAiModelFavorites"
export * from "./features/ai/hooks/useAiCustomProviders"
export * from "./features/ai/hooks/useProviderUsage"
export * from "./features/ai/hooks/useJevUsage"
export * from "./features/ai/hooks/useUsageKeyFilter"
export * from "./features/ai/hooks/useUsageRange"

export interface AiClientOptions extends AiHubOptions, AiProviderPageOptions {
    /** Páginas próprias abaixo do hub "Agentes" (ex.: `centrais/:id` no Opex). */
    hubPages?: readonly IntegrationClientPage[]
}

/** Adaptadores de cliente dos dois hubs, dos provedores fixos e dos customizados. `tabs` são as abas dos agentes do app. */
export function aiClientAdapters(options: AiClientOptions = {}): IntegrationClientAdapter[] {
    const { tabs, aliases, useHubEffects, providerTabs, hubPages } = options
    const Hub: ComponentType<IntegrationEditorFormProps> = (props) => <AiEditorForm {...props} tabs={tabs} aliases={aliases} useHubEffects={useHubEffects} />
    const Provider: ComponentType<IntegrationEditorFormProps> = (props) => <AiProviderEditorForm {...props} providerTabs={providerTabs} />
    return [
        defineIntegrationClient({ id: AI_PROVIDERS_HUB_ID, editor: AiProvidersHubForm }),
        defineIntegrationClient({ id: AI_HUB_ID, editor: Hub, pages: hubPages }),
        ...AI_PROVIDERS.map((provider) => defineIntegrationClient({ id: provider.integrationId, editor: Provider })),
        defineIntegrationClient({ kind: AI_CUSTOM_PROVIDER_KIND, editor: Provider }),
    ]
}
