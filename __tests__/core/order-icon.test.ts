import { describe, expect, it } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { createIntegrationRegistry, sortByOrder } from "../../src/core/registry"
import { listIntegrations } from "../../src/server/service"
import { createTestRuntime } from "../../src/testing"

/** Ícone e ordem declarados pelo próprio adaptador (contrato de identidade). */

const base = { description: "x", streamsDebugOverPusher: true, publicFields: [], secretFields: [] } as const
const a = defineIntegration({ ...base, id: "a", name: "A" })
const b = defineIntegration({ ...base, id: "b", name: "B", order: 20 })
const c = defineIntegration({ ...base, id: "c", name: "C", order: 10, icon: "github" })
const d = defineIntegration({ ...base, id: "d", name: "D", icon: "https://exemplo.com/d.svg" })

describe("ordem declarada (`order`)", () => {
    it("ordena por `order` crescente; sem `order`, depois, na ordem do registro", () => {
        const registry = createIntegrationRegistry({ integrations: [a, b, c, d] })
        expect(registry.all().map((def) => def.id)).toEqual(["c", "b", "a", "d"])
        expect(registry.topLevel().map((def) => def.id)).toEqual(["c", "b", "a", "d"])
    })

    it("sem nenhuma `order`, mantém exatamente a ordem do registro", () => {
        const list = [a, d]
        expect(sortByOrder(list)).toBe(list)
    })

    it("empate mantém a ordem do registro e as dinâmicas também são ordenadas", () => {
        const e = defineIntegration({ ...base, id: "e", name: "E", order: 10 })
        const registry = createIntegrationRegistry({ integrations: [a, c] }).withDynamic([e, b])
        expect(registry.all().map((def) => def.id)).toEqual(["c", "e", "b", "a"])
    })
})

describe("ícone declarado (`icon`)", () => {
    it("a lista da API leva o ícone e respeita a ordem", async () => {
        createTestRuntime({ integrations: [a, b, c, d] })
        const items = await listIntegrations()
        expect(items.map((item) => item.id)).toEqual(["c", "b", "a", "d"])
        expect(items.find((item) => item.id === "c")?.icon).toBe("github")
        expect(items.find((item) => item.id === "d")?.icon).toBe("https://exemplo.com/d.svg")
        expect(items.find((item) => item.id === "a")).not.toHaveProperty("icon")
    })
})
