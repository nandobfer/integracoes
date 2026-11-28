import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração "Exa.ai" (subpath `/exa`) — parte PURA: a definição (o segredo `apiKey`) e os tipos da busca. O cliente
 * HTTP e o teste ficam em `./server`; o card "Onde é usado" em `./react`.
 */

export const EXA_INTEGRATION_ID = "exa"
export const EXA_BASE_URL = "https://api.exa.ai"

export interface ExaValues {
    apiKey?: string
    [key: string]: unknown
}

/** Resultado de busca ou de leitura de página. */
export interface ExaResult {
    title: string
    url: string
    /** Trecho do conteúdo da página (texto limpo, já cortado no tamanho pedido). */
    text: string
    publishedDate?: string
}

/** Página pedida em `contents`: com `error`, o Exa não conseguiu abrir (fora do ar, bloqueio, tempo esgotado). */
export interface ExaPage {
    url: string
    title: string
    text: string
    error?: string
}

/** Falha (sem chave, rede, 4xx/5xx) nunca lança: o chamador decide. */
export type ExaOutcome<T> = { ok: true; data: T; costUsd?: number; durationMs: number } | { ok: false; error: string; durationMs: number }

/** Quem usa a integração no app (card "Onde é usado"). */
export interface ExaUsage {
    label: string
    description: string
    /** Atalho para a configuração de quem usa. */
    href?: string
}

export function exaIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: EXA_INTEGRATION_ID,
        name: "Exa.ai",
        description: "Motor de busca na web",
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [{ key: "apiKey", label: "API key", description: "Chave do Exa.ai (dashboard.exa.ai › API Keys)", env: ["EXA_API_KEY"], required: true }],
        ...overrides,
    })
}
