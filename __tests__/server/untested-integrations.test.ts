import { beforeEach, describe, expect, it, vi } from "vitest"

/**
 * Integração sem teste de conexão (MON-11): estado neutro `untested` na lista e no detalhe (mesmo com um `error` antigo
 * gravado), fora da verificação periódica, e o "Testar conexão" sem teste não grava status. Integração com teste
 * falhando continua vermelha — são estados diferentes.
 */

vi.mock("../../src/mongoose/persistence", () => {
    throw new Error("o adaptador Mongoose não deve ser carregado com a persistência injetada")
})

import { defineIntegration } from "../../src/core/definition"
import { INTEGRATION_UNTESTED_MESSAGE } from "../../src/core/dto"
import { defineIntegrationServer } from "../../src/server/adapter"
import { getIntegrationDetail, listIntegrations } from "../../src/server/service"
import { runAllIntegrationHealthChecks, runIntegrationTest } from "../../src/server/test-runner"
import { createTestRuntime, type TestRuntime } from "../../src/testing"

const def = (id: string) => defineIntegration({ id, name: id, description: id, streamsDebugOverPusher: false, publicFields: [], secretFields: [] })
const failing = vi.fn<() => Promise<string>>(async () => {
    throw new Error("Credenciais recusadas")
})

let runtime: TestRuntime

beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => undefined)
    vi.spyOn(console, "warn").mockImplementation(() => undefined)
    failing.mockClear()
    runtime = createTestRuntime({
        integrations: [def("sem-teste"), def("com-teste")],
        adapters: [defineIntegrationServer({ id: "sem-teste" }), defineIntegrationServer({ id: "com-teste", tester: failing })],
    })
})

describe("integração sem teste de conexão", () => {
    it("aparece neutra na lista e no detalhe, mesmo com um erro antigo gravado; a com teste falhando segue vermelha", async () => {
        await runtime.persistence.statuses.save("sem-teste", { status: "error", latencyMs: 1, message: "Integração sem teste de conexão", checkedAt: new Date(), source: "scheduler" })
        await runIntegrationTest("com-teste", { source: "manual" })
        const list = await listIntegrations()
        expect(list.find((item) => item.id === "sem-teste")).toMatchObject({ testable: false, health: { status: "untested", message: INTEGRATION_UNTESTED_MESSAGE } })
        expect(list.find((item) => item.id === "com-teste")).toMatchObject({ testable: true, health: { status: "error", message: "Credenciais recusadas" } })
        expect(await getIntegrationDetail("sem-teste")).toMatchObject({ testable: false, health: { status: "untested" } })
    })

    it("fica fora da verificação periódica; a com teste entra", async () => {
        failing.mockImplementationOnce(async () => "conectado")
        const results = await runAllIntegrationHealthChecks(2)
        expect(Object.keys(results)).toEqual(["com-teste"])
        expect(await runtime.persistence.statuses.get("sem-teste")).toBeNull()
    })

    it("\"Testar conexão\" sem teste responde o motivo e não grava status", async () => {
        const emit = vi.fn()
        const result = await runIntegrationTest("sem-teste", { source: "manual", emit })
        expect(result).toMatchObject({ ok: false, untested: true, message: INTEGRATION_UNTESTED_MESSAGE })
        expect(emit).toHaveBeenCalledWith("info", INTEGRATION_UNTESTED_MESSAGE)
        expect(await runtime.persistence.statuses.get("sem-teste")).toBeNull()
    })
})
