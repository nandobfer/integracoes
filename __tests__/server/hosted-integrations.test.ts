import { beforeEach, describe, expect, it, vi } from "vitest"

/**
 * Integração hospedada como aba da mãe (OPE-263): a lista leva `parent` e `hostTab`, e o caminho dela aponta para a aba
 * da página da mãe. As demais filhas não ganham `hostTab`.
 */

vi.mock("../../src/mongoose/persistence", () => {
    throw new Error("o adaptador Mongoose não deve ser carregado com a persistência injetada")
})

import { defineIntegration } from "../../src/core/definition"
import { listIntegrations } from "../../src/server/service"
import { createTestRuntime } from "../../src/testing"

const base = { streamsDebugOverPusher: false, publicFields: [], secretFields: [] } as const

beforeEach(() => {
    createTestRuntime({
        integrations: [
            defineIntegration({ ...base, id: "hub", name: "Hub", description: "Mãe", path: "provedores" }),
            defineIntegration({ ...base, id: "filho", name: "Filho", description: "Página própria", parent: "hub", path: "provedores/filho" }),
            defineIntegration({ ...base, id: "fx", name: "FX", description: "Aba", parent: "hub", hostTab: "cotacao" }),
        ],
    })
})

describe("lista com integração hospedada", () => {
    it("leva parent, hostTab e o caminho da aba; a filha com página própria fica sem hostTab", async () => {
        const list = await listIntegrations()
        expect(list.find((item) => item.id === "fx")).toMatchObject({ parent: "hub", hostTab: "cotacao", path: "/integracoes/provedores?aba=cotacao" })
        const child = list.find((item) => item.id === "filho")
        expect(child).toMatchObject({ parent: "hub", path: "/integracoes/provedores/filho" })
        expect(child?.hostTab).toBeUndefined()
    })
})
