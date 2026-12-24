import { defineLibraryIntegration, type IntegrationDefinition } from "../../../core/definition"
import type { TelemetryEnvironment } from "../catalog"
import { normalizeSampleRate, type TelemetrySettings } from "../protocol"

/** Adaptador opcional da central: interruptores, amostragem e acesso de leitura ao Prometheus e ao Umami. Módulo puro. */

export const TELEMETRIA_INTEGRATION_ID = "telemetria"

/** Primeira versão do Umami com chaves de API. */
export const UMAMI_API_KEY_MIN_VERSION = "3.4.0"

export interface TelemetriaValues {
    productionEnabled?: boolean
    previewEnabled?: boolean
    developmentEnabled?: boolean
    /** Porcentagem (1 a 100). */
    samplePercent?: number
    prometheusUrl?: string
    umamiUrl?: string
    umamiUsername?: string
    umamiPassword?: string
    umamiApiKey?: string
    [key: string]: unknown
}

export const TELEMETRIA_ENVIRONMENT_FIELDS: Record<TelemetryEnvironment, "productionEnabled" | "previewEnabled" | "developmentEnabled"> = {
    production: "productionEnabled",
    preview: "previewEnabled",
    development: "developmentEnabled",
}

export interface TelemetriaIntegrationOptions extends Partial<Omit<IntegrationDefinition, "id" | "publicFields" | "secretFields">> {
    /** Endereço padrão do Prometheus, na rede privada do servidor. */
    prometheusUrl?: string
    /** Endereço padrão do Umami. */
    umamiUrl?: string
}

export function telemetriaIntegration(options: TelemetriaIntegrationOptions = {}): IntegrationDefinition {
    const { prometheusUrl, umamiUrl, ...overrides } = options
    return defineLibraryIntegration({
        id: TELEMETRIA_INTEGRATION_ID,
        name: "Telemetria",
        description: "Medição de uso, erros e tempo das operações do app",
        streamsDebugOverPusher: true,
        apiDocs: false,
        publicFields: [
            { key: "productionEnabled", label: "Coletar em produção", kind: "boolean", defaultValue: true },
            { key: "previewEnabled", label: "Coletar nas prévias", kind: "boolean", defaultValue: false },
            { key: "developmentEnabled", label: "Coletar em desenvolvimento", kind: "boolean", defaultValue: false },
            { key: "samplePercent", label: "Amostragem", description: "Parte das interações medidas. A mesma amostra vale para sucesso, erro e evento de uso", kind: "number", unit: "%", defaultValue: 100, min: 1, max: 100 },
            { key: "prometheusUrl", label: "Endereço do Prometheus", description: "Endereço que o servidor do app alcança na rede privada", kind: "url", placeholder: "http://prometheus:9090", ...(prometheusUrl ? { defaultValue: prometheusUrl } : {}) },
            { key: "umamiUrl", label: "Endereço do Umami", kind: "url", placeholder: "https://umami.exemplo.com", ...(umamiUrl ? { defaultValue: umamiUrl } : {}) },
            { key: "umamiUsername", label: "Usuário do Umami", description: "De preferência um usuário só de leitura", kind: "text" },
        ],
        secretFields: [
            { key: "umamiPassword", label: "Senha do Umami", description: "Usada só quando não há chave de API" },
            { key: "umamiApiKey", label: "Chave de API do Umami", description: `Exige o Umami ${UMAMI_API_KEY_MIN_VERSION} ou mais recente. Preenchida, vale no lugar do usuário e da senha` },
        ],
        ...overrides,
    })
}

/** Configuração em vigor num ambiente. */
export function telemetrySettingsOf(values: Partial<TelemetriaValues> | null | undefined, environment: TelemetryEnvironment): TelemetrySettings {
    const field = TELEMETRIA_ENVIRONMENT_FIELDS[environment]
    return { enabled: values?.[field] ?? environment === "production", sampleRate: normalizeSampleRate(Number(values?.samplePercent ?? 100) / 100) }
}
