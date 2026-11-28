import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração Gotenberg (PDF): conversão de HTML em PDF e PNG pelo Chromium do Gotenberg e a validade
 * das URLs dos arquivos gerados. Módulo puro (definição, constantes e regras dos campos).
 */

export const GOTENBERG_INTEGRATION_ID = "gotenberg"

export const GOTENBERG_DEFAULT_TIMEOUT_SECONDS = 30
export const GOTENBERG_TIMEOUT_LIMITS = { min: 5, max: 120 } as const
export const GOTENBERG_URL_TTL_DEFAULT_MINUTES = 15
export const GOTENBERG_URL_TTL_LIMITS = { min: 1, max: 1440 } as const
export const GOTENBERG_URL_TTL_MAX_DEFAULT_MINUTES = 60
export const GOTENBERG_URL_TTL_MAX_LIMITS = { min: 1, max: 10_080 } as const

export interface GotenbergValues {
    url?: string
    timeoutSeconds: number
    urlTtlMinutes: number
    urlTtlMaxMinutes: number
    [key: string]: unknown
}

export interface GotenbergIntegrationOptions extends Partial<Omit<IntegrationDefinition, "id" | "publicFields" | "secretFields">> {
    /** Descrição do campo URL interna (ex.: a rede Docker em que o serviço está). */
    urlDescription?: string
    /** Exemplo do campo URL interna. */
    urlPlaceholder?: string
}

export function gotenbergIntegration(options: GotenbergIntegrationOptions = {}): IntegrationDefinition {
    const { urlDescription = "Endereço do Gotenberg que o servidor do app alcança", urlPlaceholder = "http://gotenberg:3000", ...overrides } = options
    return defineLibraryIntegration({
        id: GOTENBERG_INTEGRATION_ID,
        name: "Gotenberg (PDF)",
        description: "Conversão de HTML em PDF e PNG e validade das URLs dos arquivos gerados",
        streamsDebugOverPusher: true,
        publicFields: [
            { key: "url", label: "URL interna", description: urlDescription, kind: "url", placeholder: urlPlaceholder, required: true },
            { key: "timeoutSeconds", label: "Tempo limite da conversão", kind: "number", unit: "s", defaultValue: GOTENBERG_DEFAULT_TIMEOUT_SECONDS, ...GOTENBERG_TIMEOUT_LIMITS },
            {
                key: "urlTtlMinutes",
                label: "Validade padrão das URLs dos documentos",
                description: "Validade das URLs de download e de envio dos documentos gerados",
                kind: "number",
                unit: "min",
                defaultValue: GOTENBERG_URL_TTL_DEFAULT_MINUTES,
                ...GOTENBERG_URL_TTL_LIMITS,
            },
            {
                key: "urlTtlMaxMinutes",
                label: "Validade máxima das URLs dos documentos",
                description: "Teto da validade que pode ser pedida (se ficar abaixo da padrão, vale a menor das duas)",
                kind: "number",
                unit: "min",
                defaultValue: GOTENBERG_URL_TTL_MAX_DEFAULT_MINUTES,
                ...GOTENBERG_URL_TTL_MAX_LIMITS,
            },
        ],
        secretFields: [],
        ...overrides,
    })
}

const positive = (value: unknown): number | null => (Number(value) > 0 ? Number(value) : null)

/**
 * Validade (minutos) das URLs dos documentos: o pedido (ou a padrão), limitado à máxima da integração e ao
 * teto do consumidor (`hardMaxMinutes`, ex.: 7 dias do SigV4). Com a máxima abaixo da padrão, vale a menor.
 */
export function gotenbergUrlTtlMinutes(values: Partial<GotenbergValues> | null | undefined, requestedMinutes?: number, options: { hardMaxMinutes?: number } = {}): number {
    const defaultMinutes = positive(values?.urlTtlMinutes) ?? GOTENBERG_URL_TTL_DEFAULT_MINUTES
    const configuredMax = positive(values?.urlTtlMaxMinutes) ?? GOTENBERG_URL_TTL_MAX_DEFAULT_MINUTES
    const maxMinutes = options.hardMaxMinutes ? Math.min(options.hardMaxMinutes, configuredMax) : configuredMax
    return Math.max(1, Math.min(requestedMinutes ?? defaultMinutes, maxMinutes))
}
