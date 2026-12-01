import { beforeEach, describe, expect, it, vi } from "vitest"
import { createTestRuntime, type TestRuntime } from "../../src/testing"
import { getIntegrationDetail, updateIntegration } from "../../src/server/service"
import { pusherIntegration } from "../../src/integrations/pusher"
import { smtpIntegration } from "../../src/integrations/smtp"

/**
 * MON-12: esconder o card "Documentação da API" (`apiDocs: false`) não mexe nos dados. Um `swaggerUrl` gravado antes
 * continua no documento depois de salvar outros campos sem ele (o PATCH da tela, sem o card, não manda `swaggerUrl`).
 */

const SAVED_SWAGGER = "https://exemplo.com/openapi.json"
let runtime: TestRuntime

beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => undefined)
    vi.spyOn(console, "warn").mockImplementation(() => undefined)
    runtime = createTestRuntime({ integrations: [smtpIntegration(), pusherIntegration()] })
})

describe("swaggerUrl gravado nas integrações sem card de documentação", () => {
    it.each(["smtp", "pusher"])("%s: salvar sem swaggerUrl preserva o valor gravado", async (id) => {
        // Gravado antes da mudança (quando o card ainda aparecia).
        await updateIntegration(id, { swaggerUrl: SAVED_SWAGGER }, "dono")
        expect(runtime.persistence.state.configs.get(id)?.swaggerUrl).toBe(SAVED_SWAGGER)

        const publicValues = id === "smtp" ? { host: "smtp.exemplo.com" } : { appId: "app-123" }
        await updateIntegration(id, { publicValues }, "dono")

        const doc = runtime.persistence.state.configs.get(id)!
        expect(doc.swaggerUrl).toBe(SAVED_SWAGGER)
        expect(doc.publicValues).toMatchObject(publicValues)
        const detail = await getIntegrationDetail(id)
        expect(detail.swaggerUrl).toBe(SAVED_SWAGGER)
        expect(detail.definition?.apiDocs).toBe(false)
    })
})
