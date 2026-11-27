import { describe, expect, it, vi } from "vitest"
import { defineIntegration } from "../../src/core/definition"
import { defineIntegrationServer } from "../../src/server/adapter"
import { createTestRuntime } from "../../src/testing"

vi.mock("../../src/mongoose/core-models", () => ({
    CronJobState: {
        updateOne: vi.fn(async () => ({ acknowledged: true })),
        findOneAndUpdate: vi.fn(async () => ({ jobId: "exemplo-sync" })),
    },
}))

import { runJobNow } from "../../src/server/scheduler"

describe("rotinas declaradas pelo adaptador", () => {
    it("rodar agora acha o executor no adaptador mesmo sem registerBuiltInJobs (outro bundle do app)", async () => {
        const crons = defineIntegration({
            id: "crons",
            name: "Crons",
            description: "Rotinas",
            defaultEnvironment: "interno",
            streamsDebugOverPusher: true,
            publicFields: [{ key: "jobs", label: "Rotinas", kind: "cron-jobs", defaultValue: [{ id: "exemplo-sync", label: "Sincronizar", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true }] }],
            secretFields: [],
        })
        const runner = vi.fn(async () => "sincronizado")
        createTestRuntime({ integrations: [crons], adapters: [defineIntegrationServer({ id: "exemplo", jobs: { "exemplo-sync": runner } })] })
        const result = await runJobNow("exemplo-sync")
        expect(runner).toHaveBeenCalledTimes(1)
        expect(result).toMatchObject({ ok: true, message: "sincronizado" })
    })
})
