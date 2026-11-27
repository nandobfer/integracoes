import { CronJobDeclaration } from '../modules/core/crons.js';
import { IntegrationDefinition } from '../modules/core/definition.js';
import { PublicFieldDef, SecretFieldDef } from '../modules/core/fields.js';
export { FX_PTAX_DEFAULT_URL, MODELS_DEV_DEFAULT_CATALOG_URL, OPENCODE_DEFAULT_URL } from '../modules/integrations/ia/constants.js';
export { AI_CONSUMPTION_ORIGIN_LABELS, IaConfig, aiAppName, aiConsumptionOriginLabel, aiKeyRingNote, configureIa } from '../modules/integrations/ia/config.js';
export { AiApiKeyValues, AiCustomProviderValues, AiDeepseekValues, AiIntegrationConfigMap, AiOpencodeValues, FxPtaxValues, ModelsDevValues } from '../modules/integrations/ia/values.js';
export { AI_CUSTOM_INTEGRATION_PREFIX, AI_CUSTOM_PROVIDER_PREFIX, AI_CUSTOM_SLUG_PATTERN, AI_PROVIDERS, AI_PROVIDER_IDS, AI_REASONING_LEVELS, AI_TEXT_PROVIDER_IDS, AiAgentDto, AiBuiltinProviderId, AiCustomProviderId, AiModelDto, AiProviderDef, AiProviderId, AiProviderStatusDto, AiReasoningLevel, AiSkillDto, AiTextProviderId, GEMINI_THINKING_LEVELS, aiProviderOfIntegration, customAiIntegrationId, customAiProviderId, customSlugOf, customSlugOfIntegration, getAiProvider, isAiProviderId, isAiReasoningLevel, isAiTextProviderId, isCustomAiProviderId, knownCustomAiProviders, listAiProviders, setKnownCustomAiProviders } from '../modules/integrations/ia/ai/providers.js';
export { aiProviderIdIn, aiProviderIdSchema, aiTextProviderIdSchema } from '../modules/integrations/ia/ai/schemas.js';
export { AI_CUSTOM_MODELS_MAX, AI_CUSTOM_NAME_MAX, AI_CUSTOM_PROVIDERS_UPDATED_EVENT, AI_CUSTOM_PROVIDER_AUDIT_ENTITY, AI_CUSTOM_PROVIDER_KIND, AiCustomModel, AiCustomProviderDto, CreateAiCustomProviderInput, UpdateAiCustomProviderInput, aiCustomModelSchema, createAiCustomProviderSchema, customModelCostUsd, customProviderDefinition, slugifyCustomProviderName, uniqueCustomSlug, updateAiCustomProviderSchema } from '../modules/integrations/ia/custom/pure.js';
export { AI_API_KEY_PROVIDER_IDS, AI_BILLING_PROVIDER_IDS, AI_PROVIDER_KEYS_UPDATED_EVENT, AiApiKeyDto, AiApiKeyProviderId, hasKeyBilling, isAiApiKeyProviderId } from '../modules/integrations/ia/features/ai/api-keys.js';
export { AI_CONSUMPTION_UPDATED_EVENT } from '../modules/integrations/ia/ai/consumption-events.js';
import '../modules/core/schedule.js';
import 'zod';
import '../modules/integrations/ia/features/ai-billing/schemas.js';

declare const AI_HUB_ID = "ai";
declare const OPENCODE_GO_USAGE_JOB_ID = "opencode-go-usage-refresh";
declare const COMMAND_CODE_USAGE_JOB_ID = "command-code-usage-refresh";
declare const FX_PTAX_JOB_ID = "fx-ptax-daily";
declare const AI_SUBSCRIPTION_DAYS_JOB_ID = "ai-subscription-days";
interface AiIntegrationsOptions {
    /** Campos e segredos extras do OpenCode de sessão (ex.: SSH e quota no Opex). */
    opencode?: {
        publicFields?: readonly PublicFieldDef[];
        secretFields?: readonly SecretFieldDef[];
        sessionsDirectoryPlaceholder?: string;
    };
    /** Descrição do hub na lista de integrações. */
    hubDescription?: string;
}
/** Rotinas do custo de IA e da leitura das assinaturas (aparecem em Crons). */
declare const AI_CRON_JOBS: readonly CronJobDeclaration[];
/** Hub, provedores fixos e fontes de custo, na ordem da lista. */
declare function aiIntegrations(options?: AiIntegrationsOptions): IntegrationDefinition[];
/** Fontes públicas do custo de IA (sem credencial): PTAX do Banco Central e preços do models.dev. */
declare function aiCostIntegrations(): IntegrationDefinition[];

export { AI_CRON_JOBS, AI_HUB_ID, AI_SUBSCRIPTION_DAYS_JOB_ID, type AiIntegrationsOptions, COMMAND_CODE_USAGE_JOB_ID, FX_PTAX_JOB_ID, OPENCODE_GO_USAGE_JOB_ID, aiCostIntegrations, aiIntegrations };
