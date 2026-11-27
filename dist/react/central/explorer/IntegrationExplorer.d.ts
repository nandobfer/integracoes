import type { IntegrationId } from "../../../index";
import type { ExplorerOperation } from "../../../core/openapi/types";
interface IntegrationExplorerProps {
    id: IntegrationId;
    integrationName: string;
    swaggerUrl: string;
    onBack: () => void;
}
/** Filtra operações por caminho, resumo, operationId ou método. */
export declare function filterOperations(operations: ExplorerOperation[], search: string): ExplorerOperation[];
/**
 * Explorador da documentação Swagger (OpenAPI 3.x) da integração: operações agrupadas por tag,
 * schemas e execução com as credenciais do servidor. Substitui o formulário na coluna da
 * esquerda; o debug continua à direita e recebe as linhas `[explorar]`.
 */
export declare function IntegrationExplorer({ id, integrationName, swaggerUrl, onBack }: IntegrationExplorerProps): import("react").JSX.Element;
export {};
