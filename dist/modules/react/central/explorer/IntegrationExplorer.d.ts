import * as React from 'react';
import { a as IntegrationId } from '../../../../definition-ELfpJZ_a.js';
import { E as ExplorerOperation } from '../../../../types-Dm62VkUH.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../fields-PhumHk9B.js';

interface IntegrationExplorerProps {
    id: IntegrationId;
    integrationName: string;
    swaggerUrl: string;
    onBack: () => void;
}
/** Filtra operações por caminho, resumo, operationId ou método. */
declare function filterOperations(operations: ExplorerOperation[], search: string): ExplorerOperation[];
/**
 * Explorador da documentação Swagger (OpenAPI 3.x) da integração: operações agrupadas por tag,
 * schemas e execução com as credenciais do servidor. Substitui o formulário na coluna da
 * esquerda; o debug continua à direita e recebe as linhas `[explorar]`.
 */
declare function IntegrationExplorer({ id, integrationName, swaggerUrl, onBack }: IntegrationExplorerProps): React.JSX.Element;

export { IntegrationExplorer, filterOperations };
