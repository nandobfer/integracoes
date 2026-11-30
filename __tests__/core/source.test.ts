import { describe, expect, it } from "vitest"
import { defineIntegration, defineLibraryIntegration, extendDefinition, integrationSource } from "../../src/core/definition"
import { buildIntegrationUpdateSchema } from "../../src/core/schemas"
import { INTEGRATION_SOURCE_LABELS, LEGACY_DOC_DEFAULTS } from "../../src/core/fields"
import { cronsIntegration } from "../../src/integrations/crons"
import { githubIntegration } from "../../src/integrations/github"
import { aiCostIntegrations, aiIntegrationList } from "../../src/integrations/ia"
import { customProviderDefinition } from "../../src/integrations/ia/custom/pure"
import { internalApiIntegration } from "../../src/integrations/internal-api"
import { pusherIntegration } from "../../src/integrations/pusher"
import { smtpIntegration } from "../../src/integrations/smtp"
import { storageS3Integration } from "../../src/integrations/storage-s3"

/** Origem do adaptador (badge "Biblioteca"/"Próprio" da lista) e o fim do ambiente e do modo debug. */

const LIBRARY_DEFINITIONS = [
    pusherIntegration(),
    smtpIntegration(),
    storageS3Integration(),
    githubIntegration(),
    cronsIntegration(),
    internalApiIntegration({ specPath: "/api/openapi.json" }),
    ...aiIntegrationList(),
    ...aiCostIntegrations(),
    customProviderDefinition({ slug: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1" }),
]

describe("origem do adaptador", () => {
    it("toda definição publicada pela biblioteca sai como `library`", () => {
        expect(LIBRARY_DEFINITIONS.length).toBeGreaterThan(10)
        for (const def of LIBRARY_DEFINITIONS) expect([def.id, integrationSource(def)]).toEqual([def.id, "library"])
    })

    it("uma definição do app (defineIntegration) é `app` (próprio)", () => {
        const own = defineIntegration({ id: "exemplo", name: "Exemplo", description: "x", streamsDebugOverPusher: true, publicFields: [], secretFields: [] })
        expect(integrationSource(own)).toBe("app")
        expect(integrationSource(defineLibraryIntegration({ ...own }))).toBe("library")
    })

    it("estender uma definição da biblioteca preserva a origem", () => {
        const github = githubIntegration()
        expect(integrationSource(extendDefinition(github, { publicFields: [...github.publicFields] }))).toBe("library")
    })

    it("rótulos em pt-BR", () => {
        expect(INTEGRATION_SOURCE_LABELS).toEqual({ library: "Biblioteca", app: "Próprio" })
    })
})

describe("sem ambiente nem modo debug", () => {
    const schema = buildIntegrationUpdateSchema(smtpIntegration())

    it("o PATCH recusa `environment` e `debugMode`", () => {
        expect(schema.safeParse({ environment: "interno" }).success).toBe(false)
        expect(schema.safeParse({ debugMode: true }).success).toBe(false)
        expect(schema.safeParse({ publicValues: { host: "smtp.exemplo.com" } }).success).toBe(true)
    })

    it("nenhuma definição da biblioteca declara ambiente nem variáveis de debug", () => {
        for (const def of LIBRARY_DEFINITIONS) {
            expect(def).not.toHaveProperty("defaultEnvironment")
            expect(def).not.toHaveProperty("debugEnv")
        }
    })

    it("documentos novos gravam os valores legados que versões anteriores exigem", () => {
        expect(LEGACY_DOC_DEFAULTS).toEqual({ environment: "externo", debugMode: false })
    })
})
