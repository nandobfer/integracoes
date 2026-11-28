import { afterEach, describe, expect, it, vi } from "vitest"

/**
 * Dados de IA com modelos trocados pelo app (`configureIaServer({ models })`): os favoritos gravam e leem pelo
 * modelo injetado, sem a coleção padrão da biblioteca.
 */

import { configureIaServer } from "../../src/integrations/ia/server-config"
import { iaModels } from "../../src/integrations/ia/models"
import { addModelFavorite, listModelFavorites, removeModelFavorite } from "../../src/integrations/ia/features/ai/model-favorites/server/service"
import { createTestRuntime } from "../../src/testing"

afterEach(() => configureIaServer({}))

function memoryFavorites() {
    const rows: Array<{ userId: string; provider: string; model: string; createdAt: Date }> = []
    const match = (filter: Record<string, unknown>) => (row: (typeof rows)[number]) => Object.entries(filter).every(([key, value]) => row[key as keyof typeof row] === value)
    const query = <T>(value: T) => ({ lean: async () => value, sort: () => ({ lean: async () => value }) })
    return {
        rows,
        model: {
            find: (filter: Record<string, unknown>) => query(rows.filter(match(filter))),
            findOne: (filter: Record<string, unknown>) => query(rows.find(match(filter)) ?? null),
            create: async (doc: (typeof rows)[number]) => rows.push(doc),
            deleteOne: async (filter: Record<string, unknown>) => {
                const index = rows.findIndex(match(filter))
                if (index >= 0) rows.splice(index, 1)
                return { deletedCount: index >= 0 ? 1 : 0 }
            },
        },
    }
}

describe("modelos de IA injetados", () => {
    it("sem configuração, valem os modelos Mongoose da biblioteca", async () => {
        const { AiModelFavorite } = await import("../../src/integrations/ia/models/AiModelFavorite")
        expect(iaModels().AiModelFavorite).toBe(AiModelFavorite)
    })

    it("os favoritos usam o modelo trocado pelo app", async () => {
        createTestRuntime({ integrations: [] })
        const favorites = memoryFavorites()
        configureIaServer({ models: { AiModelFavorite: favorites.model as never } })
        vi.spyOn(console, "log").mockImplementation(() => undefined)

        await addModelFavorite({ provider: "gemini", model: "gemini-2.5-pro" }, "dono")
        expect(favorites.rows).toHaveLength(1)
        expect(await listModelFavorites("dono")).toEqual({ favorites: [{ provider: "gemini", model: "gemini-2.5-pro" }] })
        await removeModelFavorite({ provider: "gemini", model: "gemini-2.5-pro" }, "dono")
        expect(favorites.rows).toHaveLength(0)
    })
})
