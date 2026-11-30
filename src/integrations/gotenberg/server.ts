import { DomainError } from "../../core/errors"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { getIntegration } from "../../server/config"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { convertHtml, gotenbergHealth, GOTENBERG_HEALTH_TIMEOUT_MS } from "./client"
import { GOTENBERG_DEFAULT_TIMEOUT_SECONDS, GOTENBERG_INTEGRATION_ID, type GotenbergValues } from "./index"

/** Servidor da integração Gotenberg (PDF): o cliente (`./client`), o teste de conexão e o adaptador. */
export { convertHtml, convertOfficeDocument, GOTENBERG_OFFICE_ROUTE, screenshotHtml, gotenbergHealth, gotenbergTarget, GOTENBERG_PDF_ROUTE, GOTENBERG_SCREENSHOT_ROUTE, GOTENBERG_HEALTH_TIMEOUT_MS } from "./client"
export type { GotenbergFormFields, GotenbergHealth, GotenbergTarget } from "./client"

/** HTML mínimo da conversão de fumaça do teste de conexão. */
export const GOTENBERG_SMOKE_HTML = "<!doctype html><html><head><meta charset=\"utf-8\"><title>Teste</title></head><body><p>Teste de conexão</p></body></html>"

const isTimeout = (error: unknown) => error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")

/**
 * Teste de conexão: `GET /health` (Gotenberg e Chromium `up`) e a conversão de um HTML mínimo em PDF dentro
 * do tempo limite da integração. Toda falha volta como mensagem em pt-BR (`fail`), nunca como exceção crua.
 */
export const testGotenberg: IntegrationTester = async ({ emit, signal }) => {
    const { values } = await getIntegration<GotenbergValues>(GOTENBERG_INTEGRATION_ID)
    if (!values.url?.trim()) fail("Informe a URL interna do Gotenberg")
    const timeoutSeconds = Number(values.timeoutSeconds) > 0 ? Number(values.timeoutSeconds) : GOTENBERG_DEFAULT_TIMEOUT_SECONDS

    emit("step", "Consultando GET /health do Gotenberg")
    let health
    try {
        health = await gotenbergHealth(signal)
    } catch (error) {
        if (isTimeout(error)) fail(`O Gotenberg não respondeu ao /health em ${Math.round(Math.min(timeoutSeconds * 1000, GOTENBERG_HEALTH_TIMEOUT_MS) / 1000)} s`)
        fail(`Não foi possível falar com o Gotenberg: ${describeFetchError(error)}`)
    }
    if (health.status !== "up" && health.chromium === null) fail(`O Gotenberg respondeu "${health.status}" no /health`)
    if (health.chromium !== "up") fail(`O Chromium do Gotenberg está "${health.chromium ?? "indisponível"}": a conversão de HTML não funciona`)
    if (health.status !== "up") fail(`O Gotenberg respondeu "${health.status}" no /health`)

    emit("step", `Convertendo um HTML de teste em PDF (tempo limite de ${timeoutSeconds} s)`)
    const startedAt = Date.now()
    let pdf: Buffer
    try {
        pdf = await convertHtml(GOTENBERG_SMOKE_HTML, {}, signal)
    } catch (error) {
        fail(error instanceof DomainError ? error.message : `A conversão de teste falhou: ${describeFetchError(error)}`)
    }
    if (pdf.subarray(0, 4).toString("latin1") !== "%PDF") fail("O Gotenberg respondeu a conversão de teste sem um PDF")
    emit("success", `Gotenberg e Chromium no ar; PDF de teste gerado em ${Date.now() - startedAt} ms`)
    return "Gotenberg no ar (Chromium disponível)"
}

export function gotenbergServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> = {}): IntegrationServerAdapter {
    return defineIntegrationServer({ id: GOTENBERG_INTEGRATION_ID, tester: testGotenberg, ...extension })
}
