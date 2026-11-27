import { type IntegrationClientAdapter, type IntegrationClientPage } from "../../react/adapter";
import { type AiHubOptions } from "./features/ai/components/AiEditorForm";
import { type AiProviderPageOptions } from "./features/ai/components/AiProviderEditorForm";
/**
 * Integração "Inteligência Artificial" — parte de CLIENTE: o hub (aba Provedores + abas do app), a
 * página de cada provedor (Configuração, Modelos, abas do app e Consumo) e a dos customizados.
 */
export { AiEditorForm, AI_PROVIDERS_TAB_ID, type AiHubTab, type AiHubTabProps, type AiHubOptions } from "./features/ai/components/AiEditorForm";
export { AiProviderEditorForm, type AiProviderExtraTab, type AiProviderPageOptions } from "./features/ai/components/AiProviderEditorForm";
export { AiProvidersTab } from "./features/ai/components/AiProvidersTab";
export { CustomProviderDialog } from "./features/ai/components/custom/CustomProviderDialog";
export { CustomProviderCard } from "./features/ai/components/custom/CustomProviderCard";
export { ApiKeysCard } from "./features/ai/components/api-keys/ApiKeysCard";
export { AiModelsCard } from "./features/ai/components/AiModelsCard";
export { ModelOption, ModelPickerField, VariantSelectField } from "./features/ai/components/ModelFields";
export { TemperatureInput } from "./features/ai/components/TemperatureInput";
export { ProviderUsageCard } from "./features/ai/components/ProviderUsageCard";
export { UsageBreakdownTable } from "./features/ai/components/UsageBreakdownTable";
export { UsageFiltersBar } from "./features/ai/components/UsageFiltersBar";
export { UsageKeySelect } from "./features/ai/components/UsageKeySelect";
export { UsageRefreshButton } from "./features/ai/components/UsageRefreshButton";
export { SubscriptionUsageTab } from "./features/ai/components/SubscriptionUsageTab";
export { ProviderModelCard } from "./features/ai/components/shared/ProviderModelCard";
export { PromptSamplingFieldsBlock, type PromptSamplingFields } from "./features/ai/components/shared/PromptSamplingFields";
export { AiProviderTabs, type AiProviderExtraOption } from "./features/ai/components/AiProviderTabs";
export * from "./features/ai/components/model-picker/ModelSearchPicker";
export * from "./features/ai/components/model-picker/ModelVariantFields";
export * from "./features/ai/components/model-picker/ModelOverridePicker";
export * from "./features/ai/components/model-picker/FallbackModelsField";
export * from "./features/ai/components/model-picker/ModelFavoriteButton";
export * from "./features/ai/components/model-picker/useModelFavoritePicker";
export * from "./features/ai/hooks/useAi";
export * from "./features/ai/hooks/useAiApiKeys";
export * from "./features/ai/hooks/useAiModelFavorites";
export * from "./features/ai/hooks/useAiCustomProviders";
export * from "./features/ai/hooks/useProviderUsage";
export * from "./features/ai/hooks/useJevUsage";
export * from "./features/ai/hooks/useUsageKeyFilter";
export * from "./features/ai/hooks/useUsageRange";
export interface AiClientOptions extends AiHubOptions, AiProviderPageOptions {
    /** Páginas próprias abaixo do hub (ex.: `centrais/:id` no Opex). */
    hubPages?: readonly IntegrationClientPage[];
}
/** Adaptadores de cliente do hub, dos provedores fixos e dos customizados. */
export declare function aiClientAdapters(options?: AiClientOptions): IntegrationClientAdapter[];
