import { beforeEach, describe, expect, it, vi } from "vitest"

/**
 * Debug sempre ativo: não existe modo debug a ligar. Todo evento de `integrationDebug` vai para o
 * `integration_logs` (aqui, a persistência em memória) e para o realtime, inclusive com documentos antigos que ainda têm `debugMode: false`.
 */

import { defineIntegration } from "../../src/core/definition"
import { drainIntegrationDebug, integrationDebug } from "../../src/server/debug"
import { createTestRuntime } from "../../src/testing"

const github = defineIntegration({ id: "github", name: "GitHub", description: "Repos", streamsDebugOverPusher: true, publicFields: [], secretFields: [{ key: "token", label: "Token" }] })

beforeEach(() => {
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
        const logs = runtime.persistence.state.logs
        expect(logs).toHaveLength(1)
        expect(logs[0]).toMatchObject({ integrationId: "github", level: "info", message: "chamada feita" })
        await new Promise((resolve) => setTimeout(resolve, 600))
        expect(runtime.realtime.events.some((event) => event.channels.includes("private-integration-github") && event.event === "debug-log")).toBe(true)
    })

    it("continua mascarando os segredos da integração", async () => {
        const runtime = createTestRuntime({ integrations: [github] })
        runtime.setConfigs({ github: { secretValues: { token: runtime.deps.secretBox.encrypt("ghp_segredo123") } } })
        integrationDebug("github").warn("token ghp_segredo123 recusado")
        await drainIntegrationDebug()
        expect(String(runtime.persistence.state.logs[0]?.message)).not.toContain("ghp_segredo123")
    })
})
