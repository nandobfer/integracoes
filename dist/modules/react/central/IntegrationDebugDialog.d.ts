import * as React from 'react';
import { a as IntegrationId } from '../../../definition-ELfpJZ_a.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';

interface IntegrationDebugDialogProps {
    integrationId: IntegrationId | null;
    onOpenChange: (open: boolean) => void;
}
/**
 * Barra: título à esquerda; "Tempo real" → Testar → Atualizar → Fechar à direita, no mesmo
 * alinhamento (modal compartilhado `DebugLogsDialog`). Sem Maximizar (só no formulário da integração).
 */
declare function IntegrationDebugDialog({ integrationId, onOpenChange }: IntegrationDebugDialogProps): React.JSX.Element;

export { IntegrationDebugDialog };
