import { describe, expect, it } from "vitest"
import { aiProviderIdSchema } from "../../src/integrations/ia/ai/schemas"
import { aiProviderOfIntegration, getAiProvider, isAiProviderId, isCustomAiProviderId, setKnownCustomAiProviders } from "../../src/integrations/ia/ai/providers"
import { isAiApiKeyProviderId } from "../../src/integrations/ia/features/ai/api-keys"
import { isUsageProviderId, usageProviderReportsCost } from "../../src/integrations/ia/features/ai/provider-usage"
import {
    createAiCustomProviderSchema,
    customModelCostUsd,
    customProviderDefinition,
    customProviderFormSchema,
    mergeCustomRequestBody,
    slugifyCustomProviderName,
    uniqueCustomSlug,
    updateAiCustomProviderSchema,
} from "../../src/integrations/ia/custom/pure"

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

    it("corpo da requisição (OPE-251): aceita extras em objeto e o identificador com o campo padrão", () => {
        const parsed = createAiCustomProviderSchema.parse({ name: "Kado", baseUrl: "https://api.kado.so/v1", extraBody: { metadata: { app: "x" } }, endUserId: { enabled: true } })
        expect(parsed.extraBody).toEqual({ metadata: { app: "x" } })
        expect(parsed.endUserId).toEqual({ enabled: true, field: "safety_identifier" })
        expect(createAiCustomProviderSchema.parse({ name: "Kado", baseUrl: "https://x", extraBody: {} }).extraBody).toBeNull()
    })

    it("recusa extras que não são objeto, acima de 8 KB, com chave reservada ou com o campo do identificador", () => {
        const message = (input: Record<string, unknown>) => {
            const result = updateAiCustomProviderSchema.safeParse(input)
            return result.success ? null : result.error.issues[0]?.message
        }
        expect(message({ extraBody: [1, 2] })).toMatch(/objeto JSON/)
        expect(message({ extraBody: "texto" })).toMatch(/objeto JSON/)
        expect(message({ extraBody: { blob: "x".repeat(9000) } })).toMatch(/8 KB/)
        expect(message({ extraBody: { model: "outro" } })).toMatch(/“model”/)
        expect(message({ extraBody: { messages: [] } })).toMatch(/“messages”/)
        expect(message({ extraBody: { safety_identifier: "fixo" }, endUserId: { enabled: true, field: "safety_identifier" } })).toMatch(/identificador do usuário final/)
        expect(message({ extraBody: { safety_identifier: "fixo" }, endUserId: { enabled: false, field: "safety_identifier" } })).toBeNull()
        expect(message({ endUserId: { enabled: true, field: "com espaço" } })).toMatch(/letras, números e _/)
        expect(message({ endUserId: { enabled: true, field: "1campo" } })).toMatch(/letras, números e _/)
    })

    it("formulário: JSON inválido ou com chave reservada vira erro no campo do texto", () => {
        const base = { name: "Kado", baseUrl: "https://api.kado.so/v1", manualModels: [], endUserId: { enabled: true, field: "safety_identifier" } }
        const issue = (extraBodyText: string) => {
            const result = customProviderFormSchema.safeParse({ ...base, extraBodyText })
            return result.success ? null : result.error.issues[0]
        }
        expect(issue("")).toBeNull()
        expect(issue('{ "metadata": { "app": "x" } }')).toBeNull()
        expect(issue("{ metadata: ")).toMatchObject({ path: ["extraBodyText"], message: expect.stringMatching(/JSON inválido/) })
        expect(issue('{ "tools": [] }')).toMatchObject({ path: ["extraBodyText"], message: expect.stringMatching(/“tools”/) })
    })

    it("monta o corpo: extras, por cima os campos definidos do SDK, por último o identificador", () => {
        const body = mergeCustomRequestBody(
            { model: "kado", temperature: undefined, messages: [{ role: "user", content: "oi" }] },
            { extraBody: { temperature: 0.2, metadata: { a: 1 } }, identifier: { field: "safety_identifier", value: "hash" } },
        )
        expect(body).toEqual({ temperature: 0.2, metadata: { a: 1 }, model: "kado", messages: [{ role: "user", content: "oi" }], safety_identifier: "hash" })
        expect(mergeCustomRequestBody({ model: "kado", temperature: 0.7 }, { extraBody: { temperature: 0.2 }, identifier: null })).toEqual({ model: "kado", temperature: 0.7 })
    })

    it("calcula o custo pelo preço manual por 1M de tokens; sem preço, null", () => {
        expect(customModelCostUsd({ id: "m", inputUsdPerM: 2, outputUsdPerM: 8 }, 500_000, 250_000)).toBeCloseTo(3)
        expect(customModelCostUsd({ id: "m", inputUsdPerM: 1 }, 1_000_000, null)).toBeCloseTo(1)
        expect(customModelCostUsd({ id: "m" }, 100, 100)).toBeNull()
        expect(customModelCostUsd(undefined, 100, 100)).toBeNull()
    })
})
