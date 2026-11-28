import { GatewayError } from "../errors";
/**
 * Cliente HTTP do AbacatePay (API v2). Único ponto com a URL, o envelope `{ data, success, error }`
 * e as mensagens de erro do provedor. O log de debug registra método, caminho e status — nunca a
 * chave, o corpo enviado (CNPJ, e-mail) nem a resposta.
 */
export declare const ABACATEPAY_BASE_URL = "https://api.abacatepay.com/v2";
/** Permissão da chave exigida por rota (para citar a que falta em `Insufficient permissions`). */
export declare const ROUTE_PERMISSIONS: Readonly<Record<string, string>>;
/** As 11 permissões que a chave precisa ter (exibidas na tela da integração). */
export declare const REQUIRED_KEY_PERMISSIONS: readonly ["STORE:READ", "PRODUCT:CREATE", "PRODUCT:READ", "PRODUCT:DELETE", "CUSTOMER:CREATE", "SUBSCRIPTION:CREATE", "SUBSCRIPTION:READ", "SUBSCRIPTION:DELETE", "WEBHOOK:CREATE", "WEBHOOK:READ", "WEBHOOK:DELETE"];
export interface AbacateRequest {
    method: "GET" | "POST";
    path: string;
    query?: Record<string, string | number | undefined>;
    body?: unknown;
}
export type AbacateFetch = typeof fetch;
/** Erro do provedor → código interno (mensagens da documentação "Chaves de API e permissões"). */
export declare function mapAbacateError(status: number, error: string | null | undefined, path: string): GatewayError;
export declare function createAbacateClient(apiKey: string, fetcher?: AbacateFetch): <T>(req: AbacateRequest) => Promise<T>;
export type AbacateClient = ReturnType<typeof createAbacateClient>;
