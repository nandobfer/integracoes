import { debugFetch, defineIntegrationServer, fail, getIntegrationConfig, integrationDebug, stepSignal, type IntegrationTester } from "@nandobfer/integracoes/server"

const testExemplo: IntegrationTester = async ({ emit, signal }) => {
    const { baseUrl, token } = await getIntegrationConfig<{ baseUrl?: string; token?: string }>("exemplo")
    if (!baseUrl || !token) fail("Informe a URL base e o token")
    emit("step", `GET ${baseUrl}/health`)
    const res = await debugFetch(integrationDebug("exemplo"), "Exemplo", `${baseUrl}/health`, { headers: { Authorization: `Bearer ${token}` }, signal: stepSignal(signal, 10_000) })
    if (!res.ok) fail(`O serviço respondeu HTTP ${res.status}`)
    return "Serviço respondendo"
}

export const exemploServer = defineIntegrationServer({ id: "exemplo", tester: testExemplo })
