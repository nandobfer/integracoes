import { describe, expect, it } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { createIntegrationRegistry } from "../../src/core/registry"

const base = { streamsDebugOverPusher: true, publicFields: [], secretFields: [] } as const

const registry = createIntegrationRegistry({
    integrations: [
        defineIntegration({ ...base, id: "ai", name: "IA", description: "Hub", path: "ia", cronJobs: [{ job: { id: "fx", label: "FX", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true }, capabilities: { scope: true } }] }),
        defineIntegration({ ...base, id: "ai_gemini", name: "Gemini", description: "Filho", parent: "ai", path: "ia/gemini" }),
        defineIntegration({ ...base, id: "orcamentos", name: "Clientes", description: "Clientes", path: "clientes", legacyPaths: ["orcamentos"] }),
        defineIntegration({ ...base, id: "smtp", name: "SMTP", description: "E-mail" }),
        defineIntegration({ ...base, id: "drive", name: "Drive", description: "Em breve", status: "in-development" }),
    ],
})

describe("createIntegrationRegistry", () => {
    it("separa a lista principal, as filhas e as em desenvolvimento", () => {
        expect(registry.topLevel().map((def) => def.id)).toEqual(["ai", "orcamentos", "smtp"])
        expect(registry.children("ai").map((def) => def.id)).toEqual(["ai_gemini"])
        expect(registry.inDevelopment().map((def) => def.id)).toEqual(["drive"])
        expect(registry.has("drive")).toBe(false)
    })

    it("resolve caminhos próprios, o padrão pelo id e os subcaminhos", () => {
        expect(registry.path("ai_gemini")).toBe("/integracoes/ia/gemini")
        expect(registry.path("smtp")).toBe("/integracoes/smtp")
        expect(registry.match([])).toEqual({ kind: "list" })
        expect(registry.match(["ia", "gemini"])).toEqual({ kind: "integration", id: "ai_gemini", rest: [] })
        expect(registry.match(["ia", "centrais", "x1"])).toEqual({ kind: "integration", id: "ai", rest: ["centrais", "x1"] })
        expect(registry.match(["smtp"])).toEqual({ kind: "integration", id: "smtp", rest: [] })
        expect(registry.match(["inexistente"])).toBeNull()
    })

    it("redireciona os caminhos legados e o id de quem tem caminho próprio", () => {
        expect(registry.match(["orcamentos"])).toEqual({ kind: "redirect", to: "/integracoes/clientes" })
        expect(registry.match(["orcamentos", "c1"])).toEqual({ kind: "redirect", to: "/integracoes/clientes/c1" })
        expect(registry.match(["ai_gemini"])).toEqual({ kind: "redirect", to: "/integracoes/ia/gemini" })
    })

    it("integração hospedada como aba da mãe: sem página própria, caminho e antigos levam à aba (OPE-263)", () => {
        const hosting = createIntegrationRegistry({
            integrations: [
                defineIntegration({ ...base, id: "hub", name: "Hub", description: "Mãe", path: "provedores" }),
                defineIntegration({ ...base, id: "fx", name: "FX", description: "Aba", parent: "hub", hostTab: "cotacao", legacyPaths: ["cambio"] }),
                defineIntegration({ ...base, id: "orfa", name: "Órfã", description: "Mãe ausente", parent: "sumiu", hostTab: "x" }),
            ],
        })
        expect(hosting.topLevel().map((def) => def.id)).toEqual(["hub"])
        expect(hosting.children("hub").map((def) => def.id)).toEqual(["fx"])
        expect(hosting.path("fx")).toBe("/integracoes/provedores?aba=cotacao")
        expect(hosting.match(["fx"])).toEqual({ kind: "redirect", to: "/integracoes/provedores?aba=cotacao" })
        expect(hosting.match(["fx", "logs"])).toEqual({ kind: "redirect", to: "/integracoes/provedores?aba=cotacao" })
        expect(hosting.match(["cambio"])).toEqual({ kind: "redirect", to: "/integracoes/provedores?aba=cotacao" })
        expect(hosting.match(["provedores"])).toEqual({ kind: "integration", id: "hub", rest: [] })
        // Sem a mãe no registro, continua com página própria.
        expect(hosting.path("orfa")).toBe("/integracoes/orfa")
        expect(hosting.match(["orfa"])).toEqual({ kind: "integration", id: "orfa", rest: [] })
    })

    it("acrescenta integrações dinâmicas sem mudar o original e lê as capacidades das rotinas", () => {
        const dynamic = registry.withDynamic([defineIntegration({ ...base, id: "ai_custom_x", kind: "ai-custom-provider", name: "X", description: "Custom", parent: "ai", path: "ia/custom-x" })])
        expect(dynamic.match(["ia", "custom-x"])).toEqual({ kind: "integration", id: "ai_custom_x", rest: [] })
        expect(registry.has("ai_custom_x")).toBe(false)
        expect(registry.cronJobCapabilities("fx")).toEqual({ scope: true })
        expect(registry.cronJobCapabilities("outra")).toEqual({})
    })

    it("rotina declarada em duas integrações vale a primeira declaração", () => {
        const job = { id: "fx", label: "Primeira", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true } as const
        const twice = createIntegrationRegistry({
            integrations: [defineIntegration({ ...base, id: "crons", name: "Crons", description: "C", cronJobs: [{ job }] }), defineIntegration({ ...base, id: "ai", name: "IA", description: "H", cronJobs: [{ job: { ...job, label: "Segunda" } }] })],
        })
        expect(twice.cronJobs().map((item) => item.job.label)).toEqual(["Primeira"])
    })

    it("recusa id duplicado", () => {
        expect(() => createIntegrationRegistry({ integrations: [defineIntegration({ ...base, id: "a", name: "A", description: "A" }), defineIntegration({ ...base, id: "a", name: "B", description: "B" })] })).toThrow(/duplicada/)
    })
})
