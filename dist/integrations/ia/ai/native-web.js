const NONE = { busca: null, leitura: null };
const SEARCH_MAX_USES = 3;
const FETCH_MAX_USES = 5;
/** Família das ferramentas nativas do provedor/modelo, ou `null` quando o provedor não tem ferramenta de web. */
export function nativeWebFamily(provider, model) {
    if (provider === "gemini")
        return "google";
    if (provider === "openai")
        return "openai";
    if (provider === "anthropic")
        return "anthropic";
    if (provider === "vercel-gateway") {
        const origin = model.split("/")[0]?.toLowerCase();
        if (origin === "google" || origin === "openai" || origin === "anthropic")
            return origin;
    }
    return null;
}
/**
 * Ferramentas nativas de web do provedor (as da AI SDK entram sob demanda: importá-las no topo pesa em todo módulo
 * que alcança a geração). O nome da ferramenta no `ToolSet` é livre; o provedor reconhece pelo id da ferramenta.
 */
export async function nativeWebTools(provider, model) {
    const family = nativeWebFamily(provider, model);
    if (family === "google") {
        const { google } = await import("@ai-sdk/google");
        return { busca: google.tools.googleSearch({}), leitura: google.tools.urlContext({}) };
    }
    if (family === "openai") {
        const { openai } = await import("@ai-sdk/openai");
        return { busca: openai.tools.webSearch({}), leitura: null };
    }
    if (family === "anthropic") {
        const { anthropic } = await import("@ai-sdk/anthropic");
        return { busca: anthropic.tools.webSearch_20250305({ maxUses: SEARCH_MAX_USES }), leitura: anthropic.tools.webFetch_20250910({ maxUses: FETCH_MAX_USES }) };
    }
    return NONE;
}
