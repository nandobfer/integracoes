import { describe, expect, it } from "vitest"
import { createIntegrationRegistry } from "../../src/core/registry"
import { AI_CRON_JOBS, AI_HUB_ID, AI_PROVIDERS_HUB_ID, aiCostIntegrations, aiIntegrationList, aiIntegrations, customProviderDefinition } from "../../src/integrations/ia"

/**
 * OPE-230: "Provedores de IA" (`ai_providers`) é a mãe dos provedores; "Agentes" (`ai`, caminho `ia`) só tem os agentes
 * do app. Os ids `ai_*` não mudam (sem recadastro) e os caminhos antigos redirecionam (decisão D2 do dono).
 */

const custom = customProviderDefinition({ slug: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1" })
const registry = createIntegrationRegistry({ integrations: [...aiIntegrationList(), custom] })

describe("hubs de IA", () => {
    it("os provedores fixos e os customizados são filhos de Provedores de IA; Agentes não tem provedor", () => {
        const { providersHub, agentsHub, providers } = aiIntegrations()
        expect(providersHub).toMatchObject({ id: "ai_providers", name: "Provedores de IA", path: "provedores-ia" })
        expect(agentsHub).toMatchObject({ id: "ai", name: "Agentes", path: "ia" })
        expect(providers.map((def) => def.id)).toEqual(["ai_opencode", "ai_gemini", "ai_anthropic", "ai_openai", "ai_deepseek", "ai_opencode_go", "ai_command_code", "ai_jev", "ai_vercel_gateway"])
        expect(providers.every((def) => def.parent === AI_PROVIDERS_HUB_ID)).toBe(true)
        expect(registry.children(AI_PROVIDERS_HUB_ID).map((def) => def.id)).toContain("ai_custom_groq")
        expect(registry.children(AI_HUB_ID)).toEqual([])
        expect(registry.topLevel().map((def) => def.id)).toEqual(["ai_providers", "ai"])
    })

    it("as rotinas do custo e das assinaturas ficam em Provedores de IA, com os mesmos ids", () => {
        const { providersHub, agentsHub } = aiIntegrations()
        expect(providersHub.cronJobs).toEqual(AI_CRON_JOBS)
        expect(agentsHub.cronJobs ?? []).toEqual([])
        expect(registry.cronJobs().map((item) => item.job.id)).toEqual(["opencode-go-usage-refresh", "command-code-usage-refresh", "fx-ptax-daily", "ai-subscription-days"])
    })

    it("páginas novas em provedores-ia/<provedor>; os caminhos antigos redirecionam (inclusive customizados e abas)", () => {
        expect(registry.path("ai_gemini")).toBe("/integracoes/provedores-ia/gemini")
        expect(registry.path("ai_custom_groq")).toBe("/integracoes/provedores-ia/custom-groq")
        expect(registry.match(["provedores-ia", "gemini"])).toEqual({ kind: "integration", id: "ai_gemini", rest: [] })
        expect(registry.match(["ia", "gemini"])).toEqual({ kind: "redirect", to: "/integracoes/provedores-ia/gemini" })
        expect(registry.match(["ia", "opencode", "contas"])).toEqual({ kind: "redirect", to: "/integracoes/provedores-ia/opencode/contas" })
        expect(registry.match(["ia", "custom-groq"])).toEqual({ kind: "redirect", to: "/integracoes/provedores-ia/custom-groq" })
        expect(registry.match(["ia", "custom-groq", "modelos"])).toEqual({ kind: "redirect", to: "/integracoes/provedores-ia/custom-groq/modelos" })
    })

    it("Agentes continua em /integracoes/ia, com as páginas próprias do app abaixo dele", () => {
        expect(registry.path("ai")).toBe("/integracoes/ia")
        expect(registry.match(["ia"])).toEqual({ kind: "integration", id: "ai", rest: [] })
        expect(registry.match(["ia", "centrais", "abc"])).toEqual({ kind: "integration", id: "ai", rest: ["centrais", "abc"] })
        expect(registry.match(["provedores-ia"])).toEqual({ kind: "integration", id: "ai_providers", rest: [] })
    })

    it("permissões são opcionais (D1): ausentes por padrão; quando informadas, valem para o hub e os provedores, e as dos agentes são independentes", () => {
        const plain = aiIntegrations()
        expect(plain.providersHub.permissions).toBeUndefined()
        expect(plain.providers.every((def) => def.permissions === undefined)).toBe(true)
        const permissions = { view: "integrations.ai-providers.view", edit: "integrations.ai-providers.edit" }
        const withPermissions = aiIntegrations({ providersPermissions: permissions, agentsHub: { permissions: { view: "integrations.ai.view" } } })
        expect(withPermissions.providersHub.permissions).toEqual(permissions)
        expect(withPermissions.providers.every((def) => def.permissions === permissions)).toBe(true)
        expect(withPermissions.agentsHub.permissions).toEqual({ view: "integrations.ai.view" })
    })

    it("fontes de custo: sem opção, integrações próprias como antes; com inProvidersHub, abas de Provedores de IA (OPE-263)", () => {
        const own = aiCostIntegrations()
        expect(own.map((def) => def.id)).toEqual(["fx_ptax", "models_dev"])
        expect(own.every((def) => def.parent === undefined && def.hostTab === undefined)).toBe(true)

        const hosted = createIntegrationRegistry({ integrations: [...aiIntegrationList(), ...aiCostIntegrations({ inProvidersHub: true })] })
        expect(hosted.topLevel().map((def) => def.id)).toEqual(["ai_providers", "ai"])
        expect(hosted.get("fx_ptax")).toMatchObject({ parent: AI_PROVIDERS_HUB_ID, hostTab: "cotacao-dolar", name: "Cotação do dólar (PTAX)" })
        expect(hosted.get("models_dev")).toMatchObject({ parent: AI_PROVIDERS_HUB_ID, hostTab: "precos-modelos" })
        expect(hosted.path("fx_ptax")).toBe("/integracoes/provedores-ia?aba=cotacao-dolar")
        expect(hosted.match(["fx_ptax"])).toEqual({ kind: "redirect", to: "/integracoes/provedores-ia?aba=cotacao-dolar" })
        expect(hosted.match(["models_dev"])).toEqual({ kind: "redirect", to: "/integracoes/provedores-ia?aba=precos-modelos" })
        // A rotina da PTAX continua declarada pelo hub, visível em Crons.
        expect(hosted.cronJobs().map((item) => item.job.id)).toContain("fx-ptax-daily")
    })
})
