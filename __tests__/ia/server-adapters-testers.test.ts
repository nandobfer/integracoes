import { describe, expect, it, vi } from "vitest"

/**
 * OPE-230: cada provedor fixo exportado por `aiServerAdapters` aponta para o próprio teste — em especial o Vercel AI
 * Gateway (`ai_vercel_gateway` → `testVercelGateway`); trocar ou remover a associação deixa este teste vermelho.
 */

const testers = vi.hoisted(() => {
    const named = (name: string) => vi.fn(async () => name)
    return {
        testAiHub: named("hub"),
        testOpencode: named("opencode"),
        testGemini: named("gemini"),
        testAnthropic: named("anthropic"),
        testOpenai: named("openai"),
        testDeepseek: named("deepseek"),
        testOpencodeGo: named("opencode-go"),
        testCommandCode: named("command-code"),
        testJev: named("jev"),
        testVercelGateway: named("vercel-gateway"),
    }
})

vi.mock("../../src/integrations/ia/features/ai/server/testers", () => testers)

import { aiServerAdapters } from "../../src/integrations/ia/server"

const ctx = { id: "x", emit: vi.fn(), signal: new AbortController().signal }
const testerOf = (id: string) => aiServerAdapters().find((adapter) => adapter.id === id)?.tester

describe("testes dos provedores em aiServerAdapters", () => {
    it("Testar do Vercel AI Gateway roda o teste do Gateway, e não o de outro provedor", async () => {
        expect(await testerOf("ai_vercel_gateway")!({ ...ctx, id: "ai_vercel_gateway" })).toBe("vercel-gateway")
        expect(testers.testVercelGateway).toHaveBeenCalledTimes(1)
        expect(testers.testOpenai).not.toHaveBeenCalled()
    })

    it("os outros provedores seguem com o próprio teste; id desconhecido não tem adaptador", async () => {
        expect(await testerOf("ai_openai")!({ ...ctx, id: "ai_openai" })).toBe("openai")
        expect(await testerOf("ai_gemini")!({ ...ctx, id: "ai_gemini" })).toBe("gemini")
        expect(testerOf("ai_inexistente")).toBeUndefined()
    })
})
