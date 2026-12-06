import type { Tool } from "ai"

/**
 * Ferramentas nativas de web de cada provedor (busca e leitura de páginas), as oficiais da AI SDK. Não há tabela de
 * modelos: a ligação é só provedor → ferramenta. Quem decide na hora é o modelo — se a API recusar a ferramenta ou o
 * modelo não buscar, quem chama trata a tentativa como "sem busca nativa".
 *
 * O Vercel AI Gateway repassa a ferramenta do provedor de origem pelo prefixo do modelo (`google/`, `openai/`,
 * `anthropic/`); o suporte depende do Gateway e do modelo, e a recusa vira a mesma falha de qualquer outro provedor.
 */
export interface NativeWebTools {
    /** Busca na web executada pelo provedor; `null` quando o provedor não tem. */
    busca: Tool | null
    /** Leitura de páginas (endereços no prompt) executada pelo provedor; `null` quando o provedor não tem. */
    leitura: Tool | null
}

/** Família de ferramentas de um provedor do módulo `/ia` (ou do provedor de origem, no Gateway). */
export type NativeWebFamily = "google" | "openai" | "anthropic"

const NONE: NativeWebTools = { busca: null, leitura: null }
const SEARCH_MAX_USES = 3
const FETCH_MAX_USES = 5

/** Família das ferramentas nativas do provedor/modelo, ou `null` quando o provedor não tem ferramenta de web. */
export function nativeWebFamily(provider: string, model: string): NativeWebFamily | null {
    if (provider === "gemini") return "google"
    if (provider === "openai") return "openai"
    if (provider === "anthropic") return "anthropic"
    if (provider === "vercel-gateway") {
        const origin = model.split("/")[0]?.toLowerCase()
        if (origin === "google" || origin === "openai" || origin === "anthropic") return origin
    }
    return null
}

/**
 * Ferramentas nativas de web do provedor (as da AI SDK entram sob demanda: importá-las no topo pesa em todo módulo
 * que alcança a geração). O nome da ferramenta no `ToolSet` é livre; o provedor reconhece pelo id da ferramenta.
 */
export async function nativeWebTools(provider: string, model: string): Promise<NativeWebTools> {
    const family = nativeWebFamily(provider, model)
    if (family === "google") {
        const { google } = await import("@ai-sdk/google")
        return { busca: google.tools.googleSearch({}) as Tool, leitura: google.tools.urlContext({}) as Tool }
    }
    if (family === "openai") {
        const { openai } = await import("@ai-sdk/openai")
        return { busca: openai.tools.webSearch({}) as Tool, leitura: null }
    }
    if (family === "anthropic") {
        const { anthropic } = await import("@ai-sdk/anthropic")
        return { busca: anthropic.tools.webSearch_20250305({ maxUses: SEARCH_MAX_USES }) as Tool, leitura: anthropic.tools.webFetch_20250910({ maxUses: FETCH_MAX_USES }) as Tool }
    }
    return NONE
}

/** Página que o PROVEDOR comprovou ter lido (não o que o modelo escreveu); `texto` = o conteúdo literal, quando ele vem. */
export interface NativeReadEvidence {
    url: string
    texto: string | null
}

type LooseStep = { content?: readonly unknown[] | null; providerMetadata?: unknown }

const GOOGLE_RETRIEVAL_SUCCESS = "URL_RETRIEVAL_STATUS_SUCCESS"

/**
 * Evidência da leitura nativa nos passos da geração (AI SDK): só o que o provedor devolveu como lido.
 * - Anthropic `web_fetch`: resultado da ferramenta executada pelo provedor (`web_fetch_result`), com a URL e, quando o
 *   documento é texto, o conteúdo literal da página;
 * - Gemini `url_context`: `urlContextMetadata` com o status de recuperação de cada URL (sem o texto).
 * Erro de leitura, status diferente de sucesso ou texto do modelo não contam.
 */
export function nativeReadEvidence(steps: readonly unknown[] | null | undefined): NativeReadEvidence[] {
    const out = new Map<string, NativeReadEvidence>()
    for (const raw of steps ?? []) {
        const step = raw as LooseStep
        for (const part of step.content ?? []) {
            const item = part as { type?: string; isError?: boolean; output?: unknown; result?: unknown }
            if (item.type !== "tool-result" || item.isError) continue
            const result = (item.output ?? item.result) as { type?: string; url?: unknown; content?: { source?: { type?: string; data?: unknown } } } | null | undefined
            if (result?.type !== "web_fetch_result" || typeof result.url !== "string") continue
            const source = result.content?.source
            out.set(result.url, { url: result.url, texto: source?.type === "text" && typeof source.data === "string" ? source.data : null })
        }
        const google = (step.providerMetadata as { google?: { urlContextMetadata?: { urlMetadata?: readonly { retrievedUrl?: unknown; urlRetrievalStatus?: unknown }[] | null } | null } } | null | undefined)?.google
        for (const meta of google?.urlContextMetadata?.urlMetadata ?? []) {
            if (typeof meta.retrievedUrl === "string" && meta.urlRetrievalStatus === GOOGLE_RETRIEVAL_SUCCESS && !out.has(meta.retrievedUrl)) out.set(meta.retrievedUrl, { url: meta.retrievedUrl, texto: null })
        }
    }
    return [...out.values()]
}
