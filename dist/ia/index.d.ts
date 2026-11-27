import { o as IntegrationDefinition, c as CronJobDeclaration, P as PublicFieldDef, G as SecretFieldDef } from '../definition-CqogNkQ0.js';
import { A as AiProviderId, b as AiTextProviderId } from '../api-keys-CrWlgzCG.js';
export { c as AI_API_KEY_PROVIDER_IDS, d as AI_BILLING_PROVIDER_IDS, e as AI_CUSTOM_INTEGRATION_PREFIX, f as AI_CUSTOM_PROVIDER_PREFIX, g as AI_CUSTOM_SLUG_PATTERN, h as AI_PROVIDERS, i as AI_PROVIDER_IDS, j as AI_PROVIDER_KEYS_UPDATED_EVENT, k as AI_REASONING_LEVELS, l as AI_TEXT_PROVIDER_IDS, m as AiAgentDto, n as AiApiKeyDto, a as AiApiKeyProviderId, o as AiBuiltinProviderId, p as AiCustomProviderId, q as AiModelDto, r as AiProviderDef, s as AiProviderStatusDto, t as AiReasoningLevel, u as AiSkillDto, G as GEMINI_THINKING_LEVELS, v as aiProviderOfIntegration, w as customAiIntegrationId, x as customAiProviderId, y as customSlugOf, z as customSlugOfIntegration, B as getAiProvider, C as hasKeyBilling, D as isAiApiKeyProviderId, E as isAiProviderId, F as isAiReasoningLevel, H as isAiTextProviderId, I as isCustomAiProviderId, J as knownCustomAiProviders, K as listAiProviders, L as setKnownCustomAiProviders } from '../api-keys-CrWlgzCG.js';
import { z } from 'zod';

/** Endereços padrão das integrações de IA (módulo puro). */
declare const OPENCODE_DEFAULT_URL = "http://127.0.0.1:4096";
declare const FX_PTAX_DEFAULT_URL = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata";
declare const MODELS_DEV_DEFAULT_CATALOG_URL = "https://models.dev/api.json";

/**
 * Configuração pura do subpath `/ia`, chamada pelo app no módulo do registro (vale no servidor e no
 * navegador): o nome do app nos textos ("Uso originado pelo <app>") e os rótulos das origens de
 * consumo (features e agentes próprios do app).
 */
declare const AI_CONSUMPTION_ORIGIN_LABELS: Record<string, string>;
interface IaConfig {
    /** Nome do app nos textos da tela (ex.: "Opex"). */
    appName?: string;
    /** Rótulo de cada origem de consumo (`origin` gravado no consumo → texto da tabela "Recurso"). */
    originLabels?: Record<string, string>;
    /** Aviso extra no card "Chaves de API" de um provedor (ex.: "O Engramind recebe a chave principal"). */
    keyRingNotes?: Record<string, string>;
}
declare function aiKeyRingNote(provider: string): string | undefined;
declare function configureIa(config: IaConfig): void;
declare function aiAppName(): string;
declare function aiConsumptionOriginLabel(origin: string): string;

/** Valores resolvidos das integrações de IA (módulo puro, só tipos). */
interface AiOpencodeValues {
    baseUrl?: string;
    directory?: string;
    quotaRefreshReason?: string;
    sshHost?: string;
    sshPort: number;
    sshUser?: string;
    opencodeBin?: string;
    sshHostFingerprint?: string;
    password?: string;
    sshPrivateKey?: string;
    [key: string]: unknown;
}
/** Provedores por chave de API (chaveiro): Gemini, Anthropic, OpenAI, OpenCode Go, Command Code, JEV e os customizados. */
interface AiApiKeyValues {
    apiKey?: string;
    [key: string]: unknown;
}
interface AiDeepseekValues extends AiApiKeyValues {
    offPeakHolidays?: string;
}
interface AiCustomProviderValues extends AiApiKeyValues {
    baseUrl?: string;
}
interface FxPtaxValues {
    baseUrl: string;
    [key: string]: unknown;
}
interface ModelsDevValues {
    apiUrl: string;
    [key: string]: unknown;
}
/** Mapa id → valores das integrações de IA da biblioteca (para o `ConfigMap` do app). */
interface AiIntegrationConfigMap {
    ai: Record<string, never>;
    ai_opencode: AiOpencodeValues;
    ai_gemini: AiApiKeyValues;
    ai_anthropic: AiApiKeyValues;
    ai_openai: AiApiKeyValues;
    ai_deepseek: AiDeepseekValues;
    ai_opencode_go: AiApiKeyValues;
    ai_command_code: AiApiKeyValues;
    ai_jev: AiApiKeyValues;
    fx_ptax: FxPtaxValues;
    models_dev: ModelsDevValues;
}

/** Id de provedor de IA (fixo ou `custom-<slug>`), para os schemas das features e dos agentes. */
declare const aiProviderIdSchema: z.ZodType<AiProviderId, AiProviderId>;
/** Provedor que gera texto (fixos de texto ou customizado). */
declare const aiTextProviderIdSchema: z.ZodType<AiTextProviderId, AiTextProviderId>;
/** Provedor permitido de uma lista fixa (ex.: `OPEX_PROVIDER_IDS`) ou customizado. */
declare function aiProviderIdIn<const T extends readonly [AiProviderId, ...AiProviderId[]]>(allowed: T): z.ZodType<T[number] | `custom-${string}`, T[number] | `custom-${string}`>;

