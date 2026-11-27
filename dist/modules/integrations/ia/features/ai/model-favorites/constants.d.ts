/** Modelos de IA favoritos (estrela das buscas de modelo), compartilhados por todos os seletores. */
declare const AI_MODEL_FAVORITES_UPDATED_EVENT = "ai-model-favorites-updated";
declare const AI_MODEL_FAVORITES_AUDIT_ENTITY = "ModelosFavoritos";
declare const AI_MODEL_FAVORITES_QUERY_KEY: readonly ["ai-model-favorites"];
/** Provedores aceitos como escopo do favorito: os da IA mais o embedding local (fastembed). */
declare const MODEL_FAVORITE_PROVIDERS: readonly ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev", "local"];
declare const MODEL_FAVORITE_ID_MAX = 300;

export { AI_MODEL_FAVORITES_AUDIT_ENTITY, AI_MODEL_FAVORITES_QUERY_KEY, AI_MODEL_FAVORITES_UPDATED_EVENT, MODEL_FAVORITE_ID_MAX, MODEL_FAVORITE_PROVIDERS };
