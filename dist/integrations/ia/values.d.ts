/** Valores resolvidos das integrações de IA (módulo puro, só tipos). */
export interface AiOpencodeValues {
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
/** Provedores por chave de API (chaveiro): Gemini, Anthropic, OpenAI, OpenCode Go, Command Code, JEV, Vercel AI Gateway e os customizados. */
export interface AiApiKeyValues {
    apiKey?: string;
    [key: string]: unknown;
}
export interface AiDeepseekValues extends AiApiKeyValues {
    offPeakHolidays?: string;
}
export interface AiCustomProviderValues extends AiApiKeyValues {
    baseUrl?: string;
}
import type { FxPtaxValues } from "../fx-ptax";
import type { ModelsDevValues } from "../models-dev";
export type { FxPtaxValues, ModelsDevValues };
/** Mapa id → valores das integrações de IA da biblioteca (para o `ConfigMap` do app). */
export interface AiIntegrationConfigMap {
    ai_providers: Record<string, never>;
    ai: Record<string, never>;
    ai_opencode: AiOpencodeValues;
    ai_gemini: AiApiKeyValues;
    ai_anthropic: AiApiKeyValues;
    ai_openai: AiApiKeyValues;
    ai_deepseek: AiDeepseekValues;
    ai_opencode_go: AiApiKeyValues;
    ai_command_code: AiApiKeyValues;
    ai_jev: AiApiKeyValues;
    ai_vercel_gateway: AiApiKeyValues;
    fx_ptax: FxPtaxValues;
    models_dev: ModelsDevValues;
}
