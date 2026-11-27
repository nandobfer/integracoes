"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { defineIntegrationClient } from "../../react/adapter.js";
import { AiEditorForm } from "./features/ai/components/AiEditorForm.js";
import { AiProviderEditorForm } from "./features/ai/components/AiProviderEditorForm.js";
import { AI_CUSTOM_PROVIDER_KIND } from "./custom/pure.js";
import { AI_HUB_ID } from "./index.js";
/**
 * Integração "Inteligência Artificial" — parte de CLIENTE: o hub (aba Provedores + abas do app), a
 * página de cada provedor (Configuração, Modelos, abas do app e Consumo) e a dos customizados.
 */
export { AiEditorForm, AI_PROVIDERS_TAB_ID } from "./features/ai/components/AiEditorForm.js";
export { AiProviderEditorForm } from "./features/ai/components/AiProviderEditorForm.js";
export { AiProvidersTab } from "./features/ai/components/AiProvidersTab.js";
export { CustomProviderDialog } from "./features/ai/components/custom/CustomProviderDialog.js";
export { CustomProviderCard } from "./features/ai/components/custom/CustomProviderCard.js";
export { ApiKeysCard } from "./features/ai/components/api-keys/ApiKeysCard.js";
export { AiModelsCard } from "./features/ai/components/AiModelsCard.js";
export { ModelOption, ModelPickerField, VariantSelectField } from "./features/ai/components/ModelFields.js";
export { TemperatureInput } from "./features/ai/components/TemperatureInput.js";
export { ProviderUsageCard } from "./features/ai/components/ProviderUsageCard.js";
export { UsageBreakdownTable } from "./features/ai/components/UsageBreakdownTable.js";
export { UsageFiltersBar } from "./features/ai/components/UsageFiltersBar.js";
export { UsageKeySelect } from "./features/ai/components/UsageKeySelect.js";
export { UsageRefreshButton } from "./features/ai/components/UsageRefreshButton.js";
export { SubscriptionUsageTab } from "./features/ai/components/SubscriptionUsageTab.js";
export { ProviderModelCard } from "./features/ai/components/shared/ProviderModelCard.js";
export { PromptSamplingFieldsBlock } from "./features/ai/components/shared/PromptSamplingFields.js";
export { AiProviderTabs } from "./features/ai/components/AiProviderTabs.js";
export * from "./features/ai/components/model-picker/ModelSearchPicker.js";
export * from "./features/ai/components/model-picker/ModelVariantFields.js";
export * from "./features/ai/components/model-picker/ModelOverridePicker.js";
export * from "./features/ai/components/model-picker/FallbackModelsField.js";
export * from "./features/ai/components/model-picker/ModelFavoriteButton.js";
export * from "./features/ai/components/model-picker/useModelFavoritePicker.js";
export * from "./features/ai/hooks/useAi.js";
export * from "./features/ai/hooks/useAiApiKeys.js";
export * from "./features/ai/hooks/useAiModelFavorites.js";
export * from "./features/ai/hooks/useAiCustomProviders.js";
export * from "./features/ai/hooks/useProviderUsage.js";
export * from "./features/ai/hooks/useJevUsage.js";
export * from "./features/ai/hooks/useUsageKeyFilter.js";
export * from "./features/ai/hooks/useUsageRange.js";
const PROVIDER_IDS = ["ai_opencode", "ai_gemini", "ai_anthropic", "ai_openai", "ai_deepseek", "ai_opencode_go", "ai_command_code", "ai_jev"];
/** Adaptadores de cliente do hub, dos provedores fixos e dos customizados. */
export function aiClientAdapters(options = {}) {
    const { tabs, aliases, useHubEffects, providerTabs, hubPages } = options;
    const Hub = (props) => _jsx(AiEditorForm, { ...props, tabs: tabs, aliases: aliases, useHubEffects: useHubEffects });
    const Provider = (props) => _jsx(AiProviderEditorForm, { ...props, providerTabs: providerTabs });
    return [
        defineIntegrationClient({ id: AI_HUB_ID, editor: Hub, pages: hubPages }),
        ...PROVIDER_IDS.map((id) => defineIntegrationClient({ id, editor: Provider })),
        defineIntegrationClient({ kind: AI_CUSTOM_PROVIDER_KIND, editor: Provider }),
    ];
}
