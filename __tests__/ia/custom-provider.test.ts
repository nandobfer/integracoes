import { describe, expect, it } from "vitest"
import { aiProviderIdSchema } from "../../src/integrations/ia/ai/schemas"
import { aiProviderOfIntegration, getAiProvider, isAiProviderId, isCustomAiProviderId, setKnownCustomAiProviders } from "../../src/integrations/ia/ai/providers"
import { isAiApiKeyProviderId } from "../../src/integrations/ia/features/ai/api-keys"
import { isUsageProviderId, usageProviderReportsCost } from "../../src/integrations/ia/features/ai/provider-usage"
import { createAiCustomProviderSchema, customModelCostUsd, customProviderDefinition, slugifyCustomProviderName, uniqueCustomSlug } from "../../src/integrations/ia/custom/pure"

describe("provedor customizado OpenAI compatible", () => {
    it("gera slug único a partir do nome", () => {
        expect(slugifyCustomProviderName("Open Router (Produção)")).toBe("open-router-producao")
        expect(slugifyCustomProviderName("???")).toBe("provedor")
        expect(uniqueCustomSlug("groq", new Set(["groq", "groq-2"]))).toBe("groq-3")
    })

    it("valida nome, URL http(s) e modelos repetidos; tira a barra final da URL", () => {
        expect(createAiCustomProviderSchema.parse({ name: "Groq", baseUrl: "https://api.groq.com/openai/v1/" }).baseUrl).toBe("https://api.groq.com/openai/v1")
        expect(createAiCustomProviderSchema.safeParse({ name: "X", baseUrl: "ftp://x" }).success).toBe(false)
        const repeated = createAiCustomProviderSchema.safeParse({ name: "X", baseUrl: "https://x", manualModels: [{ id: "m" }, { id: "m" }] })
        expect(repeated.success).toBe(false)
        expect(createAiCustomProviderSchema.safeParse({ name: "X", baseUrl: "https://x", manualModels: [{ id: "m", inputUsdPerM: -1 }] }).success).toBe(false)
    })

    it("vira integração-filha de Provedores de IA com caminho próprio e chaveiro opcional", () => {
        const def = customProviderDefinition({ slug: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1" })
        expect(def).toMatchObject({ id: "ai_custom_groq", kind: "ai-custom-provider", parent: "ai_providers", path: "provedores-ia/custom-groq" })
        expect(def.secretFields).toEqual([expect.objectContaining({ key: "apiKey", keyRing: true })])
        expect(def.secretFields[0]?.required).toBeUndefined()
    })

    it("entra nos ids de provedor, no chaveiro e no consumo (com custo)", () => {
        setKnownCustomAiProviders([{ slug: "groq", name: "Groq" }])
        expect(isAiProviderId("custom-groq")).toBe(true)
        expect(isCustomAiProviderId("custom-Groq")).toBe(false)
        expect(isAiProviderId("custom-")).toBe(false)
        expect(aiProviderIdSchema.safeParse("custom-groq").success).toBe(true)
        expect(aiProviderIdSchema.safeParse("custom-../x").success).toBe(false)
        expect(getAiProvider("custom-groq")).toMatchObject({ name: "Groq", integrationId: "ai_custom_groq", supportsTextGeneration: true, supportsAgent: false })
        expect(aiProviderOfIntegration("ai_custom_groq")?.id).toBe("custom-groq")
        expect(isAiApiKeyProviderId("custom-groq")).toBe(true)
        expect(isUsageProviderId("custom-groq")).toBe(true)
        expect(usageProviderReportsCost("custom-groq")).toBe(true)
    })

    it("calcula o custo pelo preço manual por 1M de tokens; sem preço, null", () => {
        expect(customModelCostUsd({ id: "m", inputUsdPerM: 2, outputUsdPerM: 8 }, 500_000, 250_000)).toBeCloseTo(3)
        expect(customModelCostUsd({ id: "m", inputUsdPerM: 1 }, 1_000_000, null)).toBeCloseTo(1)
        expect(customModelCostUsd({ id: "m" }, 100, 100)).toBeNull()
        expect(customModelCostUsd(undefined, 100, 100)).toBeNull()
    })
})
