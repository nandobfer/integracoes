import { afterEach, describe, expect, it, vi } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { defineIntegrationServer } from "../../src/server/adapter"
import { getIntegrationConfig, isIntegrationConfigured, getIntegration } from "../../src/server/config"
import { serverAdapterFor } from "../../src/server/registry-runtime"
import { fail, type IntegrationTester } from "../../src/server/tester"
import { createTestRuntime } from "../../src/testing"

/** Adaptador de um app (o mesmo do `examples/next-minimal`): nenhuma mudança no núcleo. */
const exemplo = defineIntegration({
    id: "exemplo",
    name: "Exemplo",
    description: "Serviço de exemplo do app",
    defaultEnvironment: "externo",
    streamsDebugOverPusher: true,
    publicFields: [{ key: "baseUrl", label: "URL base", kind: "url", required: true, urlOriginOnly: true }],
    secretFields: [{ key: "token", label: "Token", required: true }],
})

const testExemplo: IntegrationTester = async ({ emit }) => {
    const { baseUrl, token } = await getIntegrationConfig<{ baseUrl?: string; token?: string }>("exemplo")
    if (!baseUrl || !token) fail("Informe a URL base e o token")
    emit("step", `GET ${baseUrl}/health`)
    const res = await fetch(`${baseUrl}/health`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) fail(`O serviço respondeu HTTP ${res.status}`)
    return "Serviço respondendo"
}

describe("adaptador do app", () => {
    afterEach(() => vi.restoreAllMocks())

    it("registra, resolve a configuração e testa com o segredo do banco", async () => {
        const runtime = createTestRuntime({ integrations: [exemplo], adapters: [defineIntegrationServer({ id: "exemplo", tester: testExemplo })] })
        runtime.setConfigs({ exemplo: { publicValues: { baseUrl: "https://svc.example" }, secretValues: { token: runtime.deps.secretBox.encrypt("t0k3n") } } })
        expect(isIntegrationConfigured(exemplo, await getIntegration("exemplo"))).toBe(true)
        const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("ok"))
        const tester = serverAdapterFor(exemplo)?.tester
        await expect(tester!({ id: "exemplo", emit: vi.fn(), signal: new AbortController().signal })).resolves.toBe("Serviço respondendo")
        expect(new Headers(fetchMock.mock.calls[0]![1]!.headers).get("Authorization")).toBe("Bearer t0k3n")
    })

    it("sem configuração, o teste falha com a orientação", async () => {
        createTestRuntime({ integrations: [exemplo], adapters: [defineIntegrationServer({ id: "exemplo", tester: testExemplo })] })
        await expect(testExemplo({ id: "exemplo", emit: vi.fn(), signal: new AbortController().signal })).rejects.toThrow("Informe a URL base e o token")
    })
})

