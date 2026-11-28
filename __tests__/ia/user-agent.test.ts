import { afterEach, describe, expect, it, vi } from "vitest"

/** Identidade do app no `User-Agent` do OpenCode Go e do Command Code: cada consumidor se identifica. */

afterEach(() => {
    vi.resetModules()
})

async function load() {
    const config = await import("../../src/integrations/ia/config")
    const endpoints = await import("../../src/integrations/ia/ai/endpoints")
    return { ...config, ...endpoints }
}

describe("User-Agent dos provedores", () => {
    it("sem configuração, usa a identidade neutra da biblioteca (nunca a do Opex)", async () => {
        const { opencodeGoUserAgent, commandCodeUserAgent } = await load()
        expect(opencodeGoUserAgent()).toBe("integracoes (opencode-go; +https://github.com/nandobfer/integracoes)")
        expect(commandCodeUserAgent()).toBe("integracoes (command-code; +https://github.com/nandobfer/integracoes)")
        expect(opencodeGoUserAgent()).not.toContain("Opex")
    })

    it("cada consumidor configura a própria identidade", async () => {
        const opex = await load()
        opex.configureIa({ userAgent: { name: "Opex", url: "https://github.com/nandobfer/opex" } })
        expect(opex.opencodeGoUserAgent()).toBe("Opex (opencode-go; +https://github.com/nandobfer/opex)")
        expect(opex.commandCodeUserAgent()).toBe("Opex (command-code; +https://github.com/nandobfer/opex)")

        vi.resetModules()
        const zaturno = await load()
        zaturno.configureIa({ userAgent: { name: "Zaturno CRM" } })
        expect(zaturno.opencodeGoUserAgent()).toBe("Zaturno CRM (opencode-go)")
        expect(zaturno.commandCodeUserAgent()).toBe("Zaturno CRM (command-code)")
    })
})
