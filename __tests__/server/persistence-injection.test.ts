import { beforeEach, describe, expect, it, vi } from "vitest"

/**
 * Persistência injetada pelo app: com `memoryPersistence()` no lugar do adaptador Mongoose, os fluxos reais da
 * central (PATCH, status do teste, logs, chaveiro, provedor customizado e rotinas) gravam e leem só pela
 * persistência injetada, sem tocar nos modelos Mongoose.
 */

vi.mock("../../src/mongoose/core-models", async (importOriginal) => {
    const forbidden = (name: string) =>
        new Proxy({}, {
            get() {
                throw new Error(`o modelo Mongoose ${name} não deve ser usado com a persistência injetada`)
            },
        })
    return {
        ...(await importOriginal<Record<string, unknown>>()),
        Integration: forbidden("Integration"),
        IntegrationStatus: forbidden("IntegrationStatus"),
        IntegrationLog: forbidden("IntegrationLog"),
        CronJobState: forbidden("CronJobState"),
        ApiToken: forbidden("ApiToken"),
    }
})
vi.mock("../../src/mongoose/persistence", () => {
    throw new Error("o adaptador Mongoose não deve ser carregado com a persistência injetada")
})

import { defineIntegration } from "../../src/core/definition"
import { createTestRuntime, type TestRuntime } from "../../src/testing"
import { defineIntegrationServer } from "../../src/server/adapter"
import { getIntegrationDetail, listIntegrationLogs, listIntegrations, updateIntegration } from "../../src/server/service"
import { runIntegrationTest } from "../../src/server/test-runner"
import { drainIntegrationDebug, integrationDebug } from "../../src/server/debug"
import { rescheduleJobs, syncJobState } from "../../src/server/scheduler"
import { extendPersistence } from "../../src/server/persistence"
import { aiIntegrationList } from "../../src/integrations/ia"
import { createAiApiKey, listAiApiKeys, makePrimaryAiApiKey, removeAiApiKey, setAiApiKeySelected } from "../../src/integrations/ia/features/ai/server/api-keys"
import type { CronJobConfig } from "../../src/core/crons"

const exemplo = defineIntegration({
    id: "exemplo",
    name: "Exemplo",
    description: "Serviço de exemplo",
    streamsDebugOverPusher: false,
    publicFields: [{ key: "host", label: "Host", kind: "text" }],
    secretFields: [{ key: "token", label: "Token" }],
})

let runtime: TestRuntime

beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => undefined)
    vi.spyOn(console, "warn").mockImplementation(() => undefined)
    runtime = createTestRuntime({ integrations: [exemplo, ...aiIntegrationList()], adapters: [defineIntegrationServer({ id: "exemplo", tester: async () => "conectado" })] })
})

describe("persistência em memória injetada", () => {
    it("o PATCH cria o documento (com os valores legados) e grava campos e segredos cifrados", async () => {
        await updateIntegration("exemplo", { publicValues: { host: "api.exemplo.com" }, secrets: { token: { action: "set", value: "tok-123" } } }, "dono")
        const doc = runtime.persistence.state.configs.get("exemplo")!
        expect(doc).toMatchObject({ environment: "externo", debugMode: false, publicValues: { host: "api.exemplo.com" }, updatedBy: "dono" })
        expect(JSON.stringify(doc)).not.toContain("tok-123")
        const detail = await getIntegrationDetail("exemplo")
        expect(detail.publicValues.host).toBe("api.exemplo.com")
        expect(detail.secrets.token).toMatchObject({ configured: true, source: "db" })
    })

    it("o resultado do teste vira o status da lista e do detalhe", async () => {
        await runIntegrationTest("exemplo", { source: "manual", testers: { exemplo: async () => "conectado" } })
        expect(runtime.persistence.state.statuses.get("exemplo")).toMatchObject({ status: "ok", source: "manual", runningSince: null })
        expect((await listIntegrations()).find((item) => item.id === "exemplo")?.health.status).toBe("ok")
        expect((await getIntegrationDetail("exemplo")).health.status).toBe("ok")
    })

    it("os logs de debug são gravados e lidos pela persistência, com escopo", async () => {
        integrationDebug("exemplo").info("sem escopo")
        integrationDebug("exemplo").info("da central", { scope: "c1" })
        await drainIntegrationDebug()
        expect((await listIntegrationLogs("exemplo")).map((line) => line.message)).toEqual(["sem escopo", "da central"])
        expect((await listIntegrationLogs("exemplo", { scope: "c1" })).map((line) => line.message)).toEqual(["da central"])
    })

    it("o chaveiro inteiro funciona sobre a persistência injetada", async () => {
        const [first] = await createAiApiKey("gemini", { name: "Pessoal", secret: "gm-1" }, "dono")
        const keys = await createAiApiKey("gemini", { name: "Empresa", secret: "gm-2" }, "dono")
        const second = keys.find((key) => key.name === "Empresa")!
        expect(keys.find((key) => key.id === first!.id)).toMatchObject({ primary: true, active: true })
        expect(second).toMatchObject({ primary: false, active: false })

        await setAiApiKeySelected("gemini", second.id, { selected: true }, "dono")
        await makePrimaryAiApiKey("gemini", second.id, "dono")
        const ring = runtime.persistence.state.configs.get("ai_gemini")!
        expect(ring.activeApiKeyId).toBe(second.id)
        expect(new Set(ring.selectedApiKeyIds)).toEqual(new Set([first!.id, second.id]))

        await removeAiApiKey("gemini", first!.id, "dono")
        expect((await listAiApiKeys("gemini")).map((key) => key.name)).toEqual(["Empresa"])
        expect(JSON.stringify(runtime.persistence.state.configs.get("ai_gemini"))).not.toContain("gm-2")
    })

    it("as rotinas criam, reagendam e só regravam o agendamento quando ele muda", async () => {
        const job: CronJobConfig = { id: "limpeza", label: "Limpeza", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true }
        const now = new Date("2026-11-28T10:00:00Z")
        await syncJobState(job, now)
        const created = runtime.persistence.state.cronStates.get("limpeza")!
        expect(created.nextRunAt).toBeInstanceOf(Date)
        const signature = created.scheduleSignature
        await syncJobState(job, new Date("2026-11-28T10:01:00Z"))
        expect(runtime.persistence.state.cronStates.get("limpeza")!.scheduleSignature).toBe(signature)

        await rescheduleJobs([{ ...job, schedule: { type: "interval", minutes: 30 } }], now)
        expect(runtime.persistence.state.cronStates.get("limpeza")!.scheduleSignature).not.toBe(signature)
    })

    it("extendPersistence troca só as operações indicadas e delega o resto", async () => {
        const base = runtime.persistence
        const extended = extendPersistence({ configs: { list: async () => [] } }, async () => base)
        await base.configs.create("exemplo", "dono")
        expect(await extended.configs.list()).toEqual([])
        expect(await extended.configs.exists("exemplo")).toBe(true)
    })
})
