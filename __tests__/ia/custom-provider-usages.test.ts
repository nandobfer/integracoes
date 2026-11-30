import { afterEach, describe, expect, it } from "vitest"
import { AI_ROUTES } from "../../src/integrations/ia/server"
import { configureIaServer } from "../../src/integrations/ia/server-config"

/** OPE-230 (D4): a rota de usos de um provedor customizado devolve o que o app informa (`customProviderUsages`). */

const route = AI_ROUTES.find((item) => item.method === "GET" && item.path === "custom-providers/:slug/usages")!
const call = async (slug: string) => {
    const response = await route.handler({ params: { slug }, request: new Request(`http://app/api/ai/custom-providers/${slug}/usages`), actor: { id: "dono" } })
    return { status: response.status, body: (await response.json()) as { data?: unknown } }
}

afterEach(() => configureIaServer({}))

describe("usos do provedor customizado", () => {
    it("pergunta ao app pelo id do provedor e devolve a lista", async () => {
        const asked: string[] = []
        configureIaServer({
            customProviderUsages: async (providerId) => {
                asked.push(providerId)
                return [{ label: "Catalogador › Resumos de tarefas", href: "/integracoes/ia?aba=catalogador" }]
            },
        })
        expect(await call("groq")).toEqual({ status: 200, body: expect.objectContaining({ data: [{ label: "Catalogador › Resumos de tarefas", href: "/integracoes/ia?aba=catalogador" }] }) })
        expect(asked).toEqual(["custom-groq"])
    })

    it("sem o gancho do app, a lista vem vazia; slug inválido é 404", async () => {
        expect((await call("groq")).body).toEqual(expect.objectContaining({ data: [] }))
        expect(await call("../x")).toMatchObject({ status: 404, body: { code: "AI_CUSTOM_PROVIDER_NOT_FOUND" } })
    })
})
