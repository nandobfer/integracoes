import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração Gotenberg (PDF): conversão de HTML em PDF e PNG pelo Chromium do Gotenberg e a validade
 * das URLs dos arquivos gerados. Módulo puro (definição, constantes e regras dos campos).
 */
export declare const GOTENBERG_INTEGRATION_ID = "gotenberg";
export declare const GOTENBERG_DEFAULT_TIMEOUT_SECONDS = 30;
export declare const GOTENBERG_TIMEOUT_LIMITS: {
    readonly min: 5;
    readonly max: 120;
};
export declare const GOTENBERG_URL_TTL_DEFAULT_MINUTES = 15;
export declare const GOTENBERG_URL_TTL_LIMITS: {
    readonly min: 1;
    readonly max: 1440;
};
export declare const GOTENBERG_URL_TTL_MAX_DEFAULT_MINUTES = 60;
export declare const GOTENBERG_URL_TTL_MAX_LIMITS: {
    readonly min: 1;
    readonly max: 10080;
};
export interface GotenbergValues {
    url?: string;
    timeoutSeconds: number;
    urlTtlMinutes: number;
    urlTtlMaxMinutes: number;
    [key: string]: unknown;
}
export interface GotenbergIntegrationOptions extends Partial<Omit<IntegrationDefinition, "id" | "publicFields" | "secretFields">> {
    /** Descrição do campo URL interna (ex.: a rede Docker em que o serviço está). */
    urlDescription?: string;
    /** Exemplo do campo URL interna. */
    urlPlaceholder?: string;
}
export declare function gotenbergIntegration(options?: GotenbergIntegrationOptions): IntegrationDefinition;
/**
 * Validade (minutos) das URLs dos documentos: o pedido (ou a padrão), limitado à máxima da integração e ao
 * teto do consumidor (`hardMaxMinutes`, ex.: 7 dias do SigV4). Com a máxima abaixo da padrão, vale a menor.
 */
export declare function gotenbergUrlTtlMinutes(values: Partial<GotenbergValues> | null | undefined, requestedMinutes?: number, options?: {
    hardMaxMinutes?: number;
}): number;
