type IntegrationId = string;
import { type ExplorerExecuteInput, type ExplorerExecuteResult, type ExplorerOperation, type ExplorerSpecDto } from "../../core/openapi/types";
/**
 * Explorador da documentação Swagger (OpenAPI 3.x) de uma integração.
 *
 * Segurança:
 * - Só executa operações que EXISTEM na especificação carregada; o caminho é montado a partir
 *   do template da operação com os parâmetros codificados — nada de URL livre.
 * - A URL base vem do campo configurado no catálogo (adaptador) ou, sem adaptador, do primeiro
 *   `servers` da especificação (resolvido contra a URL da documentação).
 * - As credenciais só vão quando o destino tem a mesma origem da URL base do adaptador; o
 *   cliente não sobrescreve `Authorization`, `Host`, `Cookie` nem os cabeçalhos do adaptador —
 *   exceto o `Authorization` quando o adaptador declara `clientAuthorization` (API interna).
 * - Métodos que alteram dados geram auditoria (operação, status, usuário — sem o corpo).
 */
export declare const EXPLORE_TIMEOUT_MS = 30000;
export declare const EXPLORE_MAX_RESPONSE_BYTES: number;
export declare class ExplorerError extends Error {
    readonly status: 400 | 404 | 409 | 502 | 504;
    constructor(message: string, status?: 400 | 404 | 409 | 502 | 504);
}
export declare function getExplorerSpec(id: IntegrationId, options?: {
    refresh?: boolean;
}): Promise<ExplorerSpecDto>;
/** Monta o caminho da operação: `{param}` obrigatório e codificado; sobras são recusadas. */
export declare function buildOperationPath(operation: ExplorerOperation, values?: Record<string, string>): string;
export declare function buildTargetUrl(baseUrl: string, path: string, query?: ExplorerExecuteInput["query"]): URL;
export declare function executeExplorerOperation(id: IntegrationId, input: ExplorerExecuteInput, actorId: string, signal?: AbortSignal): Promise<ExplorerExecuteResult>;
export {};
