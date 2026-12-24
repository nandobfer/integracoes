import { type IntegrationDefinition } from "../../../core/definition";
import type { TelemetryEnvironment } from "../catalog";
import { type TelemetrySettings } from "../protocol";
/** Adaptador opcional da central: interruptores, amostragem e acesso de leitura ao Prometheus e ao Umami. Módulo puro. */
export declare const TELEMETRIA_INTEGRATION_ID = "telemetria";
/** Primeira versão do Umami com chaves de API. */
export declare const UMAMI_API_KEY_MIN_VERSION = "3.4.0";
export interface TelemetriaValues {
    productionEnabled?: boolean;
    previewEnabled?: boolean;
    developmentEnabled?: boolean;
    /** Porcentagem (1 a 100). */
    samplePercent?: number;
    prometheusUrl?: string;
    umamiUrl?: string;
    umamiUsername?: string;
    umamiPassword?: string;
    umamiApiKey?: string;
    [key: string]: unknown;
}
export declare const TELEMETRIA_ENVIRONMENT_FIELDS: Record<TelemetryEnvironment, "productionEnabled" | "previewEnabled" | "developmentEnabled">;
export interface TelemetriaIntegrationOptions extends Partial<Omit<IntegrationDefinition, "id" | "publicFields" | "secretFields">> {
    /** Endereço padrão do Prometheus, na rede privada do servidor. */
    prometheusUrl?: string;
    /** Endereço padrão do Umami. */
    umamiUrl?: string;
}
export declare function telemetriaIntegration(options?: TelemetriaIntegrationOptions): IntegrationDefinition;
/** Configuração em vigor num ambiente. */
export declare function telemetrySettingsOf(values: Partial<TelemetriaValues> | null | undefined, environment: TelemetryEnvironment): TelemetrySettings;
