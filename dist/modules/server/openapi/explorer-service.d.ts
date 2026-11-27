import { ExplorerExecuteInput, ExplorerExecuteResult, ExplorerSpecDto, ExplorerOperation } from '../../core/openapi/types.js';

type IntegrationId = string;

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
declare const EXPLORE_TIMEOUT_MS = 30000;
declare const EXPLORE_MAX_RESPONSE_BYTES: number;
declare class ExplorerError extends Error {
    readonly status: 400 | 404 | 409 | 502 | 504;
    constructor(message: string, status?: 400 | 404 | 409 | 502 | 504);
}
declare function getExplorerSpec(id: IntegrationId, options?: {
    refresh?: boolean;
}): Promise<ExplorerSpecDto>;
/** Monta o caminho da operação: `{param}` obrigatório e codificado; sobras são recusadas. */
declare function buildOperationPath(operation: ExplorerOperation, values?: Record<string, string>): string;
declare function buildTargetUrl(baseUrl: string, path: string, query?: ExplorerExecuteInput["query"]): URL;
declare function executeExplorerOperation(id: IntegrationId, input: ExplorerExecuteInput, actorId: string, signal?: AbortSignal): Promise<ExplorerExecuteResult>;

export { EXPLORE_MAX_RESPONSE_BYTES, EXPLORE_TIMEOUT_MS, ExplorerError, buildOperationPath, buildTargetUrl, executeExplorerOperation, getExplorerSpec };
