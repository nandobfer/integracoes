import { beforeEach, describe, expect, it, vi } from "vitest"

/**
 * Debug sempre ativo: não existe modo debug a ligar. Todo evento de `integrationDebug` vai para o
 * `integration_logs` e para o realtime, inclusive com documentos antigos que ainda têm `debugMode: false`.
 */

const mocks = vi.hoisted(() => ({ created: [] as Array<Record<string, unknown>> }))

vi.mock("../../src/server/core-models", () => ({
    coreModels: async () => ({
        IntegrationLog: {
            create: async (doc: Record<string, unknown>) => {
                mocks.created.push(doc)
                return doc
            },
        },
    }),
}))

import { defineIntegration } from "../../src/core/definition"
import { drainIntegrationDebug, integrationDebug } from "../../src/server/debug"
import { createTestRuntime } from "../../src/testing"

const github = defineIntegration({ id: "github", name: "GitHub", description: "Repos", streamsDebugOverPusher: true, publicFields: [], secretFields: [{ key: "token", label: "Token" }] })

beforeEach(() => {
    mocks.created.length = 0
    vi.spyOn(console, "log").mockImplementation(() => undefined)
    vi.spyOn(console, "warn").mockImplementation(() => undefined)
})

describe("integrationDebug", () => {
    it.each([
        ["sem documento salvo", {}],
        ["documento antigo com debugMode: false", { github: { debugMode: false, environment: "interno" } }],
    ])("registra sempre (%s)", async (_label, configs) => {
        const runtime = createTestRuntime({ integrations: [github], configs })
        integrationDebug("github").info("chamada feita", { status: 200 })
        await drainIntegrationDebug()
        expect(mocks.created).toHaveLength(1)
        expect(mocks.created[0]).toMatchObject({ integrationId: "github", level: "info", message: "chamada feita" })
        await new Promise((resolve) => setTimeout(resolve, 600))
        expect(runtime.realtime.events.some((event) => event.channels.includes("private-integration-github") && event.event === "debug-log")).toBe(true)
    })

    it("continua mascarando os segredos da integração", async () => {
        const runtime = createTestRuntime({ integrations: [github] })
        runtime.setConfigs({ github: { secretValues: { token: runtime.deps.secretBox.encrypt("ghp_segredo123") } } })
        integrationDebug("github").warn("token ghp_segredo123 recusado")
        await drainIntegrationDebug()
        expect(String(mocks.created[0]?.message)).not.toContain("ghp_segredo123")
    })
})
