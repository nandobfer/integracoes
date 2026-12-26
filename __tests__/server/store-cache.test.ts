import { beforeEach, expect, it, vi } from "vitest"
import { invalidateStoredIntegrations, loadStoredIntegration } from "../../src/server/store"
import type { StoredIntegration } from "../../src/server/store-types"
import { createTestRuntime } from "../../src/testing"

const stored = (baseUrl: string) => ({ integrationId: "exa", publicValues: { baseUrl } }) as unknown as StoredIntegration
const urlOf = async () => (await loadStoredIntegration("exa"))?.publicValues?.baseUrl

/** Cada leitura do banco só responde quando o teste manda. */
let reads: ((docs: StoredIntegration[]) => void)[]
beforeEach(() => {
    const { persistence } = createTestRuntime({ integrations: [] })
    reads = []
    vi.spyOn(persistence.configs, "list").mockImplementation(() => new Promise((resolve) => reads.push(resolve)))
    invalidateStoredIntegrations()
})
const started = (count: number) => vi.waitFor(() => expect(reads).toHaveLength(count))

it("leituras simultâneas dividem a mesma consulta, e a seguinte usa o cache", async () => {
    const both = Promise.all([urlOf(), urlOf()])
    await started(1)
    reads[0]!([stored("a")])
    expect(await both).toEqual(["a", "a"])
    expect(await urlOf()).toBe("a")
    expect(reads).toHaveLength(1)
})

it("salvar durante uma leitura descarta o resultado antigo, mesmo que ele chegue por último", async () => {
    const before = urlOf()
    await started(1)
    invalidateStoredIntegrations()
    const after = urlOf()
    await started(2)
    reads[1]!([stored("nova")])
    expect(await after).toBe("nova")
    reads[0]!([stored("antiga")])
    await before
    expect(await urlOf()).toBe("nova")
    expect(reads).toHaveLength(2)
})
