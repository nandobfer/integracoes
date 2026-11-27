import { IntegrationClientPage, IntegrationClientAdapter } from '../modules/react/adapter.js';
import { AiHubOptions } from '../modules/integrations/ia/features/ai/components/AiEditorForm.js';
export { AI_PROVIDERS_TAB_ID, AiEditorForm, AiHubTab, AiHubTabProps } from '../modules/integrations/ia/features/ai/components/AiEditorForm.js';
import { AiProviderPageOptions } from '../modules/integrations/ia/features/ai/components/AiProviderEditorForm.js';
export { AiProviderEditorForm, AiProviderExtraTab } from '../modules/integrations/ia/features/ai/components/AiProviderEditorForm.js';
export { AiProvidersTab } from '../modules/integrations/ia/features/ai/components/AiProvidersTab.js';
export { CustomProviderDialog } from '../modules/integrations/ia/features/ai/components/custom/CustomProviderDialog.js';
export { CustomProviderCard } from '../modules/integrations/ia/features/ai/components/custom/CustomProviderCard.js';
export { ApiKeysCard } from '../modules/integrations/ia/features/ai/components/api-keys/ApiKeysCard.js';
export { AiModelsCard } from '../modules/integrations/ia/features/ai/components/AiModelsCard.js';
export { ModelOption, ModelPickerField, VariantSelectField } from '../modules/integrations/ia/features/ai/components/ModelFields.js';
export { TemperatureInput } from '../modules/integrations/ia/features/ai/components/TemperatureInput.js';
export { ProviderUsageCard } from '../modules/integrations/ia/features/ai/components/ProviderUsageCard.js';
export { UsageBreakdownTable } from '../modules/integrations/ia/features/ai/components/UsageBreakdownTable.js';
export { UsageFiltersBar } from '../modules/integrations/ia/features/ai/components/UsageFiltersBar.js';
export { UsageKeySelect } from '../modules/integrations/ia/features/ai/components/UsageKeySelect.js';
export { UsageRefreshButton } from '../modules/integrations/ia/features/ai/components/UsageRefreshButton.js';
export { SubscriptionUsageTab } from '../modules/integrations/ia/features/ai/components/SubscriptionUsageTab.js';
export { ProviderModelCard } from '../modules/integrations/ia/features/ai/components/shared/ProviderModelCard.js';
export { PromptSamplingFields, PromptSamplingFieldsBlock } from '../modules/integrations/ia/features/ai/components/shared/PromptSamplingFields.js';
export { AiProviderExtraOption, AiProviderTabs } from '../modules/integrations/ia/features/ai/components/AiProviderTabs.js';
export { ModelSearchPicker } from '../modules/integrations/ia/features/ai/components/model-picker/ModelSearchPicker.js';
export { ModelVariantFields, ModelVariantValue } from '../modules/integrations/ia/features/ai/components/model-picker/ModelVariantFields.js';
export { ModelChoice, ModelChoiceInput, ModelOverridePicker } from '../modules/integrations/ia/features/ai/components/model-picker/ModelOverridePicker.js';
export { FallbackModelsField, describeFallbacks, fallbackIssue } from '../modules/integrations/ia/features/ai/components/model-picker/FallbackModelsField.js';
export { FAVORITE_MODEL_LABEL, ModelFavoriteButton, UNFAVORITE_MODEL_LABEL } from '../modules/integrations/ia/features/ai/components/model-picker/ModelFavoriteButton.js';
export { ModelFavoritePickerProps, useModelFavoritePicker } from '../modules/integrations/ia/features/ai/components/model-picker/useModelFavoritePicker.js';
export { AI_QUERY_KEY, toProviderStatuses, useAiAgents, useAiModels, useAiProviderStatuses, useAiSkills, useRefreshAiModels, useRefreshAiSkills } from '../modules/integrations/ia/features/ai/hooks/useAi.js';
export { aiApiKeysKey, useAiApiKeys, useAiApiKeysRealtime, useCreateAiApiKey, useMakePrimaryAiApiKey, useRemoveAiApiKey, useToggleAiApiKey, useUpdateAiApiKey, useUpdateAiKeyBilling } from '../modules/integrations/ia/features/ai/hooks/useAiApiKeys.js';
export { AiModelFavorites, useAiModelFavorites, useAiModelFavoritesRealtime } from '../modules/integrations/ia/features/ai/hooks/useAiModelFavorites.js';
export { AI_CUSTOM_PROVIDERS_KEY, useAiCustomProviders, useAiCustomProvidersRealtime, useCreateAiCustomProvider, useDeleteAiCustomProvider, useUpdateAiCustomProvider } from '../modules/integrations/ia/features/ai/hooks/useAiCustomProviders.js';
export { useProviderUsage } from '../modules/integrations/ia/features/ai/hooks/useProviderUsage.js';
export { useJevUsage } from '../modules/integrations/ia/features/ai/hooks/useJevUsage.js';
export { useUsageKeyFilter } from '../modules/integrations/ia/features/ai/hooks/useUsageKeyFilter.js';
export { UsageRange, useUsageRange } from '../modules/integrations/ia/features/ai/hooks/useUsageRange.js';
import 'react';
import '../definition-ELfpJZ_a.js';
import '../crons-C8xbExL1.js';
import '../schedule-nqa7kdJS.js';
import '../fields-PhumHk9B.js';
import '../dto-Cl-HaLTZ.js';
import '../log-format-0j9xpxM5.js';
import '../modules/react/central/detail/draft.js';
import '../schemas-DqR1QC9L.js';
import 'zod';
import '../modules/react/ui/form-grid.js';
import 'lucide-react';
import '../modules/react/central/tabs/useIntegrationTab.js';
import '../providers-CEVJvx5c.js';
import '../pure-C_lUs02Y.js';
import '../api-keys-Dgem17Ae.js';
import '../schemas-B6jUdScO.js';
import '../provider-usage-BpU20hmy.js';
import '../usage-key-filter-BeOmL4m_.js';
import 'react-hook-form';
import '@tanstack/react-query';

interface AiClientOptions extends AiHubOptions, AiProviderPageOptions {
    /** Páginas próprias abaixo do hub (ex.: `centrais/:id` no Opex). */
    hubPages?: readonly IntegrationClientPage[];
}
/** Adaptadores de cliente do hub, dos provedores fixos e dos customizados. */
declare function aiClientAdapters(options?: AiClientOptions): IntegrationClientAdapter[];

export { type AiClientOptions, AiHubOptions, AiProviderPageOptions, aiClientAdapters };
