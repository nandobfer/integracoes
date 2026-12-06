import { describe, expect, it } from "vitest"
import { nativeReadEvidence, nativeWebFamily, nativeWebTools } from "../../../src/integrations/ia/ai/native-web"

const idOf = (tool: unknown) => (tool as { id?: string } | null)?.id ?? null

describe("ferramentas nativas de web por provedor", () => {
    it("Gemini: busca do Google e leitura por url_context", async () => {
        const tools = await nativeWebTools("gemini", "gemini-3-pro")
        expect(idOf(tools.busca)).toBe("google.google_search")
        expect(idOf(tools.leitura)).toBe("google.url_context")
    })

    it("OpenAI: busca na web, sem leitura nativa", async () => {
        const tools = await nativeWebTools("openai", "gpt-5")
        expect(idOf(tools.busca)).toMatch(/^openai\.web_search/)
        expect(tools.leitura).toBeNull()
    })

    it("Anthropic: busca e leitura do Claude", async () => {
        const tools = await nativeWebTools("anthropic", "claude-sonnet-4-5")
        expect(idOf(tools.busca)).toBe("anthropic.web_search_20250305")
        expect(idOf(tools.leitura)).toBe("anthropic.web_fetch_20250910")
    })

    it("Gateway: segue o provedor de origem pelo prefixo do modelo", async () => {
        expect(nativeWebFamily("vercel-gateway", "google/gemini-3-pro")).toBe("google")
        expect(nativeWebFamily("vercel-gateway", "anthropic/claude-sonnet-4.5")).toBe("anthropic")
        expect(nativeWebFamily("vercel-gateway", "openai/gpt-5")).toBe("openai")
        expect(nativeWebFamily("vercel-gateway", "xai/grok-4")).toBeNull()
        expect(idOf((await nativeWebTools("vercel-gateway", "openai/gpt-5")).busca)).toMatch(/^openai\.web_search/)
    })

    it("provedor sem ferramenta de web: nenhuma ferramenta, sem lista de modelos", async () => {
        for (const provider of ["deepseek", "opencode", "opencode-go", "command-code", "jev", "custom-meu"]) {
            expect(await nativeWebTools(provider, "qualquer")).toEqual({ busca: null, leitura: null })
        }
    })
})

describe("evidência da leitura nativa", () => {
    it("Anthropic web_fetch: URL e texto literal do resultado executado pelo provedor; erro não conta", () => {
        const steps = [
            {
                content: [
                    { type: "text", text: "WhatsApp +55 31 99876-5432 (inventado)" },
                    { type: "tool-result", providerExecuted: true, output: { type: "web_fetch_result", url: "https://wa.me/5531998765432", content: { source: { type: "text", data: "Conversar com +55 31 99876-5432 no WhatsApp" } } } },
                    { type: "tool-result", providerExecuted: true, output: { type: "web_fetch_result", url: "https://a.com/doc.pdf", content: { source: { type: "base64", data: "JVBER" } } } },
                    { type: "tool-result", isError: true, output: { type: "web_fetch_tool_result_error", errorCode: "url_not_accessible" } },
                ],
            },
        ]
        expect(nativeReadEvidence(steps)).toEqual([
            { url: "https://wa.me/5531998765432", texto: "Conversar com +55 31 99876-5432 no WhatsApp" },
            { url: "https://a.com/doc.pdf", texto: null },
        ])
    })

    it("Gemini url_context: só as URLs recuperadas com sucesso, sem texto", () => {
        const steps = [{ content: [], providerMetadata: { google: { urlContextMetadata: { urlMetadata: [{ retrievedUrl: "https://a.com", urlRetrievalStatus: "URL_RETRIEVAL_STATUS_SUCCESS" }, { retrievedUrl: "https://b.com", urlRetrievalStatus: "URL_RETRIEVAL_STATUS_ERROR" }] } } } }]
        expect(nativeReadEvidence(steps)).toEqual([{ url: "https://a.com", texto: null }])
    })

    it("só texto do modelo, sem resultado do provedor: nenhuma evidência", () => {
        expect(nativeReadEvidence([{ content: [{ type: "text", text: "Li a página https://a.com" }] }])).toEqual([])
        expect(nativeReadEvidence(null)).toEqual([])
    })
})
