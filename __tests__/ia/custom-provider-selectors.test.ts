import { describe, expect, it } from "vitest"
import { z } from "zod"
import type { IntegrationListItemDto } from "../../src/core/dto"
import { aiProviderIdIn, aiProviderIdSchema, aiTextProviderIdSchema } from "../../src/integrations/ia/ai/schemas"
import { toProviderStatuses } from "../../src/integrations/ia/features/ai/hooks/useAi"

const health = { status: "ok", checkedAt: null, latencyMs: null, message: null } as const
const item = (id: string, name: string, configured = true): IntegrationListItemDto => ({ id, name, description: name, environment: "externo", debugMode: false, health, path: `/integracoes/${id}`, configured }) as unknown as IntegrationListItemDto

describe("provedor customizado nos seletores", () => {
    it("entra na lista de provedores de texto com o nome cadastrado, depois dos fixos", () => {
        const statuses = toProviderStatuses([item("ai_gemini", "Gemini"), item("ai_custom_groq", "Groq"), item("smtp", "SMTP")])
        expect(statuses.at(-1)).toEqual({ id: "custom-groq", integrationId: "ai_custom_groq", name: "Groq", configured: true, connected: true })
        expect(statuses.find((status) => status.id === "gemini")?.connected).toBe(true)
        expect(statuses.some((status) => status.integrationId === "smtp")).toBe(false)
    })

    it("os schemas das features aceitam custom-<slug> e recusam ids malformados", () => {
        expect(aiProviderIdSchema.safeParse("custom-groq").success).toBe(true)
        expect(aiTextProviderIdSchema.safeParse("jev").success).toBe(false)
        expect(aiTextProviderIdSchema.safeParse("custom-Groq").success).toBe(false)
        const opex = aiProviderIdIn(["gemini", "opencode-go"] as const)
        expect(opex.safeParse("opencode").success).toBe(false)
        expect(opex.safeParse("custom-local-llm").success).toBe(true)
    })

    it("vira JSON Schema com o padrão (ferramentas do agente)", () => {
        const json = JSON.stringify(z.toJSONSchema(z.object({ provider: aiProviderIdSchema })))
        expect(json).toContain("^custom-")
        expect(json).toContain("opencode-go")
    })
})

describe("mensagem de recusa do provedor", () => {
    it("usa a mensagem do app quando informada", async () => {
        const { aiTextProviderIdWith } = await import("../../src/integrations/ia/ai/schemas")
        const result = aiTextProviderIdWith("Escolha um provedor de texto").safeParse("jev")
        expect(result.success).toBe(false)
        expect(result.error?.issues[0]!.message).toBe("Escolha um provedor de texto")
        expect(aiTextProviderIdWith("x").safeParse("custom-groq").success).toBe(true)
    })
})
