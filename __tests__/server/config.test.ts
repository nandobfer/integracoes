import { describe, expect, it } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { getIntegration, isIntegrationConfigured } from "../../src/server/config"
import { createTestRuntime } from "../../src/testing"

const smtp = defineIntegration({
    id: "smtp",
    name: "SMTP",
    description: "E-mail",
    defaultEnvironment: "interno",
    streamsDebugOverPusher: true,
    publicFields: [
        { key: "host", label: "Host", kind: "text", env: ["SMTP_HOST"], required: true },
        { key: "port", label: "Porta", kind: "number", defaultValue: 587, env: ["SMTP_PORT"] },
        { key: "mode", label: "Modo", kind: "segmented", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }], defaultValue: "a" },
        { key: "extra", label: "Extra", kind: "text", required: true, visibleWhen: { field: "mode", equals: "b" } },
    ],
    secretFields: [{ key: "password", label: "Senha", env: ["SMTP_PASSWORD"], required: true }],
})

const gemini = defineIntegration({
    id: "ai_gemini",
    name: "Gemini",
    description: "IA",
    defaultEnvironment: "externo",
    streamsDebugOverPusher: true,
    publicFields: [],
    secretFields: [{ key: "apiKey", label: "API key", required: true, keyRing: true }],
})

describe("resolução das configurações (banco → ambiente → padrão)", () => {
    it("usa o banco, depois o ambiente e por fim o padrão do campo", async () => {
        const { deps } = createTestRuntime({ integrations: [smtp], configs: { smtp: { publicValues: { host: "db.example" } } }, env: { SMTP_HOST: "env.example", SMTP_PORT: "2525" } })
        const resolved = await getIntegration<{ host: string; port: number }>("smtp")
        expect(resolved.values.host).toBe("db.example")
        expect(resolved.values.port).toBe(2525)
        expect(deps.env?.SMTP_HOST).toBe("env.example")
    })

    it("segredo limpo explicitamente (null) não cai no ambiente", async () => {
        createTestRuntime({ integrations: [smtp], configs: { smtp: { publicValues: { host: "h" }, secretValues: { password: null } } }, env: { SMTP_PASSWORD: "do-env" } })
        const resolved = await getIntegration("smtp")
        expect(resolved.values.password).toBeUndefined()
        expect(resolved.secretSources.password).toBe("none")
        expect(isIntegrationConfigured(smtp, resolved)).toBe(false)
    })

    it("segredo do ambiente vale quando o banco nunca gravou", async () => {
        createTestRuntime({ integrations: [smtp], configs: {}, env: { SMTP_HOST: "h", SMTP_PASSWORD: "do-env" } })
        const resolved = await getIntegration("smtp")
        expect(resolved.values.password).toBe("do-env")
        expect(resolved.secretSources.password).toBe("env")
        expect(isIntegrationConfigured(smtp, resolved)).toBe(true)
    })

    it("campo condicional obrigatório só conta quando a condição vale", async () => {
        const runtime = createTestRuntime({ integrations: [smtp], configs: { smtp: { publicValues: { host: "h", mode: "b" } } }, env: { SMTP_PASSWORD: "x" } })
        expect(isIntegrationConfigured(smtp, await getIntegration("smtp"))).toBe(false)
        runtime.setConfigs({ smtp: { publicValues: { host: "h", mode: "a" } } })
        expect(isIntegrationConfigured(smtp, await getIntegration("smtp"))).toBe(true)
    })

    it("o segredo de chaveiro vem da chave principal", async () => {
        const runtime = createTestRuntime({ integrations: [gemini] })
        const secret = runtime.deps.secretBox.encrypt("chave-principal")
        runtime.setConfigs({ ai_gemini: { apiKeys: [{ id: "k1", name: "Principal", secret, createdAt: new Date(), updatedAt: new Date() }], activeApiKeyId: "k1" } })
        const resolved = await getIntegration<{ apiKey?: string }>("ai_gemini")
        expect(resolved.values.apiKey).toBe("chave-principal")
        expect(isIntegrationConfigured(gemini, resolved)).toBe(true)
        runtime.setConfigs({ ai_gemini: { apiKeys: [], activeApiKeyId: null } })
        expect(isIntegrationConfigured(gemini, await getIntegration("ai_gemini"))).toBe(false)
    })
})
