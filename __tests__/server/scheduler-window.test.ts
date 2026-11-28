import { describe, expect, it, vi } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import type { Schedule } from "../../src/core/schedule"
import { defineIntegrationServer } from "../../src/server/adapter"
import { runSchedulerTick } from "../../src/server/scheduler"
import { createTestRuntime } from "../../src/testing"

/** Brasília = UTC-3 (sem horário de verão). */
const brt = (iso: string) => new Date(`${iso}-03:00`)

function cronsWith(schedule: Record<string, unknown>) {
    return defineIntegration({
        id: "crons",
        name: "Crons",
        description: "Rotinas",
        streamsDebugOverPusher: true,
        publicFields: [
            { key: "schedulerEnabled", label: "Agendador ativo", kind: "boolean", defaultValue: true },
            { key: "jobs", label: "Rotinas", kind: "cron-jobs", defaultValue: [{ id: "janela", label: "Com janela", kind: "internal", schedule: schedule as unknown as Schedule, enabled: true }] },
        ],
        secretFields: [],
    })
}

describe("agendador com janela de horário", () => {
    it("fora da janela não executa e só adia a próxima execução para a abertura", async () => {
        const runner = vi.fn(async () => "ok")
        const runtime = createTestRuntime({
            integrations: [cronsWith({ type: "interval", minutes: 60, window: { start: "08:00", end: "18:00" } })],
            adapters: [defineIntegrationServer({ id: "exemplo", jobs: { janela: runner } })],
        })
        // Estado antigo vencido (processo fora do ar durante a noite).
        await runtime.persistence.cronStates.ensure("janela", { scheduleSignature: "interval:60|08:00-18:00", nextRunAt: brt("2026-09-22T18:00:00") })

        const result = await runSchedulerTick(brt("2026-09-22T22:00:30"))
        expect(result.executed).toEqual([])
        expect(runner).not.toHaveBeenCalled()
        const [state] = await runtime.persistence.cronStates.list()
        expect(state!.nextRunAt!.toISOString()).toBe(brt("2026-09-23T08:00:00").toISOString())
        expect(state!.lastRunAt ?? null).toBeNull()
    })

    it("dentro da janela executa normalmente", async () => {
        const runner = vi.fn(async () => "ok")
        const runtime = createTestRuntime({
            integrations: [cronsWith({ type: "interval", minutes: 60, window: { start: "08:00", end: "18:00" } })],
            adapters: [defineIntegrationServer({ id: "exemplo", jobs: { janela: runner } })],
        })
        await runtime.persistence.cronStates.ensure("janela", { scheduleSignature: "interval:60|08:00-18:00", nextRunAt: brt("2026-09-22T10:00:00") })
        const result = await runSchedulerTick(brt("2026-09-22T10:00:30"))
        expect(result.executed).toEqual(["janela"])
        expect(runner).toHaveBeenCalledTimes(1)
    })
})
