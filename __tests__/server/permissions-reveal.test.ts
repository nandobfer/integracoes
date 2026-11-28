import { describe, expect, it } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import type { IntegrationDefinition } from "../../src/core/definition"
import { handleIntegrationsRequest } from "../../src/server/router"
import type { IntegrationAction } from "../../src/server/runtime"
import { createTestRuntime } from "../../src/testing"

const smtp = defineIntegration({
    id: "smtp",
    name: "SMTP",
    description: "E-mail",
    streamsDebugOverPusher: true,
    permissions: { view: "smtp.view", edit: "smtp.edit" },
    publicFields: [{ key: "host", label: "Host", kind: "text" }],
    secretFields: [
        { key: "password", label: "Senha", env: ["SMTP_PASSWORD"] },
        { key: "token", label: "Token automático", managed: true },
    ],
})
const pusher = defineIntegration({ id: "pusher", name: "Pusher", description: "Tempo real", streamsDebugOverPusher: false, permissions: { view: "pusher.view", edit: "pusher.edit" }, publicFields: [], secretFields: [] })

/** Verificador do app: só as chaves concedidas valem (`test`/`logs`/`reveal` seguem `view`/`edit`). */
function grants(keys: string[]) {
    const granted = new Set(keys)
    const keyOf = (action: IntegrationAction, def: IntegrationDefinition) => (action === "reveal" ? def.permissions?.edit : action === "test" || action === "logs" ? def.permissions?.view : def.permissions?.[action as "view" | "edit" | "explore"])
    return {
        authorize: async (_request: Request, action: IntegrationAction, def: IntegrationDefinition | null) => {
            if (!def) return { id: "u1" }
            const key = keyOf(action, def)
            return key && granted.has(key) ? { id: "u1" } : new Response(JSON.stringify({ success: false }), { status: 403 })
        },
        permissions: async () => (action: IntegrationAction, def: IntegrationDefinition) => {
            const key = keyOf(action, def)
            return Boolean(key && granted.has(key))
        },
    }
}

const get = (path: string) => handleIntegrationsRequest(new Request(`http://app/api/integrations/${path}`), { segments: path.split("/").filter(Boolean) })
const post = (path: string) => handleIntegrationsRequest(new Request(`http://app/api/integrations/${path}`, { method: "POST" }), { segments: path.split("/").filter(Boolean) })

describe("permissões por integração (`permissions` do app)", () => {
    it("a lista só traz o que a pessoa pode ver, com as ações liberadas", async () => {
        createTestRuntime({ integrations: [smtp, pusher], overrides: grants(["smtp.view"]) })
        const body = (await (await get("")).json()) as { data: Array<{ id: string; capabilities: Record<string, boolean> }> }
        expect(body.data.map((item) => item.id)).toEqual(["smtp"])
        expect(body.data[0]!.capabilities).toMatchObject({ edit: false, test: true, logs: true, reveal: false })
    })

    it("o detalhe de quem só vê sai com `edit` e `reveal` desligados; quem edita recebe os dois", async () => {
        createTestRuntime({ integrations: [smtp], overrides: grants(["smtp.view"]) })
        const viewer = (await (await get("smtp")).json()) as { data: { capabilities: Record<string, boolean> } }
        expect(viewer.data.capabilities).toMatchObject({ edit: false, reveal: false })

        createTestRuntime({ integrations: [smtp], overrides: grants(["smtp.view", "smtp.edit"]) })
        const editor = (await (await get("smtp")).json()) as { data: { capabilities: Record<string, boolean> } }
        expect(editor.data.capabilities).toMatchObject({ edit: true, reveal: true })
    })

    it("sem `permissions`, tudo liberado (Opex)", async () => {
        createTestRuntime({ integrations: [smtp, pusher] })
        const body = (await (await get("")).json()) as { data: Array<{ id: string; capabilities: Record<string, boolean> }> }
        expect(body.data.map((item) => item.id)).toEqual(["smtp", "pusher"])
        expect(Object.values(body.data[0]!.capabilities).every(Boolean)).toBe(true)
    })
})

describe("revelar campo privado", () => {
    it("devolve o valor salvo sem cache e audita sem o valor", async () => {
        const runtime = createTestRuntime({ integrations: [smtp], overrides: grants(["smtp.view", "smtp.edit"]) })
        const box = runtime.deps.secretBox.encrypt("s3nh4-secreta")
        runtime.setConfigs({ smtp: { integrationId: "smtp", publicValues: {}, secretValues: { password: box } } })
        const res = await post("smtp/secrets/password/reveal")
        expect(res.status).toBe(200)
        expect(res.headers.get("cache-control")).toContain("no-store")
        expect(await res.json()).toEqual({ success: true, data: { value: "s3nh4-secreta", source: "db" } })
        expect(runtime.audits).toEqual([expect.objectContaining({ acao: "REVELAR_SEGREDO", entidadeId: "smtp", userId: "u1", depois: { campo: "password", origem: "db" } })])
        expect(JSON.stringify(runtime.audits)).not.toContain("s3nh4-secreta")
        expect(JSON.stringify(runtime.logger.lines)).not.toContain("s3nh4-secreta")
    })

    it("revela também o valor vindo do ambiente", async () => {
        createTestRuntime({ integrations: [smtp], env: { SMTP_PASSWORD: "do-env" }, overrides: grants(["smtp.view", "smtp.edit"]) })
        expect(await (await post("smtp/secrets/password/reveal")).json()).toEqual({ success: true, data: { value: "do-env", source: "env" } })
    })

    it("quem só vê recebe 403 e nada é auditado", async () => {
        const runtime = createTestRuntime({ integrations: [smtp], env: { SMTP_PASSWORD: "do-env" }, overrides: grants(["smtp.view"]) })
        expect((await post("smtp/secrets/password/reveal")).status).toBe(403)
        expect(runtime.audits).toEqual([])
    })

    it("recusa segredo gerenciado, campo inexistente e segredo não configurado", async () => {
        createTestRuntime({ integrations: [smtp], overrides: grants(["smtp.view", "smtp.edit"]) })
        expect((await post("smtp/secrets/token/reveal")).status).toBe(400)
        expect((await post("smtp/secrets/nada/reveal")).status).toBe(404)
        expect((await post("smtp/secrets/password/reveal")).status).toBe(404)
    })
})
