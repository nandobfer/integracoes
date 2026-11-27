import { coreModels } from "../../server/core-models"
import { getInternalBaseUrl } from "../../server/config"
import { requireDefinition } from "../../server/registry-runtime"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { runtime } from "../../server/runtime"
import { describeFetchError, fail, stepSignal, type IntegrationTester } from "../../server/tester"
import { INTERNAL_API_ID } from "./index"

// Teste de conexão: especificação pública + tokens de sistema ativos.
export const testInternalApi: IntegrationTester = async ({ emit, signal }) => {
    const def = await requireDefinition(INTERNAL_API_ID)
    const url = `${await getInternalBaseUrl()}${def.managedSwaggerPath ?? ""}`
    emit("step", `GET ${url}`)
    let res: Response
    try {
        res = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store", signal: stepSignal(signal, 20_000) })
    } catch (error) {
        fail(`Não foi possível chamar a própria API: ${describeFetchError(error)}`)
    }
    if (!res.ok) fail(`A especificação respondeu HTTP ${res.status}`)
    const spec = (await res.json().catch(() => null)) as { openapi?: string; paths?: Record<string, unknown> } | null
    if (!spec?.openapi?.startsWith("3.")) fail("A resposta não é uma especificação OpenAPI 3.x")
    emit("success", `Especificação OpenAPI ${spec.openapi} com ${Object.keys(spec.paths ?? {}).length} caminho(s)`)

    await runtime().connect()
    const { ApiToken } = await coreModels()
    const tokens = await ApiToken.countDocuments({ revogadoEm: null })
    emit(tokens > 0 ? "success" : "info", tokens > 0 ? `${tokens} token(s) de sistema ativo(s)` : "Nenhum token de sistema ativo: os endpoints públicos recusarão toda chamada")
    return "API interna documentada e protegida por token"
}

/** Explorador: chama a própria aplicação SEM injetar credencial; quem explora informa o Bearer do token. */
export function internalApiServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> = {}): IntegrationServerAdapter {
    return defineIntegrationServer({ id: INTERNAL_API_ID, tester: testInternalApi, explorer: { authorize: () => null, clientAuthorization: true }, ...extension })
}
