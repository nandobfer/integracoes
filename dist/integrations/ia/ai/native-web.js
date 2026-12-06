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
const GOOGLE_RETRIEVAL_SUCCESS = "URL_RETRIEVAL_STATUS_SUCCESS";
/**
 * Evidência da leitura nativa nos passos da geração (AI SDK): só o que o provedor devolveu como lido.
 * - Anthropic `web_fetch`: resultado da ferramenta executada pelo provedor (`web_fetch_result`), com a URL e, quando o
 *   documento é texto, o conteúdo literal da página;
 * - Gemini `url_context`: `urlContextMetadata` com o status de recuperação de cada URL (sem o texto).
 * Erro de leitura, status diferente de sucesso ou texto do modelo não contam.
 */
export function nativeReadEvidence(steps) {
    const out = new Map();
    for (const raw of steps ?? []) {
        const step = raw;
        for (const part of step.content ?? []) {
            const item = part;
            if (item.type !== "tool-result" || item.isError)
                continue;
            const result = (item.output ?? item.result);
            if (result?.type !== "web_fetch_result" || typeof result.url !== "string")
                continue;
            const source = result.content?.source;
            out.set(result.url, { url: result.url, texto: source?.type === "text" && typeof source.data === "string" ? source.data : null });
        }
        const google = step.providerMetadata?.google;
        for (const meta of google?.urlContextMetadata?.urlMetadata ?? []) {
            if (typeof meta.retrievedUrl === "string" && meta.urlRetrievalStatus === GOOGLE_RETRIEVAL_SUCCESS && !out.has(meta.retrievedUrl))
                out.set(meta.retrievedUrl, { url: meta.retrievedUrl, texto: null });
        }
    }
    return [...out.values()];
}
