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

export type { AiApiKeyValues, AiCustomProviderValues, AiDeepseekValues, AiIntegrationConfigMap, AiOpencodeValues, FxPtaxValues, ModelsDevValues };
