/** Modelos de IA favoritos (estrela das buscas de modelo), compartilhados por todos os seletores. */
export declare const AI_MODEL_FAVORITES_UPDATED_EVENT = "ai-model-favorites-updated";
export declare const AI_MODEL_FAVORITES_AUDIT_ENTITY = "ModelosFavoritos";
export declare const AI_MODEL_FAVORITES_QUERY_KEY: readonly ["ai-model-favorites"];
/** Provedores aceitos como escopo do favorito: os da IA mais o embedding local (fastembed). */
export declare const MODEL_FAVORITE_PROVIDERS: readonly ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev", "vercel-gateway", "local"];
export declare const MODEL_FAVORITE_ID_MAX = 300;
