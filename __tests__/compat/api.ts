/** Ponte dos testes portados do Opex: `@/lib/api` (cliente HTTP da central nos testes de tela). */
import type { IntegrationsHttpClient } from "../../src/react/runtime"
export { apiErrorMessage, unwrapApi } from "../../src/react/runtime"

const unavailable = async () => {
    throw new Error("api não simulada no teste")
}
export const api = { get: unavailable, post: unavailable, patch: unavailable, put: unavailable, delete: unavailable } as unknown as IntegrationsHttpClient