/**
 * Provedores de IA customizados (OpenAI compatible), criados pela tela "Adicionar provedor
 * customizado" (módulo PURO). Cada um vira uma integração-filha de "Inteligência Artificial" com
 * id `ai_custom_<slug>`, página `/<base>/ia/custom-<slug>` e provedor `custom-<slug>`. O cadastro
 * (nome, URL base e modelos manuais com preço opcional) fica em `ai_custom_providers`; a
 * configuração e o chaveiro ficam na mesma coleção das demais integrações.
 */
declare const AI_CUSTOM_PROVIDER_KIND = "ai-custom-provider";
declare const AI_CUSTOM_PROVIDERS_UPDATED_EVENT = "ai-custom-providers-updated";
declare const AI_CUSTOM_PROVIDER_AUDIT_ENTITY = "ProvedorIACustomizado";
declare const AI_CUSTOM_NAME_MAX = 60;
declare const AI_CUSTOM_MODELS_MAX = 100;
interface AiCustomModel {
    id: string;
    label?: string;
    /** US$ por 1M de tokens de entrada (opcional). */
    inputUsdPerM?: number;
    /** US$ por 1M de tokens de saída (opcional). */
    outputUsdPerM?: number;
}
interface AiCustomProviderDto {
    slug: string;
    providerId: `custom-${string}`;
    integrationId: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    createdAt: string;
    updatedAt: string;
}
declare const aiCustomModelSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodOptional<z.ZodString>;
    inputUsdPerM: z.ZodOptional<z.ZodNumber>;
    outputUsdPerM: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
declare const createAiCustomProviderSchema: z.ZodObject<{
    name: z.ZodString;
    baseUrl: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    manualModels: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
type CreateAiCustomProviderInput = z.input<typeof createAiCustomProviderSchema>;
declare const updateAiCustomProviderSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    baseUrl: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    manualModels: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        inputUsdPerM: z.ZodOptional<z.ZodNumber>;
        outputUsdPerM: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
type UpdateAiCustomProviderInput = z.input<typeof updateAiCustomProviderSchema>;
/** Slug a partir do nome: minúsculas sem acento, só letras, números e hífen (até 40). */
declare function slugifyCustomProviderName(value: string): string;
/** Slug único: acrescenta `-2`, `-3`... quando já existe. */
declare function uniqueCustomSlug(base: string, taken: ReadonlySet<string>): string;
/** Definição da integração-filha de um provedor customizado. */
declare function customProviderDefinition(provider: Pick<AiCustomProviderDto, "slug" | "name" | "baseUrl">): IntegrationDefinition;
/** Custo (US$) de uma geração pelo preço manual do modelo; `null` sem preço informado. */
declare function customModelCostUsd(model: AiCustomModel | undefined, inputTokens: number | null, outputTokens: number | null): number | null;

/**
 * Nomes de eventos do consumo de IA (módulo PURO, sem dependências de servidor) — usado tanto pelo
 * publicador (servidor) quanto pelos hooks de cliente, que não podem alcançar Mongoose/Pusher.
 */
/** Evento em `private-app` quando uma linha de consumo do OpenCode é registrada. */
declare const AI_CONSUMPTION_UPDATED_EVENT = "ai-consumption-updated";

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

export { AI_CONSUMPTION_ORIGIN_LABELS, AI_CONSUMPTION_UPDATED_EVENT, AI_CRON_JOBS, AI_CUSTOM_MODELS_MAX, AI_CUSTOM_NAME_MAX, AI_CUSTOM_PROVIDERS_UPDATED_EVENT, AI_CUSTOM_PROVIDER_AUDIT_ENTITY, AI_CUSTOM_PROVIDER_KIND, AI_HUB_ID, AI_SUBSCRIPTION_DAYS_JOB_ID, type AiApiKeyValues, type AiCustomModel, type AiCustomProviderDto, type AiCustomProviderValues, type AiDeepseekValues, type AiIntegrationConfigMap, type AiIntegrationsOptions, type AiOpencodeValues, AiProviderId, AiTextProviderId, COMMAND_CODE_USAGE_JOB_ID, type CreateAiCustomProviderInput, FX_PTAX_DEFAULT_URL, FX_PTAX_JOB_ID, type FxPtaxValues, type IaConfig, MODELS_DEV_DEFAULT_CATALOG_URL, type ModelsDevValues, OPENCODE_DEFAULT_URL, OPENCODE_GO_USAGE_JOB_ID, type UpdateAiCustomProviderInput, aiAppName, aiConsumptionOriginLabel, aiCostIntegrations, aiCustomModelSchema, aiIntegrations, aiKeyRingNote, aiProviderIdIn, aiProviderIdSchema, aiTextProviderIdSchema, configureIa, createAiCustomProviderSchema, customModelCostUsd, customProviderDefinition, slugifyCustomProviderName, uniqueCustomSlug, updateAiCustomProviderSchema };
