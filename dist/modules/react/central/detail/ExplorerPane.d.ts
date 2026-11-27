import * as React from 'react';
import { a as IntegrationId } from '../../../../definition-ELfpJZ_a.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../fields-PhumHk9B.js';

interface ExplorerPaneProps {
    id: IntegrationId;
    integrationName: string;
    swaggerUrl: string;
    onBack: () => void;
}
/** Explorador da API, que substitui o formulário na coluna da esquerda. */
declare function ExplorerPane({ id, integrationName, swaggerUrl, onBack }: ExplorerPaneProps): React.JSX.Element;

export { ExplorerPane };
